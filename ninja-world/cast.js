// Who the fighters of the open world are: a name, a race, an element, clothes, how strong they are and what they say. Everything follows from one number.
//   person(seed, { race, el, size, mine })     mine: the player's own level, most fighters are close to it
//   payOf(roam, mine)                          what beating them is worth: { worth, purse, loot }. The one place for these numbers
import * as THREE from 'three';
import { rng } from './kit.js';
import { FORMS } from './ninja-fighter.js';
import { RACES } from './races.js';
import { bloodOf, lineFor } from './clans.js';
import { brandFor, brandOf } from './brands.js';
import { fuseFor } from './fuse.js';
import { WEAPONS } from './ninja-weapons.js';
import { inks } from './figures.js';
export const TIERS = ['', 'Veteran', 'Elite', 'Legend'];
// the cuts of clothes; every fighter wears one of them in colours of their own
const wear = (hair, eyes, shape, slots, pattern = '') => ({ v: 1, name: 'Ninja', shape, height: 1, skin: '#e8a878', eyes, iris: '#ffffff', mark: '', hair, hairRoot: '#222222', hairTip: '#888888', colors: ['#333333', '#777777', '#dddddd'], slots: Object.fromEntries(Object.entries(slots).map(([k, n]) => [k, { n, ...(k === 'top' && pattern ? { p: pattern } : {}) }])) });
export const STYLES = [
  wear('Battle spikes', 'Fierce', 'Athletic', { head: 'Shinobi headband', neck: 'Ragged scarf', top: 'Training vest', arms: 'Arm wraps', belt: 'Long sash', legs: 'Ninja trousers', feet: 'Tabi boots' }),
  wear('Dragon flame', 'Sharp', 'Strong', { top: 'Tournament gi', arms: 'Sweatbands', belt: 'Fighter belt', legs: 'Baggy trousers', feet: 'Fighter boots' }),
  wear('High ponytail', 'Calm', 'Curved', { face: 'Low mask', top: 'Wide sleeve kimono', arms: 'Bell cuffs', belt: 'Obi with bow', legs: 'Short hakama', feet: 'Tall tabi' }, 'clouds'),
  wear('Long wild', 'Heavy brow', 'Giant', { shoulder: 'Fur mantle', top: 'Crossed strap top', arms: 'Big gauntlets', belt: 'Champion belt', legs: 'Beast hide trousers', feet: 'Fur boots' }),
  wear('One eye fringe', 'Narrow', 'Slim', { neck: 'High war collar', top: 'Storm coat', arms: 'Fingerless gloves', belt: 'Double belt', legs: 'Slim trousers', feet: 'Buckle boots' }),
  wear('Samurai tail', 'Sharp', 'Athletic', { face: 'Mempo war mask', shoulder: 'Samurai panels', top: 'Kimono top', arms: 'Plate bracers', belt: 'Wide obi', legs: 'Hakama', feet: 'Banded greaves' }),
  wear('Braids', 'Big hero', 'Curved', { head: 'Wide forehead wrap', top: 'Cropped battle top', arms: 'Full arm wraps', belt: 'Hip scarf', legs: 'Knee pad trousers', feet: 'Laced sandals' }),
  wear('Short crop', 'Blank', 'Stocky', { head: 'Straw hat', neck: 'Bead necklace', top: 'Monk robe', arms: 'Rope wraps', belt: 'Rope belt', legs: 'Balloon trousers', feet: 'Wooden geta' }),
];
const SKINS = ['#ffe0c7', '#f6cba6', '#e8a878', '#d2905f', '#b87545', '#96592f', '#734022', '#4f2b19'];
const A = ['Ka', 'Ren', 'Shi', 'To', 'Mi', 'Jin', 'Aka', 'Yu', 'Sora', 'Ha', 'Kiri', 'Dai', 'No', 'Tetsu', 'Rai', 'Ao', 'Zen', 'Isa', 'Kuro', 'Sei', 'Taka', 'Nara', 'Hoshi', 'Gen', 'Ume', 'Fu', 'Ibu', 'Shira', 'Mako', 'Oro'], Z = ['ro', 'ka', 'to', 'mi', 'shi', 'na', 'ji', 'zo', 'ra', 'kage', 'maru', 'ne', 'ta', 'sei', 'ki', 'ba', 'yo', 'ma', 'rin', 'do'];
const SAY = ['You look strong. Prove it.', 'I have waited all day for this.', 'No holding back.', 'Bet you cannot touch me.', 'One round. Right here.', 'My master said to find you.', 'Your power is noisy.', 'I need one more win today.', 'So you are the one they talk about.', 'Do not blink.', 'I will remember your face.', 'Show me your real form.', 'This ground is ours.', 'You walked past the wrong fighter.', 'Come on, all of it at once.', 'I trained three winters for this.', 'Let the mountain watch.', 'You first.', 'Loser buys the noodles.', 'I heard you beat my brother.'];
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(), clamp = THREE.MathUtils.clamp;

