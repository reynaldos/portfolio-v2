"use server";

import { updateTag } from "next/cache";
import { ProfileInput, issues } from "@/lib/admin-schemas";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { dropFiles } from "@/lib/r2";

export type SaveResult = { ok: true } | { error: string } | undefined;

export async function saveProfile(_: SaveResult, form: FormData): Promise<SaveResult> {
  await requireAdmin();
  const parsed = ProfileInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: issues(parsed.error) };
  const old = await db.profile.findUnique({ where: { id: 1 }, select: { portraitKey: true, resumeKey: true } });
  if (!old) return { error: "No profile row. Run the seed first." };
  await db.profile.update({ where: { id: 1 }, data: parsed.data });
  // a replaced file is dropped from R2 after the row points at the new one
  const keep = [parsed.data.portraitKey, parsed.data.resumeKey];
  await dropFiles([old.portraitKey, old.resumeKey].filter((k) => !keep.includes(k)));
  updateTag(TAGS.profile);
  return { ok: true };
}
