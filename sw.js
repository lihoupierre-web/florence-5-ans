// Hors connexion : l'app, trip.json et les photos sont mis en cache à l'installation.
// Changer VERSION à chaque mise en ligne pour que les téléphones récupèrent la nouvelle version.
const VERSION = "v19";
const CACHE = "florence-" + VERSION;
const SHELL = ["./", "index.html", "styles.css", "app.js", "manifest.webmanifest", "data/trip.json",
  "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/icon-maskable-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: "reload" : sans ça, addAll peut reprendre l'ancien fichier dans le cache HTTP (GitHub Pages le garde 10 min).
    await cache.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
    const trip = await (await cache.match("data/trip.json")).json();
    await cache.addAll([...trip.places, ...(trip.dishes || [])].filter((p) => p.photo).map((p) => p.photo.src));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k.startsWith("florence-")) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (url.origin !== location.origin && !isFont) return; // Maps, Google : réseau seulement

  // trip.json : réseau d'abord (pour avoir les dernières infos), cache si hors ligne.
  if (url.pathname.endsWith("/data/trip.json")) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req)));
    return;
  }

  // Le reste (app, photos, polices) : cache d'abord, puis réseau, et on garde une copie.
  e.respondWith(caches.match(req, { ignoreSearch: url.origin === location.origin }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => (req.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
