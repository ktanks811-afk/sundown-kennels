// Training: the scroll gives one element, starting at its level 1 form, and training points unlock the other nineteen in order.
//   training.add(points)    saves them and unlocks levels; returns the new level, or 0 when nothing new was unlocked
import { FORMS } from './ninja-fighter.js';
import { statsFor } from './ninja-forms.js';
import { ODDS } from './first.js';
export const TOP = 20;
// Points needed to go from level n to the next one.
// About 45,000 in all, or some 300 wins; the first ones come quickly.
export const cost = n => 300 + 60 * (n - 1) + 14 * (n - 1) ** 2;
export const levelFor = xp => { let n = 1, left = xp; while (n < TOP && left >= cost(n)) left -= cost(n++); return { n, left, need: n < TOP ? cost(n) : 0 }; };
// A dummy teaches less the higher the level: its points are divided by it.
// What each kind of training is worth: rivals the most, then practice fights, then the dummy. Fights are listed Easy, Normal, Hard.
export const WORTH = { hit: 1, heavy: 2, special: 8, practice: [120, 200, 320], rival: [300, 500, 800] };

export function makeTraining(G) {
  // the element in use: the ninja's own, or one won from a rival
  const start = el => FORMS.findIndex(f => f.element === el), owns = el => !!G.power && (el === G.power || (G.fusion?.has(el) ?? G.grind.has(el))), inUse = () => { const el = FORMS[G.level - 1]?.element; return owns(el) ? el : G.power; }, base = () => start(inUse());
  const split = () => levelFor(G.xp);
  const api = {
    get level() { return split().n; }, get part() { const { left, need } = split(); return need ? left / need : 1; },
    owns, get element() { return inUse(); },
    // the closest form the player may use: an element they have, and nothing above their level
    allow: n => { if (!G.power) return 1; const el = FORMS[Math.min(300, Math.max(1, Math.round(n) || 1)) - 1].element, b = start(owns(el) ? el : inUse()); return Math.min(b + api.level, Math.max(b + 1, n)); },
    forms: () => G.power ? FORMS.slice(base(), base() + TOP) : [],
    // A level counts the same for every element, with a small edge for the rarer ones. Without this, level 1 Dragon would beat level 20 Ember.
    might: (rank = FORMS[G.level - 1].rank, element = inUse()) => 0.9 * (rank - 1) / (TOP - 1) + [0, 0.03, 0.07, 0.1][Math.max(0, ODDS.findIndex(o => o.elements.includes(element)))],
    stats: () => statsFor(inUse() || 'Ember', api.might()),
    add(points) { const was = api.level; G.xp = Math.round((G.xp + points) * 10) / 10; G.kin?.add(points); const now = api.level; if (now > was) { G.level = base() + now; G.grind.risen(was, now); } G.save(); api.paint(); return now > was ? now : 0; },
    // every training bar on the page shows the same thing
    paint() { const { n, left, need } = split(); document.querySelectorAll('.train').forEach(e => { e.hidden = !G.power; e.firstElementChild.textContent = G.power ? `${inUse()} level ${n}` : ''; e.querySelector('u').style.width = `${need ? left / need * 100 : 100}%`; }); },
  };
  return api;
}
