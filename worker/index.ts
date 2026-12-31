import { checkLogin, clearCookie, configured, sessionCookie, signedIn } from "./auth";
import { chatStream, type ChatTurn } from "./ai";
import type { Env } from "./env";
import { photo, photoMap } from "./images";
import { getData } from "./sheets";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

async function route(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const path = `${req.method} ${url.pathname}`;
  const visitor = req.headers.get("cf-connecting-ip") ?? "local";

  if (req.method === "POST" && req.headers.get("origin") && new URL(req.headers.get("origin")!).host !== url.host && url.hostname !== "127.0.0.1" && url.hostname !== "localhost")
    return json({ error: "Wrong origin" }, 403);

  if (path === "POST /api/login") {
    if (!configured(env)) return json({ error: "Sign-in isn't set up yet." }, 503);
    if (env.LOGIN_LIMIT && !(await env.LOGIN_LIMIT.limit({ key: visitor })).success) return json({ error: "Too many tries. Wait a minute and try again." }, 429);
    const body = (await req.json().catch(() => ({}))) as { name?: unknown; password?: unknown };
    const name = typeof body.name === "string" && typeof body.password === "string" ? await checkLogin(env, body.name, body.password) : null;
    if (!name) return json({ error: "That name or password isn't right." }, 401);
    return json({ ok: true, name }, 200, { "set-cookie": await sessionCookie(env, name, url.protocol === "https:") });
  }
  if (path === "POST /api/logout") return json({ ok: true }, 200, { "set-cookie": clearCookie });

  const user = await signedIn(env, req);
  if (!user) return json({ error: "Sign in first" }, 401);

  if (path === "GET /api/data") {
    try {
      const s = await getData(env, url.searchParams.has("force"));
      const etag = `"${s.etag}${env.OPENAI_API_KEY ? "a" : ""}${s.stale ? "s" : ""}-${encodeURIComponent(user)}"`;
      const headers = { etag, "x-fetched-at": String(s.fetchedAt) };
      if (req.headers.get("if-none-match")?.replace(/^W\//, "") === etag) return new Response(null, { status: 304, headers });
      return json({ ...s.data, fetchedAt: s.fetchedAt, stale: s.stale, user, aiEnabled: Boolean(env.OPENAI_API_KEY) }, 200, { ...headers, "cache-control": "private, no-cache" });
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : "Could not read the sheet." }, 502);
    }
  }

  if (path === "GET /api/images") return json(await photoMap(env, url.searchParams.get("tab") ?? "", url.searchParams.has("force")).catch(() => ({})));
  if (path.startsWith("GET /api/img/")) {
    const [token, size] = url.pathname.slice("/api/img/".length).split("/");
    return photo(token, size, req.headers.get("user-agent") ?? "Mozilla/5.0");
  }

  if (path === "POST /api/chat") {
    if (!env.OPENAI_API_KEY) return json({ error: "Add an OpenAI API key to turn on AI answers." }, 503);
    if (env.AI_LIMIT && !(await env.AI_LIMIT.limit({ key: visitor })).success) return json({ error: "That's a lot of questions at once. Wait a minute." }, 429);
    const body = (await req.json().catch(() => ({}))) as { messages?: ChatTurn[]; view?: unknown };
    const turns = (Array.isArray(body.messages) ? body.messages : [])
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-12).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    if (turns[turns.length - 1]?.role !== "user") return json({ error: "Ask a question first." }, 400);
    const s = await getData(env);
    return new Response(chatStream(env, s.data, turns, String(body.view ?? "").slice(0, 100)), { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
  }
  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(req, env) {
    try {
      return await route(req, env);
    } catch (e) {
      console.error(e instanceof Error ? e.stack : e);
      return json({ error: "Something went wrong. Try again." }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
