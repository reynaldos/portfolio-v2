import { connection } from "next/server";
import { MachineForm } from "@/components/admin/machine-form";
import { db } from "@/lib/db";
import { DEFAULT_TEXT, mergeText } from "@/lib/machine/text";

export const instant = false;

export default async function AdminMachine() {
  await connection();
  let text = DEFAULT_TEXT;
  let ready = true;
  try {
    const row = await db.profile.findUnique({ where: { id: 1 }, select: { machine: true } });
    text = mergeText(row?.machine);
  } catch {
    ready = false; // the column is not in the DB yet
  }
  return (
    <>
      <h1 className="h2 mb-6">Machine</h1>
      {!ready && <p className="mono text-xs text-bad mb-4" role="alert">Run prisma/postgres/migrations/planned/2026-11-20_machine-text.sql first. Save and reset stay off until then.</p>}
      <MachineForm initial={text} ready={ready} />
    </>
  );
}
