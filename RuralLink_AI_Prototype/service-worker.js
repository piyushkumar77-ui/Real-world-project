"use strict";

const CACHE_NAME = "ruralconnect-ai-v1";

const STATIC_FILES = [
    "/",
    "/static/style.css",
    "/static/script.js",
    "/static/logo.svg",
    "/static/offline.html",
    "/manifest.json"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(STATIC_FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== "GET") return;

    // API data is stored separately in IndexedDB.
    if (url.pathname.startsWith("/api/")) return;

    // External resources are not handled here.
    if (url.origin !== self.location.origin) return;

    event.respondWith(
        fetch(request)
            .then(response => {
                if (response && response.ok) {
                    const copy = response.clone();

                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(request, copy);
                    });
                }

                return response;
            })
            .catch(async () => {
                const cached = await caches.match(request);

                if (cached) return cached;

                if (request.mode === "navigate") {
                    return caches.match("/static/offline.html");
                }

                return new Response("Offline", {
                    status: 503,
                    headers: {
                        "Content-Type": "text/plain"
                    }
                });
            })
    );
});