// What a race, its forms, the path and rebirth do in a fight. ninja-fight.js calls these; a fighter without a race is not changed by any of it.
//   fighter.kin = { race: 'kitsora', rank: 7, path: 1, tier: 2, born: 1 }     rank: its best race form, path: 0 none 1 light 2 dark, tier 0 to 3, born: times reborn
// Online everybody decides about their own health and energy, so each effect is worked out on the phone of the ninja whose bar it moves.
import { RACES, awakened, raceOf } from './races.js';
import { erupt } from './race-arts.js';
import { cleanSoul } from './soul.js';
import { bulk, packStrain, readStrain } from './strain.js';
import { cleanDna, packDna, readDna } from './final.js';
import { clanLanded, clanLive, clanMeet, clanSpeed, cleanLine } from './clans.js';
export const AWAKEN = 30, TIERS = [3, 6, 10], BORN = 5;
export const tierOf = n => TIERS.filter(t => n >= t).length;
export const cleanKin = k => { const n = (v, hi) => Math.min(hi, Math.max(0, Math.round(+v) || 0)); return raceOf(k?.race) ? { race: k.race, line: cleanLine(k.line), rank: n(k.rank, 30) || 1, path: n(k.path, 2), tier: n(k.tier, 3), born: n(k.born, BORN), soul: cleanSoul(k.soul), dna: k.dna?.race === k.race ? cleanDna(k.dna) : null } : null; };
// kin written as a short text for the line, and back
// which of the new races it is, and each soul in it: one digit each at the very end, left out when all of them are old ones. One that a player made is a d and three more
const packLines = k => { const L = [k.line || 0, ...(cleanSoul(k.soul)?.list || []).map(q => q.line || 0)]; return L.some(Boolean) ? L.map(n => n > 12 ? `d${(n - 13).toString(36).padStart(3, '0')}` : n.toString(13)).join('') : ''; }, readLines = s => (s.match(/d[0-9a-z]{3}|[0-9a-c]/g) || []).map(q => q.length > 1 ? 13 + parseInt(q.slice(1), 36) : parseInt(q, 13));
export const packKin = (k, stage = 0) => { const s = packOld(k, stage), l = k ? packLines(k) : ''; return l ? s + '~'.repeat(3 - (s.match(/~/g) || []).length) + l : s; };
function packOld(k, stage = 0) { return k ? [k.race, k.rank, k.path, k.tier, k.born, stage, ...(k.soul ? [RACES.findIndex(r => r.id === k.soul.race), k.soul.el] : [])].join('.') + (k.dna || k.soul ? `~${k.dna ? packDna(k.dna) : ''}` : '') + (k.soul ? `~${packStrain(cleanSoul(k.soul))}` : '') : ''; }
export const readKin = s => { const [plain, code, blood, text = ''] = String(s || '').split('~'), lines = readLines(text), [race, rank, path, tier, born, stage, eaten, el] = plain.split('.'), k = cleanKin({ race, rank, path, tier, born, soul: readStrain(blood) || (el !== undefined ? { race: RACES[+eaten]?.id, el } : null), dna: readDna(code), line: lines[0] || 0 }); if (k?.soul) k.soul.list.forEach((q, i) => { const l = cleanLine(lines[i + 1]); if (l) q.line = l; }); return k && { ...k, stage: Math.min(5, Math.max(0, Math.round(+stage) || 0)) }; };

