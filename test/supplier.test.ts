import { describe, expect, it } from "vitest";
import { photoTokens } from "../shared/parse";
import { borrowed, linkKind, listings, supplierOrders, trackingNumbers } from "../shared/supplier";
import type { Order } from "../shared/types";

const o = (x: Partial<Order>) => ({ title: "Belt", supplierLink: "", supplierItem: "", supplierOrderId: "", tracking: "", cost: 2, qty: 1, date: "2026-11-01", row: 1, ...x }) as Order;
const item = (id: string, x: Partial<Order> = {}) => o({ supplierLink: `https://www.aliexpress.com/item/${id}.html`, supplierItem: id, ...x });

describe("pictures", () => {
  it("matches each picture to its order, counting repeated order IDs and rows without one", () => {
    const img = (t: string) => `<td><img src="https://docs.google.com/sheets-images-rt/${t}=w97-h96"></td>`;
    expect(photoTokens(`<table><tr><td>Date</td></tr><tr>${img("aaa")}<td>01-00000-00001</td></tr><tr><td>01-00000-00001</td></tr><tr>${img("b_-c")}<td>01-00000-00001</td></tr></table>`))
      .toEqual({ "01-00000-00001#1": "aaa", "01-00000-00001#3": "b_-c" });
  });
});
describe("supplier", () => {
  it("knows a product page from an image search", () => {
    expect(linkKind(item("100"))).toBe("item");
    expect(linkKind(o({ supplierLink: "https://www.aliexpress.com/w/wholesale-.html?isNewImageSearch=y" }))).toBe("search");
    expect(linkKind(o({ supplierLink: "https://s.click.aliexpress.com/e/_abc" }))).toBe("share");
    expect(linkKind(o({}))).toBe("none");
  });
  it("works out cost per unit for each listing", () => {
    const [a] = listings([item("100", { cost: 6, qty: 2 }), item("100", { cost: 5, date: "2026-11-09" }), item("200")]);
    expect(a).toMatchObject({ id: "100", times: 2, low: 3, avg: 4, last: 5, lastDate: "2026-11-09" });
  });
  it("splits cells holding two numbers and ignores notes", () => {
    expect(supplierOrders(o({ supplierOrderId: "8215218710597467, 8215218710597468" })).map((x) => x.id)).toHaveLength(2);
    expect(supplierOrders(o({ supplierOrderId: "-------------------" }))).toEqual([]);
    expect(trackingNumbers(o({ tracking: "self pick" }))).toEqual([]);
    expect(trackingNumbers(o({ tracking: "36XYZ000000001\n36XYZ000000002" }))).toHaveLength(2);
  });
  it("suggests the newest known listing of the same product", () => {
    const all = [item("1", { date: "2026-10-01" }), item("2", { date: "2026-10-09" }), o({ title: "Other" })];
    expect(borrowed(o({ title: "belt" }), all)?.supplierItem).toBe("2");
    expect(borrowed(item("9"), all)).toBeUndefined();
  });
});
