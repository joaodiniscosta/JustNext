import { useEffect, useState } from "react";
import { screenSize, watchScreen } from "../lib/screen";

// How the line fits this screen: bands side by side on wide ones, stacked on tall ones.
function measure() {
  const { W, H } = screenSize();
  const row = W >= 1000 ? W > H * 0.9 : W > H * 1.05;
  const k = row ? Math.min(1.15, Math.max(0.5, W / 1440)) : Math.min(1.5, Math.max(0.82, H / 844));
  const sizes = (row ? [156, 112, 82, 60, 46, 36] : [62, 46, 34, 26, 20]).map((s) => Math.round(s * k));
  const room =
    !row && H < 500
      ? 1
      : !row && H < 600
        ? 2
        : !row && H < 700
          ? 3
          : row && W < 700
            ? 2
            : row && W < 900
              ? 4
              : sizes.length;
  return {
    W,
    H,
    row,
    sideways: row && H < 560,
    long: row ? W : H,
    sizes: sizes.slice(0, room),
    stripes: sizes,
    end: Math.round((row ? 116 : 66) * k),
  };
}

export function usePlan() {
  const [plan, setPlan] = useState(measure);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setPlan((old) => {
          const next = measure();
          return next.W === old.W && next.H === old.H ? old : next;
        }),
      );
    };
    const stop = watchScreen(update);
    return () => {
      stop();
      cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle("sideways", plan.sideways);
  }, [plan.sideways]);
  return plan;
}
