// Keeps the whole game on the device. FILES is written by tools/stamp.mjs: run it after changing any file.
const FILES = {"account.js":"47918685afff","app.js":"4059fc46980b","armory.js":"bef0685223cf","camps.js":"bcc46a7f0f21","cutin.js":"0a9c108d52c7","dojo.js":"a5f37d38e1d4","duel.js":"a7977f5edec6","events.js":"dd7fc38976dd","explore.js":"7fa30c01f1eb","feast.js":"33191cd56ad4","first.js":"b742954ca42f","fonts/bangers-latin-400-normal.woff2":"04f54ff42ea2","fonts/barlow-condensed-latin-600-normal.woff2":"215a93c696f4","fonts/barlow-condensed-latin-700-normal.woff2":"3787a5a41917","forge.js":"e98b1a1afed1","form-fight.js":"afc115bc6452","form-tricks.js":"af72dc240991","forms-screen.js":"08815e5c2f1c","fusion.js":"979a18775fcd","game.js":"5a70f5780cd7","gang.js":"9157a58ea3ed","gps.js":"5102a58ee5dd","ground.jpg":"6e0796724260","hall.js":"160ab80484e9","height.png":"34533bab97ba","icons/apple-touch-icon.png":"705f957b717c","icons/favicon.png":"9c56bef32743","icons/icon-192.png":"606fc4d1f89e","icons/icon-512.png":"d738647bdc25","icons/maskable-512.png":"d738647bdc25","index.html":"3caca57648e7","kit.js":"b3cd70aaaba6","lineage.js":"aa16ee4885a6","loading.jpg":"5ae755a6845f","manifest.webmanifest":"538b4a415bbb","map.jpg":"263ed7e9d03b","market.js":"e930c3463c7b","memory.js":"4e97f960f6f1","mini.jpg":"e5361d753600","motion.js":"c24345716b53","ninja-armfx.js":"d1d724e3a0b0","ninja-arms.js":"40fe0681c2ff","ninja-creator.js":"10abd847e0b9","ninja-fight.js":"71bbe5b39955","ninja-fighter.js":"68e857919c3e","ninja-forms.js":"841254aac730","ninja-poses.js":"4758676bffac","ninja-sound.js":"d947ff1db07f","ninja-specials.js":"4ab4c8d155cd","ninja-techfx.js":"17530c6186f9","ninja-techs.js":"57fe4fe90df1","ninja-tricks.js":"26e3267b97ee","ninja-wardrobe.js":"666f0b77bf35","ninja-weapons.js":"8a72ff2fa2d1","ninja.glb":"1b23aca18089","online.js":"88560297ec02","pace.js":"954cdd302eaf","pad.js":"f77d4025c20e","places.js":"0263b86ba406","poses.js":"f5207eba04fd","press.js":"0b980b0df6c9","race-arts.js":"4a1a3a086366","race-fight.js":"816960517312","race-gear.js":"ce22d92a0f2d","race-moves.js":"c151e9147fad","race-tricks.js":"a06bf5d1c998","races.js":"e5332d736b16","rival.glb":"9dd99f597fc9","rivals.js":"596d4c527b78","saves.js":"d525cdeb99d9","shop.js":"17a573206d96","skills.js":"ea53c5215d0d","sky.js":"2b1090973eba","song.js":"e3a8c1c22494","song.m4a":"e9e6eab50582","soul.js":"f9eb12fb44a1","stage.js":"636b2c5c7606","techs.js":"582633f1c147","titan-body.js":"454b85e5f4d2","titans.bin":"88c71700cc08","titans.js":"be40d059d9cb","trader.js":"7986285d5174","train.js":"d6a8d6af6b92","vendor/three/core/three.core.js":"9edde002b066","vendor/three/core/three.module.js":"9052042d676c","vendor/three/jsm/loaders/GLTFLoader.js":"131c0f78c01d","vendor/three/jsm/utils/BufferGeometryUtils.js":"9fb63427ce66","vendor/three/jsm/utils/SkeletonUtils.js":"b1632a703206","wardrobe.glb":"ac525c729e21","weather.js":"31f71b268fd6","world.js":"b057ee5b07b0","world.json":"5da961110b6c","wreck.js":"304be4073023"};
const STORE = 'ninja-world', at = f => new URL(f, registration.scope).href, key = f => `${at(f)}?v=${FILES[f]}`;
const BIG = /\.(glb|png|jpg|m4a)$/;
const named = url => { const u = new URL(url), base = new URL(registration.scope); if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return null; const f = decodeURIComponent(u.pathname.slice(base.pathname.length)) || 'index.html'; return f in FILES ? f : null; };

// Right after a new version goes live, a server can still hand out an old file for a moment. Only the file that belongs to this version is kept.
const right = async (f, r) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('').startsWith(FILES[f]);
async function keep(f, cache) {
  const had = await cache.match(key(f)); if (had && (BIG.test(f) || await right(f, had))) return;
  const r = await fetch(at(f), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${f} ${r.status}`); if (!await right(f, r)) throw new Error(`${f} is from another version`);
  await cache.put(key(f), r);
}
// The code is saved before this version takes over; the models and pictures follow while the game runs.
addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(STORE); await Promise.all(Object.keys(FILES).filter(f => !BIG.test(f)).map(f => keep(f, c))); })()));
addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(STORE), now = new Set(Object.keys(FILES).map(key)); for (const r of await c.keys()) if (!now.has(r.url)) await c.delete(r); await clients.claim(); })()));

let filling = null;
const fill = async () => { const c = await caches.open(STORE); for (const f of Object.keys(FILES)) await keep(f, c); };
addEventListener('message', e => { if (e.data === 'update') skipWaiting(); if (e.data === 'fill') e.waitUntil(filling ||= fill().catch(() => {}).finally(() => { filling = null; })); });

// Safari asks for sound in pieces and plays nothing if it gets the whole file instead.
const part = async (q, r) => {
  const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range') || ''); if (!m) return r; const b = await r.blob(), from = +m[1], to = Math.min(b.size - 1, m[2] ? +m[2] : b.size - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${b.size}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type') || 'audio/mp4', 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${b.size}`, 'content-length': `${to - from + 1}` } });
};

addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const f = named(e.request.url); if (!f) return;
  e.respondWith((async () => { const c = await caches.open(STORE), hit = await c.match(key(f)); if (hit) return part(e.request, hit); const r = await fetch(e.request); if (r.status === 200) { const copy = r.clone(); e.waitUntil(right(f, copy).then(ok => ok && c.put(key(f), copy)).catch(() => {})); } return r; })());
});
