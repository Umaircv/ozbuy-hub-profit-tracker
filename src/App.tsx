import { CircleCheck, ClipboardPen, Clock, LayoutDashboard, Moon, PackagePlus, Package, ReceiptText, RefreshCw, Sparkles, Sun, SlidersHorizontal, Truck, Users, X, Lightbulb } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { aud, dayNum, insights, plural, products, todayInSydney, totals } from "../shared/analytics";
import type { Order } from "../shared/types";
import { Chat, type Msg } from "./components/Chat";
import { InstallBanner, InstallButton } from "./components/Install";
import { OrderDetail, ProductDetail } from "./components/details";
import { Settings } from "./components/Settings";
import { Drawer, Empty } from "./components/ui";
import { useMobile, useTheme } from "./device";
import { ASK_AI, type Focus, type View } from "./pages/ctx";
import { Orders } from "./pages/Orders";
import { Customers, Fulfilment, Insights, Products } from "./pages/Others";
import { Overview } from "./pages/Overview";
import { PhotoProvider, usePhotos } from "./photos";
import { useLive } from "./useLive";

const PAGES = [["overview", "Overview", LayoutDashboard], ["orders", "Orders", ReceiptText], ["products", "Products", Package], ["customers", "Customers", Users], ["fulfilment", "Fulfilment", Truck], ["insights", "AI insights", Lightbulb]] as const;
const RANGES = [["all", "Whole month"], ["7", "Last 7 days"], ["14", "Last 14 days"], ["30", "Last 30 days"]] as const;
/** Findings that are waiting on the user, short enough for the side panel. */
const TODO = [["unplaced", "Place with supplier", PackagePlus], ["late", "Check delivery", Clock], ["gaps", "Fill date or price", ClipboardPen]] as const;
const pageFromHash = () => PAGES.find(([id]) => id === location.hash.slice(2))?.[0] ?? "overview";

function Login({ onDone }: { onDone(): void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <form onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setErr("");
        try {
          const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }) });
          if (r.ok) onDone(); else setErr(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Could not sign in.");
        } catch { setErr("No connection. Try again."); }
        setBusy(false);
      }}>
        <img src="/icon.svg" alt="" width={44} height={44} />
        <h1>OZBUY HUB</h1>
        <label htmlFor="pw">Password</label>
        <input id="pw" type="password" autoComplete="current-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!err} aria-describedby="pw-err" />
        <p id="pw-err" className="neg" role="alert">{err}</p>
        <button className="btn" disabled={busy || !pw}>{busy ? "Signing in" : "Sign in"}</button>
      </form>
    </main>
  );
}

function Ago({ at }: { at: number }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  return <>{s < 3 ? "just now" : s < 60 ? `${s}s ago` : `${Math.round(s / 60)}m ago`}</>;
}

