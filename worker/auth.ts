import type { Env } from "./env";

const enc = new TextEncoder();
const DAYS_30 = 30 * 24 * 3600;
const COOKIE = "ozbuy_session";
interface User { name: string; password: string }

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

/** DASHBOARD_USERS is JSON: {"Name": "password", ...}. Anything unreadable counts as no users, so nobody gets in. */
function users(env: Env): User[] {
  try {
    const all = JSON.parse(env.DASHBOARD_USERS ?? "") as unknown;
    if (!all || typeof all !== "object" || Array.isArray(all)) return [];
    return Object.entries(all).flatMap(([name, password]) => (name.trim() && typeof password === "string" && password ? [{ name: name.trim(), password }] : []));
  } catch { return []; }
}
const find = (env: Env, name: string) => users(env).find((u) => u.name.toLowerCase() === name.trim().toLowerCase());

// The password is part of the signature, so changing one signs that person out everywhere, and removing a person does too.
const sign = (env: Env, u: User, exp: number) => hmac(env.SESSION_SECRET!, JSON.stringify([u.name, exp, u.password]));

export const configured = (env: Env) => Boolean(env.SESSION_SECRET && users(env).length);

/** The person's name when the name (in any letter case) and password match, otherwise null. */
export async function checkLogin(env: Env, name: string, password: string): Promise<string | null> {
  const u = find(env, name);
  const ok = same(await hmac(env.SESSION_SECRET!, password), await hmac(env.SESSION_SECRET!, u?.password ?? ""));
  return u && ok ? u.name : null;
}

export async function sessionCookie(env: Env, name: string, secure: boolean): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + DAYS_30;
  return `${COOKIE}=${encodeURIComponent(name)}/${exp}/${await sign(env, find(env, name)!, exp)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DAYS_30}${secure ? "; Secure" : ""}`;
}

export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;

/** Who is signed in, or null. */
export async function signedIn(env: Env, req: Request): Promise<string | null> {
  if (!configured(env)) return null;
  const [name, exp, sig] = (req.headers.get("cookie") ?? "").match(/(?:^|;\s*)ozbuy_session=([^/;]+)\/(\d+)\/([0-9a-f]+)/)?.slice(1) ?? [];
  if (!name || Number(exp) < Date.now() / 1000) return null;
  let u: User | undefined;
  try { u = find(env, decodeURIComponent(name)); } catch { return null; }
  return u && same(sig, await sign(env, u, Number(exp))) ? u.name : null;
}
