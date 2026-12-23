// Eaten souls: a ninja who carries one is a hybrid of two races and two powers. The scene of eating one is in feast.js, choosing one is in lineage.js.
//   soul = { race: 'volfen', el: 1 }      the race and the element (0 to 14) of whoever was eaten; cleanSoul(x) checks one from a save or from the line
//   formWith(id, soul)         any form, element or race, melted with the soul: colours, hair, clothes, gear and tails of both
//   hybridName('kitsora', soul)           'Kitfen'
//   mixTraits(a, b, tones)     the small signs that stay on outside a form, of both races
//   teachForm(ninja, form)     the moves the form needs; a hybrid's special plays both its races' (or elements') specials, one into the other
// The numbers of forms do not change: the ninja (ninja.soul) and the fighter (fighter.kin.soul) carry the soul beside them.
import * as THREE from 'three';
import { RACES, raceOf, raceId } from './races.js';
import { FORMS, formOf } from './ninja-forms.js';
import { teachRace } from './race-moves.js';
import { SPECIALS, SIGNATURES } from './ninja-specials.js';
import { FINAL, finalForm } from './final.js';

export const cleanSoul = s => { const el = Math.round(+s?.el); return raceOf(s?.race) && el >= 0 && el < 15 ? { race: s.race, el } : null; };
// pieces of one race that fill its sign: from there on more pieces do not help any further
export const SOUL = 36;
export const elementAt = i => FORMS[i * 20].element, elementIndex = level => Math.floor((Math.min(300, Math.max(1, level)) - 1) / 20);
export const HEAD = { kitsora: 'Kit', onikai: 'Oni', ryuuka: 'Ryu', tengari: 'Ten', volfen: 'Vol', gorum: 'Gor', abyssan: 'Aby', kumora: 'Kumo', novan: 'Nova', yureth: 'Yure' }, TAIL = { kitsora: 'sora', onikai: 'kai', ryuuka: 'ryu', tengari: 'gari', volfen: 'fen', gorum: 'rum', abyssan: 'ssan', kumora: 'mora', novan: 'van', yureth: 'reth' };
export const hybridName = (race, soul) => !soul || !raceOf(race) ? raceOf(race)?.name || '' : race === soul.race ? `Twin ${raceOf(race).name}` : HEAD[race] + TAIL[soul.race];

// ---------- colours: the two must be told apart at a glance
const C = c => new THREE.Color(c), hex = c => '#' + c.getHexString(), mix = (a, b, k) => hex(C(a).lerp(C(b), k)), hsl = c => C(c).getHSL({}, THREE.SRGBColorSpace);
export const near = (a, b) => { const p = hsl(a), q = hsl(b), h = Math.abs(p.h - q.h), d = Math.min(h, 1 - h), grey = Math.min(p.s, q.s) < 0.25 || Math.max(p.l, q.l) > 0.93; return d < 0.09 && !grey && Math.abs(p.l - q.l) < 0.3; };
export const vivid = (c, turn = 0) => { const o = hsl(c); return hex(C(c).setHSL((o.h + turn) % 1, Math.max(o.s, 0.75), Math.min(0.64, Math.max(0.5, o.l)), THREE.SRGBColorSpace)); };
const apart = (a, list) => { const c = list.map(c => vivid(c)).find(c => !near(a, c)); return c || vivid(list[0], 0.2); };
// [own colour, the soul's colour]. race forms lean on the blood, element forms on the power
export const tones = (own, soul, byRace = true) => { const blood = raceOf(soul.race).glow[0], power = FORMS[soul.el * 20].glow[0]; return [own, apart(own, byRace ? [blood, power, raceOf(soul.race).hair[1]] : [power, blood, raceOf(soul.race).hair[1]])]; };

// ---------- gear of two bodies on one
const isTail = s => s.bone === 'Hips' && s.kind !== 'chain', most = (a, b) => Math.max(a || 0, b || 0);
function mixGear(a, b, [ca, cb], step) {
  const g = { ...b, ...a }, A = a.strands || [], B = b.strands || [], ta = A.find(isTail), tb = B.find(isTail), tails = [];
  const both = (s, count, more) => ({ ...s, count, fan: Math.max(s.fan, Math.min(1.5, 0.22 * count)), c: [ca, cb], duo: [cb, ca], ...more });      // every other tail the other way round
  if (ta && tb && ta.kind !== tb.kind) tails.push(both(ta, Math.max(2, ta.count)), both(tb, Math.max(2, tb.count), { lift: tb.lift + 0.55, len: tb.len * 0.85 }));
  else if (ta || tb) tails.push(both(ta || tb, Math.min(9, Math.max(2, (ta?.count || 0) + (tb?.count || 0)))));
  else tails.push(both({ bone: 'Hips', at: [0, 0.02, -0.11], len: 0.8 + 0.04 * step, rad: 0.075, kind: 'fluff', fan: 0.4, lift: 0.1, curl: 0.85, wave: 0.45, speed: 2.4 }, 2 + Math.floor(step / 3)));      // neither has a tail: the soul grows them
  g.strands = [...tails, ...A.filter(s => !isTail(s)), ...B.filter(s => !isTail(s))];
  if (a.wings && b.wings) g.wings = { ...a.wings, pairs: Math.min(3, a.wings.pairs + 1), c: [a.wings.c[0], cb] };
  if (a.horns && b.horns) g.horns = { ...a.horns, c: [a.horns.c[0], cb] };
  if (a.ears && b.ears) g.ears = { ...a.ears, c: [a.ears.c[0], cb] };
  if (a.skin && b.skin) g.skin = { c: mix(a.skin.c, b.skin.c, 0.5), k: most(a.skin.k, b.skin.k) };
  const k = most(a.marks?.k, b.marks?.k); if (k) g.marks = { kind: (b.marks || a.marks).kind, k, c: cb };
  g.claws = most(a.claws, b.claws); g.fangs = a.fangs || b.fangs; return g;
}
export const mixTraits = (a, b, t) => mixGear(a || {}, b || {}, t, 1);

