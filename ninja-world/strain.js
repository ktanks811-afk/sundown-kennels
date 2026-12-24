// The strain: what all eaten souls have made of a ninja. Nobody turns into the race they ate and nothing is worn or taken off; every soul melts into one new blood.
//   strainOf([{ race, el }, ...], bonus)     the souls in the order they were eaten make one strain. bonus(race): 0 to 3, how much this blood has grown since
//   strain = { race, el, list, last, v, root, seed }
//     list     every blood in it, the biggest first: [{ race, el, n }], n its size. race and el are those of the biggest, so whatever only knows one soul still works
//     last     the race eaten last, v which of ten variants its fused power is, root and seed numbers drawn from the order: root from the first soul, seed from all of them
//   feed(strain, soul)       the strain with one more soul in it
//   cleanStrain(x)            checks one from a save or the line; one plain soul { race, el } counts as a strain of one
//   packStrain, readStrain    the same as a short text for the line
//   strainName(race, strain)  the name of the new bloodline: the head stays, the end changes with every soul
//   powerName('Void', strain, 'Void Veil')    the name of the own power or one of its forms with that blood in it: 'Voidrexa Veil'
//   shares(race, strain)      how much of the body each blood has, the own one first: [{ race, k }], together 1
//   frameOf(strain)           what it does to the build: { tall, broad, thick, arm, hunch, heavy }, all 0 for somebody who ate nobody
// Order matters: the same souls eaten the other way round give another name, other mutations and another power.
import { RACES, raceOf } from './races.js';
import { rareOf } from './rare.js';
import { clanOf, cleanLine } from './clans.js';

