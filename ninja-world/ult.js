// The recipe of a self-made ultimate: what can be picked, which recipes are allowed, names for them, and what each rival made for itself.
//   { pose: 'sky', el: 'Ember', shape: 'orb', finish: 'boom', name: 'Falling Sun Verdict' }
//   cleanUlt(saved)      the same recipe with anything unknown taken out, or null
//   suggest(recipe, n)   a name that fits the parts; another n gives another name
//   rivalUlt('Kaede', 'Frost')   always the same recipe for the same rival
// How the parts look and move is in ult-fx.js and ult-moves.js; the scene in a fight is in ult-fight.js, the screen to make one in ultimate.js.
import { MARK } from './ninja-techfx.js';
export const ELEMENTS = Object.keys(MARK).filter(e => e !== 'None');
export const POSE_NAMES = { signs: 'Hand signs', sky: 'Sky hold', hip: 'Hip charge', float: 'Float', ground: 'Ground palm', finger: 'One finger', roar: 'Roar', whirl: 'Whirl' };
export const SHAPE_NAMES = { beam: 'Beam', orb: 'Sphere', rain: 'Rain', beast: 'Beast', blade: 'Sword', storm: 'Cyclone', fist: 'Fist', quake: 'Eruption' };
export const FINISH_NAMES = { boom: 'Big bang', hole: 'Black hole', shatter: 'Shatter', cuts: '1000 cuts', pillar: 'Pillar', seal: 'Seal' };
export const LONGEST = 22;
const WORDS = {
  first: { Ember: ['Blazing', 'Inferno', 'Burning'], Storm: ['Thunder', 'Raging', 'Lightning'], Tide: ['Drowning', 'Deep Sea', 'Tidal'], Frost: ['Frozen', 'Winter', 'Glacier'], Gale: ['Howling', 'Tempest', 'Skyborne'], Stone: ['Mountain', 'Iron', 'Titan'], Venom: ['Toxic', 'Serpent', 'Venom'], Blossom: ['Blooming', 'Petal', 'Spring'], Lunar: ['Moonlit', 'Silver', 'Midnight'], Solar: ['Solar', 'Golden', 'Dawn'], Void: ['Hollow', 'Endless', 'Abyss'], Crystal: ['Diamond', 'Prism', 'Mirror'], Crimson: ['Crimson', 'Scarlet', 'Blood'], Spirit: ['Phantom', 'Ghost', 'Soul'], Dragon: ['Dragon', 'Wyrm', 'Ancient'] },
  shape: { beam: ['Cannon', 'Ray', 'Flash'], orb: ['Star', 'Planet', 'Sphere'], rain: ['Rain', 'Barrage', 'Downfall'], beast: ['Fang', 'Hunt', 'Howl'], blade: ['Blade', 'Edge', 'Verdict'], storm: ['Cyclone', 'Spiral', 'Vortex'], fist: ['Fist', 'Hammer', 'Impact'], quake: ['Eruption', 'Uprising', 'Spires'] },
  finish: { boom: ['Final', 'Big Bang', 'Nova'], hole: ['Eclipse', 'Gravity', 'Zero'], shatter: ['Breaking', 'Shatter', 'Ruin'], cuts: ['Thousand', 'Silent', 'Razor'], pillar: ['Heaven', 'Judgment', 'Rising'], seal: ['Sealing', 'Eternal', 'Forbidden'] },
};
const known = { pose: POSE_NAMES, shape: SHAPE_NAMES, finish: FINISH_NAMES }, own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), pick = (L, n) => L[Math.abs(n) % L.length];
export const cleanName = s => String(s ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, LONGEST);
export function suggest(r, n = 0) {
  const a = WORDS.first[r.el], b = WORDS.shape[r.shape], c = WORDS.finish[r.finish], all = []; for (let i = 0; i < 27; i++) { const x = pick(a, i), y = pick(b, Math.floor(i / 3)), z = pick(c, Math.floor(i / 9)); for (const s of [`${x} ${z} ${y}`, `${z} ${x} ${y}`, `${x} ${y}`]) if (s.length <= LONGEST && !all.includes(s)) all.push(s); }
  return pick(all, n * 7 + 3 * Object.keys(POSE_NAMES).indexOf(r.pose));
}
export function cleanUlt(r) {
  if (!r || typeof r !== 'object' || !ELEMENTS.includes(r.el) || !Object.entries(known).every(([k, o]) => own(o, r[k]))) return null;
  const { pose, el, shape, finish } = r, out = { pose, el, shape, finish }; out.name = cleanName(r.name).trim() || suggest(out); return out;
}
const seedOf = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
export function rivalUlt(name, el) {
  let h = seedOf(name || 'Rival'); const next = o => { h = Math.imul(h ^ h >>> 15, 2246822519) + 1 >>> 0; const L = Array.isArray(o) ? o : Object.keys(o); return L[h % L.length]; }, r = { pose: next(POSE_NAMES), el: ELEMENTS.includes(el) ? el : next(ELEMENTS), shape: next(SHAPE_NAMES), finish: next(FINISH_NAMES) };
  return { ...r, name: suggest(r, h % 9) };
}
