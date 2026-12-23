import { sg } from "./math";

// The machine clock. T counts projects (a real number): T = scroll + auto, so it runs by itself and the page scroll is the crank.
// One run of one project is f = 0..1.
// Equipment numbers: the line is 10-60. Off the line, one block for each room:
// 61-62 warehouse, 70-71 dock, 80-83 intake, 90 the plotter, 00 the plan sheet.
export const STEPS = [10, 15, 20, 30, 40, 50, 60] as const;
export const step = (f: number) => (f < 0.13 ? 10 : f < 0.31 ? 15 : f < 0.49 ? 20 : f < 0.69 ? 30 : f < 0.84 ? 40 : f < 0.91 ? 50 : 60);

// a fed idea runs to IDEA_STOP and reads IDEA_NUM; the card stands on the tray for CARD_TRAY and leaves at CARD_END
export const IDEA_STOP = 0.52;
export const IDEA_NUM = 0.47;
export const CARD_TRAY = 0.02;
export const CARD_END = 0.22;
// intro time scale: 1 = the original speed, 0.9 = 10% faster, 1.2 = 20% slower
export const INTRO_K = 0.8;
// the draw-on length, and the clock hold while the machine draws itself (frame time)
export const DRAW_LEN = 1.5 * INTRO_K;
export const DRAW_S = 1.7 * INTRO_K;
// px of page scroll per project
export const SEG = 1300;
export const IDEA_MAX = 140;
const BASE = 0.06;
const IDEA_RATE = 0.17;

export type Halt = "estop" | "jam" | null;
export type Card = { i: number; at: "tray" | "dock"; w: number } | null;
export type St = { T: number; k: number; f: number; done: number; loop: number; step: number; speed: number; card: Card; idea: string | null; halt: Halt };

// card = the project that just came out, from f = 0.91 until the next one is at the x-ray
export function derive(T: number, n: number, idea: string | null, ideaF: number) {
  const loop = Math.floor(T / n);
  const m = T - loop * n;
  const k = Math.min(n - 1, Math.floor(m));
  const f = idea != null ? ideaF : m - k;
  const done = idea != null ? k : k + (f >= 0.91 ? 1 : 0);
  const c = T - 0.91;
  const u = c - Math.floor(c);
  const card: Card = idea == null && c >= 0 && u < CARD_END ? { i: Math.floor(c) % n, at: u < CARD_TRAY ? "tray" : "dock", w: sg(u, CARD_TRAY, CARD_END) } : null;
  return { loop, k, f, done, step: step(f), card };
}

export const cleanIdea = (text: string) => String(text || "").replace(/\s+/g, " ").trim().slice(0, IDEA_MAX);

// Discrete events for React: only these cause a render
// modal = the patent sheet has moved into its dialog; v3 = the 3D view is on
export type Snap = { auto: boolean; halt: Halt; idea: string | null; filed: boolean; modal: boolean; card: number; kept: boolean; v3: boolean };

export type Clock = ReturnType<typeof createClock>;

export function createClock({ n, rate }: { n: number; rate: number }) {
  const st: St = { T: 0, k: 0, f: 0, done: 0, loop: 0, step: 10, speed: 0, card: null, idea: null, halt: null };
  let autoOn = true;
  let autoT = 0;
  let wait = 0;
  let ideaF = 0;
  let frozen = 0;
  let prevT = 0;
  let snap: Snap = { auto: true, halt: null, idea: null, filed: false, modal: false, card: -1, kept: false, v3: false };
  const subs = new Set<() => void>();

  const sync = () => Object.assign(st, derive(st.T, n, st.idea, ideaF));
  const emit = (p: Partial<Snap>) => {
    if ((Object.keys(p) as (keyof Snap)[]).every((key) => snap[key] === p[key])) return;
    snap = { ...snap, ...p };
    subs.forEach((f) => f());
  };
  const back = () => {
    st.idea = null;
    ideaF = 0;
    sync();
    emit({ idea: null, filed: false, modal: false });
  };
  const fix = (scrollT: number) => {
    if (!st.halt) return false;
    st.halt = null;
    autoT = frozen - scrollT;
    emit({ halt: null });
    return true;
  };

  return {
    st,
    subscribe(fn: () => void) {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
    snapshot: () => snap,
    emit,
    ideaF: () => ideaF,
    // busy = the visitor scrolled a moment ago or looks at the card: the auto run waits
    tick(dt: number, scrollT: number, busy = false) {
      if (wait > 0) wait -= dt;
      if (st.halt) st.T = frozen;
      else {
        if (st.idea != null) {
          if (ideaF < IDEA_STOP) {
            ideaF = Math.min(IDEA_STOP, ideaF + dt * IDEA_RATE);
            if (ideaF >= IDEA_STOP) emit({ filed: true });
          }
        } else if (autoOn && wait <= 0 && !busy) {
          let r = BASE * rate;
          const ff = st.T - Math.floor(st.T);
          if (ff >= 0.91 && ff < 0.91 + CARD_TRAY) r *= 0.35; // a short wait while the card stands on the tray
          autoT += dt * r;
        }
        st.T = Math.max(0, scrollT + autoT);
      }
      st.speed = dt ? (st.T - prevT) / dt : 0;
      prevT = st.T;
      sync();
    },
    // hold the auto run for sec of frame time (the draw-on)
    hold(sec: number) {
      wait = Math.max(wait, sec);
    },
    // returns the cleaned idea, or "" when there is none
    feed(text: string, scrollT: number, instant = false) {
      const idea = cleanIdea(text);
      if (!idea) return "";
      fix(scrollT);
      st.idea = idea;
      ideaF = instant ? IDEA_STOP : 0;
      sync();
      emit({ idea, filed: instant, modal: false });
      return idea;
    },
    back,
    halt(kind: "estop" | "jam") {
      if (!st.halt) frozen = st.T;
      st.halt = kind;
      emit({ halt: kind });
    },
    fix,
    setAuto(v: boolean) {
      autoOn = v;
      emit({ auto: v });
    },
    auto: () => autoOn,
    // jump to T (debug, replay, a return visit); the scroll stays the crank on top
    seek(T: number, scrollT: number) {
      if (st.halt) return;
      if (st.idea != null) back();
      autoT = T - scrollT;
      st.T = prevT = Math.max(0, T);
      sync();
    },
  };
}
