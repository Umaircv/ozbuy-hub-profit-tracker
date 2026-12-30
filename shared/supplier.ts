import type { Order } from "./types";

export type LinkKind = "item" | "share" | "search" | "other" | "none";
export function linkKind(o: Order): LinkKind {
  if (!o.supplierLink) return "none";
  if (o.supplierItem) return "item";
  if (/isNewImageSearch|\/w\/wholesale/.test(o.supplierLink)) return "search";
  return /s\.click\.aliexpress|a\.aliexpress/.test(o.supplierLink) ? "share" : "other";
}
export const LINK_NAME: Record<LinkKind, string> = { item: "Product page", share: "Share link", search: "Image search", other: "Web link", none: "No link" };
export const supplierName = (o: Order) => {
  if (!o.supplierLink) return "Supplier not entered";
  const host = new URL(o.supplierLink).hostname;
  return /aliexpress/.test(host) ? "AliExpress" : host.replace(/^www\./, "");
};
export const listingId = (o: Order) => (linkKind(o) === "search" ? "" : o.supplierItem || o.supplierLink);

export interface Listing { id: string; order: Order; times: number; low: number | null; avg: number | null; last: number | null; lastDate: string }
/** What each supplier listing has cost per unit across the given orders, most used first. */
export function listings(os: Order[]): Listing[] {
  const by = new Map<string, Order[]>();
  for (const o of os) { const id = listingId(o); if (id) by.set(id, [...(by.get(id) ?? []), o]); }
  return [...by].map(([id, l]) => {
    const sorted = [...l].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") || a.row - b.row);
    const costs = sorted.filter((o) => o.cost).map((o) => o.cost! / (o.qty || 1));
    return {
      id, order: sorted[sorted.length - 1], times: l.length, low: costs.length ? Math.min(...costs) : null,
      avg: costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : null, last: costs[costs.length - 1] ?? null, lastDate: sorted[sorted.length - 1].date ?? "",
    };
  }).sort((a, b) => b.times - a.times);
}

/** A cell can hold two order IDs when a parcel was split. */
export const supplierOrders = (o: Order) => [...new Set(o.supplierOrderId.match(/\d{14,20}/g) ?? [])].map((id) => ({ id, url: /aliexpress/.test(o.supplierLink) || !o.supplierLink ? `https://www.aliexpress.com/p/order/detail.html?orderId=${id}` : "" }));
export const trackingNumbers = (o: Order) => o.tracking.split(/[\s,;]+/).filter((t) => /^(?=.*\d{5})[A-Z0-9]{8,40}$/i.test(t));
export const ebayUrl = (o: Order) => { const id = o.orderId.match(/\d{2}-\d{5}-\d{5}/)?.[0]; return id ? `https://www.ebay.com.au/mesh/ord/details?orderid=${id}` : ""; };
/** For an order with no product link: the newest order of the same product that has one. */
export const borrowed = (o: Order, all: Order[]) => (listingId(o) ? undefined : all.filter((x) => x.title.toLowerCase() === o.title.toLowerCase() && listingId(x)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))[0]);
