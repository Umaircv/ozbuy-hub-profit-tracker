import { ArrowRight, BadgeDollarSign, ChevronRight, FileWarning, Handshake, Percent, ReceiptText, Sparkles, Tag, TrendingUp, Truck, Wallet } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { STAGES, aud, brief, daily, dayNum, fromDay, group, niceDate, pct, products, projection, settlement, totals, plural, roiText } from "../../shared/analytics";
import type { Stage } from "../../shared/types";
import { BarList, HeroBars, Legend, Ring, Spark, TrendChart } from "../components/charts";
import { Card, Count, Delta, OrderList, ToneTag } from "../components/ui";
import { Photo } from "../photos";
import { ASK_AI, type View } from "./ctx";

const AREA = { Pricing: Tag, Sourcing: Handshake, Fulfilment: Truck, Growth: TrendingUp, Money: Wallet, Data: FileWarning };
const AreaIcon = ({ area }: { area: keyof typeof AREA }) => { const Icon = AREA[area]; return <Icon size={20} />; };

export const STAGE_COLOR: Record<Stage, string> = { to_order: "var(--critical)", placed: "var(--neutral-mark)", transit: "var(--s1)", delivered: "var(--good)", refunded: "var(--serious)", cancelled: "var(--warning)" };
export const STAGE_ORDER: Stage[] = ["to_order", "placed", "transit", "delivered", "refunded", "cancelled"];

