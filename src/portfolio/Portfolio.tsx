import { ArrowRight, AtSign, Check, ChevronDown, MapPin, MessageCircle, Pause, Phone, Play } from "lucide-react";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useMobile } from "../device";
import { FAQ, INSTAGRAM, PHONE, SERVICES, STEPS, TOPICS, WEEKS, whatsapp } from "./content";
import brisbane from "./brisbane.webp";
import car from "./car.webp";
import coffee from "./coffee.webp";
import founder from "./founder.webp";
import { LOGOS } from "./logos";
import manly from "./manly.webp";
import melbourne from "./melbourne.webp";
import night from "./night.webp";
import opera from "./opera.webp";
import "./portfolio.css";
import { profitOf } from "./profit";

/** Panel colours: close to each brand, and dark enough for white text. */
const DEEP = { ebay: "#1f5fd0", amazon: "#3b4b60", tiktok: "#b8224e", walmart: "#0053e2", etsy: "#bf430c", shopify: "#4a7a1f" } as const;
type ServiceId = (typeof SERVICES)[number]["id"];
const HELLO = "Hi, I would like to talk about my online store.";
const NAV = [["services", "Services"], ["profit", "Profit check"], ["training", "Training"], ["about", "About"], ["contact", "Contact"]] as const;
const PHOTOS: [string, number, number, string, string][] = [
  [melbourne, 1000, 1250, "Melbourne", "The founder sitting opposite Flinders Street Station in Melbourne"],
  [manly, 960, 1200, "Manly", "The founder walking along the beach promenade at Manly"],
  [opera, 1000, 1250, "Sydney", "The founder by the water with the Sydney Opera House behind"],
  [car, 1000, 1250, "Sydney", "The founder next to a red car in front of the Sydney skyline"],
  [night, 800, 1000, "", "The founder at an outdoor venue at night"],
  [brisbane, 1000, 1250, "Brisbane", "The founder on a glass floor high above the Brisbane River"],
];
const out = { target: "_blank", rel: "noopener noreferrer" };
const tel = `tel:${PHONE.replace(/ /g, "")}`;
const gbp = (n: number) => `${n < 0 ? "-" : ""}£${Math.abs(n).toFixed(2)}`;
const Tile = ({ id }: { id: ServiceId }) => <i className={`tile ${id}`} aria-hidden><svg viewBox={LOGOS[id].box}>{LOGOS[id].paths.map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}</svg></i>;
const Brand = () => <span className="pf-brand"><img src="/store.svg" alt="" width={34} height={34} />Seller Services</span>;

/** Arch colours behind the founder: light at the top, so dark hair stays clear. */
const ARCH = { ebay: ["#6aa8ff", "#1b4fb4"], amazon: ["#ffbd5c", "#a85a08"], tiktok: ["#ff8fa9", "#a01c45"], walmart: ["#ffd45c", "#0053e2"], etsy: ["#ffa477", "#b03c0a"], shopify: ["#b4da7b", "#44721d"] } as const;
const SAMPLE = { price: 40, postage: 3, cost: 16, delivery: 3, ads: 0.03 }, EXAMPLE = profitOf(SAMPLE);