export const MOST = 10;
const idx = id => RACES.findIndex(r => r.id === id), hash = (h, n) => { h = Math.imul(h ^ (n + 0x9E3779B9 + (h << 6) + (h >>> 2)), 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
export const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const plainSoul = s => { const el = Math.round(+s?.el); const line = cleanLine(s?.line); return raceOf(s?.race) && el >= 0 && el < 15 ? { race: s.race, el, ...(line ? { line } : {}) } : null; };

export function strainOf(souls, bonus = () => 0) {
  const L = souls.map(plainSoul).filter(Boolean); if (!L.length) return null; const by = new Map(); let seed = 0x7a9, root = 0, v = 0;
  L.forEach((q, i) => { const o = by.get(q.race) || { race: q.race, n: 0 }; o.n++; o.el = q.el; o.line = q.line || o.line; o.at = i; by.set(q.race, o); seed = hash(seed, idx(q.race) * 15 + q.el + 1500 * (q.line || 0)); if (!i) root = seed; v = i ? (v + 1 + seed % 9) % 10 : seed % 10; });
  const list = [...by.values()].map(o => ({ ...o, n: Math.min(35, o.n + Math.min(3, Math.max(0, Math.round(bonus(o.race) || 0)))) })).sort((a, b) => b.n - a.n || b.at - a.at).map(({ race, el, n, line }) => ({ race, el, n, ...(line ? { line } : {}) }));
  return { race: list[0].race, el: list[0].el, list, last: L.at(-1).race, v, root, seed };
}
// one more soul in a strain that came over the line; the same as if it had been eaten last
export function feed(s, soul) { const q = cleanStrain(s), one = plainSoul(soul); if (!q || !one) return one ? strainOf([one]) : q; const seed = hash(q.seed, idx(one.race) * 15 + one.el + 1500 * (one.line || 0)), list = q.list.filter(o => o.race !== one.race), was = q.list.find(o => o.race === one.race); list.unshift({ ...one, n: Math.min(35, (was?.n || 0) + 1) }); list.sort((a, b) => b.n - a.n); return { race: list[0].race, el: list[0].el, list: list.slice(0, MOST), last: one.race, v: (q.v + 1 + seed % 9) % 10, root: q.root, seed }; }
export function cleanStrain(s) {
  const one = plainSoul(s); if (!one) return null; if (!Array.isArray(s.list) || !s.list.length) return strainOf([one]);
  const seen = new Set(), list = s.list.map(q => { const c = plainSoul(q), n = Math.round(+q?.n); return c && n >= 1 && !seen.has(c.race) && seen.add(c.race) ? { ...c, n: Math.min(35, n) } : null; }).filter(Boolean).slice(0, MOST); if (!list.length) return strainOf([one]);
  return { race: list[0].race, el: list[0].el, list, last: seen.has(s.last) ? s.last : list[0].race, v: Math.min(9, Math.max(0, Math.round(+s.v) || 0)), root: (+s.root || 0) >>> 0, seed: (+s.seed || 0) >>> 0 };
}
export const packStrain = s => s?.list ? `${idx(s.last)}${s.v}${s.root.toString(36).padStart(7, '0')}${s.seed.toString(36).padStart(7, '0')}${s.list.map(q => idx(q.race) + q.el.toString(16) + q.n.toString(36)).join('')}` : '';
export function readStrain(t) {
  if (!/^\d{2}[0-9a-z]{14}([0-9][0-9a-e][0-9a-z]){1,10}$/.test(t || '')) return null; const list = t.slice(16).match(/.../g).map(q => ({ race: RACES[+q[0]]?.id, el: parseInt(q[1], 16), n: parseInt(q[2], 36) }));
  return cleanStrain({ race: list[0].race, el: list[0].el, list, last: RACES[+t[0]]?.id, v: +t[1], root: parseInt(t.slice(2, 9), 36), seed: parseInt(t.slice(9, 16), 36) });
}
export const strainKey = s => { const q = s && cleanStrain(s); return q ? packStrain(q) + q.list.map(o => o.line ? '.' + o.line : '').join('') : ''; };
// how many souls are in it, grown ones counted for more
export const weightOf = s => s?.list ? s.list.reduce((n, q) => n + q.n, 0) : 0;

const FRONT = { kitsora: ['Kit', 'Kiz', 'Soren'], onikai: ['Onik', 'Onaz', 'Akur'], ryuuka: ['Ryuk', 'Ryuz', 'Drag'], tengari: ['Teng', 'Tenz', 'Garud'], volfen: ['Volf', 'Vulk', 'Fenr'], gorum: ['Gorm', 'Gorv', 'Grun'], abyssan: ['Abyss', 'Azur', 'Thal'], kumora: ['Kum', 'Kumr', 'Arak'], novan: ['Nov', 'Novr', 'Solv'], yureth: ['Yur', 'Yurv', 'Mourn'] };
const MID = ['a', 'e', 'o', 'u', 'ai', 'ar', 'ez', 'or', 'ul', 'iv', 'en', 'ax'], END = ['kros', 'vane', 'thul', 'zar', 'mir', 'gath', 'rexa', 'nox', 'dric', 'shai', 'loth', 'vyr', 'kane', 'moru', 'zeth', 'rune', 'tara', 'goro', 'ryn', 'vex', 'dane', 'kiru', 'saga', 'bane'];
export function strainName(race, s, line = 0) { const R = raceOf(race); if (!R) return ''; const q = cleanStrain(s), C = clanOf(race, line); if (!q || C?.own) return C?.name || R.name; const F = C ? [C.name.slice(0, 4).replace(/[aeiou]+$/, '')] : FRONT[race]; return F[q.root % F.length] + MID[(q.root >>> 8) % MID.length] + END[(q.seed >>> 4) % END.length]; }

// the ninja's own power with that blood in it: the word grows another end with every soul
export const powerName = (element, s, name = element) => { const q = cleanStrain(s); return q ? name.replace(element, rareOf(q)?.name || element + END[(q.seed >>> 11) % END.length]) : name; };

export function shares(race, s) {
  const q = cleanStrain(s), L = q ? q.list : [], own = 1.6 + 0.25 * L.length, by = new Map(raceOf(race) ? [[race, own]] : []); for (const o of L) by.set(o.race, (by.get(o.race) || 0) + o.n ** 0.65); const sum = [...by.values()].reduce((a, b) => a + b, 0) || 1; return [...by].map(([id, k]) => ({ race: id, k: k / sum }));
}

// what the blood of each race does to a body: height, width of chest and shoulders, thickness of the limbs, length of the arms, how far it stoops
const BUILD = {
  kitsora: [0.00, -0.12, -0.18, 0.02, 0.04], onikai: [0.10, 0.20, 0.22, 0.05, 0.10], ryuuka: [0.10, 0.12, 0.06, 0.06, -0.05], tengari: [0.08, -0.14, -0.26, 0.10, 0.05], volfen: [-0.01, -0.04, -0.12, 0.06, 0.20],
  gorum: [0.22, 0.44, 0.52, 0.10, 0.12], abyssan: [0.04, 0.08, 0.04, 0.14, 0.02], kumora: [0.04, -0.20, -0.32, 0.18, 0.16], novan: [0.05, 0.08, 0.08, 0.00, -0.09], yureth: [0.09, -0.12, -0.28, 0.14, 0.05],
}, FRAME = ['tall', 'broad', 'thick', 'arm', 'hunch'];
export const NOFRAME = { tall: 0, broad: 0, thick: 0, arm: 0, hunch: 0, heavy: 0 };
export function frameOf(s, much = 1) {
  const q = cleanStrain(s); if (!q) return NOFRAME; const sum = q.list.reduce((n, o) => n + o.n, 0), k = (1 - 0.62 ** sum) * much, r = random(q.seed), out = {};
  FRAME.forEach((id, i) => { out[id] = +(k * q.list.reduce((n, o) => n + BUILD[o.race][i] * o.n / sum, 0) * (0.9 + 0.2 * r())).toFixed(4); }); out.heavy = +Math.max(-1, Math.min(1, (out.broad + out.thick) * 1.5)).toFixed(4); return out;
}
// the same build in a fight: a heavy one takes more, a lean one is quicker. Small on purpose
export const bulk = s => { const h = frameOf(s).heavy; return { power: 1 + 0.03 * h, speed: 1 - 0.05 * h, tough: 1 + 0.06 * h }; };
