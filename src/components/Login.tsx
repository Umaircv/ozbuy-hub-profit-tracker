import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, Moon, RefreshCw, Sun, TriangleAlert, UserRound, Wallet } from "lucide-react";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useTheme } from "../device";

const KEY = "lastUser"; // only the name, so this device can greet the person
const LINE = "M0 150 C40 146 58 118 96 122 S150 158 190 128 S250 74 292 88 S352 118 392 72 S452 34 520 22";
const POINTS = [[RefreshCw, "Live from your sheet", "New orders show up within seconds"], [Wallet, "Real profit on every order", "Sale price, source cost and ROI together"], [LockKeyhole, "View only and private", "Nobody can change your sheet from here"]] as const;
const greeting = () => { const h = new Date().getHours(); return h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

export function Login({ onDone }: { onDone(): void }) {
  const theme = useTheme();
  const [known, setKnown] = useState(() => localStorage.getItem(KEY) ?? "");
  const [name, setName] = useState(known);
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [err, setErr] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const pass = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state !== "idle") return;
    setState("busy"); setErr("");
    try {
      const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, password: pw }) });
      const b = (await r.json().catch(() => ({}))) as { error?: string; name?: string };
      if (r.ok) {
        localStorage.setItem(KEY, b.name ?? name.trim());
        setState("done"); setTimeout(onDone, 450);
        return;
      }
      setErr(b.error ?? "Could not sign in. Try again.");
      pass.current?.select(); pass.current?.focus();
    } catch { setErr("No connection. Try again."); }
    setState("idle");
  };
  const other = () => { localStorage.removeItem(KEY); setKnown(""); setName(""); setPw(""); setErr(""); };
  const keys = (e: KeyboardEvent) => setCaps(e.getModifierState("CapsLock"));

  return (
    <main className="login">
      <div className="l-card">
        <section className="l-side" aria-label="About this dashboard">
          <div className="l-brand"><img src="/icon.svg" alt="" width={44} height={44} /><span>OZBUY HUB</span></div>
          <h2>Know what every order really earned</h2>
          <svg className="l-chart" viewBox="0 0 520 180" preserveAspectRatio="none" aria-hidden>
            <defs><linearGradient id="l-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fe0b0" stopOpacity=".42" /><stop offset="1" stopColor="#5fe0b0" stopOpacity="0" /></linearGradient></defs>
            {[45, 90, 135].map((y) => <path key={y} className="l-grid" d={`M0 ${y}H520`} />)}
            <path className="l-area" d={`${LINE} V180 H0Z`} fill="url(#l-fill)" /><path className="l-line" d={LINE} pathLength={1} />
          </svg>
          <ul>{POINTS.map(([Icon, t, d]) => <li key={t}><i aria-hidden><Icon size={18} /></i><div><b>{t}</b><span>{d}</span></div></li>)}</ul>
        </section>

        <form onSubmit={submit} className={err ? "bad" : ""}>
          <button type="button" className="l-theme" aria-label={theme.dark ? "Use light mode" : "Use dark mode"} onClick={() => theme.set(theme.dark ? "light" : "dark")}>{theme.dark ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />}</button>
          {known && <b className="l-face" aria-hidden>{known[0].toUpperCase()}</b>}
          <h1>{known ? `Welcome back, ${known}` : greeting()}</h1>
          <p className="l-sub">{known ? <>Enter your password to continue. <button type="button" className="link" onClick={other}>Not you?</button></> : "Sign in to your profit dashboard."}</p>

          {known ? <input type="text" name="username" autoComplete="username" value={name} readOnly hidden /> : <>
            <label htmlFor="user">Name</label>
            <div className="l-field"><UserRound size={19} aria-hidden /><input id="user" name="username" type="text" autoComplete="username" autoCapitalize="words" autoCorrect="off" spellCheck={false} autoFocus placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} /></div></>}
          <label htmlFor="pw">Password</label>
          <div className="l-field"><LockKeyhole size={19} aria-hidden />
            <input id="pw" name="password" ref={pass} type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus={!!known} placeholder="Your password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={keys} onKeyUp={keys} onBlur={() => setCaps(false)} aria-invalid={!!err} aria-describedby="pw-err" />
            <button type="button" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow(!show)}>{show ? <EyeOff size={19} aria-hidden /> : <Eye size={19} aria-hidden />}</button></div>
          <p id="pw-err" className={`l-note ${err ? "neg" : ""}`} role="alert">{err ? <><TriangleAlert size={16} aria-hidden />{err}</> : caps ? "Caps Lock is on." : ""}</p>
          <button className={`btn l-go ${state}`} disabled={state === "idle" && (!name.trim() || !pw)} aria-busy={state === "busy"}>
            {state === "busy" ? <><RefreshCw size={18} className="spin" aria-hidden />Signing in</> : state === "done" ? <><Check size={19} aria-hidden />Signed in</> : <>Sign in<ArrowRight size={18} aria-hidden /></>}</button>
          <p className="l-foot">You stay signed in on this device for 30 days.</p>
        </form>
      </div>
    </main>
  );
}
