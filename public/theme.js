var darkMode = matchMedia("(prefers-color-scheme: dark)");
window.applyTheme = function () {
  var t = localStorage.getItem("theme"), dark = t ? t === "dark" : darkMode.matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.content = dark ? "#0a100e" : "#e6eeeb"; });
  dispatchEvent(new Event("themechange"));
};
window.applyTheme();
darkMode.addEventListener("change", window.applyTheme);
// Chrome can offer the install before the app has loaded, so keep the offer.
addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  window.installOffer = e;
  dispatchEvent(new Event("installoffer"));
});
// While a new version is still spreading, one of the page's files can be missing for a moment. Try again instead of staying blank.
(function () {
  var waiting = false;
  function again() {
    var n = +sessionStorage.getItem("retries") || 0;
    if (waiting || n >= 20) return;
    waiting = true;
    setTimeout(function () { sessionStorage.setItem("retries", n + 1); location.reload(); }, n < 3 ? 1500 : 5000);
  }
  addEventListener("error", function (e) { var t = e.target; if (t && (t.tagName === "SCRIPT" || t.tagName === "LINK") && /\/assets\//.test(t.src || t.href)) again(); }, true);
  addEventListener("vite:preloadError", again);
  addEventListener("load", function () { setTimeout(function () { if (!waiting) sessionStorage.removeItem("retries"); }, 3000); });
})();
