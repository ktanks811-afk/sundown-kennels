// Training: the scroll gives one element, starting at its level 1 form, and training points unlock the other nineteen in order.
//   training.add(points)    saves them and unlocks levels; returns the new level, or 0 when nothing new was unlocked
import { FORMS } from './ninja-fighter.js';
import { statsFor } from './ninja-forms.js';
import { ODDS } from './first.js';
import { formWith } from './soul.js';
import { raceOf } from './races.js';
import { powerName } from './strain.js';
export const TOP = 20;
// Points needed to go from level n to the next one.
// About 45,000 in all, or some 300 wins; the first ones come quickly.
export const cost = n => 300 + 60 * (n - 1) + 14 * (n - 1) ** 2;
export const levelFor = xp => { let n = 1, left = xp; while (n < TOP && left >= cost(n)) left -= cost(n++); return { n, left, need: n < TOP ? cost(n) : 0 }; };
// A dummy teaches less the higher the level: its points are divided by it.
// What each kind of training is worth: rivals the most, then practice fights, then the dummy. Fights are listed Easy, Normal, Hard.
export const WORTH = { hit: 1, heavy: 2, special: 8, practice: [120, 200, 320], rival: [300, 500, 800] };

// Until 2026-12-24 the end of a demon waves run wiped the training points. The race had counted the same points, so they come back from there. A rebirth starts them over on purpose.
export const mend = s => {
  if (!s?.power || !(s.waves?.kills > 0) || s.kin?.born > 0) return s; const had = Object.values(s.kin?.points || {}).reduce((n, v) => n + (+v || 0), 0);
  return (+s.xp || 0) < had / 2 ? { ...s, xp: had } : s;
};

export function makeTraining(G) {
  // Nobody picks an element or a form: the power is the ninja's own one from the scroll, at the highest level trained to, with every eaten soul mixed into it (soul.js).
  // Elements won from masters and those of the souls are strands of the same blood: they serve for fusions, and the rarest of them lends its edge.
  const start = el => FORMS.findIndex(f => f.element === el), owns = el => !!G.power && (el === G.power || (G.fusion?.has(el) ?? G.grind.has(el))), inUse = () => G.power, base = () => start(inUse());
  const split = () => levelFor(G.xp);
  const api = {
    get level() { return split().n; }, get part() { const { left, need } = split(); return need ? left / need : 1; },
    owns, get element() { return inUse(); },
    // the number of the one form the player has, and that form with the blood in it
    allow: () => G.power ? base() + api.level : 1, get form() { return formWith(api.allow(), G.kin?.fight()?.soul); },
    // every element in the blood, the biggest first: [{ el, k, from }], k its share, from where it came
    strands() {
      if (!G.power) return []; const by = new Map(), add = (el, n, from) => { const o = by.get(el) || { el, n: 0, from: [] }; o.n += n; if (from && !o.from.includes(from)) o.from.push(from); by.set(el, o); };
      add(G.power, 3, 'Your scroll'); for (const q of G.kin.souls) { const el = FORMS[q.el * 20].element; add(el, 1, q.who || `${raceOf(q.race).name} soul`); } for (const f of FORMS) if (f.rank === 1 && f.element !== G.power && G.grind.has(f.element)) add(f.element, 1, 'Won'); for (const f of FORMS) if (f.rank === 1 && owns(f.element) && !by.has(f.element)) add(f.element, 1, 'Scroll');
      const all = [...by.values()], sum = all.reduce((n, o) => n + o.n, 0); return all.map(o => ({ el: o.el, k: o.n / sum, from: o.from })).sort((a, b) => b.k - a.k || (b.el === G.power) - (a.el === G.power));
    },
    forms: () => G.power ? FORMS.slice(base(), base() + TOP).map(f => formWith(f.level, G.kin?.fight()?.soul)) : [],
    // what the power is called with that blood in it
    get called() { return G.power ? powerName(G.power, G.kin?.fight()?.soul) : ''; },
    // A level counts the same for every element, with a small edge for the rarer ones. Without this, level 1 Dragon would beat level 20 Ember.
    might: (rank = api.level, element = '') => 0.9 * (rank - 1) / (TOP - 1) + [0, 0.03, 0.07, 0.1][Math.max(0, ...ODDS.map((o, i) => (element ? o.elements.includes(element) : o.elements.some(owns)) ? i : 0))],
    stats: () => statsFor(inUse() || 'Ember', api.might()),
    add(points) { if (!Number.isFinite(points)) { console.error('Training that is no number'); points = 0; } const was = api.level; G.xp = Math.round((G.xp + points) * 10) / 10; G.kin?.add(points); const now = api.level; if (now > was) { G.level = base() + now; G.grind.risen(was, now); } G.save(); api.paint(); return now > was ? now : 0; },
    // every training bar on the page shows the same thing
    paint() { if (G.level !== api.allow()) { G.level = api.allow(); G.dojo?.show(); } const { n, left, need } = split(); document.querySelectorAll('.train').forEach(e => { e.hidden = !G.power; e.firstElementChild.textContent = G.power ? `${api.called} level ${n}` : ''; e.querySelector('u').style.width = `${need ? left / need * 100 : 100}%`; }); },
  };
  return api;
}
