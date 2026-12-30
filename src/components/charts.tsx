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

/** A soft curve through every point that never rises above or dips below the real values (monotone cubic). */
function smooth(p: [number, number][]): string {
  const n = p.length;
  if (n < 3) return `M${p.map((q) => q.join()).join(" L")}`;
  const m = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0]));
  const t = p.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i])));
  return `M${p[0].join()}` + p.slice(1).map((q, i) => { const h = (q[0] - p[i][0]) / 3; return ` C${p[i][0] + h},${p[i][1] + t[i] * h} ${q[0] - h},${q[1] - t[i + 1] * h} ${q.join()}`; }).join("");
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
          {series.map((s, k) => {
            const line = smooth(s.values.map((v, i) => [X(i), Y(v)])), id = `${fade}${k}`;
            return <g key={s.name}>
              <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.color} stopOpacity={s.area ? 0.5 : 0.24} /><stop offset="1" stopColor={s.color} stopOpacity={s.area ? 0.08 : 0} /></linearGradient></defs>
              <path d={`${line} L${X(n - 1)},${Y(0)} L${X(0)},${Y(0)}Z`} fill={`url(#${id})`} />
              <path d={line} className="tube" stroke={s.color} />
              <path d={line} className="tube-light" />
              {(idx !== null || n === 1) && <circle cx={X(idx ?? 0)} cy={Y(s.values[idx ?? 0])} r={5} fill={s.color} className="ring" />}
            </g>;
          })}
        </svg>
      )}
      {idx !== null && w > 0 && <Tip x={X(idx)} y={T} w={w}><p>{labels[idx]}</p>{series.map((s) => <div key={s.name}><i className="line-key" style={{ background: s.color }} /><b>{s.values[idx] < 0 ? "−" : ""}{format(Math.abs(s.values[idx]))}</b> {s.name}</div>)}</Tip>}
    </div>
  );
}

export function Legend({ items }: { items: { name: string; color: string; total?: string }[] }) {
  return <div className="legend">{items.map((i) => <span key={i.name}><i style={{ background: i.color }} />{i.name}{i.total && <b>{i.total}</b>}</span>)}</div>;
}

export interface Bar { name: string; value: number; label: string; tip: string; photo?: ReactNode; onClick?(): void }
/** Ranked bars. Negative values grow left from the same zero line. */
export function BarList({ rows, short }: { rows: Bar[]; short?: boolean }) {
  const max = Math.max(0, ...rows.map((r) => r.value)), min = Math.min(0, ...rows.map((r) => r.value)), span = max - min || 1;
  const zero = (-min / span) * 100;
  return (
    <ul className={`bars ${short ? "short" : ""} ${rows[0]?.photo ? "with-photo" : ""}`}>
      {rows.map((r) => {
        const inner = <>{r.photo}<span className="bar-name">{r.name}</span><span className={`bar-track ${min < 0 ? "open" : ""}`}><span className={`bar ${r.value < 0 ? "neg-bar" : ""}`} style={{ minWidth: r.value ? 8 : 0, width: `${(Math.abs(r.value) / span) * 100}%`, left: `${r.value < 0 ? zero - (Math.abs(r.value) / span) * 100 : zero}%` }} /></span><span className="bar-val">{r.label}</span></>;
        return <li key={r.name} title={r.tip}>{r.onClick ? <button onClick={r.onClick}>{inner}</button> : <div>{inner}</div>}</li>;
      })}
    </ul>
  );
}

