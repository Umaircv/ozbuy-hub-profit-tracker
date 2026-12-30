import { Check, Copy, ExternalLink, Images, Link2Off, ReceiptText, Truck } from "lucide-react";
import { useState, type PointerEvent, type ReactNode } from "react";
import { aud, niceDate, pct, plural, totals } from "../../shared/analytics";
import { LINK_NAME, borrowed, ebayUrl, linkKind, listingId, listings, supplierName, supplierOrders, trackingNumbers } from "../../shared/supplier";
import type { Order } from "../../shared/types";
import { Photo } from "../photos";
import { StagePill } from "./ui";

export function CopyButton({ text, what }: { text: string; what: string }) {
  const [done, setDone] = useState(false);
  return <button className="copy" aria-label={done ? "Copied" : `Copy ${what}`} title={`Copy ${what}`} onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* not allowed here */ } }}>{done ? <Check size={15} /> : <Copy size={15} />}</button>;
}

/** The product picture, which leans towards the mouse on computers. */
function Stage({ o }: { o: Order | undefined }) {
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 22}deg`);
    e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - b.top) / b.height) * 22}deg`);
  };
  return <div className="stage" onPointerMove={lean} onPointerLeave={(e) => { e.currentTarget.style.removeProperty("--rx"); e.currentTarget.style.removeProperty("--ry"); }}><Photo o={o} size={800} /></div>;
}

