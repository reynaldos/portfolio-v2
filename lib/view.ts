// The three views. Client only: it reads and writes <html data-view>.
export const VIEWS = { bp: "BLUEPRINT", pp: "PAPER", mt: "MAT" } as const;
export type View = keyof typeof VIEWS;
export const ORDER = Object.keys(VIEWS) as View[];

export const isView = (v: unknown): v is View => typeof v === "string" && v in VIEWS;
export const getView = (): View => {
  const v = document.documentElement.dataset.view;
  return isView(v) ? v : "bp";
};
export const nextView = (v: View) => ORDER[(ORDER.indexOf(v) + 1) % ORDER.length];
export const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// SVG and canvas code re-reads its colours on this event
export function onView(cb: () => void) {
  addEventListener("view", cb);
  return () => removeEventListener("view", cb);
}

// The plot sweep: the new view shows behind a plotter bar, then images take their colour (CSS in globals.css)
const INK_MS = 2050;
let inkTimer = 0;

export function setView(v: View) {
  const root = document.documentElement;
  if (getView() === v) return;
  try {
    localStorage.setItem("rs-view", v);
  } catch {}
  const apply = () => {
    root.dataset.view = v;
    dispatchEvent(new Event("view"));
  };
  if (reduceMotion() || !document.startViewTransition) return apply();
  const tag = document.querySelector("#plot .rd");
  if (tag) tag.textContent = `90 · PLOTTING ${VIEWS[v]}`;
  clearTimeout(inkTimer);
  document.startViewTransition(() => {
    apply();
    root.dataset.plot = "";
  });
  inkTimer = window.setTimeout(() => delete root.dataset.plot, INK_MS);
}
