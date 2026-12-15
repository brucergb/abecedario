// Service worker: guarda toda la app para usarla sin internet.
// VERSION y precache.json los actualiza tools/precache.py (correrlo después de cada cambio).
//
// Cómo se actualiza:
// - precache.json trae el hash de cada archivo; solo se bajan los que cambiaron (los demás se
//   copian de la versión anterior) y siempre del servidor, sin la caché del navegador.
// - Si la descarga se corta (cerraron la app), la siguiente vez sigue donde se quedó.
// - Al terminar de bajar, la versión nueva se activa sola; la app recarga la página hasta que está
//   en una pantalla segura (perfiles, menú, zona de papás), nunca a media actividad. Mientras
//   tanto, la página vieja puede tomar audios o imágenes de la versión nueva (son compatibles).
//   Se intentó dejarla "esperando" y activarla con un mensaje, pero en Chrome a veces
//   skipWaiting() se quedaba colgado y la versión nueva nunca entraba.
const VERSION = "27dc7cc74b";
const CACHE = "abecedario-" + VERSION;
const MANIFIESTO = "__manifiesto";
const PARALELO = 6;

const avisar = async (msg) => {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg);
};

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const man = await (await fetch("precache.json", { cache: "no-store" })).json();
    const nuevo = await caches.open(CACHE);
    // archivos guardados de versiones anteriores que no cambiaron
    const previos = {};
    for (const k of await caches.keys()) {
      if (k === CACHE || !k.startsWith("abecedario-")) continue;
      const c = await caches.open(k);
      const r = await c.match(MANIFIESTO);
      if (!r) continue; // versiones anteriores a la 1.0 no tienen manifiesto: se baja todo
      for (const [ruta, h] of Object.entries((await r.json()).archivos)) {
        if (man.archivos[ruta] === h && !previos[ruta]) previos[ruta] = c;
      }
    }
    const rutas = Object.keys(man.archivos);
    const cola = [...rutas];
    let hechos = 0;
    const trabajador = async () => {
      while (cola.length) {
        const ruta = cola.shift();
        const url = new URL(ruta, self.registration.scope).href;
        if (!(await nuevo.match(url))) { // si ya está, es de un intento anterior que se cortó
          let resp = previos[ruta] && (await previos[ruta].match(url));
          if (!resp) {
            resp = await fetch(`${url}?v=${man.archivos[ruta]}`, { cache: "no-store" });
            if (!resp.ok) throw new Error(`${ruta}: ${resp.status}`);
          }
          await nuevo.put(url, resp);
        }
        hechos++;
        if (hechos % 20 === 0 || hechos === rutas.length) void avisar({ tipo: "progreso", hechos, total: rutas.length });
      }
    };
    await Promise.all(Array.from({ length: PARALELO }, trabajador));
    await nuevo.put(MANIFIESTO, new Response(JSON.stringify(man)));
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
    // solo de la caché de esta versión, para no mezclar archivos de dos versiones
    const c = await caches.open(CACHE);
    const enCache = await c.match(e.request, { ignoreSearch: true });
    if (enCache) return enCache;
    try {
      return await fetch(e.request);
    } catch {
      if (e.request.mode === "navigate") return c.match(new URL("./", self.registration.scope).href);
      throw new Error("sin conexión");
    }
  })());
});
