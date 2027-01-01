const API = new URL(location).searchParams.get("api");
self.addEventListener("push", e => e.waitUntil((async () => {
  let m = {};
  try {
    const sub = await self.registration.pushManager.getSubscription();
    m = await (await fetch(API + "?msg=" + encodeURIComponent(sub.endpoint))).json();
  } catch {}
  await self.registration.showNotification(m.title || "Habitz", { body: m.body || "Time to check in.", icon: "icon-192.png" });
})()));
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(clients.openWindow("./")); });
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
self.addEventListener("fetch", () => {});
