import "server-only";
import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { COOKIE, SESSION_DAYS, makeSession, readSession } from "@/lib/session";

// the password screen's row; before the first change, the env hash and version 0
export async function adminRow() {
  const row = await db.admin.findUnique({ where: { id: 1 } });
  return { passwordHash: row?.passwordHash ?? process.env.ADMIN_PASSWORD_HASH ?? "", sessionVersion: row?.sessionVersion ?? 0, fromDb: !!row?.passwordHash };
}

// Every admin page and action calls this; the proxy alone is not enough, because actions can be called directly.
// connection() keeps the expiry check (Date.now) out of the prerender. A version behind the row means "logged out everywhere".
export async function requireAdmin() {
  await connection();
  const version = readSession((await cookies()).get(COOKIE)?.value);
  if (version === null || version !== (await adminRow()).sessionVersion) redirect("/admin/login");
}

export async function startSession(version: number) {
  (await cookies()).set(COOKIE, makeSession(version), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/admin", maxAge: SESSION_DAYS * 86400 });
}

// also ends a draft preview in this browser
export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
  (await draftMode()).disable();
}
