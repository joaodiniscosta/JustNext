// Due dates are plain local days ("2026-12-24"), never timestamps.
const DAY = 864e5;
const parts = (iso) => iso.split("-").map(Number);
const at = (iso) => { const [y, m, d] = parts(iso); return new Date(y, m - 1, d); };

export const toIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function dayFromNow(n = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return toIso(d);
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
