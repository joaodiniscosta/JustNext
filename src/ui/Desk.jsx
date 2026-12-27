import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Opening, Waiting } from "../lib/entrance.jsx";
import { buzz, flyToLine, nudge, ripAway } from "../lib/motion";
import { label, whyFirst } from "../lib/queue";
import { useLine } from "../store/useLine";
import Account from "./Account.jsx";
import Bands from "./Bands.jsx";
import Machine from "./Machine.jsx";
import Roll from "./Roll.jsx";
import Spike, { servedToday } from "./Spike.jsx";
import Ticket from "./Ticket.jsx";
import { usePlan } from "./usePlan";

const TOUCH = 44; // narrower bands are hard to tap, so they open the whole list

/** The counter: one ticket being served, and the line behind it. */
export default function Desk({ store, user, canJoin, onLeave }) {
  const plan = usePlan();
  const { status, line, served, last, calledKey, notice, actions, reopen } = useLine(store);
  const [open, setOpen] = useState(null); // "roll", "spike", "account", or { task } for the machine
  const hold = useRef(null);
  const spikeButton = useRef(null);
  const doneButton = useRef(null);
  const close = useCallback(() => setOpen(null), []);

  const now = line[0];
  const cls = now?.c || "N";
  const waiting = Math.max(0, line.length - 1);

  const serve = useCallback(() => {
    if (!now) return;
    ripAway(hold.current, spikeButton.current, { holes: Math.min(now.passes, 3), sideways: plan.sideways });
    buzz([12, 40, 22]);
    actions.serve();
  }, [actions, now, plan.sideways]);

  const pass = useCallback(() => {
    if (!now) return false;
    const went = actions.pass();
    if (went) buzz(14);
    else nudge(hold.current);
    return went;
  }, [actions, now]);

  const write = useCallback((task = null) => flushSync(() => setOpen({ task })), []);

  useEffect(() => {
    if (open || status !== "ready") return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === "d" || k === "arrowright") serve();
      else if (k === "p" || k === "arrowleft") pass();
      else if (k === "n") {
        e.preventDefault();
        write();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, status, serve, pass, write]);

  useEffect(() => {
    document.title = now ? `${label(now)} ${now.text}` : "JustNext";
  }, [now]);

  const bands = useMemo(() => {
    const rest = line.slice(1);
    const room = plan.sizes.length;
    const over = rest.length > room ? rest.length - room + 1 : 0;
    const items = rest.slice(0, over ? room - 1 : room).map((t, i) => {
      const size = plan.sizes[i];
      const direct = size >= TOUCH;
      return {
        key: t.key,
        cls: t.c,
        size,
        no: label(t),
        text: t.text,
        label: direct ? `Call ${label(t)} now: ${t.text}` : `${label(t)}, ${t.text}. See everyone waiting`,
        onClick: () => {
          if (!direct) {
            setOpen("roll");
            return;
          }
          actions.call(t.key);
          doneButton.current?.focus({ preventScroll: true });
        },
      };
    });
    const edge = items.length ? items[items.length - 1].cls : cls;
    if (over)
      items.push({
        key: "more",
        cls: `${cls} more`,
        size: plan.sizes[room - 1],
        no: `+${over}`,
        label: `${over} more waiting. See everyone`,
        onClick: () => setOpen("roll"),
      });
    items.push({
      key: "take",
      cls: `take ${over ? `${cls} after-more` : edge}`,
      size: line.length ? plan.end : Math.round(plan.end * 1.5),
      ink: line.length ? (plan.row ? 66 * Math.max(0.8, plan.end / 116) : 44) : 60,
      no: "Take a number",
      label: "Take a number: add a task",
      title: "Take a number (N)",
      onClick: () => write(),
    });
    return items;
  }, [actions, cls, line, plan, write]);

  const main = useMemo(
    () => (now ? { key: now.key, cls: now.c, no: label(now), text: now.text } : { key: "none", cls: "N" }),
    [now],
  );
  const room = plan.long - bands.reduce((sum, b) => sum + b.size, 0);
  const stage = plan.row ? { width: room, height: plan.H } : { width: plan.W, height: room };

  function add(task, paper, box) {
    let key;
    const copy = paper.cloneNode(true);
    copy.querySelector("textarea").value = task.text;
    flushSync(() => {
      key = actions.add(task);
      setOpen(null);
    });
    const band = document.querySelector(`[data-band="${key}"]`) || document.querySelector('[data-band="more"]');
    flyToLine(copy, box, band, plan.row);
  }

  if (status === "loading") return <Waiting />;
  if (status !== "ready") {
    return (
      <>
        <Opening />
        <main className="wait N">
          <p role="alert">Can’t reach your tasks</p>
          <p className="small">Check your connection, then try again.</p>
          <button type="button" className="big" onClick={reopen}>
            Try again
          </button>
        </main>
      </>
    );
  }

  return (
    <>
      <Opening />
      <Bands plan={plan} main={main} items={bands} label="The line" />
      <main className={`stage ${cls}`} style={stage}>
        <header className="top">
          <h1 className="brand">JustNext</h1>
          <nav aria-label="Lists">
            {waiting > 0 && (
              <button type="button" className="quiet" onClick={() => setOpen("roll")}>
                {waiting} waiting
              </button>
            )}
            <button type="button" className="quiet" ref={spikeButton} onClick={() => setOpen("spike")}>
              {served.filter(servedToday).length} served
            </button>
            <button
              type="button"
              className="who"
              aria-label={user ? "Your account" : "About this trial"}
              onClick={() => setOpen("account")}
            >
              <span>{user ? (user.name || user.email)[0].toUpperCase() : "?"}</span>
            </button>
          </nav>
        </header>
        <div className="counter">
          {now ? (
            <Ticket
              key={now.key}
              task={now}
              plan={plan}
              holdRef={hold}
              onServe={serve}
              onPass={pass}
              onEdit={() => write(now)}
            />
          ) : (
            <div className="sign">
              <p>Nobody waiting</p>
              <p>
                {served.some(servedToday) ? "The line is empty. Enjoy it." : "Take a number when something comes up."}
              </p>
            </div>
          )}
        </div>
        <div className="foot">
          {now && (
            <div className="acts">
              <button type="button" className="big" ref={doneButton} onClick={serve}>
                Done<kbd>D</kbd>
              </button>
              <button type="button" className="big line-only" onClick={pass}>
                Let one pass<kbd>P</kbd>
              </button>
            </div>
          )}
          <p className="status" role="status">
            {notice ? (
              <>
                <span>{notice.text}</span>
                {notice.undo && (
                  <button type="button" className="text" onClick={notice.undo}>
                    Undo
                  </button>
                )}
              </>
            ) : (
              now &&
              (now.passes >= 3 ? (
                <>
                  <span>Passed over {now.passes} times. Still worth doing?</span>
                  <button type="button" className="text" onClick={() => actions.drop(now.key)}>
                    Drop it
                  </button>
                </>
              ) : (
                <span>{whyFirst(now, calledKey === now.key)}</span>
              ))
            )}
          </p>
        </div>
      </main>

      {open?.task !== undefined && (
        <Machine
          task={open.task}
          base={now && now.c !== "U" ? now.c : "W"}
          last={last}
          line={line}
          onClose={close}
          onAdd={add}
          onEdit={(key, change) => {
            actions.edit(key, change);
            close();
          }}
        />
      )}
      {open === "roll" && (
        <Roll
          line={line}
          onClose={close}
          onDrop={actions.drop}
          onEdit={(t) => write(t)}
          onCall={(key) => {
            actions.call(key);
            close();
          }}
        />
      )}
      {open === "spike" && <Spike cls={cls} served={served} onClose={close} onPutBack={actions.putBack} />}
      {open === "account" && (
        <Account
          cls={cls}
          user={user}
          served={served}
          waiting={line.length}
          canJoin={canJoin}
          onClose={close}
          onLeave={onLeave}
          onReset={(samples) => {
            store.reset(samples);
            close();
            actions.dismiss();
            reopen();
          }}
        />
      )}
    </>
  );
}
