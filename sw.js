// ponytail: simple cache-first SW; bump VERSION on any file change to invalidate.
const VERSION = 'teleng-v7';
const FILES = ['./', 'index.html', 'app.js', 'logic.js', 'lessons.js', 'manifest.webmanifest', 'icon-180.png',
  'img/arjun.jpg', 'img/siddhu.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
