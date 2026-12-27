import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { addDays, dayFromNow, daysBetween, fullDay, monthOf, monthsText, weekOf } from "../lib/dates";
import { calm } from "../lib/calm";
import "../days.css";

const ROWS = 5; // weeks in sight
const PAGE = 4; // weeks the arrows move, so that one always stays as a reference
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** A calendar on a roll: it starts this week, months are torn apart by a perforation, and the day you choose is punched. */
export default function Days({ value, line, except, onPick, onClose }) {
  const today = dayFromNow(0);
  const start = value && value < today ? weekOf(value) : weekOf(today);
  const [roll, setRoll] = useState(() => {
    const far = value && daysBetween(start, value) >= ROWS * 7;
    const top = far ? addDays(weekOf(value), -7) : start;
    return { top, from: top };
  });
  const [cursor, setCursor] = useState(value && value >= today ? value : today); // the one day that Tab reaches
  const paper = useRef(null);
  const follow = useRef(false);

  const due = useMemo(() => {
    const count = {};
    for (const t of line) if (t.due && t.key !== except) count[t.due] = (count[t.due] || 0) + 1;
    return count;
  }, [line, except]);

  const last = (top) => addDays(top, ROWS * 7 - 1);
  function turn(top) {
    if (top < start) top = start;
    setRoll((r) => ({ top, from: calm() ? top : r.top }));
    return top;
  }
  function page(weeks) {
    const top = turn(addDays(roll.top, weeks * 7));
    if (cursor < top || cursor > last(top)) setCursor(top < today ? today : top);
  }
  function move(e) {
    const step = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      PageUp: -PAGE * 7,
      PageDown: PAGE * 7,
      Home: -daysBetween(weekOf(cursor), cursor),
      End: 6 - daysBetween(weekOf(cursor), cursor),
    }[e.key];
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (step === undefined || !e.target.dataset.day) return;
    e.preventDefault();
    let day = addDays(cursor, step);
    if (day < today) day = today;
    follow.current = true;
    setCursor(day);
    if (day < roll.top) turn(Math.abs(step) > 7 ? addDays(roll.top, step) : weekOf(day));
    else if (day > last(roll.top)) turn(addDays(weekOf(day), -7 * (ROWS - 1)));
  }

  useLayoutEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    paper.current.querySelector(`[data-day="${cursor}"]`)?.focus({ preventScroll: true });
  }, [cursor]);

  // The paper feeds up or down, with both the old weeks and the new ones on it.
  const shift = Math.max(-PAGE, Math.min(PAGE, daysBetween(roll.from, roll.top) / 7));
  const first = shift > 0 ? addDays(roll.top, -shift * 7) : roll.top;
  useLayoutEffect(() => {
    if (!shift) return undefined;
    const row = paper.current.firstElementChild.offsetHeight;
    const y = (n) => ({ transform: `translateY(${-n * row}px)` });
    const feed = paper.current.animate(shift > 0 ? [y(0), y(shift)] : [y(-shift), y(0)], {
      duration: 260 + 40 * Math.abs(shift),
      easing: "cubic-bezier(.4,0,.15,1)",
      fill: "forwards",
    });
    feed.onfinish = () => setRoll((r) => ({ top: r.top, from: r.top }));
    return () => feed.cancel();
  }, [shift, roll]);

  return (
    <div className="days" role="group" aria-label="Pick a day" onKeyDown={move}>
      <div className="days-top">
        <p aria-live="polite">{monthsText(roll.top < today ? today : roll.top, last(roll.top))}</p>
        <button type="button" aria-label="Earlier weeks" disabled={roll.top <= start} onClick={() => page(-PAGE)}>
          <Arrow up />
        </button>
        <button type="button" aria-label="Later weeks" onClick={() => page(PAGE)}>
          <Arrow />
        </button>
      </div>
      <div role="grid" aria-label="Days">
        <div className="week names" role="row">
          {WEEK.map((d) => (
            <span key={d} role="columnheader" aria-label={d}>
              {d.slice(0, 3)}
            </span>
          ))}
        </div>
        <div className="window" role="presentation">
          <div ref={paper} role="presentation">
            {Array.from({ length: ROWS + Math.abs(shift) }, (_, w) => addDays(first, w * 7)).map((monday) => (
              <div className="week" role="row" key={monday}>
                {WEEK.map((_, i) => addDays(monday, i)).map((day, i) => {
                  const n = Number(day.slice(8));
                  const waiting = due[day] || 0;
                  return (
                    <button
                      type="button"
                      role="gridcell"
                      key={day}
                      data-day={day}
                      disabled={day < today}
                      tabIndex={day === cursor ? 0 : -1}
                      className={`day${n < 8 ? " new-month" : ""}${n === 1 && i ? " first" : ""}${day === today ? " today" : ""}${day === value ? " punched" : ""}`}
                      aria-selected={day === value}
                      aria-current={day === today ? "date" : undefined}
                      aria-label={`${fullDay(day)}${waiting ? `, ${waiting} ${waiting === 1 ? "ticket" : "tickets"} due` : ""}`}
                      onClick={() => {
                        setCursor(day);
                        onPick(day);
                      }}
                    >
                      <span>
                        {n === 1 && <small>{monthOf(day)}</small>}
                        {n}
                        {waiting > 0 && (
                          <i>
                            {Array.from({ length: Math.min(3, waiting) }, (_, k) => (
                              <b key={k} />
                            ))}
                          </i>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      {Object.keys(due).some((day) => day >= today) && (
        <p className="key">
          <b aria-hidden="true" /> A ticket already due that day
        </p>
      )}
    </div>
  );
}

const Arrow = ({ up }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path d={up ? "M5 15.5 12 8.5l7 7" : "M5 8.5l7 7 7-7"} fill="none" stroke="currentColor" strokeWidth="2.6" />
  </svg>
);
