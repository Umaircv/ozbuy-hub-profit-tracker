import { ArrowRight, Calculator, Check, ChevronDown, GraduationCap, HeartPulse, Info, MessagesSquare, PackageSearch, Pause, PenLine, Phone, Play, Store, Truck } from "lucide-react";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useMobile } from "../device";
import { COUNTRIES, FACEBOOK, FAQ, HANDLE, JOBS, PHONE, SERVICES, STEPS, TOPICS, WEEKS, whatsapp } from "./content";
import photo6 from "./photo-6.webp";
import photo4 from "./photo-4.webp";
import coffee from "./coffee.webp";
import founder from "./founder.webp";
import { LOGOS, SOCIAL_PATHS } from "./logos";
import photo3 from "./photo-3.webp";
import photo1 from "./photo-1.webp";
import photo5 from "./photo-5.webp";
import photo2 from "./photo-2.webp";
import "./portfolio.css";
import { FEES, profitOf, type Market } from "./profit";

/** Panel colours: close to each brand, and dark enough for white text. */
const DEEP = { ebay: "#1f5fd0", amazon: "#3b4b60", tiktok: "#b8224e", shopify: "#4a7a1f" } as const;
type ServiceId = (typeof SERVICES)[number]["id"];
const HELLO = "Hi, I would like to talk about managing my online store.";
const NAV = [["services", "Services"], ["countries", "Countries"], ["about", "About"], ["profit", "Profit check"], ["training", "Training"], ["contact", "Contact"]] as const;
const PHOTOS: [string, number, number, string][] = [
  [photo1, 1000, 1250, "The founder sitting on a city street in a white jacket"],
  [photo2, 1000, 1250, "The founder by the water at sunset"],
  [photo3, 960, 1200, "The founder walking beside a beach"],
  [photo4, 1000, 1250, "The founder next to a red car in front of city towers"],
  [photo5, 800, 1000, "The founder at an outdoor venue at night"],
  [photo6, 1000, 1250, "The founder on a glass balcony high above a river"],
];
const out = { target: "_blank", rel: "noopener noreferrer" };
const tel = `tel:${PHONE.replace(/ /g, "")}`;
const instagram = `https://www.instagram.com/${HANDLE}/`;
const tiktok = `https://www.tiktok.com/@${HANDLE}`;
const WhatsApp = () => <svg className="pf-wa" viewBox="-.5 -.5 25 25" aria-hidden><path fill="#25d366" d={SOCIAL_PATHS.bubble} /><path fill="#fff" d={SOCIAL_PATHS.whatsapp} /></svg>;
const Mark = ({ id }: { id: "facebook" | "instagram" | "whatsapp" | "call" | "tiktok" }) => <i className={`pf-mark ${id}`} aria-hidden>{id === "call" ? <Phone /> : id === "tiktok" ? <svg viewBox={LOGOS.tiktok.box}>{LOGOS.tiktok.paths.map(([fill, d], i) => <path key={i} fill={fill === "#000" ? "#fff" : fill} d={d} />)}</svg> : <svg viewBox="0 0 24 24"><path fill="currentColor" d={SOCIAL_PATHS[id]} /></svg>}</i>;
/** Every way to reach us, as icons. */
const Reach = () => <div className="pf-reach">
  <a href={whatsapp(HELLO)} {...out}><Mark id="whatsapp" />WhatsApp</a>
  <a href={tel}><Mark id="call" />Call</a>
  <a href={instagram} {...out}><Mark id="instagram" />Instagram</a>
  <a href={tiktok} {...out}><Mark id="tiktok" />TikTok</a>
  {FACEBOOK && <a href={FACEBOOK} {...out}><Mark id="facebook" />Facebook</a>}</div>;
/** The founder's own accounts, to open and follow. */
const Profiles = () => <div className="pf-profiles">{([["instagram", "Instagram", `@${HANDLE}`, instagram], ["tiktok", "TikTok", `@${HANDLE}`, tiktok], ["facebook", "Facebook", "Proud Saraiki", FACEBOOK]] as const).filter(([, , , href]) => href).map(([id, name, who, href]) =>
  <a key={id} href={href} {...out}><Mark id={id} /><span><b>{name}</b><small>{who}</small></span><ArrowRight size={20} aria-hidden /></a>)}</div>;
