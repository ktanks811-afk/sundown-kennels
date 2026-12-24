// Eaten souls: a ninja who ate one is of a new blood. What the souls add up to is in strain.js, the scene of eating one in feast.js, the fight for it in soul-mind.js.
//   cleanSoul(x)               the strain of a save, of the line, or of one plain soul { race, el }
//   formWith(id, soul)         any form, element or race, of that blood: colours, hair, clothes and a body that no single race has (blend-gear.js)
//   hybridName('kitsora', soul)           the name of the new bloodline
//   blendTraits(race, soul, stage, look)  the small signs that stay on outside a form
//   teachForm(ninja, form)     the moves the form needs; the special of a blended blood is one new move (blend-art.js)
// The numbers of forms do not change: the ninja (ninja.soul) and the fighter (fighter.kin.soul) carry the strain beside them.
import * as THREE from 'three';
import { RACES, raceOf, raceId } from './races.js';
import { FORMS, formOf } from './ninja-forms.js';
import { teachRace } from './race-moves.js';
import { SPECIALS, SIGNATURES } from './ninja-specials.js';
import { FINAL, finalForm } from './final.js';
import { cleanStrain, plainSoul, powerName, strainKey, strainName } from './strain.js';
import { blendGear } from './blend-gear.js';
import { ensureArt, fusedId } from './blend-art.js';
import { rareOf } from './rare.js';
import { bloodOf, clanAt, clanTraits } from './clans.js';

export const cleanSoul = cleanStrain; export { plainSoul };
// pieces of one race that fill its sign: from there on more pieces do not help any further
export const SOUL = 36;
export const elementAt = i => FORMS[i * 20].element, elementIndex = level => Math.floor((Math.min(300, Math.max(1, level)) - 1) / 20);
export const HEAD = { kitsora: 'Kit', onikai: 'Oni', ryuuka: 'Ryu', tengari: 'Ten', volfen: 'Vol', gorum: 'Gor', abyssan: 'Aby', kumora: 'Kumo', novan: 'Nova', yureth: 'Yure' }, TAIL = { kitsora: 'sora', onikai: 'kai', ryuuka: 'ryu', tengari: 'gari', volfen: 'fen', gorum: 'rum', abyssan: 'ssan', kumora: 'mora', novan: 'van', yureth: 'reth' };
export const hybridName = strainName;

// ---------- colours: the two must be told apart at a glance
const C = c => new THREE.Color(c), hex = c => '#' + c.getHexString(), mix = (a, b, k) => hex(C(a).lerp(C(b), k)), hsl = c => C(c).getHSL({}, THREE.SRGBColorSpace);
export const near = (a, b) => { const p = hsl(a), q = hsl(b), h = Math.abs(p.h - q.h), d = Math.min(h, 1 - h), grey = Math.min(p.s, q.s) < 0.25 || Math.max(p.l, q.l) > 0.93; return d < 0.09 && !grey && Math.abs(p.l - q.l) < 0.3; };
export const vivid = (c, turn = 0) => { const o = hsl(c); return hex(C(c).setHSL((o.h + turn) % 1, Math.max(o.s, 0.75), Math.min(0.64, Math.max(0.5, o.l)), THREE.SRGBColorSpace)); };
const apart = (a, list) => { const c = list.map(c => vivid(c)).find(c => !near(a, c)); return c || vivid(list[0], 0.2); };
// [own colour, the soul's colour]. race forms lean on the blood, element forms on the power
export const tones = (own, soul, byRace = true) => { const B = bloodOf(soul.race, soul.line), blood = B.glow[0], power = FORMS[soul.el * 20].glow[0]; return [own, apart(own, byRace ? [blood, power, B.hair[1]] : [power, blood, B.hair[1]])]; };
// the colours of every blood in it, the biggest first, none like the one before
export const hues = (own, soul) => { const L = []; for (const q of soul.list || [soul]) { const c = tones(own, q)[1]; L.push(L.some(o => near(o, c)) ? FORMS[q.el * 20].glow[0] : c); } return L; };
const pal = (fur, tip, bone, own, soul, list = hues(own, soul)) => ({ fur: mix(fur, list[0], 0.16), tip: mix(tip, list[0], 0.22), bone: bone || '#f2e6d0', glow: own, more: [...list, ...(list.length < 2 ? [mix(own, list[0], 0.5), vivid(mix(own, list[0], 0.5), 0.08)] : [mix(list[0], list[1], 0.5)])] });
export const blendTraits = (race, soul, stage, look, line = 0) => { const g = blendGear(race, soul, 1.4 + 0.75 * stage, 0, pal(mix(look.hair[1], look.hair[0], 0.12), look.tip, null, look.glow, soul)); const o = relicOf(race, line, soul, stage); if (o?.horns && g.fuse) delete g.fuse.horns; return Object.assign(g, o || {}); };
// the big thing of a new race stays in the blood: the ninja's own, or else that of the biggest soul that has one
const relicOf = (race, line, soul, stage) => { const q = line ? { race, line } : cleanStrain(soul)?.list.find(o => o.line), g = q && clanTraits(q.race, q.line, stage); if (!g) return null; const { relic, horns, eyes, skin } = g; return { relic, ...(horns ? { horns } : {}), ...(eyes ? { eyes } : {}), ...(skin ? { skin } : {}) }; };
function relics(f, a, soul) { if (a.gear?.relic) { f.gear.relic = a.gear.relic; if (clanAt(a.clan)?.own) for (const k of ['horns', 'eyes', 'skin']) if (a.gear[k]) f.gear[k] = a.gear[k]; if (f.gear.horns && f.gear.fuse) delete f.gear.fuse.horns; } else { const r = relicOf('', 0, soul, 0)?.relic; if (r) f.gear.relic = { ...r, k: 0.62 + 0.035 * a.step, step: a.step }; } if (f.gear.relic && f.gear.strands.length > 1) f.gear.strands.length = 1; if (f.gear.relic && f.gear.fuse) delete f.gear.fuse.wing; }

