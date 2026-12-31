import { expect, test } from "vitest";
import { checkLogin, configured, sessionCookie, signedIn } from "../worker/auth";
import type { Env } from "../worker/env";

const env = (users: string | undefined, secret: string | undefined = "s".repeat(40)) => ({ DASHBOARD_USERS: users, SESSION_SECRET: secret }) as unknown as Env;
const two = env('{"Ann":"one-pass","Bob Lee":"two-pass"}');
const visit = (cookie: string) => new Request("https://x.test/", { headers: { cookie: `a=1; ${cookie.split(";")[0]}` } });

test("each person signs in with their own password only", async () => {
  expect(await checkLogin(two, "Ann", "one-pass")).toBe("Ann");
  expect(await checkLogin(two, "  bob LEE ", "two-pass")).toBe("Bob Lee");
  for (const [n, p] of [["Ann", "two-pass"], ["Ann", ""], ["Ann", "ONE-PASS"], ["Eve", ""], ["Eve", "one-pass"], ["", ""], ["constructor", ""], ["__proto__", ""]]) expect(await checkLogin(two, n, p)).toBeNull();
});

test("a session belongs to one person and ends when their password changes or they are removed", async () => {
  const c = await sessionCookie(two, "Bob Lee", true);
  expect(await signedIn(two, visit(c))).toBe("Bob Lee");
  expect(await signedIn(two, visit(c.replace("Bob%20Lee", "Ann")))).toBeNull();
  expect(await signedIn(env('{"Ann":"new","Bob Lee":"two-pass"}'), visit(c))).toBe("Bob Lee");
  expect(await signedIn(env('{"Ann":"one-pass","Bob Lee":"new"}'), visit(c))).toBeNull();
  expect(await signedIn(env('{"Ann":"one-pass"}'), visit(c))).toBeNull();
  expect(await signedIn(two, visit("ozbuy_session=%E0/9999999999/ab"))).toBeNull();
  expect(await signedIn(two, visit("ozbuy_session=9999999999.abcdef"))).toBeNull();
});

test("missing or broken settings let nobody in", async () => {
  for (const e of [env(undefined), env(""), env("not json"), env("[]"), env("{}"), env('{"Ann":""}'), env("null"), env('{"Ann":"x"}', "")]) {
    expect(configured(e)).toBe(false);
    expect(await signedIn(e, visit("ozbuy_session=Ann/9999999999/ab"))).toBeNull();
  }
});
