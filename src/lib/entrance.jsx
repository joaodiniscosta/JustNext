// How the counter opens: a ticket machine at the top prints while things load. When they are here the line forms, one
// colour after another, and the ticket it was printing tears off and grows into the one at the counter.
// The machine itself is in index.html, so it is there before the app is. For people who asked for less motion
// nothing travels: everything fades in, in the same order.
import { useLayoutEffect } from "react";
import { calm } from "./calm";

const root = document.documentElement;
const find = (name) => document.querySelector(`.printer .${name}`);
const LOWER = 280; // how long the machine takes to come down
let lowered = -LOWER;

/** On a computer everything is here at once, and the machine would be gone before anybody saw it print. */
function printed() {
  const counting = document.querySelector(".slip b")?.getAnimations?.()[0];
  if (!counting || calm() || !matchMedia("(pointer:fine)").matches) return null;
  return new Promise((r) => {
    setTimeout(r, Math.max(0, 1100 - (counting.currentTime || 0)));
  });
}

/** The letters are here, or it has been long enough, and somebody is looking: a tab opened behind others waits. */
export const letters = (async () => {
  const fonts = ["900 100px Tall", "600 17px Sans"].map((f) => document.fonts.load(f).catch(() => {}));
  await Promise.race([
    Promise.all(fonts),
    new Promise((r) => {
      setTimeout(r, 1200);
    }),
  ]);
  await printed();
  if (document.visibilityState === "hidden")
    await new Promise((r) => {
      document.addEventListener("visibilitychange", r, { once: true });
    });
})();

/** The machine is down, and what mounts now is what it was waiting for. */
export const arriving = () => !root.dataset.stage;

/** What mounts next arrives too, but without the machine. */
function reset() {
  clearTimeout(open.end);
  delete root.dataset.stage;
  delete root.dataset.torn;
  root.dataset.bare = "";
}

function lower() {
  if (!("bare" in root.dataset)) return; // it is down since the page opened
  delete root.dataset.bare;
  lowered = performance.now();
}

function open() {
  if (!arriving()) return;
  try {
    sessionStorage.removeItem("again");
  } catch {
    /* see public/first.js */
  }
  queueMicrotask(() => {
    root.dataset.stage = "in";
  }); // once everything that mounts with it has looked
  clearTimeout(open.end);
  open.end = setTimeout(() => {
    root.dataset.stage = "done";
  }, 2000);
}

/** What is on the screen stays there, as a picture, until the new page has covered it. */
function leaveBehind() {
  reset();
  const page = document.getElementById("root");
  const copy = page.cloneNode(true);
  copy.removeAttribute("id");
  copy.className = "behind";
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.querySelectorAll("dialog").forEach((n) => n.remove());
  copy.querySelectorAll("[id],[name]").forEach((n) => {
    n.removeAttribute("id");
    n.removeAttribute("name");
  });
  copy.querySelectorAll("[type=password]").forEach((n) => {
    n.value = "";
  });
  document.querySelectorAll(".behind").forEach((n) => n.remove());
  page.before(copy);
  const clear = () => {
    if (arriving()) setTimeout(clear, 300);
    else setTimeout(() => copy.remove(), 1300);
  };
  setTimeout(clear, 0);
}

/** Goes first in every page that can open. */
export function Opening() {
  useLayoutEffect(() => {
    open();
    return leaveBehind;
  }, []);
  return null;
}

export function Waiting() {
  useLayoutEffect(lower, []);
  return (
    <p className="sr" role="status">
      Opening the counter
    </p>
  );
}

/** The bands of the line arrive one behind the other, from the end of the line. */
export function queueUp(line, bands, plan) {
  const wait = Math.max(0, LOWER - (performance.now() - lowered)) * 0.6;
  const whole = plan.row ? { width: `${plan.long}px` } : { height: `${plan.long}px` };
  const all = bands.map(({ el, from }, i) => {
    if (calm())
      return el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 520,
        delay: 120 + i * 60,
        easing: "ease-out",
        fill: "backwards",
      });
    const cover = i ? {} : whole; // the first one is as long as the line, so it covers all there was before
    const away = `translate${plan.row ? "X" : "Y"}(${plan.long - from}px)`;
    return el.animate(
      [
        { ...cover, transform: away },
        { ...cover, transform: "none" },
      ],
      { duration: 640, delay: wait + i * 62, easing: "cubic-bezier(.6,0,.12,1)", fill: "backwards" },
    );
  });
  // Until the first one is across, what was there before shows behind it.
  line.animate([{ backgroundColor: "transparent" }, { backgroundColor: "transparent" }], {
    duration: calm() ? 640 : wait + 640,
  });
  return all;
}

/** The ticket comes out of the machine, tears off, and grows into its place at the counter. */
export function printOut(hold) {
  if (calm()) {
    hold.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 600,
      delay: 420,
      easing: "ease-out",
      fill: "backwards",
    });
    return;
  }
  const slip = find("slip");
  const slot = find("slab").offsetHeight - 11;
  const zoom = parseFloat(hold.style.zoom) || 1;
  const box = hold.parentElement.getBoundingClientRect();
  const k = slip.offsetWidth / (hold.offsetWidth * zoom);
  const tall = hold.offsetHeight * zoom * k;
  const unit = find("unit").getBoundingClientRect(); // it may still be coming down
  const out = Math.min(tall, Math.max(0, slip.getBoundingClientRect().bottom - unit.top - slot)); // printed already
  const wait = Math.max(0, LOWER - (performance.now() - lowered));
  const at = (middle, turn) =>
    `translate(${(innerWidth / 2 - box.left - box.width / 2) / zoom}px,${(middle - box.top - box.height / 2) / zoom}px) rotate(${turn}deg) scale(${k})`;
  const lines = Math.max(2, Math.ceil((tall - out) / 13));
  root.dataset.torn = "";
  hold.animate(
    [
      { transform: at(slot + out - tall / 2, 0), rotate: "0deg", easing: `steps(${lines},end)` },
      { transform: at(slot + tall / 2, 0), rotate: "0deg", offset: 0.3, easing: "cubic-bezier(.3,0,.4,1)" },
      { transform: at(slot + tall / 2 + 20, 5), rotate: "0deg", offset: 0.42, easing: "cubic-bezier(.45,0,.2,1.18)" },
      { transform: "none", rotate: "-1.6deg" },
    ],
    { duration: 1180, delay: wait, fill: "backwards" },
  );
}

/** The sign on the door is hung on its nail, and swings until it settles. */
export function hangUp(sign) {
  if (calm()) {
    sign.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 600,
      delay: 420,
      easing: "ease-out",
      fill: "backwards",
    });
    return;
  }
  const wait = ("bare" in root.dataset ? 340 : 320) + Math.max(0, LOWER - (performance.now() - lowered));
  sign.animate(
    [
      {
        transform: `translateY(-${Math.round(sign.getBoundingClientRect().bottom)}px) rotate(-5deg)`,
        easing: "cubic-bezier(.3,0,.5,1)",
      },
      { transform: "translateY(12px) rotate(3deg)", offset: 0.4, easing: "ease-in-out" },
      { transform: "translateY(0) rotate(-2.4deg)", offset: 0.56, easing: "ease-in-out" },
      { transform: "translateY(0) rotate(1.4deg)", offset: 0.72, easing: "ease-in-out" },
      { transform: "translateY(0) rotate(-.6deg)", offset: 0.87, easing: "ease-in-out" },
      { transform: "none" },
    ],
    { duration: 1500, delay: wait, fill: "backwards" },
  );
}
