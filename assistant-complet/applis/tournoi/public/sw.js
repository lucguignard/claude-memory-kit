// Rend la page installable comme une appli. Aucun cache : tout passe par le réseau, résultats toujours frais.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
