// The new races: 24 bodies nobody in this world has had before (relics.js), each in five breeds, 120 in all.
//   clanOf(race, line)      line 1 to 12 of one of the ten old races (race-fight.js, saves and the line still know the old race it descends from), or null for line 0
//   clanAt(n)               by its number 0 to 119;  CLANS all of them
//   dressClan(form, line)   a race form as this race wears it: body, colours, name and special
//   clanTraits(race, line, stage)   the small signs outside a form
//   traitsOf(fighter)       what it can do in a fight: its own race, the two biggest souls in it, and its weapon (brands.js)
// clanMeet, clanLanded, clanLive, clanSpeed: the traits at work, called by race-fight.js. Everybody decides about their own health, so each works on the phone of the ninja it changes.
// Saved and sent as `line` beside the race. The order is progress: only add at the end.
import { splitCode } from './own-name.js';
import * as THREE from 'three';
import { RACES, raceOf } from './races.js';
const TAG = (id, mark, story, hue, names) => ({ id, mark, story, hue, names });
// hue: of its two colours, and how light the second one is
const BODIES = [
  TAG('gears', '機', 'Somebody wound them up a thousand years ago and never came back to turn the key. They still tick.', [0.11, 0.50], ['Cogfox', 'Ironwound', 'Brasswyrm', 'Clockwing', 'Tickfang']),
  TAG('jelly', '月', 'They drift. They have always drifted. The light inside them is the last thing a sailor sees.', [0.52, 0.86], ['Moonjelly', 'Driftbell', 'Lumenveil', 'Tidelantern', 'Glasswraith']),
  TAG('glass', '蝶', 'A cathedral burned, and its windows learned to fly before they could fall.', [0.88, 0.47], ['Prismoth', 'Stainwing', 'Vitrael', 'Panefly', 'Rosewindow']),
  TAG('hole', '黒', 'A star died in their chest. Everything near them leans in a little.', [0.76, 0.09], ['Singulon', 'Nullheart', 'Eventide', 'Gravemass', 'Lightless']),
  TAG('ribs', '骸', 'They wear their bones on the outside, so nobody can ever break them in secret.', [0.10, 0.98], ['Marrowkin', 'Ribcage', 'Ossuar', 'Bonewing', 'Carrion']),
  TAG('tree', '桜', 'Buried as a seed, forgotten, and very patient. Spring comes when they say so.', [0.93, 0.33], ['Bloomstone', 'Rootdeep', 'Petalrot', 'Dawnbough', 'Gravewood']),
  TAG('sting', '蠍', 'The desert made one promise to them: whoever strikes first, they strike last.', [0.13, 0.80], ['Dunetail', 'Stingking', 'Scorpyre', 'Venomcrest', 'Sandreaver']),
  TAG('mirror', '鏡', 'Break one and there are seven. Nobody has found the first one yet.', [0.55, 0.92], ['Shardself', 'Silverface', 'Manyme', 'Glint', 'Echopane']),
  TAG('hood', '蛇', 'They sway, you sway. By then it is already over.', [0.36, 0.14], ['Hoodfang', 'Kobranox', 'Goldscale', 'Swaymother', 'Hissari']),
  TAG('swords', '剣', 'Nine masters fell in one night. Their swords chose one child to follow.', [0.59, 0.03], ['Ninefall', 'Swordtide', 'Edgeborn', 'Steelhalo', 'Oathblade']),
  TAG('scroll', '符', 'Every sin they were sealed with is written on the paper. They are running out of room.', [0.12, 0.00], ['Sealfox', 'Inkdemon', 'Scrollwyrm', 'Oathpaper', 'Runehound']),
  TAG('eyes', '眼', 'One hundred eyes and not one of them has ever blinked at the same time.', [0.45, 0.66], ['Argusar', 'Hundredgaze', 'Watcher', 'Halogaze', 'Staredead']),
  TAG('wax', '燭', 'The flame on their head is how long they have left. They burn it on purpose.', [0.07, 0.15], ['Candlefox', 'Waxhorn', 'Wickdrake', 'Lastlight', 'Tallowfang']),
  TAG('mantis', '鎌', 'They pray before every fight. It is not for themselves.', [0.27, 0.97], ['Prayerblade', 'Scytheling', 'Mantira', 'Reapwing', 'Greensaint']),
  TAG('planet', '環', 'A small world fell in love with them and has been circling ever since.', [0.67, 0.08], ['Orbitail', 'Moonlord', 'Ringwyrm', 'Skydrift', 'Tidehowl']),
  TAG('vents', '炎', 'Their back is a mountain range, and all of it is awake.', [0.02, 0.12], ['Magmaback', 'Steamvent', 'Cindermaw', 'Pyroclast', 'Ashwake']),
  TAG('coil', '百', 'It has a hundred legs, it is older than the war, and it only listens to them.', [0.99, 0.56], ['Coilfox', 'Hundredleg', 'Spinewyrm', 'Burrowcrow', 'Chitinhound']),
  TAG('drums', '鼓', 'The sky lost a bet and had to give them its drums. It has regretted this since.', [0.15, 0.60], ['Skydrummer', 'Rainbeat', 'Thunderskin', 'Boomstar', 'Lastbeat']),
  TAG('glitch', '乱', 'They are not all here. Some of them is a second early, some of it never arrived.', [0.48, 0.91], ['Errorfox', 'Voidbyte', 'Brokenframe', 'Staticrow', 'Glitchfang']),
  TAG('sand', '砂', 'Turn the glass and they get the hour back. They have turned it more than anyone should.', [0.10, 0.74], ['Hourstone', 'Slowtide', 'Sandclock', 'Lasthour', 'Timewidow']),
  TAG('maw', '口', 'The mouth came first. The rest of the body is only how it gets around.', [0.96, 0.17], ['Bellymaw', 'Gluttor', 'Chestfang', 'Swallowcrow', 'Grinhound']),
  TAG('shell', '殻', 'They carry home on their back, and there is a whole sea folded up inside it.', [0.50, 0.05], ['Nautilord', 'Spiralborn', 'Shellmind', 'Pearlstar', 'Echoshell']),
  TAG('masks', '面', 'Five faces, one actor. The fifth has never been worn in front of anybody alive.', [0.83, 0.13], ['Fivefaces', 'Grinmask', 'Playwyrm', 'Weepcrow', 'Laughhound']),
  TAG('door', '門', 'There is a door behind them. It opens from the other side.', [0.62, 0.11], ['Doorkeeper', 'Lowgate', 'Threshold', 'Starvault', 'Knockthrice']),
];
export const TRAITS = [
  ['Frostbite', 'Heavy hits slow them down'], ['Venom', 'Hits poison them'], ['Afterburn', 'Heavy hits set them on fire'], ['Barbs', 'Whoever hits you gets hurt too'], ['Executioner', 'Hits harder when they are nearly down'], ['Ambush', 'The first hit after a pause is brutal'],
  ['Iron hide', 'Every hit on you is weaker'], ['Skyborn', 'Hits harder against somebody in the air'], ['Leech', 'Hits steal energy'], ['Quicksilver', 'Faster in everything'], ['Second skin', 'Heals when nobody hits you'], ['Echo', 'Every fourth hit lands twice'],
].map(([name, text]) => ({ name, text }));
export const LINES = 12;
const hsl = (h, s, l) => '#' + new THREE.Color().setHSL(((h % 1) + 1) % 1, s, l, THREE.SRGBColorSpace).getHexString();
export const CLANS = BODIES.flatMap((B, b) => B.names.map((name, j) => {
  const n = b * 5 + j, race = RACES[n % 10], line = Math.floor(n / 10) + 1, h = B.hue[0] + [0, 0.03, 0.17, -0.12, 0.42][j], q = B.hue[1] + [0, -0.06, 0.12, 0.30, -0.10][j], dark = j % 2 === 1;
  return { n, id: `${race.id}${line}`, name, body: B.id, mark: B.mark, story: B.story, race: race.id, line, trait: (line - 1 + n % 10) % 12, glow: [hsl(h, 0.95, 0.58), hsl(q, 0.9, 0.76)], hair: dark ? [hsl(h, 0.5, 0.08), hsl(q, 0.85, 0.60)] : [hsl(h, 0.45, 0.84), hsl(h, 0.85, 0.60)], cloth: dark ? [hsl(q, 0.35, 0.10), hsl(h, 0.65, 0.40), hsl(q, 0.5, 0.82)] : [hsl(h, 0.35, 0.16), hsl(q, 0.6, 0.45), hsl(h, 0.45, 0.88)], skin: hsl(h, dark ? 0.35 : 0.25, dark ? 0.30 : 0.74), sig: `${race.id}+c${n}` };
}));
// Races the players made themselves (own-race.js). The number of such a race follows from its text, so it is the same on every phone: a line from 13 on, and n = line + 107.
//   addOwn(code)            makes it known here and returns it, or null; OWNED has all of them, by line
export const OWNED = new Map(), OWNLINES = 46656, DRAFT = 13 + OWNLINES;
const SWATCH = [['#ff3b4e', '#ffb3a8'], ['#ff7a1f', '#ffe08a'], ['#ffc933', '#fff6c4'], ['#a6e22e', '#eaffb0'], ['#2fd06a', '#b8ffd0'], ['#1fd3b8', '#c4fff4'], ['#35c8ff', '#d4f5ff'], ['#3f7bff', '#bcd2ff'], ['#7a5cff', '#d4c8ff'], ['#c04dff', '#f0ccff'], ['#ff4fb0', '#ffd0ea'], ['#e8ecf5', '#ffffff'], ['#6b6f86', '#c9ccdc'], ['#2a2438', '#8f7bff']];
export const COLOURS = SWATCH.map(c => c[0]), SKINTONES = ['', '#c9d4e8', '#8fa4b8', '#4a5568', '#1f2430', '#d9485a', '#8c1f3a', '#e08a3c', '#d9b13c', '#7fae3c', '#2f7a4a', '#2f9c98', '#3a78c9', '#5a3fb0', '#a050c4', '#e58ab4'], HORNKINDS = [null, 'oni', 'antler', 'ram', 'spike'];
const lineOf = code => { let h = 2166136261; for (const c of code) h = Math.imul(h ^ c.codePointAt(0), 16777619); return 13 + (h >>> 0) % OWNLINES; };
export function addOwn(code, draft = false) {
  const q = splitCode(code); if (!q) return null; const line = draft ? DRAFT : lineOf(code), old = OWNED.get(line); if (old?.code === code) return old; if (old && !draft) return null;
  const [r, b, horns, size, skin, more, eye, c0, c1, trait, way] = q.n, B = BODIES[b], race = RACES[r], glow = [SWATCH[c0][0], SWATCH[c1][0]], n = line + 107, dark = c0 % 2 === 1;
  const c = { n, id: `${race.id}${line}`, code, own: true, by: q.by, name: q.name, body: B.id, mark: B.mark, story: `A race that began with ${q.by}.`, race: race.id, line, trait, way, glow, hair: dark ? ['#17131f', SWATCH[c1][0]] : [SWATCH[c1][1], SWATCH[c0][0]], cloth: dark ? ['#17131f', SWATCH[c0][0], SWATCH[c1][1]] : ['#2a2438', SWATCH[c1][0], SWATCH[c0][1]], skin: SKINTONES[skin] || '', sig: `${race.id}+c${n}`, bodyAt: b,
    gear: { ...(horns ? { horns: { kind: HORNKINDS[horns], pairs: 1 + (size > 1), size: 0.8 + 0.3 * size, c: [dark ? '#2a2438' : '#f2e6d0', glow[1]] } } : {}), ...(more ? { eyes: { n: more * 2, c: SWATCH[eye][0] } } : {}), ...(skin ? { skin: { c: SKINTONES[skin], k: 0.82 } } : {}) }, eye: SWATCH[eye][0] };
  OWNED.set(line, c); return c;
}
export const clanAt = n => CLANS[n] || OWNED.get(n - 107) || null, clanOf = (race, line) => { if (!line) return null; const c = line > LINES ? OWNED.get(line) : CLANS.find(c => c.race === race && c.line === line); return c?.race === race ? c : null; }, cleanLine = v => { const n = Math.round(+v); return n >= 1 && n <= LINES || OWNED.has(n) ? n : 0; };
// the race somebody is of, old or new, with its name and colours
export const bloodOf = (race, line) => { const R = raceOf(race), c = clanOf(race, line); return c && R ? { ...R, name: c.name, mark: c.mark, story: c.story, glow: c.glow, hair: c.hair, cloth: c.cloth, clan: c } : R; };
// who belongs to which: two of three ninjas out in the world are of a new race
export const lineFor = seed => { const k = Math.imul((seed | 0) ^ 0x5bd1, 0x9E3779B1) >>> 0; return k % 3 ? 1 + (k >>> 8) % LINES : 0; };