export function App() {
  const live = useLive();
  const { data, change } = live;
  const [page, setPage] = useState<string>(pageFromHash);
  const [month, setMonth] = useState<string | null>(null); // null = newest
  const [range, setRange] = useState("all");
  const [focus, setFocus] = useState<Focus | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [chat, setChat] = useState<{ first: string | null } | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [product, setProduct] = useState<string | null>(null);
  const [settings, setSettings] = useState(false);
  const theme = useTheme();
  const mobile = useMobile();
  const main = useRef<HTMLElement>(null);

  useEffect(() => { const f = () => { setPage(pageFromHash()); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (ASK_AI && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setChat((c) => (c ? null : { first: null })); } }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  useEffect(() => { if (!change) return; const t = setTimeout(live.clearChange, 9000); return () => clearTimeout(t); }, [change]); // eslint-disable-line
  const go = useCallback((p: string) => { location.hash = `/${p}`; }, []);

  const today = todayInSydney();
  const periods = data?.periods ?? [];
  const period = month === "all" ? undefined : periods.find((p) => p.id === month) ?? periods[periods.length - 1];
  const photos = usePhotos(data, [...new Set([...(period?.tabs ?? []), ...[...periods].reverse().slice(0, period ? 3 : undefined).flatMap((p) => p.tabs)])]); // nearby months lend pictures to orders without one
  const orders = useMemo(() => {
    if (!data) return [];
    const os = period ? data.orders.filter((o) => o.period === period.id) : data.orders;
    if (range === "all") return os;
    const last = os.map((o) => o.date ?? "").sort().pop();
    return last ? os.filter((o) => o.date && dayNum(o.date) > dayNum(last) - Number(range)) : os;
  }, [data, period, range]);
  const list = useMemo(() => (data ? insights(orders, range === "all" ? period : undefined, data.orders, today) : []), [data, orders, period, range, today]);

  const months = useMemo(() => periods.slice(-4).reverse().map((p) => ({ p, profit: totals((data?.orders ?? []).filter((o) => o.period === p.id)).profit })), [data]); // eslint-disable-line
  const counts = useMemo<Record<string, number>>(() => ({ orders: orders.length, products: products(orders).length, customers: new Set(orders.map((o) => o.ebayUser || o.customer).filter(Boolean)).size }), [orders]);

  if (live.auth === "checking") return <div className="boot" role="status">Loading your sheet</div>;
  if (live.auth === "out") return <><Login onDone={() => live.refresh(true)} /><InstallBanner /></>;
  if (!data) return <main className="boot"><Empty title="Couldn't load the sheet">{live.error}</Empty><button className="btn" onClick={() => live.refresh(true)}>Try again</button></main>;

  const label = `${period?.label ?? "All months"}${range === "all" ? "" : `, ${RANGES.find(([r]) => r === range)![1].toLowerCase()}`}`;
  const show = (l: string, os: Order[]) => { setFocus({ label: l, keys: new Set(os.map((o) => o.key)) }); go("orders"); };
  const view: View = {
    data, period, previous: period ? periods[periods.indexOf(period) - 1] : undefined, orders, label, wholePeriod: range === "all" && !!period, list, today,
    changed: change?.keys ?? new Set(), mobile, open: (o) => setDetail(o.key), openProduct: setProduct, show, go,
    showInsight: (i) => { const k = new Set(i.keys); if (!orders.some((o) => k.has(o.key))) return; setFocus({ label: i.title, keys: k }); go("orders"); },
    ask: (q) => setChat({ first: q }),
  };
  const current = PAGES.find(([id]) => id === page)!;
  const opened = detail ? data.orders.find((o) => o.key === detail) : undefined;
  const nav = (id: string) => { if (id === "orders") setFocus(null); go(id); };
  const flip = () => theme.set(theme.dark ? "light" : "dark");
  const themeName = theme.dark ? "Light mode" : "Dark mode", ThemeIcon = theme.dark ? Sun : Moon;
  const signOut = async () => { setSettings(false); await fetch("/api/logout", { method: "POST" }).catch(() => null); void live.refresh(true); };
  const ofProduct = product ? orders.filter((o) => o.title.toLowerCase() === product.toLowerCase()) : [];
  const productOrders = ofProduct.length ? ofProduct : product ? data.orders.filter((o) => o.title.toLowerCase() === product.toLowerCase()) : [];
  const best = Math.max(1, ...months.map((m) => m.profit));
  const todo = TODO.flatMap(([id, name, Icon]) => { const i = list.find((x) => x.id === id); return i ? [{ i, name, Icon }] : []; });
  const pick = (id: string) => { setMonth(id); setFocus(null); };

  return (
    <PhotoProvider value={photos}><div className="app">
      <aside className="side">
        <div className="brand"><img src="/icon.svg" alt="" width={36} height={36} /><span>OZBUY HUB<small>Profit tracker</small></span></div>
        <nav aria-label="Pages">{PAGES.map(([id, name, Icon]) => <a key={id} href={`#/${id}`} aria-label={name} title={name} aria-current={page === id ? "page" : undefined} onClick={(e) => { e.preventDefault(); nav(id); }}><Icon size={18} aria-hidden /><span>{name}</span>{counts[id] !== undefined && <small className="count">{counts[id].toLocaleString()}</small>}{id === "insights" && list.some((i) => i.tone === "critical") && <em aria-label="need fixing">{list.filter((i) => i.tone === "critical").length}</em>}</a>)}</nav>
        <section className="side-box side-months" aria-label="Profit by month">
          <h2>Profit by month</h2>
          {months.map(({ p, profit }) => <button key={p.id} aria-pressed={period?.id === p.id} title={`Show ${p.label}`} onClick={() => pick(p.id)}><span>{p.label.split(" ")[0]}</span><i aria-hidden><i style={{ width: `${Math.max(0, profit / best) * 100}%` }} /></i><b className={profit < 0 ? "neg" : ""}>{aud(profit)}</b></button>)}
        </section>
        <section className="side-box side-todo" aria-label="To do">
          <h2>To do</h2>
          {todo.map(({ i, name, Icon }) => <button key={i.id} className={`t-${i.tone}`} title={i.title} onClick={() => view.showInsight(i)}><Icon size={16} aria-hidden /><span>{name}</span><b>{i.keys.length}</b></button>)}
          {!todo.length && <p><CircleCheck size={16} aria-hidden /> Nothing waiting on you</p>}
        </section>
        <div className="side-foot">
          <InstallButton />
          <div className="foot-row"><button aria-label="Settings" title="Settings" onClick={() => setSettings(true)}><SlidersHorizontal size={17} /><span>Settings</span></button>
          <button className="flip" aria-label={themeName} title={themeName} onClick={flip}><ThemeIcon size={17} /></button></div>
        </div>
      </aside>
      <main ref={main}>
        <header className="topbar">
          <h1>{current[1]}</h1>
          <button className={`live ${live.error || data.stale ? "off" : ""}`} onClick={() => live.refresh(true)} title="Check the sheet now"><i aria-hidden /><span>{live.error || data.stale ? "Can't reach the sheet, last read" : "Live, checked"} <Ago at={live.checkedAt} /></span><RefreshCw size={14} className={live.busy ? "spin" : ""} aria-label="Check now" /></button>
          <span className="grow" />
          {mobile && <button className="round" aria-label="Settings" onClick={() => setSettings(true)}><SlidersHorizontal size={19} /></button>}
          <div className="tabs" role="group" aria-label="Month">{periods.slice(-4).map((p) => <button key={p.id} aria-pressed={period?.id === p.id} onClick={() => pick(p.id)}>{p.label.split(" ")[0]}<span className="yr"> {p.label.split(" ").slice(1).join(" ")}</span></button>)}<button aria-pressed={!period} onClick={() => pick("all")}>All</button></div>
          {periods.length > 4 && <select aria-label="Older month" value={period && periods.indexOf(period) < periods.length - 4 ? period.id : ""} onChange={(e) => e.target.value && pick(e.target.value)}><option value="">Older</option>{periods.slice(0, -4).reverse().map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>}
          <select aria-label="Date range" value={range} onChange={(e) => { setRange(e.target.value); setFocus(null); }}>{RANGES.map(([r, l]) => <option key={r} value={r}>{r === "all" && !period ? "All dates" : l}</option>)}</select>
          {ASK_AI && <button className="btn ai" onClick={() => setChat({ first: null })}><Sparkles size={16} aria-hidden /><span>Ask AI</span></button>}
        </header>
        {live.error && <p className="banner" role="alert">{live.error}</p>}
        <div className="page" key={page}>
          {page === "overview" && <Overview {...view} />}
          {page === "orders" && <Orders v={view} focus={focus} clearFocus={() => setFocus(null)} />}
          {page === "products" && <Products {...view} />}
          {page === "customers" && <Customers {...view} />}
          {page === "fulfilment" && <Fulfilment {...view} />}
          {page === "insights" && <Insights {...view} />}
        </div>
      </main>
      {change && <div className="toast" role="status"><i aria-hidden /><div><b>Sheet updated</b><span>{[change.added.length && `${plural(change.added.length, "new order")}`, change.updated.length && `${plural(change.updated.length, "order")} changed`, change.removed && `${change.removed} removed`].filter(Boolean).join(", ")}</span></div>{change.keys.size > 0 && <button className="link" onClick={() => { setMonth("all"); setRange("all"); show("Just changed", [...change.added, ...change.updated]); }}>See</button>}<button className="icon-btn" aria-label="Dismiss" onClick={live.clearChange}><X size={15} /></button></div>}
      {!change && <InstallBanner />}
      {opened && <Drawer key={detail} label="Order details" onClose={() => setDetail(null)}><OrderDetail o={opened} all={data.orders} onProduct={(n) => { setDetail(null); setProduct(n); }} /></Drawer>}
      {product && productOrders.length > 0 && !opened && <Drawer label="Product details" onClose={() => setProduct(null)}><ProductDetail name={productOrders[0].title} orders={productOrders} label={ofProduct.length ? label : "All months"} onOrders={() => { if (!ofProduct.length) { setMonth("all"); setRange("all"); } setProduct(null); show(productOrders[0].title, productOrders); }} /></Drawer>}
      {settings && <Drawer label="Settings" onClose={() => setSettings(false)}><Settings onSignOut={signOut} /></Drawer>}
      {ASK_AI && chat && <Chat enabled={data.aiEnabled} view={label} msgs={msgs} setMsgs={setMsgs} first={chat.first} onClose={() => setChat(null)} />}
    </div></PhotoProvider>
  );
}
