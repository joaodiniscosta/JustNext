import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Opening, arriving, hangUp } from "../lib/entrance.jsx";
import { asksCalm, calm, setCalm } from "../lib/calm";
import Bands from "./Bands.jsx";
import { usePlan } from "./usePlan";

const home = () => `${location.origin}${location.pathname}`;

function explain(error) {
  const code = error.code || "";
  const text = error.message || "";
  if (code === "invalid_credentials" || /invalid login/i.test(text)) return "That email and password don’t match.";
  if (code === "email_not_confirmed" || /not confirmed/i.test(text))
    return "Confirm your email first. The link is in your inbox.";
  if (code === "user_already_exists" || code === "email_exists")
    return "That email already has an account. Sign in instead.";
  if (code === "weak_password") return "Pick a longer password that’s harder to guess.";
  if (code === "same_password") return "That’s your current password. Pick a new one.";
  if (code.startsWith("over_")) return "Too many tries. Wait a minute, then try again.";
  if (/fetch|network/i.test(text)) return "Can’t reach the server. Check your connection.";
  return "Something went wrong on the server. Try again in a moment.";
}

function Field({ label, note, ...input }) {
  const [seen, setSeen] = useState(false);
  const secret = input.type === "password";
  return (
    <label className="field">
      <span>{label}</span>
      <input required {...input} type={secret && seen ? "text" : input.type} />
      {secret && (
        <button type="button" className="text" aria-pressed={seen} onClick={() => setSeen(!seen)}>
          {seen ? "Hide" : "Show"}
        </button>
      )}
      {note && <small>{note}</small>}
    </label>
  );
}

const HERE = { key: "door", cls: "P" };
const TITLES = {
  in: "Sign in",
  up: "Create account",
  forgot: "Reset password",
  renew: "New password",
  sent: "Check your inbox",
};