const Out = ({ href, icon, children, main }: { href: string; icon: ReactNode; children: ReactNode; main?: boolean }) => <a className={main ? "btn" : "btn soft"} href={href} target="_blank" rel="noopener noreferrer">{icon}{children}</a>;
const Facts = ({ rows }: { rows: [string, ReactNode][] }) => <div className="facts">{rows.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>;
const each = (n: number | null) => (n === null ? "–" : aud(n));

function Supplier({ o, all }: { o: Order; all: Order[] }) {
  const kind = linkKind(o), id = listingId(o), l = id ? listings(all.filter((x) => listingId(x) === id))[0] : undefined;
  const placed = supplierOrders(o).filter((x) => x.url), track = trackingNumbers(o), other = borrowed(o, all);
  return (
    <section className="supplier">
      <header>
        <Photo o={o} />
        <div><b>{supplierName(o)}</b><span className={kind === "search" || kind === "none" ? "gap" : "muted"}>{LINK_NAME[kind]}{o.supplierItem && <> · <span className="mono">{o.supplierItem}</span></>}</span></div>
        {o.supplierLink && <CopyButton text={o.supplierLink} what="supplier link" />}
      </header>
      {kind === "search" && <p className="small muted">This link opens image search results, not the product you bought. Paste the product's own link in the sheet to track its price.</p>}
      {kind === "none" && <p className="small muted">Add the link in the sheet's Supplier Link column and it will show here.</p>}
      {other && <p className="hint">You bought this product from another listing on {other.date ? niceDate(other.date) : "another day"} for {each(other.cost)}. <a href={other.supplierLink} target="_blank" rel="noopener noreferrer">Open that listing</a></p>}
      {l && <Facts rows={[["Bought", plural(l.times, "time")], ["Last cost each", each(l.last)], ["Lowest each", each(l.low)], ["Average each", each(l.avg)]]} />}
      <dl><div><dt>Supplier order ID</dt><dd>{o.supplierOrderId ? <>{o.supplierOrderId}<CopyButton text={o.supplierOrderId} what="supplier order ID" /></> : <span className="gap">Not entered</span>}</dd></div></dl>
      <div className="actions">
        {o.supplierLink && <Out main href={o.supplierLink} icon={kind === "search" ? <Images size={16} /> : <ExternalLink size={16} />}>{kind === "search" ? "Open image search" : "Open supplier page"}</Out>}
        {placed.map((x, i) => <Out key={x.id} href={x.url} icon={<ReceiptText size={16} />}>Supplier order{placed.length > 1 && ` ${i + 1}`}</Out>)}
        {track.length > 0 && <Out href={`https://t.17track.net/en#nums=${track.join(",")}`} icon={<Truck size={16} />}>Track parcel</Out>}
      </div>
    </section>
  );
}

export function OrderDetail({ o, all, onProduct }: { o: Order; all: Order[]; onProduct(name: string): void }) {
  const same = all.filter((x) => x.title.toLowerCase() === o.title.toLowerCase()).length, ebay = ebayUrl(o);
  const rows: [string, ReactNode][] = [
    ["Date", o.date ? new Date(o.date + "T00:00:00Z").toLocaleDateString("en-AU", { dateStyle: "full", timeZone: "UTC" }) : "Missing"],
    ["Variant", o.variant || "–"], ["Quantity", o.qty ?? "Not entered"], ["Status in sheet", o.status || "Blank"],
    ["Tracking number", o.tracking ? <>{o.tracking}<CopyButton text={o.tracking} what="tracking number" /></> : "–"], ["Estimated delivery", o.eta || "–"], ["Notes", o.notes || "–"], ["Where", `${o.tab}, row ${o.row}`],
  ];
  return (
    <div className="detail">
      <Stage o={o} />
      <StagePill stage={o.stage} />
      <h2>{o.title || "Untitled product"}</h2>
      <p className="id-line muted"><span className="mono">{o.orderId}</span><CopyButton text={o.orderId} what="order ID" />{ebay && <a href={ebay} target="_blank" rel="noopener noreferrer">Open on eBay</a>}</p>
      <div className="split3">
        <div><span>eBay price</span><b>{o.sale === null ? "Missing" : aud(o.sale)}</b></div>
        <div><span>Source price</span><b>{o.cost === null ? "Missing" : aud(o.cost)}</b></div>
        <div><span>Profit</span><b className={o.profit < 0 ? "neg" : ""}>{aud(o.profit)}{o.roi !== null && <small> {pct(o.roi)}</small>}</b></div>
      </div>
      <h3>Supplier</h3>
      <Supplier o={o} all={all} />
      <h3>Ship to {o.address && <CopyButton text={o.address} what="address" />}</h3>
      <address>{o.address || "No address"}</address>
      <h3>Order</h3>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {same > 1 && <button className="btn soft wide" onClick={() => onProduct(o.title)}>See this product's {same} orders and costs</button>}
    </div>
  );
}

export function ProductDetail({ name, orders, label, onOrders }: { name: string; orders: Order[]; label: string; onOrders(): void }) {
  const t = totals(orders), ls = listings(orders), units = orders.reduce((a, o) => a + (o.qty ?? 1), 0);
  const searchOnly = orders.filter((o) => linkKind(o) === "search").length;
  return (
    <div className="detail">
      <Stage o={orders[0]} />
      <h2>{name}</h2>
      <p className="muted">{label}</p>
      <div className="split3">
        <div><span>Sales</span><b>{aud(t.sales)}</b></div><div><span>Cost</span><b>{aud(t.cost)}</b></div>
        <div><span>Profit</span><b className={t.profit < 0 ? "neg" : ""}>{aud(t.profit)}<small> {pct(t.roi)}</small></b></div>
      </div>
      <Facts rows={[["Orders", t.orders], ["Units", units], ["Profit per order", aud(t.profit / Math.max(1, t.orders))], ["Sold at a loss", t.losses]]} />
      <h3>{ls.length > 1 ? `Supplier listings (${ls.length})` : "Supplier listing"}</h3>
      {ls.length ? <ul className="listings">{ls.map((l) => (
        <li key={l.id}><Photo o={l.order} /><div><b>{supplierName(l.order)}</b><span className="muted small">{l.order.supplierItem ? <span className="mono">Item {l.order.supplierItem}</span> : LINK_NAME[linkKind(l.order)]}</span>
          <span className="small">Lowest {each(l.low)}, average {each(l.avg)}, last {each(l.last)}</span><span className="muted small">Bought {plural(l.times, "time")}{l.lastDate && `, last on ${niceDate(l.lastDate)}`}</span></div>
          <a className="icon-btn" href={l.order.supplierLink} target="_blank" rel="noopener noreferrer" aria-label="Open supplier page"><ExternalLink size={17} /></a></li>))}</ul>
        : <p className="muted lone"><Link2Off size={16} aria-hidden /> No product link in the sheet for this one.</p>}
      {searchOnly > 0 && <p className="muted small">{plural(searchOnly, "order")} only {searchOnly === 1 ? "has" : "have"} an image search link, so {searchOnly === 1 ? "its" : "their"} listing isn't known.</p>}
      <button className="btn wide" onClick={onOrders}>See {plural(orders.length, "order")}</button>
    </div>
  );
}
