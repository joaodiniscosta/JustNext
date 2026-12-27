import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { dayFromNow, daysUntil, fullDay, shortDay } from "../lib/dates";
import { listen } from "../lib/listen";
import { calm } from "../lib/calm";
import { buzz, nudge } from "../lib/motion";
import { cutTicket } from "../lib/paper";
import { COUNTERS, label } from "../lib/queue";
import Days from "./Days.jsx";
import Dialog from "./Dialog.jsx";

const DRAFT = "justnext-draft";
const DAYS = [
  ["none", "No date"],
  ["today", "Today"],
  ["tomorrow", "Tomorrow"],
  ["pick", "Pick day"],
];
const PULL_HINT = "Or pull the ticket down until it rips.";
const GLIDE = "cubic-bezier(.22,.8,.26,1)";

const readDraft = () => {
  try {
    return sessionStorage.getItem(DRAFT) || "";
  } catch {
    return "";
  }
};
const keepDraft = (text) => {
  try {
    sessionStorage.setItem(DRAFT, text);
  } catch {
    /* only a convenience */
  }
};

function startFrom(task, base) {
  if (!task) {
    const text = readDraft();
    const heard = listen(text);
    return { text, c: heard.urgent ? "U" : base, when: heard.when, date: heard.date, choseC: false, choseWhen: false };
  }
  const n = task.due ? daysUntil(task.due) : null;
  return {
    text: task.text,
    c: task.c,
    date: task.due || "",
    choseC: true,
    choseWhen: true,
    when: n === null ? "none" : n === 0 ? "today" : n === 1 ? "tomorrow" : "pick",
  };
}

