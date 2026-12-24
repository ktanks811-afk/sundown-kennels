// The grind: strong powers have to be earned, by knocking out a lot of ninjas.
//   G.grind.open('beast')        may the player do this already? See OPENS; everything else opens by level (train.js, techs.js)
//   G.grind.ko({ race, el, weight })   somebody was knocked out: pieces of their race's soul and of their element
//   G.grind.after(foe, fight, who)     the same after a duel, worked out from who was beaten; false when it does not count
//   G.grind.odds(soul)           how likely the player is to endure a soul, 0 to 1. Anybody may try to eat any soul: strength decides, nothing locks it
//   G.grind.endure(soul)         one try: true when the two bloodlines mix. eaten(race) uses the pieces of that race up, scarred(race) leaves one behind after a failed try
//   G.grind.worth(foe, points)   training for beating somebody of the crowd: more for a tougher one, little for a weak one
//   carry(save)                  a save from before the grind keeps everything that was earned: levels, ranks, elements, souls and opened powers
// Saved in ninja-game-v1 as grind.
import { ELS, GROW } from './fusion.js';
import { RACES, raceOf } from './races.js';
import { TOP, cost } from './train.js';
import { TECHS } from './techs.js';
import { WIDER } from './skills.js';
import { BRANDS } from './brands.js';
import { codeOf, titleOf } from './fuse.js';
import { raceCost } from './lineage.js';
import { SOUL } from './soul.js';
import { CLANS, OWNED, clanOf } from './clans.js';
export const BREED = 6;                                             // how many of a new race have to fall before the player may become one
// what opens at which level; the beast goes by the level of the race
export const OPENS = { awaken: 5, fuse: 8, ult: 10, beast: 5 }, NAMES = { awaken: 'Race form', fuse: 'Fusion', ult: 'Ultimate', beast: 'Giant beast' };
export const PIECES = 20;                                         // pieces of an element that open it, once its master is beaten
// what it takes to hold a soul: the strength of the one who eats against the one who is eaten. Both run on the scale of training levels, 1 to 20
const HARD = [0, 2.5, 5, 9], mighty = (level, race, born) => level + race * 0.4 + born * 3;
export const soulWeight = ({ rank = 1, tier = 0, extra = 0 } = {}) => 8.7 + rank * 0.55 + (HARD[tier] || 0) + extra;
export const oddsOf = ({ level = 1, race = 0, born = 0, pieces = 0, carried = 0 }, soul) => Math.min(0.97, Math.max(0.02, 1 / (1 + Math.exp((soulWeight(soul) + Math.min(8, carried) * 0.75 - mighty(level, race, born) - Math.min(SOUL, pieces) / 4) / 2.6))));
const TIER = [1, 2, 4, 8], RICH = [1, 1.6, 3, 6];                 // fighter, veteran, elite, legend

// ---------- saves from before
const OLD = { level: n => 80 + 40 * (n - 1), race: n => 60 + 25 * (n - 1), grow: [0, 6, 16, 32], tech: { infuse: 1, palm: 1, cursed: 1, breath: 2, freeze: 2, threads: 3, copy: 4, realm: 5 } };
const move = (points, from, to, top) => { let n = 1, left = Math.max(0, +points || 0), sum = 0; while (n < top && left >= from(n)) { left -= from(n); sum += to(n++); } return { n, points: Math.round(sum + (n < top ? left / from(n) * to(n) : 0)) }; };
export function carry(s) {
  if (!s || typeof s !== 'object' || s.grind || !s.power && !s.xp && !s.kin) return s;
  const o = { ...s }, xp = move(s.xp, OLD.level, cost, TOP); o.xp = xp.points;
  if (s.kin?.points) o.kin = { ...s.kin, points: Object.fromEntries(Object.entries(s.kin.points).map(([k, v]) => [k, move(v, OLD.race, raceCost, 30).points])) };
  if (s.skills) o.skills = Object.fromEntries(Object.entries(s.skills).map(([k, v]) => [k, v * WIDER]));
  if (s.fusion?.mix) o.fusion = { ...s.fusion, mix: Object.fromEntries(Object.entries(s.fusion.mix).map(([k, v]) => { const i = OLD.grow.filter(n => v >= n).length - 1, a = OLD.grow[i], b = OLD.grow[i + 1]; return [k, b ? Math.round(GROW[i] + (v - a) / (b - a) * (GROW[i + 1] - GROW[i])) : GROW[i] + v - a]; })) };
  if (s.power) { o.grind = { v: 1, els: Array.isArray(s.beaten) ? s.beaten.filter(i => ELS[i]) : [], kept: [...Object.keys(OPENS), ...Object.keys(OLD.tech).filter(id => OLD.tech[id] <= xp.n)] }; if (!Array.isArray(s.techs)) o.techs = ['infuse', 'palm', 'cursed']; }
  return o;
}