export function person(seed, { race = null, el = null, size = 1, mine = 1, line = null, king = -1 } = {}) {
  // two in three are of one of the new races, breed says which; blood is that race with its own colours, sign and name
  const r = rng(seed * 7919 + 13), of = L => L[Math.floor(r() * L.length)], R0 = RACES.find(q => q.id === race) || of(RACES), breed = line ?? lineFor(seed), R = bloodOf(R0.id, breed), e = el ?? Math.floor(r() * 15), u = r(), tier = king >= 0 ? 3 : u < 0.02 ? 3 : u < 0.10 ? 2 : u < 0.30 ? 1 : 0;
  // six in ten are about as strong as the player, two in ten weaker and two in ten well above
  const way = r(), by = way < 0.6 ? Math.round(r() * 4 - 2) : way < 0.8 ? -3 - Math.floor(r() * 5) : 3 + Math.floor(r() * 6), rank = clamp(Math.round(king >= 0 ? mine + 3 : mine + by + tier), 1, 20), level = e * 20 + rank, form = FORMS[level - 1], base = FORMS[e * 20];
  const dark = r() < 0.6, cloth = [dark ? mix(base.cloth[0], R.cloth[0], r() * 0.5) : mix(base.glow[0], '#201a30', 0.35 + 0.25 * r()), dark ? mix(base.glow[0], base.cloth[1], 0.25 + 0.4 * r()) : mix(base.cloth[0], '#15121f', 0.3), mix(R.glow[1], base.glow[1], r())], hair = [mix(R.hair[0], '#17121c', r() * 0.35), mix(R.hair[1], R.glow[0], r() * 0.4)], skin = of(SKINS), last = of(Z);
  const one = { seed, name: of(A) + last, race: R0.id, breed, blood: R, el: e, element: base.element, tier, rank, level, form, size, style: Math.floor(r() * STYLES.length), weapon: r() < 0.3 ? 'fists' : of(WEAPONS.slice(1).filter(w => w.id !== 'living')).id, line: of(SAY), hot: r() < 0.14, cloth, hair, skin, ink: inks([...cloth, skin, hair[1]]), glow: [base.glow[0], R.glow[0]], palette: { cloth, hair, glow: base.glow[0] }, stage: Math.min(4, Math.floor(rank / 5)), phase: r() * 10 };
  if (king >= 0) { Object.assign(one, { king, name: `King ${one.name}`, line: 'Nobody takes this crown.', hot: false }); if (one.weapon === 'fists') one.weapon = WEAPONS[1 + king % 9].id; } const k = brandFor(seed, tier); return Object.assign(one, { brand: brandOf(one.weapon, k) ? k : 0, fuse: fuseFor(seed, tier, one.weapon, k) });
}

// Training points, coins and materials for a win. Coins go by tier and by how strong they are next to the player, so that hunting beginners is no way up;
// for the training points grind.js does the same (G.grind.worth), so here they only grow with the size of the group
const TIMES = [1, 2, 4, 10];
export function payOf({ tier, rank, size }, mine) {
  const gap = clamp(1 + 0.12 * (rank - mine), 0.15, 2), many = 1 + 0.5 * (size - 1), k = TIMES[tier] * gap * many, all = v => [v, v, v];
  return { worth: all(Math.round(110 * many)), purse: all(Math.max(3, Math.round(35 * k))), loot: tier || size > 1 ? { iron: 1 + tier, ...(tier > 1 ? { crystal: tier } : {}), ...(tier > 2 ? { spark: 2 } : {}) } : null };
}

// the same cut of clothes in somebody else's colours. The points are shared; only the paint is new
const kept = new WeakMap();
export function tinted(body, looks, p) {
  let mine = kept.get(body); if (!mine) kept.set(body, mine = {}); const L = looks[p.style], g = mine[p.style + '/' + L.suit.id] ||= (() => { const g = new THREE.BufferGeometry(), s = L.suit; for (const k in s.attributes) g.setAttribute(k, k === 'color' || k === 'dye2' ? s.attributes[k].clone() : s.attributes[k]); g.setIndex(s.index); g.dispose = () => {}; return g; })();
  const K = g.attributes.color, D = g.attributes.dye2, zone = L.suit.attributes.zone, shade = L.suit.attributes.shade, dye = p.cloth.map(c => new THREE.Color(c)), skin = new THREE.Color(p.skin), hair = new THREE.Color(p.hair[0]);
  for (let i = 0; i < K.count; i++) { const z = zone.getX(i), c = z < 3 ? dye[z] : z === 8 ? skin : z === 13 ? hair : null; if (c) { const s = shade.getX(i), t = (1 - s) * 0.35; K.setXYZ(i, c.r * (s + t * 0.55), c.g * (s + t * 0.45), c.b * (s + t * 0.85)); } D.setXYZ(i, dye[1].r, dye[1].g, dye[1].b); } K.needsUpdate = D.needsUpdate = true;
  return { ...L, suit: g, hairColors: p.hair, skin: p.skin, src: [p.style, ...p.cloth, ...p.hair, p.skin] };
}
