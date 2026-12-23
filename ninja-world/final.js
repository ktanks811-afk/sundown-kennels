// The final form: a race at its last form and two eaten souls at theirs fuse into one body that nobody else has.
//   dna = { race, el, a: { race, el }, b: { race, el }, path, way, seed }     drawn once, at the moment of the fusion, and kept for good
//     race, el: the ninja's own blood and power    a, b: the two souls    path: 1 light 2 dark    way: 0 to 7, how it fights, from the move this player used most
//     seed: 32 bits that decide which side each soul gets, the seal, the horns' and hair's shape, the skin and the marks
//   sealDna({...}, uses)      draws the seed    cleanDna(x) checks one from a save or from the line    packDna(dna), readDna(text) short text for the line and back
//   finalForm(dna)            described like every other form (ninja-forms.js); the number FINAL stands for it, and ninja.dna or kin.dna says which one it is
//   finalName(dna), seal(dna) its name, and its emblem as a list of strokes: drawn in the Race screen by sealSvg and behind the body by final-gear.js
//   growth(xp), feed(xp, n)   how far a soul has grown: levels 1 to TOP
import * as THREE from 'three';
import { RACES, RANKS, raceOf, raceId } from './races.js';
import { FORMS, formOf } from './ninja-forms.js';
import { plainSoul, tones, vivid, near, HEAD, TAIL, joinAll } from './soul.js';

export const FINAL = 50000;
export const WAYS = [['attack', 'Hundred Arms'], ['heavy', 'World Breaker'], ['shot', 'Six Suns'], ['special', 'Last Word'], ['guard', 'Iron Heaven'], ['dodge', 'Nobody There'], ['vanish', 'Everywhere'], ['charge', 'Open Heart']];
const MID = { kitsora: 'so', onikai: 'ni', ryuuka: 'ryo', tengari: 'ga', volfen: 'vol', gorum: 'go', abyssan: 'bys', kumora: 'mo', novan: 'va', yureth: 'yu' };
const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(), int = (v, hi) => Math.min(hi, Math.max(0, Math.round(+v) || 0));

// ---------- the blood
export const cleanDna = d => { const a = plainSoul(d?.a), b = plainSoul(d?.b); return raceOf(d?.race) && a && b && new Set([d.race, a.race, b.race]).size === 3 ? { race: d.race, el: int(d.el, 14), a, b, path: int(d.path, 2), way: int(d.way, WAYS.length - 1), seed: (+d.seed || 0) >>> 0 } : null; };
export const sealDna = (d, uses = {}) => { const best = WAYS.map(([k], i) => [(uses[k] || 0) * [1, 2.2, 2.6, 6, 3, 3, 4, 3][i], i]).sort((p, q) => q[0] - p[0])[0]; return cleanDna({ ...d, way: best[0] ? best[1] : 0, seed: crypto.getRandomValues(new Uint32Array(1))[0] }); };
const at = race => RACES.findIndex(r => r.id === race);
export const packDna = d => d ? [at(d.race), d.el, at(d.a.race), d.a.el, at(d.b.race), d.b.el, d.path, d.way].map(n => n.toString(16)).join('') + d.seed.toString(36) : '';
export const readDna = s => { if (!/^[0-9a-f]{8}[0-9a-z]{1,7}$/.test(s || '')) return null; const n = [...s.slice(0, 8)].map(c => parseInt(c, 16)), id = i => RACES[n[i]]?.id; return cleanDna({ race: id(0), el: n[1], a: { race: id(2), el: n[3] }, b: { race: id(4), el: n[5] }, path: n[6], way: n[7], seed: parseInt(s.slice(8), 36) }); };
export const finalName = d => HEAD[d.race] + MID[d.a.race] + TAIL[d.b.race], wayName = d => WAYS[d.way][1];

// ---------- a soul grows by the fights it is carried into
export const TOP = 10, COSTS = [10, 16, 24, 34, 46, 60, 76, 94, 114], FULL = COSTS.reduce((a, b) => a + b);
export function growth(xp = 0) { let level = 1, left = Math.max(0, xp); while (level < TOP && left >= COSTS[level - 1]) left -= COSTS[level++ - 1]; return { level, part: level === TOP ? 1 : left / COSTS[level - 1], top: level === TOP }; }

