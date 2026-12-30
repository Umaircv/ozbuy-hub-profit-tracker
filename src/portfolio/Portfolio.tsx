import { ArrowRight, AtSign, Check, ChevronDown, MessageCircle, Package, Palette, Phone, ShoppingBag, Store, Tag, Video } from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";
import { FAQ, INSTAGRAM, PHONE, SERVICES, TOPICS, WEEKS, whatsapp } from "./content";
import ebay from "./ebay.webp";
import miami from "./miami.webp";
import "./portfolio.css";
import sunset from "./sunset.webp";
import sydney from "./sydney.webp";

const LOOK = { ebay: [Tag, "#2f7df6"], amazon: [Package, "#f2872c"], tiktok: [Video, "#e0457b"], walmart: [Store, "#0f9fb3"], etsy: [Palette, "#8a5cf0"], shopify: [ShoppingBag, "#12a070"] } as const;
const HELLO = "Hi OZBUY HUB, I would like to talk about my online store.";
const NAV = [["services", "Services"], ["training", "Training"], ["about", "About"], ["contact", "Contact"]] as const;
const out = { target: "_blank", rel: "noopener noreferrer" };

function Enquiry() {
  const [f, setF] = useState({ name: "", service: "", stage: "", note: "" });
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="pf-form" onSubmit={(e) => {
      e.preventDefault();
      const lines = [`Hi OZBUY HUB, my name is ${f.name.trim()}.`, `I need help with: ${f.service}`, f.stage && `Where I am now: ${f.stage}`, f.note.trim()];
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

/** The public services page. Inside the dashboard it is shown without its own menu and footer bar. */
export default function Portfolio({ inside }: { inside?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const to = (id: string) => root.current?.querySelector(`#pf-${id}`)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const Title = inside ? "h2" : "h1";
  return (
    <div className={`pf ${inside ? "inside" : ""}`} ref={root}>
      {!inside && <header className="pf-nav"><span className="pf-brand"><img src="/icon.svg" alt="" width={34} height={34} />OZBUY HUB</span>
        <nav aria-label="Sections">{NAV.map(([id, name]) => <button key={id} onClick={() => to(id)}>{name}</button>)}</nav>
        <a className="btn" href={whatsapp(HELLO)} {...out}><MessageCircle size={17} aria-hidden />WhatsApp</a></header>}

      <section className="pf-hero card">
        <div>
          <Title>Start and run your store on eBay, Amazon or TikTok Shop</Title>
          <p>Account setup, product research, listings and daily orders. Let us help you run it, or learn to do it yourself.</p>
          <div className="pf-cta"><a className="btn" href={whatsapp(HELLO)} {...out}><MessageCircle size={18} aria-hidden />Talk on WhatsApp</a><button className="btn soft" onClick={() => to("services")}>See services</button></div>
        </div>
        <img src={sunset} width={450} height={725} alt="The founder of OZBUY HUB speaking into a small microphone on a beach promenade at sunset" />
      </section>

      <section id="pf-services" className="pf-part"><h2>Services</h2><p className="pf-lead">Pick a marketplace. Each one can be setup only, or help with the daily work too.</p>
        <div className="pf-services">{SERVICES.map((s) => { const [Icon, color] = LOOK[s.id]; return (
          <article key={s.id} className={`card s-card-${s.id}`} style={{ "--t": color } as CSSProperties}>
            <div><i className="tile" aria-hidden><Icon size={20} /></i><h3>{s.name}</h3><p>{s.line}</p>
              <ul>{s.points.map((x) => <li key={x}><Check size={16} aria-hidden />{x}</li>)}</ul>
              <a href={whatsapp(`Hi OZBUY HUB, I would like to ask about ${s.name}.`)} {...out}>Ask about {s.name}<ArrowRight size={16} aria-hidden /></a></div>
            {s.id === "ebay" && <img src={ebay} width={460} height={440} loading="lazy" alt="The founder explaining eBay selling to the camera" />}
          </article>); })}</div>
      </section>

      <section id="pf-training" className="pf-part"><h2>eBay training</h2><p className="pf-lead">Learn the work step by step, on screen, with practice after each topic.</p>
        <div className="pf-train">
          <div className="card"><h3>Complete seller training</h3><p>Beginner to advanced, in ten topics.</p>
            <div className="pf-topics">{TOPICS.map(([t, d], i) => <details key={t} name="pf-topic"><summary><b>{i + 1}</b>{t}<ChevronDown size={17} aria-hidden /></summary><p>{d}</p></details>)}</div></div>
          <div className="card"><h3>eBay UK advanced course</h3><p>For people who already know the basics and sell from the UK.</p>
            <dl className="pf-facts"><div><dd>4</dd><dt>weeks</dt></div><div><dd>20</dd><dt>classes</dt></div><div><dd>90</dd><dt>minutes each</dt></div></dl>
            <ol className="pf-weeks">{WEEKS.map(([t, d], i) => <li key={t}><b>Week {i + 1}</b><div><h4>{t}</h4><p>{d}</p></div></li>)}</ol>
            <a className="btn wide" href={whatsapp("Hi OZBUY HUB, I would like to join the eBay training.")} {...out}>Ask about joining</a></div>
        </div>
      </section>

      <section id="pf-about" className="pf-part pf-about card">
        <div className="pf-photos"><img src={sydney} width={392} height={600} loading="lazy" alt="The founder at Sydney Harbour with the Opera House behind" /><img src={miami} width={460} height={695} loading="lazy" alt="The founder at night in Brickell, Miami" /></div>
        <div><h2>Meet the founder</h2>
          <p>OZBUY HUB sells to buyers across Australia on eBay. The help on this page comes from that daily work: finding products, dealing with suppliers, answering buyers and checking the profit on every order.</p>
          <p>Follow the journey, and ask your questions about selling online, on Instagram.</p>
          <a className="btn soft" href={`https://www.instagram.com/${INSTAGRAM}/`} {...out}><AtSign size={18} aria-hidden />{INSTAGRAM} on Instagram</a></div>
      </section>

      <section id="pf-contact" className="pf-part"><h2>Tell us what you want to build</h2>
        <div className="pf-contact"><div className="card"><Enquiry /></div>
          <div className="pf-side"><div className="card pf-call"><h3>Prefer to talk?</h3><p>Call or message us directly.</p><strong>{PHONE}</strong>
            <div className="pf-cta"><a className="btn" href={whatsapp(HELLO)} {...out}><MessageCircle size={18} aria-hidden />WhatsApp</a><a className="btn soft" href={`tel:${PHONE.replace(/ /g, "")}`}><Phone size={17} aria-hidden />Call</a></div></div>
            <div className="card"><h3>Common questions</h3><div className="pf-topics">{FAQ.map(([q, a]) => <details key={q} name="pf-faq"><summary>{q}<ChevronDown size={17} aria-hidden /></summary><p>{a}</p></details>)}</div></div></div>
        </div>
      </section>

      <footer className="pf-foot"><p>OZBUY HUB is an independent business. eBay, Amazon, TikTok Shop, Walmart, Etsy and Shopify are trademarks of their owners, and none of them sponsors or endorses this page.</p></footer>
      {!inside && <div className="pf-bar"><a className="btn" href={whatsapp(HELLO)} {...out}><MessageCircle size={18} aria-hidden />WhatsApp</a><a className="btn soft" href={`tel:${PHONE.replace(/ /g, "")}`}><Phone size={17} aria-hidden />Call</a></div>}
    </div>
  );
}
