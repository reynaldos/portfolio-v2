// The About page as pure functions: gauge angles, the night rule, the strip-chart trace, the counters.
// No DOM here. components/about/about.tsx draws the result; a temp test checks it.

// dial: 0 → −120°, the scale → +120°. The scale is the top count, at least 5
export const scaleOf = (counts: number[]) => Math.max(5, ...counts);
export const angle = (count: number, scale: number) => -120 + 240 * Math.min(1, Math.max(0, count / scale));

// a gauge's self-test at t ms: sweep to full scale, hold, fall to the reading (first reached at TEST_HIT), ring out
const UP = 600; // sweep to full scale
const HOLD = 780; // hold at full scale until here
export const TEST_MS = 2000;
export const TEST_HIT = HOLD + (TEST_MS - HOLD) / 6; // the first time the needle reaches the reading
export function selfTest(t: number, end: number) {
  if (t <= 0) return -120;
  if (t < UP) return -120 + 240 * (t / UP) ** 2 * (3 - (2 * t) / UP);
  if (t < HOLD) return 120;
  if (t >= TEST_MS) return end;
  const u = (t - HOLD) / (TEST_MS - HOLD);
  return Math.max(-120, end + (120 - end) * Math.exp(-4 * u) * Math.cos(3 * Math.PI * u) * (1 - u));
}

// Rey's night: 22:00 to 07:00 in his time zone
export const isNight = (hour: number) => hour >= 22 || hour < 7;
export function hourIn(tz: string, now = new Date()) {
  const f = (zone: string) => +new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format(now);
  try {
    return f(tz);
  } catch {
    return f("America/New_York");
  }
}

// "Atlanta, GA" → "Atlanta"
export const city = (location: string) => location.split(",")[0].trim();

// "https://github.com/reynaldos/" → "reynaldos"; anything that is not a GitHub login → ""
export function githubLogin(url: string | null) {
  const m = url?.match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})\/?$/);
  return m ? m[1] : "";
}

// the chart's fixed y scale: 0 to 20 contributions a day; a busier stretch runs out of the top of the paper
export const CHART_TOP = 20;
// daily values → points in a 1000 × 100 box (y down), with margins so the pen head stays inside
export function trace(days: number[]) {
  const n = Math.max(1, days.length - 1);
  return days.map((v, i) => ({ x: 12 + (i / n) * 976, y: 93 - (v / CHART_TOP) * 86 }));
}

// the pen at progress t (0..1): x and y on the trace
export function penAt(pts: { x: number; y: number }[], t: number) {
  if (!pts.length) return { x: 0, y: 93 };
  const f = Math.min(1, Math.max(0, t)) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  if (i < 0) return pts[0];
  const k = f - i;
  return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k };
}

// this year − the earliest project start year; null when no project has a year
export function yearsRunning(starts: (number | null)[], year: number) {
  const s = starts.filter((y): y is number => !!y);
  return s.length ? Math.max(0, year - Math.min(...s)) : null;
}

// 8 → ["0","0","0","8"]; a number too long keeps all its digits
export const digits = (n: number, len: number) => String(n).padStart(len, "0").split("");

// "a | b | c" → ["a", "b", "c"]
export const splitLines = (s: string) => s.split("|").map((l) => l.trim()).filter(Boolean);

// a line on a split-flap: two halves, broken at the space nearest the middle (or after a hyphen)
export function halves(t: string): [string, string] {
  let best = -1;
  for (let i = 0; i < t.length; i++) if (t[i] === " " && (best < 0 || Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2))) best = i;
  if (best < 0) best = t.indexOf("-");
  if (best < 0) return [t, ""];
  return t[best] === "-" ? [t.slice(0, best + 1), t.slice(best + 1)] : [t.slice(0, best), t.slice(best + 1)];
}

// one warning label: the line it shows, the line before (for the flap) and how many turns it made
export type Flap = { cur: number; prev: number; n: number };
// label k turns to the next line the other label does not show; with two lines the labels swap
export function turn(L: Flap[], k: number, total: number): Flap[] {
  if (total < 2) return L;
  const flip = (o: Flap, cur: number): Flap => ({ cur, prev: o.cur, n: o.n + 1 });
  if (total === 2) return L.map((o) => flip(o, 1 - o.cur));
  const other = L[1 - k].cur;
  let v = L[k].cur;
  do v = (v + 1) % total;
  while (v === other);
  return L.map((o, i) => (i === k ? flip(o, v) : o));
}

// mean of the last w days at each day, so empty days (weekends) do not pull the pen to 0
export function rolling(days: number[], w = 7) {
  let sum = 0;
  return days.map((v, i) => {
    sum += v - (i >= w ? days[i - w] : 0);
    return sum / Math.min(i + 1, w);
  });
}

// the first day of each month in n days that end on `end` (YYYY-MM-DD): x on the trace scale and the month (0–11)
export function months(end: string, n: number) {
  const last = Date.parse(`${end}T00:00:00Z`);
  const out: { x: number; m: number }[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(last - (n - 1 - i) * 864e5);
    if (d.getUTCDate() === 1) out.push({ x: 12 + (i / Math.max(1, n - 1)) * 976, m: d.getUTCMonth() });
  }
  return out;
}

// y-axis marks: 0, the middle and the top of the fixed scale
export const yMarks = () => [0, CHART_TOP / 2, CHART_TOP].map((v) => ({ v, y: 93 - (v / CHART_TOP) * 86 }));

// stretches of the trace above the paper (y < 0), each with the highest y: where an extension sheet is taped on
export function overflows(pts: { x: number; y: number }[]) {
  const out: { x0: number; x1: number; top: number }[] = [];
  let cur: (typeof out)[number] | null = null;
  pts.forEach((p, i) => {
    if (p.y >= 0) return void (cur = null);
    if (!cur) out.push((cur = { x0: pts[Math.max(0, i - 1)].x, x1: p.x, top: p.y }));
    cur.x1 = pts[Math.min(pts.length - 1, i + 1)].x;
    cur.top = Math.min(cur.top, p.y);
  });
  return out;
}