const money = (n: number, sign: string) => `${n < 0 ? "-" : ""}${sign}${Math.abs(n).toFixed(2)}`;
const placesOf = (id: ServiceId) => COUNTRIES.filter((c) => (c.markets as readonly string[]).includes(id));
const Tile = ({ id }: { id: ServiceId }) => <i className={`tile ${id}`} aria-hidden><svg viewBox={LOGOS[id].box}>{LOGOS[id].paths.map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}</svg></i>;
/** Small drawn flags: Windows has no flag emoji. */
const STAR = "M0-1 .23-.48 .78-.62 .52-.12 .97.22 .42.33 .43.9 0 .54-.43.9-.42.33-.97.22-.52-.12-.78-.62-.23-.48Z";
const Union = () => <><path fill="#012169" d="M0 0h30v20H0z" /><path stroke="#fff" strokeWidth="4" d="m0 0 30 20M30 0 0 20" /><path stroke="#c8102e" strokeWidth="1.6" d="m0 0 30 20M30 0 0 20" /><path stroke="#fff" strokeWidth="6.6" d="M15 0v20M0 10h30" /><path stroke="#c8102e" strokeWidth="4" d="M15 0v20M0 10h30" /></>;
const Flag = ({ id }: { id: Market }) => <svg className="pf-flag" viewBox="0 0 30 20" aria-hidden>{id === "uk" ? <Union /> : id === "us" ? <><path fill="#fff" d="M0 0h30v20H0z" /><path stroke="#b22234" strokeWidth="1.54" d="M0 .77h30M0 3.85h30M0 6.92h30M0 10h30M0 13.08h30M0 16.15h30M0 19.23h30" /><path fill="#3c3b6e" d="M0 0h13v10.77H0z" />{[2, 5, 8, 11].flatMap((x) => [2, 5.4, 8.8].map((y) => <path key={`${x}${y}`} fill="#fff" transform={`translate(${x} ${y})`} d={STAR} />))}</> : <><path fill="#012169" d="M0 0h30v20H0z" /><svg width="15" height="10" viewBox="0 0 30 20"><Union /></svg>{[[7.5, 15, 2.5], [22.5, 3.6, 1.3], [26.3, 8, 1.3], [18.9, 8.8, 1.3], [22.5, 16.4, 1.3], [24.2, 10.9, 0.8]].map(([x, y, k]) => <path key={`${x}${y}`} fill="#fff" transform={`translate(${x} ${y}) scale(${k})`} d={STAR} />)}</>}</svg>;
const Brand = () => <span className="pf-brand"><img src="/store.svg" alt="" width={34} height={34} />Seller Services</span>;

/** Arch colours behind the founder: light at the top, so dark hair stays clear. */
const ARCH = { ebay: ["#9cc6ff", "#2f6fe4"], amazon: ["#ffd48a", "#e08a1e"], tiktok: ["#ffb3c4", "#dd3f6c"], shopify: ["#cdeb9c", "#6aa032"] } as const;

const tint = (id: ServiceId) => ({ "--a1": ARCH[id][0], "--a2": ARCH[id][1] }) as CSSProperties;

