import { BriefcaseBusiness, Check, ExternalLink, Flame, LayoutDashboard, Link2, LogOut, Megaphone, Menu, Moon, Package, ReceiptText, RefreshCw, Sparkles, Sun, SlidersHorizontal, Truck, Users, X, Lightbulb } from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { dayNum, insights, plural, todayInSydney } from "../shared/analytics";
import type { Order } from "../shared/types";
import { Chat, type Msg } from "./components/Chat";
import { InstallBanner, InstallButton } from "./components/Install";
import { OrderDetail, ProductDetail } from "./components/details";
import { Settings } from "./components/Settings";
import { Drawer, Empty } from "./components/ui";
import { useMobile, useTheme } from "./device";
import { ASK_AI, type Focus, type View } from "./pages/ctx";
import { Dropshipping, Leads } from "./pages/Growth";
import { Orders } from "./pages/Orders";
import { Customers, Fulfilment, Insights, Products } from "./pages/Others";
import { Overview } from "./pages/Overview";
import { PhotoProvider, usePhotos } from "./photos";
import { useLive } from "./useLive";

const PAGES = [["overview", "Overview", LayoutDashboard], ["orders", "Orders", ReceiptText], ["products", "Products", Package], ["customers", "Customers", Users], ["fulfilment", "Fulfilment", Truck], ["insights", "AI insights", Lightbulb], ["leads", "Leads", Megaphone], ["dropshipping", "Dropshipping", Flame], ["portfolio", "Portfolio", BriefcaseBusiness]] as const;
const NO_DATES: string[] = ["leads", "portfolio"]; // pages that do not read the sheet
const Portfolio = lazy(() => import("./portfolio/Portfolio"));
const TINT: Record<string, string> = { overview: "#12a070", orders: "#2f7df6", products: "#f2872c", customers: "#8a5cf0", fulfilment: "#0f9fb3", insights: "#e8a90c", portfolio: "#e0457b", leads: "#0866ff", dropshipping: "#f0542c" };
const RANGES = [["all", "Whole month"], ["7", "Last 7 days"], ["14", "Last 14 days"], ["30", "Last 30 days"]] as const;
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

