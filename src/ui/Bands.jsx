import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { arriving, queueUp } from "../lib/entrance.jsx";
import { calm } from "../lib/calm";

const SLIDE = { duration: 620, easing: "cubic-bezier(.7,0,.16,1)" };

/**
 * Slides every band from where it is on screen to where it belongs. This is not
 * a CSS transition because reordering re-inserts nodes, which restarts those.
 */
function useSlide(root, bands, plan) {
  const memory = useRef(new Map());
  const lastPlan = useRef(null);
  useLayoutEffect(() => {
    const old = memory.current;
    const opening = !lastPlan.current && arriving();
    const jump = calm() || (lastPlan.current && lastPlan.current !== plan); // no sliding while the window resizes
    lastPlan.current = plan;
    if (opening) {
      const all = bands.map((b) => {
        const { "--x": left, "--y": top, "--bw": width, "--bh": height } = b.style;
        return {
          el: root.current.querySelector(`[data-band="${b.key}"]`),
          from: parseFloat(plan.row ? left : top),
          to: { left, top, width, height },
        };
      });
      const slides = queueUp(root.current, all, plan);
      memory.current = new Map(
        bands.map((b, i) => [b.key, { to: all[i].to, fontSize: b.style["--n"], slide: slides[i] }]),
      );
      return;
    }
    memory.current = new Map(
      bands.map((b) => {
        const el = root.current.querySelector(`[data-band="${b.key}"]`);
        const text = el.querySelector("b");
        const { "--x": left, "--y": top, "--bw": width, "--bh": height, "--n": fontSize } = b.style;
        const to = { left, top, width, height };
        const was = old.get(b.key);
        let from = was?.to;
        if (was?.slide?.playState === "running") {
          const now = getComputedStyle(el);
          from = { left: now.left, top: now.top, width: now.width, height: now.height };
        }
        // A new band grows out of its own far edge.
        from ??= plan.row
          ? { ...to, left: `calc(${left} + ${width})`, width: "0px" }
          : { ...to, top: `calc(${top} + ${height})`, height: "0px" };
        was?.slide?.cancel();
        const moves = !jump && Object.keys(to).some((k) => from[k] !== to[k]);
        const slide = moves ? el.animate([from, to], SLIDE) : null;
        if (moves && was && text && was.fontSize !== fontSize)
          text.animate([{ fontSize: was.fontSize }, { fontSize }], SLIDE);
        return [b.key, { to, fontSize, slide }];
      }),
    );
  }, [root, bands, plan]);
}

/**
 * The line as bands of colour. The first band is the counter and takes what the
 * others leave; `items` are { key, cls, size, ink, no, text, label, onClick }.
 */
export default function Bands({ plan, main, items, label }) {
  const root = useRef(null);
  const bands = useMemo(() => {
    const used = items.reduce((sum, b) => sum + b.size, 0);
    let at = 0;
    return [{ ...main, size: plan.long - used, ink: plan.sizes[0], now: true }, ...items].map((b, i, all) => {
      const place = plan.row
        ? { "--x": `${at}px`, "--y": "0px", "--bw": `${b.size}px`, "--bh": `${plan.H}px` }
        : { "--x": "0px", "--y": `${at}px`, "--bw": `${plan.W}px`, "--bh": `${b.size}px` };
      at += b.size;
      const ink = b.ink ?? b.size;
      return {
        ...b,
        edge: i > 0 && b.key !== "take" && all[i - 1].cls === b.cls, // two of the same colour need a line between them
        style: {
          ...place,
          zIndex: i + 1,
          "--n": `${Math.round(ink * (plan.row ? 0.92 : 0.86))}px`,
          "--t": `${Math.round(plan.row ? Math.min(24, Math.max(15, ink * 0.19)) : Math.min(21, Math.max(15, ink * 0.33)))}px`,
        },
      };
    });
  }, [main, items, plan]);
  useSlide(root, bands, plan);

  // A band that leaves stays underneath until the others have slid over it.
  const names = bands.map((b) => b.key).join();
  const [shown, setShown] = useState({ names, bands });
  const [gone, setGone] = useState([]);
  if (shown.names !== names) {
    setGone(shown.bands.filter((b) => !bands.some((o) => o.key === b.key)));
    setShown({ names, bands });
  }
  useEffect(() => {
    if (!gone.length) return undefined;
    const t = setTimeout(() => setGone([]), 700);
    return () => clearTimeout(t);
  }, [gone]);

  useLayoutEffect(() => {
    const colour = getComputedStyle(root.current).backgroundColor;
    document.querySelector('meta[name="theme-color"]').content = colour;
    // Whatever a phone shows below the page is the colour that the page ends in.
    const edge = plan.row ? colour : getComputedStyle(root.current.lastElementChild).backgroundColor;
    const dye = () => {
      document.body.style.backgroundColor = edge;
    };
    if (!arriving()) {
      dye();
      return undefined;
    }
    const wait = setTimeout(dye, 1300); // the first page slides in over the one before it
    return () => clearTimeout(wait);
  }, [main.cls, plan.row]);

  const all = [...gone.filter((g) => !bands.some((b) => b.key === g.key)).map((g) => ({ ...g, left: true })), ...bands];
  return (
    <div ref={root} className={`line ${main.cls}${plan.row ? " is-row" : ""}`} role="group" aria-label={label}>
      {all.map((b) => {
        const still = b.now || b.left;
        return (
          <button
            key={b.key}
            type="button"
            data-band={b.key}
            className={`band ${b.cls}${b.now ? " is-now" : ""}${b.left ? " is-gone" : ""}${b.edge ? " edge" : ""}`}
            style={b.left ? { ...b.style, zIndex: 0 } : b.style}
            tabIndex={still || !b.onClick ? -1 : undefined}
            aria-hidden={still || !b.onClick || undefined}
            aria-label={still ? undefined : b.label}
            title={b.title}
            onClick={still ? undefined : b.onClick}
          >
            <span className="lab">
              {b.no && <b>{b.no}</b>}
              {b.text && (b.ink ?? b.size) >= 30 && <span>{b.text}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
