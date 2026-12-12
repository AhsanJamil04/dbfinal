/* sw: lets the site work with no connection (on a plane).
   js/offline.js fills the cache: the site's own files on every visit, the audio when someone taps "Save for offline".
   Pages, scripts and styles: network first (so updates arrive), falling back to the saved copy after 3.5 s or when offline.
   Audio: the saved copy first, answering the byte-range requests Safari's audio player makes. */
const C = 'cis3530-offline';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(/\.mp3$/.test(u.pathname) ? audio(r) : page(e, r));
});

async function audio(r) {
  const cache = await caches.open(C), hit = await cache.match(r.url); // exact: a re-recorded episode has a new ?v
  if (!hit) return fetch(r);
  const range = r.headers.get('range');
  if (!range) return hit;
  const blob = await hit.blob(), size = blob.size, m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let a = m[1] ? +m[1] : NaN, b = m[2] ? +m[2] : NaN;
  if (isNaN(a)) { a = Math.max(0, size - (b || 0)); b = size - 1; } else if (isNaN(b) || b >= size) b = size - 1;
  if (a >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(a, b + 1), {
    status: 206,
    headers: { 'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' }
  });
}

async function page(e, r) {
  const cache = await caches.open(C), nav = r.mode === 'navigate';
  const hit = (await cache.match(r, { ignoreSearch: nav })) || (nav ? await cache.match(new URL('index.html', self.registration.scope).href) : undefined);
  const got = fetch(r);
  e.waitUntil(got.then(res => res.ok && res.type === 'basic' ? cache.put(r, res.clone()) : null).catch(() => {}));
  const net = got.then(res => res.ok || !hit ? res : hit);
  if (!hit) return net;
  return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3500))]);
}
