import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import type { Xp } from "@/lib/admin-schemas";
import { mergeText, DEFAULT_TEXT } from "@/lib/machine/text";

// Cache tags. Admin actions call updateTag with these after a save.
export const TAGS = { profile: "profile", projects: "projects" } as const;

const published = { status: "published" } as const;

export async function getProfile() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.profile);
  return db.profile.findUniqueOrThrow({ where: { id: 1 }, omit: { machine: true, experience: true } }); // the seed makes the one row
}

// The About experience rows. Only a missing column reads as an empty list: any other DB error must not look like "no rows".
export async function readExperience(): Promise<Xp[]> {
  try {
    const row = await db.profile.findUnique({ where: { id: 1 }, select: { experience: true } });
    return Array.isArray(row?.experience) ? (row.experience as Xp[]) : [];
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2022") return [];
    throw err;
  }
}

export async function getExperience() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.profile);
  return readExperience();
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

// one published project with its media, plus the previous and next ones (wraps around, so never a dead end).
// In draft mode (admin preview) this runs fresh on each request and also finds drafts.
export async function getProject(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.projects);
  const { isEnabled: drafts } = await draftMode();
  const project = await db.project.findFirst({ where: drafts ? { slug } : { ...published, slug }, include: { media: { orderBy: { sortOrder: "asc" } } } });
  if (!project) return null;
  const list = await db.project.findMany({ where: published, orderBy: { sortOrder: "asc" }, select: { slug: true, title: true } });
  // a draft is not in the list: it sits after the last one
  const i = list.findIndex((p) => p.slug === slug);
  const at = i < 0 ? list.length : i;
  const all = i < 0 ? [...list, { slug, title: project.title }] : list;
  return { project, prev: all[(at - 1 + all.length) % all.length], next: all[(at + 1) % all.length], n: at + 1, total: all.length, drafts };
}

// this year, for the footer DATE and © line (a cached read, so the shell stays static)
export async function getYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
