// The build: twelve attributes of the player's ninja, raised with DNA points that are earned by playing. dna.js shows them.
//   G.build = makeBuild(G, saved)
//   G.build.at(id)           what an attribute stands at, 40 to 99: what was put in, plus what the ninja was born with, up to what their DNA allows
//   G.build.raise(id), lower(id), again()     put a point in; take back one that went in since Origins was opened; start over for coins
//   G.build.sources()        where the points came from and what gives the next one. Nothing hands out points twice: the best ever reached counts
//   G.build.line, code()     the twelve numbers as a short text, for a fight and for the phones of other players
//   readBuild(text)          the same as a list of factors, for one fighter. 40 changes nothing, so a save from before this fights as it always did
//   hit, softer ...          what the factors do; ninja-fight.js calls these. A fighter without a build is not changed by any of it
import { raceOf, RANKS } from './races.js';
import { ELS } from './fusion.js';
import { TITLES } from './bounty.js';
export const BASE = 40, TOP = 99, GENE = 80, AGAIN = 500;
// groups of three, in the order they are written down. gene: what wakes up at 80. does: what the number means, worked out from 0 to 1
const pc = (k, w) => `+${Math.round(k * 100)}% ${w}`;
export const GROUPS = [['Strike', '#ff4a5e'], ['Spirit', '#b06bff'], ['Body', '#3fdc8a'], ['Speed', '#ffc93f']];
export const ATTRS = [
  { id: 'str', g: 0, name: 'Strength', gene: ['Iron fist', 'Heavy blows hit 12% harder'], does: k => pc(0.30 * k, 'punches and kicks'), adj: 'Iron', noun: 'Brawler' },
  { id: 'chain', g: 0, name: 'Combos', gene: ['Endless chain', 'Long combos stay strong'], does: k => pc(0.30 * k, 'combo finishers'), adj: 'Relentless', noun: 'Breaker' },
  { id: 'blade', g: 0, name: 'Weapons', gene: ['Razor blood', '25% more on a weak rival'], does: k => pc(0.30 * k, 'weapon damage'), adj: 'Razor', noun: 'Blade Master' },
  { id: 'chi', g: 1, name: 'Chi', gene: ['Overflow', 'Specials cost less'], does: k => pc(0.28 * k, 'blasts and specials'), adj: 'Astral', noun: 'Chi Cannon' },
  { id: 'flow', g: 1, name: 'Energy', gene: ['Second wind', 'Energy returns when hurt'], does: k => pc(0.50 * k, 'energy gain'), adj: 'Boundless', noun: 'Channeler' },
  { id: 'form', g: 1, name: 'Forms', gene: ['Deep form', 'Forms rest while healthy'], does: k => pc(0.40 * k, 'time in a form'), adj: 'Awakened', noun: 'Shifter' },
  { id: 'life', g: 2, name: 'Health', gene: ['Big heart', '60 more health'], does: k => pc(0.35 * k, 'health'), adj: 'Colossal', noun: 'Juggernaut' },
  { id: 'armor', g: 2, name: 'Toughness', gene: ['Stone skin', 'Heavy blows hurt 12% less'], does: k => pc(0.25 * k, 'toughness'), adj: 'Unbroken', noun: 'Fortress' },
  { id: 'mend', g: 2, name: 'Healing', gene: ['Regrowth', 'Heals twice as fast'], does: k => `${(5 * k).toFixed(1)} health a second at rest`, adj: 'Undying', noun: 'Survivor' },
  { id: 'speed', g: 3, name: 'Speed', gene: ['Slipstream', 'Dodge again sooner'], does: k => pc(0.20 * k, 'movement'), adj: 'Swift', noun: 'Runner' },
  { id: 'hands', g: 3, name: 'Hand speed', gene: ['Flurry', 'Light blows hit 8% harder'], does: k => pc(0.16 * k, 'attack speed'), adj: 'Lightning', noun: 'Striker' },
  { id: 'reflex', g: 3, name: 'Reflexes', gene: ['Ghost step', 'Teleports cost less'], does: k => pc(0.35 * k, 'dodge time'), adj: 'Phantom', noun: 'Ghost' },
];
const INDEX = Object.fromEntries(ATTRS.map((a, i) => [a.id, i])), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// what each blood is born good at (more from the start, and room up to 99) and bad at (less room). An eaten soul brings its gifts along
export const BLOOD = {
  kitsora: { good: ['chi', 'flow', 'reflex'], bad: ['armor', 'str'] }, onikai: { good: ['str', 'blade', 'life'], bad: ['reflex', 'flow'] }, volfen: { good: ['speed', 'hands', 'chain'], bad: ['armor', 'chi'] }, ryuuka: { good: ['chi', 'form', 'str'], bad: ['speed', 'reflex'] }, tengari: { good: ['reflex', 'speed', 'blade'], bad: ['life', 'armor'] },
  novan: { good: ['str', 'form', 'chain'], bad: ['mend', 'blade'] }, abyssan: { good: ['mend', 'flow', 'life'], bad: ['speed', 'hands'] }, gorum: { good: ['armor', 'life', 'str'], bad: ['speed', 'hands'] }, yureth: { good: ['mend', 'reflex', 'form'], bad: ['str', 'life'] }, kumora: { good: ['hands', 'blade', 'flow'], bad: ['life', 'mend'] },
};
const GIFT = { Ember: 'str', Storm: 'hands', Tide: 'mend', Frost: 'armor', Gale: 'speed', Stone: 'armor', Venom: 'blade', Blossom: 'mend', Lunar: 'reflex', Solar: 'chi', Void: 'form', Crystal: 'life', Crimson: 'chain', Spirit: 'flow', Dragon: 'chi' };
// what one more costs: the higher, the dearer. A whole attribute from 40 to 99 is 131 points
export const costAt = v => v < 60 ? 1 : v < 75 ? 2 : v < 90 ? 3 : 4;
const spentOn = n => { let s = 0; for (let i = 0; i < n; i++) s += costAt(BASE + i); return s; };

