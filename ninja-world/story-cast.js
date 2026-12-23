// The people of the story mode: who they are, what they wear, and how they stand, talk, kneel and reach out in a cutscene.
//   CAST.zaon                     name, colours, race, element, weapon and size
//   dress(ninja, 'zaon', level)   makes a loaded fighter look like somebody from the story; undress(ninja) takes the extra pieces off again
//   act(ninja)                    teaches a fighter the acting moves, all named S_...
// Everybody is played by one of the bodies the game already has: the player's ninja, the rival and the two bandits from the camps (camps.js).
// The people of the later stories wear clothes from the creator: outfit is what ninja-wardrobe.js builds. openCloset(G) has to be called once before that.
import * as THREE from 'three';
import { Poser, REST } from './ninja-poses.js';
import { bodyLook } from './lineage.js';
import { FORMS } from './ninja-forms.js';
import { defaultOutfit } from './ninja-wardrobe.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

// a set of clothes, the way the creator writes it down
function wear(shape, height, skin, eyes, iris, hair, colors, slots, mark = '') { const piece = v => Array.isArray(v) ? { n: v[0], ...(v[1] ? { p: v[1] } : {}), ...(v[2] ? { c: v[2] } : {}) } : { n: v }; return { shape, height, skin, eyes, iris, mark, hair, colors, slots: Object.fromEntries(Object.entries(slots).map(([s, v]) => [s, piece(v)])) }; }

