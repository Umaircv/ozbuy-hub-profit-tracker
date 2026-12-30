import type { Cell, Dataset, Grid, Order, Period, SideNote, Stage } from "./types";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const text = (c: Cell) => (c === null || c === undefined ? "" : String(c)).replace(/\u00a0/g, " ").trim();

export function money(c: Cell): number | null {
  if (typeof c === "number") return Number.isFinite(c) ? c : null;
  let s = text(c);
  if (!s) return null;
  const negative = /^-|^\(.*\)$/.test(s);
  s = s.replace(/[^0-9.]/g, "");
  if (!s || Number.isNaN(Number(s))) return null;
  return negative ? -Number(s) : Number(s);
}

/** The sheet mixes "16/09/2026" (day first) with "29 Oct 2026". */
export function parseDate(c: Cell): string | null {
  const s = text(c);
  let y = 0, m = 0, d = 0;
  let hit = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (hit) [d, m, y] = [Number(hit[1]), Number(hit[2]), Number(hit[3])];
  else if ((hit = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3,})\.?,?[\s-]+(\d{4})$/)))
    [d, m, y] = [Number(hit[1]), MONTHS.indexOf(hit[2].slice(0, 3).toLowerCase()) + 1, Number(hit[3])];
  else if ((hit = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) [y, m, d] = [Number(hit[1]), Number(hit[2]), Number(hit[3])];
  if (!y || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

const STATE_NAMES: [RegExp, string][] = [
  [/new south wales/i, "NSW"], [/victoria\b/i, "VIC"], [/queensland/i, "QLD"], [/south australia/i, "SA"],
  [/western australia/i, "WA"], [/tasmania/i, "TAS"], [/northern territory/i, "NT"], [/australian capital territory/i, "ACT"],
];

export function parseState(address: string): string {
  const beside = address.match(/\b(NSW|VIC|QLD|SA|WA|TAS|ACT|NT)\b[\s,]*\d{4}\b/i);
  if (beside) return beside[1].toUpperCase();
  const code = address.match(/\b(NSW|VIC|QLD|TAS|ACT|NT|SA|WA)\b/);
  if (code) return code[1];
  for (const [re, name] of STATE_NAMES) if (re.test(address)) return name;
  // Last resort: a 4-digit postcode ending a line.
  const pc = [...address.matchAll(/(?:^|[\s,])(\d{4})\s*$/gm)].map((x) => Number(x[1])).pop();
  if (pc === undefined) return "Unknown";
  if ((pc >= 2600 && pc <= 2618) || (pc >= 2900 && pc <= 2920) || (pc >= 200 && pc <= 299)) return "ACT";
  if (pc >= 800 && pc <= 999) return "NT";
  return ({ 2: "NSW", 3: "VIC", 4: "QLD", 5: "SA", 6: "WA", 7: "TAS" } as Record<number, string>)[Math.floor(pc / 1000)] ?? "Unknown";
}

function parseStage(status: string, supplierOrderId: string): Stage {
  const s = status.toLowerCase();
  if (/refund|return/.test(s)) return "refunded";
  if (/cancel/.test(s)) return "cancelled";
  if (/deliver/.test(s) && !/out for|not /.test(s)) return "delivered";
  if (/track|transit|ship|dispatch|out for/.test(s)) return "transit";
  return supplierOrderId ? "placed" : "to_order";
}

/** Only web links survive, and AliExpress item links lose ~500 characters of tracking junk. */
export function cleanLink(raw: string): string {
  if (!/^https?:\/\//i.test(raw)) return "";
  try {
    const u = new URL(raw);
    if (/aliexpress/.test(u.hostname) && /\/item\/\d+/.test(u.pathname)) u.search = "";
    return u.toString();
  } catch {
    return "";
  }
}

const COLUMNS: Record<string, RegExp> = {
  date: /^date/, title: /title/, variant: /^variant/, qty: /^(qty|quantity)/, orderId: /^order id/,
  sale: /ebay price|sale price|^ebay.*aud/, cost: /source price|cost/, address: /address/,
  supplierLink: /supplier link/, supplierOrderId: /supplier order/, status: /^status/, tracking: /tracking/,
  eta: /delivery/, notes: /^notes?/, profit: /^profit/, roi: /^roi/,
};
// Standard layout, used for any heading the source leaves blank.
const FALLBACK: Record<string, number> = {
  date: 0, title: 1, variant: 2, qty: 3, orderId: 4, sale: 5, cost: 6, profit: 7, roi: 8, address: 9,
  supplierLink: 10, supplierOrderId: 11, status: 12, tracking: 13, eta: 14, notes: 15,
};

function findColumns(grid: Grid): { header: number; col: Record<string, number> } | null {
  for (let r = 0; r < Math.min(grid.length, 10); r++) {
    const cells = grid[r].map((c) => text(c).toLowerCase());
    const orderId = cells.findIndex((c) => COLUMNS.orderId.test(c));
    if (orderId < 0 || !cells.some((c) => COLUMNS.title.test(c))) continue;
    const col: Record<string, number> = {};
    const shift = orderId - FALLBACK.orderId;
    for (const [name, re] of Object.entries(COLUMNS)) {
      const at = cells.findIndex((c) => re.test(c));
      col[name] = at >= 0 ? at : FALLBACK[name] + shift;
    }
    return { header: r, col };
  }
  return null;
}

const NOT_EXPENSE = /payout|payment|profit|total|remain|remin|share|sales?\b|sheet|balance/i;

export function parseTab(name: string, grid: Grid): { orders: Order[]; period: Period } | null {
  const found = findColumns(grid);
  if (!found) return null;
  const { header, col } = found;
  const orders: Order[] = [];
  const side: SideNote[] = [];
  const at = (row: Cell[], n: string) => (col[n] >= 0 ? row[col[n]] : undefined);

  for (let r = header + 1; r < grid.length; r++) {
    const row = grid[r];
    // Month-end notes ("Ebay membership 20.00") typed to the right of the table.
    for (let c = col.notes + 1; c < row.length - 1; c++) {
      const label = text(row[c]);
      const amount = money(row[c + 1]);
      if (label && !/^https?:/i.test(label) && money(label) === null && amount !== null)
        side.push({ label, amount, expense: !NOT_EXPENSE.test(label) });
    }
    const orderId = text(at(row, "orderId"));
    if (!orderId) continue;
    const sale = money(at(row, "sale"));
    const cost = money(at(row, "cost"));
    const address = text(at(row, "address"));
    const lines = address.split(/\n/).map((x) => x.trim()).filter(Boolean);
    const link = cleanLink(text(at(row, "supplierLink")));
    const supplierOrderId = text(at(row, "supplierOrderId"));
    const status = text(at(row, "status"));
    const profit = Math.round(((sale ?? 0) - (cost ?? 0)) * 100) / 100;
    orders.push({
      key: `${name}::${orderId}::${r}`,
      tab: name,
      period: "",
      row: r + 1,
      date: parseDate(at(row, "date")),
      title: text(at(row, "title")).replace(/\s+/g, " "),
      variant: text(at(row, "variant")),
      qty: money(at(row, "qty")),
      orderId, sale, cost, profit,
      sheetProfit: money(at(row, "profit")),
      roi: cost ? profit / cost : null,
      address,
      customer: lines[0] ?? "",
      ebayUser: address.match(/ebay:\s*([^\s,]+)/i)?.[1] ?? "",
      state: parseState(address),
      supplierLink: link,
      supplierItem: link.match(/\/item\/(\d+)/)?.[1] ?? "",
      supplierOrderId, status,
      stage: parseStage(status, supplierOrderId),
      tracking: text(at(row, "tracking")),
      eta: text(at(row, "eta")).replace("：", ": "),
      notes: text(at(row, "notes")),
    });
  }
  // The tab's main month is the one most of its orders fall in, whatever the tab is called. Its fees belong there.
  const count = new Map<string, number>();
  for (const o of orders) if (o.date) count.set(o.date.slice(0, 7), (count.get(o.date.slice(0, 7)) ?? 0) + 1);
  const main = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  const index = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5));
  // Each order counts in the month of its own date. One or two dates far from the rest are typing mistakes, so those stay in the main month.
  const own = (o: Order | undefined) => { const m = o?.date?.slice(0, 7); return m && (Math.abs(index(m) - index(main)) <= 1 || count.get(m)! > 2) ? m : main; };
  let above: Order | undefined;
  orders.forEach((o, i) => {
    if (o.date) { above = o; o.period = own(o); return; }
    // No date: it belongs with the dated rows around it when they agree.
    const below = orders.slice(i).find((x) => x.date), a = own(above ?? below), b = own(below ?? above);
    o.period = a === b ? a : main;
  });
  const period = { ...monthPeriod(main, name), tabs: [name], sideNotes: side };
  for (const o of orders) o.period ||= period.id;
  return { orders, period };
}

const monthPeriod = (month: string, name = month): Period => ({ id: month || name, label: month ? `${MONTH_NAMES[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}` : name, month, tabs: [], sideNotes: [] });

export function parseWorkbook(tabs: { name: string; grid: Grid }[], source: Dataset["source"]): Dataset {
  const parsed = tabs.map((t) => parseTab(t.name, t.grid)).filter((x) => x !== null && x.orders.length > 0) as NonNullable<ReturnType<typeof parseTab>>[];
  parsed.sort((a, b) => a.period.month.localeCompare(b.period.month));
  const orders = parsed.flatMap((p) => p.orders);
  const periods = new Map<string, Period>();
  for (const { period } of parsed) { const p = periods.get(period.id); if (p) p.sideNotes.push(...period.sideNotes); else periods.set(period.id, { ...period, tabs: [], sideNotes: [...period.sideNotes] }); }
  for (const o of orders) {
    const p = periods.get(o.period) ?? monthPeriod(o.period);
    periods.set(p.id, p);
    if (!p.tabs.includes(o.tab)) p.tabs.push(o.tab);
  }
  return { title: "OZBUY HUB", periods: [...periods.values()].sort((a, b) => a.month.localeCompare(b.month)), orders, source };
}

export const ORDER_ID = /\b\d{2}-\d{5}-\d{5}\b/;
/** Picture links in Google's web view of a tab, keyed by order ID and which use of that ID it is ("03-1-1#2"). */
export function photoTokens(html: string): Record<string, string> {
  const out: Record<string, string> = {}, nth = new Map<string, number>();
  for (const row of html.split("<tr").slice(1)) {
    const id = row.match(ORDER_ID)?.[0];
    if (!id) continue;
    const n = (nth.get(id) ?? 0) + 1;
    nth.set(id, n);
    const token = row.match(/sheets-images-rt\/([\w-]+)/)?.[1];
    if (token) out[`${id}#${n}`] = token;
  }
  return out;
}

export function parseCsv(src: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
