import { AlertTriangle, ArrowDownRight, ArrowUpRight, CircleAlert, CircleCheck, Clock3, Lightbulb, PackageCheck, PackageX, RotateCcw, Truck, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { STAGES, aud, type Insight, type Tone } from "../../shared/analytics";
import type { Order, Stage } from "../../shared/types";

export function Card({ title, note, right, children, className = "" }: { title?: ReactNode; note?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || right) && <header className="card-head"><div>{title && <h2>{title}</h2>}{note && <p>{note}</p>}</div>{right}</header>}
      {children}
    </section>
  );
}

export function Delta({ value, unit, good = "up", against }: { value: number | null; unit: "%" | "pts"; good?: "up" | "none"; against: string }) {
  if (value === null || !Number.isFinite(value)) return null;
  const up = value >= 0, Icon = up ? ArrowUpRight : ArrowDownRight;
  return <span className={`delta ${good === "none" ? "" : up ? "good" : "bad"}`}><Icon size={14} aria-hidden />{up ? "+" : "−"}{Math.abs(value).toFixed(unit === "pts" ? 1 : 0)}{unit === "%" ? "%" : " pts"}<span className="muted"> {against}</span></span>;
}

const STAGE_ICON: Record<Stage, typeof Truck> = { to_order: CircleAlert, placed: Clock3, transit: Truck, delivered: PackageCheck, refunded: RotateCcw, cancelled: PackageX };
export function StagePill({ stage }: { stage: Stage }) {
  const Icon = STAGE_ICON[stage];
  return <span className={`pill s-${stage}`}><Icon size={13} aria-hidden />{STAGES[stage]}</span>;
}

const TONE: Record<Tone, [typeof Truck, string]> = { critical: [CircleAlert, "Fix now"], warning: [AlertTriangle, "Check"], opportunity: [Lightbulb, "Opportunity"], positive: [CircleCheck, "Going well"] };
export function ToneTag({ tone }: { tone: Tone }) {
  const [Icon, label] = TONE[tone];
  return <span className={`tone t-${tone}`}><Icon size={14} aria-hidden />{label}</span>;
}

export function InsightCard({ i, onOpen, onAsk }: { i: Insight; onOpen(i: Insight): void; onAsk?(i: Insight): void }) {
  return (
    <article className="insight">
      <div className="insight-top"><ToneTag tone={i.tone} /><span className="muted">{i.area}</span></div>
      <h3>{i.title}</h3>
      <p>{i.detail}</p>
      <p className="do">{i.action}</p>
      <footer>
        {i.impact !== null && <span className="impact"><b>{aud(i.impact)}</b> {i.impactNote}</span>}
        <span className="grow" />
        {onAsk && <button className="link" onClick={() => onAsk(i)}>Ask AI</button>}
        {i.keys.length > 0 && <button className="link" onClick={() => onOpen(i)}>{i.keys.length === 1 ? "See the order" : `See ${i.keys.length} orders`}</button>}
      </footer>
    </article>
  );
}

/** Side panel with focus handling and Escape to close. */
export function Drawer({ label, onClose, children, wide }: { label: string; onClose(): void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab" || !ref.current) return;
      const f = [...ref.current.querySelectorAll<HTMLElement>("button:not(:disabled),a[href],input,textarea,select")];
      if (!f.length) return;
      const [a, z] = [f[0], f[f.length - 1]];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === ref.current)) { z.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); before?.focus?.(); };
  }, []);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`drawer ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>
        <button className="icon-btn drawer-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
        {children}
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><h3>{title}</h3>{children && <p>{children}</p>}</div>;
}

export function OrderDetail({ o }: { o: Order }) {
  const rows: [string, ReactNode][] = [
    ["Date", o.date ? new Date(o.date + "T00:00:00Z").toLocaleDateString("en-AU", { dateStyle: "full", timeZone: "UTC" }) : "Missing"],
    ["Variant", o.variant || "–"], ["Quantity", o.qty ?? "Not entered"],
    ["Supplier order ID", o.supplierOrderId || "Not entered"], ["Status in sheet", o.status || "Blank"],
    ["Tracking number", o.tracking || "–"], ["Estimated delivery", o.eta || "–"], ["Notes", o.notes || "–"], ["Where", `${o.tab}, row ${o.row}`],
  ];
  return (
    <div className="detail">
      <StagePill stage={o.stage} />
      <h2>{o.title || "Untitled product"}</h2>
      <p className="muted mono">{o.orderId}</p>
      <div className="split3">
        <div><span>eBay price</span><b>{o.sale === null ? "Missing" : aud(o.sale)}</b></div>
        <div><span>Source price</span><b>{o.cost === null ? "Missing" : aud(o.cost)}</b></div>
        <div><span>Profit</span><b className={o.profit < 0 ? "neg" : ""}>{aud(o.profit)}{o.roi !== null && <small> {(o.roi * 100).toFixed(1)}%</small>}</b></div>
      </div>
      <h3>Ship to</h3>
      <address>{o.address || "No address"}</address>
      <h3>Order</h3>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {o.supplierLink && <a className="btn" href={o.supplierLink} target="_blank" rel="noopener noreferrer">Open supplier page</a>}
    </div>
  );
}
