"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { getView, isView, nextView, onView, ORDER, reduceMotion, setView, VIEWS } from "@/lib/view";

// the reel holds the words three times, so a spin can run past all of them once and land
const REEL = [...ORDER, ...ORDER, ...ORDER];
const H = 14;

export const useView = () => useSyncExternalStore(onView, getView, () => "bp" as const);

export function ViewToggle({ className = "" }: { className?: string }) {
  const view = useView();
  const strip = useRef<HTMLSpanElement>(null);
  const last = useRef(view);

  // dev Strict Mode can drop the attribute the head script set; put the saved view back
  useLayoutEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("rs-view");
    } catch {}
    if (isView(saved) && saved !== getView()) {
      document.documentElement.dataset.view = saved;
      dispatchEvent(new Event("view"));
    }
  }, []);

  // spin: past all three words once, slow down, land with a small bounce
  useEffect(() => {
    const el = strip.current;
    const from = ORDER.indexOf(last.current);
    const to = ORDER.indexOf(view);
    last.current = view;
    if (!el) return;
    el.style.transform = `translateY(${-to * H}px)`;
    if (from === to || reduceMotion()) return;
    const steps = ORDER.length + ((to - from + ORDER.length) % ORDER.length);
    const spin = el.animate([{ transform: `translateY(${-from * H}px)` }, { transform: `translateY(${-(from + steps) * H}px)` }], { duration: 600, easing: "cubic-bezier(.25,.7,.3,1.2)" });
    return () => spin.cancel();
  }, [view]);

  return (
    <button type="button" className={`bt sm vbtn ${className}`} onClick={() => setView(nextView(view))} aria-label={`View: ${VIEWS[view]}. Change the view.`}>
      VIEW:
      <span className="reel" aria-hidden="true">
        <span ref={strip}>
          {REEL.map((v, i) => (
            <b key={i}>{VIEWS[v]}</b>
          ))}
        </span>
      </span>
    </button>
  );
}

// The sweep bar. CSS shows it only while a view change runs.
export function PlotBar() {
  return (
    <div id="plot" aria-hidden="true">
      <span className="rd" />
      <i className="car" />
    </div>
  );
}
