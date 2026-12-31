export interface Sale { price: number; postage: number; cost: number; delivery: number; ads: number } // ads is a rate, 0.03 = 3%
export type Market = "us" | "uk" | "au";
const RETURNS = 0.03;
/** Common eBay fees for most categories, checked December 2026. `tax` is charged on top of the fees; Australian fees already include GST. */
export const FEES = {
  uk: { sign: "£", rate: 0.119, regulatory: 0.0035, small: 0.3, large: 0.4, tax: 0.2 },
  us: { sign: "$", rate: 0.136, regulatory: 0, small: 0.3, large: 0.4, tax: 0 },
  au: { sign: "A$", rate: 0.134, regulatory: 0, small: 0.3, large: 0.3, tax: 0 },
} as const;
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
/** Every cost that comes out of one eBay sale. The UK figures follow the course's worked example. */
export function profitOf({ price, postage, cost, delivery, ads }: Sale, market: Market = "uk") {
  const f = FEES[market], total = price + postage, final = r2(total * f.rate), order = total > 10 ? f.large : f.small, reg = r2(total * f.regulatory), tax = r2((final + order + reg) * f.tax);
  const goods = r2(cost + delivery), fees = r2(final + order + reg + tax), advert = r2(total * ads), returns = r2(total * RETURNS);
  return { total, goods, fees, advert, returns, net: r2(total - goods - fees - advert - returns) };
}