export function Overview(v: View) {
  const { orders, period, previous, data, today } = v;
  const [table, setTable] = useState(false);
  const t = totals(orders), d = daily(orders);
  const before = v.wholePeriod && previous ? totals(data.orders.filter((o) => o.period === previous.id)) : null;
  // Months have different lengths and may be unfinished, so compare the average per selling day.
  const change = (a: number, b: number | undefined) => (before && b && t.days ? ((a / t.days) / (b / before.days) - 1) * 100 : null);
  const against = `a day vs ${previous?.label.slice(0, 3)}`;
  const proj = v.wholePeriod ? projection(period, data.orders, today) : null;
  const net = v.wholePeriod ? settlement(period, data.orders) : null;
  const tops = products(orders).slice(0, 7);
  const states = group(orders, (o) => o.state).slice(0, 8);
  const newest = [...orders].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || b.row - a.row).slice(0, 6);
  // A whole month shows every one of its days, so an unfinished month doesn't bunch up on the left.
  const byDay = new Map(d.filter((x) => x.orders).map((x) => [x.date, x.profit]));
  const inMonth = v.wholePeriod && period?.month && d.every((x) => x.date.startsWith(period.month));
  const [from, to] = inMonth ? [dayNum(`${period.month}-01`), dayNum(`${period.month}-01`) + new Date(Date.UTC(Number(period.month.slice(0, 4)), Number(period.month.slice(5)), 0)).getUTCDate() - 1] : d.length ? [dayNum(d[0].date), dayNum(d[d.length - 1].date)] : [0, -1];
  const heroDays = Array.from({ length: to - from + 1 }, (_, i) => ({ date: fromDay(from + i), value: byDay.get(fromDay(from + i)) ?? null }));
  const kpis: [string, ReactNode, number | null, "%" | "pts", number[], "up" | "none", typeof Wallet, string][] = [
    ["eBay sales", <Count value={t.sales} format={aud} />, change(t.sales, before?.sales), "%", d.map((x) => x.sales), "up", BadgeDollarSign, "var(--s1)"],
    ["Source cost", <Count value={t.cost} format={aud} />, change(t.cost, before?.cost), "%", d.map((x) => x.cost), "none", Wallet, "var(--s2)"],
    ["Orders", <Count value={t.orders} format={(n) => Math.round(n).toLocaleString()} />, change(t.orders, before?.orders), "%", d.map((x) => x.orders), "up", ReceiptText, "var(--s4)"],
    ["Average ROI", t.roi === null ? pct(null) : <Count value={t.roi} format={pct} />, before?.roi != null && t.roi !== null ? (t.roi - before.roi) * 100 : null, "pts", d.map((x) => (x.cost ? x.profit / x.cost : 0)), "up", Percent, "var(--s3)"],
  ];
  return (
    <>
      <div className="top-grid">
        <section className="hero">
          <div className="hero-main">
            <h2>Profit</h2>
            <p className="big"><Count value={t.profit} format={aud} /></p>
            <div className="hero-meta">
              <Delta value={change(t.profit, before?.profit)} unit="%" against={against} />
              {net && <span>{aud(net.net)} after fees</span>}
              {proj && <span>On pace for {aud(proj.projected, 0)}</span>}
            </div>
          </div>
          <HeroBars key={v.label} days={heroDays} money={aud} day={(x) => niceDate(x)} />
          <div className="brief"><Sparkles size={16} aria-hidden /><p>{brief(orders, v.label, v.list)}</p>{ASK_AI ? <button onClick={() => v.ask("Give me a short briefing on this period: what went well, what didn't, and the 3 things to do next.")}>Ask AI <ArrowRight size={14} /></button> : v.list.length > 0 && <button onClick={() => v.go("insights")}>See insights <ArrowRight size={14} /></button>}</div>
        </section>
        <div className="kpis">
          {kpis.map(([k, val, ch, unit, spark, good, Icon, color]) => (
            <div className="kpi" key={k} style={{ "--c": color } as CSSProperties}><h3><i aria-hidden><Icon size={15} /></i>{k}</h3><p>{val}</p><Delta value={ch} unit={unit} good={good} against={unit === "pts" ? `vs ${previous?.label.slice(0, 3)}` : against} /><Spark values={spark} color={color} /></div>
          ))}
        </div>
      </div>

      <div className="grid-2-1">
        <Card className="fill-card" title="Sales, cost and profit" note="Per day, AUD" right={<button className="ghost" aria-pressed={table} onClick={() => setTable(!table)}>{table ? "Show chart" : "Show table"}</button>}>
          {table ? (
            <div className="scroll h-tall"><table className="mini"><thead><tr><th>Day</th><th>Orders</th><th>Sales</th><th>Cost</th><th>Profit</th></tr></thead><tbody>{[...d].reverse().map((x) => <tr key={x.date}><td>{niceDate(x.date)}</td><td>{x.orders}</td><td>{aud(x.sales)}</td><td>{aud(x.cost)}</td><td>{aud(x.profit)}</td></tr>)}</tbody></table></div>
          ) : (
            <><Legend items={[{ name: "Sales", color: "var(--s1)", total: aud(t.sales) }, { name: "Cost", color: "var(--s2)", total: aud(t.cost) }, { name: "Profit", color: "var(--s3)", total: aud(t.profit) }]} />
              <TrendChart key={v.label} height={v.mobile ? 240 : 310} name="Sales, cost and profit per day" labels={d.map((x) => niceDate(x.date))} format={(n) => `$${n % 1 ? n.toFixed(2) : n}`}
                series={[{ name: "Sales", color: "var(--s1)", values: d.map((x) => x.sales) }, { name: "Cost", color: "var(--s2)", values: d.map((x) => x.cost) }, { name: "Profit", color: "var(--s3)", values: d.map((x) => x.profit), area: true }]} /></>
          )}
        </Card>
        <Card title="Suggested next steps" right={<button className="ghost" onClick={() => v.go("insights")}>All {v.list.length}</button>}>
          <div className="todo">
            {(["critical", "warning", "opportunity", "positive"] as const).map((tone) => { const l = v.list.slice(0, 4).filter((i) => i.tone === tone); return l.length > 0 && (
              <section key={tone} className={`do-${tone}`}><h3><ToneTag tone={tone} /></h3><ul>{l.map((i) => (
                <li key={i.id}><button onClick={() => (i.keys.length ? v.showInsight(i) : v.go("insights"))}>
                  {/^(price|source):/.test(i.id) ? <Photo o={orders.find((o) => o.key === i.keys[0])} /> : <span className="do-icon" aria-hidden><AreaIcon area={i.area} /></span>}
                  <span className="do-text"><b>{i.title}</b><span>{i.action}</span>{i.impact !== null && <small>{tone === "opportunity" ? <>Worth up to <b>{aud(i.impact)}</b></> : <><b>{aud(i.impact)}</b> {i.impactNote}</>}</small>}</span>
                  <ChevronRight size={17} aria-hidden />
                </button></li>))}</ul></section>); })}
            {!v.list.length && <p className="muted">Nothing needs attention here.</p>}
          </div>
        </Card>
      </div>

      <div className="grid-3">
        <Card className="fill-card" title="Most profitable products" note="Profit, AUD">
          <BarList rows={tops.map((p) => ({ name: p.name, value: p.profit, label: aud(p.profit), sub: `${plural(p.orders, "order")}, ${roiText(p.roi)}`, photo: <Photo o={orders.find((o) => o.key === p.keys[0])} />, tip: `${p.name}: ${p.orders} orders, ${pct(p.roi)} ROI`, onClick: () => v.openProduct(p.name) }))} />
        </Card>
        <Card className="fill-card" title="Where orders go" note="Orders by state">
          <BarList rows={states.map((s) => ({ name: s.name, value: s.orders, label: String(s.orders), sub: s.orders / orders.length < 0.01 ? "<1%" : pct(s.orders / orders.length, 0), tip: `${s.name}: ${s.orders} orders, ${aud(s.profit)} profit`, onClick: () => v.show(s.name, orders.filter((o) => o.state === s.name)) }))} />
        </Card>
        <Card className="fill-card" title="Delivery status" note="From the Status and Supplier Order ID columns">
          <Ring tall unit="orders" parts={STAGE_ORDER.map((s) => ({ name: STAGES[s], color: STAGE_COLOR[s], value: orders.filter((o) => o.stage === s).length, onClick: () => v.show(STAGES[s], orders.filter((o) => o.stage === s)) }))} />
        </Card>
      </div>

      <div className={net ? "grid-2-1" : ""}>
        <Card title="Latest orders" right={<button className="ghost" onClick={() => v.go("orders")}>All orders</button>}>
          <OrderList orders={newest} changed={v.changed} onOpen={v.open} />
        </Card>
        {net && <Card className="fill-card" title="After fees" note={`From the notes beside your ${period!.label} table`}>
          <dl className="ledger"><div><dt>Order profit</dt><dd>{aud(net.tracked)}</dd></div>{net.expenses.map((e) => <div key={e.label}><dt>{e.label}</dt><dd>−{aud(e.amount)}</dd></div>)}<div className="sum"><dt>Left for you</dt><dd>{aud(net.net)}</dd></div></dl>
          {net.payout !== null && <p className="muted small">eBay paid out {aud(net.payout)}. Orders add up to {aud(t.sales)}, a gap of {aud(Math.abs(net.payout - t.sales))}.</p>}
        </Card>}
      </div>
    </>
  );
}
