// Mastery: everything a ninja does gets better by being used. Ranks 1 to 5; each rank is a little stronger, and ranks 3 and 5 change how it works.
//   G.skills.use('shot', 2)      points for using something; returns the new rank when one is reached, or 0
//   G.skills.ranks()             what the fight reads: { attack: 2, ..., 'w:katana': 3 }. Online the list goes to the other phone (pack, unpack)
// What a rank does in a fight is in ninja-fight.js, next to the thing it changes; the words for it are here. Saved in ninja-game-v1 as skills.
import { WEAPONS } from './ninja-weapons.js';
import { TECHS, IDS, SLOTS } from './techs.js';
import { open, shut } from './duel.js';
import { trickOf } from './form-tricks.js';
const $ = id => document.getElementById(id), LAST = 5, STEP = [1, 2, 3.5, 6];
// how much longer every rank takes than the numbers below say (part of the grind, see grind.js)
export const WIDER = 4;
// need: points from rank 1 to 2; the later ranks cost more by STEP
export const SKILLS = {
  attack: { name: 'Combo', need: 30, now: r => `${5 * (r - 1)}% more damage`, 3: 'Hits fill your energy faster', 5: 'Every fifth hit explodes', icon: 'M5 9V6.5a1.5 1.5 0 0 1 3 0V5.5a1.5 1.5 0 0 1 3 0V5a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0V9l2 1.5V15l-3 3v3H8v-3l-3-4Z' },
  heavy: { name: 'Heavy', need: 24, now: r => `${5 * (r - 1)}% more damage`, 3: 'Reaches further', 5: 'Knocks them down', icon: 'M4 2h7v11l8 3c2 1 2 3 2 5H4l1-5Z' },
  shot: { name: 'Shot', need: 24, now: r => `${5 * (r - 1)}% more damage`, 3: 'Fires two', 5: 'Fires three', icon: 'M15 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM1 7h7v2H1Zm-1 4h7v2H0Zm1 4h7v2H1Z' },
  special: { name: 'Special', need: 20, now: r => `${5 * (r - 1)}% more damage`, 3: 'Costs less energy', 5: 'Explodes a second time', icon: 'm12 0 3 7 8-3-4 7 5 5-8 0-1 8-4-6-7 4 2-8-6-4 8-2Z' },
  power: { name: 'Power up', need: 12, now: r => `Drains ${7 * (r - 1)}% less energy`, 3: 'The burst hits harder', 5: 'The burst reaches further', icon: 'M12 1c1 5 8 7 8 14a8 8 0 0 1-16 0c0-4 2-5 3-8 1 2 2 2 3 3 1-3 1-6 2-9Z' },
  charge: { name: 'Charge', need: 20, now: r => `${10 * (r - 1)}% faster`, 3: 'Heals you up to half health', 5: 'Heals twice as fast', icon: 'M14 0 4 13h6L8 24 20 9h-7Z' },
  guard: { name: 'Guard', need: 16, now: r => `Stops ${86 + 2 * (r - 1)}% of a hit`, 3: 'Third block in a row repels', 5: 'Second block in a row repels', icon: 'M12 1l9 3v8c0 6-4 9-9 11-5-2-9-5-9-11V4Z' },
  dodge: { name: 'Dodge', need: 15, now: r => `${8 * (r - 1)}% longer out of reach`, 3: 'A clean dodge gives energy', 5: 'A clean dodge gives twice as much', icon: 'M10 4 2 12l8 8v-5h4V9h-4Zm6 5h2v6h-2Zm4 0h2v6h-2Z' },
  vanish: { name: 'Vanish', need: 16, now: r => `Costs ${14 - (r - 1)} energy`, 3: 'You arrive with a blast', 5: 'The blast staggers them', icon: 'M12 2a5 5 0 0 1 3 9l5 3-4 0 2 4-4-2v6l-3-4-4 4 1-6-5 1 4-4-3-3 4 0a5 5 0 0 1 4-8Z' },
};
const WEAPON = { need: 40, now: r => `${4 * (r - 1)}% more damage`, 3: 'Longer reach', 5: 'Its special hits 25% harder' };
export const KEYS = [...Object.keys(SKILLS), ...WEAPONS.map(w => `w:${w.id}`), ...Object.keys(TECHS).map(id => `t:${id}`)], infoOf = k => SKILLS[k] || (k.startsWith('t:') ? TECHS[k.slice(2)] : null) || { ...WEAPON, name: WEAPONS.find(w => w.id === k.slice(2)).name };
const needOf = k => infoOf(k).need * WIDER, split = (k, points) => { const need = needOf(k); let rank = 1, left = points; while (rank < LAST && left >= need * STEP[rank - 1]) left -= need * STEP[rank++ - 1]; return { rank, part: rank < LAST ? left / (need * STEP[rank - 1]) : 1 }; };
export const pack = ranks => KEYS.map(k => ranks[k] || 1), unpack = list => Object.fromEntries(KEYS.map((k, i) => [k, Math.min(LAST, Math.max(1, Math.round(+list?.[i]) || 1))])), flat = rank => Object.fromEntries(KEYS.map(k => [k, Math.min(LAST, Math.max(1, Math.round(rank)))]));

