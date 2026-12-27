// The outline of a ticket: perforated top, zigzag cut, a dotted line to tear
// along, and one punched hole for each time it let someone pass.
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const TOOTH = 11;

/** part: "all", or "top" and "bottom" once the ticket has torn in two. */
export function outline(w, h, perf, holes = 0, { sideways = false, part = "all" } = {}) {
  const long = sideways ? h : w;
  const deep = sideways ? w : h;
  const at = (a, b) => (sideways ? `${b} ${a}` : `${a} ${b}`); // a runs along the cut, b towards it
  const from = part === "bottom" ? perf : 0;
  const to = part === "top" ? perf : deep;
  const n = Math.round(long / TOOTH);
  const step = long / n;
  let d = `M${at(0, from)}L${at(long, from)}`;
  if (part === "top") d += `L${at(long, to)}L${at(0, to)}Z`;
  else {
    d += `L${at(long, to - 7)}`;
    for (let i = n; i > 0; i--) d += `L${at((i - 0.5) * step, to)}L${at((i - 1) * step, to - 7)}`;
    d += "Z";
  }
  const spot = (a, b, r) => (sideways ? dot(b, a, r) : dot(a, b, r));
  if (part !== "bottom") for (let a = 8; a < long; a += 11) d += spot(a, perf, 2.4) + spot(a, 0, 2.4);
  if (part !== "top") for (let i = 0; i < holes; i++) d += dot(w - 24 - i * 25, h - 26, 8);
  return `path(evenodd, "${d}")`;
}

/** Sets the number as large as the stub allows, whatever its letters. */
function fitNumber(ticket, stub, room) {
  const no = ticket.querySelector(".no");
  const css = getComputedStyle(stub);
  const inner = stub.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  no.style.setProperty("--no", "100px");
  const w = no.offsetWidth;
  if (w) no.style.setProperty("--no", `${Math.min((inner / w) * 100, room / 0.74).toFixed(1)}px`);
}

export function cutTicket(ticket, { holes = 0, sideways = false, part = "all", room } = {}) {
  const stub = ticket.querySelector(".stub");
  if (room) fitNumber(ticket, stub, room);
  const w = ticket.offsetWidth;
  const h = ticket.offsetHeight;
  if (w && h)
    ticket.style.clipPath = outline(w, h, sideways ? stub.offsetWidth : stub.offsetHeight, holes, { sideways, part });
}
