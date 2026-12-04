import { z } from "zod";
import { FIELDS, JOBS, MIN, type Field } from "@/lib/order";

// The work order parts that need no DB: the schema, the bot check and the WO number.
// Plain module: "use server" files may export only async functions.

export type OrderField = Field;
export type OrderResult =
  | { ok: true; no: number; emailSent: boolean }
  | { ok: false; reason: "invalid" | "spam" | "rate" | "error"; field?: OrderField };

export const Order = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().pipe(z.email()),
  jobType: z.enum(JOBS),
  message: z.string().trim().min(MIN).max(5000),
  idea: z.string().trim().max(140).optional().transform((v) => v || null),
  fax: z.string().optional(), // honeypot: humans never see it; a filled one is dropped, not refused (not "website": autofill fills that)
  elapsed: z.coerce.number().int().nonnegative(), // ms on the page, from the browser clock only
  turnstile: z.string().optional(),
});
export type OrderInput = z.infer<typeof Order>;

// zod first; a bad field comes back by name so the form can mark it
export function parseOrder(raw: Record<string, string>): { ok: true; data: OrderInput } | { ok: false; reason: "invalid"; field?: OrderField } {
  const parsed = Order.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };
  const key = String(parsed.error.issues[0].path[0]);
  return { ok: false, reason: "invalid", ...((FIELDS as readonly string[]).includes(key) && { field: key as OrderField }) };
}

// bots fill the hidden field or send within three seconds of the page opening
export const isBot = (d: Pick<OrderInput, "fax" | "elapsed">) => !!d.fax || d.elapsed < 3000;

// the WO number on the ticket: random 1000–9999; the unique index catches a repeat
export const woNo = () => 1000 + Math.floor(Math.random() * 9000);
