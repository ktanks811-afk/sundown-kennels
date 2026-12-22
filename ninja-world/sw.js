// Keeps the whole game on the device. FILES is written by tools/stamp.mjs: run it after changing any file.
const FILES = {"account.js":"47918685afff","app.js":"4059fc46980b","armory.js":"86217f9c9aca","dojo.js":"0095a2bb4a41","duel.js":"de4b2d173606","explore.js":"f164a88080e2","first.js":"a930714d14e7","fonts/bangers-latin-400-normal.woff2":"04f54ff42ea2","fonts/barlow-condensed-latin-600-normal.woff2":"215a93c696f4","fonts/barlow-condensed-latin-700-normal.woff2":"3787a5a41917","game.js":"74ceb1448bd4","gps.js":"e08aa7ffe50c","ground.jpg":"6e0796724260","hall.js":"160ab80484e9","height.png":"34533bab97ba","icons/apple-touch-icon.png":"705f957b717c","icons/favicon.png":"9c56bef32743","icons/icon-192.png":"606fc4d1f89e","icons/icon-512.png":"d738647bdc25","icons/maskable-512.png":"d738647bdc25","index.html":"f984270eb4b7","kit.js":"b3cd70aaaba6","manifest.webmanifest":"538b4a415bbb","map.jpg":"263ed7e9d03b","market.js":"dea757cbe6d0","mini.jpg":"e5361d753600","motion.js":"c24345716b53","ninja-armfx.js":"aa7c1a5bb3a9","ninja-arms.js":"b47c1d56853a","ninja-creator.js":"6d74d61486f5","ninja-fight.js":"4d3903efc9cf","ninja-fighter.js":"0cab39a8ee6c","ninja-forms.js":"84ad9d7c8408","ninja-poses.js":"4758676bffac","ninja-sound.js":"388e2459717c","ninja-specials.js":"9e0bd4d26e0e","ninja-tricks.js":"d8b2066d86e4","ninja-wardrobe.js":"45adfbecf6fd","ninja-weapons.js":"7443efc103c2","ninja.glb":"1b23aca18089","online.js":"7d14685e9bfc","pace.js":"954cdd302eaf","pad.js":"55e3e724463c","places.js":"dd753434c819","rival.glb":"9dd99f597fc9","rivals.js":"25810dcf6731","saves.js":"d525cdeb99d9","shop.js":"17a573206d96","skills.js":"50a32e64f071","stage.js":"455bcb9d7f5c","train.js":"54c181c80f8a","vendor/three/core/three.core.js":"9edde002b066","vendor/three/core/three.module.js":"9052042d676c","vendor/three/jsm/loaders/GLTFLoader.js":"131c0f78c01d","vendor/three/jsm/utils/BufferGeometryUtils.js":"9fb63427ce66","vendor/three/jsm/utils/SkeletonUtils.js":"b1632a703206","wardrobe.glb":"ac525c729e21","world.js":"a2f660cf2513","world.json":"5da961110b6c"};
const STORE = 'ninja-world', at = f => new URL(f, registration.scope).href, key = f => `${at(f)}?v=${FILES[f]}`;
const BIG = /\.(glb|png|jpg)$/;
const named = url => { const u = new URL(url), base = new URL(registration.scope); if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return null; const f = decodeURIComponent(u.pathname.slice(base.pathname.length)) || 'index.html'; return f in FILES ? f : null; };

async function keep(f, cache) {
  if (await cache.match(key(f))) return;
  const r = await fetch(at(f), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${f} ${r.status}`);
  await cache.put(key(f), r);
}
// The code is saved before this version takes over; the models and pictures follow while the game runs.
addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(STORE); await Promise.all(Object.keys(FILES).filter(f => !BIG.test(f)).map(f => keep(f, c))); })()));
addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(STORE), now = new Set(Object.keys(FILES).map(key)); for (const r of await c.keys()) if (!now.has(r.url)) await c.delete(r); await clients.claim(); })()));

let filling = null;
const fill = async () => { const c = await caches.open(STORE); for (const f of Object.keys(FILES)) await keep(f, c); };
addEventListener('message', e => { if (e.data === 'update') skipWaiting(); if (e.data === 'fill') e.waitUntil(filling ||= fill().catch(() => {}).finally(() => { filling = null; })); });

addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const f = named(e.request.url); if (!f) return;
  e.respondWith((async () => { const c = await caches.open(STORE), hit = await c.match(key(f)); if (hit) return hit; const r = await fetch(e.request); if (r.status === 200) e.waitUntil(c.put(key(f), r.clone()).catch(() => {})); return r; })());
});
