const CACHE = "party-games-v2";
const CORE = [
    "./",
    "index.html",
    "manifest.webmanifest",
    "shared/app.css",
    "shared/icons/icon-192.png",
    "shared/icons/icon-512.png",
    "shared/icons/apple-touch-icon.png",
    "bingo/",
    "bingo/app.css",
    "bingo/app.js",
    "bingo/tiles.json",
    "who-am-i/",
    "who-am-i/app.css",
    "who-am-i/app.js",
    "who-am-i/characters.json",
    "verse-relay/",
    "verse-relay/app.css",
    "verse-relay/app.js",
    "verse-relay/verses.json",
];

self.addEventListener("install", (e) => {
    e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((url) => new Request(url, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
    e.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim()),
    );
});

// Stale-while-revalidate: instant/offline loads, refreshed in the background.
self.addEventListener("fetch", (e) => {
    const req = e.request;
    if (req.method !== "GET") {
        return;
    }
    e.respondWith(
        caches.open(CACHE).then(async (cache) => {
            const cached = await cache.match(req, { ignoreSearch: true });
            const network = fetch(req)
                .then((res) => {
                    if (res.ok && (res.type === "basic" || res.type === "cors")) {
                        cache.put(req, res.clone());
                    }
                    return res;
                })
                .catch(() => cached);
            return cached || network;
        }),
    );
});
