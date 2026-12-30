import type { Env } from "./env";

const enc = new TextEncoder();
const DAYS_30 = 30 * 24 * 3600;
const COOKIE = "ozbuy_session";

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// The password is part of the signature, so changing it signs everyone out.
const sign = (env: Env, exp: number) => hmac(env.SESSION_SECRET!, `${exp}|${env.DASHBOARD_PASSWORD}`);

export const configured = (env: Env) => Boolean(env.DASHBOARD_PASSWORD && env.SESSION_SECRET);

export async function passwordOk(env: Env, given: string): Promise<boolean> {
  return same(await hmac(env.SESSION_SECRET!, given), await hmac(env.SESSION_SECRET!, env.DASHBOARD_PASSWORD!));
}

export async function sessionCookie(env: Env, secure: boolean): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + DAYS_30;
  return `${COOKIE}=${exp}.${await sign(env, exp)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DAYS_30}${secure ? "; Secure" : ""}`;
}

export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;

export async function signedIn(env: Env, req: Request): Promise<boolean> {
  if (!configured(env)) return false;
  const [exp, sig] = (req.headers.get("cookie") ?? "").match(/(?:^|;\s*)ozbuy_session=(\d+)\.([0-9a-f]+)/)?.slice(1) ?? [];
  if (!exp || Number(exp) < Date.now() / 1000) return false;
  return same(sig, await sign(env, Number(exp)));
}
