// What the player owns and carries: coins, weapons and items, and the weapons in both fighters' hands.
//   G.armory.hold('katana')        puts it in the ninja's hands without choosing it (the shop does this to show things)
//   G.armory.use('katana')         chooses a weapon or item the player owns
//   G.armory.buy('great')          pays for it and chooses it; false when there are not enough coins
//   G.armory.earn(150)             coins from a fight
// Saved in ninja-game-v1 as weapon, tool, owned, earned and paid. Coins are what was ever earned minus what the owned things cost and what was paid for other things,
// so two phones can be joined without losing or doubling anything. Changing a price changes what owners have left.
import * as THREE from 'three';
import { Arms } from './ninja-arms.js';
import { Tricks, puff } from './ninja-tricks.js';
import { WEAPONS, TOOLS, lifeOf, buildWeapon, buildTool, buildChain } from './ninja-weapons.js';
import { STEPS, MATS, LEGEND } from './forge.js';
import { TRUE } from './bond.js';
import { brandOf, dress } from './brands.js';
import { graft, readCode, titleOf } from './fuse.js';
import { ARTS, throwTool } from './ninja-armfx.js';
export const PRICE = { fists: 0, katana: 0, chucks: 200, staff: 250, twin: 350, sickle: 450, naginata: 550, great: 800, club: 950, ki: 1500, shuriken: 700, living: 1200, kunai: 80, star: 120, smoke: 160, food: 220, wind: 260, bomb: 320 };
// Coins for a win, listed Easy, Normal, Hard. A loss pays a tenth, and a rematch with a beaten rival half.
export const PURSE = { practice: [40, 70, 110], rival: [150, 250, 400] };
// The living sword: how much damage it has to deal for its next level, 1 to 20. Every fourth level is a new body.
export const growth = xp => { let level = 1, left = Math.max(0, xp); while (level < 20 && left >= 260 + 55 * level) left -= 260 + 55 * level++; return { level, stage: Math.min(5, 1 + Math.floor((level - 1) / 4)), part: level < 20 ? left / (260 + 55 * level) : 1 }; };
export const NO_TOOL = { id: 'none', name: 'Energy shot' };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), find = id => WEAPONS.find(w => w.id === id) || TOOLS.find(t => t.id === id), spent = (owned, forged = {}) => [...owned].reduce((n, id) => n + PRICE[id], 0) + used(forged, 'coins'), used = (forged, k) => Object.values(forged).reduce((n, s) => n + STEPS.slice(0, s).reduce((m, c) => m + (c[k] || 0), 0), 0);

