const prefix = "forge:" + self.registration.scope + ":";
const key = prefix + version;
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(key)
      .then((cache) =>
        cache.addAll(
          assets.map((path) => new Request(path, { cache: "reload" })),
        ),
      ),
  ),
);
// Let active tabs finish with their current asset versions.
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== key) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  const path = req.mode === "navigate" ? "./index.html" : req;
  event.respondWith(
    caches
      .open(key)
      .then(
        async (cache) =>
          (await cache.match(path, { ignoreVary: true })) ?? fetch(req),
      ),
  );
});
