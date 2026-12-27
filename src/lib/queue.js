// Who waits where. Everything here is pure, so it can be tested without a screen.
import { daysUntil } from "./dates";

export const COUNTERS = { W: "Work", P: "Personal", S: "Studies", U: "Urgent" };
export const letterOf = (category) => Object.keys(COUNTERS).find((c) => COUNTERS[c] === category) || "P";
export const label = (t) => `${t.c}${String(t.number).padStart(3, "0")}`;

/** Urgent first, then due or late, then by date, then in order of arrival. */
export function rank(t) {
  if (t.c === "U") return -2;
  if (!t.due) return 1e6;
  const n = daysUntil(t.due);
  return n <= 0 ? -1 : n;
}

export const isWaiting = (t) => !t.done && !t.dropped;

/** The line in order. Tasks without a position yet are slotted in by rank. */
export function lineOf(tasks) {
  const waiting = tasks.filter(isWaiting);
  const line = waiting.filter((t) => t.position !== null).sort((a, b) => a.position - b.position);
  waiting
    .filter((t) => t.position === null)
    .sort((a, b) => a.at - b.at)
    .forEach((t) => line.splice(indexFor(line, t), 0, t));
  return line;
}

export function indexFor(line, t) {
  const i = line.findIndex((o) => rank(o) > rank(t));
  return i < 0 ? line.length : i;
}

const STEP = 1024;

/**
 * Patches that put `t` at `index` of `line` (a line that no longer holds it).
 * Usually one patch; the whole line is renumbered only when a gap runs out.
 */
export function placeAt(line, t, index) {
  const before = line[index - 1];
  const after = line[index];
  const known = line.every((o) => o.position !== null);
  if (known) {
    let position;
    if (!before && !after) position = STEP;
    else if (!before) position = after.position - STEP;
    else if (!after) position = before.position + STEP;
    else position = (before.position + after.position) / 2;
    const roomy = (!before || position - before.position > 1e-6) && (!after || after.position - position > 1e-6);
    if (roomy) return [{ key: t.key, position }];
  }
  const order = [...line.slice(0, index), t, ...line.slice(index)];
  return order.map((o, i) => ({ key: o.key, position: (i + 1) * STEP }));
}

export function whyFirst(t, called) {
  if (called) return "You called this one.";
  if (t.c === "U") return "First because it’s urgent.";
  const n = t.due ? daysUntil(t.due) : null;
  if (n === null) return "First in line.";
  if (n < 0) return "First because it’s late.";
  if (n === 0) return "First because it’s due today.";
  return "First because its date is nearest.";
}

export const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