// ---------- forms
const made = new Map(), first = s => s.split(' ')[0], last = s => s.split(' ').pop();
// dna: which final form is meant when the number is FINAL, see final.js
export function formWith(id, soul, dna = null) {
  if (id === FINAL && dna) return finalForm(dna);
  if (!soul) return formOf(id); const key = `${id}|${soul.race}|${soul.el}`; if (!made.has(key)) made.set(key, melt(formOf(id), soul)); return made.get(key);
}
function melt(a, soul) {
  // what the eaten ninja would look like at the same height
  const b = a.race ? formOf(raceId({ race: RACES.findIndex(r => r.id === soul.race), rank: a.rank, el: soul.el })) : FORMS[soul.el * 20 + a.rank - 1], T = tones(a.glow[0], soul, !!a.race), [, two] = T, more = (p, q) => { const o = { ...p }; for (const k in q) o[k] = Math.max(o[k] || 0, 0.75 * q[k]); return o; }, own = a.sig || a.element, theirs = b.sig || b.element;
  const f = { ...a, soul, duo: true, glow: T, name: a.race ? `${hybridName(a.race, soul)} ${a.name}` : a.element === b.element ? a.name : `${first(a.name)} ${last(b.name)}`, sig: own === theirs ? a.sig : `${own}+${theirs}`,
    hair: [a.hair[0], mix(two, '#ffffff', 0.18)], cloth: [a.cloth[0], mix(b.cloth[1], two, 0.35), mix(a.cloth[2], a.glow[0], 0.3)], hairShape: more(a.hairShape, b.hairShape),
    aura: { ...a.aura, layers: Math.max(2, a.aura.layers), kinds: [a.aura.kind, b.aura.kind === 6 ? 0 : b.aura.kind], strength: Math.max(a.aura.strength, b.aura.strength) }, bits: { ...a.bits, count: Math.round(a.bits.count * 1.15) }, bolts: most(a.bolts, b.bolts), burst: [a.burst[0], b.burst[1]],
    halo: a.halo || b.halo, wings: a.wings || (b.wings && !a.gear?.wings ? b.wings : null), horns: a.horns || b.horns, orbit: a.orbit || b.orbit, serpent: a.serpent || b.serpent };
  if (a.race) {
    f.phases = [a.phases[0], `Strain_${a.race}`, b.phases[2], `Finish_${soul.race}`]; f.gear = mixGear(a.gear, b.gear, T, a.step); f.gear.cloak = Math.min(1, most(a.gear.cloak, b.gear.cloak) * 0.8 + 0.3); f.gear.giant = most(a.gear.giant, b.gear.giant);
    f.boost = { power: Math.max(a.boost.power, b.boost.power) * 1.03, speed: Math.max(a.boost.speed, b.boost.speed), tough: Math.max(a.boost.tough, b.boost.tough), drain: +(a.boost.drain * 0.94).toFixed(2) };
  }
  if (f.sig?.includes('+')) join(own, theirs); return f;
}

// ---------- one special out of two
const WORDS = { kitsora: ['Ninefold', 'Tailstorm'], onikai: ['Crimson', 'Garden'], ryuuka: ['Skyfang', 'Descent'], tengari: ['Black', 'Feathers'], volfen: ['Thunder', 'Hunt'], gorum: ['Falling', 'Mountain'], abyssan: ['Drowning', 'Abyss'], kumora: ['Silken', 'Execution'], novan: ['Burning', 'Starfall'], yureth: ['Ghostly', 'Court'] };
function join(a, b) {
  const key = `${a}+${b}`; if (SPECIALS[key]) return; SIGNATURES[key] = `${WORDS[a]?.[0] || first(SIGNATURES[a])} ${WORDS[b]?.[1] || last(SIGNATURES[b])}`;
  SPECIALS[key] = (fx, o) => { const [p, q] = o.colors, hit = o.hit; SPECIALS[a](fx, { ...o, colors: [p, mix(p, '#ffffff', 0.55)], hit: k => hit(k * 0.62, false) }); fx.later(0.3, () => SPECIALS[b](fx, { ...o, colors: [q, mix(q, '#ffffff', 0.55)], hit: (k, end) => hit(k * 0.62, end) })); };
}
// three specials, one into the next
export function joinAll(list) {
  const key = list.join('+'); if (SPECIALS[key]) return; SIGNATURES[key] = `${WORDS[list[0]][0]} ${WORDS[list[2]][1]}`;
  SPECIALS[key] = (fx, o) => list.forEach((id, i) => { const c = (o.trio || [...o.colors, o.colors[0]])[i], end = i === list.length - 1, cast = () => SPECIALS[id](fx, { ...o, colors: [c, mix(c, '#ffffff', 0.55)], hit: (k, z) => o.hit(k * 0.62, end && z) }); if (i) fx.later(0.26 * i, cast); else cast(); });
}
export function teachForm(ninja, f) {
  if (f.final) for (const s of [f.final.a, f.final.b]) teachRace(ninja, s.race);
  if (f.race) { teachRace(ninja, f.race); if (f.soul) teachRace(ninja, f.soul.race); } if (!f.sig?.includes('+') || ninja.moves['Sig' + f.sig]) return;
  const from = 'Sig' + f.sig.split('+')[0]; ninja.learn('Sig' + f.sig, ninja.actions[from].getClip(), { ...ninja.moves[from] });
}
