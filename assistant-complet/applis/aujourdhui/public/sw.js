self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(n.titre || 'Aujourd’hui', { body: n.texte || '', icon: '/icone-180.png', silent: true, data: { vers: n.vers || 'jour' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = '/#' + e.notification.data.vers;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { if (!l.length) return self.clients.openWindow(url); await l[0].focus(); l[0].postMessage(e.notification.data.vers); }));
});
