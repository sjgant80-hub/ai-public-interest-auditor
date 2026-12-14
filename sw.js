// sw.js: after the first visit the page loads and runs from this device, offline. Only this page's own files are kept, and this
// worker touches only caches named "ai-public-interest-auditor-". Nothing a visitor pastes is ever sent to, or kept by, it.
const CACHE = 'ai-public-interest-auditor-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'data/run.json', 'data/published.json', 'data/gates.json', 'data/run-first-seal.json'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {})));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ai-public-interest-auditor-') && k !== CACHE).map((k) => caches.delete(k))))));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.includes('/ai-public-interest-auditor/')) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); return r; }).catch(() => caches.match(e.request)));
});
