// Powers a ninja learns on top of the basic moves: what they are, which three are equipped, and saving that.
//   TECHS                       everything a power needs to be shown and paid for; what it does in a fight is in ninja-techs.js
//   G.techs.list                the ids on the three power buttons
//   G.techs.grant('copy')       a power known from the start, whatever the level (a race can give one)
// Powers open with the element's level. Saved in ninja-game-v1 as techs. Ranks are in skills.js under t:<id>.
import { FORMS } from './ninja-forms.js';
import { artOf } from './art-names.js';
// cost: energy out of 100. cool: seconds before it can be used again. at: the level that opens it. far: a computer opponent uses it from a distance
const LEARNED = {
  infuse: { name: 'Element infusion', cost: 18, cool: 15, at: 1, need: 10, now: r => `Lasts ${12 + r - 1} seconds`, 3: 'Every third hit bursts', 5: 'The bursts hit everyone close by', icon: 'M20 2 9 13l2 2L22 4V2ZM7 13l4 4-2 1-1 3-2 1-4-4 1-2 3-1ZM5 1c1 3 4 4 4 7a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1 1 1 1 2 1-2 1-3 1-5Z' },
  palm: { name: 'Cyclone palm', cost: 30, cool: 9, at: 3, need: 10, now: r => `${5 * (r - 1)}% more damage`, 3: 'Dashes twice as far', 5: 'The cyclone drags them back in', icon: 'M12 2a10 10 0 1 1-9 6c2-3 6-3 8 0 1 2 0 4-2 4 0-3-3-3-3 0 0 4 4 5 7 4 5-2 5-9-1-14Z' },
  cursed: { name: 'Cursed mode', cost: 0, cool: 4, at: 13, need: 12, now: r => `${38 + 3 * (r - 1)}% more damage`, 3: 'Drains your health slower', 5: 'Your hits give some health back', icon: 'M12 1c5 0 9 4 9 9 0 3-1 5-3 6v4h-3v-2h-2v3h-2v-3H9v2H6v-4c-2-1-3-3-3-6 0-5 4-9 9-9ZM7 9l1 4 3-1Zm10 0-4 3 3 1Z' },
  breath: { name: 'Soul breath', cost: 34, cool: 10, at: 5, need: 10, now: r => `${5 * (r - 1)}% more damage`, 3: 'Two beasts', 5: 'It cuts a second time behind them', icon: 'M2 9c3-5 7-5 10-2 2 2 5 2 8-1 0 6-5 9-9 6-3-2-5-2-9-3Zm0 8c4-4 7-3 10-1s6 1 10-3c-1 7-7 9-11 7-3-2-5-3-9-3Z' },
  freeze: { name: 'Time freeze', cost: 40, cool: 22, at: 9, need: 8, now: r => `Holds for ${(2 + 0.15 * (r - 1)).toFixed(2).replace(/0$/, '')} seconds`, 3: 'Your energy fills while time stands still', 5: 'When time moves again, everything hits at once and explodes', icon: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Zm0 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-1 3h2v5l4 3-1 2-5-4Z' },
  threads: { name: 'Crimson threads', cost: 32, cool: 12, at: 7, need: 10, now: r => `${5 * (r - 1)}% more damage`, 3: 'Binds them for longer', 5: 'Cuts twice', icon: 'M1 3 23 9v2L1 5Zm0 9L23 4v2L1 14Zm0 7L23 13v2L1 21ZM6 1h2l4 22h-2Zm9 0h2L13 23h-2Z' },
  copy: { name: 'Copy eye', cost: 16, cool: 8, at: 11, need: 8, now: r => `Copies hit ${5 * (r - 1)}% harder`, 3: 'Costs no energy', 5: 'Every copy can be used twice', icon: 'M12 4c5 0 9 4 11 8-2 4-6 8-11 8S3 16 1 12c2-4 6-8 11-8Zm0 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z' },
  realm: { name: 'Shadow realm', cost: 55, cool: 34, at: 16, need: 8, now: r => `Lasts ${7 + 0.5 * (r - 1)} seconds`, 3: 'Its blades strike faster', 5: 'It closes with a last great blow', icon: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Zm0 3a8 8 0 0 0-5 14c1-5 2-8 5-10 3 2 4 5 5 10A8 8 0 0 0 12 4Zm0 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z' },
  fuse: { name: 'Fusion', cost: 50, cool: 14, at: 1, need: 10, now: r => `${5 * (r - 1)}% more damage`, 3: 'Costs less energy', 5: 'It explodes a second time', icon: 'M8 5a7 7 0 0 1 4 1 7 7 0 1 1 0 12A7 7 0 1 1 8 5Zm4 4a5 5 0 0 0 0 6 5 5 0 0 0 0-6Z' },
};
// the giant attacks, fused ones too, are found by their id, but do not show up in lists of the nine learned powers. They are shown in codex.js and mix.js
export const TECHS = new Proxy(LEARNED, { get: (o, k) => o[k] ?? artOf(k) });
export const IDS = Object.keys(TECHS), SLOTS = 3;
export const elementOf = level => (FORMS[Math.min(FORMS.length, Math.max(1, Math.round(level) || 1)) - 1]).element;
const FIRST = ['infuse', 'palm', 'breath'];

export function makeTechs(G, kept) {
  const gift = new Set(); let list = [];
  // a giant attack needs its element in the blood: the own one, one won by the grind, or one that came with a soul
  const blood = el => G.training.strands().some(s => s.el === el), art = a => G.grind.all || blood(a.el) && G.training.level >= a.at;
  const open = id => artOf(id)?.mix ? !!G.mixes?.has(id) && artOf(id).mix.every(art) : artOf(id) ? art(artOf(id)) : id === 'fuse' ? !!G.fusion?.power && G.grind.open('fuse') : gift.has(id) || G.grind.knows(id) || G.training.level >= TECHS[id].at;
  const read = L => (Array.isArray(L) ? L : []).filter((id, i, a) => TECHS[id] && a.indexOf(id) === i).slice(0, SLOTS);
  list = read(kept); if (!list.length) list = [...FIRST];
  const api = {
    blood, get list() { return list.map(id => id && open(id) ? id : null); }, open, at: id => TECHS[id].at,
    // puts a power on a button; one that is already on another button changes places with it
    equip(id, slot) { if (!open(id)) return false; while (list.length < SLOTS) list.push(null); const was = list.indexOf(id); if (was >= 0) list[was] = list[slot]; list[slot] = id; G.save(); return true; },
    grant(id) { if (TECHS[id]) gift.add(id); },
    keep: () => ({ techs: [...list] }), join(s) { const L = read(s?.techs); if (L.length) list = L; },
  };
  return api;
}
