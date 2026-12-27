// How big the screen is, whatever a phone's keyboard does.
// On an iPhone innerHeight shrinks while the keyboard is up, and nobody says when it goes away. So the page is measured
// with an element that is as tall as the screen in CSS, which the keyboard doesn't touch.
let probe = null;
function ruler() {
  if (!probe?.isConnected) {
    probe = document.createElement("div");
    probe.className = "ruler";
    probe.setAttribute("aria-hidden", "true");
    document.body.append(probe);
  }
  return probe;
}

export const screenSize = () => ({ W: ruler().clientWidth || innerWidth, H: ruler().clientHeight || innerHeight });

export function watchScreen(change) {
  const size = new ResizeObserver(change);
  size.observe(ruler());
  addEventListener("resize", change);
  return () => {
    size.disconnect();
    removeEventListener("resize", change);
  };
}

const TOOLBAR = 140; // a browser's own bars take less than this, a keyboard takes more

/** Keeps `el` in the part of the screen that the keyboard leaves free, and marks it with data-keys. */
export function stayAboveKeys(el) {
  const seen = window.visualViewport;
  if (!seen) return () => {};
  const fit = () => {
    const up = seen.scale < 1.05 && screenSize().H - seen.height > TOOLBAR;
    el.style.top = up ? `${seen.offsetTop}px` : "";
    el.style.height = up ? `${seen.height}px` : "";
    if (up !== "keys" in el.dataset) {
      el.toggleAttribute("data-keys", up);
      el.dispatchEvent(new Event("keys"));
    }
  };
  fit();
  seen.addEventListener("resize", fit);
  seen.addEventListener("scroll", fit);
  return () => {
    seen.removeEventListener("resize", fit);
    seen.removeEventListener("scroll", fit);
  };
}

// To show a field, a phone may push the whole page up. This page never scrolls, so afterwards it goes back.
addEventListener("focusout", () => {
  for (const wait of [60, 400])
    setTimeout(() => {
      if (!document.activeElement?.matches("input,textarea")) scrollTo(0, 0);
    }, wait);
});
