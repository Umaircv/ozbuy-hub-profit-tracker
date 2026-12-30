import { ArrowDown, ArrowUp, Columns3, Download, ExternalLink, Images, Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import { STAGES, aud, niceDate, pct, plural, totals } from "../../shared/analytics";
import type { Order, Stage } from "../../shared/types";
import { LINK_NAME, linkKind } from "../../shared/supplier";
import { Empty, OrderList, StagePill } from "../components/ui";
import { Photo } from "../photos";
import type { Focus, View } from "./ctx";
import { STAGE_ORDER } from "./Overview";

interface Col { id: string; name: string; num?: boolean; sort(o: Order): string | number; cell(o: Order): ReactNode; csv(o: Order): string | number }
const t = (k: keyof Order) => ({ sort: (o: Order) => String(o[k] ?? "").toLowerCase(), cell: (o: Order) => (o[k] as string) || <span className="none">–</span>, csv: (o: Order) => String(o[k] ?? "") });
const n = (k: "sale" | "cost" | "profit") => ({ num: true, sort: (o: Order) => o[k] ?? -Infinity, cell: (o: Order) => (o[k] === null ? <span className="gap">Missing</span> : <span className={(o[k] as number) < 0 ? "neg" : ""}>{aud(o[k] as number)}</span>), csv: (o: Order) => o[k] ?? "" });
const COLS: Col[] = [
  { id: "date", name: "Date", ...t("date"), cell: (o) => (o.date ? niceDate(o.date) : <span className="gap">Missing</span>) },
  { id: "title", name: "eBay title", ...t("title"), cell: (o) => <span className="prod"><Photo o={o} /><span className="title-cell" title={o.title}>{o.title}</span></span> },
  { id: "variant", name: "Variant", ...t("variant") },
  { id: "qty", name: "Qty", num: true, sort: (o) => o.qty ?? 0, cell: (o) => o.qty ?? <span className="none">–</span>, csv: (o) => o.qty ?? "" },
  { id: "orderId", name: "Order ID", ...t("orderId"), cell: (o) => <span className="mono">{o.orderId}</span> },
  { id: "sale", name: "eBay price", ...n("sale") }, { id: "cost", name: "Source price", ...n("cost") }, { id: "profit", name: "Profit", ...n("profit") },
  { id: "roi", name: "ROI", num: true, sort: (o) => o.roi ?? -Infinity, cell: (o) => <span className={(o.roi ?? 0) < 0 ? "neg" : ""}>{pct(o.roi)}</span>, csv: (o) => (o.roi === null ? "" : `${(o.roi * 100).toFixed(1)}%`) },
  { id: "customer", name: "Ship to", ...t("customer"), cell: (o) => <span className="ship"><b>{o.customer || "–"}</b><small>{o.state}</small></span>, csv: (o) => o.address },
  { id: "stage", name: "Status", sort: (o) => STAGE_ORDER.indexOf(o.stage), cell: (o) => <StagePill stage={o.stage} />, csv: (o) => o.status || STAGES[o.stage] },
  { id: "tracking", name: "Tracking number", ...t("tracking"), cell: (o) => (o.tracking ? <span className="mono clip" title={o.tracking}>{o.tracking}</span> : <span className="none">–</span>) },
  { id: "eta", name: "Est. delivery", ...t("eta") },
  { id: "supplierLink", name: "Supplier", ...t("supplierLink"), cell: (o) => (o.supplierLink ? <a href={o.supplierLink} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className={`sup k-${linkKind(o)}`}>{linkKind(o) === "search" ? <Images size={14} aria-hidden /> : <ExternalLink size={14} aria-hidden />}{o.supplierItem || LINK_NAME[linkKind(o)]}</a> : <span className="none">–</span>) },
  { id: "supplierOrderId", name: "Supplier order ID", ...t("supplierOrderId"), cell: (o) => (o.supplierOrderId ? <span className="mono">{o.supplierOrderId}</span> : <span className="gap">Missing</span>) },
  { id: "notes", name: "Notes", ...t("notes"), cell: (o) => (o.notes ? <span className="clip" title={o.notes}>{o.notes}</span> : <span className="none">–</span>) },
];
// On screen the supplier sits beside the product. Exports keep the order of the sheet.
const ON_SCREEN = [...COLS.slice(0, 2), COLS.find((c) => c.id === "supplierLink")!, ...COLS.slice(2).filter((c) => c.id !== "supplierLink")];
const PAGE = 50;

function exportCsv(rows: Order[], name: string) {
  // A leading = + - @ in text would run as a formula when opened in Excel.
  const q = (v: string | number) => (typeof v === "number" ? String(v) : `"${(/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`);
  const csv = "\uFEFF" + [COLS.map((c) => q(c.name)).join(","), ...rows.map((o) => COLS.map((c) => q(c.csv(o))).join(","))].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `ozbuy-${name.toLowerCase().replace(/\W+/g, "-")}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Orders({ v, focus, clearFocus }: { v: View; focus: Focus | null; clearFocus(): void }) {
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<Stage | "">("");
  const [state, setState] = useState("");
  const [result, setResult] = useState("");
  const [sort, setSort] = useState<{ id: string; down: boolean }>({ id: "date", down: true });
  const [shown, setShown] = useState(PAGE);
  const [picking, setPicking] = useState(false);
  const [hidden, setHidden] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("hiddenCols") ?? "[]"); } catch { return []; } });
  const dq = useDeferredValue(q);
  useEffect(() => setShown(PAGE), [dq, stage, state, result, sort, focus, v.label]);
  const states = useMemo(() => [...new Set(v.orders.map((o) => o.state))].sort(), [v.orders]);

  const rows = useMemo(() => {
    const words = dq.toLowerCase().split(/\s+/).filter(Boolean);
    const col = COLS.find((c) => c.id === sort.id)!;
    return v.orders.filter((o) => {
      if (focus && !focus.keys.has(o.key)) return false;
      if (stage && o.stage !== stage) return false;
      if (state && o.state !== state) return false;
      if (result === "loss" && o.profit >= 0) return false;
      if (result === "thin" && !(o.roi !== null && o.roi >= 0 && o.roi < 0.25)) return false;
      if (result === "good" && !(o.roi !== null && o.roi >= 0.25)) return false;
      if (!words.length) return true;
      const hay = `${o.title} ${o.orderId} ${o.supplierOrderId} ${o.tracking} ${o.address} ${o.notes} ${o.variant}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    }).sort((a, b) => { const x = col.sort(a), y = col.sort(b); const c = x < y ? -1 : x > y ? 1 : a.row - b.row; return sort.down ? -c : c; });
  }, [v.orders, dq, stage, state, result, sort, focus]);
  const sumUp = totals(rows), cols = ON_SCREEN.filter((c) => !hidden.includes(c.id));
  const toggle = (id: string) => { const h = hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id]; if (h.length < COLS.length) { setHidden(h); localStorage.setItem("hiddenCols", JSON.stringify(h)); } };

  return (
    <section className="card orders">
      <div className="toolbar">
        <label className="search"><Search size={16} aria-hidden /><input type="search" aria-label="Search orders" placeholder="Search product, order ID, customer, tracking" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select aria-label="Status" value={stage} onChange={(e) => setStage(e.target.value as Stage | "")}><option value="">Any status</option>{STAGE_ORDER.map((s) => <option key={s} value={s}>{STAGES[s]}</option>)}</select>
        <select aria-label="State" value={state} onChange={(e) => setState(e.target.value)}><option value="">Any state</option>{states.map((s) => <option key={s}>{s}</option>)}</select>
        <select aria-label="Profit" value={result} onChange={(e) => setResult(e.target.value)}><option value="">Any profit</option><option value="loss">Sold at a loss</option><option value="thin">Under 25% ROI</option><option value="good">25% ROI or more</option></select>
        {v.mobile && <select aria-label="Sort by" value={`${sort.id}${sort.down ? "-" : "+"}`} onChange={(e) => setSort({ id: e.target.value.slice(0, -1), down: e.target.value.endsWith("-") })}><option value="date-">Newest first</option><option value="date+">Oldest first</option><option value="profit-">Most profit</option><option value="profit+">Least profit</option><option value="roi-">Best ROI</option><option value="sale-">Highest price</option></select>}
        <span className="grow" />
        {!v.mobile && <div className="pop"><button className="ghost" aria-expanded={picking} onClick={() => setPicking(!picking)}><Columns3 size={15} />Columns</button>
          {picking && <div className="menu" onKeyDown={(e) => e.key === "Escape" && setPicking(false)}>{COLS.map((c) => <label key={c.id}><input type="checkbox" checked={!hidden.includes(c.id)} onChange={() => toggle(c.id)} />{c.name}</label>)}</div>}</div>}
        <button className="ghost" onClick={() => exportCsv(rows, v.label)} disabled={!rows.length}><Download size={15} />Export</button>
      </div>
      <div className="sumline">
        {focus && <button className="chip" onClick={clearFocus}>{focus.label}<X size={14} aria-label="Remove filter" /></button>}
        <span><b>{plural(rows.length, "order")}</b></span><span>Sales {aud(sumUp.sales)}</span><span>Cost {aud(sumUp.cost)}</span><span>Profit {aud(sumUp.profit)}</span><span>ROI {pct(sumUp.roi)}</span>
      </div>
      {rows.length === 0 ? <Empty title="No orders match">Try fewer filters or another month.</Empty> : v.mobile ? <OrderList orders={rows.slice(0, shown)} changed={v.changed} onOpen={v.open} /> : (
        <div className="scroll table-wrap">
          <table className="big-table">
            <thead><tr>{cols.map((c) => <th key={c.id} className={c.num ? "num" : ""} aria-sort={sort.id === c.id ? (sort.down ? "descending" : "ascending") : "none"}><button onClick={() => setSort({ id: c.id, down: sort.id === c.id ? !sort.down : true })}>{c.name}{sort.id === c.id && (sort.down ? <ArrowDown size={13} /> : <ArrowUp size={13} />)}</button></th>)}</tr></thead>
            <tbody>{rows.slice(0, shown).map((o) => <tr key={o.key} tabIndex={0} className={v.changed.has(o.key) ? "flash" : ""} onClick={() => v.open(o)} onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && v.open(o)}>{cols.map((c) => <td key={c.id} className={c.num ? "num" : ""}>{c.cell(o)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {rows.length > shown && <button className="more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, rows.length - shown)} more of {rows.length - shown}</button>}
    </section>
  );
}
