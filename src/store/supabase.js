// The line kept in Supabase. Row level security decides what each account sees.
import { createClient } from "@supabase/supabase-js";
import { COUNTERS, letterOf } from "../lib/queue";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY;

export const client =
  url && key
    ? createClient(url, key, {
        global: {
          // Lets a change finish saving when the page is closed right after a swipe.
          fetch: (input, init = {}) =>
            fetch(input, { ...init, keepalive: init.method !== undefined && init.method !== "GET" }),
        },
      })
    : null;

const FIELDS = "id, task, category, number, due_date, created_at, completed, done_at, dropped_at, passes, position";

const fromRow = (r) => ({
  id: r.id,
  c: letterOf(r.category),
  number: r.number,
  text: r.task,
  due: r.due_date,
  at: Date.parse(r.created_at),
  passes: r.passes,
  position: r.position,
  done: r.completed ? Date.parse(r.done_at) : null,
  dropped: r.dropped_at ? Date.parse(r.dropped_at) : null,
});

const time = (ms) => (ms ? new Date(ms).toISOString() : null);
const WRITE = {
  text: (v) => ({ task: v }),
  c: (v) => ({ category: COUNTERS[v] }),
  due: (v) => ({ due_date: v }),
  passes: (v) => ({ passes: v }),
  position: (v) => ({ position: v }),
  done: (v) => ({ completed: !!v, done_at: time(v) }),
  dropped: (v) => ({ dropped_at: time(v) }),
};
const toRow = (t) =>
  Object.assign(
    {},
    ...Object.keys(WRITE)
      .filter((k) => k in t)
      .map((k) => WRITE[k](t[k])),
  );

const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export function supabaseStore(db = client) {
  return {
    local: false,
    async load() {
      const week = new Date(Date.now() - 7 * 864e5).toISOString();
      const [waiting, served, counters] = await Promise.all([
        db.from("todos").select(FIELDS).eq("completed", false).is("dropped_at", null).order("created_at"),
        db.from("todos").select(FIELDS).eq("completed", true).is("dropped_at", null).gte("done_at", week),
        db.from("counters").select("category, last"),
      ]).then((all) => all.map(check));
      const last = { W: 0, P: 0, S: 0, U: 0 };
      counters.forEach((r) => {
        last[letterOf(r.category)] = r.last;
      });
      return { tasks: [...waiting, ...served].map(fromRow), last };
    },
    async add(t) {
      return check(await db.from("todos").insert(toRow(t)).select("id, number").single());
    },
    async patch(id, change) {
      return check(await db.from("todos").update(toRow(change)).eq("id", id).select("number").single());
    },
  };
}
