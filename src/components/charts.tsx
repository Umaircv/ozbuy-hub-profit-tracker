import { useEffect, useId, useRef, useState, type ReactNode } from "react";

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function ticks(lo: number, hi: number, n = 4): number[] {
  if (hi === lo) hi = lo + 1;
  const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((x) => x * mag).find((x) => x >= raw)!;
  const out: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.999; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

function Tip({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) {
  const right = x > w / 2;
  return <div className="tip" style={{ top: Math.max(0, y), ...(right ? { right: w - x + 12 } : { left: x + 12 }) }}>{children}</div>;
}

export interface Series { name: string; color: string; values: number[]; area?: boolean }

export function TrendChart({ labels, series, format, height = 260, name }: { labels: string[]; series: Series[]; format(n: number): string; height?: number; name: string }) {
  const [ref, w] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const fade = useId();
  const all = series.flatMap((s) => s.values);
  const ys = ticks(Math.min(0, ...all), Math.max(0, ...all));
  const lo = ys[0], hi = ys[ys.length - 1];
  const L = 46, R = 14, T = 10, B = 26, n = labels.length;
  const X = (i: number) => (n === 1 ? (L + w - R) / 2 : L + (i * (w - L - R)) / (n - 1));
  const Y = (v: number) => T + ((hi - v) / (hi - lo)) * (height - T - B);
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((w - L) / 72))));
  const idx = at === null ? null : Math.min(at, n - 1);
  return (
    <div className="chart" ref={ref} style={{ height }}>
      {w > 0 && n > 0 && (
        <svg width={w} height={height} role="img" aria-label={name} tabIndex={0}
          onPointerMove={(e) => { const x = e.clientX - e.currentTarget.getBoundingClientRect().left; setAt(Math.max(0, Math.min(n - 1, Math.round(((x - L) / Math.max(1, w - L - R)) * (n - 1))))); }}
          onPointerLeave={() => setAt(null)} onFocus={() => setAt(n - 1)} onBlur={() => setAt(null)}
          onKeyDown={(e) => { const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (d) { e.preventDefault(); setAt(Math.max(0, Math.min(n - 1, (idx ?? n - 1) + d))); } }}>
          {ys.map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className={v === 0 ? "axis" : "grid"} /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{v < 0 ? "−" : ""}{format(Math.abs(v))}</text></g>)}
          {labels.map((l, i) => i % every === 0 && <text key={i} x={X(i)} y={height - 6} textAnchor={i === 0 ? "start" : X(i) > w - R - 22 ? "end" : "middle"}>{l}</text>)}
          {idx !== null && <line x1={X(idx)} x2={X(idx)} y1={T} y2={height - B} className="cross" />}
          {series.map((s) => {
            const pts = s.values.map((v, i) => `${X(i)},${Y(v)}`).join(" L");
            return <g key={s.name}>
              {s.area && <><defs><linearGradient id={fade} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.color} stopOpacity=".34" /><stop offset="1" stopColor={s.color} stopOpacity=".03" /></linearGradient></defs><path d={`M${X(0)},${Y(0)} L${pts} L${X(n - 1)},${Y(0)}Z`} fill={`url(#${fade})`} /></>}
              <path d={`M${pts}`} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {(idx !== null || n === 1) && <circle cx={X(idx ?? 0)} cy={Y(s.values[idx ?? 0])} r={5} fill={s.color} className="ring" />}
            </g>;
          })}
        </svg>
      )}
      {idx !== null && w > 0 && <Tip x={X(idx)} y={T} w={w}><p>{labels[idx]}</p>{series.map((s) => <div key={s.name}><i className="line-key" style={{ background: s.color }} /><b>{s.values[idx] < 0 ? "−" : ""}{format(Math.abs(s.values[idx]))}</b> {s.name}</div>)}</Tip>}
    </div>
  );
}

export function Legend({ items }: { items: { name: string; color: string }[] }) {
  return <div className="legend">{items.map((i) => <span key={i.name}><i style={{ background: i.color }} />{i.name}</span>)}</div>;
}

