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