/** The ticket machine: writes a new ticket, or rewrites one already in the line. */
export default function Machine({ task, base, last, line, onClose, onAdd, onEdit }) {
  const [d, setD] = useState(() => startFrom(task, base));
  const [hint, setHint] = useState(task ? "" : PULL_HINT);
  const [days, setDays] = useState(false); // whether the calendar is out
  const hold = useRef(null);
  const ticket = useRef(null);
  const text = useRef(null);
  const slab = useRef(null);
  const pick = useRef(null);
  const fold = useRef(null);
  const folding = useRef(null);
  const tearRef = useRef(() => {});

  const due = { none: null, today: dayFromNow(0), tomorrow: dayFromNow(1), pick: d.date || null }[d.when];
  const number = task && task.c === d.c ? label(task) : label({ c: d.c, number: last[d.c] + 1 });

  function tear(e) {
    e?.preventDefault();
    const words = d.text.replace(/\s+/g, " ").trim();
    if (!words) {
      setHint("Write what needs doing first.");
      hold.current.style.transform = "";
      nudge(hold.current);
      text.current.focus();
      return;
    }
    if (d.when === "pick" && !due) {
      setHint("Pick a day, or choose No date.");
      hold.current.style.transform = "";
      nudge(hold.current);
      showDays();
      return;
    }
    if (task) {
      onEdit(task.key, { c: d.c, text: words, due });
      return;
    }
    keepDraft("");
    buzz([8, 30, 8, 30, 24]);
    onAdd({ c: d.c, text: words, due }, hold.current, ticket.current.getBoundingClientRect());
  }
  tearRef.current = tear;

  useLayoutEffect(() => {
    text.current.focus({ preventScroll: true });
    text.current.setSelectionRange(text.current.value.length, text.current.value.length);
    if (calm()) return;
    slab.current
      .closest("dialog")
      .animate([{ backgroundColor: "transparent" }, {}], { duration: 200, easing: "ease-out" });
    slab.current.animate([{ transform: "translateY(-100%)" }, { transform: "none" }], { duration: 240, easing: GLIDE });
    hold.current.animate([{ transform: "translateY(-104%)" }, { transform: "none" }], {
      duration: 620,
      delay: 60,
      easing: "cubic-bezier(.3,.55,.2,1)",
      fill: "backwards",
    }); // in one go, without steps
  }, []);

  // The calendar is more of the same paper: the ticket gets longer, and then short again.
  function showDays() {
    const going = folding.current;
    if (going) {
      folding.current = null;
      going.onfinish = () => going.cancel();
      going.reverse();
    } // changed your mind halfway
    setDays(true);
    if (matchMedia("(pointer:coarse)").matches) text.current.blur(); // the keyboard makes room
  }
  function hideDays(focus) {
    const el = fold.current;
    if (!el || folding.current) return;
    if (focus) pick.current.focus({ preventScroll: true });
    if (calm()) {
      setDays(false);
      return;
    }
    folding.current = el.animate([{ height: `${el.offsetHeight}px` }, { height: 0 }], {
      duration: 260,
      easing: "cubic-bezier(.4,0,.2,1)",
      fill: "forwards",
    });
    folding.current.onfinish = () => {
      folding.current = null;
      setDays(false);
    };
  }
  const turnDays = () => {
    if (days && !folding.current && d.when === "pick") hideDays();
    else showDays();
  };
  useLayoutEffect(() => {
    if (!days) return;
    const el = fold.current;
    if (calm()) {
      el.scrollIntoView({ block: "nearest" });
      return;
    }
    el.animate([{ height: 0 }, { height: `${el.offsetHeight}px` }], { duration: 320, easing: GLIDE });
  }, [days]);
  function choose(day) {
    const n = daysUntil(day);
    buzz(10);
    setD((o) => ({ ...o, when: n === 0 ? "today" : n === 1 ? "tomorrow" : "pick", date: day, choseWhen: true }));
    if (!task) setHint(PULL_HINT);
    else setHint("");
    setTimeout(() => hideDays(true), calm() ? 0 : 420); // long enough to see it punched
  }

  useLayoutEffect(() => {
    const fit = () => {
      if (!text.current) return;
      text.current.style.height = "auto";
      text.current.style.height = `${text.current.scrollHeight + 2}px`;
      const { clientHeight, dataset } = ticket.current.closest("dialog");
      cutTicket(ticket.current, {
        sideways: document.body.classList.contains("sideways"),
        room: "keys" in dataset ? 44 : clientHeight * 0.17,
      });
    };
    fit();
    const sheet = ticket.current.closest("dialog");
    // While the calendar comes out or goes in, the paper is cut to size and what's new stays in sight.
    const paper = new ResizeObserver(() => {
      if (!ticket.current) return;
      cutTicket(ticket.current, { sideways: document.body.classList.contains("sideways") });
      if (!fold.current || folding.current) return;
      const chute = sheet.querySelector(".chute");
      const [room, cal] = [chute.getBoundingClientRect(), fold.current.getBoundingClientRect()];
      const hidden = Math.min(cal.bottom + 14 - room.bottom, cal.top - room.top - 6);
      if (hidden > 0) chute.scrollTop += hidden;
    });
    paper.observe(ticket.current);
    const size = new ResizeObserver(() => requestAnimationFrame(fit)); // after the page has turned sideways too
    size.observe(sheet);
    sheet.addEventListener("keys", fit);
    return () => {
      size.disconnect();
      paper.disconnect();
      sheet.removeEventListener("keys", fit);
    };
  }, [d, hint, number]);

  // Some phone keyboards put in a new line without saying which key it was. There it means the same as Enter.
  useEffect(() => {
    const el = text.current;
    const line = (e) => {
      if (!/^insert(LineBreak|Paragraph)$/.test(e.inputType) || !matchMedia("(pointer:coarse)").matches) return;
      e.preventDefault();
      tearRef.current();
    };
    el.addEventListener("beforeinput", line);
    return () => el.removeEventListener("beforeinput", line);
  }, []);

  // Pull to tear: the paper resists, then gives.
  useEffect(() => {
    const el = hold.current;
    if (task) return undefined;
    let id = null;
    let sy = 0;
    let y = 0;
    let pulling = false;
    const down = (e) => {
      if (e.button || e.target.closest("textarea,input,button,.pick,.days")) return;
      id = e.pointerId;
      sy = e.clientY;
      y = 0;
      pulling = false;
    };
    const move = (e) => {
      if (e.pointerId !== id) return;
      y = Math.max(0, e.clientY - sy);
      if (!pulling && y > 6) {
        pulling = true;
        el.setPointerCapture(id);
      }
      if (!pulling) return;
      el.style.transform = `translateY(${y < 120 ? y * 0.28 : 34 + (y - 120) * 0.9}px) rotate(${Math.min(2.4, y * 0.012)}deg)`;
      if (y > 150) {
        id = null;
        tearRef.current();
      }
    };
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      const from = el.style.transform;
      el.style.transform = "";
      if (pulling && from && !calm())
        el.animate([{ transform: from }, { transform: "none" }], {
          duration: 360,
          easing: "cubic-bezier(.2,1.6,.4,1)",
        });
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [task]);

  function write(value) {
    const heard = listen(value);
    setD((o) => ({
      ...o,
      text: value,
      c: o.choseC ? o.c : heard.urgent ? "U" : base,
      ...(o.choseWhen ? {} : { when: heard.when, date: heard.date }),
    }));
    if (!task) {
      keepDraft(value);
      setHint(PULL_HINT);
    }
  }

  return (
    <Dialog className={`machine ${d.c}`} labelledBy="machine-title" onClose={onClose}>
      <form onSubmit={tear} noValidate>
        <div className="slab" ref={slab}>
          <h2 id="machine-title">{task ? "Rewrite the ticket" : "Take a number"}</h2>
          <button type="button" className="quiet" onClick={onClose}>
            Cancel
          </button>
          <span className="slot" aria-hidden="true" />
        </div>
        <div
          className="chute"
          onClick={(e) => {
            if (!e.target.closest("textarea,input,button,label,.days"))
              text.current.blur(); /* puts the keyboard away */
          }}
        >
          <div className="hold" ref={hold}>
            <div className={`ticket is-new ${d.c}`} ref={ticket}>
              <div className="stub">
                <p className="no">{number}</p>
                <fieldset className="counters">
                  <legend className="sr">Counter</legend>
                  <div className="picks">
                    {Object.entries(COUNTERS).map(([c, name]) => (
                      <label className="pick" key={c}>
                        <input
                          type="radio"
                          name="counter"
                          value={c}
                          checked={d.c === c}
                          onChange={() => setD({ ...d, c, choseC: true })}
                        />
                        <span>{name}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
              <div className="body">
                <label htmlFor="what">What needs doing?</label>
                <textarea
                  id="what"
                  ref={text}
                  rows={2}
                  maxLength={140}
                  enterKeyHint="done"
                  autoComplete="off"
                  value={d.text}
                  onChange={(e) => write(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) tear(e);
                  }}
                />
                <fieldset className="when">
                  <legend className="sr">Due</legend>
                  <div className="picks">
                    {DAYS.map(([v, name]) => (
                      <label className="pick" key={v}>
                        <input
                          type="radio"
                          name="when"
                          value={v}
                          checked={d.when === v}
                          ref={v === "pick" ? pick : undefined}
                          aria-label={
                            v === "pick" && d.when === v && d.date ? `Pick day, now ${fullDay(d.date)}` : undefined
                          }
                          onChange={() => setD({ ...d, when: v, choseWhen: true })}
                          onClick={() => {
                            if (v === "pick") turnDays();
                            else hideDays();
                          }}
                          onKeyDown={(e) => {
                            if (e.key === " " && v === "pick" && d.when === v) {
                              e.preventDefault();
                              turnDays();
                            }
                          }}
                        />
                        <span>{v === "pick" && d.when === v && d.date ? shortDay(d.date) : name}</span>
                      </label>
                    ))}
                  </div>
                  {days && (
                    <div className="fold" ref={fold}>
                      <Days value={due} line={line} except={task?.key} onPick={choose} onClose={() => hideDays(true)} />
                    </div>
                  )}
                </fieldset>
                <button type="submit" className="big">
                  {task ? "Save the ticket" : "Tear it off"}
                </button>
                {hint && (
                  <p className={`hint${hint === PULL_HINT ? " is-pull" : ""}`} role="status">
                    {hint}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="dock">
          <button type="submit" className="big">
            {task ? "Save the ticket" : "Tear it off"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