export interface Bar { name: string; value: number; label: string; tip: string; photo?: ReactNode; onClick?(): void }
/** Ranked bars. Negative values grow left from the same zero line. */
export function BarList({ rows, short }: { rows: Bar[]; short?: boolean }) {
  const max = Math.max(0, ...rows.map((r) => r.value)), min = Math.min(0, ...rows.map((r) => r.value)), span = max - min || 1;
  const zero = (-min / span) * 100;
  return (
    <ul className={`bars ${short ? "short" : ""} ${rows[0]?.photo ? "with-photo" : ""}`}>
      {rows.map((r) => {
        const inner = <>{r.photo}<span className="bar-name">{r.name}</span><span className="bar-track"><span className={`bar ${r.value < 0 ? "neg-bar" : ""}`} style={{ minWidth: r.value ? 2 : 0, width: `${(Math.abs(r.value) / span) * 100}%`, left: `${r.value < 0 ? zero - (Math.abs(r.value) / span) * 100 : zero}%` }} /></span><span className="bar-val">{r.label}</span></>;
        return <li key={r.name} title={r.tip}>{r.onClick ? <button onClick={r.onClick}>{inner}</button> : <div>{inner}</div>}</li>;
      })}
    </ul>
  );
}

export function SegBar({ parts }: { parts: { name: string; value: number; color: string; onClick?(): void }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1, live = parts.filter((p) => p.value > 0);
  return (
    <>
      <div className="seg" aria-hidden>{live.map((p) => <span key={p.name} title={`${p.name}: ${p.value}`} style={{ flexGrow: p.value, background: p.color }} />)}</div>
      <ul className="seg-list">{live.map((p) => {
        const inner = <><i style={{ background: p.color }} /><span>{p.name}</span><b>{p.value}</b><em>{Math.round((p.value / total) * 100)}%</em></>;
        return <li key={p.name}>{p.onClick ? <button onClick={p.onClick}>{inner}</button> : <div>{inner}</div>}</li>;
      })}</ul>
    </>
  );
}

export function Heatmap({ days }: { days: { date: string; value: number; tip: string; col: number; row: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.value)), cols = Math.max(1, ...days.map((d) => d.col + 1));
  return (
    <div className="heat-wrap">
      <div className="heat" style={{ gridTemplateColumns: `34px repeat(${cols}, minmax(26px, 1fr))` }}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => <span key={d} className="heat-day" style={{ gridRow: i + 1, gridColumn: 1 }}>{d}</span>)}
        {days.map((d) => { const s = d.value === 0 ? 0 : Math.ceil((d.value / max) * 5); return <span key={d.date} className={`cell h${s}`} tabIndex={0} title={d.tip} aria-label={d.tip} style={{ gridRow: d.row + 1, gridColumn: d.col + 2 }}>{d.value || ""}</span>; })}
      </div>
      <div className="heat-key"><span>0</span>{[0, 1, 2, 3, 4, 5].map((s) => <i key={s} className={`h${s}`} />)}<span>{max} orders</span></div>
    </div>
  );
}

