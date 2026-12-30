import { expect, test } from "vitest";
import { profitOf } from "../src/portfolio/profit";
test("matches the worked example in the course document", () => {
  const p = profitOf({ price: 40, postage: 3, cost: 16, delivery: 3, ads: 0.03 });
  expect(p.net).toBe(14.62);
  expect(p.goods + p.fees + p.advert + p.returns + p.net).toBeCloseTo(43, 2);
});
test("can show a loss", () => expect(profitOf({ price: 12, postage: 0, cost: 11, delivery: 2, ads: 0.05 }).net).toBeLessThan(0));