/** The opening screen. It shows one marketplace at a time; the bar in the dock runs the timer, so a paused bar is a paused show. */
function Hero({ as: Title, to, open }: { as: "h1" | "h2"; to(id: string): void; open(id: ServiceId): void }) {
  const [id, setId] = useState<ServiceId>("ebay"), [auto, setAuto] = useState(true);
  const s = SERVICES.find((x) => x.id === id)!, next = () => setId(SERVICES[(SERVICES.indexOf(s) + 1) % SERVICES.length].id);
  const ask = whatsapp(`Hi, I would like to talk about selling on ${s.name}.`);
  const lean = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", ((e.clientX - b.left) / b.width - 0.5).toFixed(3)); e.currentTarget.style.setProperty("--y", ((e.clientY - b.top) / b.height - 0.5).toFixed(3));
  };
  return (
    <section className={`pf-hero pf-dark ${auto ? "" : "still"}`} style={{ "--a1": ARCH[id][0], "--a2": ARCH[id][1] } as CSSProperties} onPointerMove={lean}>
      <div className="pf-hero-text">
        <Title><span className="sr-only">Start and run your store on eBay, Amazon, TikTok Shop, Walmart, Etsy or Shopify</span>
          <span aria-hidden>Start and run your store on <span className="pf-word" key={id}><Tile id={id} /><b>{s.name}</b></span></span></Title>
        <p>Account setup, product research, listings and daily orders. Let us help you run it, or learn to do it yourself.</p>
        <div className="pf-cta"><a className="btn" href={ask} {...out}><MessageCircle size={18} aria-hidden />Talk on WhatsApp</a><button className="btn soft" onClick={() => open(id)}>See {s.name} help</button></div>
      </div>
      <div className="pf-stage">
        <i className="pf-ring" aria-hidden /><i className="pf-ring two" aria-hidden /><i className="pf-arch" aria-hidden />
        <img src={founder} width={688} height={1149} alt="The founder in a blue shirt and sunglasses" />
        <div className="pf-float pf-does" key={id}><b>What we help with</b><ul>{s.points.map((p, i) => <li key={p} style={{ "--i": i } as CSSProperties}><Check size={14} strokeWidth={3} aria-hidden />{p}</li>)}</ul></div>
        <button className="pf-float pf-keep" onClick={() => to("profit")}><span>Example eBay UK sale of {gbp(EXAMPLE.total)}</span><strong>{gbp(EXAMPLE.net)}</strong><i aria-hidden><u style={{ width: `${(EXAMPLE.net / EXAMPLE.total) * 100}%` }} /></i><em>left after all costs <ArrowRight size={15} aria-hidden /></em></button>
      </div>
      <div className="pf-dock">
        <div role="group" aria-label="Choose a marketplace">{SERVICES.map((x) => (
          <button key={x.id} aria-pressed={x.id === id} aria-label={x.name} onClick={() => { setId(x.id); setAuto(false); }}><Tile id={x.id} /><span>{x.name}</span>{x.id === id && <i className="pf-time" onAnimationEnd={next} />}</button>))}</div>
        <button className="pf-play" aria-label={auto ? "Pause the marketplaces" : "Play the marketplaces"} onClick={() => setAuto(!auto)}>{auto ? <Pause size={17} /> : <Play size={17} />}</button>
      </div>
    </section>
  );
}

const Points = ({ of: s }: { of: (typeof SERVICES)[number] }) => <>
  <ol>{s.points.map((p, i) => <li key={p} style={{ "--i": i } as CSSProperties}><b aria-hidden>{i + 1}</b>{p}</li>)}</ol>
  <a className="btn" href={whatsapp(`Hi, I would like to ask about ${s.name}.`)} {...out}><MessageCircle size={18} aria-hidden />Ask about {s.name}</a></>;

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
        <div id={`pf-in-${x.id}`} hidden={x.id !== id}><p>{x.line}</p><Points of={x} /></div>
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
        <button key={x.id} role="tab" id={`tab-${x.id}`} aria-selected={x.id === id} aria-controls="pf-panel" tabIndex={x.id === id ? 0 : -1} onClick={() => pick(x.id)}><Tile id={x.id} /><span>{x.name}</span><ArrowRight size={20} aria-hidden /></button>))}</div>
      <div className="pf-panel" id="pf-panel" role="tabpanel" aria-labelledby={`tab-${id}`} key={id} style={{ "--t": DEEP[id] } as CSSProperties}>
        <div className="pf-panel-top"><Tile id={s.id} /><h3>{s.name}</h3><p>{s.line}</p></div>
        <Points of={s} />
      </div>
    </div>
  );
}