export function makeGrind(G, kept) {
  const breeds = {}, race = {}, el = Array(ELS.length).fill(0), els = new Set(), mine = new Set(); let total = 0, said = [];
  const num = v => Number.isFinite(+v) && +v > 0 ? +v : 0, tidy = v => Math.round(v * 100) / 100;
  const read = s => { if (!s) return; total = Math.max(total, num(s.total)); for (const c of [...CLANS, ...OWNED.values()]) { const n = num(s.breeds?.[c.id]); if (n) breeds[c.id] = Math.max(breeds[c.id] || 0, n); } for (const r of RACES) race[r.id] = Math.max(race[r.id] || 0, num(s.race?.[r.id])); for (let i = 0; i < el.length; i++) el[i] = Math.max(el[i], num(s.el?.[i])); for (const i of Array.isArray(s.els) ? s.els : []) if (ELS[i]) els.add(i); for (const k of Array.isArray(s.kept) ? s.kept : []) if (OPENS[k] || TECHS[k]) mine.add(k); }; read(kept);
  const reached = (k, n) => n >= OPENS[k], levelFor = k => k === 'beast' ? G.kin.level : G.training.level;
  const check = i => { if (els.has(i) || !G.beaten.has(i) || el[i] < PIECES) return; els.add(i); said.push([`${ELS[i]} is yours`, 'In your blood, for fusions']); };
  const api = {
    all: false, get total() { return total; }, at: k => OPENS[k],
    open: k => api.all || mine.has(k) || reached(k, levelFor(k)), knows: id => api.all || mine.has(id),
    has: e => { const i = ELS.indexOf(e); return els.has(i); }, pieces: e => Math.min(PIECES, Math.floor(el[ELS.indexOf(e)] || 0)),
    soul: id => Math.floor(race[id] || 0),
    odds: soul => oddsOf({ level: G.training.level, race: G.kin.level, born: G.kin.born, pieces: race[soul.race] || 0, carried: new Set(G.kin.souls.map(q => `${q.race}.${q.el}`)).size }, soul), endure: soul => Math.random() < api.odds(soul),
    eaten(id) { race[id] = Math.max(0, (race[id] || 0) - SOUL); G.save(); }, scarred(id) { race[id] = tidy((race[id] || 0) + 1); G.save(); },
    // how many of a new race were beaten, and one more
    bred: c => Math.floor(breeds[c.id] || 0), breed(id, line, n = 1) { const c = clanOf(id, line); if (!c) return; const was = api.bred(c); breeds[c.id] = was + n; if (was < BREED && was + n >= BREED) said.push([c.name, 'You can become one. See the Codex']); },
    // how strong the soul of a beaten one is: their rank in their element, and who they are
    weigh(foe, who) { return { rank: (Math.min(300, Math.max(1, who.level || 1)) - 1) % 20 + 1, tier: foe.roam?.tier || 0, extra: foe.roam ? 0 : foe.camp ? 4 : foe.fate ? 4 : foe.net || foe.mind || foe.revenge ? 2 : 0 }; },
    // a rival of the world is beaten: their element may have been waiting for that
    master(i) { check(i); },
    ko({ race: id, breed = 0, el: i, weight = 1 / 3, level, worth = 0 } = {}) {
      G.kin.fed({ race: id, weight });      // the soul inside eats along
      total++; api.breed(id, breed); if (i === undefined && level) i = Math.floor((level - 1) / 20); if (raceOf(id)) race[id] = tidy((race[id] || 0) + weight); if (ELS[i]) { el[i] = tidy(el[i] + weight); check(i); }
      let up = 0; if (worth) up = G.training.add(api.worth({ level, roam: { tier: 0 } }, worth)); else G.save(); return up;
    },
    // pieces from a bounty or a chest
    give({ race: id, el: i, n }) { if (raceOf(id)) race[id] = tidy((race[id] || 0) + n); if (ELS[i]) { el[i] = tidy(el[i] + n); check(i); } G.save(); },
    counts: (foe, fight) => !(foe.trial || foe.tale || foe.spar || foe.sent || fight.practice || (fight.byHand ?? 1) < 0.5),
    // who counts how much. A watched fight, a tryout or a story fight gives no pieces
    after(foe, fight, who) {
      if (!api.counts(foe, fight)) return null; const r = foe.roam, i = Math.floor((Math.min(300, Math.max(1, who.level || 1)) - 1) / 20), id = who.kin?.race || r?.race;
      const weight = r ? (TIER[r.tier] || 1) + Math.floor(((r.size || 1) - 1) / 2) : foe.camp ? 3 : foe.net ? 2 : foe.mind || foe.revenge ? foe.fate ? 5 : 2 : 1; api.ko({ race: id, breed: who.kin?.line ?? r?.breed ?? 0, el: i, weight }); if (r?.tier > 1) api.breed(id, who.kin?.line ?? r?.breed ?? 0); if (r?.king >= 0 && G.kings.win(r.king)) said.push([`The ${CLANS[r.king].name} crown is yours`, 'His people walk with you now']); const both = r?.fuse && codeOf(foe.weapon, r.brand >= 0 ? r.brand % 10 + 1 : 0, r.fuse); if (both && Math.random() < 0.5 && G.fuses.win(both)) said.push([titleOf(both), 'You took their fused weapon. See Origins, Weapons']); else if (r?.brand >= 0 && Math.random() < [0.10, 0.18, 0.30, 0.75][r.tier] && G.brands.win(r.brand)) said.push([BRANDS[r.brand].name, 'You took their weapon. See the Codex']); G.hunt?.ko({ race: id, el: i, tier: r?.tier }); return { race: id, el: i, weight };
    },
    worth(foe, points) { if (!foe.roam) return points; const rank = (Math.max(1, foe.level || 1) - 1) % 20 + 1; return points * (RICH[foe.roam.tier] || 1) * Math.min(1.6, Math.max(0.2, 1 + 0.08 * (rank - G.training.level))); },
    // what a new level opened
    risen(was, now, beast = false) { for (const k in OPENS) if ((k === 'beast') === beast && !mine.has(k) && !reached(k, was) && reached(k, now)) said.push([NAMES[k], 'Unlocked']); if (!beast) { for (const id in TECHS) if (id !== 'fuse' && !mine.has(id) && TECHS[id].at > was && TECHS[id].at <= now) said.push([TECHS[id].name, 'Unlocked']); } paint(); },
    // rebirth goes back to level 1, but what was opened stays open
    hold() { for (const k of [...Object.keys(OPENS), ...Object.keys(TECHS)]) if (k !== 'fuse' || api.open(k)) if (OPENS[k] ? api.open(k) : G.training.level >= TECHS[k].at) mine.add(k); },
    news() { const n = said; said = []; return n; }, paint: () => paint(),
    keep: () => ({ grind: { v: 1, total, breeds: { ...breeds }, race: { ...race }, el: [...el], els: [...els], kept: [...mine] } }), join(s) { read(s?.grind); paint(); },
  };
  // the home buttons of what is still closed show the level that opens them
  const paint = () => { for (const [id, k] of [['hfuse', 'fuse'], ['hult', 'ult']]) { const b = document.getElementById(id), shut = !api.open(k); b.classList.toggle('closed', shut); if (shut) b.dataset.at = OPENS[k]; b.setAttribute('aria-label', shut ? `${NAMES[k]}, level ${OPENS[k]}` : NAMES[k]); } };
  for (const id of ['hfuse', 'hult']) document.getElementById(id).addEventListener('click', e => { const b = e.currentTarget; if (!b.classList.contains('closed')) return; e.stopImmediatePropagation(); G.sound.play('guard'); G.motion.jolt(b, 0.8); }, true);
  return api;
}
