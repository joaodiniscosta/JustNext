import { useEffect, useLayoutEffect, useRef } from "react";
import { dueText, daysSince, takenText } from "../lib/dates";
import { arriving, printOut } from "../lib/entrance.jsx";
import { calm } from "../lib/calm";
import { cutTicket } from "../lib/paper";
import { COUNTERS, label } from "../lib/queue";

/** Paper yellows a little for every day a task waits. */
export const age = (t) => `${Math.min(100, Math.max(0, (daysSince(t.at) - 1) * 8))}%`;

const PULL = 110;

/** The ticket at the counter. Swipe right: done. Swipe left: let one pass. */
export default function Ticket({ task, plan, holdRef, onServe, onPass, onEdit }) {
  const ticket = useRef(null);
  const words = useRef([]);
  const moved = useRef(false);
  const on = useRef({});
  on.current = { onServe, onPass };
  const holes = Math.min(task.passes, 3);

  // Cut the paper to size, and again whenever the counter changes shape.
  useLayoutEffect(() => {
    const hold = holdRef.current;
    const counter = hold.parentElement;
    const fit = () => {
      hold.style.zoom = "";
      cutTicket(ticket.current, {
        holes,
        sideways: plan.sideways,
        room: counter.clientHeight * (plan.sideways ? 0.6 : 0.4),
      });
      const room = counter.clientHeight - 24;
      if (hold.offsetHeight > room) hold.style.zoom = Math.max(0.4, room / hold.offsetHeight).toFixed(3);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(counter);
    watch.observe(ticket.current); // the letters can change size too
    document.fonts?.ready.then(() => ticket.current && fit());
    return () => watch.disconnect();
  }, [holdRef, holes, plan.sideways, task.text, task.number, task.c]);

  // It arrives from the line: the right on wide screens, below on tall ones.
  const row = useRef(plan.row);
  useLayoutEffect(() => {
    if (arriving()) {
      printOut(holdRef.current);
      return;
    }
    if (calm()) return;
    holdRef.current.animate(
      [
        { transform: row.current ? "translateX(70%) rotate(9deg)" : "translateY(75%) rotate(5deg)", opacity: 0 },
        { opacity: 1, offset: 0.3 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 560, delay: 130, easing: "cubic-bezier(.16,1.1,.3,1)", fill: "backwards" },
    );
  }, [holdRef]);

  useEffect(() => {
    const hold = holdRef.current;
    let id = null;
    let dragging = false;
    let sx = 0;
    let sy = 0;
    let x = 0;
    let y = 0;
    let speed = 0;
    let when = 0;
    const paint = () => {
      hold.style.transform = `translate(${x}px,${y * 0.35}px) rotate(${x * 0.03}deg)`;
      const k = Math.min(1, Math.abs(x) / 130);
      words.current[0].style.opacity = x > 0 ? k : 0; // each word sits on the side the ticket uncovers
      words.current[1].style.opacity = x < 0 ? k : 0;
    };
    const down = (e) => {
      if (e.button || id !== null) return;
      id = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      x = y = speed = 0;
      when = e.timeStamp;
      moved.current = false;
    };
    const move = (e) => {
      if (e.pointerId !== id) return;
      const nx = e.clientX - sx;
      if (!dragging) {
        if (Math.hypot(nx, e.clientY - sy) < 7) return;
        dragging = moved.current = true;
        hold.setPointerCapture(id);
      }
      speed = 0.7 * speed + 0.3 * ((nx - x) / Math.max(1, e.timeStamp - when));
      when = e.timeStamp;
      x = nx;
      y = e.clientY - sy;
      paint();
    };
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      if (!dragging) return;
      dragging = false;
      const go =
        e.type === "pointerup" && (Math.abs(x) > PULL || (Math.abs(speed) > 0.55 && Math.abs(x) > 36 && speed * x > 0));
      words.current.forEach((w) => {
        w.style.opacity = 0;
      });
      if (go && x > 0) {
        on.current.onServe();
        return;
      }
      if (go && on.current.onPass()) return;
      const from = hold.style.transform;
      hold.style.transform = "";
      if (!calm())
        hold.animate([{ transform: from }, { transform: "none" }], {
          duration: 420,
          easing: "cubic-bezier(.2,1.5,.4,1)",
        });
      setTimeout(() => {
        moved.current = false;
      }, 0);
    };
    hold.addEventListener("pointerdown", down);
    hold.addEventListener("pointermove", move);
    hold.addEventListener("pointerup", up);
    hold.addEventListener("pointercancel", up);
    return () => {
      hold.removeEventListener("pointerdown", down);
      hold.removeEventListener("pointermove", move);
      hold.removeEventListener("pointerup", up);
      hold.removeEventListener("pointercancel", up);
    };
  }, [holdRef]);

  const n = task.text.length;
  const size = n < 28 ? 37 : n < 50 ? 32 : n < 90 ? 26 : 21;
  return (
    <>
      <div
        className="say left"
        aria-hidden="true"
        ref={(el) => {
          words.current[0] = el;
        }}
      >
        Done
      </div>
      <div
        className="say right"
        aria-hidden="true"
        ref={(el) => {
          words.current[1] = el;
        }}
      >
        Pass
      </div>
      <div className="hold" ref={holdRef}>
        <article
          ref={ticket}
          className={`ticket ${task.c}`}
          style={{ "--age": age(task) }}
          aria-label={`Ticket ${label(task)}`}
        >
          <div className="stub">
            <p className="taken">
              <span>{COUNTERS[task.c]}</span>
              <span>{takenText(task.at)}</span>
            </p>
            <p className="no">{label(task)}</p>
          </div>
          <div className="body">
            <h2>
              <button
                type="button"
                className="task"
                style={{ "--fs": `${size}px`, "--fk": ((size / 37) ** 0.6).toFixed(2) }}
                title="Rewrite this ticket"
                onClick={() => {
                  if (!moved.current) onEdit();
                }}
              >
                {task.text}
              </button>
            </h2>
            <p className="due" style={holes ? { paddingInlineEnd: `${holes * 25 + 6}px` } : undefined}>
              {dueText(task.due)}
            </p>
          </div>
        </article>
      </div>
    </>
  );
}