/** A shaded ring with the total inside. Pointing at a slice or its row shows that slice's number in the middle. */
export function Ring({ parts, unit, tall }: { parts: { name: string; value: number; color: string; onClick?(): void }[]; unit: string; tall?: boolean }) {
  const [on, setOn] = useState<string | null>(null);
  const id = useId();
  const live = parts.filter((p) => p.value > 0), total = live.reduce((a, p) => a + p.value, 0) || 1, R = 74, C = 2 * Math.PI * R, gap = live.length > 1 ? 3 : 0;
  // Slices too thin to see get a sliver; the numbers beside the ring stay exact.
  const min = 5 + gap, big = live.filter((p) => (p.value / total) * C > min), room = C - (live.length - big.length) * min, sum = big.reduce((a, p) => a + p.value, 0) || 1;
  let from = 0;
  const arcs = live.map((p) => { const len = big.includes(p) ? (p.value / sum) * room : min, a = { ...p, from, len: Math.max(1, len - gap) }; from += len; return a; });
  const share = (n: number) => { const x = (n / total) * 100; return x < 1 ? "<1%" : x > 99 && x < 100 ? ">99%" : `${Math.round(x)}%`; };
  const hit = live.find((p) => p.name === on);
  return (
    <div className={`ring-wrap ${tall ? "tall" : ""}`} onPointerLeave={() => setOn(null)}>
      <div className="donut" aria-hidden>
        <svg viewBox="0 0 200 200">
          <defs>
            <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="100" cy="100" r="88"><stop offset=".68" stopColor="#000" stopOpacity=".34" /><stop offset=".77" stopColor="#000" stopOpacity="0" /><stop offset=".87" stopColor="#fff" stopOpacity=".42" /><stop offset=".93" stopColor="#fff" stopOpacity=".06" /><stop offset="1" stopColor="#000" stopOpacity=".26" /></radialGradient>
            <linearGradient id={`${id}l`} x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".3" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".26" /></linearGradient>
          </defs>
          <circle className="donut-bed" cx="100" cy="100" r={R} />
          <g className="donut-arcs">{arcs.map((a) => { const o = { cx: 100, cy: 100, r: R, strokeDasharray: `${a.len} ${C - a.len}`, strokeDashoffset: -a.from };
            return <g key={a.name} className={on && on !== a.name ? "dim" : ""} onPointerEnter={() => setOn(a.name)} onClick={a.onClick}><circle {...o} stroke={a.color} /><circle {...o} stroke={`url(#${id})`} /><circle {...o} stroke={`url(#${id}l)`} /></g>; })}</g>
        </svg>
        <p><b>{(hit?.value ?? live.reduce((a, p) => a + p.value, 0)).toLocaleString()}</b><span>{hit?.name ?? unit}</span></p>
      </div>
      <ul className="seg-list">{live.map((p) => {
        const inner = <><i style={{ background: p.color }} /><span>{p.name}</span><b>{p.value}</b><em>{share(p.value)}</em></>, h = { onPointerEnter: () => setOn(p.name), onFocus: () => setOn(p.name), onBlur: () => setOn(null) };
        return <li key={p.name}>{p.onClick ? <button onClick={p.onClick} {...h}>{inner}</button> : <div {...h}>{inner}</div>}</li>;
      })}</ul>
    </div>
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

/** The shape of the period in at most 12 steps, each the average of its days, so a long month stays calm. */
export function Spark({ values, color }: { values: number[]; color: string }) {
  const id = useId();
  if (values.length < 2) return null;
  const k = Math.min(12, values.length);
  const v = Array.from({ length: k }, (_, i) => { const part = values.slice(Math.floor((i * values.length) / k), Math.floor(((i + 1) * values.length) / k)); return part.reduce((a, b) => a + b, 0) / part.length; });
  const lo = Math.min(0, ...v), span = Math.max(...v) - lo || 1, y = v.map((x) => 36 - ((x - lo) / span) * 32), line = smooth(y.map((q, i) => [(i / (k - 1)) * 100, q]));
  return (
    <div className="spark" aria-hidden style={{ color }}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".26" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
        <path d={`${line} L100,40 L0,40Z`} fill={`url(#${id})`} /><path d={line} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
      </svg>
      <i style={{ top: `${(y[k - 1] / 40) * 100}%` }} />
    </div>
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