// what of the old body is left: only something on the head or the hands, never the old tails and wings
const KEEP = ['ears', 'horns', 'mask', 'fangs', 'claws', 'whiskers', 'eyes', 'crown', 'fins'];
export function clanTraits(race, line, stage) { const c = clanOf(race, line); return c && { ...c.gear, relic: { id: c.body, c: c.glow, k: 0.50 + 0.07 * stage, step: 1 + stage, n: c.n }, marks: { kind: (c.n * 3) % 8, k: 0.2 + 0.1 * stage } }; }
const STEPS = ['First Sign', 'Waking', 'Unsealed', 'Risen', 'Ascending', 'Overlord', 'Beyond', 'Cataclysm', 'Godblood', 'Origin'], MOODS = ['', 'Raging ', 'True '];
export function dressClan(f, line) {
  const c = clanOf(f.race, line); if (!c) return f; const k = (f.rank - 1) / 29, g = f.gear, gear = { relic: { id: c.body, c: c.glow, k: 0.72 + 0.42 * k + 0.05 * f.mood, step: f.step, n: c.n }, marks: { kind: (c.n * 3) % 8, k: Math.min(1, 0.3 + 0.7 * k), c: c.glow[1] }, skin: { c: c.skin, k: Math.min(0.8, 0.2 + 0.7 * k) }, cloak: g.cloak ? g.cloak * 0.6 : 0, giant: g.giant };
  // early forms have the relic alone, later ones something of the ancestor on the head
  if (c.own) { Object.assign(gear, c.gear); if (gear.horns) gear.horns = { ...gear.horns, size: gear.horns.size * (1 + 0.35 * k) }; if (!c.skin) delete gear.skin; } else if (f.step > 3) for (const id of KEEP) if (g[id]) gear[id] = g[id]; for (const id in gear) if (!c.own && gear[id]?.c && Array.isArray(gear[id].c) && id !== 'relic') gear[id] = { ...gear[id], c: [c.hair[1], c.glow[1]] };
  const kinds = [(c.n * 5) % 8, (c.n * 3 + 2) % 8]; return { ...f, line, clan: c.n, sig: c.sig, name: f.path ? `${['', 'Radiant', 'Eclipse'][f.path]} ${c.name}` : `${MOODS[f.mood]}${c.name} ${STEPS[f.step - 1]}`, hair: [...c.hair], glow: [...c.glow], cloth: [...c.cloth], gear, wings: null, serpent: null, orbit: null, halo: null, aura: { ...f.aura, kind: kinds[0], kinds }, bits: { ...f.bits, shape: c.n % 6 }, bolts: /drums|glitch/.test(c.body) ? 4 : 0 };
}

