import { clamp, eo, ez, lerp, mv, R2D, sg, TAU, tri } from "./math";

// World units: the sheet is 320 × 200, the belt top is y = 0, the floor is y = 104.
export const SW = 320;
export const SH = 200;
export const SB = -14;
export const WT = -384;
export const WB = 118;
export const XT = 3700;
export const XB0 = -260;
export const XB1 = 3200;
export const BR = 60 / Math.PI;
export const LT = XB1 - XB0;
export const LOOP = 2 * LT + 120;
// sheet travel between stations: [f0, f1, x0, x1]
export const TR = [
  [0.04, 0.13, 0, 600],
  [0.23, 0.31, 600, 1200],
  [0.4, 0.49, 1200, 1800],
  [0.61, 0.69, 1800, 2400],
  [0.78, 0.84, 2400, 3000],
] as const;
// station x, and the top of each station (the balloon sits above it)
export const STX = [0, 600, 1200, 1800, 2400, 3000, XT] as const;
export const STY = [-384, -378, -362, -342, -360, -362, -150] as const;
export const NR = 8;
export const RH = SH / NR;
export const ARM = 41.94;
export const ARML = 384;
export const PIV = [-208, -338] as const;
// tray slots: x offset and tilt
export const SLOT = [
  [-36, -1.2],
  [-12, 0.8],
  [12, -0.6],
  [36, 1.1],
] as const;
// the line repeats every PER units; the back layer (0.6×) and the front layer (1.25×) repeat with it
export const PER = 4400;
export const BKP = 0.6 * PER;
export const FRP = 1.25 * PER;
// drag chains of the plotter: [link count, bend radius, length]
export const CHH = [48, 9, 380 + 9 * Math.PI] as const;
export const CHV = [34, 8, 250 + 8 * Math.PI] as const;
// gear units: [x, teeth]; world scale, x shift, hit box [x0, x1, y0, y1]
export const GU = [
  [-40, 16],
  [2, 12],
  [32, 8],
] as const;
export const GS = 1.89;
export const GTX = 14.6;
export const GH = [-136, 110, 0, 104] as const;
// hanging tags: five per front period; tag i and tag i + 5 share one spring
export const NTG = 13;
export const tagX = (i: number) => -1820 + (i * FRP) / 5;
// drive rates rounded so one belt loop is a whole number of turns: the belt looks the same after each project
const qr = (rate: number, per: number) => (per * Math.round((LOOP * rate) / per)) / LOOP;
export const RRA = qr(1 / BR, TAU);
export const IRA = qr(1 / 6, TAU);
export const CHR = qr(14 / BR, 6.5);
// the whole line in the wide and settled views: belt start to tray end
export const LINE_W = 4260;
export const LINE_MID = 1805;
// the 3D view: yaw and tilt in degrees, perspective in px, depth of the back and front layers (world units)
export const YAW = 32;
export const TILT = 21;
export const PSP = 1250;
export const DB3 = 520;
export const DF3 = 300;
// the 3D framing
export function frame3(W: number, vy: number, vh: number) {
  const st1 = 600 * Math.cos(YAW / R2D);
  // about 2.25 stations across (the lab's "+" zoom step, so the hatched sides read), while the tops stay under the balloon row
  const se = Math.min(W / (2.25 * st1), (vh - 100) / 454);
  return { se, oye: vy + vh - Math.max(52, vh - 454 * se - 70) - 104 * se };
}

export type Pose = { x: number; y: number; sy: number; rot: number };

export function travelX(f: number) {
  let x = 0;
  for (const q of TR) if (f >= q[0]) x = lerp(q[2], q[3], mv(sg(f, q[0], q[1])));
  return x;
}

