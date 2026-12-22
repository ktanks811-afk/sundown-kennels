// Training: the scroll gives one element, starting at its level 1 form, and training points unlock the other nineteen in order.
//   training.add(points)    saves them and unlocks levels; returns the new level, or 0 when nothing new was unlocked
import { FORMS } from './ninja-fighter.js';
import { statsFor } from './ninja-forms.js';
import { ODDS } from './first.js';
export const TOP = 20;
// Points needed to go from level n to the next one.
export const cost = n => 80 + 40 * (n - 1);
// What each kind of training is worth: rivals the most, then practice fights, then the dummy. Fights are listed Easy, Normal, Hard.
export const WORTH = { hit: 1, heavy: 2, special: 8, practice: [120, 200, 320], rival: [300, 500, 800] };

export function makeTraining(G) {
  const base = () => FORMS.findIndex(f => f.element === G.power), split = () => { let n = 1, left = G.xp; while (n < TOP && left >= cost(n)) left -= cost(n++); return { n, left, need: n < TOP ? cost(n) : 0 }; };
  const api = {
    get level() { return split().n; },
    // the closest form the player may use: their own element, and nothing above their level
    allow: n => G.power ? Math.min(base() + api.level, Math.max(base() + 1, n)) : 1,
    forms: () => G.power ? FORMS.slice(base(), base() + TOP) : [],
    // A level counts the same for every element, with a small edge for the rarer ones. Without this, level 1 Dragon would beat level 20 Ember.
    might: (rank = FORMS[G.level - 1].rank, element = G.power) => 0.9 * (rank - 1) / (TOP - 1) + [0, 0.03, 0.07, 0.1][Math.max(0, ODDS.findIndex(o => o.elements.includes(element)))],
    stats: () => statsFor(G.power || 'Ember', api.might()),
    add(points) { const was = api.level; G.xp += Math.round(points); G.kin?.add(points); const now = api.level; if (now > was) G.level = base() + now; G.save(); api.paint(); return now > was ? now : 0; },
    // every training bar on the page shows the same thing
    paint() { const { n, left, need } = split(); document.querySelectorAll('.train').forEach(e => { e.hidden = !G.power; e.firstElementChild.textContent = G.power ? `${G.power} level ${n}` : ''; e.querySelector('u').style.width = `${need ? left / need * 100 : 100}%`; }); },
  };
  return api;
}
