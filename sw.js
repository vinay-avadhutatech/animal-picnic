// Keeps a copy on the phone so the game opens without internet.
// Change the version number whenever a file changes.
const CACHE = "picnic-v5";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.png", "paint.js",
  "sounds/cow.mp3", "sounds/frog.mp3", "sounds/hen.mp3", "sounds/kitten.mp3", "sounds/monkey.mp3", "sounds/penguin.mp3", "sounds/piglet.mp3", "sounds/puppy.mp3"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache:"reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("picnic-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  e.respondWith(caches.match(e.request, { ignoreSearch:true }).then(hit => hit || fetch(e.request)));
});
