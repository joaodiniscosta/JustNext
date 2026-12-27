// Due dates are plain local days ("2026-12-24"), never timestamps.
const DAY = 864e5;
const parts = (iso) => iso.split("-").map(Number);
const at = (iso) => {
  const [y, m, d] = parts(iso);
  return new Date(y, m - 1, d);
};

export const toIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function dayFromNow(n = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return toIso(d);
}

export function addDays(iso, n) {
  const [y, m, d] = parts(iso);
  return toIso(new Date(y, m - 1, d + n));
}

/** The Monday of that day's week. */
export const weekOf = (iso) => addDays(iso, -((at(iso).getDay() + 6) % 7));

export const daysBetween = (a, b) => Math.round((at(b) - at(a)) / DAY);

const say = (iso, how) => at(iso).toLocaleDateString("en-GB", how);
export const fullDay = (iso) => say(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const monthOf = (iso) => say(iso, { month: "short" }).slice(0, 3);

/** "28 Dec", with the year only when the month alone could be misread. */
export function shortDay(iso) {
  const day = `${parts(iso)[2]} ${monthOf(iso)}`;
  return Math.abs(daysUntil(iso)) > 300 ? `${day} ’${iso.slice(2, 4)}` : day;
}

/** The months from one day to another: "March 2027", "Jan to Mar 2027", "Dec 2026 to Jan 2027". */
export function monthsText(from, to) {
  const [y1, m1] = parts(from);
  const [y2, m2] = parts(to);
  if (y1 === y2 && m1 === m2) return say(from, { month: "long", year: "numeric" });
  return `${monthOf(from)}${y1 === y2 ? "" : ` ${y1}`} to ${monthOf(to)} ${y2}`;
}

export function daysUntil(iso) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((at(iso) - today) / DAY);
}

export const daysSince = (ms) => Math.floor((Date.now() - ms) / DAY);

export function dueText(due) {
  if (!due) return "No due date";
  const n = daysUntil(due);
  if (n === -1) return "Due yesterday";
  if (n < 0) return `${-n} days late`;
  if (n === 0) return "Due today";
  if (n === 1) return "Due tomorrow";
  const d = at(due);
  const year = d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" };
  return `Due ${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", ...year })}`;
}

export const takenText = (ms) => {
  const n = daysSince(ms);
  if (n > 6) return `Waiting ${n} days`;
  return `Taken ${new Date(ms).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}`;
};
