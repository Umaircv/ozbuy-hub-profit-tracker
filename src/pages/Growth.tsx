import { ArrowUpRight, ChartNoAxesColumn, CircleDollarSign, ClipboardList, MessagesSquare, Search, TrendingUp, UserPlus, Users, type LucideIcon } from "lucide-react";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { aud, pct, plural, products, verdict } from "../../shared/analytics";
import { Card, Empty } from "../components/ui";
import { Photo } from "../photos";
import { LOGOS } from "../portfolio/logos";
import type { View } from "./ctx";

/** Two sections that are laid out now and connected later. They show no made-up numbers: a dash means "not connected". */

const BRANDS = {
  facebook: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
  instagram: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
  alibaba: "M14.391 16.22c-.963.044-.865-.459-.302-1.234 1.32-1.768 3.82-4.236 3.906-5.982.151-2.283-2.143-3.026-4.501-3.004-1.645.022-3.344.492-4.501.906C5 8.315 2.489 10.576.909 13.076-.768 15.554-.216 17.923 3.322 18c2.716-.109 4.48-.862 6.32-1.802.01 0-5.086 1.453-6.958.383l-.008-.002c-.193-.11-.404-.264-.457-.683-.012-.885 1.46-1.802 2.283-2.097v-1.533a5.374 5.374 0 0 0 1.955.366 5.378 5.378 0 0 0 3.472-1.265c.037.13.056.278.044.447h.371c.048-.394-.172-.706-.172-.706-.333-.529-.915-.52-.915-.52s.315.137.529.466a4.953 4.953 0 0 1-4.665.932l1.21-1.2-.336-.874c2.435-.852 4.48-1.507 7.812-2.085l-.746-.624.389-.24c2.01.568 3.325.985 3.253 2.051a2.672 2.672 0 0 1-.202.611c-.584 1.158-2.326 3.09-3.029 3.898-.465.535-.92 1.06-1.245 1.562-.335.503-.54.971-.551 1.42.043 3.504 10.334-1.64 12.324-3.003-2.943 1.266-6.113 2.489-9.609 2.718Z",
};
const Logo = ({ id }: { id: keyof typeof BRANDS }) => <i className={`g-logo ${id}`} aria-hidden><svg viewBox="0 0 24 24"><path fill="currentColor" d={BRANDS[id]} /></svg></i>;
const Ebay = () => <i className="g-logo" aria-hidden><svg viewBox={LOGOS.ebay.box}>{LOGOS.ebay.paths.map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}</svg></i>;
const Later = ({ children }: { children: ReactNode }) => <span className="g-later">{children}</span>;
const Tile = ({ Icon, color }: { Icon: LucideIcon; color: string }) => <i className="tile" aria-hidden style={{ "--t": color } as CSSProperties}><Icon size={17} /></i>;

