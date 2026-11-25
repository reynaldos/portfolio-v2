// The warehouse rack as pure functions: items + grouping → bay positions, plates, posts, shelves, open bays, crane target.
// No DOM here. components/work/warehouse.tsx draws the result; a temp test checks it with 8, 25 and 50 items.

import { pad } from "@/lib/machine/math";

export type Bay = {
  slug: string;
  n: string; // "01"
  name: string;
  line: string;
  stack: string[];
  type: string; // client | work | personal | experiment | yours
  cover: string;
  alt: string;
  live: string | null;
  repo: string | null;
  status: "live" | "archived" | "offline";
  year: string;
};

export type Mode = "all" | "type" | "stack";
export const MODES: [Mode, string, number][] = [
  ["all", "ALL", -50],
  ["type", "TYPE", 0],
  ["stack", "STACK", 50],
];
export const TYPES = ["client", "work", "personal"];
export const YOU = "you";
export const CAPACITY = 25;

// drawing: 1040 wide; bays flow from x 40 to 920; the lever sits at the right
export const W = 1040;
export const X0 = 40;
export const X1 = 920;
export const T0 = 12;
export const PLATE = 34; // room over the bays for a stencil plate
export const CRANE_MS = 500;
export const SIZE = {
  large: { w: 212, pitch: 220, h: 182, cover: { x: 6, y: 26, w: 200, h: 125 } },
  crate: { w: 208, pitch: 220, h: 108, cover: { x: 0, y: 0, w: 208, h: 108 } }, // an experiment on the bench
} as const;
export type Size = keyof typeof SIZE;
const CRATE = SIZE.crate;
const SHELF_GAP = 4;
const ROW_GAP = 20;

export type Pos = { x: number; y: number; size: Size };
export type Layout = {
  pos: Record<string, Pos>; // by slug (experiments only while the shelf is open)
  plates: { name: string; x: number; y: number; w: number }[];
  posts: { x: number; y: number; h: number }[];
  shelves: number[]; // y of each shelf
  open: { x: number; y: number; count: number; from: string; to: string } | null;
  bench: { x: number; y: number; w: number; h: number; crates: { slug: string | null; x: number; y: number }[] } | null;
  floor: number; // y of the rail
  H: number; // drawing height
};

export const isYou = (b: Bay) => b.slug === YOU;
export const isExperiment = (b: Bay) => b.type === "experiment";

// a project matches a tech by an exact stack value; when no project matches that way, by contains
const eq = (s: string, t: string) => s.toLowerCase() === t.toLowerCase();
const has = (s: string, t: string) => s.toLowerCase().includes(t.toLowerCase());
export function lit(items: Pick<Bay, "slug" | "stack">[], tech: string | null): Set<string> {
  if (!tech) return new Set();
  const exact = items.filter((b) => b.stack.some((s) => eq(s, tech)));
  const hits = exact.length ? exact : items.filter((b) => b.stack.some((s) => has(s, tech)));
  return new Set(hits.map((b) => b.slug));
}

// the main framework without its version: "Next.js 16" and "Next.js" share a section
const framework = (b: Bay) => (b.stack[0] ?? "").replace(/\s+v?\d[\d.x]*$/i, "");

// sections for a grouping mode; names carry the count. TYPE = CLIENT, WORK, PERSONAL, YOURS; STACK = one per main framework
export function sections(items: Bay[], mode: Mode, plateName: (key: string) => string) {
  const rack = items.filter((b) => !isYou(b));
  const you = items.filter(isYou);
  if (mode === "all") return [{ name: null as string | null, bays: items }];
  const key = (b: Bay) => (mode === "type" ? b.type : framework(b));
  const keys = mode === "type" ? TYPES.filter((t) => rack.some((b) => b.type === t)) : [...new Set(rack.map(key))];
  const out = keys.map((k) => {
    const bays = rack.filter((b) => key(b) === k);
    return { name: `${plateName(k)} · ${bays.length}`, bays };
  });
  if (you.length) out.push({ name: `${plateName(YOU)} · ${you.length}`, bays: you });
  return out;
}