// el: element number, 0 Ember to 14 Dragon. halo: 'black' or 'gold'. unlit: carries a black star of Zaon's
export const CAST = {
  hero: { name: '', color: '#35e0e6' },
  kaji: { name: 'Kaji', color: '#ff9a3c', race: 'volfen', el: 0, weapon: 'fists', cloth: ['#7a2e1c', '#ff8a1f', '#ffd98a'], hair: ['#5a1a10', '#ffb040'], glow: '#ff8a1f' },
  fallen: { name: 'Kaji', color: '#b9a6ff', race: 'volfen', el: 0, weapon: 'twin', cloth: ['#26242c', '#5d5870', '#8d88a0'], hair: ['#15131b', '#8a84a6'], glow: '#8f7bff', unlit: true },
  zaon: { name: 'Zaon', color: '#cdbcff', race: 'novan', el: 10, weapon: 'ki', cloth: ['#e4dff2', '#120c22', '#4b3f86'], hair: ['#07050d', '#efe9ff'], glow: '#9b84ff', halo: 'black' },
  young: { name: 'Zaon', color: '#ffe08a', race: 'novan', el: 9, weapon: 'fists', cloth: ['#f2ead2', '#e0a53a', '#ffd76a'], hair: ['#8a5a1c', '#fff1b8'], glow: '#ffd45a', halo: 'gold' },
  garan: { name: 'Garan', color: '#e0b98a', race: 'gorum', el: 5, weapon: 'club', cloth: ['#5a4a3c', '#8a6a48', '#c9b08a'], hair: ['#3c342e', '#a8977e'], glow: '#e8a050', size: 1.14, unlit: true },
  shiori: { name: 'Shiori', color: '#a8ecff', race: 'abyssan', el: 3, weapon: 'naginata', cloth: ['#dfeef6', '#2b7f9c', '#bfe6f2'], hair: ['#1f5f78', '#e8fbff'], glow: '#7fe0ff', size: 0.97, unlit: true },
  yomi: { name: 'Yomi', color: '#ff6a7c', race: 'onikai', el: 12, weapon: 'sickle', cloth: ['#1c1018', '#d0142e', '#ffb3a0'], hair: ['#f0e6ea', '#ff2f4a'], glow: '#ff2540', size: 1.0, unlit: true },
  kuro: { name: 'Kuro', color: '#c8a4ff', race: 'tengari', el: 10, weapon: 'great', cloth: ['#1c1826', '#5b2488', '#a88ad8'], hair: ['#120e1a', '#6a4aa0'], glow: '#b04dff' },
  // Kuro as he was, in the memory of episode 6
  before: { name: 'Kuro', color: '#c8a4ff', race: 'tengari', el: 10, weapon: 'fists', cloth: ['#3a3450', '#8a5ac0', '#d8c4ff'], hair: ['#2a2438', '#9a7ad0'], glow: '#b98cff' },
  // ---------- Lions & Tigers
  temba: { name: 'Temba', techs: ['breath', 'palm'], color: '#ffb02e', el: 0, weapon: 'fists', cloth: ['#b3261e', '#f2ead2', '#ffb02e'], hair: ['#7a3410', '#ffb52e'], glow: '#ffa51f', outfit: wear('Strong', 1.02, '#8a5434', 'Fierce', '#ffc83d', 'Long wild', ['#b3261e', '#1a1420', '#ffb02e'], { neck: 'Fang necklace', shoulder: ['Fur mantle', '', ['#c9701c', '#7a3410', '#ffcf6a']], arms: 'Arm wraps', top: 'Chest bindings', belt: 'Champion belt', legs: 'Fighter shorts', feet: 'Low wraps' }, 'War stripes') },
  cub: { name: 'Temba', color: '#ffb02e', el: 0, weapon: 'fists', cloth: ['#6a4a34', '#8a6a48', '#c9b08a'], hair: ['#7a3410', '#ffb52e'], glow: '#ffa51f', size: 0.7, outfit: wear('Slim', 1, '#8a5434', 'Round', '#ffc83d', 'Short curls', ['#8a6a48', '#6a4a34', '#c9b08a'], { top: 'Ragged coat', legs: 'Torn trousers', feet: 'Straw sandals' }) },
  saya: { name: 'Saya', color: '#ff7a3c', el: 1, weapon: 'fists', cloth: ['#ff7a1f', '#1a1420', '#f6f1e6'], hair: ['#14101a', '#ff8a2e'], glow: '#ffcf1f', outfit: wear('Curved', 0.97, '#e8b48c', 'Sharp', '#ff8a1f', 'Twin buns', ['#f07a1c', '#1a1420', '#f6f1e6'], { top: ['Tiger stripe top', 'tiger'], arms: 'Dragon claw gauntlets', belt: 'Hip scarf', legs: ['Bell bottoms', '', ['#1a1420', '#f07a1c', '#f6f1e6']], feet: 'Kung fu shoes' }, 'Fang marks') },
  kiba: { name: 'Don Kiba', color: '#ffd84a', race: 'onikai', el: 9, weapon: 'great', cloth: ['#f4efe4', '#b8902c', '#1a1420'], hair: ['#ece6f0', '#ffffff'], glow: '#ffd23f', size: 1.1, outfit: wear('Giant', 1.04, '#c98a5e', 'Narrow', '#ffd23f', 'Swept back', ['#f4efe4', '#8a1020', '#e8b83a'], { neck: 'Fur collar', face: 'Dark shades', shoulder: 'Epaulettes', top: ['Royal tabard', '', ['#f4efe4', '#8a1020', '#e8b83a']], arms: 'Gold ring bracers', belt: 'Champion belt', legs: 'Slim trousers', feet: 'Pointed boots', back: ['Royal cape', '', ['#8a1020', '#f4efe4', '#e8b83a']] }) },
  boro: { name: 'Boro', color: '#c9b48a', el: 5, weapon: 'club', cloth: ['#6a5a48', '#3a322c', '#c9b08a'], hair: ['#2a2220', '#6a5a4a'], glow: '#d8a860', size: 1.12, outfit: wear('Giant', 1.05, '#b87a52', 'Heavy brow', '#d8a860', 'Mohawk', ['#5a4a3c', '#8a3a1c', '#c9b08a'], { face: 'Skull jaw', shoulder: 'Skull guards', top: 'Crossed strap top', arms: 'Spiked bracers', belt: 'Leather belt', legs: 'Beast hide trousers', feet: 'Fur boots' }) },
  // ---------- Runnin'
  nix: { name: 'Nix', techs: ['freeze', 'palm'], color: '#4dffd2', race: 'volfen', el: 4, weapon: 'twin', cloth: ['#12303a', '#4dffd2', '#ff4f8a'], hair: ['#0f3a44', '#7dffe0'], glow: '#38f0c8', outfit: wear('Slim', 0.95, '#6a4430', 'Big hero', '#4dffd2', 'Locs up', ['#16343e', '#ff4f8a', '#eafff8'], { head: 'Goggles up', neck: ['Thin twin tails', '', ['#ff4f8a', '#b01f58', '#eafff8']], top: 'Rolled sleeve jacket', arms: 'Fingerless gloves', belt: 'Pouch belt', legs: 'Cargo trousers', feet: 'Rocket soles', back: 'Travel pack' }) },
  morrow: { name: 'Morrow', color: '#b9a0ff', race: 'kumora', el: 8, weapon: 'sickle', cloth: ['#17131f', '#4a3a6a', '#d8d0ea'], hair: ['#d8d0ea', '#ffffff'], glow: '#a88bff', size: 1.04, outfit: wear('Slim', 1.1, '#d9cfd6', 'Blank', '#b9a0ff', 'Long straight', ['#17131f', '#3a2c5a', '#c9c0dc'], { head: ['Wide wanderer hat', '', ['#17131f', '#3a2c5a', '#c9c0dc']], face: 'Paper talisman', neck: 'High war collar', top: 'Open long coat', arms: 'Chain wraps', belt: 'Chain belt', legs: 'Slim trousers', feet: 'Pointed boots' }) },
  dealer: { name: 'Opal', color: '#ff8fc0', el: 7, weapon: 'fists', cloth: ['#7a2350', '#ffd0e4', '#f0b440'], hair: ['#5a1a3a', '#ff9ac8'], glow: '#ff8fc0', outfit: wear('Curved', 0.98, '#f0c8a8', 'Sleepy', '#ff8fc0', 'Bun', ['#8a2a5a', '#2a1230', '#f0b440'], { head: 'Hair sticks', face: 'Round glasses', top: ['Wide sleeve kimono', 'clouds'], belt: 'Obi with bow', legs: 'Short hakama', feet: 'Wooden geta' }) },
  // ---------- Love don't live here
  oren: { name: 'Oren', techs: ['infuse', 'threads'], color: '#8fc4ff', race: 'gorum', el: 5, weapon: 'great', cloth: ['#3a4a5e', '#8a94a4', '#c9a06a'], hair: ['#8a8f9a', '#e8ecf2'], glow: '#8fc4ff', size: 1.03, outfit: wear('Strong', 1.05, '#c99470', 'Heavy brow', '#8fc4ff', 'Short crop', ['#33465c', '#20262f', '#b98a4e'], { neck: 'Steel gorget', shoulder: 'Left guard', top: 'Lamellar cuirass', arms: 'Plate bracers', belt: 'Double belt', legs: 'Plated trousers', feet: 'Knee high armour boots', back: ['Tattered cape', '', ['#4a2a34', '#33465c', '#b98a4e']] }, 'Eye scar') },
  pip: { name: 'Pip', color: '#ffe27a', el: 9, weapon: 'fists', cloth: ['#f2c53d', '#4a6a8a', '#fff'], hair: ['#6a3a1c', '#d98a4a'], glow: '#ffe27a', size: 0.66, outfit: wear('Slim', 1, '#f0c39a', 'Round', '#5a3a20', 'Bowl cut', ['#f2c53d', '#3f6a8c', '#ffffff'], { neck: ['Short scarf', '', ['#c8382f', '#8a1f1a', '#ffffff']], top: 'Hooded top', legs: 'Knee shorts', feet: 'Folded cuff boots' }) },
  mirae: { name: 'Mirae', color: '#ff9ac0', race: 'yureth', el: 7, weapon: 'katana', cloth: ['#f6eef4', '#d86a94', '#c9a0b8'], hair: ['#2a1220', '#a83a64'], glow: '#ff9ac0', outfit: wear('Curved', 0.99, '#e8bfa0', 'Kind', '#ff7aa8', 'Long straight', ['#f6eef4', '#c8486f', '#e8c08a'], { head: 'Hair sticks', top: ['Kimono top', 'clouds'], belt: 'Wide obi', legs: 'Hakama', feet: 'Tabi boots' }) },
  masked: { name: 'The White Mask', color: '#f2f4ff', race: 'yureth', el: 3, weapon: 'katana', cloth: ['#e8ecf6', '#5a6480', '#aab4cc'], hair: ['#2a1220', '#a83a64'], glow: '#cfe0ff', outfit: wear('Curved', 0.99, '#e8bfa0', 'Blank', '#cfe0ff', 'Long straight', ['#dfe5f2', '#39435e', '#aab4cc'], { face: 'Blank mask', shoulder: 'Short lacquer panels', top: 'Twin layer war robe', arms: 'Plate bracers', belt: 'Long war sash', legs: 'Hakama', feet: 'Tall tabi' }) },
  vask: { name: 'Vask', color: '#ff5a4a', race: 'onikai', el: 12, weapon: 'naginata', cloth: ['#2a1216', '#c02a24', '#d8b070'], hair: ['#1a0c10', '#8a1f1a'], glow: '#ff4a3a', size: 1.06, outfit: wear('Strong', 1.08, '#b98a78', 'Sharp', '#ff4a3a', 'Samurai tail', ['#3a0f14', '#15121a', '#d8a850'], { face: 'Mempo war mask', shoulder: 'Warlord pauldrons', top: 'War harness', arms: 'Layered plate gauntlets', belt: 'Oni mask belt', legs: 'Layered war skirt', feet: 'Dragon plate boots', back: 'High collar cape' }) },
  soldier: { name: 'Soldier', color: '#d0c0c0', el: 12, weapon: 'staff', cloth: ['#3a1a1e', '#1c161a', '#8a7a6a'], hair: ['#1a1214', '#5a4a4a'], glow: '#ff5a4a', outfit: wear('Athletic', 1, '#c09078', 'Narrow', '#a05048', 'Short crop', ['#4a1a1e', '#1c161a', '#8a7a6a'], { head: 'Samurai helmet', face: 'Low mask', top: 'Leather jerkin', arms: 'Leather bracers', belt: 'Leather belt', legs: 'Slim trousers', feet: 'Banded greaves' }) },
  thug: { name: 'Pit fighter', color: '#e0c0a0', el: 5, weapon: 'fists', cloth: ['#4a3a34', '#8a3a1c', '#c9b08a'], hair: ['#2a1c18', '#7a4a30'], glow: '#e0a060', outfit: wear('Strong', 1, '#a8704c', 'Fierce', '#a06030', 'Mohawk', ['#7a2f1c', '#2a2220', '#c9a06a'], { neck: 'Bandana', top: 'Training vest', arms: 'Iron knuckle gloves', belt: 'Rope belt', legs: 'Fighter shorts', feet: 'Lace up boots' }) },
  brakk: { name: 'Brakk', color: '#ff9a5a', el: 5, weapon: 'chucks', cloth: ['#7a2f1c', '#2a2220', '#c9a06a'], hair: ['#2a1c18', '#c9602a'], glow: '#ff8a3a', size: 1.08, outfit: wear('Giant', 1.03, '#9a6040', 'Fierce', '#ff8a3a', 'Topknot', ['#2a2220', '#a8401c', '#c9a06a'], { face: 'Eye bandage', shoulder: 'Rope wraps', top: 'Crossed strap top', arms: 'Chain wraps', belt: 'Dragon buckle', legs: 'Torn trousers', feet: 'Lace up boots' }, 'Cross scar') },
  hound: { name: 'Hound', color: '#c0b0e0', el: 8, weapon: 'twin', cloth: ['#1c1826', '#4a3a6a', '#b0a4cc'], hair: ['#15121c', '#5a4a7a'], glow: '#a88bff', outfit: wear('Slim', 1, '#b8a8b8', 'Blank', '#b9a0ff', 'Buzz cut', ['#1c1826', '#43345f', '#a89cc4'], { face: 'Respirator', top: 'Shadow suit', arms: 'Ninja gloves', belt: 'Kunai belt', legs: 'Slim trousers', feet: 'Shinobi sandals', head: 'Deep hood' }) },
  raider: { name: 'Bandit', color: '#c9c2d6', el: 9, weapon: 'katana', cloth: ['#4a4550', '#2b2830', '#8a8494'], hair: ['#1c1a22', '#6d6878'], glow: '#9b84ff', unlit: true },
  digger: { name: 'Bandit', color: '#c9c2d6', el: 5, weapon: 'staff', cloth: ['#57505a', '#332f3a', '#968fa2'], hair: ['#2a2630', '#837d90'], glow: '#9b84ff', unlit: true },
};
export const levelOf = (id, rank) => CAST[id].el * 20 + Math.max(1, Math.min(20, Math.round(rank)));
// what the fight needs to know about their blood, see race-fight.js
export const kinOf = (id, rank, path = 0) => { const c = CAST[id]; return c.race ? { race: c.race, rank: Math.max(1, Math.min(30, Math.round(rank))), path, tier: path ? 2 : 0, born: 0 } : null; };

