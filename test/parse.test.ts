import { describe, expect, it } from "vitest";
import { cleanLink, money, parseCsv, parseDate, parseState, parseTab, parseWorkbook } from "../shared/parse";
import { aiContext, insights, postcodeOf, products, projection, settlement, totals, verdict } from "../shared/analytics";
import { queryOrders } from "../worker/ai";

const HEAD = ["Date", "eBay Title", "Variant", "Qty", "Order ID", "eBay Price (AUD)", "Source Price (AUD)", "Profit (AUD)", "ROI (%)", "Shipping Address", "Supplier Link", "Supplier Order ID", "Status", "Tracking Number", "Estimated Delivery", "Notes", "", "", ""];
const row = (date: string, title: string, id: string, sale: unknown, cost: unknown, extra: Record<number, unknown> = {}) => {
  const r: unknown[] = [date, title, "", 1, id, sale, cost, "", "", "Pat Example\nebay:pat123\n1 Test St\nPerth, WA 6000\nAustralia\n+61 400 000 000", "", "S" + id, "", "", "", "", "", "", ""];
  for (const [k, v] of Object.entries(extra)) r[Number(k)] = v;
  return r as string[];
};
const grid = [["TITLE"], ["TOTAL"], ["$1"], HEAD,
  row("1 Nov 2026", "Belt", "A-1\n", "$10.00", 5, { 17: "Ebay membership", 18: "20.00" }),
  row("2 Nov 2026", "Belt", "A-2", 4, "$6.50", { 17: "profit", 18: 2.5 }),
  row("3/11/2026", "Hat", "A-3", "$8", "", { 11: "", 12: "Refunded" }),
  ["", "Total Profit", "570"]];

describe("cells", () => {
  it("reads money", () => { expect(money("-$1,234.50")).toBe(-1234.5); expect(money("")).toBeNull(); expect(money(0)).toBe(0); expect(money("2.88")).toBe(2.88); });
  it("reads day-first and written dates", () => { expect(parseDate("02/10/2026")).toBe("2026-10-02"); expect(parseDate("29 Oct 2026")).toBe("2026-10-29"); expect(parseDate("31/02/2026")).toBeNull(); expect(parseDate("soon")).toBeNull(); });
  it("reads states", () => {
    expect(parseState("X\nGorokan, NSW 2263\nAustralia")).toBe("NSW");
    expect(parseState("X\nHobart, Tasmania 7000")).toBe("TAS");
    expect(parseState("X\nDarwin 0800\nAustralia")).toBe("NT");
    expect(parseState("nothing")).toBe("Unknown");
  });
  it("drops unsafe links and tracking junk", () => { expect(cleanLink("javascript:alert(1)")).toBe(""); expect(cleanLink("https://www.aliexpress.com/item/123.html?a=b")).toBe("https://www.aliexpress.com/item/123.html"); });
  it("parses quoted CSV", () => expect(parseCsv('a,"b ""q""\nc"\r\nd,e')).toEqual([["a", 'b "q"\nc'], ["d", "e"]]));
});

describe("tab", () => {
  const { orders, period } = parseTab("Sheet4", grid)!;
  it("keeps only real orders and names the month from dates", () => { expect(orders.map((o) => o.orderId)).toEqual(["A-1", "A-2", "A-3"]); expect(period.label).toBe("Nov 2026"); });
  it("totals", () => { const t = totals(orders); expect([t.sales, t.cost, t.profit, t.losses]).toEqual([22, 11.5, 10.5, 1]); });
  it("subtracts fees but not the typed profit", () => expect(settlement(period, orders)!.net).toBe(-9.5));
  it("follows columns when they move", () => {
    const moved = parseTab("x", grid.map((r) => ["extra", ...r]))!;
    expect(totals(moved.orders).profit).toBe(10.5);
  });
  it("counts each order in the month of its own date", () => {
    const g = [HEAD, row("29 Sep 2026", "Cup", "B-1", 5, 3), row("", "Cup", "B-2", 5, 3), row("30 Sep 2026", "Cup", "B-3", 5, 3), row("", "Cup", "B-4", 5, 3),
      row("1 Oct 2026", "Cup", "B-5", 5, 3, { 17: "Ebay membership", 18: "1" }), row("2 Oct 2026", "Cup", "B-6", 5, 3), row("2 Oct 2025", "Cup", "B-7", 5, 3), row("3 Oct 2026", "Cup", "B-8", 5, 3)];
    const d = parseWorkbook([{ name: "Oct", grid: g }, { name: "Sheet4", grid }], "public-link");
    expect(d.periods.map((p) => [p.label, p.tabs, d.orders.filter((o) => o.period === p.id).length])).toEqual([["Sep 2026", ["Oct"], 3], ["Oct 2026", ["Oct"], 5], ["Nov 2026", ["Sheet4"], 3]]);
    expect(settlement(d.periods[0], d.orders)).toBeNull();
    expect(settlement(d.periods[1], d.orders)!.net).toBe(9);
  });
  it("finds the postcode, not a street or phone number", () => {
    expect(postcodeOf({ address: "1234 High St, Parramatta NSW 2150, +61 400 555 666", state: "NSW" })).toBe("2150");
    expect(postcodeOf({ address: "Unit 2, Darwin NT 0800 ph 0400 1234", state: "NT" })).toBe("0800");
    expect(postcodeOf({ address: "No code here", state: "VIC" })).toBe("");
  });
  it("tells what to do with each product", () => {
    const g = [HEAD, ...([["Good", 10, 5], ["Good", 10, 5], ["Thin", 10, 9], ["Thin", 10, 9], ["New", 10, 5], ["Weak", 10, 9], ["Loss", 5, 9], ["Loss", 5, 9], ["Blank", 5, ""]] as const).map(([n, s, c], i) => row("1 Nov 2026", n, `C-${i}`, s, c))];
    expect(Object.fromEntries(products(parseTab("v", g)!.orders).map((p) => [p.name, verdict(p)]))).toEqual({ Good: "sell", Thin: "raise", New: "test", Weak: "fix", Loss: "fix", Blank: null });
  });
  it("ignores tabs without orders", () => expect(parseTab("Guide", [["Status", "x"]])).toBeNull());
  it("projects only unfinished months", () => {
    const many = orders.map((o, i) => ({ ...o, date: `2026-11-${10 + i}` }));
    expect(projection(period, many, "2026-11-13")!.projected).toBeCloseTo((10.5 / 12) * 30);
    expect(projection(period, many, "2026-12-05")).toBeNull();
    expect(projection(period, many, "2026-11-28")).toBeNull(); // entries stopped
  });
});

describe("AI input", () => {
  const d = parseWorkbook([{ name: "n", grid }], "public-link");
  it("never contains customer details", () => {
    const sent = JSON.stringify([aiContext(d, "2026-12-30"), queryOrders(d, { limit: 40 }), insights(d.orders, d.periods[0], d.orders, "2026-12-30")].slice(0, 2));
    for (const secret of ["Pat", "pat123", "Test St", "400 000"]) expect(sent).not.toContain(secret);
  });
  it("filters", () => { expect(queryOrders(d, { product: "belt", losses_only: true }).totals!.orders).toBe(1); expect(queryOrders(d, { month: "Jan 2020" }).error).toBeTruthy(); });
});