// the sheet: drop from the hopper, travel, push off at 50, slide down the chute into tray slot k
export function sheetPose(f: number, k: number): Pose {
  const slot = SLOT[k % 4];
  if (f < 0.04) {
    const a = f / 0.04;
    return a < 0.4 ? { x: 0, y: -258 + (SB + 258) * Math.pow(a / 0.4, 2), sy: 0.02, rot: 0 } : { x: 0, y: SB, sy: Math.sin((Math.PI / 2) * eo((a - 0.4) / 0.6)), rot: 0 };
  }
  if (f < 0.865) return { x: travelX(f), y: SB, sy: 1, rot: 0 };
  if (f < 0.885) return { x: 3000 + 190 * mv(sg(f, 0.865, 0.885)), y: SB, sy: 1, rot: 0 };
  const sx = XT + slot[0];
  if (f < 0.91) {
    const u = sg(f, 0.885, 0.91);
    const x = lerp(3190, sx, Math.pow(u, 1.7));
    const y = x < 3470 ? -14 + ((x - 3168) * 78) / 302 : lerp(64, 72, sg(x, 3470, sx));
    return { x, y, sy: 1, rot: 14.5 * sg(x, 3190, 3250) * (1 - sg(x, 3430, sx)) + slot[1] * sg(x, 3430, sx) };
  }
  return { x: sx, y: 72, sy: 1, rot: slot[1] };
}

// the carrier's place on the belt loop; the empty carrier goes round and back under the belt while the card shows
export function carrierS(f: number) {
  if (f < 0.865) return travelX(f) - XB0;
  return lerp(3000 - XB0, LOOP - XB0, ez(sg(f, 0.91, 0.97)));
}

// a point on the belt loop: [x, y, angle in degrees]
export function loopPose(s: number): [number, number, number] {
  s = ((s % LOOP) + LOOP) % LOOP;
  if (s < LT) return [XB0 + s, 0, 0];
  s -= LT;
  let a: number;
  if (s < Math.PI * BR) {
    a = s / BR;
    return [XB1 + BR * Math.sin(a), BR - BR * Math.cos(a), a * R2D];
  }
  s -= Math.PI * BR;
  if (s < LT) return [XB1 - s, 2 * BR, 180];
  a = (s - LT) / BR;
  return [XB0 - BR * Math.sin(a), BR + BR * Math.cos(a), 180 + a * R2D];
}

// the carrier's right arm folds up while the sheet is pushed off
export const carrierArm = (f: number) => 88 * ez(sg(f, 0.858, 0.866)) * (1 - ez(sg(f, 0.93, 0.96)));

// camera x in the machine's own frame: follows the sheet, waits at the tray, then rides on to the next machine's hopper
export function camT(f: number, sx: number) {
  if (f < 0.885) return sx;
  if (f < 0.91) return lerp(3190, XT, ez(sg(f, 0.885, 0.91)));
  if (f < 0.93) return XT;
  return lerp(XT, PER, mv(sg(f, 0.93, 1)));
}

// the machine copy the camera is in: one period per project, so the line is endless
export const camBase = (loop: number, k: number, n: number) => (loop * n + k) * PER;
// the camera in world units (unwrapped)
export const camWorld = (loop: number, k: number, n: number, f: number) => camBase(loop, k, n) + camT(f, sheetPose(f, k).x);

// D settles into a title once the first project is out and its card has left the tray
export const settleTarget = (T: number, idea: string | null) => (T >= 0.93 && idea == null ? 1 : 0);

// the first visit: the wide view while it draws and a moment after (tA s), then a push in as the sheet drops
export const introWide = (tA: number, f: number, drawing: boolean) => Math.max(drawing ? 1 : 1 - ez(sg(tA, 0.6, 1.8)), 1 - ez(sg(f, 0.01, 0.06)));

// sheets in the tray; a new round keeps the last tray full until it is out of view
export const trayCount = (k: number, loop: number, f: number, n: number) => (k === 0 && loop > 0 && f < 0.06 ? n : k);
// the finished sheet the card starts on: [slot, world x]; one period back while the next sheet runs (settled: the one tray in view)
export function trayCardX(f: number, k: number, n: number, sv: number): [number, number] {
  const tk = f >= 0.91 ? k : (k + n - 1) % n;
  return [tk, XT + SLOT[tk % 4][0] - (f >= 0.91 || sv > 0.5 ? 0 : PER)];
}