// ---------- forms
const made = new Map();
// dna: which final form is meant when the number is FINAL, see final.js
export function formWith(id, soul, dna = null) {
  if (id === FINAL && dna) return finalForm(dna);
  if (!soul) return formOf(id); const key = `${id}|${strainKey(soul)}`; if (!made.has(key) && made.size > 600) made.clear(); if (!made.has(key)) made.set(key, melt(formOf(id), soul)); return made.get(key);
}
// one orb for every colour in the blood
const orbs = (o, n) => ({ kind: 'sphere', radius: 0.78, tilt: 0.35, speed: 1.1, size: 0.9, ...o, count: Math.max(o?.count || 0, n) });
// A form is the ninja's own power with every soul in it: each one lends a colour and an orb, the biggest leads, and the name and the pairing turn with every soul eaten
function melt(a, plain) {
  const soul = cleanStrain(plain), many = hues(a.glow[0], soul), pick = n => many[(soul.seed >>> n) % many.length];
  // what the eaten ninja would look like at the same height
  const b = a.race ? formOf(raceId({ race: RACES.findIndex(r => r.id === soul.race), rank: a.rank, el: soul.el, line: soul.list[0].line })) : FORMS[soul.el * 20 + a.rank - 1], T = tones(a.glow[0], soul, !!a.race), [, two] = T, more = (p, q) => { const o = { ...p }; for (const k in q) o[k] = Math.max(o[k] || 0, 0.75 * q[k]); return o; }, most = (p, q) => Math.max(p || 0, q || 0);
  const all = soul.list.map(q => a.race ? formOf(raceId({ race: RACES.findIndex(r => r.id === q.race), rank: a.rank, el: q.el, line: q.line })) : FORMS[q.el * 20 + a.rank - 1]), part = k => a[k] || all.find(q => q[k])?.[k] || null;
  const f = { ...a, soul, duo: true, many: [a.glow[0], ...many], glow: T, name: a.race ? `${strainName(a.race, soul, a.line)} ${a.line ? a.name.split(' ').at(-1) : a.name}` : powerName(a.element, soul, a.name), sig: clanAt(a.clan)?.own ? ensureArt(a.sig) : ensureArt(fusedId(a.race || a.sig || a.element, soul)),      // whoever started a race keeps the attack they gave it
    hair: [mix(a.hair[0], many.at(-1), 0.12), mix(two, '#ffffff', 0.18)], cloth: [a.cloth[0], mix(b.cloth[1], two, 0.35), mix(mix(a.cloth[2], a.glow[0], 0.3), many.length > 1 ? pick(7) : a.glow[0], 0.45)], hairShape: all.slice(0, 3).reduce((h, q) => more(h, q.hairShape), a.hairShape),
    aura: { ...a.aura, layers: Math.min(3, Math.max(2, a.aura.layers, many.length)), kinds: [a.aura.kind, b.aura.kind === 6 ? 0 : b.aura.kind], strength: Math.max(a.aura.strength, b.aura.strength) }, bits: { ...a.bits, count: Math.round(a.bits.count * 1.15) }, bolts: Math.max(a.bolts || 0, ...all.map(q => q.bolts || 0)), burst: [a.burst[0], b.burst[1]],
    halo: part('halo'), wings: a.gear?.wings ? a.wings : part('wings'), horns: a.race ? null : part('horns'), serpent: part('serpent'), orbit: orbs(part('orbit'), many.length + 1) };
  if (a.race) {
    f.phases = [a.phases[0], `Strain_${a.race}`, b.phases[2], `Finish_${soul.race}`]; f.gear = blendGear(a.race, soul, a.step, a.mood, pal(mix(a.hair[1], a.hair[0], 0.12), a.glow[1], null, a.glow[0], soul, many)); relics(f, a, soul); f.gear.cloak = Math.min(1, most(a.gear.cloak, b.gear.cloak) * 0.8 + 0.3); f.gear.giant = most(a.gear.giant, b.gear.giant); f.bolts = most(f.bolts, f.gear.bolts);
    f.boost = { power: Math.max(a.boost.power, b.boost.power) * 1.03, speed: Math.max(a.boost.speed, b.boost.speed), tough: Math.max(a.boost.tough, b.boost.tough), drain: +(a.boost.drain * 0.94).toFixed(2) };
  }
  const rare = rareOf(soul); if (rare) wake(f, a, rare);
  return f;
}
// three bloods that belong together (rare.js) take the form over: its colours, its name, its special and something nobody else wears. The body stays the blend
function wake(f, a, r) {
  const [c, d] = r.glow; f.rare = r.id; f.glow = [...r.glow]; f.many = [c, d, ...f.many.slice(1)]; f.name = a.race ? `${r.name} ${a.name}` : a.name.replace(a.element, r.name); f.hair = [...r.hair]; f.cloth = [mix(a.cloth[0], r.hair[0], 0.5), mix(f.cloth[1], c, 0.55), mix(d, '#ffffff', 0.2)];
  f.aura = { ...f.aura, kinds: [r.aura, f.aura.kinds[0] === 6 ? 0 : f.aura.kinds[0]], layers: 3, strength: Math.max(f.aura.strength, 0.8) }; f.halo = f.wings = null; f.regalia = r.id; if (f.boost) f.boost = { ...f.boost, power: f.boost.power * 1.04, tough: f.boost.tough * 1.04 };
}

