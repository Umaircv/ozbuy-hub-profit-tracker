import { FlaskConical, LayoutGrid, Rocket, Rows3, Tag, Wrench, X } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { STAGES, TARGET_ROI, aud, daily, dayNum, group, niceDate, pct, plural, priceBands, products, totals, verdict, weekdayOf, type Tone, type Verdict } from "../../shared/analytics";
import { BarList, Heatmap, Ring } from "../components/charts";
import { Card, Empty, InsightCard, OrderList, StagePill } from "../components/ui";
import { Photo } from "../photos";
import type { View } from "./ctx";
import { STAGE_COLOR, STAGE_ORDER } from "./Overview";

const GROUPS: { id: Verdict; name: string; why: string; todo: string; Icon: typeof Tag; color: string }[] = [
  { id: "sell", name: "Sell more", why: "Sold more than once, good return", todo: "Keep these listed and promote them.", Icon: Rocket, color: "var(--good)" },
  { id: "raise", name: "Raise the price", why: "They sell, but earn little", todo: "Add to the price or find a cheaper supplier.", Icon: Tag, color: "var(--warning)" },
  { id: "test", name: "Give it a push", why: "Good return, only one sale so far", todo: "Promote these and see if they sell again.", Icon: FlaskConical, color: "var(--s1)" },
  { id: "fix", name: "Fix or stop", why: "Losing money, or one weak sale", todo: "Change the price or end the listing.", Icon: Wrench, color: "var(--critical)" },
];

