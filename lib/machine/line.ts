import { DRAW_LEN, INTRO_K, STEPS, type St } from "./clock";
import { buildScene, miniMap, stack } from "./line-draw";
import { ARM, ARML, CHH, CHR, CHV, GH, GTX, IRA, LINE_MID, LINE_W, NTG, PER, PIV, PSP, RRA, SLOT, STX, STY, SW, TILT, WB, WT, XB0, XT, YAW, armAngle, camBase, camT, carrierArm, carrierS, chainPath, crank, frame3, gearAngle, introWide, lampOn, LAMP_AT, loopPose, LT, needle, plotter, pressTh, probe, pusher, pusherStop, settleTarget, sheetPose, tagX, trayCardX, trayCount, xray } from "./line-pose";
import { clamp, ez, lerp, mv, R2D, sg, TAU } from "./math";
import type { Line3d } from "./line3d";
import { fill, type MachineText } from "./text";

// The 2D line of hero D: a side elevation of an endless machine. Built once, then frame(st, dt) writes only what moved.

export type MachineProject = { n: string; slug: string; name: string; line: string; stack: string[]; type: string; cover: string; alt: string };
// the name block's scale when it is centred over the settled machine
export const WHO_K = 1.2;

export type Zone = { x: number; y: number; w: number; h: number; W: number; H: number; whoH: number; dock: { x: number; y: number; w: number; h: number } };
export type Dbg = Record<string, string>;
// what the line tells the hero shell each frame (px in the hero); null clears
export type LineUi = {
  zone(): Zone;
  readAt(x: number | null, y?: number, mid?: boolean): void;
  trayAt(x: number | null, y?: number, w?: number): void;
  ideaAt(x: number | null, y?: number, w?: number): void;
  patZone(x: number | null, y?: number, w?: number, h?: number): void;
  who(k: number, y: number): void;
  openCard(i: number): void;
  reduce(): boolean;
  mat(): boolean;
  // the name block now, px in the hero: the DETAIL window keeps clear of it
  whoRect(): [number, number, number, number];
};
export type Line = ReturnType<typeof mountLine>;

type Spring = { x: number | null; v: number; k: number; z: number; lo: number | null; hi: number | null };
type El = SVGElement & { style: CSSStyleDeclaration };
const NS = "http://www.w3.org/2000/svg";
const S = (k: number, z: number, lo: number | null = null, hi: number | null = null): Spring => ({ x: null, v: 0, k, z, lo, hi });
let seq = 0;

