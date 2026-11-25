import { draftMode } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

// Admin only: turn on draft mode, then open the real case page of a project (draft or not)
export async function GET(request: Request) {
  await requireAdmin();
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const p = await db.project.findUnique({ where: { id }, select: { slug: true } });
  if (!p) notFound();
  (await draftMode()).enable();
  redirect(`/work/${p.slug}`);
}
