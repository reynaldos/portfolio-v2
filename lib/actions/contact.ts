"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { isBot, parseOrder, woNo, type OrderInput, type OrderResult } from "@/lib/contact";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { clientIp, human } from "@/lib/human";

export type { OrderResult } from "@/lib/contact";

// Save first, then send. A failed email keeps the row, so the inbox still has it.
export async function sendOrder(raw: Record<string, string>): Promise<OrderResult> {
  const parsed = parseOrder(raw);
  if (!parsed.ok) return parsed;
  const d = parsed.data;
  // tell bots nothing: a fake ticket, no DB
  if (isBot(d)) return { ok: true, no: woNo(), emailSent: true };

  try {
    const ip = clientIp(await headers());
    if (!(await human(d.turnstile, ip))) return { ok: false, reason: "spam" };
    const ipHash = createHash("sha256").update(ip).digest("hex");
    const recent = await db.contactSubmission.count({ where: { ipHash, createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) } } });
    if (recent >= 3) return { ok: false, reason: "rate" };

    const row = await save(d, ipHash);
    if (!row) return { ok: false, reason: "error" };

    // the reason goes to the server log; the ticket only shows that the bell did not ring
    const sent = await sendEmail(d, row.no).then(() => true, (e) => { console.error("EmailJS send failed:", e); return false; });
    // the order is saved and mailed: a failed flag write must not show the visitor a jam
    if (sent) await db.contactSubmission.update({ where: { id: row.id }, data: { emailSent: true } }).catch((e) => console.error("emailSent flag failed:", e));
    return { ok: true, no: row.no, emailSent: sent };
  } catch (e) {
    console.error("sendOrder failed:", e);
    return { ok: false, reason: "error" };
  }
}

// a random WO number; a taken one (unique index) gets a new pick, a few times
async function save(d: OrderInput, ipHash: string) {
  for (let i = 0; i < 5; i++) {
    try {
      return await db.contactSubmission.create({ data: { no: woNo(), name: d.name, email: d.email, jobType: d.jobType, message: d.message, idea: d.idea, ipHash }, select: { id: true, no: true } });
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  console.error("sendOrder: no free WO number after 5 tries");
  return null;
}

async function sendEmail(d: OrderInput, no: number) {
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY) throw new Error("an EMAILJS_* env value is missing");
  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      accessToken: EMAILJS_PRIVATE_KEY,
      template_params: { name: d.name, email: d.email, job_type: d.jobType, message: d.message, idea: d.idea ?? "", wo: `WO-${no}` },
    }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
}