/** The opening screen. It shows one marketplace at a time; the bar in the chosen chip runs the timer, so a paused bar is a paused show. */
function Hero({ as: Title, to }: { as: "h1" | "h2"; to(id: string): void }) {
  const [[id, before], setPair] = useState<[ServiceId, ServiceId]>(["ebay", "ebay"]), setId = (to: ServiceId) => setPair(([now]) => (to === now ? [now, now] : [to, now])), [auto, setAuto] = useState(true);
  const s = SERVICES.find((x) => x.id === id)!, next = () => setId(SERVICES[(SERVICES.indexOf(s) + 1) % SERVICES.length].id);
  const ask = whatsapp(`Hi, I would like to talk about a store on ${s.name}.`);
  const lean = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", ((e.clientX - b.left) / b.width - 0.5).toFixed(3)); e.currentTarget.style.setProperty("--y", ((e.clientY - b.top) / b.height - 0.5).toFixed(3));
  };
  return (
    <section className={`pf-hero pf-dark ${auto ? "" : "still"}`} style={tint(id)} onPointerMove={lean}>
      <div className="pf-hero-text">
        <Title><span className="sr-only">We run your store on eBay, Amazon, TikTok Shop and Shopify</span>
          <span aria-hidden>We run your store on <span className="pf-word" key={id}><Tile id={id} /><b>{s.name}</b></span></span></Title>
        <p>We find the products, write the listings, follow the orders and answer the buyers. For stores in the USA, UK and Australia.</p>
        <div className="pf-cta"><a className="btn" href={ask} {...out}><WhatsApp />Talk on WhatsApp</a><button className="btn soft" onClick={() => to("services")}>See what we do</button></div>
        <button className="pf-where" onClick={() => to("countries")}><span className="sr-only">Where we work: </span>{COUNTRIES.map((c) => <span key={c.id}><Flag id={c.id} />{c.name}</span>)}</button>
      </div>
      <div className="pf-stage">
        <i className="pf-ring" aria-hidden /><i className="pf-ring two" aria-hidden />{id !== before && <i className="pf-ring wave" key={`w-${id}`} aria-hidden />}
        <i className="pf-arch" style={tint(before)} aria-hidden /><i className="pf-arch in" key={id} style={tint(id)} aria-hidden />
        <img className="pf-man" src={founder} width={1376} height={2298} alt="The founder in a blue shirt and sunglasses" />
        <div className="pf-chips" role="group" aria-label="Choose a marketplace">{SERVICES.map((x) => (
          <button key={x.id} className={`pf-float ${x.id}`} aria-pressed={x.id === id} onClick={() => { setId(x.id); setAuto(false); }}><Tile id={x.id} />{x.name}{x.id === id && <i className="pf-time" onAnimationEnd={next} />}</button>))}</div>
        <button className="pf-play" aria-label={auto ? "Pause the marketplaces" : "Play the marketplaces"} onClick={() => setAuto(!auto)}>{auto ? <Pause size={16} /> : <Play size={16} />}</button>
      </div>
    </section>
  );
}

const Places = ({ of: id }: { of: ServiceId }) => <p className="pf-places">{placesOf(id).map((c) => <span key={c.id}><Flag id={c.id} />{c.name}</span>)}</p>;
const Points = ({ of: s }: { of: (typeof SERVICES)[number] }) => <>
  <ol>{s.points.map((p, i) => <li key={p} style={{ "--i": i } as CSSProperties}><b aria-hidden>{i + 1}</b>{p}</li>)}</ol>
  <a className="btn" href={whatsapp(`Hi, I would like to ask about ${s.name}.`)} {...out}><WhatsApp />Ask about {s.name}</a></>;

/** Phones: one list, where each marketplace opens in its own row. The tapped row stays under the finger when another one closes. */
function ServiceList({ id, pick }: { id: ServiceId | ""; pick(id: ServiceId | ""): void }) {
  const tap = (e: MouseEvent<HTMLButtonElement>, x: ServiceId) => {
    const row = e.currentTarget, was = row.getBoundingClientRect().top;
    flushSync(() => pick(x === id ? "" : x));
    scrollBy({ top: row.getBoundingClientRect().top - was, behavior: "instant" });
  };
  return (
    <div className="pf-list">{SERVICES.map((x) => (
      <div key={x.id} id={`pf-row-${x.id}`} className={x.id === id ? "open" : ""} style={{ "--t": DEEP[x.id] } as CSSProperties}>
        <h3><button aria-expanded={x.id === id} aria-controls={`pf-in-${x.id}`} onClick={(e) => tap(e, x.id)}><Tile id={x.id} /><span>{x.name}</span><ChevronDown size={22} aria-hidden /></button></h3>
        <div id={`pf-in-${x.id}`} hidden={x.id !== id}><p>{x.line}</p><Places of={x.id} /><Points of={x} /></div>
      </div>))}</div>
  );
}

function Services({ id, pick }: { id: ServiceId; pick(id: ServiceId): void }) {
  const list = useRef<HTMLDivElement>(null), s = SERVICES.find((x) => x.id === id)!;
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!step) return;
    e.preventDefault(); const n = (SERVICES.indexOf(s) + step + SERVICES.length) % SERVICES.length; pick(SERVICES[n].id);
    (list.current?.children[n] as HTMLElement).focus();
  };
  return (
    <div className="pf-pick">
      <div className="pf-tabs" role="tablist" aria-label="Marketplaces" ref={list} onKeyDown={keys}>{SERVICES.map((x) => (
        <button key={x.id} role="tab" id={`tab-${x.id}`} aria-selected={x.id === id} aria-controls="pf-panel" tabIndex={x.id === id ? 0 : -1} onClick={() => pick(x.id)}><Tile id={x.id} /><span>{x.name}<small>{placesOf(x.id).map((c) => c.name).join(", ")}</small></span><ArrowRight size={20} aria-hidden /></button>))}</div>
      <div className="pf-panel" id="pf-panel" role="tabpanel" aria-labelledby={`tab-${id}`} key={id} style={{ "--t": DEEP[id] } as CSSProperties}>
        <div className="pf-panel-top"><Tile id={s.id} /><h3>{s.name}</h3><p>{s.line}</p><Places of={s.id} /></div>
        <Points of={s} />
      </div>
    </div>
  );
}

