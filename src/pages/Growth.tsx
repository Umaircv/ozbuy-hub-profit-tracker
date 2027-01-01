import { ArrowUpRight, ChartNoAxesColumn, CircleDollarSign, ClipboardList, MessagesSquare, Search, TrendingUp, UserPlus, Users, type LucideIcon } from "lucide-react";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { aud, pct, plural, products, verdict } from "../../shared/analytics";
import { Card, Empty } from "../components/ui";
import { Photo } from "../photos";
import { LOGOS, SOCIAL_PATHS } from "../portfolio/logos";
import type { View } from "./ctx";

/** Two sections that are laid out now and connected later. They show no made-up numbers: a dash means "not connected". */

const BRANDS = {
  facebook: SOCIAL_PATHS.facebook,
  instagram: SOCIAL_PATHS.instagram,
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
