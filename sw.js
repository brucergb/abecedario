// Service worker: guarda toda la app para usarla sin internet.
// VERSION y precache.json los actualiza tools/precache.py (correrlo después de cada cambio).
const VERSION = "611d331b0b";
const CACHE = "abecedario-" + VERSION;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const lista = await (await fetch("precache.json", { cache: "no-store" })).json();
    const c = await caches.open(CACHE);
    // de a poco para no saturar conexiones lentas del teléfono
    for (let i = 0; i < lista.length; i += 20) await c.addAll(lista.slice(i, i + 20));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith((async () => {
    const enCache = await caches.match(e.request, { ignoreSearch: true });
    if (enCache) return enCache;
    try {
      return await fetch(e.request);
    } catch {
      if (e.request.mode === "navigate") return caches.match("./");
      throw new Error("sin conexión");
    }
  })());
});
