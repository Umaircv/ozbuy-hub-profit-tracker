import { parseCsv, parseWorkbook } from "../shared/parse";
import type { Dataset, Grid } from "../shared/types";
import type { Env } from "./env";

const FRESH_MS = 8_000;
const TABS_MS = 5 * 60_000;

interface Snapshot { data: Dataset; etag: string; fetchedAt: number; stale: boolean }
let last: Snapshot | null = null;
let token: { value: string; expires: number } | null = null;
let tabs: { list: { name: string; gid: string }[]; at: number } | null = null;

const b64url = (b: ArrayBuffer | string) =>
  btoa(typeof b === "string" ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function accessToken(env: Env): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  const key = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT!) as { client_email: string; private_key: string; token_uri?: string };
  const now = Math.floor(Date.now() / 1000);
  const aud = "https://oauth2.googleapis.com/token";
  const unsigned = `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64url(JSON.stringify({
    iss: key.client_email, scope: "https://www.googleapis.com/auth/spreadsheets.readonly", aud, iat: now, exp: now + 3600,
  }))}`;
  const der = Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const pk = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pk, new TextEncoder().encode(unsigned));
  const res = await fetch(env.GOOGLE_API_BASE ? `${env.GOOGLE_API_BASE}/token` : aud, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${b64url(sig)}` }),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status}). Check the service account key.`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: body.access_token, expires: Date.now() + body.expires_in * 1000 };
  return token.value;
}

async function readPrivate(env: Env): Promise<{ raw: string; tabs: () => { name: string; grid: Grid }[] }> {
  const base = `${env.GOOGLE_API_BASE ?? "https://sheets.googleapis.com"}/v4/spreadsheets/${env.SHEET_ID}`;
  const headers = { authorization: `Bearer ${await accessToken(env)}` };
  const get = async (url: string) => {
    const r = await fetch(url, { headers });
    if (r.status === 403 || r.status === 404) throw new Error("Google refused access. Share the sheet with the service account's email as a Viewer.");
    if (!r.ok) { tabs = null; throw new Error(`Google Sheets returned ${r.status}.`); }
    return r;
  };
  if (!tabs || Date.now() - tabs.at > TABS_MS) {
    const meta = (await (await get(`${base}?fields=sheets.properties(sheetId,title,hidden)`)).json()) as { sheets: { properties: { sheetId: number; title: string; hidden?: boolean } }[] };
    tabs = { list: meta.sheets.filter((s) => !s.properties.hidden).map((s) => ({ name: s.properties.title, gid: String(s.properties.sheetId) })), at: Date.now() };
  }
  const list = tabs.list;
  const q = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE", dateTimeRenderOption: "FORMATTED_STRING" });
  for (const t of list) q.append("ranges", `'${t.name.replace(/'/g, "''")}'!A1:Z5000`);
  const raw = await (await get(`${base}/values:batchGet?${q}`)).text();
  return {
    raw,
    tabs: () => (JSON.parse(raw) as { valueRanges: { values?: Grid }[] }).valueRanges.map((v, i) => ({ name: list[i].name, grid: v.values ?? [] })),
  };
}

export async function publicTabs(env: Env) {
  if (!tabs || Date.now() - tabs.at > TABS_MS) {
    const res = await fetch(`https://docs.google.com/spreadsheets/d/${env.SHEET_ID}/htmlview`);
    const html = res.ok ? await res.text() : "";
    const list = [...html.matchAll(/items\.push\(\{name: "((?:[^"\\]|\\.)*)"[^}]*?gid: "(\d+)"/g)].map((m) => ({ name: JSON.parse(`"${m[1].replace(/\\x([0-9a-f]{2})/gi, "\\u00$1").replace(/\\'/g, "'")}"`) as string, gid: m[2] }));
    if (!list.length) throw new Error("The sheet isn't shared by link and no service account is set up yet.");
    tabs = { list, at: Date.now() };
  }
  return tabs.list;
}

/** Works only while the sheet is shared by link. Used until a service account is set up. */
async function readPublic(env: Env) {
  const base = `https://docs.google.com/spreadsheets/d/${env.SHEET_ID}`;
  const list = await publicTabs(env);
  const csv = await Promise.all(list.map(async (t) => {
    for (const path of [`export?format=csv&gid=${t.gid}`, `gviz/tq?tqx=out:csv&headers=0&gid=${t.gid}`]) {
      const r = await fetch(`${base}/${path}`).catch(() => null);
      if (r?.ok && r.headers.get("content-type")?.includes("csv")) return r.text();
    }
    throw new Error(`Could not read the "${t.name}" tab.`);
  }));
  return { raw: csv.join("\u0000"), tabs: () => csv.map((c, i) => ({ name: list[i].name, grid: parseCsv(c) as Grid })) };
}

async function load(env: Env): Promise<Snapshot> {
  if (!env.SHEET_ID) throw new Error("The Google Sheet isn't set yet. Add SHEET_ID as a secret in Cloudflare.");
  const source = env.GOOGLE_SERVICE_ACCOUNT ? "service-account" as const : "public-link" as const;
  const read = await (source === "service-account" ? readPrivate(env) : readPublic(env));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(read.raw)));
  const etag = [...hash.slice(0, 12)].map((b) => b.toString(16).padStart(2, "0")).join("");
  // Unchanged sheet: skip parsing altogether.
  const data = last?.etag === etag ? last.data : parseWorkbook(read.tabs(), source);
  if (!data.orders.length) throw new Error("No orders found. Check that the tabs still have an 'Order ID' heading.");
  return { data, etag, fetchedAt: Date.now(), stale: false };
}

export async function getData(env: Env, force = false): Promise<Snapshot> {
  if (last && Date.now() - last.fetchedAt < (force ? 2_000 : FRESH_MS)) return last;
  try {
    last = await load(env);
    return last;
  } catch (e) {
    console.error("sheet read failed:", e instanceof Error ? e.message : e);
    if (last) return { ...last, stale: true }; // keep showing the last good data, and say so
    throw e;
  }
}