// ---------- in a fight
export function readBuild(text) {
  if (!/^\d{24}$/.test(text || '')) return null; const k = {}, on = {}; ATTRS.forEach((a, i) => { const n = Math.min(TOP - BASE, +text.slice(i * 2, i * 2 + 2)); k[a.id] = n / (TOP - BASE); on[a.id] = n >= GENE - BASE; });
  return { k, on, text, full: 1 + 0.35 * k.life, more: on.life ? 60 : 0, tough: 1 + 0.25 * k.armor, speed: 1 + 0.20 * k.speed, hands: 1 + 0.16 * k.hands, drain: 1 / (1 + 0.40 * k.form), gain: 1 + 0.50 * k.flow, start: 0.2 * k.flow, rest: on.speed ? 0.7 : 1, safe: 1 + 0.35 * k.reflex, fade: 0.035 * (1 - 0.5 * k.chain), least: on.chain ? 0.45 : 0.3 };
}
// a blow about to land: from hits to. cut: with a weapon
export function hit(from, to, dmg, S, skill, cut) {
  const b = from.build, c = to.build;
  if (b) { const fist = /^(attack|heavy|vanish)$/.test(skill); dmg *= 1 + (cut ? 0.30 * b.k.blade : fist ? 0.30 * b.k.str : 0.28 * b.k.chi); if (S.final) dmg *= 1 + 0.30 * b.k.chain; if (b.on.str && skill === 'heavy') dmg *= 1.12; if (b.on.hands && skill === 'attack') dmg *= 1.08; if (b.on.blade && cut && to.hp < 0.3 * (to.full || 1000)) dmg *= 1.25; }
  if (c) { if (c.on.armor && S.heavy) dmg *= 0.88; if (from.game.net) dmg /= c.full; }      // both phones and the server count to 1000 in a duel online, so there more health means less damage
  return dmg;
}
export const cheaper = (f, k) => f.build ? k === 'special' && f.build.on.chi ? 6 : k === 'vanish' && f.build.on.reflex ? 6 : 0 : 0;
export function live(f, dt) {
  const b = f.build; if (!b || f.dead || f.puppet || f.game.state !== 'fight') return; const full = f.full || 1000;
  if (f.hp < f.hurtAt) f.still = 0; f.hurtAt = f.hp; f.still = (f.still || 0) + dt; if (b.k.mend && f.still > 3 && f.hp < full * 0.8) { f.hp = Math.min(full * 0.8, f.hp + dt * 5 * b.k.mend * (b.on.mend ? 2 : 1)); f.shown = Math.max(f.shown, f.hp); f.hurtAt = f.hp; }
  if (b.on.flow && !f.winded && f.hp < full * 0.3) { f.winded = true; f.gain(0.4 / b.gain); f.game.fx.ring(f.pos.clone().setY(0.05), f.colors[0], { size: 2.4, life: 0.5, width: 0.12 }); f.game.sound?.play('ready'); }
}

