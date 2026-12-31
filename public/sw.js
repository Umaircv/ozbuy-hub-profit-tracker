// Lets the app install and open quickly. Order data (/api) is never stored on the device.
const CACHE = "shell-v3";
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/theme.js", "/icon.svg"])));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function save(key, res) {
  const c = await caches.open(CACHE);
  await c.put(key, res);
  const old = (await c.keys()).filter((r) => new URL(r.url).pathname.startsWith("/assets/"));
  await Promise.all(old.slice(0, Math.max(0, old.length - 40)).map((r) => c.delete(r)));
}
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const page = e.request.mode === "navigate";
  const key = page ? (url.pathname.startsWith("/portfolio") ? "/portfolio" : "/") : e.request; // two separate pages
  e.respondWith((async () => {
    // Files in /assets have a unique name per version, so a saved copy is always right.
    if (url.pathname.startsWith("/assets/")) {
      const hit = await caches.match(key);
      if (hit) return hit;
    }
    try {
      const res = await fetch(e.request);
      const html = (res.headers.get("content-type") || "").includes("text/html");
      if (res.ok && !res.redirected && html === page) e.waitUntil(save(key, res.clone()));
      return res;
    } catch (err) {
      const hit = await caches.match(key);
      if (hit) return hit;
      throw err;
    }
  })());
});
