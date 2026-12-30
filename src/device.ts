import { useEffect, useState, useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "auto";
declare global { interface Window { applyTheme(): void } }
const listen = (f: () => void) => { addEventListener("themechange", f); return () => removeEventListener("themechange", f); };
export function useTheme() {
  const choice = useSyncExternalStore(listen, () => (localStorage.getItem("theme") ?? "auto") as Theme);
  const dark = useSyncExternalStore(listen, () => document.documentElement.dataset.theme === "dark");
  const set = (t: Theme) => { if (t === "auto") localStorage.removeItem("theme"); else localStorage.setItem("theme", t); window.applyTheme(); };
  return { choice, dark, set };
}

export function useMobile() {
  const q = "(max-width: 700px)";
  const [is, setIs] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => setIs(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return is;
}