function ProfitCheck() {
  const [f, setF] = useState({ price: 40, postage: 3, cost: 16, delivery: 3, ads: 3 });
  const p = profitOf({ ...f, ads: f.ads / 100 }), loss = p.net < 0;
  const rows: [keyof typeof f, string, number, number][] = [["price", "Selling price", 100, 0.5], ["postage", "Postage the buyer pays", 15, 0.5], ["cost", "Supplier price", 80, 0.5], ["delivery", "Supplier delivery", 15, 0.5], ["ads", "Advertising rate", 15, 0.5]];
  const parts: [string, number, string][] = [["Product and delivery", p.goods, "#7c93ff"], ["eBay fees and VAT", p.fees, "#ffb35c"], ["Advertising", p.advert, "#ff7fa5"], ["Kept for returns", p.returns, "#b39bff"]];
  const whole = Math.max(p.total, p.goods + p.fees + p.advert + p.returns) || 1;
  return (
    <div className="pf-profit card">
      <div className="pf-sliders">{rows.map(([k, name, max, step]) => <label key={k}><span>{name}<output>{k === "ads" ? `${f[k]}%` : gbp(f[k])}</output></span>
        <input type="range" min={k === "price" ? 1 : 0} max={max} step={step} value={f[k]} style={{ "--v": `${((f[k] - (k === "price" ? 1 : 0)) / (max - (k === "price" ? 1 : 0))) * 100}%` } as CSSProperties} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} /></label>)}</div>
      <div className="pf-dark pf-result"><p>{loss ? "You would lose" : "You keep"}</p><strong className={loss ? "loss" : ""} aria-live="polite">{gbp(Math.abs(p.net))}</strong><p>from a sale of {gbp(p.total)}</p>
        <div className="pf-split" aria-hidden>{parts.map(([n, v, c]) => <i key={n} style={{ width: `${(v / whole) * 100}%`, background: c }} />)}{!loss && <i style={{ flex: 1, background: "#5bd6a9" }} />}</div>
        <ul>{parts.map(([n, v, c]) => <li key={n}><i style={{ background: c }} aria-hidden />{n}<b>{gbp(v)}</b></li>)}</ul></div>
      <p className="pf-small">An example for eBay UK: 11.9% final value fee, per-order and regulatory fees, 20% VAT on fees, and 3% set aside for returns. Real fees depend on the category and change over time.</p>
    </div>
  );
}

function Enquiry() {
  const [f, setF] = useState({ name: "", service: "", stage: "", note: "" });
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="pf-form" onSubmit={(e) => {
      e.preventDefault();
      const lines = [`Hi, my name is ${f.name.trim()}.`, `I need help with: ${f.service}`, f.stage && `Where I am now: ${f.stage}`, f.note.trim()];
      window.open(whatsapp(lines.filter(Boolean).join("\n")), "_blank", "noopener");
    }}>
      <label>Your name<input required autoComplete="name" value={f.name} onChange={on("name")} /></label>
      <label>What do you need?<select required value={f.service} onChange={on("service")}><option value="">Choose one</option>{SERVICES.map((s) => <option key={s.id}>{s.name}</option>)}<option>eBay training</option><option>Something else</option></select></label>
      <label>Where are you now?<select value={f.stage} onChange={on("stage")}><option value="">Choose one (optional)</option><option>Planning to start</option><option>Need an account set up</option><option>Store is open, sales are slow</option><option>Selling well, want to grow</option></select></label>
      <label>Anything else<textarea rows={3} value={f.note} onChange={on("note")} /></label>
      <button className="btn"><MessageCircle size={18} aria-hidden />Send on WhatsApp</button>
      <p>This opens WhatsApp with your message ready. Nothing is saved on this website.</p>
    </form>
  );
}

const Head = ({ title, children }: { title: string; children: ReactNode }) => <header className="pf-head"><h2>{title}</h2><p>{children}</p></header>;
const Fold = ({ items, name }: { items: [string, string][]; name: string }) => <div className="pf-fold">{items.map(([t, d]) => <details key={t} name={name}><summary>{t}<ChevronDown size={18} aria-hidden /></summary><p>{d}</p></details>)}</div>;