// ---------- pieces that float round somebody. Each finds its own place just before it is drawn, so it needs no steps and also works in a fight
const head = V(), at = V(), turn = new THREE.Quaternion(), tilt = new THREE.Quaternion(), M = new THREE.Matrix4(), S = V(), Y = V(0, 1, 0), X = V(1, 0, 0), Zed = V(0, 0, 1), now = () => performance.now() / 1000;
const crystal = (r, h) => new THREE.OctahedronGeometry(1, 0).scale(r, h, r * 0.62);
const SHARD = c => new THREE.ShaderMaterial({ transparent: true, fog: false, uniforms: { c: { value: new THREE.Color(c) }, dark: { value: new THREE.Color('#07040f') }, k: { value: 1 }, gold: { value: 0 } }, vertexShader: 'varying vec3 n,e;void main(){vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c,dark;uniform float k,gold;varying vec3 n,e;void main(){float r=1.-abs(dot(normalize(n),e));float f=step(.55,r);vec3 q=mix(mix(dark,c*.22,step(.3,r)),mix(c,vec3(1.),.35),f);q=mix(q,mix(c,vec3(1.),.25+.5*f),gold);gl_FragColor=vec4(q,k);\n#include <colorspace_fragment>\n}' });
function piece(n, geo, count, color, place) {
  const m = new THREE.InstancedMesh(geo, SHARD(color), count); m.frustumCulled = false; m.renderOrder = 4; m.userData.layer = true;
  m.onBeforeRender = () => { const t = now(), o = n.object; n.bone('Head', head); o.getWorldQuaternion(turn); const k = o.scale.x; for (let i = 0; i < count; i++) { place(i, t, at, tilt, S); at.multiplyScalar(k).applyQuaternion(turn).add(head); m.setMatrixAt(i, M.compose(at, tilt.premultiply(turn), S.multiplyScalar(k))); } m.instanceMatrix.needsUpdate = true; m.matrixWorld.identity(); };
  n.model.add(m); return m;
}
// the broken crown: a ring of star shards behind the head, with a gap where one is missing
const HALO = 11, halo = (n, kind, open = 0) => { const u = { open }; const m = piece(n, crystal(0.034, 0.17), HALO, kind === 'gold' ? '#ffd45a' : '#a58cff', (i, t, p, q, s) => { const gap = i === 7 ? 0 : 1, a = (i + 0.5) / HALO * TAU + Math.sin(t * 0.25) * 0.25, r = 0.36 + 0.02 * Math.sin(t * 1.7 + i * 2.1) + u.open * 0.5; p.set(Math.sin(a) * r, 0.17 + Math.cos(a) * r, -0.26 - 0.03 * Math.sin(t + i)); q.setFromAxisAngle(Zed, -a); s.set(1, i % 3 === 1 ? 1.45 : i % 2 ? 0.8 : 1.05, 1).multiplyScalar(gap); }); m.material.uniforms.gold.value = kind === 'gold' ? 1 : 0; m.userData.u = u; return m; };
// the black star Zaon gives to those who follow him
const star = (n, c) => piece(n, crystal(0.05, 0.12), 3, c, (i, t, p, q, s) => { const a = t * 1.3 + i / 3 * TAU; p.set(-0.36 + Math.cos(a) * 0.05, 0.06 + Math.sin(t * 1.6) * 0.03, -0.10 + Math.sin(a) * 0.05); q.setFromAxisAngle(i ? X : Y, a * 1.4 + i); s.setScalar(i ? 0.6 : 1); });

