// URL helpers. Safe on the client; they read only NEXT_PUBLIC values.
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// a key that starts with "/" is a file in public/ (seed data); any other key is in R2
export const mediaUrl = (key: string) => (key.startsWith("/") ? key : `${process.env.NEXT_PUBLIC_MEDIA_URL}/${key}`);

// "Clari's Cleaning" → "claris-cleaning"
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