function Steps({ items }: { items: [string, string][] }) {
  return <ol className="g-steps">{items.map(([t, d], i) => <li key={t}><b aria-hidden>{i + 1}</b><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>;
}

const SOCIAL = [["facebook", "Facebook", "Page posts, followers and Messenger"], ["instagram", "Instagram", "Posts, reels, followers and direct messages"]] as const;
const PANELS: [string, string, LucideIcon, string, string[]][] = [
  ["Posts", "Which posts bring people in", ChartNoAxesColumn, "#2f7df6", ["Reach", "Likes and comments", "Shares and saves", "Best time to post"]],
  ["Audience", "Who follows you", Users, "#8a5cf0", ["Followers", "New this month", "Top cities", "Age groups"]],
  ["Messages", "Facebook and Instagram in one inbox", MessagesSquare, "#12a070", ["Waiting for a reply", "Usual reply time", "Answered today", "Messages this week"]],
  ["Leads", "From first message to customer", UserPlus, "#f2872c", ["New", "Talking", "Became a customer", "Lost"]],
];

export function Leads() {
  return (
    <>
      <div className="grid-1-1 g-pair">{SOCIAL.map(([id, name, what]) => (
        <section className="card g-account" key={id}><Logo id={id} /><div><h2>{name}</h2><p>{what}</p></div><Later>Not connected</Later></section>))}</div>
      <div className="g-panels">{PANELS.map(([title, note, Icon, color, rows]) => (
        <Card key={title} title={<span className="g-title"><Tile Icon={Icon} color={color} />{title}</span>} note={note}>
          <dl className="g-rows">{rows.map((r) => <div key={r}><dt>{r}</dt><dd aria-label="Not connected">–</dd></div>)}</dl>
        </Card>))}</div>
      <Card title="What we need to connect" note="Get these ready, and the numbers above fill in from your own accounts.">
        <Steps items={[["A professional Instagram account", "Business or creator, linked to your Facebook Page."], ["Admin access to the Facebook Page", "The person who connects it must be able to manage the Page."], ["A Meta developer app", "It gives this dashboard permission to read posts and messages. Meta may ask to review it first."]]} />
      </Card>
    </>
  );
}

/** Marketplace searches work best with the first few plain words of a listing title. */
const words = (title: string) => title.replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter(Boolean).slice(0, 6).join(" ");
const alibaba = (t: string) => `https://www.alibaba.com/trade/search?SearchText=${encodeURIComponent(words(t))}`;
const sold = (t: string) => `https://www.ebay.com.au/sch/i.html?_nkw=${encodeURIComponent(words(t))}&LH_Sold=1&LH_Complete=1`;
const out = { target: "_blank", rel: "noopener noreferrer" };
const IDEA = [["Sells for on eBay", CircleDollarSign], ["Buy price on Alibaba", Search], ["Profit after fees and delivery", TrendingUp], ["Demand and competition", ChartNoAxesColumn]] as const;

export function Dropshipping(v: View) {
  const best = useMemo(() => products(v.orders).filter((p) => verdict(p) === "sell").sort((a, b) => b.profit - a.profit).slice(0, 6), [v.orders]);
  const first = useMemo(() => new Map(v.orders.map((o) => [o.key, o])), [v.orders]);
  return (
    <>
      <Card title="Start from what already sells" note={`Your best products, ${v.label}. Compare the Alibaba price with what buyers paid on eBay.`}>
        {best.length ? <ul className="g-best">{best.map((p) => (
          <li key={p.name}><button onClick={() => v.openProduct(p.name)}><Photo o={first.get(p.keys[0])} /><span><b>{p.name}</b><small>{plural(p.orders, "order")}, {aud(p.profit)} profit, {pct(p.roi, 0)} ROI</small></span></button>
            <div><a href={alibaba(p.name)} {...out} aria-label={`Find ${p.name} on Alibaba`}><Logo id="alibaba" />Alibaba<ArrowUpRight size={15} aria-hidden /></a><a href={sold(p.name)} {...out} aria-label={`See sold ${p.name} on eBay`}><Ebay />eBay sold<ArrowUpRight size={15} aria-hidden /></a></div></li>))}</ul>
          : <Empty title="No strong sellers in this view">Choose another month, or All, at the top.</Empty>}
      </Card>
      <div className="grid-1-1">
        <Card title="AI product ideas" note="Trending products to buy on Alibaba and sell on eBay." right={<Later>Coming later</Later>}>
          <dl className="g-rows">{IDEA.map(([name, Icon]) => <div key={name}><dt><Icon size={16} aria-hidden />{name}</dt><dd aria-label="Not connected">–</dd></div>)}</dl>
          <p className="g-note"><ClipboardList size={16} aria-hidden />Each idea will come with these four answers, so you can decide before you spend.</p>
        </Card>
        <Card title="How it will work">
          <Steps items={[["Spot a trend", "AI looks for products that are starting to sell fast."], ["Find a supplier", "It matches the product on Alibaba, with price and minimum order."], ["Check the profit", "Fees, delivery and returns come off before it suggests anything."], ["You decide", "Nothing is bought or listed without your approval."]]} />
        </Card>
      </div>
    </>
  );
}
