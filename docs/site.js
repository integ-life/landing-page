// The page language is decided by the URL (/, /zh/, /es/ …; see scripts/build-locales.mjs). Nothing here
// rewrites the page into another language. This file only retires the legacy root-scope service worker and,
// on the English pages, offers the reader's browser language once as a plain link.

async function retireLegacyServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  try {
    const hadController = Boolean(navigator.serviceWorker.controller);
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));

    if ("caches" in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
    }

    if (hadController && sessionStorage.getItem("legacy-pwa-retired") !== "true") {
      sessionStorage.setItem("legacy-pwa-retired", "true");
      window.location.reload();
    }
  } catch (error) {
    console.warn("Unable to retire the legacy service worker", error);
  }
}

// One-time hint, never a redirect: on an English page, a reader whose browser prefers another language that
// this page exists in sees one dismissible link to it. Choosing a language or closing the hint ends it for good.
function offerBrowserLanguage() {
  const KEY = "integ-life-language-hint";
  const remember = () => { try { localStorage.setItem(KEY, "done"); } catch (error) { /* private mode */ } };
  const links = [...document.querySelectorAll(".language-menu a[hreflang]")];
  links.forEach((link) => link.addEventListener("click", remember));
  if (document.documentElement.lang !== "en") return;
  try { if (localStorage.getItem(KEY)) return; } catch (error) { return; }

  const base = (navigator.language || "en").toLowerCase().split("-")[0];
  if (base === "en") return;
  const match = links.find((link) => link.lang.toLowerCase().split("-")[0] === base);
  if (!match) return;

  const hint = document.createElement("p");
  hint.className = "language-hint";
  const link = document.createElement("a");
  link.href = match.href;
  link.lang = match.lang;
  link.hreflang = match.hreflang;
  link.textContent = `${match.textContent} →`;
  link.addEventListener("click", remember);
  const close = document.createElement("button");
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  close.textContent = "×";
  close.addEventListener("click", () => { remember(); hint.remove(); });
  hint.append(link, close);
  document.body.prepend(hint);
}

offerBrowserLanguage();
void retireLegacyServiceWorker();
