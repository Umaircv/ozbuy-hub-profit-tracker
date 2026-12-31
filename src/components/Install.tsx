import { Download, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";

interface Offer extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
declare global { interface Window { installOffer?: Offer | null } }

const KEY = "installLater";
const WAIT = 14 * 86_400_000; // ask again two weeks after "Not now"
const ua = navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
// Browsers inside other apps can't add to the Home Screen.
const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\//.test(ua);
const installed = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

function useOffer() {
  const [offer, setOffer] = useState<Offer | null>(window.installOffer ?? null);
  useEffect(() => {
    const got = () => setOffer(window.installOffer ?? null);
    const done = () => { window.installOffer = null; setOffer(null); };
    addEventListener("installoffer", got);
    addEventListener("appinstalled", done);
    got();
    return () => { removeEventListener("installoffer", got); removeEventListener("appinstalled", done); };
  }, []);
  const install = async () => {
    const o = window.installOffer;
    if (!o) return;
    window.installOffer = null; // an offer can be used once
    await o.prompt();
    await o.userChoice;
    dispatchEvent(new Event("installoffer"));
  };
  return { offer, install };
}

export function InstallButton() {
  const { offer, install } = useOffer();
  return offer ? <button onClick={install}><Download size={17} /><span>Install app</span></button> : null;
}

export function InstallBanner() {
  const { offer, install } = useOffer();
  const [hidden, setHidden] = useState(() => installed() || Date.now() - Number(localStorage.getItem(KEY) ?? 0) < WAIT);
  if (hidden || (!offer && !ios)) return null;
  const later = () => { localStorage.setItem(KEY, String(Date.now())); setHidden(true); };
  return (
    <aside className="install" aria-label="Install the app">
      <img src="/icon-192.png?v=2" alt="" width={48} height={48} />
      <div>
        <b>Install this dashboard</b>
        {offer ? <p>Open it from your home screen like any other app.</p>
          : inApp ? <p>Open this link in Safari first, then you can add it to your Home Screen.</p>
          : <ol><li>Tap <Share size={16} aria-hidden /> <b>Share</b> in your browser</li><li>Choose <SquarePlus size={16} aria-hidden /> <b>Add to Home Screen</b></li></ol>}
        {offer && <div className="install-do"><button className="btn" onClick={() => { void install(); setHidden(true); }}>Install</button><button className="ghost" onClick={later}>Not now</button></div>}
      </div>
      <button className="icon-btn" aria-label="Not now" onClick={later}><X size={17} /></button>
    </aside>
  );
}
