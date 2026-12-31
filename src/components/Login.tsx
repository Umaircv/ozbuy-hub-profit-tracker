import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, Moon, RefreshCw, Sun, TriangleAlert, UserRound } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useTheme } from "../device";
import { LoginScene } from "./LoginScene";

const KEY = "lastUser"; // only the name, so this device can greet the person
const TITLE = "Sellers Dashboard", HEADLINE = "Know what every order really earned";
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

  useEffect(() => { const before = document.title; document.title = TITLE; return () => { document.title = before; }; }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state !== "idle") return;
    setState("busy"); setErr("");
    try {
      const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, password: pw }) });
      const b = (await r.json().catch(() => ({}))) as { error?: string; name?: string };
      if (r.ok) {
        localStorage.setItem(KEY, b.name ?? name.trim());
        setState("done"); setTimeout(onDone, 750);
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
      <LoginScene up={state === "done"} />
      <header className="l-brand"><img src="/icon.svg" alt="" width={44} height={44} /><span>{TITLE}</span></header>
      <h2 className="l-head" aria-label={HEADLINE}>{HEADLINE.split(" ").map((w, i) => <span key={i} aria-hidden><i style={{ animationDelay: `${0.15 + i * 0.07}s` }}>{w}</i></span>)}</h2>
      <div className={`l-card ${state}`}>
        <form onSubmit={submit} className={err ? "bad" : ""}>
          <button type="button" className="l-theme" aria-label={theme.dark ? "Use light mode" : "Use dark mode"} onClick={() => theme.set(theme.dark ? "light" : "dark")}>{theme.dark ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />}</button>
          {known && <b className="l-face" aria-hidden>{known[0].toUpperCase()}</b>}
          <h1>{known ? `Welcome back, ${known}` : greeting()}</h1>
          <p className="l-sub">{known ? <>Enter your password to continue. <button type="button" className="link" onClick={other}>Not you?</button></> : "Sign in to continue."}</p>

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