// 15 x-ray: scan progress, which of the three findings are lit, beam strength
export function xray(f: number) {
  const xa = sg(f, 0.13, 0.23);
  const xp = sg(xa, 0.08, 0.86);
  const lit = [0.3, 0.6, 0.93].map((e) => f >= 0.23 || xp >= e);
  return { xa, xp, lit, beam: sg(xa, 0, 0.08) * (1 - sg(xa, 0.9, 1)), shown: f >= 0.13 && f < 0.31 };
}

// 20 press: the crank angle target, then the slider-crank from the (sprung) angle
export function pressTh(f: number) {
  const pa = sg(f, 0.31, 0.4);
  return { pa, th: pa < 0.12 ? -0.32 * Math.sin((Math.PI * pa) / 0.12) : TAU * mv(sg(pa, 0.12, 0.9)) };
}
export function crank(th: number) {
  const sn = Math.sin(th);
  const cn = Math.cos(th);
  const ram = -300 - 38 * cn + Math.sqrt(120 * 120 - 38 * 38 * sn * sn);
  const lid = (Math.PI / 2) * clamp(((ram + 218) / 76) * 1.15, 0, 1);
  return { ram, lid, px: 275 + 38 * sn, py: -300 - 38 * cn };
}

// 30 plotter: beam y and head x, print row, and the four mask rects of the halftone edge behind the head
export function plotter(fp: number) {
  const pa = sg(fp, 0.505, 0.595);
  const rowBy = (j: number) => SB - SH + (j + 0.5) * RH - 24;
  let row = 0;
  let u = 0;
  let hx = 0;
  let by = -274;
  if (fp >= 0.49 && fp < 0.61) {
    if (fp < 0.505) {
      u = ez(sg(fp, 0.49, 0.505));
      by = lerp(-274, rowBy(0), u);
      hx = lerp(0, -150, u);
    } else if (fp < 0.595) {
      const q = pa * NR;
      row = Math.min(NR - 1, Math.floor(q));
      u = q - row;
      hx = (row % 2 ? -1 : 1) * lerp(-150, 150, ez(Math.min(1, u / 0.85)));
      by = rowBy(row) + (row < NR - 1 ? ez(sg(u, 0.85, 1)) * RH : 0);
    } else {
      u = ez(sg(fp, 0.595, 0.61));
      by = lerp(rowBy(NR - 1), -274, u);
      hx = lerp(-150, 0, u);
    }
  }
  const m = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  if (fp >= 0.595) m[0] = [-160, -200, 320, 200];
  else if (fp >= 0.505) {
    const ex = (hx * 160) / 150;
    const ry = -200 + row * RH;
    const done = u >= 0.85;
    m[0] = [-160, -200, 320, (row + (done ? 1 : 0)) * RH];
    if (!done) {
      if (row % 2 === 0) {
        m[1] = [-160, ry, Math.max(0, ex - 14 + 160), RH];
        m[2] = [ex - 14, ry, 7, RH];
        m[3] = [ex - 7, ry, 7, RH];
      } else {
        m[1] = [ex + 14, ry, Math.max(0, 160 - ex - 14), RH];
        m[2] = [ex + 7, ry, 7, RH];
        m[3] = [ex, ry, 7, RH];
      }
    }
  }
  return { by, hx, row, u, ink: fp >= 0.505 && fp < 0.595 && u < 0.85, m };
}

