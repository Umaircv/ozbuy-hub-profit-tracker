var t = localStorage.getItem("theme");
document.documentElement.dataset.theme = t || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
// Chrome can offer the install before the app has loaded, so keep the offer.
addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  window.installOffer = e;
  dispatchEvent(new Event("installoffer"));
});
