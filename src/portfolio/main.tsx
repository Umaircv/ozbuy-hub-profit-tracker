import "@fontsource-variable/geist";
import "../styles.css";
import { createRoot } from "react-dom/client";
import Portfolio from "./Portfolio";
createRoot(document.getElementById("root")!).render(<main><Portfolio /></main>);

// A tab left open picks up a new version when the visitor comes back to it, unless they have started the form.
const mine = document.querySelector<HTMLScriptElement>('script[src*="/assets/portfolio-"]')?.getAttribute("src");
if (mine) document.addEventListener("visibilitychange", async () => {
  if (document.hidden || [...document.querySelectorAll<HTMLInputElement>(".pf-form input, .pf-form textarea")].some((x) => x.value)) return;
  const page = await fetch("/portfolio", { cache: "no-store" }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
  if (page.includes("/assets/portfolio-") && !page.includes(mine)) location.reload();
});
