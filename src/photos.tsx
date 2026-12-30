import { Package } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ORDER_ID } from "../shared/parse";
import type { Dataset, Order } from "../shared/types";

type Maps = Record<string, Record<string, string>>;
interface Photos { token(o: Order): string | undefined; retry(): void }
const Ctx = createContext<Photos>({ token: () => undefined, retry: () => undefined });
export const PhotoProvider = Ctx.Provider;

/** Product pictures for the tabs on screen. They come from the sheet, separately from the numbers. */
export function usePhotos(data: Dataset | null, tabs: string[]): Photos {
  const [maps, setMaps] = useState<Maps>({});
  const loaded = useRef(new Set<string>());
  const lastRetry = useRef(0);
  const load = useCallback(async (tab: string, how: "all" | "new" | "force") => {
    try {
      const r = await fetch(`/api/images?tab=${encodeURIComponent(tab)}${how === "force" ? "&force=1" : ""}`);
      if (!r.ok) return;
      const map = (await r.json()) as Record<string, string>;
      loaded.current.add(tab);
      // "new" keeps the links already on screen, so pictures don't reload for nothing.
      setMaps((m) => ({ ...m, [tab]: how === "new" ? { ...map, ...m[tab] } : map }));
    } catch { /* the next round tries again */ }
  }, []);
  const want = tabs.join("\n"), newest = data?.periods[data.periods.length - 1]?.id;
  useEffect(() => { for (const t of want ? want.split("\n") : []) if (!loaded.current.has(t)) void load(t, "all"); }, [want, load]);
  useEffect(() => { if (newest && loaded.current.has(newest)) void load(newest, "new"); }, [data, newest, load]);
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      if (document.hidden) return;
      if (++n % 15 === 0) for (const x of loaded.current) void load(x, "all");
      else if (newest) void load(newest, "new");
    }, 120_000);
    return () => clearInterval(t);
  }, [newest, load]);
  const retry = useCallback(() => {
    if (Date.now() - lastRetry.current < 30_000) return;
    lastRetry.current = Date.now();
    for (const x of loaded.current) void load(x, "force");
  }, [load]);

  const byOrder = useMemo(() => {
    const out = new Map<string, string>(), byTitle = new Map<string, string>(), byItem = new Map<string, string>(), nth = new Map<string, number>();
    for (const o of data?.orders ?? []) {
      const id = `${o.tab}|${o.orderId.match(ORDER_ID)?.[0] ?? o.orderId}`, n = (nth.get(id) ?? 0) + 1;
      nth.set(id, n);
      const t = maps[o.tab]?.[`${id.slice(o.tab.length + 1)}#${n}`];
      if (!t) continue;
      out.set(o.key, t); byTitle.set(o.title.toLowerCase(), t);
      if (o.supplierItem) byItem.set(o.supplierItem, t);
    }
    // An order without its own picture borrows one from the same product.
    for (const o of data?.orders ?? []) if (!out.has(o.key)) { const t = byTitle.get(o.title.toLowerCase()) ?? byItem.get(o.supplierItem); if (t) out.set(o.key, t); }
    return out;
  }, [data, maps]);
  return useMemo(() => ({ token: (o) => byOrder.get(o.key), retry }), [byOrder, retry]);
}

export function Photo({ o, size = 96, className = "" }: { o: Order | undefined; size?: 96 | 240 | 800; className?: string }) {
  const { token, retry } = useContext(Ctx);
  const [bad, setBad] = useState("");
  const t = o && token(o);
  return (
    <span className={`photo ${className}`}>
      {t && bad !== t ? <img src={`/api/img/${t}/${size}`} alt="" loading="lazy" decoding="async" onError={() => { setBad(t); retry(); }} /> : <Package aria-hidden />}
    </span>
  );
}