// a drag chain: a fixed run from uf, a U bend of radius R that rolls at half the carriage speed, a moving run to uc.
// u runs along (ax, ay) from (x0, y0); the moving run is 2R away along (nx, ny). Each link: [cx, cy, tx, ty]; the path draws each as a plate
export function chainLinks(x0: number, y0: number, ax: number, ay: number, nx: number, ny: number, C: readonly [number, number, number], uf: number, uc: number) {
  const R = C[1];
  const Lc = C[2];
  const ub = (uf + uc - (Lc - Math.PI * R)) / 2;
  const l1 = uf - ub;
  const d = Lc / C[0];
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < C[0]; i++) {
    const s = (i + 0.5) * d;
    let u: number, o: number, tu: number, tn: number;
    if (s < l1) [u, o, tu, tn] = [uf - s, 0, -1, 0];
    else if (s < l1 + Math.PI * R) {
      const a = (s - l1) / R;
      [u, o, tu, tn] = [ub - R * Math.sin(a), R - R * Math.cos(a), -Math.cos(a), Math.sin(a)];
    } else [u, o, tu, tn] = [ub + s - l1 - Math.PI * R, 2 * R, 1, 0];
    out.push([x0 + ax * u + nx * o, y0 + ay * u + ny * o, ax * tu + nx * tn, ay * tu + ny * tn]);
  }
  return out;
}
export function chainPath(x0: number, y0: number, ax: number, ay: number, nx: number, ny: number, C: readonly [number, number, number], uf: number, uc: number) {
  const hw = C[2] / C[0] / 2 - 0.6;
  return chainLinks(x0, y0, ax, ay, nx, ny, C, uf, uc)
    .map(([cx, cy, tx, ty]) => {
      const q = [
        [-hw, -3.5],
        [hw, -3.5],
        [hw, 3.5],
        [-hw, 3.5],
      ];
      return `M${q.map((v) => `${(cx + v[0] * tx - v[1] * ty).toFixed(1)} ${(cy + v[0] * ty + v[1] * tx).toFixed(1)}`).join("L")}Z`;
    })
    .join("");
}

// 40 gate: probe i travel, lamp i on, gauge needle target (no idle wiggle)
export function probe(f: number, i: number) {
  const ta = sg(f, 0.69, 0.78);
  return 18 * ez(sg(ta, 0.06 + i * 0.05, 0.2 + i * 0.05)) * (1 - ez(sg(ta, 0.84 + i * 0.03, 0.96 + i * 0.03))) - 5 * tri(sg(ta, i * 0.05, 0.06 + i * 0.05));
}
export const LAMP_AT = [0.35, 0.48, 0.61].map((v) => 0.69 + v * 0.09);
export const lampOn = (f: number, i: number) => f >= LAMP_AT[i] && f < 0.8;
export const needle = (f: number) => -110 + 160 * ez(sg(f, 0.69 + 0.62 * 0.09, 0.69 + 0.72 * 0.09)) * (1 - ez(sg(f, 0.785, 0.8)));

// 50 ship: stamp arm angle, pusher x (and its hard stop while it pushes)
export function armAngle(f: number) {
  const a = sg(f, 0.84, 0.865);
  if (a <= 0 || a >= 1) return -3;
  if (a < 0.15) return -3 - 7 * Math.sin((Math.PI * a) / 0.15);
  if (a < 0.5) return lerp(-3, ARM, Math.pow((a - 0.15) / 0.35, 3));
  if (a < 0.62) return ARM;
  return lerp(ARM, -3, mv((a - 0.62) / 0.38));
}
export function pusher(f: number, px: number) {
  if (f >= 0.855 && f < 0.865) return -168 - 8 * tri(sg(f, 0.855, 0.865));
  if (f >= 0.865 && f < 0.885) return px - 3000 - 160;
  if (f >= 0.885 && f < 0.905) return lerp(30, -168, ez(sg(f, 0.885, 0.905)));
  return -168;
}
export const pusherStop = (f: number, px: number) => (f >= 0.86 && f < 0.885 ? px - 3000 - 160 : null);

// gears turn with the clock (backward with the crank, still when stopped)
export const gearAngle = (T: number) => (((T * 1080) % 360) + 360) % 360;