export function Products(v: View) {
  const [only, setOnly] = useState<Verdict | null>(null);
  const pick = (id: Verdict) => { setOnly(only === id ? null : id); setShown(24); if (only !== id) requestAnimationFrame(() => document.querySelector(".p-list")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })); };
  const [q, setQ] = useState("");
  const [by, setBy] = useState<"profit" | "orders" | "roi" | "perOrder">("profit");
  const all = useMemo(() => products(v.orders), [v.orders]);
  const groups = GROUPS.map((g) => ({ ...g, list: all.filter((p) => verdict(p) === g.id).sort((a, b) => (g.id === "fix" ? a.profit - b.profit : g.id === "raise" ? b.orders - a.orders : b.profit - a.profit)) }));
  const unknown = all.filter((p) => verdict(p) === null).length, picked = GROUPS.find((g) => g.id === only);
  const rows = all.filter((p) => (!only || verdict(p) === only) && p.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (b[by] ?? -9) - (a[by] ?? -9));
  const [table, setTable] = useState(false);
  const [shown, setShown] = useState(24);
  const first = useMemo(() => new Map(v.orders.map((o) => [o.key, o])), [v.orders]);
  const open = (p: (typeof all)[0]) => v.openProduct(p.name);
  return (
    <>
      <Card title="What to do with each product" note={`A good return here means ${pct(TARGET_ROI, 0)} ROI or more.${unknown ? ` ${plural(unknown, "product")} left out: no source price in the sheet.` : ""}`}>
        <div className="verdicts">{groups.map(({ id, name, why, todo, Icon, color, list }) => (
          <section key={id} className={only === id ? "on" : ""} style={{ "--c": color } as CSSProperties}>
            <button className="v-head" aria-pressed={only === id} disabled={!list.length} onClick={() => pick(id)}>
              <i aria-hidden><Icon size={17} /></i><span><b>{name}</b><small>{why}</small></span><em>{list.length}</em>
            </button>
            <p className="v-todo">{todo}</p>
            {!v.mobile && <ul>{list.slice(0, 3).map((p) => <li key={p.name}><button onClick={() => open(p)} title={p.name}><Photo o={first.get(p.keys[0])} /><span className="two"><span className="v-name">{p.name}</span><small>{plural(p.orders, "order")}, {pct(p.roi, 0)} ROI</small></span><b className={p.profit < 0 ? "neg" : ""}>{aud(p.profit)}</b></button></li>)}{!list.length && <li className="muted v-none">Nothing here for this period.</li>}</ul>}
            {!v.mobile && list.length > 3 && <button className="v-all" onClick={() => pick(id)}>{only === id ? "Show every product" : `Show all ${list.length} below`}</button>}
          </section>))}
        </div>
      </Card>
      <Card className="p-list" title={picked ? `${picked.name}: ${plural(rows.length, "product")}` : plural(rows.length, "product")} right={<div className="toolbar tight">{picked && <button className="chip" onClick={() => setOnly(null)}>{picked.name}<X size={14} aria-label="Remove filter" /></button>}<input type="search" aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} /><select aria-label="Sort by" value={by} onChange={(e) => setBy(e.target.value as typeof by)}><option value="profit">Most profit</option><option value="orders">Most orders</option><option value="roi">Best ROI</option><option value="perOrder">Profit per order</option></select>{!v.mobile && <button className="ghost" onClick={() => setTable(!table)}>{table ? <LayoutGrid size={15} /> : <Rows3 size={15} />}{table ? "Pictures" : "Table"}</button>}</div>}>
        {!rows.length ? <Empty title="No products match">Try another name.</Empty> : !table || v.mobile ? <><ul className="gallery">{rows.slice(0, shown).map((p) => <li key={p.name}><button onClick={() => open(p)}><Photo o={first.get(p.keys[0])} size={240} /><span className="g-name">{p.name}</span><b className={p.profit < 0 ? "neg" : ""}>{aud(p.profit)}</b><span className="muted small">{plural(p.orders, "order")}, {pct(p.roi, 0)} ROI</span></button></li>)}</ul>{rows.length > shown && <button className="more" onClick={() => setShown(shown + 24)}>Show {Math.min(24, rows.length - shown)} more of {rows.length - shown}</button>}</> :
        <div className="scroll table-wrap"><table className="big-table"><thead><tr><th>Product</th><th className="num">Orders</th><th className="num">Units</th><th className="num">Sales</th><th className="num">Cost</th><th className="num">Profit</th><th className="num">Per order</th><th className="num">ROI</th><th>Last sold</th></tr></thead>
          <tbody>{rows.map((p) => <tr key={p.name} tabIndex={0} onClick={() => open(p)} onKeyDown={(e) => e.key === "Enter" && open(p)}><td><span className="prod"><Photo o={first.get(p.keys[0])} /><span className="title-cell wide" title={p.name}>{p.name}</span></span></td><td className="num">{p.orders}</td><td className="num">{p.units}</td><td className="num">{aud(p.sales)}</td><td className="num">{aud(p.cost)}</td><td className={`num ${p.profit < 0 ? "neg" : ""}`}>{aud(p.profit)}</td><td className="num">{aud(p.perOrder)}</td><td className={`num ${(p.roi ?? 0) < 0 ? "neg" : ""}`}>{pct(p.roi)}</td><td>{p.lastSold ? niceDate(p.lastSold) : "–"}</td></tr>)}</tbody></table></div>}
      </Card>
    </>
  );
}

export function Customers(v: View) {
  const states = group(v.orders, (o) => o.state);
  const buyers = useMemo(() => {
    const m = new Map<string, typeof v.orders>();
    for (const o of v.orders) { const k = o.ebayUser || o.customer; if (k) m.set(k, [...(m.get(k) ?? []), o]); }
    return [...m].map(([user, os]) => ({ user, os, t: totals(os) })).sort((a, b) => b.t.orders - a.t.orders || b.t.profit - a.t.profit);
  }, [v.orders]);
  const repeat = buyers.filter((b) => b.os.length > 1);
  return (
    <>
      <div className="grid-1-1">
        <Card title="Orders by state"><BarList short rows={states.map((s) => ({ name: s.name, value: s.orders, label: String(s.orders), tip: `${s.name}: ${s.orders} orders`, onClick: () => v.show(s.name, v.orders.filter((o) => o.state === s.name)) }))} /></Card>
        <Card title="Profit per order by state" note="AUD">{<BarList short rows={states.map((s) => ({ name: s.name, value: s.profit / s.orders, label: aud(s.profit / s.orders), tip: `${s.name}: ${aud(s.profit)} from ${s.orders} orders` }))} />}</Card>
      </div>
      <Card title="Buyers" note={`${buyers.length} buyers, ${repeat.length} came back for more than one order`}>
        <div className="scroll table-wrap"><table className="big-table"><thead><tr><th>Name</th><th className="m-hide">eBay user</th><th>State</th><th className="num">Orders</th><th className="num m-hide">Sales</th><th className="num">Profit</th></tr></thead>
          <tbody>{buyers.slice(0, 100).map((b) => { const open = () => (b.os.length === 1 ? v.open(b.os[0]) : v.show(b.os[0].customer || b.user, b.os)); return <tr key={b.user} tabIndex={0} onClick={open} onKeyDown={(e) => e.key === "Enter" && open()}><td>{b.os[0].customer || "–"}</td><td className="mono m-hide">{b.os[0].ebayUser || "–"}</td><td>{b.os[0].state}</td><td className="num">{b.t.orders}</td><td className="num m-hide">{aud(b.t.sales)}</td><td className={`num ${b.t.profit < 0 ? "neg" : ""}`}>{aud(b.t.profit)}</td></tr>; })}</tbody></table></div>
        {buyers.length > 100 && <p className="muted small pad">Showing the top 100. Search the Orders page for anyone else.</p>}
      </Card>
    </>
  );
}

