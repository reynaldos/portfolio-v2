"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

// Inbox rows are read live (no cache tag), so a change only refreshes the admin page
const Id = z.cuid();
const Move = z.enum(["read", "archived"]);

// opening a new order; no refresh, so it stays in view until the next visit
export async function markRead(id: string) {
  await requireAdmin();
  await db.contactSubmission.updateMany({ where: { id: Id.parse(id), status: "new" }, data: { status: "read" } });
}

// Archive, or Unarchive back to Read
export async function setInboxStatus(id: string, status: "read" | "archived") {
  await requireAdmin();
  await db.contactSubmission.updateMany({ where: { id: Id.parse(id) }, data: { status: Move.parse(status) } });
  refresh();
}

export async function deleteOrder(id: string) {
  await requireAdmin();
  await db.contactSubmission.deleteMany({ where: { id: Id.parse(id) } });
  refresh();
}
