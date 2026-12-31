import { expect, test } from "vitest";
import { profitOf } from "../src/portfolio/profit";
test("matches the worked example in the course document", () => {
  const p = profitOf({ price: 40, postage: 3, cost: 16, delivery: 3, ads: 0.03 });
  expect(p.net).toBe(14.62);
  expect(p.goods + p.fees + p.advert + p.returns + p.net).toBeCloseTo(43, 2);
});
test("can show a loss", () => expect(profitOf({ price: 12, postage: 0, cost: 11, delivery: 2, ads: 0.05 }).net).toBeLessThan(0));
test("uses each country's own fees", () => {
  const sale = { price: 40, postage: 3, cost: 16, delivery: 3, ads: 0 };
  expect(profitOf(sale, "us").fees).toBe(6.25); // 13.6% of 43 + 0.40
  expect(profitOf(sale, "au").fees).toBe(6.06); // 13.4% of 43 + 0.30
  expect(profitOf({ ...sale, price: 7 }, "us").fees).toBe(1.66); // 0.30 up to 10
});
