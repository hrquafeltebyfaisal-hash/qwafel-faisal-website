const API = "https://qwafel-faisal-website.hr-quafeltebyfaisal.workers.dev";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    let title = "فعالية جديدة في قوافل رسالة فيصل";
    let body = "اتفتحت فعالية جديدة. ادخل بوابة المتطوعين وقدم.";
    let tag = "qwafel-new-event";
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