export interface Dot { name: string; x: number; y: number; tip: ReactNode; onClick(): void }
/** Products by order count (log) and ROI, capped so one outlier can't flatten the rest. */
export function Scatter({ dots, target }: { dots: Dot[]; target: number }) {
  const [ref, w] = useWidth();
  const [hit, setHit] = useState<Dot | null>(null);
  const H = 340, L = 50, R = 16, T = 22, B = 40, top = 120, bottom = -25;
  const mx = Math.max(10, ...dots.map((d) => d.x));
  const X = (v: number) => L + 10 + (Math.log(v) / Math.log(mx)) * (w - L - R - 20);
  const Y = (v: number) => T + ((top - Math.max(bottom, Math.min(top, v))) / (top - bottom)) * (H - T - B);
  const near = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    let best: Dot | null = null, bd = 28 ** 2;
    for (const d of dots) { const q = (X(d.x) - px) ** 2 + (Y(d.y) - py) ** 2; if (q < bd) { bd = q; best = d; } }
    return best;
  };
  return (
    <div className="chart" ref={ref} style={{ height: H }}>
      {w > 0 && <svg width={w} height={H} role="img" aria-label="Products by number of orders and return" style={{ cursor: hit ? "pointer" : "default" }} onPointerMove={(e) => setHit(near(e))} onPointerLeave={() => setHit(null)} onClick={() => hit?.onClick()}>
        {[-25, 0, 25, 50, 75, 100].map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className={v === 0 ? "axis" : "grid"} /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{v < 0 ? "−" : ""}{Math.abs(v)}%</text></g>)}
        {[1, 2, 5, 10, 20, 50, 100].filter((v) => v <= mx).map((v) => <text key={v} x={X(v)} y={H - 20} textAnchor="middle">{v}</text>)}
        <text x={w - R} y={H - 4} textAnchor="end">Orders</text><text x={0} y={11}>ROI</text>
        <line x1={L} x2={w - R} y1={Y(target)} y2={Y(target)} className="ref" />
        {dots.map((d) => <circle key={d.name} cx={X(d.x)} cy={Y(d.y)} r={hit === d ? 7 : 5} className={`ring dot ${hit && hit !== d ? "dim" : ""}`} />)}
      </svg>}
      {hit && <Tip x={X(hit.x)} y={Math.min(Y(hit.y) - 20, H - 130)} w={w}>{hit.tip}</Tip>}
    </div>
  );
}

export function Spark({ values, color }: { values: number[]; color: string }) {
  const id = useId();
  if (values.length < 2) return null;
  const lo = Math.min(0, ...values), hi = Math.max(...values, lo + 1);
  const p = values.map((v, i) => `${(i / (values.length - 1)) * 100},${34 - ((v - lo) / (hi - lo)) * 30}`).join(" L");
  return (
    <svg className="spark" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden style={{ color }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".34" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      <path d={`M0,36 L${p} L100,36Z`} fill={`url(#${id})`} /><path d={`M${p}`} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export interface HeroDay { date: string; value: number | null } // null = no orders entered for that day
/** One slim bar per day across the whole card, with the day under the pointer written above. */
export function HeroBars({ days, money, day }: { days: HeroDay[]; money(n: number): string; day(iso: string): string }) {
  const [at, setAt] = useState<number | null>(null);
  const vals = days.map((d) => d.value ?? 0), hi = Math.max(1, ...vals), lo = Math.min(0, ...vals), span = hi - lo;
  const best = vals.indexOf(Math.max(...vals)), i = at !== null && at < days.length ? at : null, d = days[i ?? best];
  const every = days.length <= 7 ? 1 : Math.ceil(days.length / (days.length > 45 ? 4 : 6));
  if (!d) return null;
  return (
    <div className="hero-chart">
      <p className="hero-read"><span>{i === null ? "Best day" : day(d.date)}</span><b>{d.value === null ? "No orders" : money(d.value)}</b>{i === null && <span>{day(d.date)}</span>}</p>
      <div className={`hero-bars ${days.length > 45 ? "many" : ""}`} role="img" tabIndex={0} aria-label={`Profit per day. Best day ${day(days[best].date)}, ${money(vals[best])}`}
        onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - b.left) / b.width) * days.length)))); }}
        onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - b.left) / b.width) * days.length)))); }}
        onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(e) => { const m = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (m) { e.preventDefault(); setAt(Math.max(0, Math.min(days.length - 1, (i ?? best) + m))); } }}>
        {days.map((x, n) => <span key={x.date} className={`${n === i ? "on" : ""} ${n === best && i === null ? "best" : ""}`}>{x.value !== null && x.value !== 0 && <i className={x.value < 0 ? "down" : ""} style={{ height: `${Math.max(4, (Math.abs(x.value) / span) * 100)}%`, bottom: `${((x.value < 0 ? x.value - lo : -lo) / span) * 100}%` }} />}</span>)}
      </div>
      <div className={`hero-days ${days.length <= 14 ? "few" : ""}`} aria-hidden>{days.map((x, n) => <span key={x.date}>{n % every === 0 && n <= days.length - every / 2 ? day(x.date) : ""}</span>)}</div>
    </div>
  );
}
