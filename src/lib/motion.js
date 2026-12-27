import { calm } from "./calm";
import { cutTicket } from "./paper";

export const buzz = (pattern) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* no haptics here */
  }
};

function launch(node, style) {
  const copy = node.cloneNode(true);
  copy.classList.add("flying");
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  if (node.closest("[data-keys]")) copy.dataset.keys = "";
  copy.querySelectorAll("[id],[name]").forEach((n) => {
    n.removeAttribute("id");
    n.removeAttribute("name");
  });
  Object.assign(copy.style, style);
  document.body.append(copy);
  setTimeout(() => copy.remove(), 1200);
  return copy;
}

/** Served: the stub tears off and flies to the spike, the rest falls. */
export function ripAway(hold, goal, { holes, sideways }) {
  if (calm()) return;
  const dx = new DOMMatrix(getComputedStyle(hold).transform).e;
  const zoom = parseFloat(hold.style.zoom) || 1;
  const box = hold.parentElement.getBoundingClientRect();
  const w = hold.offsetWidth * zoom;
  const h = hold.offsetHeight * zoom;
  const x = box.left + (box.width - w) / 2;
  const y = box.top + (box.height - h) / 2;
  const end = goal.getBoundingClientRect();
  const push = dx || 60;
  const start = `translate(${dx}px,0) rotate(${(-1.6 + dx * 0.03).toFixed(2)}deg)`;
  const paths = {
    top: [
      { transform: start },
      { transform: `translate(${dx + push * 0.2}px,-46px) rotate(-7deg)`, offset: 0.28 },
      {
        transform: `translate(${end.left + end.width / 2 - x - w / 2}px,${end.top - y - h * 0.18}px) rotate(-22deg) scale(.1)`,
        opacity: 0.9,
      },
    ],
    bottom: [
      { transform: start },
      { transform: `translate(${dx + push * 0.3}px,14px) rotate(3deg)`, offset: 0.2 },
      { transform: `translate(${dx + push * 1.4 + 40}px,${innerHeight}px) rotate(34deg)` },
    ],
  };
  for (const part of ["top", "bottom"]) {
    const copy = launch(hold, {
      left: `${x / zoom}px`,
      top: `${y / zoom}px`,
      width: `${hold.offsetWidth}px`,
      transform: "none",
    });
    cutTicket(copy.firstElementChild, { holes, sideways, part });
    copy.animate(paths[part], {
      duration: part === "top" ? 640 : 760,
      easing: part === "top" ? "cubic-bezier(.5,0,.3,1)" : "cubic-bezier(.5,0,.9,.6)",
      fill: "forwards",
    }).onfinish = () => copy.remove();
  }
  goal.animate([{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }], {
    duration: 220,
    delay: 620,
  });
}

/** A new ticket, torn from the machine, drops and slides into its place in the line. */
export function flyToLine(copyOf, box, band, row) {
  if (calm() || !band) return;
  const copy = launch(copyOf, {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    transform: "none",
  });
  const v = (name) => parseFloat(band.style.getPropertyValue(name)) || 0;
  const tx = v("--x") + v("--bw") / 2 - box.left - box.width / 2;
  const ty = v("--y") + v("--bh") / 2 - box.top - box.height / 2;
  copy.animate(
    [
      { transform: "none" },
      { transform: "translateY(34px) rotate(3deg)", offset: 0.22, easing: "cubic-bezier(.6,0,.3,1)" },
      { transform: `translate(${tx}px,${ty}px) rotate(${row ? -90 : 0}deg) scale(.16)`, opacity: 0.2 },
    ],
    { duration: 720, fill: "forwards" },
  ).onfinish = () => copy.remove();
}

export const nudge = (el) => {
  if (!calm())
    el.animate(
      [
        { transform: "none" },
        { transform: "translateX(-12px)" },
        { transform: "translateX(9px)" },
        { transform: "none" },
      ],
      260,
    );
};
