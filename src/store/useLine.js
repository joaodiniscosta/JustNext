import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { letters } from "../lib/entrance.jsx";
import { indexFor, label, lineOf, ordinal, placeAt } from "../lib/queue";

const newKey = () => `k${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
const FAILED = "That didn’t save. Check your connection.";

/**
 * The state of the line. Changes show at once and are saved one after another
 * in the background; if one fails, the line goes back to what the server has.
 */
export function useLine(store) {
  const [status, setStatus] = useState("loading"); // loading, ready, failed
  const [tasks, setTasks] = useState([]);
  const [last, setLast] = useState({ W: 0, P: 0, S: 0, U: 0 }); // newest number at each counter
  const [calledKey, setCalled] = useState(null);
  const [notice, setNotice] = useState(null); // { text, undo? }

  const live = useRef(tasks);
  const counts = useRef(last);
  const ids = useRef(new Map()); // stable key on screen -> id in the database
  const chain = useRef(Promise.resolve());
  const pending = useRef(0);
  const timer = useRef(0);

  const show = useCallback((next) => {
    live.current = next;
    setTasks(next);
  }, []);

  const count = useCallback((c, number) => {
    counts.current = { ...counts.current, [c]: Math.max(counts.current[c], number) };
    setLast(counts.current);
  }, []);

  const say = useCallback((next, ms = 7000) => {
    clearTimeout(timer.current);
    setNotice(next);
    if (next && ms) timer.current = setTimeout(() => setNotice(null), ms);
  }, []);

  const load = useCallback(async () => {
    const [data] = await Promise.all([store.load(), letters]);
    const known = new Map([...ids.current].map(([k, id]) => [id, k]));
    ids.current = new Map();
    const next = data.tasks.map((t) => {
      const key = known.get(t.id) || newKey();
      ids.current.set(key, t.id);
      return { ...t, key };
    });
    counts.current = data.last;
    setLast(data.last);
    show(next);
    setStatus("ready");
  }, [store, show]);

  const open = useCallback(() => {
    setStatus("loading");
    load().catch((e) => {
      console.error(e);
      setStatus("failed");
    });
  }, [load]);

  useEffect(() => {
    open();
    return () => clearTimeout(timer.current);
  }, [open]);

  // Coming back to the tab picks up what changed on another device.
  useEffect(() => {
    if (store.local) return undefined;
    const refresh = () => {
      if (document.visibilityState === "visible" && pending.current === 0) load().catch(() => {});
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [store, load]);

  const save = useCallback(
    (job, rollback) => {
      pending.current += 1;
      chain.current = chain.current
        .then(job)
        .catch(async (e) => {
          console.error(e);
          rollback();
          say({ text: FAILED }, 0);
          await load().catch(() => setStatus("failed"));
        })
        .finally(() => {
          pending.current -= 1;
        });
    },
    [load, say],
  );

  /** Applies patches ({ key, ...changes }) and returns the patches that undo them. */
  const apply = useCallback(
    (patches) => {
      const before = new Map(live.current.map((t) => [t.key, t]));
      const inverse = patches.map(({ key, ...change }) => {
        const old = before.get(key);
        return { key, ...Object.fromEntries(Object.keys(change).map((k) => [k, old[k]])) };
      });
      const changes = new Map(patches.map(({ key, ...change }) => [key, change]));
      const write = (all) => show(live.current.map((t) => (all.has(t.key) ? { ...t, ...all.get(t.key) } : t)));
      write(changes);
      const rollback = () => write(new Map(inverse.map(({ key, ...old }) => [key, old])));
      patches.forEach(({ key, ...change }) =>
        save(async () => {
          const { number } = await store.patch(ids.current.get(key), change);
          if (change.c && number !== undefined) {
            show(live.current.map((t) => (t.key === key ? { ...t, number } : t)));
            count(change.c, number);
          }
        }, rollback),
      );
      return inverse;
    },
    [count, save, show, store],
  );

  const line = useMemo(() => lineOf(tasks), [tasks]);
  const served = useMemo(() => tasks.filter((t) => t.done && !t.dropped).sort((a, b) => b.done - a.done), [tasks]);

  const actions = useMemo(() => {
    const now = () => lineOf(live.current);
    const undoable = (text, patches) => {
      const inverse = apply(patches);
      say({
        text,
        undo: () => {
          say(null);
          setCalled(null);
          apply(inverse);
        },
      });
    };
    return {
      serve() {
        const [t] = now();
        if (t) undoable(`${label(t)} served.`, [{ key: t.key, done: Date.now() }]);
      },
      /** The first ticket steps back one place and gets a hole punched. */
      pass() {
        const [t, ...rest] = now();
        if (!t) return false;
        if (!rest.length) {
          say({ text: "Nobody else is waiting." }, 3500);
          return false;
        }
        const moves = placeAt(rest, t, 1);
        const passes = t.passes + 1;
        undoable(
          `${label(t)} let one pass${passes > 1 ? `, ${passes} times so far` : ""}.`,
          moves.map((m) => (m.key === t.key ? { ...m, passes } : m)),
        );
        setCalled(null);
        return true;
      },
      call(key) {
        const all = now();
        const t = all.find((o) => o.key === key);
        if (!t || all[0] === t) return;
        say(null);
        apply(
          placeAt(
            all.filter((o) => o !== t),
            t,
            0,
          ),
        );
        setCalled(key);
      },
      drop(key) {
        const t = live.current.find((o) => o.key === key);
        undoable(`${label(t)} dropped.`, [{ key, dropped: Date.now() }]);
      },
      putBack(key) {
        const t = live.current.find((o) => o.key === key);
        const all = now();
        say(null);
        const moves = placeAt(all, t, indexFor(all, t));
        apply(moves.map((m) => (m.key === key ? { ...m, done: null } : m)));
      },
      add({ c, text, due }) {
        const key = newKey();
        const number = counts.current[c] + 1;
        const all = now();
        const t = {
          key,
          id: null,
          c,
          number,
          text,
          due,
          at: Date.now(),
          passes: 0,
          position: null,
          done: null,
          dropped: null,
        };
        const index = indexFor(all, t);
        const moves = placeAt(all, t, index);
        t.position = moves.find((m) => m.key === key).position;
        count(c, number);
        show([...live.current, t]);
        apply(moves.filter((m) => m.key !== key));
        save(
          async () => {
            const row = await store.add(t);
            ids.current.set(key, row.id);
            if (row.number === number) return; // another device took this number first
            count(c, row.number);
            show(live.current.map((o) => (o.key === key ? { ...o, number: row.number } : o)));
          },
          () => show(live.current.filter((o) => o.key !== key)),
        );
        say({
          text: `${label(t)} joined the line${index ? `, ${ordinal(index + 1)}` : " and goes first"}.`,
          undo: () => {
            say(null);
            apply([{ key, dropped: Date.now() }]);
          },
        });
        return key;
      },
      edit(key, { c, text, due }) {
        const t = live.current.find((o) => o.key === key);
        const change = { key };
        if (text !== t.text) change.text = text;
        if (due !== t.due) change.due = due;
        if (c !== t.c) change.c = c;
        if (Object.keys(change).length === 1) return;
        const rest = now().filter((o) => o.key !== key);
        const moved = "due" in change || "c" in change;
        const next = { ...t, ...change };
        const moves = moved ? placeAt(rest, next, indexFor(rest, next)) : [];
        say(null);
        apply([...moves.filter((m) => m.key !== key), { ...change, ...moves.find((m) => m.key === key) }]);
      },
      dismiss() {
        say(null);
      },
    };
  }, [apply, count, save, say, show, store]);

  return { status, line, served, last, calledKey, notice, actions, reopen: open };
}