// ---------- the special of a final form
const WORDS = { kitsora: ['Ninefold', 'Tailstorm'], onikai: ['Crimson', 'Garden'], ryuuka: ['Skyfang', 'Descent'], tengari: ['Black', 'Feathers'], volfen: ['Thunder', 'Hunt'], gorum: ['Falling', 'Mountain'], abyssan: ['Drowning', 'Abyss'], kumora: ['Silken', 'Execution'], novan: ['Burning', 'Starfall'], yureth: ['Ghostly', 'Court'] };
// three specials, one into the next
export function joinAll(list) {
  const key = list.join('+'); if (SPECIALS[key]) return; SIGNATURES[key] = `${WORDS[list[0]][0]} ${WORDS[list[2]][1]}`;
  SPECIALS[key] = (fx, o) => list.forEach((id, i) => { const c = (o.trio || [...o.colors, o.colors[0]])[i], end = i === list.length - 1, cast = () => SPECIALS[id](fx, { ...o, colors: [c, mix(c, '#ffffff', 0.55)], hit: (k, z) => o.hit(k * 0.62, end && z) }); if (i) fx.later(0.26 * i, cast); else cast(); });
}
export function teachForm(ninja, f) {
  if (f.final) for (const s of [f.final.a, f.final.b]) teachRace(ninja, s.race);
  if (f.race) { teachRace(ninja, f.race); if (f.soul) teachRace(ninja, f.soul.race); } if (!f.sig?.includes('+') || ninja.moves['Sig' + f.sig]) return;
  if (f.soul || f.clan >= 0) ensureArt(f.sig);
  const from = 'Sig' + f.sig.split('+')[0]; ninja.learn('Sig' + f.sig, ninja.actions[from].getClip(), { ...ninja.moves[from] });
}
