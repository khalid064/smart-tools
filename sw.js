const CACHE_NAME = "fable-v8-vertical-transparent-cards";

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./style.css",
  "./script.js",
  "./motion.js",
  "./assets/tool-icons/image-to-pdf.svg",
  "./assets/tool-icons/merge-pdf.svg",
  "./assets/tool-icons/split-pdf.svg",
  "./assets/tool-icons/pdf-to-images.svg",
  "./assets/tool-icons/compress-pdf.svg",
  "./assets/tool-icons/rotate-pdf.svg",
  "./assets/tool-icons/image-compressor.svg",
  "./assets/tool-icons/image-resizer.svg",
  "./assets/tool-icons/image-converter.svg",
  "./assets/tool-icons/qr-scanner.svg",
  "./assets/tool-icons/qr-generator.svg",
  "./assets/tool-icons/calculator.svg",
  "./assets/tool-icons/unit-converter.svg",
  "./assets/tool-icons/stopwatch.svg",
  "./assets/tool-icons/age-calculator.svg",
  "./assets/tool-icons/color-picker.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.map(key =>
          key !== CACHE_NAME ? caches.delete(key) : Promise.resolve()
        )
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).catch(() => caches.match("./"));
    })
  );
});