// what the two biggest bloods in it can do, a blended ninja can do as well; a final form has that of three races
const is = (f, race) => f.kin?.race === race || f.surging?.race === race || (f.n.form?.final ? f.n.form.final.a.race === race || f.n.form.final.b.race === race : !!f.kin?.soul && (f.kin.soul.race === race || f.kin.soul.list?.[1]?.race === race)), low = f => 1 - Math.max(0, f.hp) / (f.full || 1000);
const heal = (f, n) => { if (f.dead || f.puppet || !(n > 0)) return; f.hp = Math.min(f.full || 1000, f.hp + n); f.shown = Math.max(f.shown, f.hp); };
// strength after race, race form and rebirth
export function blood(f, s) {
  const quick2 = clanSpeed(f); if (quick2 !== 1) s = { ...s, speed: s.speed * quick2 }; const k = f.kin; if (!k) return s; const b = f.n.form?.boost, up = 1 + 0.04 * k.born, novan = is(f, 'novan') ? 1 + 0.22 * low(f) : 1, quick = is(f, 'volfen') ? 1.06 : 1, w = k.soul ? bulk(k.soul) : { power: 1, speed: 1, tough: 1 };
  return { power: s.power * (b?.power || 1) * up * novan * w.power, speed: s.speed * (b?.speed || 1) * quick * w.speed, tough: s.tough * (b?.tough || 1) * up * w.tough, drain: s.drain * (b?.drain || 1) };
}
// the race form this one awakens into from the form it is in, or 0
// a player whose race still sleeps (grind.js) stays in the element form
export const nextForm = f => f.kin && !f.asleep && f.n.form && !f.n.form.race && !f.grunt ? awakened({ ...f.kin, level: f.n.form.level }) : 0;
export const cheaper = (f, k) => is(f, 'tengari') && k === 'vanish' ? 4 : 0, rested = f => is(f, 'tengari') ? 0.6 : 1;
// a blow about to land: how much of it is left
export function meet(from, to, dmg, S) {
  dmg = clanMeet(from, to, dmg, S);
  const far = S.skill === 'special' || S.skill === 'shot' || !S.skill; if (is(from, 'ryuuka') && far) dmg *= 1.12; if (from.kin?.path === 2 && S.skill === 'special') dmg *= 1 + 0.05 * from.kin.tier;
  if (is(to, 'gorum') && !S.heavy && !S.special) dmg *= 0.84; if (to.stone > 0) dmg *= 0.5; return dmg;
}
// after it has landed
export function landed(from, to, dmg, guard, S) {
  clanLanded(from, to, dmg, guard, S);
  if (guard) return; const g = from.game, k = from.kin; if (!k || g.state !== 'fight') return; const part = (is(from, 'onikai') ? 0.07 : 0) + (k.path === 2 ? 0.015 * k.tier : 0);
  if (part && !(g.practice && from.side)) heal(from, dmg * part); if (is(from, 'kumora') && !to.puppet) to.energy = Math.max(0, to.energy - 0.014);
}
// a blow that would end it: a Yureth comes back once
export function survives(f) {
  if (!is(f, 'yureth') || f.risen || f.game.practice || f.dead) return false; f.risen = true; f.hp = 90; f.safe = 0.9; const g = f.game, p = f.pos.clone();
  g.fx.ring(p.clone().setY(0.05), f.colors[0], { size: 3, life: 0.6, width: 0.16 }); g.fx.spray(f.chest(p.clone()), ['#4dffc8', '#eafff8'], { n: 26, speed: 4, gravity: -3, life: 0.9 }); g.sound?.play('roar', { level: 160, depth: 0.7 }); g.slowmo(0.4); g.emit('risen', f); return true;
}
// every moment of the fight
export function live(f, dt) {
  if (!f.dead && f.game.state === 'fight') clanLive(f, dt);
  f.dashed = Math.max(0, (f.dashed || 0) - dt); f.stone = Math.max(0, (f.stone || 0) - dt); const k = f.kin; if (!k || f.dead || f.game.state !== 'fight') return; if (is(f, 'kitsora')) f.gain(dt * 0.011); if (k.path === 1) f.gain(dt * 0.003 * k.tier);
  if (is(f, 'abyssan') && (f.charging || f.n.current === 'Guard') && f.hp < (f.full || 1000) && f.fed < 240) { const n = dt * 13; f.fed += n; heal(f, n); }
}
// the burst of a race form
export function burst(f, form) { if (form.race) erupt(f.game.fx, f.pos.clone(), form); if (f.kin?.path === 1) heal(f, 20 * f.kin.tier); }