function ProfitCheck() {
  const [f, setF] = useState({ price: 40, postage: 3, cost: 16, delivery: 3, ads: 3 });
  const [where, setWhere] = useState<Market>("uk"), fee = FEES[where], cash = (n: number) => money(n, fee.sign);
  const p = profitOf({ ...f, ads: f.ads / 100 }, where), loss = p.net < 0;
  const rows: [keyof typeof f, string, number, number][] = [["price", "Selling price", 100, 0.5], ["postage", "Postage the buyer pays", 15, 0.5], ["cost", "Supplier price", 80, 0.5], ["delivery", "Supplier delivery", 15, 0.5], ["ads", "Advertising rate", 15, 0.5]];
  const parts: [string, number, string][] = [["Product and delivery", p.goods, "#7c93ff"], [where === "uk" ? "eBay fees and VAT" : where === "au" ? "eBay fees with GST" : "eBay fees", p.fees, "#ffb35c"], ["Advertising", p.advert, "#ff7fa5"], ["Kept for returns", p.returns, "#b39bff"]];
  const whole = Math.max(p.total, p.goods + p.fees + p.advert + p.returns) || 1;
  return (
    <div className="pf-profit card">
      <div className="pf-seg" role="group" aria-label="Country">{COUNTRIES.map((c) => <button key={c.id} type="button" aria-pressed={where === c.id} onClick={() => setWhere(c.id)}><Flag id={c.id} />{c.name}</button>)}</div>
      <div className="pf-sliders">{rows.map(([k, name, max, step]) => <label key={k}><span>{name}<output>{k === "ads" ? `${f[k]}%` : cash(f[k])}</output></span>
        <input type="range" min={k === "price" ? 1 : 0} max={max} step={step} value={f[k]} style={{ "--v": `${((f[k] - (k === "price" ? 1 : 0)) / (max - (k === "price" ? 1 : 0))) * 100}%` } as CSSProperties} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} /></label>)}</div>
      <div className="pf-dark pf-result"><p>{loss ? "You would lose" : "You keep"}</p><strong className={loss ? "loss" : ""} aria-live="polite">{cash(Math.abs(p.net))}</strong><p>from a sale of {cash(p.total)}</p>
        <div className="pf-split" aria-hidden>{parts.map(([n, v, c]) => <i key={n} style={{ width: `${(v / whole) * 100}%`, background: c }} />)}{!loss && <i style={{ flex: 1, background: "#5bd6a9" }} />}</div>
        <ul>{parts.map(([n, v, c]) => <li key={n}><i style={{ background: c }} aria-hidden />{n}<b>{cash(v)}</b></li>)}</ul></div>
      <p className="pf-small">An example for eBay {COUNTRIES.find((c) => c.id === where)!.name}: {+(fee.rate * 100).toFixed(1)}% final value fee, {where === "uk" ? "per-order and regulatory fees, 20% VAT on fees," : "the per-order fee,"} and 3% set aside for returns.{where === "us" && " Sales tax is not counted."} Real fees depend on the category and your plan, and change over time.</p>
    </div>
  );
}

