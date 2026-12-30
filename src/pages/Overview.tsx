import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { STAGES, aud, brief, daily, group, niceDate, pct, products, projection, settlement, totals } from "../../shared/analytics";
import type { Stage } from "../../shared/types";
import { BarList, HeroBars, Legend, SegBar, Spark, TrendChart } from "../components/charts";
import { Card, Delta, StagePill, ToneTag } from "../components/ui";
import type { View } from "./ctx";

export const STAGE_COLOR: Record<Stage, string> = { to_order: "var(--critical)", placed: "var(--neutral-mark)", transit: "var(--s1)", delivered: "var(--good)", refunded: "var(--serious)", cancelled: "var(--warning)" };
export const STAGE_ORDER: Stage[] = ["to_order", "placed", "transit", "delivered", "refunded", "cancelled"];

export function Overview(v: View) {
  const { orders, period, previous, data, today } = v;
  const [table, setTable] = useState(false);
  const t = totals(orders), d = daily(orders);
  const before = v.wholePeriod && previous ? totals(data.orders.filter((o) => o.tab === previous.id)) : null;
  // Months have different lengths and may be unfinished, so compare the average per selling day.
  const change = (a: number, b: number | undefined) => (before && b && t.days ? ((a / t.days) / (b / before.days) - 1) * 100 : null);
  const against = `a day vs ${previous?.label.slice(0, 3)}`;
  const proj = v.wholePeriod ? projection(period, data.orders, today) : null;
  const net = v.wholePeriod ? settlement(period, data.orders) : null;
  const tops = products(orders).slice(0, 7);
  const states = group(orders, (o) => o.state).slice(0, 8);
  const newest = [...orders].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || b.row - a.row).slice(0, 6);
  const kpis: [string, string, number | null, "%" | "pts", number[], "up" | "none"][] = [
    ["eBay sales", aud(t.sales), change(t.sales, before?.sales), "%", d.map((x) => x.sales), "up"],
    ["Source cost", aud(t.cost), change(t.cost, before?.cost), "%", d.map((x) => x.cost), "none"],
    ["Orders", t.orders.toLocaleString(), change(t.orders, before?.orders), "%", d.map((x) => x.orders), "up"],
    ["Average ROI", pct(t.roi), before?.roi != null && t.roi !== null ? (t.roi - before.roi) * 100 : null, "pts", d.map((x) => (x.cost ? x.profit / x.cost : 0)), "up"],
  ];
  return (
    <>
      <div className="top-grid">
        <section className="hero">
          <div className="hero-main">
            <h2>Profit</h2>
            <p className="big">{aud(t.profit)}</p>
            <div className="hero-meta">
              <Delta value={change(t.profit, before?.profit)} unit="%" against={against} />
              {net && <span>{aud(net.net)} after fees</span>}
              {proj && <span>On pace for {aud(proj.projected, 0)}</span>}
            </div>
          </div>
          <HeroBars days={d.map((x) => ({ date: x.date, value: x.profit, tip: `${niceDate(x.date)}: ${aud(x.profit)} profit` }))} />
          <div className="brief"><Sparkles size={16} aria-hidden /><p>{brief(orders, v.label, v.list)}</p><button onClick={() => v.ask("Give me a short briefing on this period: what went well, what didn't, and the 3 things to do next.")}>Ask AI <ArrowRight size={14} /></button></div>
        </section>
        <div className="kpis">
          {kpis.map(([k, val, ch, unit, spark, good]) => (
            <div className="kpi" key={k}><h3>{k}</h3><p>{val}</p><Delta value={ch} unit={unit} good={good} against={unit === "pts" ? `vs ${previous?.label.slice(0, 3)}` : against} /><Spark values={spark} /></div>
          ))}
        </div>
      </div>

      <div className="grid-2-1">
        <Card title="Sales, cost and profit" note="Per day, AUD" right={<button className="ghost" aria-pressed={table} onClick={() => setTable(!table)}>{table ? "Show chart" : "Show table"}</button>}>
          {table ? (
            <div className="scroll h-tall"><table className="mini"><thead><tr><th>Day</th><th>Orders</th><th>Sales</th><th>Cost</th><th>Profit</th></tr></thead><tbody>{[...d].reverse().map((x) => <tr key={x.date}><td>{niceDate(x.date)}</td><td>{x.orders}</td><td>{aud(x.sales)}</td><td>{aud(x.cost)}</td><td>{aud(x.profit)}</td></tr>)}</tbody></table></div>
          ) : (
            <><Legend items={[{ name: "Sales", color: "var(--s1)" }, { name: "Cost", color: "var(--s2)" }, { name: "Profit", color: "var(--s3)" }]} />
              <TrendChart height={390} name="Sales, cost and profit per day" labels={d.map((x) => niceDate(x.date))} format={(n) => `$${n % 1 ? n.toFixed(2) : n}`}
                series={[{ name: "Sales", color: "var(--s1)", values: d.map((x) => x.sales) }, { name: "Cost", color: "var(--s2)", values: d.map((x) => x.cost) }, { name: "Profit", color: "var(--s3)", values: d.map((x) => x.profit), area: true }]} /></>
          )}
        </Card>
        <Card title="Suggested next steps" right={<button className="ghost" onClick={() => v.go("insights")}>All {v.list.length}</button>}>
          <ul className="steps">
            {v.list.slice(0, 4).map((i) => <li key={i.id}><button onClick={() => (i.keys.length ? v.showInsight(i) : v.go("insights"))}><ToneTag tone={i.tone} /><b>{i.title}</b><span>{i.action}</span></button></li>)}
            {!v.list.length && <li className="muted">Nothing needs attention here.</li>}
          </ul>
        </Card>
      </div>

      <div className="grid-3">
        <Card title="Most profitable products" note="Profit, AUD">
          <BarList rows={tops.map((p) => ({ name: p.name, value: p.profit, label: aud(p.profit), tip: `${p.name}: ${p.orders} orders, ${pct(p.roi)} ROI`, onClick: () => v.show(p.name, orders.filter((o) => p.keys.includes(o.key))) }))} />
        </Card>
        <Card title="Where orders go" note="Orders by state">
          <BarList short rows={states.map((s) => ({ name: s.name, value: s.orders, label: String(s.orders), tip: `${s.name}: ${s.orders} orders, ${aud(s.profit)} profit`, onClick: () => v.show(s.name, orders.filter((o) => o.state === s.name)) }))} />
        </Card>
        <Card title="Delivery status" note="From the Status and Supplier Order ID columns">
          <SegBar parts={STAGE_ORDER.map((s) => ({ name: STAGES[s], color: STAGE_COLOR[s], value: orders.filter((o) => o.stage === s).length, onClick: () => v.show(STAGES[s], orders.filter((o) => o.stage === s)) }))} />
        </Card>
      </div>

      <div className={net ? "grid-2-1" : ""}>
        <Card title="Latest orders" right={<button className="ghost" onClick={() => v.go("orders")}>All orders</button>}>
          <ul className="latest">{newest.map((o) => <li key={o.key}><button className={v.changed.has(o.key) ? "flash" : ""} onClick={() => v.open(o)}><span className="when">{o.date ? niceDate(o.date) : "No date"}</span><span className="what">{o.title}</span><StagePill stage={o.stage} /><b className={o.profit < 0 ? "neg" : ""}>{aud(o.profit)}</b></button></li>)}</ul>
        </Card>
        {net && <Card title="After fees" note={`From the notes beside your ${period!.label} table`}>
          <dl className="ledger"><div><dt>Order profit</dt><dd>{aud(net.tracked)}</dd></div>{net.expenses.map((e) => <div key={e.label}><dt>{e.label}</dt><dd>−{aud(e.amount)}</dd></div>)}<div className="sum"><dt>Left for you</dt><dd>{aud(net.net)}</dd></div></dl>
          {net.payout !== null && <p className="muted small">eBay paid out {aud(net.payout)}. Orders add up to {aud(t.sales)}, a gap of {aud(Math.abs(net.payout - t.sales))}.</p>}
        </Card>}
      </div>
    </>
  );
}