// ---------- clothes. Each set is put together once, the first time somebody wears it
let closet = null; const sewn = new Map(), OWN = { cloth: ['#000', '#000', '#000'], hair: ['#000', '#000'], glow: '#35e0e6', eye: '#ffffff' };
export const openCloset = G => { closet = G; };
const sew = id => { const c = CAST[id], W = closet?.maker.wardrobe(); if (!c.outfit || !W) return null; if (!sewn.has(id)) sewn.set(id, W.build({ ...defaultOutfit(), name: c.name, hairRoot: c.hair[0], hairTip: c.hair[1], ...c.outfit })); return sewn.get(id); };
// sews everything an episode needs while its title is on the screen
export async function prepare(ids, breathe) { for (const id of ids) if (CAST[id]?.outfit && !sewn.has(id)) { sew(id); await breathe?.(); } }
const worn = new Map();
export const pieces = n => worn.get(n) || {};
export function undress(n) { const w = worn.get(n); if (!w) return; for (const m of [w.halo, w.star]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose(); } if (w.dressed) { const G = closet, me = n === G.hero; if (n.form || n.transforming) n.powerDown(); if (me) n.repaint(OWN); n.dress(me && G.maker.outfit ? G.maker.wardrobe().build(G.maker.outfit) : null); } n.object.scale.setScalar(w.size); worn.delete(n); }
export function dress(n, id, rank = 8) {
  undress(n); const c = CAST[id], w = { size: n.object.scale.x, id }; worn.set(n, w); if (id === 'hero') return;
  const suit = sew(id); if (n.form || n.transforming) n.powerDown(); if (suit) { n.dress(suit); w.dressed = true; n.object.scale.multiplyScalar(c.size || 1); } else n.object.scale.setScalar(1.06 * (c.size || 1)); n.repaint({ cloth: c.cloth, hair: c.hair, glow: c.glow }); const L = c.race ? bodyLook({ race: c.race, stage: Math.min(4, 1 + Math.floor(rank / 6)) }) : null; n.evolve(L && !suit && { ...L, hair: c.hair, glow: c.glow, k: 0.5 }); n.batter?.(0, 0, true);
  if (c.halo) w.halo = halo(n, c.halo); if (c.unlit) w.star = star(n, '#8f7bff'); if (n.arms) n.arms.equip('fists', { quiet: true });
}
// for the dark ending: the crown changes heads
export const crown = n => { const w = worn.get(n) || { size: n.object.scale.x }; worn.set(n, w); return w.halo ||= halo(n, 'black'); };
export const formOfCast = id => FORMS[levelOf(id, 10) - 1];

