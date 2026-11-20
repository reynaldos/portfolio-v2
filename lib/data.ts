import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { mergeText, DEFAULT_TEXT } from "@/lib/machine/text";

// Cache tags. Admin actions call updateTag with these after a save.
export const TAGS = { profile: "profile", projects: "projects" } as const;

const published = { status: "published" } as const;

export async function getProfile() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.profile);
  return db.profile.findUniqueOrThrow({ where: { id: 1 }, omit: { machine: true } }); // the seed makes the one row
}

// hero machine text: the admin override, else text.json
export async function getMachineText() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.profile);
  try {
    const row = await db.profile.findUnique({ where: { id: 1 }, select: { machine: true } });
    return mergeText(row?.machine);
  } catch (err) {
    // only a missing column falls back; other DB errors must not be cached as the defaults
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2022") return DEFAULT_TEXT;
    throw err;
  }
}

// featured 1–4 in slot order; with none featured, the first 4 published projects
export async function getFeatured() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  const featured = await db.project.findMany({ where: { ...published, featured: { not: null } }, orderBy: { featured: "asc" } });
  return featured.length ? featured : db.project.findMany({ where: published, orderBy: { sortOrder: "asc" }, take: 4 });
}

export async function getProjects() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  return db.project.findMany({ where: published, orderBy: { sortOrder: "asc" } });
}

// one published project with its media, plus the previous and next ones (wraps around, so never a dead end)
export async function getProject(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  const project = await db.project.findFirst({ where: { ...published, slug }, include: { media: { orderBy: { sortOrder: "asc" } } } });
  if (!project) return null;
  const list = await db.project.findMany({ where: published, orderBy: { sortOrder: "asc" }, select: { slug: true, title: true } });
  const i = list.findIndex((p) => p.slug === slug);
  return { project, prev: list[(i - 1 + list.length) % list.length], next: list[(i + 1) % list.length] };
}
