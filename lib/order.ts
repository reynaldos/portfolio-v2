// The work order as pure functions: the 0.00 → 1 score, the error lines, the punch card, the phrase.
// No DOM here. components/contact/contact.tsx draws the result; a temp test checks it.
import { fill, type MachineText } from "@/lib/machine/text";

type Text = MachineText["contact"];

// the exact values the server action takes; the chip labels come from the copy
export const JOBS = ["NEW BUILD", "FIX OR IMPROVE", "DESIGN + BUILD", "JUST A QUESTION"] as const;
export const MIN = 12; // message characters
export const COLS = 34; // punch card columns
export const FIELDS = ["name", "email", "jobType", "message"] as const;
export type Field = (typeof FIELDS)[number];
export type Draft = { name: string; email: string; job: number; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WEIGHT: Record<Field, number> = { name: 25, email: 25, jobType: 15, message: 35 };

export function score(d: Draft) {
  const v = { name: d.name.trim(), email: d.email.trim(), message: d.message.trim() };
  const ok: Record<Field, boolean> = { name: !!v.name, email: EMAIL.test(v.email), jobType: d.job >= 0 && d.job < JOBS.length, message: v.message.length >= MIN };
  const pts = FIELDS.reduce((s, k) => s + (ok[k] ? WEIGHT[k] : 0), 0);
  return { ok, pts, n: (pts / 100).toFixed(2), len: v.message.length, first: FIELDS.find((k) => !ok[k]) ?? null };
}

// the plain-word line under a bad field
export function sayError(k: Field, d: Draft, t: Text) {
  if (k === "name") return t.errName;
  if (k === "email") return d.email.trim() ? t.errEmail : t.errEmailEmpty;
  if (k === "jobType") return t.errJob;
  return fill(t.errMessage, { min: MIN, n: Math.max(0, MIN - d.message.trim().length) });
}

// "WO-0042"
export const woLabel = (no: number) => `WO-${String(no).padStart(4, "0")}`;

// the text on the ticket: the idea first when one is on file
export const punchText = (idea: string | null, message: string, t: Text) => (idea ? `${fill(t.ideaPunch, { idea })} ` : "") + message.trim();

// one column per letter, the whole text: the letter shown on top and the rows (0–6, top = high bit) with a hole
export const punch = (text: string) =>
  [...text].map((ch) => {
    const code = ch.charCodeAt(0) & 127;
    return { ch: ch === " " ? "·" : ch, rows: [0, 1, 2, 3, 4, 5, 6].filter((r) => (code >> (6 - r)) & 1) };
  });

// the PUNCHED row: cut at the card width
export const clip = (text: string) => (text.length > COLS ? `${text.slice(0, COLS)} …` : text);

export const phrase = (job: string, t: Text) => [t.phrase1, t.phrase2, t.phrase3, t.phrase4][JOBS.indexOf(job as (typeof JOBS)[number])] ?? "";
