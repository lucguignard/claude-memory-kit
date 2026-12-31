// Hors ligne (au magasin, le réseau passe mal) : la page passe d'abord par le réseau, les dessins et polices par le cache.
const N = "diners-2", FIXE = ["/", "/progres.js", "/titre.woff2", "/texte.woff2", "/icon-192.png", ...["orange", "courgette", "betterave", "radis", "concombre", "carotte"].map(x => `/d/${x}.webp`)];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(N).then(c => c.addAll(FIXE))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== N).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname === "/manifest.webmanifest") return;
  const garder = r => { if (r.ok) { const k = r.clone(); caches.open(N).then(c => c.put(u.pathname, k)); } return r; };
  if (/\.(webp|woff2|png)$/.test(u.pathname)) e.respondWith(caches.match(u.pathname).then(r => r || fetch(e.request).then(garder)));
  else e.respondWith(fetch(e.request).then(garder).catch(() => caches.match(u.pathname)));
});
// Rappels : chaque message reçu montre toujours une notification (sinon l'iPhone coupe l'abonnement).
self.addEventListener("push", e => {
  let m = {}; try { m = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m.titre || "Mes dîners", { body: m.texte || "", icon: "/icon-192.png", tag: m.tag || "rappel", lang: "fr", data: { vue: m.vue || "" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const vue = (e.notification.data || {}).vue || "";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => {
    const c = l.find(x => new URL(x.url).origin === location.origin);
    if (c) { c.postMessage({ aller: vue }); return c.focus(); }
    return clients.openWindow(vue ? "/?v=" + vue : "/");
  }));
});
