import { photoTokens } from "../shared/parse";
import type { Env } from "./env";
import { publicTabs } from "./sheets";

const FRESH_MS = 90_000;
const SIZES = new Set(["96", "240", "800"]);
const seen = new Map<string, { at: number; map: Record<string, string> }>();

/** Google's current link for each product picture in a tab. The links change every few hours, so they are never stored. */
export async function photoMap(env: Env, tab: string, force: boolean): Promise<Record<string, string>> {
  const old = seen.get(tab);
  if (old && Date.now() - old.at < (force ? 10_000 : FRESH_MS)) return old.map;
  const gid = (await publicTabs(env)).find((t) => t.name === tab)?.gid;
  if (!gid) return {};
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${env.SHEET_ID}/htmlview/sheet?headers=true&gid=${gid}`);
  if (!r.ok) return old?.map ?? {};
  const map = photoTokens(await r.text());
  seen.set(tab, { at: Date.now(), map });
  return map;
}

/** Passes one picture through, so the sheet's address never reaches the browser. Google redirects requests that name no browser. */
export async function photo(token: string, size: string, browser: string): Promise<Response> {
  if (!/^[\w-]{40,400}$/.test(token) || !SIZES.has(size)) return new Response(null, { status: 404 });
  const r = await fetch(`https://docs.google.com/sheets-images-rt/${token}=w${size}-h${size}-rw`, { headers: { "user-agent": browser } }).catch(() => null);
  const type = r?.headers.get("content-type") ?? "";
  if (!r?.ok || !/^image\/(webp|jpeg|png|gif)$/.test(type)) return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
  return new Response(r.body, { headers: { "content-type": type, "cache-control": "private, max-age=86400, immutable", "x-content-type-options": "nosniff" } });
}
