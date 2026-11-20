import DEFAULT from "./text.json";

// Every visible word of the hero machine. Defaults live in text.json; the admin saves an override in Profile.machine.
export type MachineText = typeof DEFAULT;
export const DEFAULT_TEXT: MachineText = DEFAULT;

// Copies only the string leaves that exist in the defaults, so a bad or old override can never break the hero.
function merge<T>(base: T, over: unknown): T {
  if (typeof base === "string") return (typeof over === "string" ? over : base) as T;
  if (Array.isArray(base)) return base.map((b, i) => merge(b, Array.isArray(over) ? over[i] : undefined)) as T;
  if (base && typeof base === "object") {
    const o = over && typeof over === "object" ? (over as Record<string, unknown>) : {};
    return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, merge(v, o[k])])) as T;
  }
  return base;
}

export const mergeText = (over: unknown): MachineText => merge(DEFAULT_TEXT, over);

// "{n} OF {total}" → "2 OF 4"
export const fill = (t: string, vars: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
