import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { addDays, dayFromNow, daysBetween, daysUntil, dueText, monthsText, shortDay, weekOf } from "../src/lib/dates";
import { listen } from "../src/lib/listen";
import { indexFor, label, lineOf, placeAt, rank } from "../src/lib/queue";

beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 24, 23, 30) })); // a Thursday, close to midnight
afterEach(() => vi.useRealTimers());

let n = 0;
const task = (c, due = null, more = {}) => ({
  key: `k${++n}`,
  c,
  due,
  at: n,
  number: n,
  position: null,
  done: null,
  dropped: null,
  ...more,
});
const move = (line, patches) => line.map((t) => ({ ...t, ...patches.find((p) => p.key === t.key) }));

test("urgent goes first even without a date, then late, today, dated and undated", () => {
  const none = task("W");
  const later = task("P", dayFromNow(3));
  const today = task("S", dayFromNow(0));
  const late = task("W", dayFromNow(-2));
  const urgent = task("U");
  expect(lineOf([none, later, today, late, urgent])).toEqual([urgent, today, late, later, none]);
});

test("a new ticket never jumps over one with the same priority", () => {
  const line = lineOf([task("U"), task("W", dayFromNow(1)), task("W")]);
  expect(indexFor(line, task("U"))).toBe(1);
  expect(indexFor(line, task("P", dayFromNow(1)))).toBe(2);
  expect(indexFor(line, task("P"))).toBe(3);
});

test("served and dropped tickets leave the line", () => {
  expect(lineOf([task("W", null, { done: 5 }), task("W", null, { dropped: 5 })])).toEqual([]);
});

test("letting one pass moves exactly one place, with one write", () => {
  const line = ["a", "b", "c"].map((key, i) => task("W", null, { key, position: (i + 1) * 1024 }));
  const patches = placeAt(line.slice(1), line[0], 1);
  expect(patches).toHaveLength(1);
  expect(lineOf(move(line, patches)).map((t) => t.key)).toEqual(["b", "a", "c"]);
});

test("the order survives thousands of moves into the same gap", () => {
  let line = ["a", "b", "c"].map((key, i) => task("W", null, { key, position: (i + 1) * 1024 }));
  let order = ["a", "b", "c"];
  for (let i = 0; i < 3000; i++) {
    const [first, ...rest] = lineOf(line);
    line = move(line, placeAt(rest, first, 1));
    order = [order[1], order[0], order[2]];
    expect(lineOf(line).map((t) => t.key)).toEqual(order);
  }
});

test("old tasks without a position get one as soon as anything moves", () => {
  const line = lineOf([task("W"), task("U"), task("P")]);
  const patches = placeAt(line.slice(1), line[0], 1);
  expect(patches).toHaveLength(3);
  expect(patches.every((p) => Number.isFinite(p.position))).toBe(true);
});

test("days are counted in local time, not by the clock", () => {
  expect(dayFromNow(0)).toBe("2026-12-24");
  expect(daysUntil("2026-12-25")).toBe(1);
  expect(dueText("2026-12-25")).toBe("Due tomorrow");
  expect(dueText("2026-12-23")).toBe("Due yesterday");
  expect(dueText("2026-12-20")).toBe("4 days late");
  expect(dueText("2027-01-04")).toMatch(/2027/);
  expect(rank({ c: "W", due: "2026-12-20" })).toBe(rank({ c: "W", due: "2026-12-24" }));
});

test("it hears days and urgency in English and Portuguese", () => {
  expect(listen("Pay the rent on friday")).toMatchObject({ when: "pick", date: "2026-12-25", urgent: false });
  expect(listen("Reunião quinta")).toMatchObject({ when: "pick", date: "2026-12-31" });
  expect(listen("Ligar à avó amanhã")).toMatchObject({ when: "tomorrow" });
  expect(listen("Entregar relatório hoje, urgente")).toMatchObject({ when: "today", urgent: true });
  expect(listen("Fix the build!")).toMatchObject({ urgent: true });
  expect(listen("Read about insurgents and Mondays past")).toMatchObject({ when: "none", urgent: false });
});

test("ticket numbers read like tickets", () => {
  expect(label({ c: "W", number: 7 })).toBe("W007");
  expect(label({ c: "U", number: 1204 })).toBe("U1204");
});

test("the calendar's weeks start on Monday, across months and years", () => {
  expect(weekOf("2026-12-24")).toBe("2026-12-21");
  expect(weekOf("2026-12-27")).toBe("2026-12-21"); // a Sunday closes its week
  expect(weekOf("2027-01-01")).toBe("2026-12-28");
  expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  expect(addDays("2027-03-27", 2)).toBe("2027-03-29"); // the clocks change in between
  expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
});

test("days and months are named without room for doubt", () => {
  expect(shortDay("2026-12-28")).toBe("28 Dec");
  expect(shortDay("2027-09-01")).toBe("1 Sep");
  expect(shortDay("2027-12-24")).toBe("24 Dec ’27");
  expect(monthsText("2027-03-01", "2027-03-31")).toBe("March 2027");
  expect(monthsText("2027-01-31", "2027-03-06")).toBe("Jan to Mar 2027");
  expect(monthsText("2026-12-24", "2027-01-24")).toBe("Dec 2026 to Jan 2027");
});