export function makeArmory(G, kept, rivals) {
  const { hero, stage, fx, renderer } = G, arms = new Arms(hero, stage.scene); arms.hero = true; arms.tricks = new Tricks(hero, stage.scene, fx);
  const known = L => (Array.isArray(L) ? L : []).filter(id => id in PRICE), owned = new Set(['fists', 'katana', ...known(kept.owned)]); let foe = null, holding = ''; const forged = {}, found = {}, learn = s => { for (const id in LEGEND) { const n = Math.round(+s?.forged?.[id]) || 0; if (n > 0 && owned.has(id)) forged[id] = Math.min(3, Math.max(forged[id] || 0, n)); } for (const k of MATS) found[k] = Math.max(found[k] || 0, used(forged, k), Math.round(+s?.mats?.[k]) || 0); }; learn(kept); arms.steps = id => forged[id] || 0; let fed = Math.max(0, +kept.fed || 0), eaten = 0; const life = () => growth(fed); arms.stages = () => life().stage;
  let weapon = WEAPONS.find(w => w.id === kept.weapon && owned.has(w.id)) || WEAPONS[1], tool = TOOLS.find(t => t.id === kept.tool && owned.has(t.id)) || null;
  // whoever had beaten rivals before there were coins gets paid for them
  let paid = Math.max(0, Math.round(+kept.paid) || 0), earned = Number.isFinite(kept.earned) ? kept.earned : [...G.beaten].reduce((n, i) => n + (PURSE.rival[rivals[i]] || 0), 0); const settle = () => { earned = Math.max(Math.round(earned), spent(owned, forged) + paid); }; settle();
  let second = typeof kept.second === 'string' ? kept.second : ''; const other = () => { const L = mine(WEAPONS).filter(w => w !== weapon); return L.find(w => w.id === second) || L.find(w => w.id !== 'fists') || L[0] || null; };
  const cycle = (L, now) => L[(L.indexOf(now) + 1) % L.length], mine = L => L.filter(x => owned.has(x.id));

  // ---------- little pictures of everything, each drawn once with the real model
  const W = 148, H = 156, pics = {}; let studio = null;
  const shoot = (o, turn, close) => {
    if (!studio) { const s = new THREE.Scene(), d = new THREE.DirectionalLight('#ffffff', 2.6); d.position.set(2, 4, 3); s.add(new THREE.HemisphereLight('#ffffff', '#8a6ab0', 1.7), d); studio = { s, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, -5, 5), shot: new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px: new Uint8Array(W * H * 4), was: new THREE.Color() }; }
    const { s, cam, shot, px, was } = studio, spin = new THREE.Group(), g = new THREE.Group(); spin.add(o); spin.rotation.y = -Math.PI / 2 + 0.3; g.add(spin); g.rotation.z = -turn; s.add(g); g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V()), z = b.getSize(V()), k = Math.max(z.x / W, z.y / H) * (close ? 0.30 : 0.56); if (close) c.copy(spin.localToWorld(V(0, close, 0)).setZ(0)); Object.assign(cam, { left: c.x - W * k, right: c.x + W * k, top: c.y + H * k, bottom: c.y - H * k }); cam.updateProjectionMatrix();
    renderer.getClearColor(was); const alpha = renderer.getClearAlpha(); renderer.setClearColor('#000', 0); renderer.setRenderTarget(shot); renderer.clear(); renderer.render(s, cam); renderer.readRenderTargetPixels(shot, 0, 0, W, H, px); renderer.setRenderTarget(null); renderer.setClearColor(was, alpha); s.remove(g);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); x.putImageData(im, 0, 0); return cv;
  };
  const sketch = id => {
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = W; cv.height = H; x.translate(74, 80); x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = '#0d0b14';
    if (id === 'none') { const g = x.createRadialGradient(0, 0, 4, 0, 0, 44); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#8ff4f8'); g.addColorStop(1, '#35e0e6'); x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fillStyle = g; x.stroke(); x.fill(); return cv; }
    const r = (a, b, w, h, q, f) => { x.beginPath(); x.roundRect(a, b, w, h, q); x.fillStyle = f; x.stroke(); x.fill(); }; r(-26, 18, 52, 38, 6, '#1f2a63'); r(-26, 14, 52, 12, 4, '#f0b440'); r(-36, -32, 72, 52, 14, '#f0b283'); for (let i = 0; i < 4; i++) r(-37 + i * 19, -38, 18, 34, 8, '#f7c39a'); r(-30, -6, 44, 18, 9, '#f7c39a'); return cv;
  };
  const picture = id => pics[id === 'living' ? `living${life().stage}` : id] ||= id === 'none' || id === 'fists' ? sketch(id) : TOOLS.some(t => t.id === id) ? shoot(buildTool(id), id === 'food' ? 0 : 0.5) : shoot(display(id, life().stage), id === 'sickle' || id === 'chucks' ? 0.1 : 0.62, id === 'shuriken' ? 0 : { naginata: 1.02, staff: 0.52 }[id]);

  // what was just picked up, for a moment at the edge of the picture
  let popT = 0, cycling = false; const recent = {}; const pop = loot => { const e = document.getElementById('loot'); for (const k of MATS) if (loot[k]) recent[k] = (recent[k] || 0) + loot[k]; e.replaceChildren(...MATS.filter(k => recent[k]).flatMap(k => [Object.assign(document.createElement('i'), { className: k }), `+${recent[k]}`])); e.classList.add('on'); clearTimeout(popT); popT = setTimeout(() => { e.classList.remove('on'); for (const k in recent) delete recent[k]; }, 1800); };
  const api = {
    arms, owned, foe: null, get weapon() { return weapon; }, get tool() { return tool; },
    // the other weapon that is carried: the last one used. swapped(id): the fight has changed to it
    get second() { return other(); }, swapped(id) { second = weapon.id; weapon = find(id); holding = id; G.save(); api.refresh(); }, titleOf: id => api.nameOf(find(id)), get earned() { return earned; }, get coins() { return Math.max(0, earned - spent(owned, forged) - paid); }, get armed() { return arms.id !== 'fists'; },
    paint(cv, id) { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(G.fuses?.on(id) ? G.fuses.picture(G.fuses.on(id)) : G.brands?.on(id) ? G.brands.picture(brandOf(id, G.brands.on(id)).n) : picture(id), 0, 0, cv.width, cv.height); },
    hold(id, quiet = true) { arms.equip(id, { quiet }); holding = id; }, holdOwn() { api.hold(weapon.id); },
    use(id) { const x = find(id); if (id !== 'none' && !owned.has(id)) return; if (WEAPONS.includes(x)) { if (x !== weapon && (!cycling || second === id)) second = weapon.id; weapon = x; api.hold(id); } else tool = x || null; G.save(); api.refresh(); },
    buy(id) { if (owned.has(id) || api.coins < PRICE[id]) return false; owned.add(id); api.use(id); return true; },
    // the living sword eats the damage it deals. Returns 1 for a new level, 2 for a new body
    get life() { return life(); }, feed(n) { const was = life(); fed += Math.max(0, n) || 0; const now = life(); if (now.level === was.level) { if ((eaten += n) > 400) { eaten = 0; G.save(); } return 0; } G.save(); if (now.stage === was.stage) return 1; if (arms.id === 'living') arms.equip('living', { quiet: true }); api.refresh(); return 2; },
    infoOf: w => w.id === 'living' ? lifeOf(life().stage) : w,
    // ---------- materials, and forging a weapon one step further
    step: id => forged[id] || 0, nameOf: w => G.fuses?.on(w.id) ? titleOf(G.fuses.on(w.id)) : G.brands?.on(w.id) ? brandOf(w.id, G.brands.on(w.id)).name : w.id === G.bond?.id && G.bond.stage >= 4 ? TRUE[w.id] : forged[w.id] >= 3 ? LEGEND[w.id][0] : api.infoOf(w).name, colorOf: w => G.brands?.on(w.id) ? brandOf(w.id, G.brands.on(w.id)).color : forged[w.id] >= 3 ? LEGEND[w.id][1] : w.color && api.infoOf(w).color,
    get mats() { return Object.fromEntries(MATS.map(k => [k, Math.max(0, found[k] - used(forged, k))])); },
    get forged() { return WEAPONS.map(w => forged[w.id] || 0).join(''); },
    gather(loot, show = true) { const L = MATS.filter(k => loot[k] > 0); for (const k of L) found[k] += Math.round(loot[k]); if (!L.length) return ''; G.save(); if (show) pop(loot); else api.refresh(); return `+${L.map(k => `${loot[k]} ${k}`).join(', +')}.`; },
    needs: id => id in LEGEND && owned.has(id) ? STEPS[forged[id] || 0] || null : null,
    canForge(id) { const c = api.needs(id), m = api.mats; return !!c && api.coins >= c.coins && MATS.every(k => m[k] >= (c[k] || 0)); },
    forge(id) { if (!api.canForge(id)) return 0; forged[id] = (forged[id] || 0) + 1; arms.restep(); G.save(); api.refresh(); return forged[id]; },
    // a gift: owned without costing anything
    grant(id, use = false) { if (!owned.has(id)) { earned += PRICE[id]; owned.add(id); } if (use) api.use(id); else { G.save(); api.refresh(); } },
    // coins for things that are not in PRICE, and a weapon for less than its price: both from the trader
    pay(n) { if (api.coins < n) return false; paid += Math.round(n); G.save(); api.refresh(); return true; }, bargain(id, price) { if (owned.has(id) || api.coins < price) return false; earned += PRICE[id] - price; owned.add(id); api.use(id); return true; }, portrait(b, second = 0) { const id = b.base, m = buildWeapon(id, life().stage), g = display(id, life().stage); for (const h of ['right', 'left']) if (m[h] && !(h === 'left' && m.chain)) { const L = [b.kind >= 0 && dress(m, h, id, b.kind), second && graft(m, h, second)].filter(Boolean); for (const c of L) { c.step(1.7, false); if (h === 'left') c.position.z = 0.30; g.add(c); } } if (second) g.scale.setScalar(0.8); return shoot(g, id === 'sickle' || id === 'chucks' ? 0.1 : 0.62, id === 'shuriken' ? 0 : { naginata: 1.02, staff: 0.52 }[id]); }, snap: (o, turn, close) => shoot(o, turn, close),
    earn(n) { earned += Math.round(n); G.save(); api.refresh(); },
    get weapons() { return mine(WEAPONS); }, get tools() { return [NO_TOOL, ...mine(TOOLS)]; },
    nextWeapon() { cycling = true; api.use(cycle(mine(WEAPONS), weapon).id); cycling = false; return weapon; }, nextTool() { api.use(cycle([NO_TOOL, ...mine(TOOLS)], tool || NO_TOOL).id); return tool || NO_TOOL; },
    // the sound of a swing with what is in hand
    whoosh(heavy = false) { const w = arms.info; G.sound.play(!api.armed ? heavy ? 'bigswing' : 'swing' : w.energy ? 'kiswing' : w.heavy || heavy ? 'bigswing' : w.edge ? 'slash' : 'swing'); }, drawn(w = arms.info) { G.sound.play(w.energy ? 'kiswing' : w.id === 'sickle' ? 'chain' : 'draw'); },
    rivalReady(rival) { api.foe = foe = new Arms(rival, stage.scene); foe.tricks = new Tricks(rival, stage.scene, fx); },
    keep: () => ({ weapon: weapon.id, second: other()?.id || null, tool: tool?.id || null, owned: [...owned], earned, paid, forged: { ...forged }, mats: { ...found }, fed: Math.round(fed) }),
    // things from a save code or another phone are added to what is here
    join(s) { for (const id of known(s.owned)) owned.add(id); if (Number.isFinite(s.earned)) earned = Math.max(earned, s.earned); if (Number.isFinite(s.fed)) fed = Math.max(fed, s.fed); paid = Math.max(paid, Math.round(+s.paid) || 0); learn(s); settle(); if (owned.has(s.weapon)) weapon = WEAPONS.find(w => w.id === s.weapon) || weapon; if ('tool' in s) tool = TOOLS.find(t => t.id === s.tool && owned.has(t.id)) || null; api.holdOwn(); api.refresh(); },
    // everything on the page that shows coins or what is carried
    refresh() { document.querySelectorAll('.coins').forEach(e => { e.lastChild.textContent = api.coins; }); const m = api.mats; document.querySelectorAll('.mats').forEach(e => { for (const k of MATS) e.querySelector(`.${k}`).nextSibling.textContent = m[k]; }); for (const [b, id, name] of [['swap', weapon.id, api.nameOf(weapon)], ['swapt', tool?.id || 'none', (tool || NO_TOOL).name]]) { const e = document.getElementById(b); e.setAttribute('aria-label', `Change ${b === 'swap' ? 'weapon' : 'item'}: ${name}`); const bk = b === 'swap' && G.brands?.on(id) || 0, face = (id === 'living' ? id + life().stage : id) + (bk || ''); if (e.dataset.id !== face) { e.dataset.id = face; api.paint(e.firstElementChild, id); } } document.getElementById('swap').hidden = mine(WEAPONS).length < 2; document.getElementById('swapt').hidden = !mine(TOOLS).length; document.querySelector('#acts [data-k=shot]').textContent = !tool ? 'Shot' : tool.id === 'food' ? 'Eat' : 'Throw'; },
  };

  // ---------- weapon moves with no opponent: in the shop and in the open world they aim at a point, or at a training dummy
  const F = { show: true, n: hero, combo: 0, get pos() { return hero.object.position; }, get form() { return hero.form; }, get weapon() { return arms.info; }, tool: null, chest: o => hero.bone('Chest', o) };
  const mark = { pos: V(0, 0, 3), chest: o => o.set(0, 1.2, 0).add(mark.pos), away: false, dead: true, safe: 9, down: false, n: { current: 'Idle', play() {} }, take() { api.onMark?.(); } };
  api.solo = {
    mark, g: { fx, sound: G.sound, slowmo() {}, shake() {}, emit() {}, bound() {} },
    // solid: something stands there that can be hit
    aim(at, solid = false) { mark.pos.copy(at).setY(0); mark.dead = !solid; mark.safe = solid ? 0 : 9; arms.tricks.act = { f: F, foe: mark, g: api.solo.g }; },
    hit(h, thrown = null) {
      const g = api.solo.g; if (h.move === 'Art') ARTS[arms.id](F, mark, g, hero.beat, hero.beats); else if (thrown && h.move === 'Shot') { F.tool = thrown; throwTool(F, mark, g); }
      else if (h.move === 'Eat') { G.sound.play('eat'); fx.ring(F.pos.clone().setY(0.05), '#7dff8a', { size: 1.4, life: 0.5 }); fx.spray(F.chest(V()), ['#7dff8a', '#ffffff'], { n: 14, speed: 1.6, gravity: -3, life: 0.8, shape: 'dot', size: 0.035 }); }
    },
    // the great shuriken is lying out there: be where it is
    jump() { const S = F.star; if (!S || S.phase === 2 || !hero.moves.T_land) return false; arms.tricks.act = { f: F, foe: mark, g: api.solo.g }; const from = F.pos.clone(); puff(fx, from, 0.9); arms.tricks.goto(S.pos.clone().setY(F.pos.y), false); S.gone = true; arms.away = false; hero.rest = 'Idle'; hero.play('T_land'); G.sound.play('vanish'); fx.flash(F.chest(V()), arms.color, 1); return true; },
    end() { arms.tricks.clear(); arms.tricks.act = null; },
  };
  api.holdOwn(); api.refresh(); return api;
}

// A weapon laid out to be looked at: both blades of a pair, and the chain of a chain weapon.
export function display(id, stage = 1) {
  const m = buildWeapon(id, stage), g = new THREE.Group(); g.add(m.right); if (m.left) { m.left.position.z = 0.30; g.add(m.left); } if (!m.chain) return g;
  const C = buildChain(m.chain), M = new THREE.Object3D(), n = C.links, at = i => { const u = i / n; return m.chain.stick ? V(0, 0.17 + 0.05 * Math.sin(u * 3.1), u * 0.14) : V(0, -0.16 + 0.34 * u + 0.05 * Math.sin(u * 14), -0.10 - 0.16 * Math.sin(u * 3)); };
  for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); M.position.copy(a).lerp(b, 0.5); M.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); M.scale.setScalar(m.chain.stick ? 1 : 0.9); M.updateMatrix(); C.mesh.setMatrixAt(i, M.matrix); }
  C.mesh.instanceMatrix.needsUpdate = true; C.end.position.copy(at(n)); g.add(C.root); return g;
}
