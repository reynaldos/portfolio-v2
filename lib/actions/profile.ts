"use server";

import { updateTag } from "next/cache";
import { ProfileInput, issues, type Xp } from "@/lib/admin-schemas";
import { requireAdmin } from "@/lib/auth";
import { readExperience, TAGS } from "@/lib/data";
import { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/db";
import { dropFiles } from "@/lib/r2";

export type SaveResult = { ok: true } | { error: string } | undefined;

export async function saveProfile(_: SaveResult, form: FormData): Promise<SaveResult> {
  await requireAdmin();
  const parsed = ProfileInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: issues(parsed.error) };
  const [old, oldXp] = await Promise.all([db.profile.findUnique({ where: { id: 1 }, select: { portraitKey: true, resumeKey: true } }), readExperience()]);
  if (!old) return { error: "No profile row. Run the seed first." };
  try {
    await db.profile.update({ where: { id: 1 }, data: parsed.data });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2022") return { error: "The experience column is not in the database. Run prisma/postgres/migrations/planned/2026-12-18_experience.sql first." };
    throw err;
  }
  // a replaced file is dropped from R2 after the row points at the new one
  const keep = [parsed.data.portraitKey, parsed.data.resumeKey, ...parsed.data.experience.map((x: Xp) => x.logoKey)];
  await dropFiles([old.portraitKey, old.resumeKey, ...oldXp.map((x) => x.logoKey)].filter((k) => !keep.includes(k)));
  updateTag(TAGS.profile);
  return { ok: true };
}