export function makeSkills(G, kept) {
  const have = {}, { sound, motion } = G; let picked = 'attack', live = null, dirty = 0;
  const take = s => { for (const k of KEYS) { const v = +s?.[k]; if (Number.isFinite(v) && v > 0) have[k] = Math.max(have[k] || 0, v); } live = null; }; take(kept);
  const head = k => { const need = needOf(k); let n = 0; for (let r = 1; r < (G.kin?.gift()[k] || 1); r++) n += need * STEP[r - 1]; return n; }, at = k => split(k, (have[k] || 0) + head(k)),      // what a race knows from birth comes on top
    el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; }, pips = (n, of = LAST) => el('span', { className: 'pips' }, ...Array.from({ length: of }, (_, i) => el('i', { className: i < n ? 'on' : '' })));
  const shown = () => ['form', ...Object.keys(SKILLS), ...IDS.map(id => `t:${id}`), ...G.armory.weapons.filter(w => w.id !== 'fists').map(w => `w:${w.id}`)];
  const face = k => { if (k.startsWith('w:')) { const c = el('canvas', { width: 148, height: 156 }); G.armory.paint(c, k.slice(2)); return c; } const s = el('span', { className: 'glyph' }); if (k === 'form') { s.classList.add('level'); s.textContent = G.training.level; const f = G.training.forms()[G.training.level - 1]; if (f) s.style.background = `linear-gradient(135deg,${f.hair[0]},${f.glow[0]} 60%,${f.glow[1]})`; return s; } s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${infoOf(k).icon}"/></svg>`; return s; };
  // the three power buttons of a fight: a press puts the chosen power on that one
  const slots = id => el('div', { id: 'slots' }, ...Array.from({ length: SLOTS }, (_, i) => { const on = G.techs.list[i], b = el('button', { className: 'skill' }, ...(on ? [face(`t:${on}`)] : [])); b.setAttribute('aria-label', `Button ${i + 1}${on ? `, ${TECHS[on].name}` : ''}`); b.setAttribute('aria-pressed', on === id); b.onclick = () => { if (!G.techs.equip(id, i)) return; sound.play('appear'); paint(); motion.pop($('slots').children[i]); }; return b; }));
  const detail = () => {
    const D = $('skillinfo'), box = (...k) => D.replaceChildren(...k); if (picked === 'form') {
      const L = G.training.forms(), n = G.training.level, f = L[n - 1], next = L[n]; box(el('h2', { textContent: `${G.training.element} ${n}` }), pips(n, 20), el('b', { textContent: f?.name || '' }), ...(f ? [el('p', { className: 'got' }, trickOf(f).name), el('p', { className: 'got' }, trickOf(f).twist.text)] : []), ...(next ? [el('p', { className: 'next' }, `Level ${n + 1}: ${trickOf(next).twist.text}`)] : [])); const b = el('button', { id: 'skforms', textContent: 'Forms' }); b.onclick = () => { shut($('skills')); G.pickForm(G.formPicked); }; D.append(b); return; }
    const tech = picked.startsWith('t:') ? picked.slice(2) : '', shut_ = tech && !G.techs.open(tech);
    const i = infoOf(picked), { rank, part } = at(picked), bar = el('i', { className: 'fill' }, el('u')); bar.firstChild.style.width = `${part * 100}%`;
    box(el('h2', { textContent: `${i.name} ${rank}` }), bar, el('b', { textContent: shut_ && tech !== 'fuse' ? `Level ${G.techs.at(tech)}` : rank > 1 ? i.now(rank) : '' }), ...(tech && !shut_ ? [slots(tech)] : []), ...[3, 5].map(r => el('p', { className: rank >= r ? 'got' : 'next' }, el('em', { textContent: r }), i[r])));
    if (tech === 'fuse' && document.body.classList.contains('dojo')) { const b = el('button', { className: 'go', textContent: 'Fuse powers' }); b.onclick = () => { shut($('skills')); $('hfuse').click(); }; D.append(b); }
  };
  const paint = () => {
    const now = document.activeElement?.dataset?.skill; $('skillgrid').replaceChildren(...shown().map((k, n) => { const form = k === 'form', { rank, part } = form ? { rank: Math.ceil(G.training.level / 4), part: 0 } : at(k), b = el('button', { className: 'skill' + (rank >= LAST ? ' max' : '') + (k.startsWith('t:') && !G.techs.open(k.slice(2)) ? ' locked' : '') }, face(k), pips(rank)); b.dataset.skill = k; b.setAttribute('aria-label', form ? 'Forms' : `${infoOf(k).name}, rank ${rank}`); b.setAttribute('aria-pressed', k === picked); b.style.setProperty('--part', part); b.style.animationDelay = `${n * 18}ms`; b.onclick = () => { picked = k; sound.play('dodge'); for (const o of $('skillgrid').children) o.setAttribute('aria-pressed', o === b); detail(); motion.slam($('skillinfo').firstChild); }; return b; }));
    if (now) $('skillgrid').querySelector(`[data-skill="${now}"]`)?.focus(); detail();
  };
  const show = k => { if (typeof k === 'string') picked = k; if (!shown().includes(picked)) picked = 'attack'; paint(); open($('skills')); $('skillgrid').scrollTop = 0; }; $('wskills').onclick = $('hskills').onclick = () => show(); $('skillout').onclick = () => shut($('skills'));
  return {
    rank: k => at(k).rank, name: k => `${infoOf(k).name} ${at(k).rank}`, change: k => infoOf(k)[at(k).rank] || infoOf(k).now(at(k).rank), points: have, show, fresh() { live = null; },
    ranks: () => live ||= Object.fromEntries(KEYS.map(k => [k, at(k).rank])), get average() { const L = Object.keys(SKILLS); return L.reduce((n, k) => n + at(k).rank, 0) / L.length; },
    use(k, n = 1) { if (!KEYS.includes(k)) return 0; const was = at(k).rank; if (was >= LAST) return 0; have[k] = (have[k] || 0) + n; const now = at(k).rank; if (now === was) { if (++dirty > 25) { dirty = 0; G.save(); } return 0; } live = null; dirty = 0; G.save(); return now; },
    keep: () => ({ skills: Object.fromEntries(Object.entries(have).map(([k, v]) => [k, Math.round(v * 10) / 10])) }), join: s => take(s?.skills),
  };
}
