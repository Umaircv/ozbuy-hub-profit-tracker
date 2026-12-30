import { ArrowUp, Sparkles, Square } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Drawer } from "./ui";

export interface Msg { role: "user" | "assistant"; content: string; error?: boolean }
const STARTERS = ["Which products should I raise the price on?", "Why did profit change compared with last month?", "What should I fix first today?", "Which products deserve more promotion?"];

const inline = (s: string): ReactNode[] => s.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>));
function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) out.push(<ul key={out.length}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = []; };
  for (const line of text.split("\n")) {
    const b = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)/);
    if (b) { list.push(b[1]); continue; }
    flush();
    if (line.trim()) out.push(<p key={out.length}>{inline(line.replace(/^#+\s*/, ""))}</p>);
  }
  flush();
  return <>{out}</>;
}

export function Chat({ enabled, view, msgs, setMsgs, first, onClose }: { enabled: boolean; view: string; msgs: Msg[]; setMsgs(f: (m: Msg[]) => Msg[]): void; first: string | null; onClose(): void }) {
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const ask = async (q: string) => {
    if (!q.trim() || abort.current) return;
    setDraft("");
    const history = [...msgs.filter((m) => !m.error), { role: "user" as const, content: q.trim() }];
    setMsgs((m) => [...m, { role: "user", content: q.trim() }, { role: "assistant", content: "" }]);
    setStatus("Thinking");
    const ctl = (abort.current = new AbortController());
    const patch = (f: (m: Msg) => Msg) => setMsgs((m) => [...m.slice(0, -1), f(m[m.length - 1])]);
    try {
      const r = await fetch("/api/chat", { method: "POST", signal: ctl.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ view, messages: history }) });
      if (!r.ok || !r.body) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "The AI didn't answer. Try again.");
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split("\n");
        buf = lines.pop()!;
        for (const l of lines.filter(Boolean)) {
          const e = JSON.parse(l) as { text?: string; status?: string; error?: string };
          if (e.text) { setStatus(null); patch((m) => ({ ...m, content: m.content + e.text })); }
          if (e.status) setStatus(e.status);
          if (e.error) throw new Error(e.error);
        }
      }
    } catch (e) {
      const stopped = ctl.signal.aborted;
      patch((m) => (stopped ? { ...m, content: m.content || "Stopped." } : { role: "assistant", error: true, content: e instanceof TypeError ? "Lost connection. Try again." : e instanceof Error ? e.message : "Something went wrong." }));
    } finally {
      abort.current = null;
      setStatus(null);
    }
  };

  useEffect(() => { if (first && enabled && !started.current) { started.current = true; void ask(first); } });
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, status]);

  return (
    <Drawer label="Ask AI" onClose={onClose}>
      <div className="chat">
        <header><Sparkles size={18} aria-hidden /><h2>Ask AI</h2></header>
        <div className="chat-log" aria-live="polite">
          {!enabled ? <div className="chat-off"><h3>AI answers are off</h3><p>Add your OpenAI key in Cloudflare as <code>OPENAI_API_KEY</code> to ask questions here. The patterns and suggestions on the AI insights page work without it.</p></div>
            : msgs.length === 0 ? <div className="starters"><p>Ask about your orders in English or Roman Urdu. Customer names and addresses are never sent to the AI.</p>{STARTERS.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>
            : msgs.map((m, i) => (m.role === "user" || m.content) && <div key={i} className={`msg ${m.role} ${m.error ? "err" : ""}`}>{m.role === "user" ? m.content : <Rich text={m.content} />}</div>)}
          {status && <p className="thinking">{status}<span>…</span></p>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (abort.current) abort.current.abort(); else void ask(draft); }}>
          <textarea aria-label="Your question" placeholder="Ask about sales, products or profit" rows={1} value={draft} disabled={!enabled} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(draft); } }} />
          <button className="send" aria-label={status !== null || abort.current ? "Stop" : "Send"} disabled={!enabled || (!draft.trim() && !abort.current)}>{abort.current ? <Square size={15} /> : <ArrowUp size={18} />}</button>
        </form>
      </div>
    </Drawer>
  );
}
