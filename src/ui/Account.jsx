import { useLayoutEffect, useRef, useState } from "react";
import { asksCalm, calm, setCalm } from "../lib/calm";
import { COUNTERS } from "../lib/queue";
import Dialog from "./Dialog.jsx";
import { servedToday } from "./Spike.jsx";

/** The till receipt: who is at the counter, and what the week adds up to. */
export default function Account({ cls, user, served, waiting, canJoin, onClose, onLeave, onReset }) {
  const [busy, setBusy] = useState(false);
  const paper = useRef(null);
  const title = useRef(null);
  const leave = () => {
    setBusy(true);
    const el = paper.current; // the receipt goes back up, and then the counter closes
    const away = calm()
      ? el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" })
      : el.animate([{ transform: "none" }, { transform: "translateY(-104%)" }], {
          duration: 280,
          easing: "cubic-bezier(.6,0,.9,.5)",
          fill: "forwards",
        });
    away.finished.then(onLeave, onLeave);
  };
  const rows = Object.entries(COUNTERS).map(([c, name]) => [c, name, served.filter((t) => t.c === c).length]);
  useLayoutEffect(() => {
    title.current.focus({ preventScroll: true });
    paper.current.parentElement.scrollTop = 0;
    if (!calm())
      paper.current.animate([{ transform: "translateY(-102%)" }, { transform: "none" }], {
        duration: 460,
        easing: "cubic-bezier(.22,.8,.26,1)",
      });
  }, []);
  return (
    <Dialog
      className={`till ${cls}`}
      labelledBy="account-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="receipt" ref={paper}>
        <h2 id="account-title" ref={title} tabIndex={-1}>
          {user ? user.name || "Your account" : "Trying it out"}
        </h2>
        <p>
          {user ? user.email : "No account here. The tasks are samples, and what you change stays in this browser."}
        </p>
        <table>
          <caption>Served in the last 7 days</caption>
          <tbody>
            {rows.map(([c, name, n]) => (
              <tr key={c}>
                <th scope="row">{name}</th>
                <td>{n}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td>{served.length}</td>
            </tr>
          </tfoot>
        </table>
        <p>
          {served.filter(servedToday).length} of them today. {waiting ? `${waiting} still in line.` : "Nobody in line."}
        </p>
        <button type="button" className="big" disabled={busy} onClick={leave}>
          {user ? "Sign out" : canJoin ? "Sign in or join" : "Back to the door"}
        </button>
        {!user && (
          <p className="turns">
            <button type="button" className="text" onClick={() => onReset(false)}>
              Empty the line
            </button>
            <button type="button" className="text" onClick={() => onReset(true)}>
              Reset the samples
            </button>
          </p>
        )}
        {asksCalm() && (
          <button type="button" className="text" onClick={() => setCalm(!calm())}>
            {calm() ? "Show all the motion" : "Less motion"}
          </button>
        )}
        <button type="button" className="text" onClick={onClose}>
          Close
        </button>
      </div>
    </Dialog>
  );
}