export function Fulfilment(v: View) {
  const age = (d: string | null) => (d ? dayNum(v.today) - dayNum(d) : null);
  const open = v.orders.filter((o) => ["to_order", "placed", "transit"].includes(o.stage));
  const buckets: [string, (n: number) => boolean][] = [["Up to 7 days", (n) => n <= 7], ["8 to 14 days", (n) => n > 7 && n <= 14], ["15 to 21 days", (n) => n > 14 && n <= 21], ["22 to 30 days", (n) => n > 21 && n <= 30], ["Over 30 days", (n) => n > 30]];
  const queue = [...open].sort((a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) || (a.date ?? "9").localeCompare(b.date ?? "9"));
  const gaps: [string, typeof open][] = [["No supplier order ID", v.orders.filter((o) => !o.supplierOrderId)], ["No supplier link", v.orders.filter((o) => !o.supplierLink)], ["No status", v.orders.filter((o) => !o.status)], ["No tracking number", v.orders.filter((o) => !o.tracking)], ["No estimated delivery", v.orders.filter((o) => !o.eta)]];
  return (
    <>
      <div className="grid-3">
        <Card title="Delivery status"><Ring unit="orders" parts={STAGE_ORDER.map((s) => ({ name: STAGES[s], color: STAGE_COLOR[s], value: v.orders.filter((o) => o.stage === s).length, onClick: () => v.show(STAGES[s], v.orders.filter((o) => o.stage === s)) }))} /></Card>
        <Card title="How long open orders have waited" note="Orders not marked delivered, refunded or cancelled"><BarList rows={buckets.map(([name, f]) => { const l = open.filter((o) => age(o.date) !== null && f(age(o.date)!)); return { name, value: l.length, label: String(l.length), tip: `${name}: ${l.length} orders`, onClick: () => v.show(`Open ${name.toLowerCase()}`, l) }; })} /></Card>
        <Card title="Blank cells in the sheet" note="Orders missing each detail"><BarList rows={gaps.map(([name, l]) => ({ name, value: l.length, label: String(l.length), tip: `${name}: ${l.length} orders`, onClick: () => v.show(name, l) }))} /></Card>
      </div>
      <Card title="Work queue" note="Unplaced orders first, then the longest waiting">
        {!queue.length ? <Empty title="Everything is delivered">Nothing is waiting in this view.</Empty> : v.mobile ? <OrderList orders={queue.slice(0, 40)} changed={v.changed} onOpen={v.open} side={(o) => <><b>{age(o.date) ?? "–"}</b><small>{age(o.date) === 1 ? "day" : "days"}</small></>} /> :
          <div className="scroll table-wrap"><table className="big-table"><thead><tr><th>Status</th><th>Product</th><th>Order ID</th><th className="num">Waiting</th><th>Supplier order ID</th><th>Tracking</th></tr></thead>
            <tbody>{queue.slice(0, 60).map((o) => <tr key={o.key} tabIndex={0} className={v.changed.has(o.key) ? "flash" : ""} onClick={() => v.open(o)} onKeyDown={(e) => e.key === "Enter" && v.open(o)}><td><StagePill stage={o.stage} /></td><td><span className="prod"><Photo o={o} /><span className="title-cell" title={o.title}>{o.title}</span></span></td><td className="mono">{o.orderId}</td><td className="num">{age(o.date) === null ? "No date" : plural(age(o.date)!, "day")}</td><td className="mono">{o.supplierOrderId || <span className="gap">Missing</span>}</td><td className="mono"><span className="clip">{o.tracking || "–"}</span></td></tr>)}</tbody></table></div>}
        {queue.length > (v.mobile ? 40 : 60) && <button className="more" onClick={() => v.show("Open orders", queue)}>See all {queue.length}</button>}
      </Card>
    </>
  );
}