/** The public services page. Inside the dashboard it is shown without its own menu and footer bar. */
export default function Portfolio({ inside }: { inside?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [service, setService] = useState<ServiceId | "">("ebay"), mobile = useMobile();
  const to = (id: string) => {
    const el = root.current?.querySelector(`#pf-${id}`), bar = document.querySelector<HTMLElement>(".pf-nav, .m-bar");
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (!el) return;
    if (!id.startsWith("row-") || !bar) return el.scrollIntoView({ behavior });
    scrollBy({ top: el.getBoundingClientRect().top - parseFloat(getComputedStyle(bar).top) - bar.offsetHeight - 14, behavior }); // clear of the bar that stays on top
  };
  return (
    <div className={`pf ${inside ? "inside" : ""}`} ref={root}>
      {!inside && <header className="pf-nav"><Brand />
        <nav aria-label="Sections">{NAV.map(([id, name]) => <button key={id} onClick={() => to(id)}>{name}</button>)}</nav>
        <a className="btn" href={whatsapp(HELLO)} {...out}><MessageCircle size={17} aria-hidden />WhatsApp</a></header>}

      <Hero as={inside ? "h2" : "h1"} to={to} open={(id) => { flushSync(() => setService(id)); to(mobile ? `row-${id}` : "services"); }} />

      <section id="pf-services" className="pf-part"><Head title="Choose where you want to sell">Each one can be setup only, or help with the daily work too.</Head>{mobile ? <ServiceList id={service} pick={setService} /> : <Services id={service || "ebay"} pick={setService} />}</section>

      <section id="pf-profit" className="pf-part"><Head title="Know your profit before you list">Many sellers forget fees, VAT and returns. Move the sliders to see what is really left.</Head><ProfitCheck /></section>

      <section id="pf-training" className="pf-part"><Head title="Learn eBay, step by step">Work on screen, from the first account to the first orders, with practice after each topic.</Head>
        <div className="pf-course pf-dark"><div className="pf-course-top"><div><h3>eBay UK advanced course</h3><p>For people who already know the basics and sell from the UK.</p></div>
          <dl><div><dd>4</dd><dt>weeks</dt></div><div><dd>20</dd><dt>classes</dt></div><div><dd>30</dd><dt>hours</dt></div></dl></div>
          <ol>{WEEKS.map(([t, d], i) => <li key={t}><b>Week {i + 1}</b><h4>{t}</h4><p>{d}</p></li>)}</ol></div>
        <div className="pf-full"><img src={coffee} width={1200} height={1440} loading="lazy" alt="The founder with a coffee, high above Sydney Harbour and its bridge" />
          <div className="card"><h3>Complete seller training</h3><p>Beginner to advanced, in ten topics.</p><Fold items={TOPICS} name="pf-topic" />
            <a className="btn" href={whatsapp("Hi, I would like to join the eBay training.")} {...out}><MessageCircle size={18} aria-hidden />Ask about joining</a></div></div>
      </section>

      <section id="pf-about" className="pf-part">
        <Head title="Meet the founder">We sell to buyers across Australia on eBay. The help on this page comes from that daily work: finding products, dealing with suppliers, answering buyers and checking the profit on every order.</Head>
        <div className="pf-photos">{PHOTOS.map(([src, w, h, place, alt]) => (
          <figure key={src}><img src={src} width={w} height={h} loading="lazy" alt={alt} />{place && <figcaption><MapPin size={15} aria-hidden />{place}</figcaption>}</figure>))}</div>
        <div className="pf-more"><p>Follow the journey, and ask your questions about selling online.</p><a className="btn soft" href={`https://www.instagram.com/${INSTAGRAM}/`} {...out}><AtSign size={18} aria-hidden />{INSTAGRAM} on Instagram</a></div>
      </section>

      <section id="pf-contact" className="pf-part">
        <Head title="Tell us what you want to build">Send the form, or talk to us directly on WhatsApp or by phone.</Head>
        <div className="pf-contact pf-dark">
          <div><h3>How it starts</h3>
            <ol>{STEPS.map(([t, d], i) => <li key={t}><b aria-hidden>{i + 1}</b><div><h4>{t}</h4><p>{d}</p></div></li>)}</ol>
            <div className="pf-talk"><p>Prefer to talk?</p><a className="pf-number" href={tel}>{PHONE}</a>
              <div className="pf-cta"><a className="btn soft" href={whatsapp(HELLO)} {...out}><MessageCircle size={18} aria-hidden />WhatsApp</a><a className="btn soft" href={tel}><Phone size={18} aria-hidden />Call</a></div></div></div>
          <Enquiry />
        </div>
      </section>

      <section className="pf-part"><Head title="Common questions">Short answers to what people ask us first.</Head>
        <div className="pf-faq">{FAQ.map(([q, a]) => <div className="card" key={q}><h4>{q}</h4><p>{a}</p></div>)}</div></section>

      <footer className="pf-foot">
        <div><Brand />
          <nav aria-label="Footer">{NAV.map(([id, name]) => <button key={id} onClick={() => to(id)}>{name}</button>)}</nav>
          <a href={tel}>{PHONE}</a></div>
        <p>This is an independent business. eBay, Amazon, TikTok Shop, Walmart, Etsy and Shopify are trademarks of their owners, and none of them sponsors or endorses this page.</p></footer>
      {!inside && <div className="pf-bar"><a className="btn" href={whatsapp(HELLO)} {...out}><MessageCircle size={18} aria-hidden />WhatsApp</a><a className="btn soft" href={tel}><Phone size={17} aria-hidden />Call</a></div>}
    </div>
  );
}
