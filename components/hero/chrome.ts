import { IDEA_NUM, IDEA_STOP, STEPS, type Clock } from "@/lib/machine/clock";
import { WHO_K, type Dbg, type LineUi, type MachineProject, type Zone } from "@/lib/machine/line";
import { clamp, ez, lerp, mv, pad, sg } from "@/lib/machine/math";
import { fill, type MachineText } from "@/lib/machine/text";
import { getView } from "@/lib/view";

// The hero chrome around the line: readout, output strip, project card, patent sheet, name block.
// React renders these nodes; this writes only their transform, opacity and text, and only when a value changed.

type Box = [number, number, number, number];
// VIEW IN 3D draws its border once per page load, when the first project ships
let v3Drawn = false;

export function createChrome(root: HTMLElement, clock: Clock, o: { P: MachineProject[]; text: MachineText; reduce: () => boolean; dbg: Dbg }) {
  const { P, text: tx, dbg } = o;
  const N = P.length;
  const blank = !P[0]?.slug;
  const st = clock.st;
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const el = {
    who: q(".hx-who"),
    read: q(".hx-read"),
    readB: q(".hx-read b"),
    readS: q(".hx-read span"),
    readI: q(".hx-read i"),
    strip: q(".hx-strip"),
    stripL: q(".hx-strip .lbl"),
    ctl: q(".hx-ctl"),
    big: q(".hx-card"),
    bar: q(".hx-card .bar i"),
    nx: q(".hx-card .nx .lbl"),
    keep: q(".hx-card .keep"),
    shut: q(".hx-card .shut"),
    pat: q(".hx-pat"),
    ld: q(".hx-ld"),
    bd: q(".hx-bd"),
  };
  // a remount (a return to the page) starts with no card and no sheet out
  el.big.hidden = el.pat.hidden = el.bd.hidden = true;
  el.ld.style.opacity = "0";
  clock.emit({ card: -1, kept: false });
  const txt: Record<string, string> = {};
  const say = (k: keyof typeof el, t: string) => {
    if (txt[k] === t) return;
    txt[k] = t;
    el[k].textContent = t;
  };
  const stepName = (s: number) => tx.stations[STEPS.indexOf(s as (typeof STEPS)[number])]?.step ?? "";

  let geo: Zone | null = null;
  let readPos: number[] | null = null;
  let trayPos: number[] | null = null;
  let ideaPos: number[] | null = null;
  let patRect: number[] | null = null;
  let rdSz: number[] | null = null;
  let rdKey = "";
  let rdOff = 0;
  let whoK = 0;
  let whoY = 0;
  let whoM: { x: number; y: number; w: number; h: number; c: number[] } | null = null;
  let whoKey = "";

  const zone = (): Zone => {
    const h = root.getBoundingClientRect();
    const ctl = el.ctl.getBoundingClientRect();
    const s = el.strip.getBoundingClientRect();
    const gl = el.who.offsetLeft;
    const top = el.who.offsetTop + el.who.offsetHeight + 12;
    return { x: gl, y: top, w: h.width - 2 * gl, h: ctl.top - h.top - 12 - top, W: h.width, H: h.height, whoH: el.who.offsetHeight, dock: { x: s.left - h.left, y: s.top - h.top, w: s.width, h: s.height } };
  };

  // the card of the project that just came out: on the tray a moment, then above the strip, then into its thumbnail.
  // a = it appears, m = 0 on the tray .. 1 at its place, h = it goes away; pin = kept open, shut = the card the visitor closed
  const cd = { i: -1, a: 0, m: 1, h: 0, w: 0, hh: 0, th: null as number[] | null, top: null as number | null, box: null as Box | null, nx: "", lab: "", over: false, touch: 0, pin: -1, shut: null as number | null };
  const cardHeld = () => cd.i >= 0 && cd.pin < 0 && (cd.over || performance.now() < cd.touch);
  const cardKey = () => Math.floor(st.T - 0.91);
  const openCard = (i: number) => {
    if (blank) return;
    cd.pin = clamp(i | 0, 0, N - 1);
    clock.emit({ kept: true });
  };

  function card(dt: number) {
    const big = el.big;
    const snap = o.reduce();
    let c = blank ? null : st.card;
    if (c && cardKey() === cd.shut) c = null;
    const kept = cd.pin >= 0;
    const want = kept ? cd.pin : c ? c.i : -1;
    if (want >= 0 && want !== cd.i) {
      const nx = P[(want + 1) % N];
      cd.i = want;
      cd.a = cd.h = cd.w = 0;
      cd.m = !kept && c?.at === "tray" ? 0 : 1;
      cd.th = null;
      cd.nx = cd.lab = fill(tx.card.nextUp, { name: `${nx.n} ${nx.name.toUpperCase()}` });
      el.nx.textContent = cd.nx;
      clock.emit({ card: want });
      big.hidden = false;
    }
    cd.top = cd.box = null;
    if (cd.i < 0) return;
    // wait until React has put this project in the card
    if (big.dataset.i !== String(cd.i)) {
      big.style.opacity = "0";
      return;
    }
    if (!cd.w) {
      cd.w = big.offsetWidth;
      cd.hh = big.offsetHeight;
    }
    const go = (v: number, to: number, sec: number) => (snap ? to : v < to ? Math.min(to, v + dt / sec) : Math.max(to, v - dt / sec));
    cd.a = go(cd.a, 1, 0.3);
    if (kept) cd.m = go(cd.m, 1, 0.8);
    else if (c) cd.m = go(cd.m, c.at === "dock" || !trayPos ? 1 : 0, 0.8);
    const live = want === cd.i;
    cd.h = go(cd.h, live ? 0 : 1, 0.45);
    if (!live && cd.h >= 1) {
      big.hidden = true;
      cd.i = -1;
      cd.over = false;
      cd.touch = 0;
      clock.emit({ card: -1 });
      return;
    }
    const g = geo!.dock;
    const dx = g.x + g.w - cd.w;
    const dy = g.y - 14 - cd.hh;
    let x = dx;
    let y = dy;
    let s = 1;
    const e = ez(cd.m);
    let op = ez(cd.a);
    if (trayPos && e < 1) {
      // on the tray the picture of the card lies on the project
      const pw = cd.w - 28;
      const s0 = clamp(trayPos[2] / pw, 0.3, 1);
      const tx0 = clamp(trayPos[0] - (cd.w / 2) * s0, 8, geo!.W - cd.w * s0 - 8);
      const ty0 = clamp(trayPos[1] - (14 + pw * 0.3125) * s0, geo!.y, geo!.y + geo!.h - cd.hh * s0);
      x = lerp(tx0, dx, e);
      y = lerp(ty0, dy, e) - Math.sin(Math.PI * e) * 20;
      s = lerp(s0, 1, e);
    }
    if (cd.h > 0) {
      const qh = ez(cd.h);
      if (cd.m > 0.5) {
        // it goes into its thumbnail in the strip
        if (!cd.th) {
          const t = root.querySelector(`.hx-thumbs [data-i="${cd.i}"]`)?.getBoundingClientRect();
          const hr = root.getBoundingClientRect();
          cd.th = t ? [t.left - hr.left, t.top - hr.top, t.width] : [dx, dy, cd.w];
        }
        x = lerp(x, cd.th[0], qh);
        y = lerp(y, cd.th[1], qh);
        s = lerp(s, cd.th[2] / cd.w, qh);
        op *= 1 - sg(qh, 0.6, 1);
      } else op *= 1 - qh;
    } else if (cd.m > 0.5 || !trayPos) cd.top = dy;
    if (op > 0.3) cd.box = [x, y, cd.w * s, cd.hh * s];
    big.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
    big.style.opacity = op.toFixed(3);
    el.bar.style.width = kept ? "0" : `${((c ? c.w : 1) * 100).toFixed(1)}%`;
    const lab = kept ? tx.card.kept : cardHeld() && clock.auto() ? tx.card.paused : cd.nx;
    if (lab !== cd.lab) {
      cd.lab = lab;
      el.nx.textContent = lab;
    }
  }

  // the patent sheet of a fed idea: one element. Out of the stopped sheet, beside it for about a second,
  // then the same element flies to the centre and is the dialog; BACK flies it back into the sheet, SEND flies it up and off
  const pt = { t: 0, w: 0, h: 0, on: false, ph: "out" as "out" | "modal" | "leave", mt: 0, lt: 0, kind: "back", done: null as null | (() => void) };
  function pat(dt: number) {
    const s = clock.snapshot();
    const p = el.pat;
    if (!s.filed) {
      if (pt.on) {
        pt.on = false;
        p.hidden = true;
        el.ld.style.opacity = el.bd.style.opacity = "0";
        el.bd.hidden = true;
      }
      return;
    }
    if (!pt.on) {
      Object.assign(pt, { on: true, t: 0, w: 0, h: 0, ph: "out", mt: 0, lt: 0, done: null });
      p.hidden = el.bd.hidden = false;
    }
    if (!pt.w) {
      pt.w = p.offsetWidth;
      pt.h = p.offsetHeight;
    }
    const rd = o.reduce();
    const hr = root.getBoundingClientRect();
    pt.t += dt;
    const a = rd ? 1 : Math.min(1, pt.t / 0.7);
    const G = geo!;
    const ip = ideaPos;
    const z = patRect || [G.x, G.y, G.w, G.h];
    const e = ez(a);
    let sc = 1;
    let x: number;
    let y: number;
    const x1 = Math.max(z[0], z[0] + z[2] - pt.w);
    const y1 = Math.max(z[1], z[1] + z[3] - pt.h);
    if (ip) {
      // beside the sheet, on the side with more room
      const hw = ip[2] / 2;
      const right = z[0] + z[2] - (ip[0] + hw);
      const left = ip[0] - hw - z[0];
      x = right >= left ? ip[0] + hw + 28 : ip[0] - hw - 28 - pt.w;
      y = ip[1] - pt.h / 2;
    } else {
      x = x1;
      y = (z[1] + y1) / 2;
    }
    x = clamp(x, z[0], x1);
    y = clamp(y, z[1], y1);
    const d = G.dock;
    if (x + pt.w > d.x - 10 && y + pt.h > d.y - 10) y = Math.max(G.y, d.y - 10 - pt.h);
    // where it comes out of (and goes back into): the idea sheet, small
    const s0 = ip ? clamp(ip[2] / pt.w, 0.15, 1) : 1;
    const x0 = ip ? ip[0] - (pt.w * s0) / 2 : x;
    const y0 = ip ? ip[1] - (pt.h * s0) / 2 : y;
    if (ip && e < 1) {
      x = lerp(x0, x, e);
      y = lerp(y0, y, e);
      sc = lerp(s0, 1, e);
    }
    let op = sg(a, 0, 0.3);
    let bd = 0;
    let lo = e;
    if (pt.ph === "out" && pt.t >= 1 && dbg.pathold == null) {
      pt.ph = "modal";
      clock.emit({ modal: true });
    }
    if (pt.ph !== "out") {
      // the centre of the screen, as large as fits (px in the hero)
      const s1 = Math.min(1.75, (innerWidth - 32) / pt.w, (innerHeight - 96) / pt.h);
      const cx = (innerWidth - pt.w * s1) / 2 - hr.left;
      const cy = (innerHeight - pt.h * s1) / 2 - hr.top;
      pt.mt += dt;
      const m = rd ? 1 : mv(Math.min(1, pt.mt / 0.55));
      x = lerp(x, cx, m);
      y = lerp(y, cy, m);
      sc = lerp(sc, s1, m);
      bd = m;
      lo = e * (1 - m);
      if (pt.ph === "leave") {
        pt.lt += dt;
        const l = rd ? 1 : Math.min(1, pt.lt / 0.4);
        if (pt.kind === "send") y = lerp(y, -hr.top - pt.h * s1 - 40, l * l);
        else {
          const q = mv(l);
          x = lerp(x, x0, q);
          y = lerp(y, y0, q);
          sc = lerp(sc, s0, q);
          op *= 1 - sg(l, 0.5, 1);
        }
        bd *= 1 - l;
        if (l >= 1 && pt.done) {
          const f = pt.done;
          pt.done = null;
          f();
        }
      }
    }
    // fixed, so the dialog is never cut by the hero
    const moving = !rd && (pt.t < 0.7 || (pt.ph !== "out" && pt.mt < 0.55) || pt.ph === "leave");
    p.style.willChange = moving ? "transform" : "auto";
    p.style.transform = `translate(${(x + hr.left).toFixed(1)}px,${(y + hr.top).toFixed(1)}px) scale(${sc.toFixed(4)})`;
    p.style.opacity = op.toFixed(3);
    el.bd.style.opacity = bd.toFixed(3);
    // a leader line from the sheet to the nearest edge of the patent sheet
    const ld = el.ld.style;
    if (ip && lo > 0.001) {
      const px = clamp(ip[0], x, x + pt.w * sc);
      const py = clamp(ip[1], y, y + pt.h * sc);
      const ddx = px - ip[0];
      const ddy = py - ip[1];
      ld.width = `${Math.hypot(ddx, ddy).toFixed(1)}px`;
      ld.opacity = lo.toFixed(3);
      ld.transform = `translate(${ip[0].toFixed(1)}px,${ip[1].toFixed(1)}px) rotate(${Math.atan2(ddy, ddx).toFixed(4)}rad)`;
    } else ld.opacity = "0";
  }
  // BACK flies the sheet back into the idea sheet, SEND flies it up and off; then done()
  function closePat(kind: "back" | "send", done: () => void) {
    if (pt.ph !== "modal") return;
    Object.assign(pt, { ph: "leave", lt: 0, kind, done, mt: Math.max(pt.mt, 0.55) });
  }

  // the name block: top left (k = 0) .. centred over the settled machine (k = 1)
  function who() {
    const w = el.who;
    const kr = Math.round(whoK * 1000) / 1000;
    const key = `${kr}|${Math.round(whoY)}`;
    if (key === whoKey) return;
    whoKey = key;
    if (!whoM) whoM = { x: w.offsetLeft, y: w.offsetTop, w: w.offsetWidth, h: w.offsetHeight, c: [...w.children].map((c) => (c as HTMLElement).offsetWidth) };
    const dx = (geo!.W - whoM.w) / 2 - whoM.x;
    const dy = whoY - whoM.h / 2 - whoM.y;
    w.style.transform = kr ? `translate(${(dx * kr).toFixed(1)}px,${(dy * kr).toFixed(1)}px) scale(${(1 + (WHO_K - 1) * kr).toFixed(4)})` : "";
    [...w.children].forEach((c, i) => ((c as HTMLElement).style.transform = kr ? `translateX(${(((whoM!.w - whoM!.c[i]) / 2) * kr).toFixed(1)}px)` : ""));
    w.classList.toggle("mid", kr > 0.5);
  }

  function frame(dt: number) {
    if (!geo) return;
    const p = P[st.k];
    const idea = st.idea != null;
    const f = clock.ideaF();
    const num = idea ? Math.min(IDEA_NUM, st.f / 0.91) : Math.min(1, st.f / 0.91);
    say("readB", num.toFixed(2));
    say("readS", st.halt === "jam" ? tx.readout.jam : st.halt ? tx.readout.stopped : idea && f >= IDEA_STOP ? tx.readout.needsRey : stepName(st.step));
    say("readI", idea ? (f >= IDEA_STOP ? tx.readout.yourIdeaStopped : tx.readout.yourIdea) : `${p.n} / ${pad(N)}${p.name ? ` · ${p.name.toUpperCase()}` : ""}`);
    // the output strip: the featured projects are there from the start
    const key = `${cd.i}|${st.loop}|${st.done}`;
    if (txt.out !== key) {
      txt.out = key;
      root.querySelectorAll<HTMLElement>(".hx-thumbs [data-i]").forEach((a) => {
        const i = +a.dataset.i!;
        a.toggleAttribute("data-done", i < st.done);
        a.toggleAttribute("data-now", cd.i === i);
      });
      say("stripL", blank ? tx.strip.empty : st.done ? `${tx.strip.title.split(" · ")[0]} · ${fill(tx.strip.count, { n: st.done, total: N })}` : tx.strip.title);
    }
    card(dt);
    pat(dt);
    who();
    if (!v3Drawn && st.T >= 0.91) {
      const b = root.querySelector(".hx-ctl .v3");
      if (b) {
        v3Drawn = true;
        b.classList.add("drawn");
      }
    }
    const r = el.read;
    const po = el.pat.hidden && !clock.snapshot().modal ? "" : "0";
    if (r.style.opacity !== po) r.style.opacity = po;
    if (readPos) {
      r.classList.add("at");
      const rk = `${txt.readS}|${txt.readI}`;
      if (!rdSz || rdKey !== rk) {
        rdKey = rk;
        rdSz = [r.offsetWidth, r.offsetHeight];
      }
      // mid: x is the centre, not the left edge
      const x = clamp(readPos[0] - (readPos[2] ? rdSz[0] / 2 : 0), geo.x, geo.x + geo.w - rdSz[0]);
      const y0 = clamp(readPos[1], 4, geo.y + geo.h - rdSz[1]);
      let y = y0;
      // not on the output strip, not on the card above it, not under the card while it is on the tray
      const by = (cd.top != null ? cd.top : geo.dock.y) - 10;
      const b = cd.box;
      if (x + rdSz[0] > geo.dock.x - 10 && y + rdSz[1] > by) y = by - rdSz[1];
      else if (b && cd.m <= 0.5 && x < b[0] + b[2] + 8 && x + rdSz[0] > b[0] - 8 && y < b[1] + b[3] + 8 && y + rdSz[1] > b[1] - 8) y = Math.max(4, b[1] - 10 - rdSz[1]);
      // it slides to the free place, it does not jump
      rdOff = o.reduce() ? y - y0 : rdOff + (y - y0 - rdOff) * Math.min(1, dt * 12);
      r.style.transform = `translate(${x.toFixed(1)}px,${(y0 + rdOff).toFixed(1)}px)`;
    } else if (r.classList.contains("at")) {
      r.classList.remove("at");
      r.style.transform = "";
    }
  }

  const ui: LineUi = {
    zone: () => geo ?? (geo = zone()),
    readAt: (x, y = 0, mid = false) => void (readPos = x == null ? null : [x, y, mid ? 1 : 0]),
    trayAt: (x, y = 0, w = 0) => void (trayPos = x == null ? null : [x, y, w]),
    ideaAt: (x, y = 0, w = 0) => void (ideaPos = x == null ? null : [x, y, w]),
    patZone: (x, y = 0, w = 0, h = 0) => void (patRect = x == null ? null : [x, y, w, h]),
    who: (k, y) => {
      whoK = clamp(+k || 0, 0, 1);
      whoY = +y || 0;
    },
    openCard,
    reduce: o.reduce,
    mat: () => getView() === "mt",
    whoRect: () => {
      const h = root.getBoundingClientRect();
      const r = el.who.getBoundingClientRect();
      return [r.left - h.left, r.top - h.top, r.width, r.height];
    },
  };

  // the visitor looks at the card (pointer on it, focus in it, a touch on it): the machine waits
  const big = el.big;
  const on: [EventTarget, string, EventListener][] = [
    [big, "pointerenter", (e) => void ((e as PointerEvent).pointerType !== "touch" && (cd.over = true))],
    [big, "pointerleave", () => void (cd.over = false)],
    [big, "pointerdown", (e) => void ((e as PointerEvent).pointerType === "touch" && (cd.touch = performance.now() + 4000))],
    [big, "focusin", () => void (cd.over = true)],
    [big, "focusout", () => void (cd.over = false)],
    [
      el.keep,
      "click",
      () => {
        cd.pin = cd.pin >= 0 ? -1 : cd.i;
        clock.emit({ kept: cd.pin >= 0 });
      },
    ],
    [
      el.shut,
      "click",
      () => {
        if (st.card) cd.shut = cardKey();
        cd.pin = -1;
        cd.over = false;
        cd.touch = 0;
        clock.emit({ kept: false });
      },
    ],
  ];
  on.forEach(([t, n, f]) => t.addEventListener(n, f));

  return {
    ui,
    frame,
    held: cardHeld,
    closePat,
    // a new size: measure everything again (offsets ignore transforms, so the name keeps its place meanwhile)
    size() {
      whoM = null;
      whoKey = "";
      geo = zone();
      rdSz = null;
      cd.w = 0;
      cd.th = null;
      pt.w = 0;
      return geo;
    },
    closeCard() {
      cd.pin = -1;
      cd.shut = cardKey();
      clock.emit({ kept: false });
    },
    destroy() {
      on.forEach(([t, n, f]) => t.removeEventListener(n, f));
    },
  };
}
