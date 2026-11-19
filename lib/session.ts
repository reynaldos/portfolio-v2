import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// One admin password, stored as "scrypt:<salt>:<hash>". One signed cookie, "<expiry>.<version>.<hmac>".
export const COOKIE = "rs_admin";
export const SESSION_DAYS = 30;

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored = process.env.ADMIN_PASSWORD_HASH ?? "") {
  const [, salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex"), b = scryptSync(password, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

const sign = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest("hex");

export function makeSession(version: number, secret = process.env.SESSION_SECRET ?? "") {
  const data = `${Date.now() + SESSION_DAYS * 86400000}.${version}`;
  return `${data}.${sign(data, secret)}`;
}

// the session version of a good, unexpired cookie; null for anything else
export function readSession(value: string | undefined, secret = process.env.SESSION_SECRET ?? "") {
  if (!value || !secret) return null;
  const [exp, ver, sig] = value.split(".");
  if (!exp || !ver || !sig || Number(exp) < Date.now()) return null;
  const want = Buffer.from(sign(`${exp}.${ver}`, secret), "hex"), got = Buffer.from(sig, "hex");
  return want.length === got.length && timingSafeEqual(want, got) ? Number(ver) : null;
}
