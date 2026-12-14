"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminRow, endSession, requireAdmin, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { clientIp, human } from "@/lib/human";
import { hashPassword, verifyPassword } from "@/lib/session";

export type LoginResult = { error: string } | undefined;
export type PasswordResult = { ok: true } | { error: string } | undefined;

// Five failed tries in fifteen minutes from one IP lock the form for a while
export async function login(_: LoginResult, form: FormData): Promise<LoginResult> {
  const ip = clientIp(await headers());
  const ipHash = createHash("sha256").update(ip).digest("hex");
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const fails = await db.loginAttempt.count({ where: { ipHash, ok: false, createdAt: { gt: since } } });
  if (fails >= 5) return { error: "Too many tries. Wait fifteen minutes." };
  if (!(await human(String(form.get("cf-turnstile-response") ?? ""), ip))) return { error: "The spam check did not pass. Try again." };

  const admin = await adminRow();
  const ok = verifyPassword(String(form.get("password") ?? ""), admin.passwordHash);
  await db.loginAttempt.create({ data: { ipHash, ok } });
  if (!ok) return { error: "Wrong password." };
  await startSession(admin.sessionVersion);
  redirect("/admin/profile");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

const Password = z
  .object({ current: z.string(), next: z.string().min(12, "Use 12 characters or more."), repeat: z.string() })
  .refine((v) => v.next === v.repeat, "The two new passwords are not the same.");

// The new hash goes to the database; the version bump ends every other session, and this browser gets a new cookie
export async function changePassword(_: PasswordResult, form: FormData): Promise<PasswordResult> {
  await requireAdmin();
  const parsed = Password.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!verifyPassword(parsed.data.current, (await adminRow()).passwordHash)) return { error: "The current password is wrong." };
  const passwordHash = hashPassword(parsed.data.next);
  const row = await db.admin.upsert({ where: { id: 1 }, create: { id: 1, passwordHash, sessionVersion: 1 }, update: { passwordHash, sessionVersion: { increment: 1 } } });
  await startSession(row.sessionVersion);
  return { ok: true };
}

// Ends every session, this one too
export async function logoutEverywhere() {
  await requireAdmin();
  await db.admin.upsert({ where: { id: 1 }, create: { id: 1, sessionVersion: 1 }, update: { sessionVersion: { increment: 1 } } });
  await endSession();
  redirect("/admin/login");
}
