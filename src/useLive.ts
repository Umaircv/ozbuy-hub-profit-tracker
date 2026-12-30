import { useCallback, useEffect, useRef, useState } from "react";
import type { DataResponse, Order } from "../shared/types";

const POLL_MS = 10_000;
export interface Change { added: Order[]; updated: Order[]; removed: number; keys: Set<string>; at: number }
export type Auth = "checking" | "out" | "in";

const body = ({ row: _r, key: _k, ...o }: Order) => JSON.stringify(o);
function diff(a: Order[], b: Order[]): Change | null {
  // Matched by tab + order ID (+ 1st, 2nd... use of that ID), so inserting a row above doesn't look like a change.
  const ids = new Map<Order, string>();
  for (const list of [a, b]) {
    const seen = new Map<string, number>();
    for (const o of list) { const k = `${o.tab}|${o.orderId}`, n = (seen.get(k) ?? 0) + 1; seen.set(k, n); ids.set(o, `${k}|${n}`); }
  }
  const id = (o: Order) => ids.get(o)!;
  const old = new Map(a.map((o) => [id(o), body(o)]));
  const added = b.filter((o) => !old.has(id(o)));
  const updated = b.filter((o) => old.has(id(o)) && old.get(id(o)) !== body(o));
  const now = new Set(b.map(id));
  const removed = a.filter((o) => !now.has(id(o))).length;
  if (!added.length && !updated.length && !removed) return null;
  return { added, updated, removed, keys: new Set([...added, ...updated].map((o) => o.key)), at: Date.now() };
}

export function useLive() {
  const [auth, setAuth] = useState<Auth>("checking");
  const [data, setData] = useState<DataResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState(0);
  const [change, setChange] = useState<Change | null>(null);
  const [busy, setBusy] = useState(false);
  const etag = useRef("");
  const prev = useRef<DataResponse | null>(null);
  const running = useRef(false);

  const refresh = useCallback(async (force = false) => {
    if (running.current) return;
    running.current = true;
    if (force) setBusy(true);
    try {
      const r = await fetch(force ? "/api/data?force=1" : "/api/data", { headers: etag.current ? { "if-none-match": etag.current } : {}, cache: "no-store" });
      if (r.status === 401) { setAuth("out"); setData(null); prev.current = null; etag.current = ""; return; }
      setAuth("in");
      if (r.status !== 304) {
        if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "The server didn't answer properly.");
        const next = (await r.json()) as DataResponse;
        if (prev.current) { const c = diff(prev.current.orders, next.orders); if (c) setChange(c); }
        prev.current = next;
        etag.current = r.headers.get("etag") ?? "";
        setData(next);
      }
      setCheckedAt(Number(r.headers.get("x-fetched-at")) || Date.now());
      setError(null);
    } catch (e) {
      setError(e instanceof TypeError ? prev.current ? "No connection. Showing the last data loaded." : "You're offline. Connect to the internet to see your orders." : e instanceof Error ? e.message : "Could not load the sheet.");
      if (!prev.current) setAuth((a) => (a === "checking" ? "in" : a));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (auth !== "in") return;
    const tick = () => { if (!document.hidden) void refresh(); };
    const t = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [auth, refresh]);

  return { auth, data, error, checkedAt, change, busy, refresh, clearChange: () => setChange(null) };
}