// ---------- the form
const made = new Map();
export const last = (soul, path = 0) => formOf(raceId({ race: at(soul.race), rank: RANKS, el: soul.el, path }));
export function finalForm(dna) {
  const key = packDna(dna); if (!made.has(key)) { if (made.size > 40) made.clear(); made.set(key, build(dna)); } return made.get(key);
}
// three colours that can be told apart at a glance
export function trioOf(d) {
  const own = vivid(raceOf(d.race).glow[0]), pick = (soul, taken) => { const R = raceOf(soul.race), list = [R.glow[0], R.glow[1], FORMS[soul.el * 20].glow[0], R.hair[1], FORMS[soul.el * 20].glow[1]].map(c => vivid(c)); for (const turn of [0, 0.13, -0.13, 0.27, 0.42]) for (const c of list) { const v = turn ? vivid(c, turn + 1) : c; if (!taken.some(t => near(t, v))) return v; } return list[0]; };
  const a = pick(d.a, [own]); return [own, a, pick(d.b, [own, a])];
}
function build(d) {
  const r = random(d.seed), roll = n => Math.floor(r() * n), own = last(d, d.path), A = last(d.a), B = last(d.b), T = trioOf(d), flip = roll(2) ? 1 : -1, name = finalName(d), sigs = [d.race, d.a.race, d.b.race];
  const pale = roll(3), skin = [['#1a141d', 0.86], ['#f1ebf2', 0.8], [mix('#2a1c2b', T[0], 0.07), 0.8]][pale], white = r() < 0.5, HAIRS = ['Flame', 'Crown', 'Wild', 'Mane'], h1 = roll(4), h2 = (h1 + 1 + roll(3)) % 4;
  const boost = k => Math.max(own.boost[k], A.boost[k], B.boost[k]);
  const gear = { trio: { d, own: own.gear, a: A.gear, b: B.gear, flip, T, arms: { size: 0.98 + 0.16 * r(), claws: roll(3) }, core: roll(3), seal: seal(d) }, strands: own.gear.strands || [], skin: { c: skin[0], k: skin[1] }, marks: { kind: [5, own, A, B, 0][roll(5)].gear?.marks?.kind ?? 5, k: 1.25, c: T[0] }, cloak: 0.95, giant: 1 };
  for (const k of ['ears', 'horns', 'fins', 'eyes', 'crown', 'crest']) if (own.gear[k]) gear[k] = own.gear[k];
  joinAll(sigs);
  return {
    level: FINAL, final: d, race: d.race, soul: d.a, duo: true, trio: [T[0], ...(flip > 0 ? [T[1], T[2]] : [T[2], T[1]])], rank: RANKS, step: 10, mood: 2, path: d.path, element: own.element, sig: sigs.join('+'), name, grow: 1.13,
    phases: [`Gather${roll(10)}`, `Strain_${d.a.race}`, `Burst${roll(10)}`, `Finish_${d.race}`], pace: 0.95, stats: own.stats,
    boost: { power: +(boost('power') * 1.13).toFixed(3), speed: +(boost('speed') * 1.05).toFixed(3), tough: +(boost('tough') * 1.14).toFixed(3), drain: 2.1 },
    glow: [T[0], T[1]], hair: white ? ['#fdf8ff', T[0]] : ['#0b070d', T[0]], hairShape: { [HAIRS[h1]]: 1, [HAIRS[h2]]: 0.35 + 0.35 * r() }, cloth: [mix('#0c0910', T[0], 0.07), mix('#141019', T[1], 0.55), mix(T[2], '#ffffff', 0.1)],
    aura: { kind: own.aura.kind, kinds: [own.aura.kind === 6 ? 0 : own.aura.kind, A.aura.kind === 6 ? 0 : A.aura.kind], width: 1.12, height: 1.2, speed: 1.2, detail: 0.9 + 0.5 * r(), twist: (r() - 0.5) * 4, layers: 2, strength: 0.6 },
    bits: { shape: [own, A, B][roll(3)].bits.shape, move: roll(3), count: 125, size: 1.05, speed: 1.3 }, bolts: 3, sigil: { sides: 5 + roll(7), step: 2 + roll(2), rings: 4, spin: (roll(2) ? 1 : -1) * 0.8, size: 2.1 }, burst: [roll(6), roll(6)],
    halo: null, wings: null, horns: null, orbit: null, serpent: null, gear,
  };
}