const NEEDS = ["Manage my store", "Set up a new store", "eBay training", "Something else"];
function Enquiry() {
  const [f, setF] = useState({ name: "", need: "", market: "", country: "", note: "" });
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="pf-form" onSubmit={(e) => {
      e.preventDefault();
      const lines = [`Hi, my name is ${f.name.trim()}.`, `I need help with: ${f.need}`, f.market && `Marketplace: ${f.market}`, f.country && `Country: ${f.country}`, f.note.trim()];
      window.open(whatsapp(lines.filter(Boolean).join("\n")), "_blank", "noopener");
    }}>
      <label>Your name<input required autoComplete="name" value={f.name} onChange={on("name")} /></label>
      <label>What do you need?<select required value={f.need} onChange={on("need")}><option value="">Choose one</option>{NEEDS.map((n) => <option key={n}>{n}</option>)}</select></label>
      <div className="pf-two"><label>Marketplace<select value={f.market} onChange={on("market")}><option value="">Not sure</option>{SERVICES.map((s) => <option key={s.id}>{s.name}</option>)}<option>More than one</option></select></label>
        <label>Country<select value={f.country} onChange={on("country")}><option value="">Not sure</option>{COUNTRIES.map((c) => <option key={c.id}>{c.name}</option>)}<option>More than one</option></select></label></div>
      <label>Tell us a little more<textarea rows={3} placeholder="Your store, your sales now, or what is going wrong" value={f.note} onChange={on("note")} /></label>
      <button className="btn"><WhatsApp />Send on WhatsApp</button>
      <p>This opens WhatsApp with your message ready. Nothing is saved on this website.</p>
    </form>
  );
}

const JOB_ICONS = [PackageSearch, PenLine, Calculator, Truck, MessagesSquare, HeartPulse];
function Ways({ to }: { to(id: string): void }) {
  return (
    <div className="pf-ways">
      <div className="pf-dark pf-manage"><div><h3>We manage your store</h3><p>You keep the store. We do the daily work that keeps it running.</p></div>
        <ul>{JOBS.map(([t, d], i) => { const Icon = JOB_ICONS[i]; return <li key={t}><i aria-hidden><Icon size={20} /></i><div><h4>{t}</h4><p>{d}</p></div></li>; })}</ul>
        <a className="btn" href={whatsapp("Hi, I would like you to manage my store.")} {...out}><WhatsApp />Ask about management</a></div>
      <div className="card"><i className="pf-ico" aria-hidden><Store size={24} /></i><h3>We set it up</h3><p>A new account or store, opened step by step, with the first products chosen and listed.</p>
        <a className="btn soft" href={whatsapp("Hi, I would like to set up a new store.")} {...out}><WhatsApp />Start a new store</a></div>
      <div className="card"><i className="pf-ico" aria-hidden><GraduationCap size={24} /></i><h3>We teach you</h3><p>eBay training on screen, for people who want to run the store themselves.</p>
        <button className="btn soft" onClick={() => to("training")}>See the training<ArrowRight size={18} aria-hidden /></button></div>
    </div>
  );
}

const Countries = () => <div className="pf-lands">{COUNTRIES.map((c) => (
  <div className="card" key={c.id}><div className="pf-land"><Flag id={c.id} /><h3>{c.name}</h3></div>
    <div className="pf-logos" role="img" aria-label={SERVICES.filter((s) => (c.markets as readonly string[]).includes(s.id)).map((s) => s.name).join(", ")}>{SERVICES.filter((s) => (c.markets as readonly string[]).includes(s.id)).map((s) => <Tile key={s.id} id={s.id} />)}</div>
    <h4>What we watch here</h4><ul>{c.care.map((x) => <li key={x}><Check size={15} strokeWidth={3} aria-hidden />{x}</li>)}</ul>
    {c.note && <p className="pf-hint"><Info size={16} aria-hidden />{c.note}</p>}</div>))}</div>;

const Head = ({ title, children }: { title: string; children: ReactNode }) => <header className="pf-head"><h2>{title}</h2><p>{children}</p></header>;
const Fold = ({ items, name }: { items: [string, string][]; name: string }) => <div className="pf-fold">{items.map(([t, d]) => <details key={t} name={name}><summary>{t}<ChevronDown size={18} aria-hidden /></summary><p>{d}</p></details>)}</div>;

