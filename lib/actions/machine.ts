"use server";

import { updateTag } from "next/cache";
import { MachineInput, issues } from "@/lib/admin-schemas";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import type { SaveResult } from "@/lib/actions/profile";

const MISSING = "The machine column is missing. Run prisma/postgres/migrations/planned/2026-11-20_machine-text.sql first.";

async function write(machine: Prisma.InputJsonValue | typeof Prisma.DbNull): Promise<SaveResult> {
  try {
    await db.profile.update({ where: { id: 1 }, data: { machine } });
  } catch {
    return { error: MISSING };
  }
  updateTag(TAGS.profile);
  return { ok: true };
}

export async function saveMachine(_: SaveResult, form: FormData): Promise<SaveResult> {
  await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("data") ?? ""));
  } catch {
    return { error: "Bad form data. Reload and try again." };
  }
  const parsed = MachineInput.safeParse(raw);
  if (!parsed.success) return { error: issues(parsed.error) };
  return write(parsed.data);
}

export async function resetMachine(): Promise<SaveResult> {
  await requireAdmin();
  return write(Prisma.DbNull);
}