// ---------- acting
const STAND = { yaw: 0, twist: 0, lean: 0, look: 0, hip: [0, -0.01, 0], fl: [0.14, 0.05, 14, 0, 0], fr: [-0.14, -0.03, -14, 0, 0], r: [-0.32, 0.93, 0.08], l: [0.32, 0.93, 0.08], w: [-0.1, -0.6, 0.8] };
const HIPR = { r: [-0.27, 1.02, 0.02] }, KNEEL = { hip: [0, -0.47, 0], fl: [0.16, 0.34, 6, 0, 0], fr: [-0.14, -0.28, -10, 0.02, 62], lean: 10, nod: 6, l: [0.17, 0.82, 0.42], r: [-0.30, 0.52, 0.16] };
const k = (t, ...p) => Object.assign({ ...REST, ...STAND }, ...p, { t }), hold = (t, ...p) => ({ ...k(t, ...p), hold: true });
// name: [seconds, loop, keys]
const MOVES = {
  S_stand: [4, 1, () => [k(0), k(1, { hip: [0.008, 0.002, 0], nod: -1, r: [-0.325, 0.94, 0.08], l: [0.325, 0.94, 0.08] }), k(2.2, { hip: [0, -0.012, 0], look: 3 }), k(3.2, { hip: [-0.008, 0, 0], nod: 1 }), k(4)]],
  S_talk: [3.6, 1, () => { const a = { r: [-0.26, 1.16, 0.38], w: [0.2, 0.7, 0.7], twist: 5, nod: -3 }, b = { r: [-0.38, 1.24, 0.34], w: [-0.4, 0.8, 0.5], twist: -4, look: 5, nod: 3 }; return [k(0), k(0.5, a), k(0.85, a, { r: [-0.27, 1.10, 0.42], nod: 5 }), k(1.4, b), k(1.75, b, { r: [-0.40, 1.18, 0.38], nod: -2 }), k(2.4, { nod: 2 }), k(3.0, { look: -4 }), k(3.6)]; }],
  S_cross: [4, 1, () => { const c = { r: [0.13, 1.26, 0.27], l: [-0.13, 1.21, 0.33], w: [0.4, 0.85, -0.2], lean: -3, fl: [0.20, 0, 18, 0, 0], fr: [-0.20, 0, -18, 0, 0] }; return [k(0, c), k(1.2, c, { hip: [0, 0.004, 0], nod: -2 }), k(2.6, c, { hip: [0.01, -0.012, 0], look: 5, nod: 3 }), k(4, c)]; }],
  S_point: [1.4, 0, () => { const p = { r: [-0.12, 1.42, 0.74], w: [0.1, 0.1, 1], twist: 26, look: -14, lean: 7, fl: [0.18, 0.24, 8, 0, 0], fr: [-0.18, -0.20, -34, 0, 0] }; return [k(0), k(0.16, { r: [-0.34, 1.32, -0.02], twist: -20 }), k(0.32, p, { r: [-0.11, 1.43, 0.79] }), hold(0.5, p), hold(1.4, p)]; }],
  S_offer: [1.9, 0, () => { const p = { r: [-0.13, 1.10, 0.62], w: [0.6, 0.3, 0.7], twist: 14, look: -8, lean: 14, nod: 6, fl: [0.15, 0.30, 6, 0, 0], fr: [-0.15, -0.14, -26, 0, 0], hip: [0, -0.06, 0.05] }; return [k(0), k(0.7, p, { r: [-0.18, 1.02, 0.44] }), hold(1.2, p), hold(1.9, p, { r: [-0.13, 1.11, 0.63] })]; }],
  S_raise: [2.2, 0, () => { const p = { r: [-0.20, 1.98, 0.22], w: [0, 0.8, 0.5], nod: -30, look: -6, lean: -6, twist: 8 }; return [k(0), k(0.7, { r: [-0.30, 1.36, 0.40], nod: -14 }), k(1.2, p), hold(1.5, p), hold(2.2, p, { r: [-0.20, 2.0, 0.21] })]; }],
  S_crush: [1.9, 0, () => { const p = { r: [-0.16, 1.32, 0.46], w: [0.2, 0.8, 0.5], nod: 8, look: -6, twist: 8 }; return [k(0, { r: [-0.20, 1.98, 0.22], nod: -30 }), k(0.55, p, { r: [-0.18, 1.44, 0.44], nod: 4 }), k(1.0, p), k(1.12, p, { r: [-0.14, 1.25, 0.42], nod: 14, hip: [0, -0.03, 0] }), hold(1.35, p, { r: [-0.15, 1.28, 0.44] }), hold(1.9, p, { r: [-0.15, 1.28, 0.44] })]; }],
  S_kneel: [3.2, 1, () => [k(0, KNEEL), k(0.8, KNEEL, { hip: [0, -0.455, 0], lean: 7, nod: 2 }), k(1.6, KNEEL, { hip: [0, -0.48, 0], lean: 13, nod: 10 }), k(2.4, KNEEL, { hip: [0, -0.46, 0], lean: 8, nod: 4 }), k(3.2, KNEEL)]],
  S_beaten: [3.0, 1, () => { const b = { ...KNEEL, lean: 30, nod: 26, l: [0.24, 0.42, 0.42], r: [-0.26, 0.40, 0.34] }; return [k(0, b), k(0.7, b, { hip: [0, -0.45, 0], lean: 25, nod: 22 }), k(1.5, b, { hip: [0, -0.485, 0], lean: 33 }), k(2.2, b, { hip: [0, -0.46, 0], lean: 27 }), k(3.0, b)]; }],
  S_look: [4, 1, () => { const u = { nod: -28, lean: -5 }; return [k(0, u), k(1.3, u, { hip: [0.006, 0.002, 0], nod: -31 }), k(2.7, u, { look: 6, nod: -29 }), k(4, u)]; }],
  S_fist: [3.4, 1, () => { const p = { r: [-0.14, 1.20, 0.38], w: [0.2, 0.9, 0.2], nod: 20, look: -8 }; return [k(0, p), k(0.9, p, { r: [-0.14, 1.23, 0.37] }), k(1.2, p, { r: [-0.13, 1.19, 0.40], nod: 23 }), k(2.4, p, { nod: 19 }), k(3.4, p)]; }],
  S_float: [4, 1, () => { const p = { fl: [0.10, 0.04, 6, 0.10, 34], fr: [-0.09, -0.10, -8, 0.20, 52], r: [-0.46, 1.06, 0.12], l: [0.46, 1.06, 0.12], w: [-0.6, -0.1, 0.7], lean: -4, nod: 9 }; return [k(0, p), k(1.3, p, { r: [-0.49, 1.11, 0.10], l: [0.48, 1.12, 0.12], hip: [0, 0.03, 0] }), k(2.7, p, { r: [-0.45, 1.03, 0.14], l: [0.45, 1.02, 0.14], hip: [0, -0.02, 0], look: 4 }), k(4, p)]; }],
  S_open: [2.6, 0, () => { const p = { r: [-0.74, 1.50, 0.12], l: [0.74, 1.50, 0.12], w: [-0.9, 0.4, 0.1], lean: -14, nod: -24, fl: [0.22, 0.06, 20, 0, 0], fr: [-0.22, -0.06, -20, 0, 0] }; return [k(0), k(0.5, { r: [-0.20, 1.05, 0.40], l: [0.20, 1.05, 0.40], lean: 14, nod: 14, hip: [0, -0.08, 0] }), k(1.1, p), hold(1.6, p), hold(2.6, p, { r: [-0.76, 1.54, 0.10], l: [0.76, 1.54, 0.10] })]; }],
  S_stop: [0.9, 0, () => { const p = { r: [-0.08, 1.38, 0.66], w: [0.1, 0.9, 0.3], twist: 16, look: -8, lean: -3 }; return [k(0), k(0.12, p), hold(0.3, p), hold(0.9, p)]; }],
  S_laugh: [2.4, 1, () => { const p = { lean: -14, nod: -24, r: [-0.30, 1.06, 0.20], l: [0.16, 1.14, 0.26], ...HIPR }; return [k(0, p), ...[0.2, 0.4, 0.6, 0.8, 1.0].map((t, i) => k(t, p, { lean: i % 2 ? -15 : -10, nod: i % 2 ? -26 : -20, hip: [0, i % 2 ? 0 : -0.02, 0] })), k(1.5, p, { lean: 8, nod: 6 }), k(1.9, p, { lean: -10 }), k(2.4, p)]; }],
  S_carry: [2.2, 1, () => { const p = { lean: 10, l: [0.30, 1.46, 0.10], r: [-0.22, 1.08, 0.36], hip: [0, -0.05, 0] }; return [k(0, p), k(1.1, p, { hip: [0, -0.075, 0], lean: 13 }), k(2.2, p)]; }],
};
let clips = null;
// the clips fit everybody, because all bodies share one skeleton: they are worked out once
export function act(n, breathe) {
  if (n.moves.S_stand) return Promise.resolve();
  return (async () => {
    if (!clips) { const p = new Poser(n), made = {}; for (const [name, [len, , keys]] of Object.entries(MOVES)) { made[name] = p.clip(name, keys(), len, 24); if (breathe) await breathe(); } clips = made; }
    for (const [name, [, loop]] of Object.entries(MOVES)) { n.learn(name, clips[name], loop ? { loop: true } : { hold: true }); if (loop) { n.actions[name].setLoop(THREE.LoopRepeat, Infinity); n.actions[name].clampWhenFinished = false; } }
  })();
}
