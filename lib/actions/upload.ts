"use server";

import { requireAdmin } from "@/lib/auth";
import { presignPut } from "@/lib/r2";

// One signed PUT per file. The browser sends the bytes to R2 itself, then the form carries the key.
const IMG = ["image/jpeg", "image/png", "image/webp"];
const VIDEO = ["video/mp4", "video/webm"];
const MB = 1024 * 1024;
const KINDS = {
  portrait: { folder: "profile", types: IMG },
  resume: { folder: "profile", types: ["application/pdf"] },
  logo: { folder: "profile", types: IMG },
  cover: { folder: "covers", types: IMG },
  media: { folder: "media", types: [...IMG, ...VIDEO] },
};

export type UploadKind = keyof typeof KINDS;

export async function uploadUrl(kind: UploadKind, name: string, type: string, size: number): Promise<{ url: string; key: string } | { error: string }> {
  await requireAdmin();
  if (!Object.hasOwn(KINDS, kind)) return { error: "Unknown upload kind." };
  if (!KINDS[kind].types.includes(type)) return { error: `Use ${KINDS[kind].types.map((t) => t.split("/")[1]).join(", ")}.` };
  const max = VIDEO.includes(type) ? 25 * MB : 10 * MB;
  if (size > max) return { error: `The file is larger than ${max / MB} MB.` };
  const ext = name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
  const key = `${KINDS[kind].folder}/${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  return { url: await presignPut(key), key };
}
