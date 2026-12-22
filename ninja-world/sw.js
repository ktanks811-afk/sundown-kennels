// Keeps the whole game on the device. FILES is written by tools/stamp.mjs: run it after changing any file.
const FILES = {"account.js":"47918685afff","app.js":"4059fc46980b","armory.js":"d76d2e753dc3","camps.js":"bcc46a7f0f21","cutin.js":"0a9c108d52c7","dojo.js":"7a1d5ab4636c","duel.js":"f5976bdabf14","events.js":"c27d1de524e5","explore.js":"970b22cd7f4b","first.js":"b742954ca42f","fonts/bangers-latin-400-normal.woff2":"04f54ff42ea2","fonts/barlow-condensed-latin-600-normal.woff2":"215a93c696f4","fonts/barlow-condensed-latin-700-normal.woff2":"3787a5a41917","forge.js":"e98b1a1afed1","game.js":"1076913309fb","gang.js":"9157a58ea3ed","gps.js":"5102a58ee5dd","ground.jpg":"6e0796724260","hall.js":"160ab80484e9","height.png":"34533bab97ba","icons/apple-touch-icon.png":"705f957b717c","icons/favicon.png":"9c56bef32743","icons/icon-192.png":"606fc4d1f89e","icons/icon-512.png":"d738647bdc25","icons/maskable-512.png":"d738647bdc25","index.html":"b729272c84c8","kit.js":"b3cd70aaaba6","lineage.js":"ec211cd91036","manifest.webmanifest":"538b4a415bbb","map.jpg":"263ed7e9d03b","market.js":"8f5f9de66600","memory.js":"4e97f960f6f1","mini.jpg":"e5361d753600","motion.js":"c24345716b53","ninja-armfx.js":"aa7c1a5bb3a9","ninja-arms.js":"5cea3ca619af","ninja-creator.js":"6d74d61486f5","ninja-fight.js":"3c0b1347b347","ninja-fighter.js":"39c9b4bd4f7c","ninja-forms.js":"7832c70050a9","ninja-poses.js":"4758676bffac","ninja-sound.js":"650c4ce78af7","ninja-specials.js":"fb7800673494","ninja-tricks.js":"d8b2066d86e4","ninja-wardrobe.js":"666f0b77bf35","ninja-weapons.js":"7443efc103c2","ninja.glb":"1b23aca18089","online.js":"d810d2b891d5","pace.js":"954cdd302eaf","pad.js":"58b24d14b61d","places.js":"0263b86ba406","poses.js":"f5207eba04fd","press.js":"3d747434b889","race-arts.js":"a2d3f06186b8","race-fight.js":"64a48aea2417","race-gear.js":"fdb1b5748193","race-moves.js":"c151e9147fad","race-tricks.js":"2e4237d78600","races.js":"e5332d736b16","rival.glb":"9dd99f597fc9","rivals.js":"596d4c527b78","saves.js":"d525cdeb99d9","shop.js":"17a573206d96","skills.js":"fce5cd11d518","stage.js":"b17de26fc8a0","trader.js":"7986285d5174","train.js":"e5553572cdaa","vendor/three/core/three.core.js":"9edde002b066","vendor/three/core/three.module.js":"9052042d676c","vendor/three/jsm/loaders/GLTFLoader.js":"131c0f78c01d","vendor/three/jsm/utils/BufferGeometryUtils.js":"9fb63427ce66","vendor/three/jsm/utils/SkeletonUtils.js":"b1632a703206","wardrobe.glb":"ac525c729e21","weather.js":"31f71b268fd6","world.js":"b057ee5b07b0","world.json":"5da961110b6c","wreck.js":"b337dbe29abb"};
const STORE = 'ninja-world', at = f => new URL(f, registration.scope).href, key = f => `${at(f)}?v=${FILES[f]}`;
const BIG = /\.(glb|png|jpg)$/;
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

addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const f = named(e.request.url); if (!f) return;
  e.respondWith((async () => { const c = await caches.open(STORE), hit = await c.match(key(f)); if (hit) return hit; const r = await fetch(e.request); if (r.status === 200) { const copy = r.clone(); e.waitUntil(right(f, copy).then(ok => ok && c.put(key(f), copy)).catch(() => {})); } return r; })());
});