function ShareLink() {
  const [done, setDone] = useState(false);
  const url = `${location.origin}/portfolio`;
  return <div className="pf-top"><button className="btn soft" onClick={async () => { try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); } catch { prompt("Copy this link", url); } }}>{done ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}{done ? "Copied" : "Copy link"}</button>
    <a className="btn" href="/portfolio" target="_blank" rel="noopener"><ExternalLink size={16} aria-hidden />Open page</a></div>;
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
  const [menu, setMenu] = useState(false);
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
  const nav = (id: string) => { setMenu(false); if (id === "orders") setFocus(null); go(id); };
  const urgent = list.filter((i) => i.tone === "critical").length;
  const item = ([id, name, Icon]: (typeof PAGES)[number]) => <a key={id} href={`#/${id}`} aria-label={name} title={name} aria-current={page === id ? "page" : undefined} onClick={(e) => { e.preventDefault(); nav(id); }}><i className="tile" aria-hidden style={{ "--t": TINT[id] } as CSSProperties}><Icon size={18} /></i><span>{name}</span>{id === "insights" && urgent > 0 && <em aria-label="need fixing">{urgent}</em>}</a>;
  const liveButton = <button className={`live ${live.error || data.stale ? "off" : ""}`} onClick={() => live.refresh(true)} title="Check the sheet now"><i aria-hidden /><span>{live.error || data.stale ? "Can't reach the sheet, last read" : "Live, checked"} <Ago at={live.checkedAt} /></span><RefreshCw size={14} className={live.busy ? "spin" : ""} aria-label="Check now" /></button>;
  const flip = () => theme.set(theme.dark ? "light" : "dark");
  const themeName = theme.dark ? "Light mode" : "Dark mode", ThemeIcon = theme.dark ? Moon : Sun;
  const signOut = async () => { setSettings(false); await fetch("/api/logout", { method: "POST" }).catch(() => null); void live.refresh(true); };
  const ofProduct = product ? orders.filter((o) => o.title.toLowerCase() === product.toLowerCase()) : [];
  const productOrders = ofProduct.length ? ofProduct : product ? data.orders.filter((o) => o.title.toLowerCase() === product.toLowerCase()) : [];
  const pick = (id: string) => { setMonth(id); setFocus(null); };

  return (
    <PhotoProvider value={photos}><div className="app">
      {!mobile && <aside className="side">
        <div className="brand"><img src="/icon.svg" alt="" width={36} height={36} /><span>OZBUY HUB<small>Profit tracker</small></span></div>
        <nav aria-label="Pages">{PAGES.map(item)}</nav>
        <div className="side-foot">
          <InstallButton />
          <button role="switch" aria-checked={theme.dark} aria-label="Dark mode" title={themeName} onClick={flip}><i className="tile" aria-hidden style={{ "--t": "#5b5fd6" } as CSSProperties}><ThemeIcon size={17} /></i><span>Dark mode</span><span className="switch" aria-hidden /></button>
          <button aria-label="Settings" title="Settings" onClick={() => setSettings(true)}><i className="tile" aria-hidden style={{ "--t": "#7b858f" } as CSSProperties}><SlidersHorizontal size={17} /></i><span>Settings</span></button>
        </div>
      </aside>}
      <main ref={main}>
        {mobile && <header className="m-bar"><img src="/icon.svg" alt="" width={36} height={36} /><h1>{current[1]}</h1><span className="grow" />
          <button className="m-open" aria-label={urgent ? `Menu, ${urgent} to fix` : "Menu"} aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)}><Menu size={22} aria-hidden />{urgent > 0 && <em aria-hidden>{urgent}</em>}</button></header>}
        {!(mobile && page === "leads") && <header className="topbar">
          {!mobile && <><h1>{current[1]}</h1>{!NO_DATES.includes(page) && liveButton}<span className="grow" /></>}
          {page === "portfolio" ? <ShareLink /> : NO_DATES.includes(page) ? null : <>
          <div className="tabs" role="group" aria-label="Month">{periods.slice(-4).map((p) => <button key={p.id} aria-pressed={period?.id === p.id} onClick={() => pick(p.id)}>{p.label.split(" ")[0]}<span className="yr"> {p.label.split(" ").slice(1).join(" ")}</span></button>)}<button aria-pressed={!period} onClick={() => pick("all")}>All</button></div>
          {periods.length > 4 && <select aria-label="Older month" value={period && periods.indexOf(period) < periods.length - 4 ? period.id : ""} onChange={(e) => e.target.value && pick(e.target.value)}><option value="">Older</option>{periods.slice(0, -4).reverse().map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>}
          <select aria-label="Date range" value={range} onChange={(e) => { setRange(e.target.value); setFocus(null); }}>{RANGES.map(([r, l]) => <option key={r} value={r}>{r === "all" && !period ? "All dates" : l}</option>)}</select></>}
          {ASK_AI && <button className="btn ai" onClick={() => setChat({ first: null })}><Sparkles size={16} aria-hidden /><span>Ask AI</span></button>}
        </header>}
        {live.error && <p className="banner" role="alert">{live.error}</p>}
        <div className="page" key={page}>
          {page === "overview" && <Overview {...view} />}
          {page === "orders" && <Orders v={view} focus={focus} clearFocus={() => setFocus(null)} />}
          {page === "products" && <Products {...view} />}
          {page === "customers" && <Customers {...view} />}
          {page === "fulfilment" && <Fulfilment {...view} />}
          {page === "insights" && <Insights {...view} />}
          {page === "leads" && <Leads />}
          {page === "dropshipping" && <Dropshipping {...view} />}
          {page === "portfolio" && <Suspense fallback={<div className="boot" role="status">Loading the page</div>}><Portfolio inside /></Suspense>}
        </div>
      </main>
      {change && <div className="toast" role="status"><i aria-hidden /><div><b>Sheet updated</b><span>{[change.added.length && `${plural(change.added.length, "new order")}`, change.updated.length && `${plural(change.updated.length, "order")} changed`, change.removed && `${change.removed} removed`].filter(Boolean).join(", ")}</span></div>{change.keys.size > 0 && <button className="link" onClick={() => { setMonth("all"); setRange("all"); show("Just changed", [...change.added, ...change.updated]); }}>See</button>}<button className="icon-btn" aria-label="Dismiss" onClick={live.clearChange}><X size={15} /></button></div>}
      {!change && <InstallBanner />}
      {opened && <Drawer key={detail} label="Order details" onClose={() => setDetail(null)}><OrderDetail o={opened} all={data.orders} onProduct={(n) => { setDetail(null); setProduct(n); }} /></Drawer>}
      {product && productOrders.length > 0 && !opened && <Drawer label="Product details" onClose={() => setProduct(null)}><ProductDetail name={productOrders[0].title} orders={productOrders} label={ofProduct.length ? label : "All months"} onOrders={() => { if (!ofProduct.length) { setMonth("all"); setRange("all"); } setProduct(null); show(productOrders[0].title, productOrders); }} /></Drawer>}
      {menu && <Drawer menu label="Menu" onClose={() => setMenu(false)}>
        <div className="brand"><img src="/icon.svg" alt="" width={42} height={42} /><span>OZBUY HUB{liveButton}</span></div>
        <nav aria-label="Pages">{PAGES.map(item)}</nav>
        <div className="m-foot">
          <InstallButton />
          <button role="switch" aria-checked={theme.dark} aria-label="Dark mode" onClick={flip}><ThemeIcon size={19} aria-hidden /><span>Dark mode</span><span className="switch" aria-hidden /></button>
          <div><button onClick={() => { setMenu(false); setSettings(true); }}><SlidersHorizontal size={18} aria-hidden /><span>Settings</span></button><button onClick={() => { setMenu(false); void signOut(); }}><LogOut size={18} aria-hidden /><span>Sign out</span></button></div>
        </div></Drawer>}
      {settings && <Drawer label="Settings" onClose={() => setSettings(false)}><Settings onSignOut={signOut} /></Drawer>}
      {ASK_AI && chat && <Chat enabled={data.aiEnabled} view={label} msgs={msgs} setMsgs={setMsgs} first={chat.first} onClose={() => setChat(null)} />}
    </div></PhotoProvider>
  );
}
