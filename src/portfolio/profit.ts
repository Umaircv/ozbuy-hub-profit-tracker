export interface Sale { price: number; postage: number; cost: number; delivery: number; ads: number } // ads is a rate, 0.03 = 3%
const FEE = 0.119, REGULATORY = 0.0035, VAT = 0.2, RETURNS = 0.03;
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
/** The course's eBay UK example: every cost that comes out of one sale, in pounds. */
export function profitOf({ price, postage, cost, delivery, ads }: Sale) {
  const total = price + postage, final = r2(total * FEE), order = total > 10 ? 0.4 : 0.3, reg = r2(total * REGULATORY), vat = r2((final + order + reg) * VAT);
  const goods = r2(cost + delivery), fees = r2(final + order + reg + vat), advert = r2(total * ads), returns = r2(total * RETURNS);
  return { total, goods, fees, advert, returns, net: r2(total - goods - fees - advert - returns) };
}