/** The public services page. Inside the dashboard it is shown without its own menu and footer bar. */
export default function Portfolio({ inside }: { inside?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [service, setService] = useState<ServiceId | "">("ebay"), mobile = useMobile();
  const to = (id: string) => root.current?.querySelector(`#pf-${id}`)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div className={`pf ${inside ? "inside" : ""}`} ref={root}>
      {!inside && <header className="pf-nav"><Brand />
        <nav aria-label="Sections">{NAV.map(([id, name]) => <button key={id} onClick={() => to(id)}>{name}</button>)}</nav>
        <a className="btn" href={whatsapp(HELLO)} {...out}><WhatsApp />WhatsApp</a></header>}

      <Hero as={inside ? "h2" : "h1"} to={to} />

      <section id="pf-services" className="pf-part"><Head title="Hand over the work, keep the store">Give us the whole store to manage, or only the part you need.</Head><Ways to={to} /></section>

      <section id="pf-markets" className="pf-part"><Head title="Four marketplaces we know well">Most of our work is on eBay, with Amazon, TikTok Shop and Shopify next to it.</Head>{mobile ? <ServiceList id={service} pick={setService} /> : <Services id={service || "ebay"} pick={setService} />}</section>

      <section id="pf-countries" className="pf-part"><Head title="Three countries, three sets of rules">Tax, returns and delivery work differently in each one. We set up the store for the country you sell in.</Head><Countries /></section>

      <section id="pf-about" className="pf-part">
        <Head title="Meet the founder">We manage eBay, Amazon, TikTok Shop and Shopify stores for people in the UK, USA and Australia. We also sell on eBay ourselves, so we do the same work every day: finding products, dealing with suppliers, answering buyers and checking the profit on every order.</Head>
        <Profiles />
        <div className="pf-photos" tabIndex={mobile ? 0 : undefined} role="group" aria-label="Photos of the founder">{PHOTOS.map(([src, w, h, alt]) => <img key={src} src={src} width={w} height={h} loading="lazy" alt={alt} />)}</div>
      </section>

      <section id="pf-profit" className="pf-part"><Head title="Know your profit before you list">Many sellers forget fees, tax and returns. Pick a country and move the sliders to see what is really left.</Head><ProfitCheck /></section>

      <section id="pf-training" className="pf-part"><Head title="Learn to run it yourself">eBay training on screen, from the first account to the first orders, with practice after each topic.</Head>
        <div className="pf-course pf-dark"><div className="pf-course-top"><div><h3>eBay UK advanced course</h3><p>For people who already know the basics and sell from the UK.</p></div>
          <dl><div><dd>4</dd><dt>weeks</dt></div><div><dd>20</dd><dt>classes</dt></div><div><dd>30</dd><dt>hours</dt></div></dl></div>
          <ol>{WEEKS.map(([t, d], i) => <li key={t}><b>Week {i + 1}</b><h4>{t}</h4><p>{d}</p></li>)}</ol></div>
        <div className="pf-full"><img src={coffee} width={1200} height={1440} loading="lazy" alt="The founder with a coffee, high above a city harbour" />
          <div className="card"><h3>Complete seller training</h3><p>Beginner to advanced, in ten topics.</p><Fold items={TOPICS} name="pf-topic" />
            <a className="btn" href={whatsapp("Hi, I would like to join the eBay training.")} {...out}><WhatsApp />Ask about joining</a></div></div>
      </section>

      <section className="pf-part"><Head title="Common questions">Short answers to what people ask us first.</Head>
        {mobile ? <div className="card pf-ask"><Fold items={FAQ} name="pf-faq" /></div> : <div className="pf-faq">{FAQ.map(([q, a]) => <div className="card" key={q}><h4>{q}</h4><p>{a}</p></div>)}</div>}</section>

      <section id="pf-contact" className="pf-part">
        <Head title="Tell us about your store">Send the form, or talk to us directly on WhatsApp or by phone.</Head>
        <div className="pf-contact pf-dark">
          <div><h3>How it starts</h3>
            <ol>{STEPS.map(([t, d], i) => <li key={t}><b aria-hidden>{i + 1}</b><div><h4>{t}</h4><p>{d}</p></div></li>)}</ol>
            <div className="pf-talk"><p>Prefer to talk?</p><Reach /></div></div>
          <Enquiry />
        </div>
      </section>

      <footer className="pf-foot">
        <div><Brand />
          <nav aria-label="Footer">{NAV.map(([id, name]) => <button key={id} onClick={() => to(id)}>{name}</button>)}</nav>
          <Reach /></div>
        <p>This is an independent business. eBay, Amazon, TikTok Shop and Shopify are trademarks of their owners, and none of them sponsors or endorses this page.</p></footer>
      {!inside && <div className="pf-bar"><a className="btn" href={whatsapp(HELLO)} {...out}><WhatsApp />WhatsApp</a><a className="btn soft" href={tel}><Phone size={17} aria-hidden />Call</a></div>}
    </div>
  );
}
