// Build substitutes the versioned cache name and the full list of offline assets.
const cacheName = "__CACHE_NAME__";
const files = /* precache */ [];
const scope = self.registration.scope;
const shell = new URL("index.html", scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        files.map(
          (path) => new Request(new URL(path, scope), { cache: "reload" }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) => key.startsWith("training-tracker-") && key !== cacheName,
          )
          .map((key) => caches.delete(key)),
      );
      // Only the explicit update link opts into refreshing an already open page.
      const windows = await self.clients.matchAll({ type: "window" });
      void Promise.all(
        windows
          .filter(
            (client) =>
              client.url.startsWith(scope) &&
              new URL(client.url).searchParams.has("update"),
          )
          .map((client) => client.navigate(client.url).catch(() => null)),
      );
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      if (request.mode === "navigate") {
        try {
          const response = await fetch(request, { cache: "no-cache" });
          if (response.ok) return response;
        } catch {
          /* Use the last complete offline build. */
        }
        return (await cache.match(shell)) || Response.error();
      }
      return (
        (await cache.match(request, { ignoreVary: true })) || fetch(request)
      );
    })(),
  );
});
