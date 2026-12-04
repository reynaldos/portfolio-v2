"use client";

import { reduceMotion } from "@/lib/view";
import "./press.css";

type Opt = { cover?: () => void };

// resolves when the animations end, or after ms at the latest
const done = (A: Animation[], ms: number) => Promise.race([Promise.all(A.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, ms))]);

function layer() {
  let fx = document.getElementById("fx");
  if (!fx) {
    fx = document.createElement("div");
    fx.id = "fx";
    fx.setAttribute("aria-hidden", "true");
    document.body.append(fx);
  }
  return fx;
}

// A platen comes down over the whole page, stamps the text and goes up.
// cover runs while the page is covered (change the page there).
// Reduced motion: the stamp shows 1.5 s, no movement.
export function press(text: string, opt: Opt = {}) {
  const reduce = reduceMotion();
  const w = document.createElement("div");
  w.className = `fx-press${reduce ? " fx-reduce" : ""}`;
  w.innerHTML = '<span class="stamp fx-stamp"></span><div class="fx-plat pt sp"><span>20 · DESIGN PRESS</span><em class="fx-die"></em><b></b></div>';
  const s = w.querySelector<HTMLElement>(".fx-stamp")!;
  const p = w.querySelector<HTMLElement>(".fx-plat")!;
  s.textContent = text;
  w.querySelector(".fx-die")!.textContent = text;
  layer().append(w);
  let covered = false;
  const cover = () => {
    if (covered) return;
    covered = true;
    try {
      opt.cover?.();
    } catch (err) {
      console.error(err);
    }
  };
  const R = "rotate(-6deg)";
  const on = { opacity: 1, transform: R };
  let A: Animation[];
  let ms: number;
  if (reduce) {
    ms = 1500;
    cover();
    A = [s.animate([on, on], { duration: ms, fill: "forwards" })];
  } else {
    ms = 2200;
    const up = "translateY(-101%)";
    const dn = "translateY(0)";
    A = [
      p.animate([{ transform: up, easing: "cubic-bezier(.5,0,1,1)" }, { transform: dn, offset: 0.14 }, { transform: dn, offset: 0.26, easing: "ease-in" }, { transform: up, offset: 0.4 }, { transform: up }], { duration: ms, fill: "forwards" }),
      s.animate([{ opacity: 0, transform: R }, { opacity: 0, transform: R, offset: 0.14 }, { opacity: 1, transform: `${R} scale(1.06)`, offset: 0.15 }, { ...on, offset: 0.2 }, { ...on, offset: 0.88 }, { opacity: 0, transform: R }], { duration: ms, fill: "forwards" }),
    ];
    // the page takes the hit
    document.getElementById("main")?.animate([{ transform: "none" }, { transform: "translateY(6px)", offset: 0.15 }, { transform: "none", offset: 0.22 }, { transform: "none" }], ms);
    setTimeout(cover, ms * 0.2);
  }
  return done(A, ms + 300).then(() => {
    cover();
    w.remove();
  });
}