const FILTERS: [Tone | "", string][] = [["", "All"], ["critical", "Fix now"], ["opportunity", "Opportunities"], ["warning", "Check"], ["positive", "Going well"]];
export function Insights(v: View) {
  const [tone, setTone] = useState<Tone | "">("");
  const [raise, setRaise] = useState(5);
  const [lost, setLost] = useState(5);
  const list = v.list.filter((i) => !tone || i.tone === tone);
  const d = daily(v.orders), base = d.length ? dayNum(d[0].date) - weekdayOf(d[0].date) : 0;
  const thin = v.orders.filter((o) => o.sale && o.cost && o.roi !== null && o.roi < TARGET_ROI && o.stage !== "refunded" && o.stage !== "cancelled");
  const tt = totals(thin), after = (tt.sales * (1 + raise / 100) - tt.cost) * (1 - lost / 100), gain = after - tt.profit;
  return (
    <>
      <div className="insight-head">
        <div className="tabs" role="group" aria-label="Filter suggestions">{FILTERS.map(([t, l]) => { const c = v.list.filter((i) => !t || i.tone === t).length; return <button key={l} aria-pressed={tone === t} onClick={() => setTone(t)}>{l} <span>{c}</span></button>; })}</div>
        <p className="muted small">Calculated from your orders, updated with the sheet.</p>
      </div>
      {list.length ? <div className="insights">{list.map((i) => <InsightCard key={i.id} i={i} onOpen={v.showInsight} onAsk={(x) => v.ask(`Tell me more about this finding and what to do: "${x.title}". ${x.detail}`)} />)}</div> : <Card><Empty title="Nothing here">No findings of this kind for {v.label}.</Empty></Card>}
      <div className="grid-1-1">
        <Card title="When orders come in" note="Orders per day, one column per week"><Heatmap days={d.map((x) => ({ date: x.date, value: x.orders, row: weekdayOf(x.date), col: Math.floor((dayNum(x.date) - base) / 7), tip: `${niceDate(x.date)}: ${plural(x.orders, "order")}, ${aud(x.profit)} profit` }))} /></Card>
        <Card title="What if you raised thin prices?" note={`${plural(thin.length, "order")} under ${TARGET_ROI * 100}% ROI made ${aud(tt.profit)}`}>
          <div className="sim">
            <label>Raise price by <b>{raise}%</b><input type="range" min={0} max={30} value={raise} onChange={(e) => setRaise(Number(e.target.value))} /></label>
            <label>Lose this share of those sales <b>{lost}%</b><input type="range" min={0} max={60} value={lost} onChange={(e) => setLost(Number(e.target.value))} /></label>
            <p className="sim-out"><b className={gain < 0 ? "neg" : ""}>{gain >= 0 ? "+" : ""}{aud(gain)}</b> profit, from {aud(tt.profit)} to {aud(after)}</p>
            <p className="muted small">An estimate that you control. It doesn't predict how buyers will react.</p>
          </div>
        </Card>
      </div>
      <Card title="Return by price band" note="Average ROI by eBay price"><BarList short rows={priceBands(v.orders).filter((b) => b.orders).map((b) => ({ name: b.name, value: b.roi ?? 0, label: pct(b.roi), tip: `${b.name}: ${b.orders} orders, ${aud(b.profit)} profit` }))} /></Card>
    </>
  );
}
