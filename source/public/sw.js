const API = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    let title = "فعالية جديدة في قوافل رسالة فيصل";
    let body = "اتفتحت فعالية جديدة. ادخل بوابة المتطوعين وقدم.";
    let tag = "qwafel-new-event";
    let url = "./";
    // إشعار يدوي من الأدمن: العنوان والنص واللينك جايين في الـpayload نفسه
    try {
      const data = event.data ? event.data.json() : null;
      if (data && data.title) {
        title = data.title;
        body = data.body || "";
        tag = data.tag || "qwafel-broadcast";
        url = data.url || "./";
        await self.registration.showNotification(title, {
          body, tag,
          icon: "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/icon-192.png",
          badge: "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/icon-192.png",
          dir: "rtl", lang: "ar", data: { url },
        });
        return;
      }
    } catch {}
    try {
      const res = await fetch(`${API}/api/public/latest-event`, { cache: "no-store" });
      const json = await res.json();
      const e = json?.data?.event;
      if (e) {
        title = `فعالية جديدة: ${e.title}`;
        body = `${e.date}${e.end_date && e.end_date !== e.date ? ` لحد ${e.end_date}` : ""}${e.location ? ` · ${e.location}` : ""}. ادخل وقدم.`;
        tag = `qwafel-event-${e.id}`;
      }
    } catch {}
    await self.registration.showNotification(title, {
      body,
      tag,
      icon: "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/icon-192.png",
      badge: "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev/icon-192.png",
      dir: "rtl",
      lang: "ar",
      data: { url: "./" },
    });
  })());
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL(event.notification.data?.url || "./", self.registration.scope).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) return client.focus();
    }
    return self.clients.openWindow(url);
  })());
});

// Offline fallback: network-first for navigations/assets, cache as backup.
const CACHE = "qwafel-shell-v4";
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  // Worker-served photos/logo: versioned URLs (?v=), cache-first; bump ?v= when a photo changes.
  if (url.origin === API && (url.pathname.startsWith("/img/") || url.pathname === "/logo.png")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(event.request);
      if (hit) return hit;
      const res = await fetch(event.request);
      if (res.ok) cache.put(event.request, res.clone()).catch(() => {});
      return res;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;
  // Hashed build assets never change under the same name: cache-first.
  if (url.pathname.includes("/assets/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(event.request, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(event.request);
      if (res.ok) cache.put(event.request, res.clone()).catch(() => {});
      return res;
    })());
    return;
  }
  event.respondWith((async () => {
    try {
      const res = await fetch(event.request);
      const cache = await caches.open(CACHE);
      cache.put(event.request, res.clone()).catch(() => {});
      return res;
    } catch {
      const cached = await caches.match(event.request, { ignoreSearch: true });
      if (cached) return cached;
      if (event.request.mode === "navigate") {
        const shell = await caches.match(new URL("./", self.registration.scope).href, { ignoreSearch: true });
        if (shell) return shell;
      }
      throw new Error("offline");
    }
  })());
});
