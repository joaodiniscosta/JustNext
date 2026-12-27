import { useLayoutEffect, useRef } from "react";
import { daysUntil, toIso } from "../lib/dates";
import { calm } from "../lib/calm";
import { label } from "../lib/queue";
import Dialog from "./Dialog.jsx";

export const servedToday = (t) => daysUntil(toIso(new Date(t.done))) === 0;
const lean = (t) => `${((((t.number * 7 + t.c.charCodeAt(0) * 3) % 9) - 4) * 0.7).toFixed(1)}deg`;

function Pile({ list, onPutBack }) {
  return (
    <ol>
      {list.map((t) => (
        <li key={t.key} className={t.c} style={{ "--r": lean(t) }}>
          <span className={`n${label(t).length > 4 ? " is-long" : ""}`}>{label(t)}</span>
          <span className="t">{t.text}</span>
          <button
            type="button"
            className="text"
            aria-label={`Put ${label(t)} back in line`}
            onClick={() => onPutBack(t.key)}
          >
            Put back
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Served tickets, stuck on the spike by the till. */
export default function Spike({ cls, served, onClose, onPutBack }) {
  const needle = useRef(null);
  const today = served.filter(servedToday);
  const before = served.filter((t) => !servedToday(t));
  useLayoutEffect(() => {
    if (calm()) return;
    const all = [...needle.current.querySelectorAll("li")].slice(0, 12);
    all.forEach((li, i) =>
      li.animate(
        [
          { transform: `translateY(-${120 + i * 20}px)`, opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 300, delay: (all.length - 1 - i) * 55, easing: "cubic-bezier(.3,0,.2,1.2)", fill: "backwards" },
      ),
    );
  }, []);
  return (
    <Dialog className={`sheet spike ${cls}`} labelledBy="spike-title" onClose={onClose}>
      <div className="sheet-top">
        <h2 id="spike-title">Served</h2>
        <button type="button" className="quiet" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="needle" ref={needle}>
        {today.length ? <Pile list={today} onPutBack={onPutBack} /> : <p className="flag">Nothing served yet today</p>}
        {before.length > 0 && (
          <>
            <h3 className="flag">Earlier this week</h3>
            <Pile list={before} onPutBack={onPutBack} />
          </>
        )}
      </div>
    </Dialog>
  );
}