/** The shop door: a sign that turns over between signing in and joining. */
export default function Door({ auth, recovering, onRecovered, onTry }) {
  const plan = usePlan();
  const [mode, setMode] = useState(recovering ? "renew" : "in");
  const [back, setBack] = useState(recovering ? "renew" : "up"); // what is painted on the far side
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sign = useRef(null);
  const turned = mode !== "in";
  useLayoutEffect(() => {
    if (arriving()) hangUp(sign.current);
  }, []);

  const bind = (name) => ({ value: f[name], onChange: (e) => setF({ ...f, [name]: e.target.value }) });

  function swing(size) {
    if (calm()) return;
    sign.current.animate(
      [0, size, -size * 0.7, size * 0.45, -size * 0.25, size * 0.1, 0].map((r) => ({ transform: `rotate(${r}deg)` })),
      { duration: 1100, easing: "ease-in-out" },
    );
  }
  function turn(to) {
    setError("");
    if (to !== "in") setBack(to);
    setMode(to);
    swing(1.6);
  }

  async function submit(e) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    if (!auth) {
      setError("Accounts aren’t connected on this copy. Use Try it now instead.");
      swing(2.4);
      return;
    }
    setBusy(true);
    setError("");
    const email = f.email.trim().toLowerCase();
    try {
      let result;
      if (mode === "in") result = await auth.signInWithPassword({ email, password: f.password });
      else if (mode === "up") {
        const name = f.name.trim();
        // The whole email is the username, so two people can never share one.
        result = await auth.signUp({
          email,
          password: f.password,
          options: { data: { name, username: email }, emailRedirectTo: home() },
        });
        if (!result.error && !result.data.session) turn("sent");
      } else if (mode === "forgot") {
        result = await auth.resetPasswordForEmail(email, { redirectTo: home() });
        if (!result.error) turn("sent");
      } else {
        result = await auth.updateUser({ password: f.password });
        if (!result.error) onRecovered();
      }
      if (result.error) throw result.error;
      setF((o) => ({ ...o, password: "" }));
    } catch (err) {
      setError(explain(err));
      swing(2.4);
    } finally {
      setBusy(false);
    }
  }

  const bands = useMemo(() => {
    // On tall screens the counters shrink to stripes, so the sign has the room.
    const stripe = (key, name, i) => {
      const size = plan.row ? plan.stripes[i] : [15, 11, 8][i];
      return { key, cls: `${key} mute`, size, ink: size * 0.84, no: plan.row ? name : null };
    };
    return [
      stripe("W", "Work", 0),
      stripe("S", "Studies", 1),
      stripe("U", "Urgent", 2),
      {
        key: "take",
        cls: "take U",
        size: Math.round(plan.end * 1.15),
        ink: plan.row ? 66 * Math.max(0.8, plan.end / 116) : 44,
        no: "Try it now",
        text: "No account needed",
        label: "Try it now, no account needed",
        onClick: onTry,
      },
    ];
  }, [plan, onTry]);
  const room = plan.long - bands.reduce((sum, b) => sum + b.size, 0);

  const face = (side, shown) => (
    <form className={`face ${side === "in" ? "front" : "back"}`} onSubmit={submit} inert={!shown} aria-hidden={!shown}>
      <h2>{TITLES[side]}</h2>
      {side === "sent" ? (
        <>
          <p>
            If {f.email.trim() || "that address"} can be used here, a link is on its way. Open it on this device to
            carry on.
          </p>
          <button type="button" className="big" onClick={() => turn("in")}>
            Back to sign in
          </button>
        </>
      ) : (
        <>
          {side === "up" && (
            <Field label="Your name" name="name" autoComplete="name" maxLength={60} {...bind("name")} />
          )}
          {side !== "renew" && (
            <Field label="Email" type="email" name="email" autoComplete="email" inputMode="email" {...bind("email")} />
          )}
          {side === "in" && (
            <Field
              label="Password"
              type="password"
              name="password"
              autoComplete="current-password"
              {...bind("password")}
            />
          )}
          {(side === "up" || side === "renew") && (
            <Field
              label="Password"
              type="password"
              name="new-password"
              autoComplete="new-password"
              minLength={10}
              note="At least 10 characters"
              {...bind("password")}
            />
          )}
          <p className="wrong" role="alert">
            {shown ? error : ""}
          </p>
          <button type="submit" className="big" disabled={busy}>
            {busy
              ? "One moment"
              : { in: "Sign in", up: "Create account", forgot: "Send me a link", renew: "Save password" }[side]}
          </button>
          <p className="turns">
            {side === "in" ? (
              <>
                <button type="button" className="text" onClick={() => turn("up")}>
                  Create an account
                </button>
                <button type="button" className="text" onClick={() => turn("forgot")}>
                  Forgot password
                </button>
              </>
            ) : (
              side !== "renew" && (
                <button type="button" className="text" onClick={() => turn("in")}>
                  I have an account
                </button>
              )
            )}
          </p>
        </>
      )}
    </form>
  );

  return (
    <>
      <Opening />
      <Bands plan={plan} main={HERE} items={bands} label="Counters" />
      <main
        className="stage P door"
        style={plan.row ? { width: room, height: plan.H } : { width: plan.W, height: room }}
      >
        <header className="top">
          <h1 className="brand">JustNext</h1>
          <p className="motto">One task at a time.</p>
          {asksCalm() && plan.row && !plan.sideways && (
            <button type="button" className="quiet" onClick={() => setCalm(!calm())}>
              {calm() ? "Show all the motion" : "Less motion"}
            </button>
          )}
        </header>
        <div className="hang">
          <div className="sign-swing" ref={sign}>
            <svg className="cords" viewBox="0 0 200 60" aria-hidden="true" preserveAspectRatio="none">
              <path d="M8 68 100 6l92 62" />
            </svg>
            <span className="nail" aria-hidden="true" />
            <div className={`board${turned ? " is-turned" : ""}`}>
              {face("in", !turned)}
              {face(back, turned)}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
