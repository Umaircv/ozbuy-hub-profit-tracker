import { AlertTriangle, ArrowDownRight, ArrowUpRight, CircleAlert, CircleCheck, Clock3, Lightbulb, PackageCheck, PackageX, RotateCcw, Truck, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { STAGES, aud, niceDate, type Insight, type Tone } from "../../shared/analytics";
import type { Order, Stage } from "../../shared/types";
import { Photo } from "../photos";

/** A number that counts up to its value, and from the old value to the new one when the sheet changes. */
export function Count({ value, format }: { value: number; format(n: number): string }) {
  const [now, setNow] = useState(() => (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches ? value : 0));
  const at = useRef(now);
  useEffect(() => {
    const from = at.current, start = performance.now();
    if (from === value) return;
    const put = (n: number) => { at.current = n; setNow(n); };
    if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return put(value);
    let id = 0;
    const step = (t: number) => { const k = Math.min(1, Math.max(0, (t - start) / 750)); put(k === 1 ? value : from + (value - from) * (1 - (1 - k) ** 4)); if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return <><span aria-hidden>{format(now)}</span><span className="sr-only">{format(value)}</span></>;
}

/** Marks a card once it is on screen, so its chart draws itself when you reach it. */
function useSeen() {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -60px" });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

export function Card({ title, note, right, children, className = "" }: { title?: ReactNode; note?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  const [ref, seen] = useSeen();
  return (
    <section ref={ref} className={`card ${seen ? "seen" : ""} ${className}`}>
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

interface InsightProps { i: Insight; onOpen(i: Insight): void; onAsk?(i: Insight): void; photo?: ReactNode }
const Open = ({ i, onOpen }: InsightProps) => (i.keys.length > 0 ? <button className="link" onClick={() => onOpen(i)}>{i.keys.length === 1 ? "See the order" : `See ${i.keys.length} orders`}</button> : null);

export function InsightCard({ photo, ...p }: InsightProps) {
  const { i, onAsk } = p;
  return (
    <article className={`insight i-${i.tone}`}>
      <div className="insight-title">{photo}<div><span className="area">{i.area}</span><h3>{i.title}</h3></div></div>
      <p>{i.detail}</p>
      <p className="do">{i.action}</p>
      <footer>
        {i.impact !== null && <span className="impact"><b>{aud(i.impact)}</b> {i.impactNote}</span>}
        <span className="grow" />
        {onAsk && <button className="link" onClick={() => onAsk(i)}>Ask AI</button>}
        <Open {...p} />
      </footer>
    </article>
  );
}

/** One finding on one line, for the long tail of things to check. */
export function InsightRow(p: InsightProps) {
  const { i, onAsk } = p;
  return (
    <li className="i-row">
      <span className="area">{i.area}</span>
      <div><h3>{i.title}</h3><p>{i.detail}</p></div>
      <p className="do">{i.action}</p>
      <span className="i-acts">{i.impact !== null && <span className="i-sum" title={i.impactNote}><b>{aud(i.impact)}</b> {i.impactNote}</span>}{onAsk && <button className="link" onClick={() => onAsk(i)}>Ask AI</button>}<Open {...p} /></span>
    </li>
  );
}

/** Side panel with focus handling and Escape to close. With `menu` it stays a side panel on phones too, and a swipe to the right closes it. */
export function Drawer({ label, onClose, children, wide, menu }: { label: string; onClose(): void; children: ReactNode; wide?: boolean; menu?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const drag = useRef<number | null>(null);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    root.dataset.sheets = String(Number(root.dataset.sheets ?? 0) + 1); // stops the page behind from scrolling
    // Android's back button or gesture closes the panel instead of leaving the app.
    const Watcher = (window as { CloseWatcher?: new () => { onclose: (() => void) | null; destroy(): void } }).CloseWatcher;
    const back = Watcher ? new Watcher() : null;
    if (back) back.onclose = () => close.current();
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !back) close.current();
      if (e.key !== "Tab" || !ref.current) return;
      const f = [...ref.current.querySelectorAll<HTMLElement>("button:not(:disabled),a[href],input,textarea,select")];
      if (!f.length) return;
      const [a, z] = [f[0], f[f.length - 1]];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === ref.current)) { z.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); back?.destroy(); const n = Number(root.dataset.sheets) - 1; if (n > 0) root.dataset.sheets = String(n); else delete root.dataset.sheets; before?.focus?.(); };
  }, []);
  const move = (y: number) => { if (drag.current !== null && ref.current) ref.current.style.transform = `translateY(${Math.max(0, y - drag.current)}px)`; };
  const drop = (y: number) => { const far = drag.current !== null && y - drag.current > 90; drag.current = null; if (far) onClose(); else if (ref.current) ref.current.style.transform = ""; };
  const from = useRef<[number, number] | null>(null);
  const slide = (x: number, y: number) => { const f = from.current; return f && x - f[0] > 12 && x - f[0] > Math.abs(y - f[1]) * 1.5 ? x - f[0] : 0; };
  const letGo = (x: number, y: number) => { const d = slide(x, y); from.current = null; if (d > 80) onClose(); else if (ref.current) ref.current.style.transform = ""; };
  const swipe = menu ? {
    onTouchStart: (e: TouchEvent) => { from.current = [e.touches[0].clientX, e.touches[0].clientY]; },
    onTouchMove: (e: TouchEvent) => { const d = slide(e.touches[0].clientX, e.touches[0].clientY); if (ref.current) ref.current.style.transform = d ? `translateX(${d}px)` : ""; },
    onTouchEnd: (e: TouchEvent) => letGo(e.changedTouches[0].clientX, e.changedTouches[0].clientY), onTouchCancel: () => letGo(-1, 0),
  } : {};
  return (
    <div className={`scrim ${menu ? "soft" : ""}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div {...swipe} className={`drawer ${wide ? "wide" : ""} ${menu ? "m-menu" : ""}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>
        {!menu && <div className="grab" aria-hidden onTouchStart={(e) => { drag.current = e.touches[0].clientY; }} onTouchMove={(e) => move(e.touches[0].clientY)} onTouchEnd={(e) => drop(e.changedTouches[0].clientY)} onTouchCancel={() => drop(0)} />}
        <button className="icon-btn drawer-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
        {children}
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><h3>{title}</h3>{children && <p>{children}</p>}</div>;
}

/** Orders as tappable rows with a picture. The whole Orders page looks like this on phones. */
export function OrderList({ orders, changed, onOpen, side }: { orders: Order[]; changed: Set<string>; onOpen(o: Order): void; side?(o: Order): ReactNode }) {
  return (
    <ul className="olist">{orders.map((o) => (
      <li key={o.key}><button className={changed.has(o.key) ? "flash" : ""} onClick={() => onOpen(o)}>
        <Photo o={o} />
        <span className="o-main"><span className="o-title">{o.title || "Untitled product"}</span><span className="o-meta"><StagePill stage={o.stage} /><span>{o.date ? niceDate(o.date) : "No date"}{o.state !== "Unknown" && `, ${o.state}`}</span></span></span>
        <span className="o-side">{side ? side(o) : <><b className={o.profit < 0 ? "neg" : ""}>{aud(o.profit)}</b><small>{o.sale === null ? "No price" : `of ${aud(o.sale)}`}</small></>}</span>
      </button></li>))}</ul>
  );
}
