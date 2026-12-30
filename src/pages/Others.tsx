import { ArrowDown, ChartColumn, CircleAlert, FlaskConical, LayoutGrid, ListChecks, Rocket, Rows3, Tag, ThumbsUp, TrendingUp, Wrench, X } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties } from "react";
import type { Spot } from "../components/Globe";
import { STAGES, TARGET_ROI, aud, daily, dayNum, group, niceDate, pct, plural, postcodeOf, priceBands, products, totals, verdict, weekdayOf, type Insight, type Tone, type Verdict } from "../../shared/analytics";
import { BarList, Heatmap, Ring } from "../components/charts";
import { Card, Empty, InsightCard, InsightRow, OrderList, StagePill } from "../components/ui";
import { Photo } from "../photos";
import { ASK_AI, type View } from "./ctx";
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

function NoGlobe({ onFail }: { onFail(): void }) { useEffect(onFail, []); return null; } // eslint-disable-line
const Globe = lazy(() => import("../components/Globe").catch(() => ({ default: NoGlobe as unknown as typeof import("../components/Globe").default })));
const SORTS = { profit: "Most profit", orders: "Most orders", sales: "Spent the most", last: "Newest first" } as const;
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join("").toUpperCase() || "?";

export function Customers(v: View) {
  const [q, setQ] = useState("");
  const [state, setState] = useState("");
  const [by, setBy] = useState<keyof typeof SORTS>("profit");
  const [shown, setShown] = useState(50);
  const [flat, setFlat] = useState(false); // this device can't draw 3D
  const states = useMemo(() => group(v.orders, (o) => o.state).map((s) => ({ ...s, tip: `${s.name}: ${plural(s.orders, "order")}, ${aud(s.profit)} profit` })), [v.orders]), most = Math.max(1, ...states.map((s) => s.orders));
  const spots = useMemo(() => {
    const m = new Map<string, Spot>();
    for (const o of v.orders) { const c = postcodeOf(o); if (c) { const x = m.get(c) ?? { postcode: c, state: o.state, n: 0 }; x.n++; m.set(c, x); } }
    return [...m.values()];
  }, [v.orders]);
  const buyers = useMemo(() => {
    const m = new Map<string, typeof v.orders>();
    for (const o of v.orders) { const k = o.ebayUser || o.customer; if (k) m.set(k, [...(m.get(k) ?? []), o]); }
    return [...m].map(([user, l]) => { const os = [...l].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")); return { user, os, t: totals(os), last: os[0].date ?? "" }; });
  }, [v.orders]);
  const repeat = buyers.filter((b) => b.os.length > 1).length, t = totals(v.orders);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  // With a state picked the list is its orders, one row each. Without one, a returning buyer is one row.
  const pool = state ? v.orders.filter((o) => o.state === state).map((o) => ({ user: o.key, os: [o], t: totals([o]), last: o.date ?? "" })) : buyers;
  const rows = pool.filter((b) => words.every((w) => `${b.os[0].customer} ${b.os[0].ebayUser} ${b.os.map((o) => o.title).join(" ")}`.toLowerCase().includes(w)))
    .sort((a, b) => (by === "last" ? b.last.localeCompare(a.last) : b.t[by] - a.t[by]) || b.t.profit - a.t.profit);
  const facts = [["Buyers", buyers.length.toLocaleString(), ""], ["Came back", String(repeat), buyers.length ? `${pct(repeat / buyers.length)} of buyers` : ""], ["Average order", t.orders ? aud(t.sales / t.orders) : "–", "eBay price"], ["Profit per order", t.orders ? aud(t.profit / t.orders) : "–", "price minus source cost"]];
  const open = (b: (typeof buyers)[0]) => (b.os.length === 1 ? v.open(b.os[0]) : v.show(b.os[0].customer || b.user, b.os));
  const reset = () => setShown(50);
  const choose = (s: string) => { setState(state === s ? "" : s); reset(); };
  return (
    <>
      <section className="world" aria-label="Where orders come from">
        {!flat && <Suspense fallback={<p className="globe-wait" role="status">Loading the globe</p>}><Globe states={states} spots={spots} picked={state} mobile={v.mobile} onPick={(s) => choose(s)} onFail={() => setFlat(true)} /></Suspense>}
        {flat && <p className="globe-wait">The 3D globe can't load in this browser.</p>}
        <div className="w-facts"><h2>Where orders come from</h2><p>{flat ? "Pick a state to see its orders" : "Tap a state to see its orders"}</p>{!flat && <p className="w-key"><i aria-hidden />Yellow bars show the areas buyers live in. Taller means more orders.</p>}<dl>{facts.map(([k, x, n]) => <div key={k}><dt>{k}</dt><dd>{x}</dd>{n && <span>{n}</span>}</div>)}</dl></div>
        <ul className="w-states">{states.map((s) => <li key={s.name}><button aria-pressed={state === s.name} title={s.tip} onClick={() => choose(s.name)}><b>{s.name}</b><span>{plural(s.orders, "order")}</span><i aria-hidden><i style={{ width: `${(s.orders / most) * 100}%` }} /></i><small>{aud(s.profit / s.orders)} profit each</small></button></li>)}</ul>
        {state && <button className="w-go" onClick={() => document.querySelector(".buyers")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>See {plural(pool.length, "order")} from {state}<ArrowDown size={15} aria-hidden /></button>}
      </section>
        <section className="card orders buyers">
          <div className="card-head"><div><h2>{state ? `Orders from ${state}` : "Buyers"}</h2><p>{rows.length === pool.length ? (state ? plural(pool.length, "order") : "Everyone who ordered in this period") : `${rows.length} of ${plural(pool.length, state ? "order" : "buyer")}`}</p></div>
            {state && <button className="chip" onClick={() => choose(state)}>{state}<X size={14} aria-label="Remove filter" /></button>}
            <div className="toolbar tight"><input type="search" aria-label="Search buyers" placeholder="Search name or product" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} /><select aria-label="Sort buyers" value={by} onChange={(e) => { setBy(e.target.value as typeof by); reset(); }}>{Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          </div>
          {!rows.length ? <Empty title="No buyers match">Try another name or state.</Empty> : v.mobile ? <ul className="olist">{rows.slice(0, shown).map((b) => <li key={b.user}><button onClick={() => open(b)}><span className="avatar" aria-hidden>{initials(b.os[0].customer)}</span><span className="o-main"><span className="o-title">{b.os[0].customer || b.user}</span><span className="o-meta">{b.os.length > 1 && <span className="again">{b.os.length} orders</span>}<span>{b.os[0].state}{b.last && `, ${niceDate(b.last)}`}</span></span></span><span className="o-side"><b className={b.t.profit < 0 ? "neg" : ""}>{aud(b.t.profit)}</b><small>of {aud(b.t.sales)}</small></span></button></li>)}</ul> :
          <div className="scroll table-wrap"><table className="big-table"><colgroup><col style={{ width: "29%" }} /><col /><col style={{ width: 66 }} /><col style={{ width: 74 }} /><col style={{ width: 82 }} /><col style={{ width: 82 }} /></colgroup>
            <thead><tr><th>Buyer</th><th>Bought</th><th>State</th><th>Date</th><th className="num">Spent</th><th className="num">Profit</th></tr></thead>
            <tbody>{rows.slice(0, shown).map((b) => <tr key={b.user} tabIndex={0} onClick={() => open(b)} onKeyDown={(e) => e.key === "Enter" && open(b)}>
              <td><span className="prod"><span className="avatar" aria-hidden>{initials(b.os[0].customer)}</span><span className="two"><span className="title-cell">{b.os[0].customer || "No name"}</span><small>{b.os[0].ebayUser || "No eBay name"}</small></span></span></td>
              <td><span className="prod bought"><Photo o={b.os[0]} /><span className="two"><span className="title-cell" title={b.os[0].title}>{b.os[0].title}</span>{b.os.length > 1 && <small><span className="again">{b.os.length} orders</span></small>}</span></span></td>
              <td>{b.os[0].state}</td><td className="c-date">{b.last ? niceDate(b.last) : "–"}</td><td className="num c-sale">{aud(b.t.sales)}</td><td className={`num c-profit ${b.t.profit < 0 ? "neg" : ""}`}>{aud(b.t.profit)}</td></tr>)}</tbody></table></div>}
          {rows.length > shown && <button className="more" onClick={() => setShown(shown + 50)}>{rows.length - shown > 50 ? `Show 50 more of ${rows.length - shown}` : `Show the last ${rows.length - shown}`}</button>}
        </section>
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
const SECTIONS: { tone: Tone; name: string; why: string; Icon: typeof Tag }[] = [
  { tone: "critical", name: "Do these first", why: "Costing you money or keeping a customer waiting.", Icon: CircleAlert },
  { tone: "opportunity", name: "Ways to earn more", why: "Prices and suppliers with room to improve.", Icon: TrendingUp },
  { tone: "warning", name: "Worth checking", why: "Not urgent, but worth a look this week.", Icon: ListChecks },
  { tone: "positive", name: "Going well", why: "Keep doing more of this.", Icon: ThumbsUp },
];

export function Insights(v: View) {
  const [tone, setTone] = useState<Tone | "">("");
  const [raise, setRaise] = useState(5);
  const [lost, setLost] = useState(5);
  const ask = ASK_AI ? (x: Insight) => v.ask(`Tell me more about this finding and what to do: "${x.title}". ${x.detail}`) : undefined;
  const d = daily(v.orders), base = d.length ? dayNum(d[0].date) - weekdayOf(d[0].date) : 0;
  const thin = v.orders.filter((o) => o.sale && o.cost && o.roi !== null && o.roi < TARGET_ROI && o.stage !== "refunded" && o.stage !== "cancelled");
  const tt = totals(thin), after = (tt.sales * (1 + raise / 100) - tt.cost) * (1 - lost / 100), gain = after - tt.profit;
  return (
    <>
      <div className="insight-head">
        <div className="tabs" role="group" aria-label="Filter suggestions">{FILTERS.map(([t, l]) => { const c = v.list.filter((i) => !t || i.tone === t).length; return <button key={l} aria-pressed={tone === t} onClick={() => setTone(t)}>{l} <span>{c}</span></button>; })}</div>
        <p className="muted small">Calculated from your orders, updated with the sheet.</p>
      </div>
      {SECTIONS.filter((x) => !tone || x.tone === tone).map(({ tone: k, name, why, Icon }) => {
        const found = v.list.filter((i) => i.tone === k);
        if (!found.length) return tone ? <Card key={k}><Empty title="Nothing here">No findings of this kind for {v.label}.</Empty></Card> : null;
        return (
          <section key={k} className={`i-group g-${k}`} aria-label={name}>
            <header><i aria-hidden><Icon size={16} /></i><h2>{name}</h2><em>{found.length}</em><p>{why}</p></header>
            {k === "opportunity" ? <div className="insights">{found.map((i) => <InsightCard key={i.id} i={i} onOpen={v.showInsight} onAsk={ask} photo={/^(price|source):/.test(i.id) ? <Photo o={v.orders.find((o) => o.key === i.keys[0])} /> : undefined} />)}</div>
              : <ul className="card i-rows">{[...found].sort((a, b) => a.area.localeCompare(b.area)).map((i) => <InsightRow key={i.id} i={i} onOpen={v.showInsight} onAsk={ask} />)}</ul>}
          </section>);
      })}
      <section className="i-group" aria-label="Your selling patterns">
      <header><i aria-hidden><ChartColumn size={16} /></i><h2>Your selling patterns</h2><p>When orders come in, which prices pay, and what a price rise could do.</p></header>
      <div className="grid-3">
        <Card title="When orders come in" note="Orders per day, one column per week"><Heatmap days={d.map((x) => ({ date: x.date, value: x.orders, row: weekdayOf(x.date), col: Math.floor((dayNum(x.date) - base) / 7), tip: `${niceDate(x.date)}: ${plural(x.orders, "order")}, ${aud(x.profit)} profit` }))} /></Card>
        <Card title="Return by price band" note="Average ROI by eBay price"><BarList short rows={priceBands(v.orders).filter((b) => b.orders).map((b) => ({ name: b.name, value: b.roi ?? 0, label: pct(b.roi), tip: `${b.name}: ${b.orders} orders, ${aud(b.profit)} profit` }))} /></Card>
        <Card title="What if you raised thin prices?" note={`${plural(thin.length, "order")} under ${TARGET_ROI * 100}% ROI made ${aud(tt.profit)}`}>
          <div className="sim">
            <label>Raise price by <b>{raise}%</b><input type="range" min={0} max={30} value={raise} onChange={(e) => setRaise(Number(e.target.value))} /></label>
            <label>Lose this share of those sales <b>{lost}%</b><input type="range" min={0} max={60} value={lost} onChange={(e) => setLost(Number(e.target.value))} /></label>
            <p className="sim-out"><b className={gain < 0 ? "neg" : ""}>{gain >= 0 ? "+" : ""}{aud(gain)}</b> profit, from {aud(tt.profit)} to {aud(after)}</p>
            <p className="muted small">An estimate that you control. It doesn't predict how buyers will react.</p>
          </div>
        </Card>
      </div>
      </section>
    </>
  );
}
