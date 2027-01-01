import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { PrefsProvider } from "./prefs";
import "./static-base.css";
import "./theme.css";
import { initMotion } from "./motion";
import { initMoaz } from "./moaz";

// Apply saved theme/language before first paint (splash covers the rest).
try {
  const savedTheme = localStorage.getItem("qwafel-theme");
  document.documentElement.dataset.theme =
    savedTheme === "dark" || savedTheme === "light"
      ? savedTheme
      : window.matchMedia?.("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  if (localStorage.getItem("qwafel-lang") === "en") {
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  }
} catch {}

// Ramadan icon: on for the whole Hijri month of Ramadan (month 9) and off
// automatically from 1 Shawwal (Eid al-Fitr), every year — no fixed
// Gregorian dates in code, since Ramadan follows the Hijri calendar.
// ?ramadan-icon=1 / =0 forces it on/off for preview and testing.
const originalIconHrefs = new Map<HTMLLinkElement, string>();
function isRamadanNow(): boolean {
  try {
    const forced = new URLSearchParams(window.location.search).get("ramadan-icon");
    if (forced === "1") return true;
    if (forced === "0") return false;
    const month = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      month: "numeric",
    }).format(new Date());
    return Number(month) === 9;
  } catch {
    return false;
  }
}
function applyRamadanIcon() {
  const ramadan = isRamadanNow();
  document.documentElement.dataset.ramadan = ramadan ? "1" : "0";
  const links = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"], link[rel="manifest"]',
  );
  links.forEach((link) => {
    if (!originalIconHrefs.has(link)) originalIconHrefs.set(link, link.href);
    if (!ramadan) {
      link.href = originalIconHrefs.get(link)!;
    } else if (link.rel === "manifest") {
      link.href = new URL("manifest-ramadan.webmanifest", window.location.href).href;
    } else {
      link.type = "image/svg+xml";
      link.href = new URL("ramadan-icon.svg", window.location.href).href;
    }
  });
}
applyRamadanIcon();
// A tab left open across the Eid boundary switches back on its own.
window.setInterval(applyRamadanIcon, 60 * 60 * 1000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") applyRamadanIcon();
});

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

// Smooth same-document transitions between sections (View Transitions API),
// with a plain anchor jump as the fallback and reduced-motion respected.
document.addEventListener("click", (event) => {
  const anchor = (event.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
  if (!anchor || event.defaultPrevented || event.metaKey || event.ctrlKey) return;
  const id = anchor.getAttribute("href")?.slice(1);
  if (!id) return;
  const target = document.getElementById(id);
  const start = (document as any).startViewTransition?.bind(document);
  if (!target || !start || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  event.preventDefault();
  start(() => {
    history.pushState(null, "", `#${id}`);
    target.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start" });
  });
});

// "New version available" prompt: never reload under the user (session and
// half-filled forms survive); offer the update and let them choose.
let updateBannerShown = false;
function showUpdateBanner() {
  if (updateBannerShown || document.getElementById("qwafel-update-banner")) return;
  updateBannerShown = true;
  const bar = document.createElement("div");
  bar.id = "qwafel-update-banner";
  bar.setAttribute("role", "status");
  bar.style.cssText =
    "position:fixed;inset-inline:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;display:flex;gap:10px;align-items:center;justify-content:space-between;background:#013a75;color:#fff;border-radius:16px;padding:12px 16px;box-shadow:0 18px 40px -18px rgba(1,42,85,.65);font-family:inherit;max-width:560px;margin-inline:auto";
  const en = (() => { try { return localStorage.getItem("qwafel-lang") === "en"; } catch { return false; } })();
  bar.dir = en ? "ltr" : "rtl";
  const text = document.createElement("span");
  text.textContent = en ? "A new version of the site is ready." : "في نسخة جديدة من الموقع جاهزة.";
  text.style.cssText = "font-weight:700;font-size:14px";
  const actions = document.createElement("span");
  actions.style.cssText = "display:flex;gap:8px;flex-shrink:0";
  const update = document.createElement("button");
  update.type = "button";
  update.textContent = en ? "Update now" : "تحديث الآن";
  update.style.cssText =
    "background:#0fa396;color:#fff;border:0;border-radius:999px;padding:8px 16px;font-weight:800;cursor:pointer;font-family:inherit";
  update.addEventListener("click", () => window.location.reload());
  const later = document.createElement("button");
  later.type = "button";
  later.textContent = en ? "Later" : "بعدين";
  later.style.cssText =
    "background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;font-family:inherit";
  later.addEventListener("click", () => bar.remove());
  actions.append(update, later);
  bar.append(text, actions);
  document.body.appendChild(bar);
}

async function checkForNewVersion() {
  try {
    const current = document.querySelector<HTMLScriptElement>('script[src*="assets/index-"]')?.src ?? "";
    const currentName = current.match(/assets\/index-[^?"]+\.js/)?.[0];
    if (!currentName) return;
    const res = await fetch(new URL("index.html", window.location.href), { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!res.ok) return;
    const html = await res.text();
    const latestName = html.match(/assets\/index-[^?"]+\.js/)?.[0];
    if (latestName && latestName !== currentName) showUpdateBanner();
  } catch {
    // Offline or transient failure: stay silent, next check will retry.
  }
}
window.addEventListener("load", () => {
  window.setTimeout(checkForNewVersion, 15000);
  window.setInterval(checkForNewVersion, 60 * 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void checkForNewVersion();
  });
});

// Register the service worker on load (not only for push) so the PWA is
// installable and the shell works offline. Network-first in sw.js keeps
// content fresh; the cache is only an offline fallback.
if ("serviceWorker" in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  if (hadController) {
    navigator.serviceWorker.addEventListener("controllerchange", showUpdateBanner);
  }
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(new URL("sw.js", window.location.href))
      .then((reg) => {
        window.setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
      })
      .catch(() => {});
  });
}


// Hide the splash once React has painted; safety timeout so it never sticks.
function hideSplash() {
  const splash = document.getElementById("qwafel-splash");
  if (!splash || splash.classList.contains("qwafel-splash-hide")) return;
  splash.classList.add("qwafel-splash-hide");
  window.setTimeout(() => splash.remove(), 500);
}
window.setTimeout(hideSplash, 6000);

initMotion();
initMoaz();
createRoot(rootEl).render(
  <StrictMode>
    <div className="hatch-space-root" data-hatch-space-root>
      <PrefsProvider><App /></PrefsProvider>
    </div>
  </StrictMode>,
);

requestAnimationFrame(() => requestAnimationFrame(hideSplash));
