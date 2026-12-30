import "@fontsource-variable/geist";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { App } from "./App";
if (import.meta.env.PROD && "serviceWorker" in navigator) addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(console.error); });
createRoot(document.getElementById("root")!).render(<App />);
