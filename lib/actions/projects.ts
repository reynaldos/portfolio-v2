"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { FeaturedIds, Ids, ProjectInput, Status, issues, publishable } from "@/lib/admin-schemas";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { dropFiles } from "@/lib/r2";
import { slugify } from "@/lib/site";

export type SaveResult = { ok: true } | { error: string } | undefined;

type Sections = { mediaKey?: string }[] | null;
const sectionKeys = (s: unknown) => ((s as Sections) ?? []).map((x) => x.mediaKey);

// A new project is a draft at the end of the list; the form fills in the rest
export async function createProject(form: FormData) {
  await requireAdmin();
  const title = String(form.get("title") ?? "").trim();
  if (!title) return;
  const base = slugify(title) || "project";
  const taken = await db.project.findUnique({ where: { slug: base }, select: { id: true } });
  const last = await db.project.aggregate({ _max: { sortOrder: true } });
  const p = await db.project.create({ data: { title, slug: taken ? `${base}-${Date.now().toString(36)}` : base, subtitle: "", summary: "", type: "personal", coverKey: "", coverAlt: "", sortOrder: (last._max.sortOrder ?? -1) + 1 } });
  updateTag(TAGS.projects);
  redirect(`/admin/projects/${p.id}`);
}

export async function saveProject(id: string, _: SaveResult, form: FormData): Promise<SaveResult> {
  await requireAdmin();
  const parsed = ProjectInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: issues(parsed.error) };
  const { media, sections, ...data } = parsed.data;
  const clash = await db.project.findFirst({ where: { slug: data.slug, NOT: { id } }, select: { id: true } });
  if (clash) return { error: "slug: another project already uses it." };
  const old = await db.project.findUnique({ where: { id }, select: { coverKey: true, sections: true, media: { select: { key: true } } } });
  if (!old) return { error: "Project not found." };
  await db.$transaction([
    // a draft leaves the featured slots
    db.project.update({ where: { id }, data: { ...data, sections: sections.length ? sections : Prisma.DbNull, ...(data.status === "draft" && { featured: null }) } }),
    db.projectMedia.deleteMany({ where: { projectId: id } }),
    db.projectMedia.createMany({ data: media.map((m, i) => ({ ...m, projectId: id, sortOrder: i })) }),
  ]);
  // files no longer referenced are dropped from R2
  const keep = new Set([data.coverKey, ...media.map((m) => m.key), ...sectionKeys(sections)]);
  await dropFiles([old.coverKey, ...old.media.map((m) => m.key), ...sectionKeys(old.sections)].filter((k) => !keep.has(k ?? "")));
  updateTag(TAGS.projects);
  return { ok: true };
}

// The row goes first, then its files; a failed remote delete is logged
export async function deleteProject(id: string) {
  await requireAdmin();
  const p = await db.project.findUnique({ where: { id }, select: { coverKey: true, sections: true, media: { select: { key: true } } } });
  if (!p) return;
  await db.project.delete({ where: { id } });
  updateTag(TAGS.projects);
  await dropFiles([p.coverKey, ...p.media.map((m) => m.key), ...sectionKeys(p.sections)]);
  redirect("/admin/projects");
}

export async function setStatus(id: string, status: "draft" | "published") {
  await requireAdmin();
  const s = Status.parse(status);
  const p = await db.project.findUnique({ where: { id }, select: { subtitle: true, summary: true, stack: true, coverKey: true } });
  if (!p || (s === "published" && !publishable(p))) return;
  await db.project.update({ where: { id }, data: { status: s, ...(s === "draft" && { featured: null }) } });
  updateTag(TAGS.projects);
}

// the whole list, top to bottom, as the dialog lays it out
export async function setOrder(ids: string[]): Promise<{ ok: true } | { error: string }> {
  await requireAdmin();
  const parsed = Ids.safeParse(ids);
  if (!parsed.success) return { error: issues(parsed.error) };
  const own = await db.project.findMany({ select: { id: true } });
  if (own.length !== parsed.data.length || !own.every((p) => parsed.data.includes(p.id))) return { error: "The list changed. Reload and try again." };
  await db.$transaction(parsed.data.map((id, i) => db.project.update({ where: { id }, data: { sortOrder: i } })));
  updateTag(TAGS.projects);
  return { ok: true };
}

// 1–4 published projects in slot order; one transaction clears the old slots and writes the new ones
export async function setFeatured(ids: string[]): Promise<{ ok: true } | { error: string }> {
  await requireAdmin();
  const parsed = FeaturedIds.safeParse(ids);
  if (!parsed.success) return { error: issues(parsed.error) };
  const live = await db.project.count({ where: { id: { in: parsed.data }, status: "published" } });
  if (live !== parsed.data.length) return { error: "Only published projects can be featured. Reload and try again." };
  await db.$transaction([
    db.project.updateMany({ where: { featured: { not: null } }, data: { featured: null } }),
    ...parsed.data.map((id, i) => db.project.update({ where: { id }, data: { featured: i + 1 } })),
  ]);
  updateTag(TAGS.projects);
  return { ok: true };
}