// ---------- in a fight
export function traitsOf(f) { const k = f.kin, L = []; if (k) for (const [r, l] of [[k.race, k.line], ...(k.soul?.list || []).slice(0, 2).map(q => [q.race, q.line])]) { const c = clanOf(r, l); if (c) L.push(c.trait); } const w = f.n?.arms?.brand; if (w) L.push(w.trait); const u = f.n?.arms?.fused?.brand; if (u) L.push(u.trait); return L; }
const has = (f, i) => { const g = f.game; if (!g) return traitsOf(f).includes(i); if (f.trT !== g.time) { f.trT = g.time; f.trL = traitsOf(f); } return f.trL.includes(i); }, hurt = (f, n, floor = 1) => { if (f.puppet || f.dead) return; f.hp = Math.max(floor, f.hp - n); f.chip = Math.max(f.chip || 0, 0.2); };
export const clanSpeed = f => has(f, 9) ? 1.07 : 1, clanReset = f => { f.trT = -1; f.trN = 0; f.trHit = f.trHurt = 0; };
export function clanMeet(from, to, dmg, S) {
  if (S.echo) return dmg; const now = from.game.time; if (has(from, 4) && to.hp < 0.35 * (to.full || 1000)) dmg *= 1.22; if (has(from, 7) && to.pos.y > 0.35) dmg *= 1.22; if (has(to, 6)) dmg *= 0.90;
  if (has(from, 5) && now - (from.trHit || 0) > 3.5) { dmg *= 1.4; from.game.fx.flash(to.chest(new THREE.Vector3()), '#ffffff', 0.9); } from.trHit = now; to.trHurt = now; return dmg;
}
export function clanLanded(from, to, dmg, guard, S = {}) {
  if (guard || S.echo || from === to) return; const g = from.game; if (g.state !== 'fight') return; const big = S.heavy || S.special;
  if (has(from, 0) && big) to.slow = Math.max(to.slow || 0, 1.8); if (has(from, 1) && !to.burn) to.burn = { dps: 7, t: 2.4, el: 'Venom', next: 0 }; if (has(from, 2) && big) to.burn = { dps: 12, t: 2.2, el: 'Ember', next: 0 };
  if (has(to, 3) && dmg > 0) { hurt(from, Math.min(18, dmg * 0.14)); g.fx.spray(from.chest(new THREE.Vector3()), ['#ffffff', to.colors[0]], { n: 5, speed: 3, life: 0.3 }); }
  if (has(from, 8) && !from.puppet) from.gain(0.012); if (has(from, 8) && !to.puppet) to.energy = Math.max(0, to.energy - 0.010);
  if (has(from, 11) && S.skill !== 'clan' && ++from.trN % 4 === 0) g.fx.later(0.16, () => { if (to.dead || g.state !== 'fight') return; const at = to.chest(new THREE.Vector3()); g.fx.flash(at, from.colors[0], 0.7); g.fx.ring(at, from.colors[1], { size: 1, life: 0.3, flat: false, dir: from.chest(new THREE.Vector3()) }); to.take(from, { dmg: 22, react: 'HurtA', freeze: 0.02, special: true, echo: true, skill: 'clan' }); });
}
export const clanLive = (f, dt) => { if (has(f, 10) && !f.puppet && f.hp > 0 && f.hp < (f.full || 1000) * 0.75 && f.game.time - (f.trHurt || 0) > 2.5) { f.hp += dt * 9; f.shown = Math.max(f.shown, f.hp); } };
