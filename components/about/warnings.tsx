"use client";

import { useEffect, useRef, useState } from "react";
import { type Flap, halves, turn } from "@/lib/about";
import { pad } from "@/lib/machine/math";
import type { MachineText } from "@/lib/machine/text";
import { register } from "@/lib/prompt";
import "./warnings.css";

type Text = MachineText["about"];
const WARN_MS = 6000;
const STAGGER = 600; // the WARNING label turns 0.6 s after CAUTION

// Two safety signs whose message panel turns like a split-flap board. Each label has its own 6 s timer
// (only while on screen); a click turns that label now and starts its timer again.
export function Warnings({ lines, text }: { lines: string[]; text: Text }) {
  const n = lines.length;
  const [L, setL] = useState<Flap[]>(() => [0, Math.min(7, n - 1)].map((i) => ({ cur: i, prev: i, n: 0 })));
  const box = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const onScreen = useRef(false);

  const arm = (k: number, ms = WARN_MS) => {
    clearTimeout(timers.current[k]);
    if (onScreen.current)
      timers.current[k] = window.setTimeout(() => {
        setL((l) => turn(l, k, n));
        arm(k);
      }, ms);
  };
  const click = (k: number) => (setL((l) => turn(l, k, n)), arm(k));
  // both labels at once; two lines only swap, so one turn moves both
  const both = () => (setL((l) => (n === 2 ? turn(l, 0, n) : turn(turn(l, 0, n), 1, n))), arm(0), arm(1, WARN_MS + STAGGER));

  useEffect(() => {
    if (n < 2) return;
    const t = timers.current;
    const io = new IntersectionObserver((es) => {
      const en = es[es.length - 1]; // the newest state when entries are batched
      onScreen.current = en.isIntersecting;
      if (!en.isIntersecting) return t.forEach((id) => clearTimeout(id));
      arm(0);
      arm(1, WARN_MS + STAGGER);
    });
    io.observe(box.current!);
    const off = register("warn", { help: "show the next warning", run: () => (both(), "next warning") });
    return () => {
      io.disconnect();
      onScreen.current = false;
      t.forEach((id) => clearTimeout(id));
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- arm and both read refs and the setter; n is the only input
  }, [n]);

  return (
    <div className="ab-wls" ref={box}>
      {L.map((o, k) => {
        const sig = k ? text.warning : text.caution;
        const [c1, c2] = halves(lines[o.cur] ?? "");
        const [p1, p2] = halves(lines[o.prev] ?? "");
        return (
          <button key={k} type="button" className={k ? "ab-wl ab-war" : "ab-wl"} aria-label={`${sig}: ${lines[o.cur]}`} onClick={() => click(k)}>
            <span className="ab-whd" aria-hidden="true">
              <svg width="24" height="21" viewBox="0 0 26 23">
                <path d="M13 1.5 L24.5 21.5 L1.5 21.5 Z" className="ab-wtr" />
                <path d="M13 8.5 L13 14.5" className="ab-wex" />
                <rect x="11.7" y="16.4" width="2.6" height="2.6" className="ab-wdt" />
              </svg>
              <span className="ab-wsg">{sig}</span>
              <span className="ab-wno">
                NO. {pad(o.cur + 1)}/{n}
              </span>
            </span>
            <span className="ab-whz" aria-hidden="true" />
            {/* a new key each turn restarts the flap animation */}
            <span key={o.n} className={o.n ? "ab-wfp go" : "ab-wfp"} aria-hidden="true">
              <span className="ab-wh ab-wht">{c1}</span>
              <span className="ab-wh ab-whb">{p2}</span>
              <span className="ab-wh ab-wft">{p1}</span>
              <span className="ab-wh ab-wfb">{c2}</span>
              <i className="ab-wpn" />
              <i className="ab-wpn" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