// flow the sections into shelf rows (all bays one size) with a gap and a divider post between sections.
// A section that fits on one shelf starts a new shelf rather than split; a longer one fills from where it is.
export function layout(items: Bay[], mode: Mode, opts: { lever?: boolean; experiments?: Bay[]; plateName?: (k: string) => string } = {}): Layout {
  const plateName = opts.plateName ?? ((k) => k.toUpperCase());
  const main = items.filter((b) => !isExperiment(b));
  const B = SIZE.large;
  const G = 40;
  const per = Math.floor((X1 + 1 - X0) / B.pitch); // bays on a full shelf
  type Row = { bays: { slug: string; x: number }[]; plates: { name: string; x: number; w: number }[]; posts: number[]; end: number };
  const rows: Row[] = [];
  let row!: Row;
  let x = X0;
  const newRow = () => {
    row = { bays: [], plates: [], posts: [], end: X0 };
    rows.push(row);
    x = X0;
  };
  newRow();
  for (const sec of sections(main, mode, plateName)) {
    let plate: Row["plates"][number] | null = null;
    if (x > X0) {
      const room = Math.floor((X1 + 1 - x - G) / B.pitch);
      if (room < 1 || (sec.bays.length > room && sec.bays.length <= per)) newRow();
      else {
        row.posts.push(x + G / 2 - 6);
        x += G;
      }
    }
    for (const b of sec.bays) {
      if (x + B.pitch > X1 + 1) {
        newRow();
        plate = null;
      }
      if (!plate && sec.name) {
        plate = { name: sec.name, x, w: 0 };
        row.plates.push(plate);
      }
      row.bays.push({ slug: b.slug, x });
      x += B.pitch;
      row.end = x;
      if (plate) plate.w = x - plate.x - 8;
    }
  }

  const out: Layout = { pos: {}, plates: [], posts: [], shelves: [], open: null, bench: null, floor: 0, H: 0 };
  let y = T0;
  for (const r of rows) {
    if (!r.bays.length) continue;
    const top = y + PLATE;
    for (const b of r.bays) out.pos[b.slug] = { x: b.x, y: top, size: "large" };
    for (const p of r.plates) out.plates.push({ name: p.name, x: p.x, y, w: Math.max(p.w, 100) });
    for (const px of r.posts) out.posts.push({ x: px, y, h: PLATE + SIZE.large.h + SHELF_GAP + 6 });
    out.shelves.push(top + SIZE.large.h + SHELF_GAP);
    y = top + SIZE.large.h + SHELF_GAP + ROW_GAP;
  }

  // the open bays: one thin row, in the free end of the last shelf when it fits
  const n = main.filter((b) => !isYou(b)).length;
  const count = CAPACITY - n;
  const last = rows[rows.length - 1];
  const lastH = PLATE + SIZE.large.h + SHELF_GAP;
  y += 8;
  if (count > 0) {
    const side = X1 - last.end >= 640;
    out.open = { x: side ? last.end + 16 : X0, y: side ? y - lastH + PLATE : y, count, from: pad(n + 1), to: pad(CAPACITY) };
    if (!side) y += 64;
  }

  // the experiments shelf behind the maintenance lever
  if (opts.lever) {
    const xs = (opts.experiments ?? []).filter(isExperiment);
    const slots = xs.length ? xs.map((b) => b.slug) : [null];
    const crates = slots.map((slug, k) => ({ slug, x: X0 + (k % 4) * CRATE.pitch, y: y + PLATE + Math.floor(k / 4) * (CRATE.h + 16) }));
    const rowsN = Math.ceil(slots.length / 4);
    const h = PLATE + rowsN * (CRATE.h + 16);
    out.bench = { x: X0, y, w: X1 - X0, h, crates };
    for (const c of crates) if (c.slug) out.pos[c.slug] = { x: c.x, y: c.y, size: "crate" };
    out.shelves.push(y + h);
    y += h + ROW_GAP;
  }
  out.floor = y + 8;
  out.H = out.floor + 52;
  return out;
}

// bays on one shelf share a bottom edge, whatever their size
export const shelfY = (p: Pos) => p.y + SIZE[p.size].h;

// shelf order of the bays: top shelf first, then left to right
export const shelfOrder = (L: Layout, slugs = Object.keys(L.pos)) => slugs.filter((s) => L.pos[s]).sort((a, b) => shelfY(L.pos[a]) - shelfY(L.pos[b]) || L.pos[a].x - L.pos[b].x);

// first lit bay in shelf order
export const firstLit = (L: Layout, on: Set<string>) => shelfOrder(L, [...on])[0] ?? null;

// arrow keys: left and right walk the shelf order; up and down go to the nearest bay on the row above or below
export function step(L: Layout, from: string, key: string): string | null {
  const order = shelfOrder(L);
  const i = order.indexOf(from);
  if (i < 0) return null;
  if (key === "ArrowLeft") return order[Math.max(0, i - 1)];
  if (key === "ArrowRight") return order[Math.min(order.length - 1, i + 1)];
  const p = L.pos[from];
  const rowsY = [...new Set(order.map((s) => shelfY(L.pos[s])))].sort((a, b) => a - b);
  const r = rowsY.indexOf(shelfY(p));
  const ty = rowsY[key === "ArrowUp" ? r - 1 : r + 1];
  if (ty == null) return null;
  const row = order.filter((s) => shelfY(L.pos[s]) === ty);
  return row.reduce((best, s) => (Math.abs(L.pos[s].x - p.x) < Math.abs(L.pos[best].x - p.x) ? s : best), row[0]);
}

// the state that lives in the URL: ?view=list&group=type&tech=react&bay=<slug>&lever=1
export type UrlState = { list: boolean; mode: Mode; tech: string | null; bay: string | null; lever: boolean };
const isMode = (m: string | null): m is Mode => m === "all" || m === "type" || m === "stack";
export function parseState(search: string, techs: string[]): UrlState {
  const q = new URLSearchParams(search);
  const g = q.get("group");
  const t = q.get("tech");
  return {
    list: q.get("view") === "list",
    mode: isMode(g) ? g : "all",
    tech: (t && techs.find((x) => x.toLowerCase() === t.toLowerCase())) || null,
    bay: q.get("bay") || null,
    lever: q.get("lever") === "1",
  };
}
export function toSearch(s: UrlState) {
  const q = new URLSearchParams();
  if (s.list) q.set("view", "list");
  if (s.mode !== "all") q.set("group", s.mode);
  if (s.tech) q.set("tech", s.tech.toLowerCase());
  if (s.bay) q.set("bay", s.bay);
  if (s.lever) q.set("lever", "1");
  const t = q.toString();
  return t ? `?${t}` : "";
}
