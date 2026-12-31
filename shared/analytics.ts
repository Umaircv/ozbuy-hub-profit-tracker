import { linkKind } from "./supplier";
import type { Dataset, Order, Period, Stage } from "./types";

export const sum = (xs: (number | null)[]) => Math.round(xs.reduce<number>((a, b) => a + (b ?? 0), 0) * 100) / 100;
export const aud = (n: number, digits = 2) => `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-AU", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const pct = (n: number | null, digits = 1) => (n === null ? "–" : `${(n * 100).toFixed(digits)}%`);
/** For labels: says why there is no return instead of showing a dash. */
export const roiText = (n: number | null) => (n === null ? "cost missing" : `${pct(n, 0)} ROI`);
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

export const STAGES: Record<Stage, string> = {
  to_order: "Not ordered yet", placed: "Ordered, no status", transit: "Tracking", delivered: "Delivered", refunded: "Refunded", cancelled: "Cancelled",
};

const DAY = 86_400_000;
export const dayNum = (iso: string) => Math.round(Date.parse(iso + "T00:00:00Z") / DAY);
export const fromDay = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
export const niceDate = (iso: string, year = false) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "UTC", ...(year ? { year: "numeric" } : {}) });
export const todayInSydney = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(new Date());

export interface Totals { sales: number; cost: number; profit: number; roi: number | null; orders: number; losses: number; days: number }
export function totals(os: Order[]): Totals {
  const cost = sum(os.map((o) => o.cost)), profit = sum(os.map((o) => o.profit));
  return {
    sales: sum(os.map((o) => o.sale)), cost, profit, roi: cost ? profit / cost : null, orders: os.length,
    losses: os.filter((o) => o.profit < 0).length, days: new Set(os.map((o) => o.date).filter(Boolean)).size,
  };
}

export interface Daily { date: string; sales: number; cost: number; profit: number; orders: number }
export function daily(os: Order[]): Daily[] {
  const by = new Map<string, Order[]>();
  for (const o of os) if (o.date) by.set(o.date, [...(by.get(o.date) ?? []), o]);
  const days = [...by.keys()].sort();
  if (!days.length) return [];
  const out: Daily[] = [];
  for (let d = dayNum(days[0]); d <= dayNum(days[days.length - 1]); d++) {
    const date = fromDay(d), t = totals(by.get(date) ?? []);
    out.push({ date, sales: t.sales, cost: t.cost, profit: t.profit, orders: t.orders });
  }
  return out;
}

export interface Product extends Totals { name: string; units: number; perOrder: number; costs: number[]; keys: string[]; lastSold: string }
export function products(os: Order[]): Product[] {
  const by = new Map<string, Order[]>();
  for (const o of os) {
    const k = o.title.toLowerCase();
    if (k) by.set(k, [...(by.get(k) ?? []), o]);
  }
  return [...by.values()].map((l) => {
    const t = totals(l);
    return {
      ...t, name: l[0].title, units: l.reduce((a, o) => a + (o.qty ?? 1), 0), perOrder: t.profit / t.orders,
      costs: l.filter((o) => o.cost && (o.qty ?? 1) === 1).map((o) => o.cost!), keys: l.map((o) => o.key),
      lastSold: l.map((o) => o.date ?? "").sort().pop() ?? "",
    };
  }).sort((a, b) => b.profit - a.profit);
}

export function group(os: Order[], by: (o: Order) => string) {
  const m = new Map<string, Order[]>();
  for (const o of os) m.set(by(o), [...(m.get(by(o)) ?? []), o]);
  return [...m].map(([name, l]) => ({ name, ...totals(l) })).sort((a, b) => b.orders - a.orders);
}

export interface Settlement { tracked: number; expenses: { label: string; amount: number }[]; net: number; payout: number | null }
export function settlement(p: Period | undefined, os: Order[]): Settlement | null {
  const expenses = p?.sideNotes.filter((s) => s.expense) ?? [];
  if (!p || !expenses.length) return null;
  const tracked = totals(os.filter((o) => o.period === p.id)).profit;
  return { tracked, expenses, net: sum([tracked, ...expenses.map((e) => -e.amount)]), payout: p.sideNotes.find((s) => /payout/i.test(s.label))?.amount ?? null };
}

export interface Projection { projected: number; daysSeen: number; daysInMonth: number; perDay: number; soFar: number }
/** Straight-line run rate for a month that isn't finished. */
export function projection(p: Period | undefined, os: Order[], today: string): Projection | null {
  if (!p?.month) return null;
  const [y, m] = p.month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const inMonth = os.filter((o) => o.period === p.id && o.date?.startsWith(p.month));
  const latest = inMonth.map((o) => o.date!).sort().pop();
  if (!latest || today > `${p.month}-${daysInMonth}` ) return null;
  const daysSeen = Number(latest.slice(8));
  if (dayNum(today) - dayNum(latest) > 3) return null; // entries have stopped, so a run rate would mislead
  if (daysSeen < 5 || daysSeen >= daysInMonth) return null;
  const soFar = totals(inMonth).profit;
  return { soFar, daysSeen, daysInMonth, perDay: soFar / daysSeen, projected: (soFar / daysSeen) * daysInMonth };
}

const POSTCODES: Record<string, RegExp> = { NSW: /^[12]/, ACT: /^(02|26|29)/, VIC: /^[38]/, QLD: /^[49]/, SA: /^5/, WA: /^6/, TAS: /^7/, NT: /^0[89]/ };
/** The Australian postcode in an address: the last 4-digit number that fits the state, so street and phone numbers don't count. */
export const postcodeOf = (o: Pick<Order, "address" | "state">) => (o.address.match(/\b\d{4}\b/g) ?? []).reverse().find((c) => POSTCODES[o.state]?.test(c)) ?? "";

export type Verdict = "sell" | "raise" | "test" | "fix";
/** What to do with a product. Null when its source price is missing, so its return is unknown. */
export function verdict(p: Product): Verdict | null {
  if (p.roi === null) return null;
  if (p.profit <= 0) return "fix";
  if (p.orders > 1) return p.roi >= TARGET_ROI ? "sell" : "raise";
  return p.roi >= TARGET_ROI ? "test" : "fix";
}

export type Tone = "critical" | "warning" | "opportunity" | "positive";
export interface Insight {
  id: string; tone: Tone; area: "Pricing" | "Sourcing" | "Fulfilment" | "Growth" | "Money" | "Data";
  title: string; detail: string; action: string;
  impact: number | null; impactNote?: string; // AUD
  keys: string[]; // orders behind this finding
}

export const TARGET_ROI = 0.25;
const short = (s: string, n = 46) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s);
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0; };

/** Every number here is calculated from the orders. Nothing is guessed by a language model. */
export function insights(os: Order[], period: Period | undefined, all: Order[], today: string): Insight[] {
  const out: Insight[] = [];
  const t = totals(os);
  if (!os.length) return out;
  const live = os.filter((o) => o.stage !== "refunded" && o.stage !== "cancelled" && o.sale && o.cost);
  const ps = products(live);
  const keys = (l: Order[]) => l.map((o) => o.key);

  // Pricing: repeat sellers below the target return.
  for (const p of ps.filter((p) => p.orders >= 3 && p.roi !== null && p.roi < TARGET_ROI).sort((a, b) => b.cost - a.cost).slice(0, 4)) {
    const lift = (p.cost * (1 + TARGET_ROI) - p.sales) / p.orders;
    if (lift < 0.15 || lift * p.orders < 1) continue;
    out.push({
      id: `price:${p.name}`, tone: p.profit < 0 ? "critical" : "opportunity", area: "Pricing",
      title: p.profit < 0 ? `${short(p.name)} is losing money` : `Thin margin on ${short(p.name)}`,
      detail: `${plural(p.orders, "order")} earned ${aud(p.profit)} in total, a ${pct(p.roi)} return.`,
      action: `Raise your take per order by about ${aud(lift)} to reach ${pct(TARGET_ROI, 0)} ROI.`,
      impact: lift * p.orders, impactNote: "if the same orders sold at that price", keys: p.keys,
    });
  }

  // Sourcing: the same single-unit product bought at very different prices.
  const drift = ps.map((p) => {
    if (p.costs.length < 4) return null;
    const mid = median(p.costs), low = [...p.costs].sort((a, b) => a - b)[Math.floor(p.costs.length / 4)];
    const over = sum(p.costs.map((c) => Math.max(0, c - low)));
    return over >= 3 && low / mid < 0.93 ? { p, low, max: Math.max(...p.costs), over } : null;
  }).filter((x) => x !== null).sort((a, b) => b.over - a.over).slice(0, 3);
  for (const { p, low, max, over } of drift) out.push({
    id: `source:${p.name}`, tone: "opportunity", area: "Sourcing",
    title: `Supplier price swings on ${short(p.name)}`,
    detail: `Single-unit orders cost between ${aud(Math.min(...p.costs))} and ${aud(max)}. A quarter of them cost ${aud(low)} or less.`,
    action: `Check whether variants explain it. If not, buy from the ${aud(low)} listing.`,
    impact: over, impactNote: "if variants don't explain it", keys: p.keys,
  });

  // One-off losses.
  const losing = os.filter((o) => o.profit < 0 && o.stage !== "refunded" && o.stage !== "cancelled");
  const lost = -sum(losing.map((o) => o.profit));
  if (losing.length) out.push({
    id: "losses", tone: lost >= 5 ? "critical" : "warning", area: "Pricing", title: `${plural(losing.length, "order")} sold below cost`,
    detail: losing.length === 1 ? `It lost ${aud(lost)}.` : `They lost ${aud(lost)} together. The worst was ${aud(Math.min(...losing.map((o) => o.profit)))}.`,
    action: "Open the list and fix the price or supplier before the next sale.", impact: lost, impactNote: "already lost", keys: keys(losing),
  });

  // Refunds.
  const refunds = os.filter((o) => o.stage === "refunded" || o.stage === "cancelled");
  const refundLoss = -sum(refunds.map((o) => Math.min(0, o.profit)));
  if (refundLoss > 0) out.push({
    id: "refunds", tone: "warning", area: "Money", title: `Refunds and cancellations cost ${aud(refundLoss)}`,
    detail: `${plural(refunds.length, "order")} ended this way, with the supplier cost still recorded.`,
    action: "Ask the supplier for a refund, or clear the source price if you already got one.", impact: refundLoss, impactNote: "possibly recoverable", keys: keys(refunds),
  });

  // Fulfilment.
  const unplaced = os.filter((o) => o.stage === "to_order");
  if (unplaced.length) out.push({
    id: "unplaced", tone: "critical", area: "Fulfilment", title: `${plural(unplaced.length, "order")} may not be placed with a supplier`,
    detail: `No supplier order ID is recorded. The oldest is from ${niceDate(unplaced.map((o) => o.date ?? "9999-12-31").sort()[0].replace("9999-12-31", today))}.`,
    action: "Place these orders, or add the supplier order ID if you already have.", impact: null, keys: keys(unplaced),
  });
  const old = os.filter((o) => o.date && (o.stage === "placed" || o.stage === "transit") && dayNum(today) - dayNum(o.date) > 21);
  if (old.length) out.push({
    id: "late", tone: "warning", area: "Fulfilment", title: `${plural(old.length, "order")} older than 3 weeks with no delivery recorded`,
    detail: "They are either late or just not updated in the sheet.",
    action: "Update the Status column, and chase the supplier on any that are really late.", impact: null, keys: keys(old),
  });

  // Growth: last 7 days against the 7 before.
  const dates = os.map((o) => o.date).filter((d): d is string => !!d).sort();
  const end = dates.length ? dayNum(dates[dates.length - 1]) : 0;
  const within = (l: Order[], a: number, b: number) => l.filter((o) => o.date && dayNum(o.date) > a && dayNum(o.date) <= b);
  const recent = within(all, end - 7, end), before = within(all, end - 14, end - 7);
  if (recent.length + before.length >= 20 && before.length) {
    const a = totals(recent), b = totals(before), ch = a.orders / b.orders - 1;
    if (Math.abs(ch) >= 0.15) out.push({
      id: "momentum", tone: ch > 0 ? "positive" : "warning", area: "Growth", title: `Orders ${ch > 0 ? "up" : "down"} ${pct(Math.abs(ch), 0)} week on week`,
      detail: `${a.orders} orders in the 7 days to ${niceDate(fromDay(end))}, against ${b.orders} the week before. Profit went from ${aud(b.profit)} to ${aud(a.profit)}.`,
      action: ch > 0 ? "Check stock and supplier prices on what's driving it." : "See which products slowed down and refresh those listings.", impact: null, keys: keys(recent),
    });
    const pb = new Map(products(before).map((p) => [p.name.toLowerCase(), p.orders]));
    const riser = products(recent).map((p) => ({ p, up: p.orders - (pb.get(p.name.toLowerCase()) ?? 0) })).sort((x, y) => y.up - x.up)[0];
    if (riser && riser.up >= 3) out.push({
      id: "riser", tone: "positive", area: "Growth", title: `${short(riser.p.name)} is taking off`,
      detail: `${riser.p.orders} orders in the last 7 days, up from ${riser.p.orders - riser.up}. It returns ${pct(riser.p.roi)}.`,
      action: "Add variants or a multi-buy offer while demand is there.", impact: null, keys: riser.p.keys,
    });
  }

  // Hidden gems: strong return, few sales.
  const gems = ps.filter((p) => p.orders >= 2 && p.orders <= 5 && (p.roi ?? 0) >= 0.5 && p.perOrder >= 2).sort((a, b) => b.perOrder - a.perOrder).slice(0, 3);
  if (gems.length) out.push({
    id: "gems", tone: "opportunity", area: "Growth", title: `${plural(gems.length, "hidden winner")} with 50%+ ROI`,
    detail: gems.map((g) => `${short(g.name, 34)} (${aud(g.perOrder)} per order)`).join(" · "),
    action: "Promote these first. They earn more per sale than most of your best sellers.", impact: null, keys: gems.flatMap((g) => g.keys),
  });

  // Links that can't be reordered from.
  const search = os.filter((o) => linkKind(o) === "search");
  if (search.length) out.push({
    id: "searchlinks", tone: "warning", area: "Sourcing", title: `${plural(search.length, "order")} ${search.length === 1 ? "has" : "have"} an image search link, not a product link`,
    detail: "The supplier link opens AliExpress search results, so the listing you bought from can't be checked or compared.",
    action: "Paste the product's own link in the Supplier Link column.", impact: null, impactNote: "", keys: keys(search),
  });

  // Dependence on a few products.
  const top = products(os).slice(0, 5), share = t.profit > 0 ? sum(top.map((p) => p.profit)) / t.profit : 0;
  if (share >= 0.4 && ps.length > 10) out.push({
    id: "concentration", tone: "warning", area: "Growth", title: `5 products make ${pct(share, 0)} of your profit`,
    detail: `You sold ${ps.length} different products. ${short(top[0].name)} alone made ${aud(top[0].profit)}.`,
    action: "Keep a backup supplier for these five.", impact: null, keys: top.flatMap((p) => p.keys),
  });

  // Best weekday, only when each day has appeared at least 3 times.
  const d = daily(os);
  if (d.length >= 21) {
    const w = weekdays(os).filter((x) => x.days >= 3).sort((a, b) => b.perDay - a.perDay);
    if (w.length === 7 && w[0].perDay > w[6].perDay * 1.4) out.push({
      id: "weekday", tone: "positive", area: "Growth", title: `${w[0].name} is your busiest day`,
      detail: `${w[0].name}s average ${w[0].perDay.toFixed(1)} orders and ${w[6].name}s ${w[6].perDay.toFixed(1)}.`,
      action: `Time new listings and promotions to run into ${w[0].name}.`, impact: null, keys: keys(os.filter((o) => o.date && weekdayOf(o.date) === w[0].index)),
    });
  }

  // Money.
  const s = settlement(period, os);
  if (s) {
    const typed = period!.sideNotes.find((x) => /^profit$/i.test(x.label));
    out.push({
      id: "net", tone: "warning", area: "Money", title: `Real profit is ${aud(s.net)} after fees`,
      detail: `${s.expenses.map((e) => `${e.label} ${aud(e.amount)}`).join(", ")} come off the ${aud(s.tracked)} your orders made.`,
      action: typed && Math.abs(typed.amount - s.tracked) > 0.05 ? `Your month-end note says ${aud(typed.amount)} profit, but the orders add up to ${aud(s.tracked)}. Correct the note.` : "Use the after-fees figure when you split profit.",
      impact: sum(s.expenses.map((e) => e.amount)), impactNote: "monthly fees", keys: [],
    });
  }

  // Data quality.
  const newest = all.map((o) => o.date ?? "").sort().pop();
  if (newest && dayNum(today) - dayNum(newest) > 3 && os.some((o) => o.date === newest)) out.push({
    id: "stale", tone: "warning", area: "Data", title: `No orders entered since ${niceDate(newest)}`,
    detail: `That was ${dayNum(today) - dayNum(newest)} days ago, so this month's numbers may be incomplete.`,
    action: "Add any missing orders to the sheet. They show up here within seconds.", impact: null, keys: [],
  });
  const wrong = os.filter((o) => o.sale !== null && o.cost !== null && o.sheetProfit !== null && Math.abs(o.sheetProfit - o.profit) > 0.011);
  if (wrong.length) out.push({
    id: "mismatch", tone: "warning", area: "Data", title: `${plural(wrong.length, "profit cell")} in the sheet ${wrong.length === 1 ? "is" : "are"} wrong`,
    detail: wrong.slice(0, 3).map((o) => `Row ${o.row} says ${aud(o.sheetProfit!)}, but price minus cost is ${aud(o.profit)}`).join(". ") + ". The dashboard uses price minus cost.",
    action: "Copy the profit formula from the row above.", impact: null, keys: keys(wrong),
  });
  const missing = os.filter((o) => o.sale === null || o.cost === null || !o.date);
  if (missing.length) out.push({
    id: "gaps", tone: "warning", area: "Data", title: `${plural(missing.length, "order")} missing a date or price`,
    detail: "A missing source price makes an order look like pure profit, so your totals may be too high.",
    action: "Fill in the blank cells in the sheet. The dashboard updates by itself.", impact: null, keys: keys(missing),
  });
  const sameId = new Map<string, Order[]>();
  for (const o of os) sameId.set(o.orderId, [...(sameId.get(o.orderId) ?? []), o]);
  const twice = [...sameId.values()].filter((l) => l.length > 1);
  if (twice.length) out.push({
    id: "twice", tone: "warning", area: "Data", title: `${plural(twice.length, "eBay order ID")} entered more than once`,
    detail: `${twice.slice(0, 3).map((l) => `${l[0].orderId} is on rows ${l.map((o) => o.row).join(" and ")}`).join(". ")}. If it's a repeat, its profit is counted twice.`,
    action: "Delete the extra row, unless the buyer bought two different items in one order.", impact: null, keys: keys(twice.flat()),
  });
  const seen = new Map<string, Order[]>();
  for (const o of os) if (o.supplierOrderId) seen.set(o.supplierOrderId, [...(seen.get(o.supplierOrderId) ?? []), o]);
  const dup = [...seen.values()].filter((l) => l.length > 1).flat();
  if (dup.length) out.push({
    id: "dup", tone: "warning", area: "Data", title: `${plural(dup.length, "order")} share a supplier order ID`,
    detail: "That's fine for combined shipments, but it can also be a copy-paste slip that hides an unplaced order.",
    action: "Check each pair.", impact: null, keys: keys(dup),
  });

  const rank: Record<Tone, number> = { critical: 0, opportunity: 1, warning: 2, positive: 3 };
  // Customers waiting on an unplaced order come before anything else.
  return out.sort((a, b) => Number(b.id === "unplaced") - Number(a.id === "unplaced") || rank[a.tone] - rank[b.tone] || (b.impact ?? 0) - (a.impact ?? 0));
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const weekdayOf = (iso: string) => (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7;
export function weekdays(os: Order[]) {
  const d = daily(os);
  return WEEKDAYS.map((name, index) => {
    const l = d.filter((x) => weekdayOf(x.date) === index);
    return { name, index, days: l.length, orders: l.reduce((a, x) => a + x.orders, 0), perDay: l.length ? l.reduce((a, x) => a + x.orders, 0) / l.length : 0 };
  });
}

export const PRICE_BANDS: [string, number, number][] = [["Under $5", 0, 5], ["$5–10", 5, 10], ["$10–15", 10, 15], ["$15–25", 15, 25], ["$25+", 25, Infinity]];
export const priceBands = (os: Order[]) => PRICE_BANDS.map(([name, lo, hi]) => ({ name, ...totals(os.filter((o) => o.sale && o.sale >= lo && o.sale < hi)) }));

/** Two sentences for the top of the page. */
export function brief(os: Order[], label: string, list: Insight[]): string {
  const t = totals(os);
  if (!t.orders) return "No orders in this view yet.";
  const next = list.find((i) => i.tone === "critical") ?? list[0];
  return `${label}: ${plural(t.orders, "order")} brought in ${aud(t.sales)} and left ${aud(t.profit)} profit, a ${pct(t.roi)} return.${next ? ` First thing to look at: ${next.title}.` : ""}`;
}

/** What the language model is allowed to see: no names, addresses, phone numbers, notes or tracking text. */
export function safeRow(o: Order) {
  return { id: o.orderId, date: o.date, product: o.title, qty: o.qty, sale: o.sale, cost: o.cost, profit: o.profit, roi: o.roi === null ? null : Math.round(o.roi * 1000) / 10, state: o.state, stage: STAGES[o.stage] };
}

export function aiContext(d: Dataset, today: string) {
  return {
    today, currency: "AUD",
    months: d.periods.map((p) => {
      const os = d.orders.filter((o) => o.period === p.id);
      return {
        month: p.label, totals: totals(os), settlement: settlement(p, os), projection: projection(p, os, today),
        byState: group(os, (o) => o.state).map((g) => [g.name, g.orders, g.profit]),
        byStage: group(os, (o) => STAGES[o.stage]).map((g) => [g.name, g.orders]),
        topProducts: products(os).slice(0, 12).map((p) => [p.name, p.orders, p.profit, p.roi === null ? null : Math.round(p.roi * 100)]),
        findings: insights(os, p, d.orders, today).map((i) => ({ title: i.title, detail: i.detail, action: i.action, impactAUD: i.impact === null ? null : Math.round(i.impact * 100) / 100 })),
      };
    }),
  };
}