// ---------- the player's own
export function makeBuild(G, kept) {
  const S = { put: {}, best: {}, told: -1, free: true }, whole = (v, hi = 1e6) => clamp(Math.floor(+v) || 0, 0, hi), last = TITLES.at(-1)[0]; let since = {}, told = [];
  const spent = (put = S.put) => ATTRS.reduce((n, a) => n + spentOn(put[a.id] || 0), 0);
  const read = s => { if (!s || typeof s !== 'object') return; const put = {}; for (const a of ATTRS) { const n = whole(s.put?.[a.id], TOP - BASE); if (n) put[a.id] = n; } if (spent(put) > spent()) S.put = put; for (const q of FROM) { const n = whole(s.best?.[q.id]); if (n > (S.best[q.id] || 0)) S.best[q.id] = n; } S.told = Math.max(S.told, Number.isFinite(s.told) ? s.told : -1); if (s.free === false) S.free = false; };
  // per: points for one. every: how many it takes for a point. top: where it ends
  const titans = () => (G.explore ? G.explore.titans.keep().titans : G.titansKept || []).filter(t => t?.[0] > 0).length;
  const FROM = [
    { id: 'level', name: 'Training level', now: () => G.power ? G.training.level : 0, per: 3, top: 20 }, { id: 'race', name: 'Race level', now: () => G.kin.level, per: 1, top: RANKS }, { id: 'ko', name: 'Knockouts', now: () => G.grind.total, every: 20, top: last }, { id: 'rival', name: 'Rivals beaten', now: () => G.beaten.size, per: 2, top: ELS.length }, { id: 'soul', name: 'Souls eaten', now: () => G.kin.souls.length, per: 2, top: 15 },
    { id: 'bounty', name: 'Bounties', now: () => G.hunt?.state.done || 0, every: 2, top: 80 }, { id: 'titan', name: 'Titans beaten', now: titans, per: 5, top: 4 }, { id: 'demon', name: 'Inner demon', now: () => G.grind.all ? 0 : G.demon.stage, per: 3, top: 5 }, { id: 'born', name: 'Rebirths', now: () => G.kin.born, per: 8, top: 5 }, { id: 'final', name: 'Final form', now: () => G.kin.final?.dna ? 1 : 0, per: 10, top: 1 },
  ];
  const worth = (q, n) => q.every ? Math.floor(n / q.every) : n * q.per;
  const sources = () => FROM.map(q => { const n = S.best[q.id] = Math.max(S.best[q.id] || 0, Math.min(q.top, whole(q.now()))), done = n >= q.top; return { id: q.id, name: q.name, n, top: q.top, points: worth(q, n), most: worth(q, q.top), next: done ? 0 : q.every ? q.every : 1, part: done ? 1 : q.every ? n % q.every / q.every : n / q.top, gives: done ? 0 : q.every ? 1 : q.per }; });
  const earned = () => sources().reduce((n, q) => n + q.points, 0) + (G.grind.all ? 200 : 0);
  // the bloods in the body now: the own race and the two biggest eaten ones; a final form keeps the two it was made of
  const bloods = () => { const K = G.kin, d = K.final?.dna, L = d?.race === K.race && d ? [d.a.race, d.b.race] : K.soul ? K.soul.list.map(q => q.race).filter(r => r !== K.race).slice(0, 2) : []; return [K.race, ...L.filter(r => r !== K.race)].filter(Boolean); };
  // what the ninja is born with: [attribute, how much, where from]
  const gifts = () => { const [own, ...eaten] = bloods(), L = []; for (const id of BLOOD[own]?.good || []) L.push([id, 6, raceOf(own).name, own]); for (const r of eaten) for (const id of BLOOD[r].good) L.push([id, 4, raceOf(r).name, r]); const e = G.power && G.training.element; if (GIFT[e]) L.push([GIFT[e], 4, e, '']); return L; };
  const inborn = id => gifts().reduce((n, g) => n + (g[0] === id ? g[1] : 0), 0);
  const cap = id => { const [own, ...eaten] = bloods(), good = [own, ...eaten].some(r => BLOOD[r]?.good.includes(id)); return Math.min(TOP, (good ? TOP : BLOOD[own]?.bad.includes(id) ? 78 : own ? 88 : 85) + 2 * G.kin.born); };
  const at = id => Math.min(cap(id), BASE + (S.put[id] || 0) + inborn(id)), left = () => earned() - spent(), price = id => costAt(BASE + (S.put[id] || 0));
  const code = () => ATTRS.map(a => String(at(a.id) - BASE).padStart(2, '0')).join('');
  const paint = () => { const b = document.getElementById('orgo'), n = left(); if (!b) return; if (n > 0) b.dataset.points = n; else delete b.dataset.points; };
  const api = {
    at, cap, price, left, sources, gifts, bloods, code, earned, spent: () => spent(), get line() { return code(); }, get free() { return S.free; },
    put: id => S.put[id] || 0, gene: id => at(id) >= GENE, can: id => at(id) < cap(id) && left() >= price(id), fresh: id => since[id] || 0,
    begin() { since = {}; }, raise(id) { if (!api.can(id)) return false; S.put[id] = (S.put[id] || 0) + 1; since[id] = (since[id] || 0) + 1; G.save(); paint(); return true; }, lower(id) { if (!since[id]) return false; since[id]--; if (!--S.put[id]) delete S.put[id]; G.save(); paint(); return true; },
    // all points come back. The first time costs nothing
    again() { if (!spent() || !S.free && !G.armory.pay(AGAIN)) return false; S.free = false; S.put = {}; since = {}; G.save(); paint(); return true; },
    // for the titans, which count on their own: what the build adds to a blow and takes off one
    get giant() { const b = readBuild(code()); return { power: 1 + 0.15 * (b.k.str + b.k.chi), tough: b.tough * (b.full + b.more / 1000) }; },
    // 60 for a beginner, 99 with the five best attributes full
    get overall() { const L = ATTRS.map(a => at(a.id)).sort((a, b) => b - a).slice(0, 5); return Math.round(60 + 39 * (L.reduce((a, b) => a + b) / 5 - BASE) / (TOP - BASE)); },
    // the kind of fighter this is: how from the best attribute, what from the next best of another group
    get name() { const L = [...ATTRS].sort((a, b) => at(b.id) - at(a.id) || api.put(b.id) - api.put(a.id)), a = L[0], b = L.find(x => x.g !== a.g); return at(a.id) === BASE ? 'Blank DNA' : `${a.adj} ${b && at(b.id) > BASE ? b.noun : a.noun}`; },
    news() { const n = earned(), was = S.told; S.told = Math.max(n, was); if (was >= 0 && n > was && !G.grind.all) told.push(['DNA', `${n - was} ${n - was > 1 ? 'points' : 'point'} for your build`]); paint(); const L = told; told = []; return L; },
    keep: () => { sources(); return { build: { put: { ...S.put }, best: { ...S.best }, told: S.told, free: S.free } }; }, join(s) { read(s?.build); paint(); }, paint,
  };
  read(kept); return api;
}
