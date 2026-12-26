// Guarda la app en el teléfono: así abre al instante y funciona aunque el PC esté apagado.
// Las preguntas van siempre a Google por internet; las órdenes al PC, solo si está encendido.
const CACHE = "jarvis-v6";
const ARCHIVOS = ["./", "index.html", "mapa.html", "manifest.webmanifest", "icono-192.png", "icono-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Archivos de la app: primero la red (para recibir mejoras) pero sin esperar más de 2,5 s;
// si el PC está apagado o no hay conexión, la copia guardada. La API nunca se guarda.
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;
  e.respondWith((async () => {
    const guardada = await caches.match(e.request, {ignoreSearch: true});
    const red = fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; }
      return guardada || r;   // PC apagado: Tailscale responde con error (502) -> copia guardada
    });
    if (!guardada) return red;
    const espera = new Promise(res => setTimeout(() => res(guardada), 2500));
    return Promise.race([red.catch(() => guardada), espera]);
  })());
});