// opt.fresh = the first visit of this session: it draws itself and opens on the wide view
export function mountLine(host: HTMLElement, opt: { P: MachineProject[]; text: MachineText; ui: LineUi; settle: boolean; fresh: boolean; dbg: Dbg }) {
  const { P, text: tx, ui, dbg } = opt;
  const N = P.length;
  const uid = `vd${++seq}`;
  // the 3D view: zOn = wanted, zp = the swing from the side view (0) to 3D (1); g3 joins once three.js has loaded
  let g3: Line3d | null = null;
  let zOn = false;
  let zp = 0;
  let zt = 0;
  // the 3D orbit (degrees on top of the default angle); it eases back 2.5 s after a drag
  const OB3 = { y: dbg.orb != null ? +dbg.orb || 0 : 0, p: dbg.orbp != null ? +dbg.orbp || 0 : 0, t: 0, hold: dbg.orb != null || dbg.orbp != null };
  let ptr: number[] | null = null;
  const mk = (cl: string) => {
    const n = document.createElementNS(NS, "svg");
    n.setAttribute("class", `vc-svg ${cl}`);
    n.setAttribute("aria-hidden", "true");
    return n;
  };
  host.classList.add("vc-host");
  const view = document.createElement("div");
  const lay = document.createElement("div");
  view.className = "vc-view";
  lay.className = "vc-lay";
  const sB = mk("vc-ly");
  const sM = mk("vc-ly");
  const sF = mk("vc-ly");
  const svg = mk("vc-ovl");
  const svgs = [sB, sM, sF, svg];
  lay.append(sB, sM, sF);
  view.appendChild(lay);
  host.append(view, svg);
  const sc = buildScene(tx, uid);
  sB.innerHTML = sc.back;
  sM.innerHTML = sc.mid;
  sF.innerHTML = sc.front;
  svg.innerHTML = sc.ovl;
  // DETAIL A: a round window with a live loupe that fits one station (settled view, pointer devices, full motion)
  svg.insertAdjacentHTML(
    "beforeend",
    `<g class="vc-det" data-k="det"><circle class="vc-dm" data-k="dm"/><text class="vc-dml" data-k="dml"></text><path class="vc-dl" data-k="dl"/>` +
      `<clipPath id="${uid}-dc"><circle data-k="dcc"/></clipPath><circle class="vc-dbg" data-k="dbg"/>` +
      `<g clip-path="url(#${uid}-dc)"><use href="#${uid}-m0" data-k="dz"/></g><circle class="vc-dring" data-k="dring"/>` +
      `<text class="vc-dcap" data-k="dcap"></text><text class="vc-dsc" text-anchor="end" data-k="dsc"></text><path class="vc-dbar" data-k="dbar"/></g>`,
  );
  const E: Record<string, El> = {};
  host.querySelectorAll<El>("[data-k]").forEach((n) => (E[n.getAttribute("data-k")!] = n));
  const idl = sM.querySelectorAll<El>(".vc-idl");
  const dpool = [...E.dpool.children].map((n) => {
    const h = n.firstChild as El;
    return { o: n as El, h, f: h.children[0] as El, b: h.children[1] as El, k: 0, tf: "", hf: "" };
  });
  const dsp: Record<string, Spring> = {};
  // the live copies of the machine; only the ones in view keep their href (each copy is re-cloned on every change)
  const copies = [...sM.querySelectorAll<SVGUseElement>(".vc-cp")].map((n) => ({ n, x: +n.getAttribute("x")!, on: true }));
  const copyHref = copies[0].n.getAttribute("href")!;
  // the DETAIL loupe is another clone of the whole machine: unlinked until it opens, so it is not re-cloned for nothing
  const dzHref = E.dz.getAttribute("href")!;
  E.dz.removeAttribute("href");
  let dzOff = 0;
  // write only what changed: every write inside the machine re-clones its copies
  const last = new WeakMap<Element, Record<string, string>>();
  const A = (n: Element, k: string, v: string | number) => {
    const c = last.get(n) ?? (last.set(n, {}), last.get(n)!);
    const s = String(v);
    if (c[k] === s) return;
    c[k] = s;
    n.setAttribute(k, s);
  };
  const RA = (n: Element, k: string) => {
    delete last.get(n)?.[k];
    n.removeAttribute(k);
  };
  const TF = (n: Element, v: string) => A(n, "transform", v);
  const TX = (n: Element, v: string) => {
    if (n.textContent !== v) n.textContent = v;
  };

  // draw-on: outlines get a pen dash, then fills, then details fade in, slot by slot. The <use> copies mirror it.
  // CSS runs it (hero.css .vc-pl/.vc-pf/.vc-pd): each slot gets only its start time, once. A per-frame write inside
  // the machine re-clones every <use> copy, and Safari then redraws the whole machine on every frame of the intro
  const slots = [...host.querySelectorAll<El>("[data-d]")];
  const PEN = ".vc-o,.vc-r,.vc-paper,.vc-belt,.vc-w,.vc-ln,.vc-i,.vc-lamp,.vc-bk line,.vc-fl";
  const FIL = ".vc-o,.vc-r,.vc-paper,.vc-k,.vc-lamp,.vc-stp,.vc-xr";
  const DET = "text,image,.vc-d,.vc-c,.vc-bolt,.vc-xb,.vc-xtr,.vc-xl,.vc-spf,.vc-cl,.vc-chn,.vc-vb";
  let drawT = 0;
  let drawing = false;
  function drawStart() {
    // a replay during the draw: clear it and flush, so the animations start again
    if (drawing) {
      drawDone();
      void host.getBoundingClientRect();
    }
    drawing = true;
    drawT = 0;
    host.style.setProperty("--vk", `${INTRO_K}`);
    slots.forEach((n) => {
      // the slot's start: the pen of slot d starts at d × 0.07 of the draw
      n.style.setProperty("--vd", `${(+n.getAttribute("data-d")! * 0.07 * DRAW_LEN).toFixed(3)}s`);
      n.querySelectorAll(PEN).forEach((e) => {
        e.setAttribute("pathLength", "1");
        e.classList.add("vc-pl");
      });
      n.querySelectorAll(FIL).forEach((e) => e.classList.add("vc-pf"));
      n.querySelectorAll(DET).forEach((e) => {
        if (!e.hasAttribute("opacity") && !e.closest("[opacity]")) e.classList.add("vc-pd");
      });
    });
  }
  // the balloons sit outside the machine, so they can still follow the frame clock
  function drawOn(dp: number) {
    for (let j = 0; j < 7; j++) E[`bl${j}`].style.opacity = sg(dp, (j + 1) * 0.07 + 0.2, (j + 1) * 0.07 + 0.45).toFixed(3);
  }
  function drawDone() {
    drawing = false;
    slots.forEach((n) => n.style.removeProperty("--vd"));
    host.style.removeProperty("--vo");
    host.style.removeProperty("--vk");
    host.classList.remove("vc-freeze");
    host.querySelectorAll(".vc-pl,.vc-pf,.vc-pd").forEach((e) => {
      e.removeAttribute("pathLength");
      e.classList.remove("vc-pl", "vc-pf", "vc-pd");
    });
    for (let j = 0; j < 7; j++) E[`bl${j}`].style.opacity = "";
  }
  if ((opt.fresh && !ui.reduce()) || dbg.draw != null) drawStart();
  // ?dbg=draw:<0..1> holds the draw at that point: the animations stand paused, wound on by the offset
  if (dbg.draw != null) {
    host.classList.add("vc-freeze");
    host.style.setProperty("--vo", `${(-clamp(parseFloat(dbg.draw) || 0, 0, 1) * DRAW_LEN).toFixed(3)}s`);
  }

  // gear covers: one open state per station (1..5 = 15..50). cover:1 opens all, cover:20 one
  const cover = STX.map((_, j) => j > 0 && j < 6 && (dbg.cover === "1" || dbg.cover === tx.stations[j].no));
  // hit buttons over the parts that react (gear housings, finished sheets in the tray); only the ones in view exist for Tab
  let mvd = 0;
  let hov: string | null = dbg.hover === "tray" ? "tray" : null;
  let hitN = 0;
  let pulse = 0;
  let pulsed = false;
  const touch = matchMedia("(hover: none)").matches;
  const hits = Array.from({ length: 8 }, () => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "vc-hit";
    b.hidden = true;
    const on = () => (hov = b.dataset.t ?? null);
    const off = () => {
      if (hov === b.dataset.t) hov = null;
    };
    b.addEventListener("pointerenter", on);
    b.addEventListener("pointerleave", off);
    b.addEventListener("focus", on);
    b.addEventListener("blur", off);
    b.addEventListener("click", (e) => {
      // a click at the end of a drag is not a click; a key press always is
      if (mvd > 6 && e.detail) return;
      const tk = b.dataset.t ?? "";
      if (tk.startsWith("cv")) {
        const jn = (((+tk.slice(2) % 8) + 8) % 8) as number;
        cover[jn] = !cover[jn];
      } else ui.openCard(+tk.slice(1));
    });
    host.appendChild(b);
    return b;
  });
  function hit(tk: string, lab: string, q: number[], pr?: boolean) {
    const b = hits[hitN++];
    if (!b) return;
    if (b.dataset.t !== tk || b.dataset.l !== lab) {
      b.dataset.t = tk;
      b.dataset.l = lab;
      b.setAttribute("aria-label", lab);
      if (pr == null) b.removeAttribute("aria-pressed");
      else b.setAttribute("aria-pressed", String(pr));
    }
    b.hidden = false;
    b.style.cssText = `width:${(q[2] - q[0]).toFixed(0)}px;height:${(q[3] - q[1]).toFixed(0)}px;transform:translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;
  }

  // station buttons for DETAIL A: hover or focus opens it, leave, blur or Esc closes it
  let det: number | null = dbg.detail != null ? STX.findIndex((_, j) => tx.stations[j].no === dbg.detail) : null;
  if (det != null && det < 0) det = null;
  const stns = touch
    ? []
    : STX.map((_, j) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "vc-stn";
        b.hidden = true;
        b.setAttribute("aria-label", fill(tx.detail.caption, { no: tx.stations[j].no, label: tx.stations[j].label }));
        const on = () => (det = j);
        const off = () => {
          if (det === j) det = null;
        };
        b.addEventListener("pointerenter", on);
        b.addEventListener("pointerleave", off);
        b.addEventListener("focus", on);
        b.addEventListener("blur", off);
        host.appendChild(b);
        return b;
      });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && det != null) det = null;
  };
  document.addEventListener("keydown", onKey);

  // side view: a sideways drag slides the camera along the line, up to one station each way; it eases back after release
  const PN = { x: dbg.pan != null ? 600 * clamp(+dbg.pan, -1, 1) : 0, t: 0, hold: dbg.pan != null };
  const OB = { on: false, cap: false, x: 0, y: 0, id: 0 };
  const onDown = (e: PointerEvent) => {
    if (e.button) return;
    mvd = 0;
    OB.on = true;
    OB.cap = false;
    OB.x = e.clientX;
    OB.y = e.clientY;
    OB.id = e.pointerId;
  };
  const onMove = (e: PointerEvent) => {
    const hr = host.getBoundingClientRect();
    ptr = [e.clientX - hr.left, e.clientY - hr.top];
    if (!OB.on) return;
    const dx = e.clientX - OB.x;
    mvd += Math.abs(dx) + Math.abs(e.clientY - OB.y);
    // capture only once it is a drag, so a plain click still reaches the part under it
    if (!OB.cap && mvd > 6 && (!L.settled || zOn)) {
      OB.cap = true;
      host.classList.add("vc-drag");
      try {
        host.setPointerCapture(OB.id);
      } catch {}
    }
    if (OB.cap && zOn) {
      OB3.y = clamp(OB3.y + dx * 0.1, -20, 14);
      OB3.p = clamp(OB3.p + (e.clientY - OB.y) * 0.08, -12, 16);
      OB3.t = 2.5;
      OB3.hold = false;
    } else if (OB.cap) {
      PN.x = clamp(PN.x - dx / (L.se || 1), -600, 600);
      PN.t = 2.5;
      PN.hold = false;
    }
    OB.x = e.clientX;
    OB.y = e.clientY;
  };
  const onLeave = () => (ptr = null);
  const onUp = () => {
    if (!OB.on) return;
    OB.on = false;
    host.classList.remove("vc-drag");
  };
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerup", onUp);
  host.addEventListener("pointercancel", onUp);
  host.addEventListener("pointerleave", onLeave);
  P.forEach((q, j) => (q.cover ? A(E[`ti${j}`], "href", q.cover) : RA(E[`ti${j}`], "href")));
  for (let j = N; j < 4; j++) RA(E[`ti${j}`], "href");

  // springs follow the pure targets; reduced motion = no springs
  let rd = false;
  function sp(o: Spring, tg: number, dt: number) {
    if (rd || o.x == null || !dt) {
      o.x = tg;
      o.v = 0;
      return tg;
    }
    const n = Math.ceil(dt / 0.008);
    const h = dt / n;
    const cc = 2 * o.z * Math.sqrt(o.k);
    for (let i = 0; i < n; i++) {
      o.v += (o.k * (tg - o.x) - cc * o.v) * h;
      o.x += o.v * h;
      if (o.hi != null && o.x > o.hi) {
        o.x = o.hi;
        if (o.v > 0) o.v *= -0.32;
      }
      if (o.lo != null && o.x < o.lo) {
        o.x = o.lo;
        if (o.v < 0) o.v *= -0.32;
      }
    }
    return o.x;
  }
  const SP: Record<string, Spring> = {
    cam: S(7, 1),
    lean: S(42, 0.22),
    bob: S(160, 0.3),
    fw: S(90, 0.5),
    shake: S(500, 0.18),
    gB: S(140, 0.62),
    gH: S(500, 0.7),
    p0: S(260, 0.35, null, 18),
    p1: S(260, 0.35, null, 18),
    p2: S(260, 0.35, null, 18),
    nd: S(70, 0.28),
    arm: S(150, 0.45, null, ARM),
    hs: S(50, 0.2),
    pad: S(260, 0.6),
    cv: S(60, 0.38),
    ih: S(40, 1),
    tl0: S(200, 0.5),
    tl1: S(200, 0.5),
    tl2: S(200, 0.5),
    tl3: S(200, 0.5),
  };
  const tags = [0, 1, 2, 3, 4].map((i) => S(5 + i * 0.9, 0.08));
  const snapAll = () => {
    Object.values(SP).forEach((o) => (o.x = null));
    tags.forEach((o) => (o.x = null));
  };
  // L: layout and the last written values
  const L = {
    s: 1, ax: 0, oy: 0, W: 0, H: 0, sw: 1, oyW: 0, ss: 1, oyS: 0, whoY: 0, se: 1, settled: false, small: false,
    V: null as null | { x: number; y: number; w: number; h: number },
    M: null as null | { x: number; y: number; w: number; h: number },
    idea: null as string | null, wasI: false, fs: "", fo: "", tl: ["", "", "", ""], zv: "",
  };
  // a return visit opens settled when the clock is past the first project
  let SET = -1;
  let intro = (opt.fresh && !ui.reduce()) || dbg.intro != null;
  let tA = 0;
  let wasIdea = false;
  let pGa: number | null = null;
  let life = 0;
  let pHv: number | null = null;
  let pBv: number | null = null;
  let pf: number | null = null;
  let pk = -1;
  let lastK = -1;
  let lastKd = -1;
  let prevSx: number | null = null;
  let prevVx = 0;
  let prevCamV = 0;
  let prevArm = 0;
  let pTh = "";
  const wrap = (s: string, n: number) =>
    s
      .split(" ")
      .reduce<string[]>((a, w) => {
        const l2 = a[a.length - 1];
        if (l2 && `${l2} ${w}`.length <= n) a[a.length - 1] = `${l2} ${w}`;
        else a.push(w.slice(0, n));
        return a;
      }, [])
      .slice(0, 6);

  function setProject(k: number, idea: string | null) {
    const q = P[k];
    if (q.cover) A(E.sImg, "href", q.cover);
    else RA(E.sImg, "href");
    E.sT.textContent = idea != null ? tx.readout.yourIdea : `P${q.n}${q.name ? ` · ${q.name.toUpperCase()}` : ""}`;
    // a fed idea: the visitor's words on the sheet, set as text and wrapped
    E.sIt.textContent = "";
    if (idea != null)
      wrap(idea, 26).forEach((l2, i) => {
        const ts = document.createElementNS(NS, "tspan");
        A(ts, "x", -138);
        A(ts, "dy", i ? 21 : 0);
        ts.textContent = l2;
        E.sIt.appendChild(ts);
      });
    E.sI.style.visibility = idea != null ? "hidden" : "";
  }
  // the hopper stack and the x-ray label already show the next project while the camera travels to it
  function setMachine(k: number) {
    E.xP.textContent = `P${P[k].n}`;
    E.stack.innerHTML = stack(6 - k);
  }
  const mapX = (wx: number) => {
    const M = L.M!;
    return M.x + 12 + ((wx - (XB0 - 80)) / (XT + 240 - (XB0 - 80))) * (M.w - 24);
  };

  function resize(w: number, h: number) {
    const z = ui.zone();
    const small = z.w < 600;
    const top = 46;
    svgs.forEach((n) => {
      n.setAttribute("width", String(w));
      n.setAttribute("height", String(h));
    });
    // the scene is the full width of the hero; the mini-map stays left of the output strip
    const dk = z.dock;
    const mw = dk.y < z.y + z.h ? Math.max(120, Math.min(z.w, dk.x - 16 - z.x)) : z.w;
    const V = (L.V = { x: 0, y: z.y, w, h: z.h - 58 });
    const M = (L.M = { x: z.x, y: z.y + z.h - 46, w: mw, h: 46 });
    // narrow: the station at work whole, with half of the one before and half of the one after (1200 units across)
    L.small = small;
    const s = (L.s = +Math.min((V.h - top) / (WB - WT), small ? V.w / 1200 : (V.w * 0.36) / SW).toFixed(4));
    L.oy = V.y + top + Math.max(0, (V.h - top - (WB - WT) * s) * (small ? 0.82 : 0.5)) - WT * s;
    L.ax = V.x + V.w * (small ? 0.5 : 0.44);
    L.W = w;
    L.H = h;
    // the wide side view of the first visit: all seven stations, from the belt start to the tray
    // narrow: the whole line would be 46 px tall, so the intro shows stations 10 to 30 (2400 units) and stands where the follow view stands
    L.sw = Math.min(small ? V.w / 2400 : (V.w * 0.94) / LINE_W, (V.h - 46) / (WB - WT));
    L.oyW = V.y + 46 + Math.max(0, (V.h - 46 - (WB - WT) * L.sw) * (small ? 0.82 : 0.5)) - WT * L.sw;
    if (opt.settle) {
      // settled: the line 94% of the width, its floor 16px above the output strip; the name (WHO_K × its height)
      // keeps 24px clear above and below between the hero top (16px) and the balloon row with the readout over it (117px over the top)
      const fyS = z.dock.y - 16;
      L.ss = Math.min((z.w * 0.94) / LINE_W, (fyS - 117 - 16 - z.whoH * WHO_K - 48) / 488);
      L.oyS = fyS - 104 * L.ss;
      // the name sits a little below the middle of the free space, still 32px clear of the readout and balloons
      const rowTop = fyS - 488 * L.ss - 117;
      const half = (z.whoH * WHO_K) / 2;
      L.whoY = Math.max(16 + half, Math.min((16 + rowTop) / 2 + 40, rowTop - 32 - half));
    }
    host.classList.toggle("vc-small", small);
    // the clip is a box with overflow hidden
    view.style.top = `${V.y - 2}px`;
    view.style.height = `${V.h + 4}px`;
    lay.style.top = `${2 - V.y}px`;
    lay.style.height = `${h}px`;
    E.mm.innerHTML = miniMap(tx, M, mapX);
    for (const key of ["mmC", "mmS", ...STX.flatMap((_, i) => [`mn${i}`, `mi${i}`])]) E[key] = E.mm.querySelector(`[data-k="${key}"]`)!;
    pTh = "";
  }

  // each station's box (local x0, x1, y0, y1, belt top = 0, floor = 104): the loupe fits it, so the whole step shows
  const DBOX = [[-215, 215, -392, 104], [-215, 215, -386, 104], [-220, 280, -370, 104], [-220, 220, -350, 104], [-220, 300, -368, 104], [-240, 470, -370, 104], [-200, 200, -160, 104]];
  // returns false when there is no room for the window
  function placeDetail(j: number, proj: (x: number, y: number) => number[], bp: number[][], se: number) {
    const W = L.W;
    const [wx, wy, ww, wh] = ui.whoRect();
    const row = Math.min(...bp.map((q) => q[1])) - 44 - 22;
    const [x0, x1, y0, y1] = DBOX[j];
    const fx = (x0 + x1) / 2;
    const yc = (y0 + y1) / 2;
    const ps = proj(STX[j] + fx, yc);
    const gl = L.M!.x;
    const cols = [
      [gl, wx - 16],
      [wx + ww + 16, W - gl],
    ];
    // the column on the station's side, else the wider one
    let col = cols[ps[0] < W / 2 ? 0 : 1];
    const other = cols[ps[0] < W / 2 ? 1 : 0];
    if (col[1] - col[0] < 120 && other[1] - other[0] > col[1] - col[0]) col = other;
    const top = Math.max(16, wy < 40 ? wy + wh + 16 : 16);
    const R = Math.min(130, (col[1] - col[0] - 8) / 2, (row - top - 46) / 2);
    if (R < 50) return false;
    const cx = (col[0] + col[1]) / 2;
    const cy = top + 22 + R;
    // the box's diagonal fills about 90% of the window: only its corners are cut
    const z = Math.max(se * 1.2, (2 * R) / (0.9 * Math.hypot(x1 - x0, y1 - y0)));
    const rm = (R * se) / z;
    for (const k of ["dcc", "dbg", "dring"]) {
      A(E[k], "cx", cx.toFixed(1));
      A(E[k], "cy", cy.toFixed(1));
      A(E[k], "r", R.toFixed(1));
    }
    A(E.dm, "cx", ps[0].toFixed(1));
    A(E.dm, "cy", ps[1].toFixed(1));
    A(E.dm, "r", rm.toFixed(1));
    A(E.dml, "x", (ps[0] + rm * 0.75).toFixed(1));
    A(E.dml, "y", (ps[1] - rm * 0.75).toFixed(1));
    TX(E.dml, tx.detail.mark);
    TF(E.dz, `translate(${cx.toFixed(1)},${cy.toFixed(1)}) scale(${z.toFixed(4)}) translate(${-STX[j] - fx},${-yc})`);
    // the leader runs from the marker's edge to the window's edge
    const dx = cx - ps[0];
    const dy = cy - ps[1];
    const d = Math.hypot(dx, dy) || 1;
    A(E.dl, "d", `M${(ps[0] + (dx / d) * rm).toFixed(1)} ${(ps[1] + (dy / d) * rm).toFixed(1)}L${(cx - (dx / d) * R).toFixed(1)} ${(cy - (dy / d) * R).toFixed(1)}`);
    const q = tx.stations[j];
    A(E.dcap, "x", (cx - R).toFixed(1));
    A(E.dcap, "y", (cy - R - 8).toFixed(1));
    TX(E.dcap, fill(tx.detail.caption, { no: q.no, label: q.label }));
    A(E.dsc, "x", (cx + R - 56).toFixed(1));
    A(E.dsc, "y", (cy + R + 16).toFixed(1));
    TX(E.dsc, R >= 70 ? fill(tx.detail.scale, { z: (z / se).toFixed(1) }) : "");
    // a scale bar beside it: four cells, two filled
    const bx = cx + R - 48;
    const by = cy + R + 10;
    A(E.dbar, "d", `M${bx.toFixed(1)} ${by.toFixed(1)}h48v6h-48Z` + [0, 24].map((o) => `M${(bx + o).toFixed(1)} ${by.toFixed(1)}h12v6h-12Z`).join(""));
    return true;
  }

  function frame(st: St, dt: number) {
    if (!L.V) return;
    rd = ui.reduce();
    const idea = st.idea;
    const isI = idea != null;
    const f = isI && dbg.ideaf != null ? +dbg.ideaf : st.f;
    const k = st.k;
    const run = Math.abs(st.speed) > 1e-4 && !rd;
    if (run) life += dt;
    // a fed idea starts or ends: everything snaps to the new state, nothing flies back across the machine
    if (isI !== wasIdea || (isI && idea !== L.idea)) {
      wasIdea = isI;
      L.idea = idea;
      lastK = -1;
      pf = null;
      prevSx = null;
      snapAll();
    }
    if (k !== lastK) {
      setProject(k, idea);
      lastK = k;
    }
    host.classList.toggle("vc-halt", !!st.halt);
    const kd = f >= 0.93 ? (k + 1) % N : k;
    let dp = 1;
    if (drawing) {
      dp = dbg.draw != null ? clamp(parseFloat(dbg.draw) || 0, 0, 1) : clamp((drawT += dt) / DRAW_LEN, 0, 1);
      drawOn(dp);
      if (dp >= 1 && dbg.draw == null) drawDone();
    }
    if (kd !== lastKd) {
      setMachine(kd);
      lastKd = kd;
    }
    const ideaLab = tx.stations[0].step;
    if (isI) {
      if (E.xP.textContent !== ideaLab) E.xP.textContent = ideaLab;
    } else if (E.xP.textContent === ideaLab) E.xP.textContent = `P${P[kd].n}`;
    // the plotter comes over a fed idea and waits with the tool up; nothing is printed
    const fp = isI ? Math.min(f, 0.496) : f;
    const fw = pk === k && pf != null && f > pf && f - pf < 0.03;
    const cross = (e: number) => fw && pf! < e && f >= e;
    let s = L.s;
    let ax = L.ax;
    let oy = L.oy;

    // the sheet and the carrier
    const Ps = sheetPose(f, k);
    const cs = carrierS(f);
    const cp = loopPose(cs);
    if (prevSx != null && dt && pk === k) {
      const vx = (Ps.x - prevSx) / dt;
      const acc = clamp((vx - prevVx) / dt, -12000, 12000);
      if (!rd && f < 0.865) SP.lean.v -= acc * 6e-4 * dt;
      prevVx = vx;
    } else prevVx = 0;
    prevSx = Ps.x;
    if (cross(0.016)) SP.bob.v += 70;
    if (cross(0.8525)) SP.bob.v += 50;
    if (cross(0.91)) SP.lean.v += 1.4;
    const lean = clamp(sp(SP.lean, 0, dt), -0.09, 0.09) * R2D;
    const bob = f < 0.865 ? sp(SP.bob, 0, dt) : 0;
    TF(E.sheet, `translate(${Ps.x.toFixed(2)},${(Ps.y + bob).toFixed(2)}) rotate(${(Ps.rot + lean).toFixed(2)})`);
    TF(E.sIn, `scale(1,${Math.max(0.02, Ps.sy).toFixed(4)})`);
    TF(E.car, `translate(${cp[0].toFixed(2)},${(cp[1] + (cs < LT ? bob * 0.6 : 0)).toFixed(2)}) rotate(${cp[2].toFixed(2)})`);
    TF(E.carR, `rotate(${carrierArm(f).toFixed(1)},180,-14)`);
    // belt, rollers, chain
    const bo = cs % 40;
    A(E.cl, "patternTransform", `translate(${(XB0 + bo).toFixed(2)},0)`);
    A(E.cl2, "patternTransform", `translate(${(XB0 - bo).toFixed(2)},0)`);
    const ra = ((cs * RRA * R2D) % 360).toFixed(1);
    TF(E.rl0, `rotate(${ra})`);
    TF(E.rl1, `rotate(${ra})`);
    const ia = ((cs * IRA * R2D) % 360).toFixed(1);
    idl.forEach((n) => TF(n, `rotate(${ia})`));
    A(E.chn, "stroke-dashoffset", (-(cs * CHR) % 6.5).toFixed(2));
    TF(E.fan, `rotate(${((life * 420) % 360).toFixed(1)})`);

    // sheet content
    E.sI.style.display = E.sIt.style.display = f < 0.356 ? "" : "none";
    E.sW.style.display = f >= 0.356 ? "" : "none";
    E.sS.style.display = f >= 0.8525 ? "" : "none";
    const xr = xray(f);
    E.sNs.style.display = f >= 0.13 && f < 0.505 ? "" : "none";
    for (let i = 0; i < 3; i++) E[`sN${i}`].style.display = xr.lit[i] ? "" : "none";
    // print: rows of the cover, a halftone edge behind the head
    const pl = plotter(fp);
    (["m0", "m1", "m2", "m3"] as const).forEach((n, j) => {
      const v = pl.m[j];
      A(E[n], "x", v[0].toFixed(1));
      A(E[n], "y", v[1].toFixed(1));
      A(E[n], "width", v[2].toFixed(1));
      A(E[n], "height", v[3].toFixed(1));
    });

    // 10 hopper: feed rollers
    const fa = (720 * sg(f, 0, 0.02)).toFixed(1);
    TF(E.fr0, `rotate(${fa})`);
    TF(E.fr1, `rotate(-${fa})`);
    // 15 x-ray: beam sweep, three findings
    TF(E.xB, `translate(${lerp(-172, 172, ez(xr.xp)).toFixed(1)},0)`);
    E.xB.style.opacity = String(xr.beam);
    A(E.xG, "opacity", (0.14 + 0.34 * xr.beam).toFixed(3));
    for (let i = 0; i < 3; i++) {
      const on = xr.shown && xr.lit[i];
      E[`xr${i}`].style.opacity = on ? "1" : ".32";
      TX(E[`xs${i}`], on ? tx.parts.found : xr.shown && xr.xp > i / 3 ? tx.parts.reading : "· · ·");
      A(E[`xb${i}`], "width", (276 * (xr.shown ? sg(xr.xp, i * 0.31, i * 0.31 + 0.3) : 0)).toFixed(1));
    }
    if (run || !E.xTr.getAttribute("points")) {
      let pts = "";
      for (let i = 0; i <= 28; i++) pts += `${-138 + i * 10},${(-266 + 3.2 * Math.sin(i * 0.9 + life * 5) * Math.sin(i * 0.31 + life * 1.3)).toFixed(1)} `;
      A(E.xTr, "points", pts);
    }
    // 20 press: slider-crank from the crank angle, the lid follows the ram
    const pt = pressTh(f);
    if (SP.fw.x != null) {
      while (pt.th - SP.fw.x > Math.PI) SP.fw.x += TAU;
      while (pt.th - SP.fw.x < -Math.PI) SP.fw.x -= TAU;
    }
    const thv = sp(SP.fw, pt.th, dt);
    const cr = crank(thv);
    const lidS = Math.sin(cr.lid);
    if (cross(0.356)) SP.shake.v += 70;
    const shk = sp(SP.shake, 0, dt).toFixed(2);
    TF(E.pb, `translate(1200,${shk})`);
    TF(E.pf, `translate(1200,${shk})`);
    TF(E.fw, `rotate(${(thv * R2D).toFixed(1)})`);
    [E.rodO, E.rodI].forEach((n) => {
      A(n, "x1", cr.px.toFixed(1));
      A(n, "y1", cr.py.toFixed(1));
      A(n, "x2", 275);
      A(n, "y2", cr.ram.toFixed(1));
    });
    TF(E.ram, `translate(0,${cr.ram.toFixed(1)})`);
    for (let i = 0; i < 6; i++) {
      const yy = -238 + ((((i * 6 + (cr.ram + 218) * 1.2) % 36) + 36) % 36);
      A(E[`pt${i}`], "y1", yy.toFixed(1));
      A(E[`pt${i}`], "y2", yy.toFixed(1));
      E[`pt${i}`].style.display = yy > -204 ? "none" : "";
    }
    TF(E.lid, `scale(1,${Math.max(0.001, lidS).toFixed(4)})`);
    A(E.lidE, "y", (218 * lidS).toFixed(1));
    A(E.lidE, "height", (14 * Math.cos(cr.lid)).toFixed(1));
    A(E.vb0, "stroke-dashoffset", (-thv * 13).toFixed(1));
    A(E.vb1, "stroke-dashoffset", (thv * 13).toFixed(1));
    A(E.tick, "opacity", pt.pa > 0 && pt.pa < 1 ? Math.max(0, 1 - Math.abs(pt.pa - 0.53) / 0.05).toFixed(2) : 0);
    // 30 plotter: beam, head, cable chains
    const bv = sp(SP.gB, pl.by, dt);
    const hv = sp(SP.gH, pl.hx, dt);
    TF(E.gB, `translate(0,${bv.toFixed(1)})`);
    TF(E.gH, `translate(${hv.toFixed(1)},${bv.toFixed(1)})`);
    E.gInk.style.display = pl.ink ? "" : "none";
    if (hv !== pHv || bv !== pBv) {
      // head chain on the beam (fixed end at x 193), beam chain on the post (fixed end at y -60)
      A(E.lkH, "d", chainPath(0, -10, 1, 0, 0, -1, CHH, 193, hv));
      A(E.lkV, "d", chainPath(252, 0, 0, 1, -1, 0, CHV, -60, bv));
      pHv = hv;
      pBv = bv;
    }
    // 40 gate: probes, lamps, gauge
    const prb = [0, 0, 0];
    const lmp = [false, false, false];
    for (let i = 0; i < 3; i++) {
      prb[i] = sp(SP[`p${i}`], probe(f, i), dt);
      TF(E[`P${i}`], `translate(0,${prb[i].toFixed(2)})`);
      const fl = run && f - LAMP_AT[i] < 0.0035;
      lmp[i] = lampOn(f, i) && !(fl && Math.floor(life * 24) % 2);
      E[`L${i}`].classList.toggle("on", lmp[i]);
    }
    const nt = sp(SP.nd, needle(f) + (run ? 1.6 * Math.sin(life * 9) * Math.sin(life * 2.3) : 0), dt);
    TF(E.gN, `rotate(${nt.toFixed(1)})`);
    // 50 ship: stamp arm, hanging head, pusher
    const av = sp(SP.arm, armAngle(f), dt);
    const aw = dt ? (av - prevArm) / dt : 0;
    prevArm = av;
    TF(E.arm, `rotate(${av.toFixed(2)})`);
    const ar = av / R2D;
    const hsw = sp(SP.hs, clamp(-aw * 0.05, -9, 9), dt);
    const armH: [number, number, number] = [PIV[0] + ARML * Math.cos(ar), PIV[1] + ARML * Math.sin(ar), hsw];
    TF(E.armH, `translate(${armH[0].toFixed(1)},${armH[1].toFixed(1)}) rotate(${hsw.toFixed(2)})`);
    SP.pad.hi = pusherStop(f, Ps.x);
    const pv = sp(SP.pad, pusher(f, Ps.x), dt);
    TF(E.pP, `translate(${pv.toFixed(1)},0)`);
    A(E.pR, "width", Math.max(0, pv - 10 + 236).toFixed(1));
    // 60 tray
    const tn = trayCount(k, st.loop, f, N);
    if (hov === "tray") hov = `t${f >= 0.91 ? k : Math.max(0, tn - 1)}`;
    E.sIn.classList.toggle("vc-ho", f >= 0.91 && hov === `t${k}`);
    for (let i = 0; i < 4; i++) {
      E[`t${i}`].style.display = i < tn ? "" : "none";
      // a finished sheet under the pointer lifts a little and gets a spot outline
      const hl = hov === `t${i}`;
      const lf = sp(SP[`tl${i}`], hl && !rd ? 10 : 0, dt).toFixed(1);
      if (lf !== L.tl[i]) {
        L.tl[i] = lf;
        TF(E[`t${i}`], `translate(${SLOT[i][0]},${72 - +lf}) rotate(${SLOT[i][1]})`);
      }
      E[`t${i}`].classList.toggle("vc-ho", hl);
    }
    TX(E.trN, `${tx.stamp} ${tn === N ? N : st.done} / ${N}`);

    // gears turn with the clock
    const ga = gearAngle(st.T);
    if (ga !== pGa) {
      pGa = ga;
      TF(E.gq0, `rotate(${ga.toFixed(1)})`);
      TF(E.gq1, `rotate(${(15 - (ga * 4) / 3).toFixed(1)})`);
      TF(E.gq2, `rotate(${(ga * 2).toFixed(1)})`);
    }
    if (pulse > 0) pulse -= dt;
    const cva = sp(SP.cv, cover.some(Boolean) ? 150 : 0, dt);

    // camera: the spring follows an unwrapped target, one period per project
    const base = camBase(st.loop, k, N);
    const ct = base + (dbg.cam != null ? parseFloat(dbg.cam) : camT(f, Ps.x));
    if (SP.cam.x != null) SP.cam.x = clamp(SP.cam.x, ct - 1600, ct + 1600);
    let camC = sp(SP.cam, ct, dt) - base;
    const cacc = dt ? (SP.cam.v - prevCamV) / dt : 0;
    prevCamV = SP.cam.v;
    // D: after the first project the view settles into a title: the whole line still at the bottom centre, the name above it
    let sv = 0;
    let iw = 0;
    if (opt.settle) {
      // narrow: never settle, so the machine keeps going through instead of stopping on a title
      const stg = L.small ? 0 : settleTarget(st.T, idea);
      if (SET < 0) SET = intro ? 0 : stg;
      SET = dbg.settle != null ? clamp(+dbg.settle, 0, 1) : rd ? stg : clamp(SET + ((stg ? dt : -dt) / 1.2), 0, 1);
      sv = mv(SET);
      ui.who(sv, L.whoY);
    }
    if (intro) {
      if (!drawing) tA += dt;
      iw = dbg.intro != null ? clamp(+dbg.intro, 0, 1) : st.loop || isI ? 0 : introWide(tA, f, drawing);
      if (iw <= 0 && dbg.intro == null) intro = false;
      s = s * Math.pow(L.sw / s, iw);
      ax = lerp(ax, L.W / 2, iw);
      oy = lerp(oy, L.oyW, iw);
      camC = lerp(camC, L.small ? 900 : 1810, iw);
    }
    if (sv > 0) {
      s = s * Math.pow(L.ss / s, sv);
      ax = lerp(ax, L.W / 2, sv);
      oy = lerp(oy, L.oyS, sv);
      camC = lerp(camC, LINE_MID, sv);
    }
    L.settled = sv > 0.5;
    // the swing between the side view and 3D (none while it draws; instant with reduced motion)
    if (!g3) zp = 0;
    else if (dbg.zoom != null) zp = clamp(+dbg.zoom, 0, 1);
    else zp = drawing ? 0 : rd ? +zOn : clamp(zp + (zOn ? dt : -dt) / 0.9, 0, 1);
    const z = mv(zp);
    // the swing blends the framing toward the 3D view (the side view fades out as it goes), so the two pictures stay one
    // settled, the 3D view keeps the title framing (the same size and place as the side view), only turned
    const f3 = frame3(L.W, L.V.y, L.V.h);
    const z3 = z * (1 - sv);
    const se = z3 > 0 ? s * Math.pow(f3.se / s, z3) : s;
    let axe = lerp(ax, L.W / 2, z);
    const oye = lerp(oy, f3.oye, z3);
    // side view drag: eases back 2.5 s after release; off when settled
    if (!OB.on && !PN.hold) {
      if (PN.t > 0) PN.t -= dt;
      else PN.x -= PN.x * (rd ? 1 : Math.min(1, dt * 2.5));
    }
    const cam = camC + PN.x * (1 - iw) * (1 - sv) * (1 - z);
    L.se = se;
    // a fed idea at the plotter: the patent sheet stands at its right, so the sheet and the head stand left
    const ihv = sp(SP.ih, isI && f > 0.45 ? 1 : 0, dt);
    if (ihv > 0.001) axe += ihv * (Math.min(L.W * 0.5, L.W - 420 - (SW * se) / 2) - (axe + (Ps.x - cam) * se));
    // the camera is handed over every frame (its rasters follow the framing); one more call at z = 0 hides the canvas
    if (g3) {
      if (z > 0 && !rd && !st.halt) zt += dt;
      if (!OB.on && !OB3.hold) {
        if (OB3.t > 0) OB3.t -= dt;
        else {
          const e = rd ? 1 : Math.min(1, dt * 3);
          OB3.y -= OB3.y * e;
          OB3.p -= OB3.p * e;
        }
      }
      // a slow drift, and a lean into the way the camera travels
      const lean3 = rd ? 0 : clamp(SP.cam.v * 0.004, -5, 5) * (1 - sv);
      // settled: a lower tilt and a weaker perspective, so the whole machine stays in its band at the bottom
      const yaw = -(YAW + OB3.y + lean3 + (rd ? 0 : 1.8 * Math.sin(zt * 0.19)));
      const pitch = TILT * (1 - 0.6 * sv) + OB3.p + (rd ? 0 : 0.9 * Math.sin(zt * 0.13));
      g3.view({ W: L.W, H: L.H, axe, oye, se, se3: lerp(f3.se, L.ss, sv), cam, z, yaw, pitch, psp: PSP * (1 + sv) });
    }
    // the side view fades out at the start of the swing
    const zv = z >= 1 ? "h" : (1 - sg(z, 0, 0.3)).toFixed(3);
    if (zv !== L.zv) {
      L.zv = zv;
      view.style.opacity = zv === "h" ? "0" : zv;
      view.style.visibility = zv === "h" ? "hidden" : "";
    }
    const scs = se.toFixed(4);
    const layer = (m: number) => `translate(${(axe - cam * se * m).toFixed(2)},${oye.toFixed(1)}) scale(${scs})`;
    TF(E.mid, layer(1));
    TF(E.gnd, layer(1));
    TF(E.bk, layer(0.6));
    TF(E.fr, layer(1.25));
    // settled: the neighbour copies at the two edges fade out (a mask on the line, so the page background stays)
    if (opt.settle) {
      const fs2 = sv.toFixed(3);
      if (fs2 !== L.fs) {
        L.fs = fs2;
        view.classList.toggle("vc-fade", sv > 0);
        view.style.setProperty("--vcm", (1 - sv).toFixed(3));
        const cv = host.querySelector<HTMLElement>(".vc-3d");
        cv?.classList.toggle("vc-fade", sv > 0);
        cv?.style.setProperty("--vcm", (1 - sv).toFixed(3));
      }
    }
    // the guard rail and hanging tags leave when settled, and step back while a gear cover is open
    const fo = ((1 - sv) * (1 - 0.75 * sg(cva, 10, 90))).toFixed(3);
    if (fo !== L.fo) {
      L.fo = fo;
      sF.style.opacity = fo;
    }
    const proj2 = (wx: number, wy: number) => [axe + (wx - cam) * se, oye + wy * se];
    const proj = (wx: number, wy: number, wz = 0) => (g3 && z > 0 ? g3.project(wx, wy, wz) : proj2(wx, wy));
    // the box of a world rect on screen (in 3D its four corners)
    const bbox = (x0: number, y0: number, x1: number, y1: number, wz = 0) => {
      const c = [proj(x0, y0, wz), proj(x1, y0, wz), proj(x0, y1, wz), proj(x1, y1, wz)];
      return [Math.min(...c.map((q) => q[0])), Math.min(...c.map((q) => q[1])), Math.max(...c.map((q) => q[0])), Math.max(...c.map((q) => q[1]))];
    };
    const vx0 = cam - axe / se;
    const vx1 = cam + (L.W - axe) / se;
    copies.forEach((c) => {
      const on = z < 1 && c.x + XB0 - 400 < vx1 && c.x + XT + 400 > vx0;
      if (on === c.on) return;
      c.on = on;
      if (on) c.n.setAttribute("href", copyHref);
      else c.n.removeAttribute("href");
    });
    const ta2 = tags.map((o) => clamp(sp(o, clamp(-cacc * 0.006, -22, 22), dt), -30, 30).toFixed(2));
    for (let i = 0; i < NTG; i++) TF(E[`tg${i}`], `rotate(${ta2[i % 5]},${tagX(i)},${WT - 80})`);
    // the card starts on the finished sheet in the tray
    if (!isI) {
      const tx0 = trayCardX(f, k, N, sv)[1];
      const t0 = proj(tx0 - 160, -28);
      const t1 = proj(tx0 + 160, -28);
      ui.trayAt((t0[0] + t1[0]) / 2, (t0[1] + t1[1]) / 2, Math.hypot(t1[0] - t0[0], t1[1] - t0[1]));
    } else ui.trayAt(null);
    // balloons sit on the nearest copy of their station; on the way to the next machine 10 is the active one
    const bstep = f >= 0.93 ? 10 : st.step;
    const V = L.V;
    const sm = V.w < 600;
    // settled in 3D, the balloon row keeps the side view's places (the title layout does not swing)
    const bp = STX.map((x, j) => {
      const wx = x + PER * Math.round((cam - x) / PER);
      const a = proj(wx, STY[j]);
      if (z <= 0 || sv <= 0) return a;
      const b = proj2(wx, STY[j]);
      return [lerp(a[0], b[0], sv), lerp(a[1], b[1], sv)];
    });
    STX.forEach((_, j) => {
      const q = tx.stations[j];
      const stepNo = STEPS[j];
      const bx2 = bp[j][0];
      // in 3D (and settled) the balloons stand on their stations
      const zs = L.small ? 1 : Math.max(z, sv);
      const by = lerp(V.y + 16, Math.max(V.y + 16, bp[j][1] - 44), zs);
      const nm = !sm && (j === 6 || bx2 + 30 + q.label.length * 7.2 < bp[j + 1][0]);
      const bw = nm ? 24 + q.label.length * 7.2 : 14;
      E[`nm${j}`].style.display = nm ? "" : "none";
      E[`bl${j}`].style.display = bx2 - 14 < V.x || bx2 + bw > V.x + V.w ? "none" : "";
      TF(E[`bl${j}`], `translate(${bx2.toFixed(1)},${by.toFixed(1)})`);
      A(E[`bll${j}`], "y2", lerp(Math.max(15, bp[j][1] - by - 6), 40, zs).toFixed(1));
      E[`bl${j}`].classList.toggle("on", bstep === stepNo);
      E[`mn${j}`].classList.toggle("on", st.step === stepNo);
      E[`mi${j}`].classList.toggle("on", st.step === stepNo);
      // the readout stands beside the active balloon (settled: above it, between the name and the balloon row)
      if (bstep === stepNo) {
        if (L.small) ui.readAt(bx2, by - 13 - 60, true);
        else if (sv > 0.5) ui.readAt(clamp(bx2 - 13, 8, L.W - 250), by - 13 - 60);
        else if (z >= 0.5) ui.readAt(clamp(bx2 - 250, 8, L.W - 250), Math.max(V.y, by - 84));
        else ui.readAt(clamp(bx2 + bw + 12 - iw * (bw + 24), 8, L.W - 250), by - 16 + 50 * iw);
      }
    });
    // DETAIL A: station buttons over each station (balloon to belt), and the window in the free space beside the name
    const dOk = L.settled && zp <= 0 && !isI && !drawing && !rd && !st.halt;
    stns.forEach((b, j) => {
      b.hidden = !dOk;
      if (!dOk) return;
      const a = proj(STX[j] - 200, j === 6 ? STY[6] : 0);
      const c2 = proj(STX[j] + 200, 0);
      const top = Math.min(a[1], bp[j][1] - 44) - 16;
      const css = `width:${(c2[0] - a[0]).toFixed(0)}px;height:${(a[1] - top).toFixed(0)}px;transform:translate(${a[0].toFixed(1)}px,${top.toFixed(1)}px)`;
      if (b.dataset.css !== css) {
        b.dataset.css = css;
        b.style.cssText = css;
      }
    });
    if (!dOk && det != null && document.activeElement !== stns[det]) det = null;
    const dOn = dOk && det != null && placeDetail(det, proj, bp, se);
    E.det.classList.toggle("on", dOn);
    if (dOn) {
      clearTimeout(dzOff);
      dzOff = 0;
      if (!E.dz.hasAttribute("href")) E.dz.setAttribute("href", dzHref);
    } else if (E.dz.hasAttribute("href") && !dzOff) dzOff = window.setTimeout(() => (E.dz.removeAttribute("href"), (dzOff = 0)), 250);

    // hit buttons: the gear housings and the finished sheets in the tray that are in view
    hitN = 0;
    const box = (x0: number, y0: number, x1: number, y1: number, wz = 0) => {
      const b = bbox(x0, y0, x1, y1, wz);
      const q = [Math.max(V.x, b[0]), Math.max(V.y, b[1]), Math.min(V.x + V.w, b[2]), Math.min(V.y + V.h, b[3])];
      return q[2] - q[0] > 20 && q[3] - q[1] > 20 ? q : null;
    };
    let dn = 0;
    const ready = !drawing;
    for (let cc = Math.floor((cam - 2400) / PER); ready && cc <= Math.floor((cam + 2400) / PER) + 1; cc++) {
      STX.forEach((x, j) => {
        if (!j || j > 5) return;
        const hb = box(cc * PER + x + GH[0], GH[2], cc * PER + x + GH[1], GH[3]);
        const hk = `cv${cc * 8 + j}`;
        if (!hb) return;
        const q = tx.stations[j];
        hit(hk, `Gear cover at ${q.no} ${q.label}: ${cover[j] ? "close" : "open"}`, hb, cover[j]);
        if (touch && !pulsed) {
          pulsed = true;
          pulse = 0.9;
        }
        // this housing's door: open with its own spring, or about 12° while it is pointed at
        const d = dpool[dn++];
        if (!d) return;
        const hs = dsp[hk] || (dsp[hk] = S(60, 0.38));
        const on = hov === hk || (pulse > 0 && dn === 1);
        const a = sp(hs, cover[j] ? 150 : on && !rd ? 12 : 0, dt);
        const co = Math.cos(a / R2D);
        const skw = -9 * Math.sin((Math.min(a, 90) * 2) / R2D);
        const tf = `translate(${cc * PER + x + GTX},0) scale(1.89) translate(0,-14)`;
        const hf = a.toFixed(1) + (on ? "h" : "");
        if (d.tf !== tf) {
          d.tf = tf;
          TF(d.o, tf);
        }
        if (d.k !== 1) {
          d.k = 1;
          d.o.style.display = "";
        }
        if (d.hf !== hf) {
          d.hf = hf;
          TF(d.h, `translate(-76,0) skewY(${skw.toFixed(2)}) scale(${(Math.abs(co) < 0.002 ? 0.002 : co).toFixed(3)},1) translate(76,0)`);
          d.f.style.display = co >= 0 ? "" : "none";
          d.b.style.display = co < 0 ? "" : "none";
          (d.f.firstChild as Element).classList.toggle("vc-ho", on);
          (d.b.firstChild as Element).classList.toggle("vc-ho", on);
        }
      });
      if (!isI && P[0].slug) {
        for (let i = 0; i < tn && i < 4; i++) {
          const tb = box(cc * PER + XT + SLOT[i][0] - 160, -128, cc * PER + XT + SLOT[i][0] + 160, 72);
          if (tb) hit(`t${i}`, `Open the card of ${P[i].name}`, tb);
        }
        if (f >= 0.91) {
          const tb2 = box(cc * PER + XT + SLOT[k][0] - 160, -128, cc * PER + XT + SLOT[k][0] + 160, 72);
          if (tb2) hit(`t${k}`, `Open the card of ${P[k].name}`, tb2);
        }
      }
    }
    for (let i = dn; i < dpool.length; i++)
      if (dpool[i].k) {
        dpool[i].k = 0;
        dpool[i].o.style.display = "none";
      }
    for (let i = hitN; i < hits.length; i++)
      if (!hits[i].hidden) {
        if (document.activeElement === hits[i]) hits[i].blur();
        hits[i].hidden = true;
      }
    // a fed idea: the patent sheet stands beside the idea sheet, in the free area at its right
    if (isI) {
      const i0 = proj(Ps.x - 160, -114);
      const i1 = proj(Ps.x + 160, -114);
      const icx = (i0[0] + i1[0]) / 2;
      const iwd = Math.hypot(i1[0] - i0[0], i1[1] - i0[1]);
      ui.ideaAt(icx, (i0[1] + i1[1]) / 2, iwd);
      ui.patZone(icx + iwd / 2, V.y, L.W - icx - iwd / 2, V.h);
    } else if (L.wasI) {
      ui.ideaAt(null);
      ui.patZone(null);
    }
    L.wasI = isI;
    const mmo = ((1 - sv) * (1 - z) * sg(dp, 0.3, 1)).toFixed(3);
    if (mmo !== pTh) {
      pTh = mmo;
      E.mm.style.opacity = mmo;
    }
    // mini-map: the frame and the sheet marker fade out past 60, then fade in at 10
    const mo = (f < 0.93 ? sg(f, 0, 0.02) : 1 - ez(sg(f, 0.93, 1))).toFixed(3);
    const M = L.M!;
    const cl = Math.min(M.x + M.w - 4, Math.max(M.x, mapX(cam - (ax - V.x) / s)));
    const crr = Math.min(M.x + M.w, mapX(cam + (V.x + V.w - ax) / s));
    A(E.mmC, "x", cl.toFixed(1));
    A(E.mmC, "width", Math.max(4, crr - cl).toFixed(1));
    A(E.mmC, "opacity", mo);
    A(E.mmS, "x", (mapX(Ps.x) - 3).toFixed(1));
    A(E.mmS, "opacity", mo);
    // 3D: a station lights its outline under the pointer, or while one of its parts has focus
    if (g3 && z > 0) {
      let hl = -1;
      if (z > 0.5) {
        if (hov?.startsWith("cv")) hl = ((+hov.slice(2) % 8) + 8) % 8;
        else if (hov?.startsWith("t")) hl = 6;
        else if (ptr && !OB.cap) {
          let best = Infinity;
          STX.forEach((x, j) => {
            const b = bbox(x + PER * Math.round((cam - x) / PER) - 220, STY[j], x + PER * Math.round((cam - x) / PER) + 220, 104);
            const d = Math.abs((b[0] + b[2]) / 2 - ptr![0]);
            if (ptr![0] >= b[0] && ptr![0] <= b[2] && ptr![1] >= b[1] && ptr![1] <= b[3] && d < best) {
              best = d;
              hl = j;
            }
          });
        }
      }
      const aj = STEPS.indexOf(bstep as (typeof STEPS)[number]);
      g3.render(
        {
          k, f, halt: !!st.halt, title: E.sT.textContent ?? "", idea: isI ? wrap(idea, 26) : null, xP: E.xP.textContent ?? "", left: 6 - kd,
          sheet: [Ps.x, Ps.y + bob, Ps.rot + lean, Ps.sy], sheetHov: f >= 0.91 && hov === `t${k}`,
          car: [cp[0], cp[1] + (cs < LT ? bob * 0.6 : 0), cp[2]], carR: carrierArm(f), bo, cs,
          xp: xr.xp, beam: xr.beam, lit: xr.lit, shown: xr.shown,
          th: thv, ram: cr.ram, lid: lidS,
          bv, hv, ink: pl.ink, m: pl.m,
          probes: prb, lamps: lmp, needle: nt,
          arm: av, head: armH, push: pv,
          tn, lift: L.tl.map(Number), tHov: [0, 1, 2, 3].findIndex((i) => hov === `t${i}`), trN: E.trN.textContent ?? "", ga,
          door: (cc, j) => dsp[`cv${cc * 8 + j}`]?.x ?? (cover[j] ? 150 : 0), dHov: (cc, j) => hov === `cv${cc * 8 + j}`, hl,
        },
        dt,
        STX[aj] + PER * Math.round((cam - STX[aj]) / PER),
      );
    }
    pf = f;
    pk = k;
  }

  // the mat view: a hard paper shadow under the parts
  function theme() {
    [E.mid, E.fr].forEach((n) => (ui.mat() ? A(n, "filter", `url(#${uid}-shf)`) : RA(n, "filter")));
    g3?.theme();
  }
  theme();

  return {
    frame,
    resize,
    theme,
    get drawing() {
      return drawing;
    },
    // replay: draw itself and open on the wide view again
    replay() {
      zOn = false;
      zp = 0;
      if (!ui.reduce()) drawStart();
      intro = !ui.reduce();
      tA = 0;
      SET = 0;
      PN.x = 0;
      snapAll();
    },
    // the 3D view: attach it once three.js has loaded, then swing to it or back
    attach3d(g: Line3d) {
      g3 = g;
      g.mount(host, svg);
    },
    set3d(on: boolean) {
      zOn = on && !!g3;
      if (zOn) OB3.t = 0;
    },
    // all gear covers open or closed; returns the new state
    covers(open?: boolean) {
      const v = open ?? !cover.some(Boolean);
      for (let j = 1; j < 6; j++) cover[j] = v;
      return v;
    },
    destroy() {
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointercancel", onUp);
      host.removeEventListener("pointerleave", onLeave);
      g3?.destroy();
      clearTimeout(dzOff);
      document.removeEventListener("keydown", onKey);
      host.classList.remove("vc-host", "vc-drag", "vc-halt", "vc-small");
      host.replaceChildren();
    },
  };
}
