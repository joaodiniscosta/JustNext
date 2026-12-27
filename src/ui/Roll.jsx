import { useLayoutEffect, useRef, useState } from "react";
import { dueText } from "../lib/dates";
import { calm } from "../lib/calm";
import { COUNTERS, label } from "../lib/queue";
import Dialog from "./Dialog.jsx";
import { age } from "./Ticket.jsx";

/** Everyone waiting, on one unrolled strip of tickets. */
export default function Roll({ line, onClose, onCall, onEdit, onDrop }) {
  const [only, setOnly] = useState("all");
  const strip = useRef(null);
  const shown = line.filter((t) => only === "all" || t.c === only);
  useLayoutEffect(() => {
    if (calm()) return;
    [...strip.current.children].slice(0, 14).forEach((li, i) =>
      li.animate(
        // it unrolls, ticket by ticket
        [
          { transform: "translateY(-70%)", opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 340, delay: i * 48, easing: "cubic-bezier(.2,1.1,.3,1)", fill: "backwards" },
      ),
    );
  }, []);
  return (
    <Dialog className={`sheet roll ${line[0]?.c || "N"}`} labelledBy="roll-title" onClose={onClose}>
      <div className="sheet-top">
        <h2 id="roll-title">Waiting</h2>
        <button type="button" className="quiet" onClick={onClose}>
          Close
        </button>
        <div className="picks filters" role="group" aria-label="Show">
          {[["all", "All"], ...Object.entries(COUNTERS)].map(([v, name]) => (
            <label className="pick" key={v}>
              <input type="radio" name="only" checked={only === v} onChange={() => setOnly(v)} />
              <span>{name}</span>
            </label>
          ))}
        </div>
      </div>
      <ol className="strip" ref={strip}>
        {shown.map((t) => {
          const first = t === line[0];
          return (
            <li key={t.key} className={t.c} style={{ "--age": age(t) }}>
              <span className={`n${label(t).length > 4 ? " is-long" : ""}`}>{label(t)}</span>
              <div>
                <p className="t">{t.text}</p>
                <p className="d">
                  {first && "Being served now. "}
                  {dueText(t.due)}
                  {t.passes > 0 && `. Passed over ${t.passes === 1 ? "once" : `${t.passes} times`}`}
                </p>
              </div>
              <div className="do">
                {!first && (
                  <button type="button" className="text" onClick={() => onCall(t.key)}>
                    Call now
                  </button>
                )}
                <button type="button" className="text" onClick={() => onEdit(t)}>
                  Rewrite
                </button>
                <button type="button" className="text" onClick={() => onDrop(t.key)}>
                  Drop
                </button>
              </div>
            </li>
          );
        })}
        {!shown.length && <li className="none">Nobody waiting{only === "all" ? "" : ` at ${COUNTERS[only]}`}.</li>}
      </ol>
    </Dialog>
  );
}
