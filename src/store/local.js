// The line kept in this browser, for trying the app without an account.
import { dayFromNow } from "../lib/dates";

const KEY = "justnext-try-1";
const DAY = 864e5;

function samples() {
  const ago = (days, h, m) => {
    const d = new Date(Date.now() - days * DAY);
    d.setHours(h, m, 0, 0);
    return Math.min(+d, Date.now() - 6e4);
  };
  let id = 0;
  const t = (c, number, text, due, at, more = {}) => ({
    id: ++id,
    c,
    number,
    text,
    due,
    at,
    passes: 0,
    position: null,
    done: null,
    dropped: null,
    ...more,
  });
  const tasks = [
    t("U", 3, "Renew the parking permit before midnight", dayFromNow(0), ago(0, 9, 12)),
    t("W", 14, "Send the release notes to the client team", dayFromNow(0), ago(1, 17, 40)),
    t("P", 31, "Call the dentist about Thursday", dayFromNow(1), ago(2, 13, 5), { passes: 1 }),
    t("S", 8, "Read chapter 4 on key exchange", dayFromNow(4), ago(3, 21, 18)),
    t("W", 15, "Review the open pull request", null, ago(5, 11, 30), { passes: 2 }),
    t("P", 32, "Buy printer paper", null, ago(12, 18, 2), { passes: 3 }),
    t("S", 9, "Book a room for the study group", null, ago(1, 10, 44)),
    t("P", 33, "Water the plants", null, ago(0, 8, 20)),
  ].map((o, i) => ({ ...o, position: (i + 1) * 1024 }));
  const served = [
    t("W", 13, "Merge the hotfix", null, ago(1, 9, 0), { done: ago(0, 8, 41) }),
    t("U", 2, "Reply to the landlord", null, ago(1, 9, 0), { done: ago(0, 8, 20) }),
    t("S", 7, "Hand in the lab report", null, ago(2, 9, 0), { done: ago(1, 18, 12) }),
    t("P", 30, "Pay the water bill", null, ago(4, 9, 0), { done: ago(2, 12, 3) }),
  ];
  return { id, last: { W: 15, P: 33, S: 9, U: 3 }, tasks: [...tasks, ...served] };
}

const empty = () => ({ id: 0, last: { W: 0, P: 0, S: 0, U: 0 }, tasks: [] });

export function localStore() {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem(KEY));
  } catch {
    /* storage can be blocked */
  }
  if (!data || !Array.isArray(data.tasks)) data = samples();
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* the page still works */
    }
  };

  return {
    local: true,
    async load() {
      const week = Date.now() - 7 * DAY;
      return {
        tasks: structuredClone(data.tasks.filter((t) => !t.dropped && (!t.done || t.done > week))),
        last: { ...data.last },
      };
    },
    async add(t) {
      const number = ++data.last[t.c];
      const row = { ...t, id: ++data.id, number };
      delete row.key;
      data.tasks.push(row);
      save();
      return { id: row.id, number };
    },
    async patch(id, change) {
      const row = data.tasks.find((t) => t.id === id);
      if (!row) return {};
      if (change.c && change.c !== row.c) row.number = ++data.last[change.c];
      Object.assign(row, change);
      save();
      return { number: row.number };
    },
    reset(withSamples) {
      data = withSamples ? samples() : empty();
      save();
    },
  };
}