// ---------- the seal: three broken rings, one for each blood, and a sign in the middle. Nobody else's looks like it
// strokes: { arc: [r, from, to], w, c } or { line: [x, y, x, y], w, c }, in a circle of radius 1; c: whose colour, 0 own 1 a 2 b
export function seal(d) {
  const r = random(d.seed ^ 0x5bd1e995), TAU = Math.PI * 2, out = [], n = 3 + Math.floor(r() * 5), turn = r() * TAU;
  [0.94, 0.80, 0.66].forEach((R, c) => { const parts = 1 + Math.floor(r() * 4), gap = 0.18 + 0.5 * r(), from = r() * TAU; for (let i = 0; i < parts; i++) out.push({ arc: [R, from + i / parts * TAU, from + (i + 1) / parts * TAU - gap], w: [0.045, 0.030, 0.022][c] * (0.8 + 0.7 * r()), c }); });
  const teeth = n * (1 + Math.floor(r() * 3)), long = 0.08 + 0.16 * r(); for (let i = 0; i < teeth; i++) { const a = turn + i / teeth * TAU, big = i % (teeth / n) === 0; out.push({ line: [Math.cos(a) * 0.97, Math.sin(a) * 0.97, Math.cos(a) * (1.0 + long * (big ? 1.5 : 0.7)), Math.sin(a) * (1.0 + long * (big ? 1.5 : 0.7))], w: big ? 0.05 : 0.025, c: i % 3 }); }
  const hop = 1 + Math.floor(r() * (n - 1) / 2), R = 0.60; for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, b = turn + ((i + hop) % n) / n * TAU; out.push({ line: [Math.cos(a) * R, Math.sin(a) * R, Math.cos(b) * R, Math.sin(b) * R], w: 0.022, c: i % 3 }); }
  const arms = 2 + Math.floor(r() * 3), hook = (r() < 0.5 ? 1 : -1) * (0.5 + 0.7 * r()); for (let i = 0; i < arms; i++) { const a = turn + i / arms * TAU; out.push({ line: [Math.cos(a) * 0.08, Math.sin(a) * 0.08, Math.cos(a) * 0.30, Math.sin(a) * 0.30], w: 0.05, c: i % 3 }, { line: [Math.cos(a) * 0.30, Math.sin(a) * 0.30, Math.cos(a + hook) * 0.38, Math.sin(a + hook) * 0.38], w: 0.04, c: (i + 1) % 3 }); }
  return out;
}
export function sealSvg(d, size = 64) {
  const T = trioOf(d), f = v => v.toFixed(3), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '-1.35 -1.35 2.7 2.7'); svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('aria-hidden', 'true');
  for (const s of seal(d)) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), L = s.line, A = s.arc; p.setAttribute('d', L ? `M${f(L[0])} ${f(-L[1])}L${f(L[2])} ${f(-L[3])}` : `M${f(Math.cos(A[1]) * A[0])} ${f(-Math.sin(A[1]) * A[0])}A${A[0]} ${A[0]} 0 ${A[2] - A[1] > Math.PI ? 1 : 0} 0 ${f(Math.cos(A[2]) * A[0])} ${f(-Math.sin(A[2]) * A[0])}`); p.setAttribute('fill', 'none'); p.setAttribute('stroke', T[s.c]); p.setAttribute('stroke-width', f(s.w * 1.5)); p.setAttribute('stroke-linecap', 'round'); svg.append(p); }
  return svg;
}
