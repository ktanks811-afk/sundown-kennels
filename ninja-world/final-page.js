// Getting a final form (final.js), and its page in the Race screen (lineage.js).
//   const F = makeFinalPage(G, S, { path, rankOf, button, el, repaint })      S: the saved state of lineage.js, which also keeps S.blood, S.finals and S.shown (and S.grown from before 2026-12-24)
//   F.page(box)              fills the page          F.dna       the sealed form of the race that is worn now, or null
//   F.fed({ race, weight })  somebody was knocked out: the two biggest bloods share it, and their own blood gets it once more; returns what there is to tell
//   F.ate(race)              a soul was eaten: that blood grows
//   F.level(soul or race)    1 to 10
// What it takes: the race at level 30, the two biggest bloods of other races at level 10, and then a win over both of them at once in one body.
import { RACES, RANKS, raceOf } from './races.js';
import { statsFor } from './ninja-forms.js';
import { hybridName, elementAt } from './soul.js';
import { bodyLook } from './lineage.js';
import { FINAL, WAYS, TOP, FULL, growth, sealDna, readDna, packDna, finalForm, finalName, wayName, trioOf, sealSvg } from './final.js';
export const CSS = `.bloodline{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:0 12px}.vein{display:grid;justify-items:center;gap:3px;padding:9px 8px 10px;min-height:128px;border:3px solid #0d0b14;border-radius:0;transform:skewX(-9deg);background:linear-gradient(0deg,color-mix(in srgb,var(--c) 70%,#0d0b14) var(--k),#241a4c 0)!important;color:#fff!important;text-shadow:0 0 5px #000,0 0 5px #000;animation:popin .3s cubic-bezier(.2,1.6,.4,1) backwards}.vein.full{border-color:#ffd23f}
.vein em{font:900 46px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif}.vein b{font:400 22px/1 Bangers,Impact,sans-serif;letter-spacing:.03em}.vein span{font-size:15px;line-height:1}#racego.forge{min-height:60px;font-size:30px;background:linear-gradient(100deg,var(--x) 0 33%,var(--y) 33.5% 66%,var(--z) 66.5%);color:#fff;-webkit-text-stroke:6px #0d0b14;paint-order:stroke fill}#racego.forge:disabled{background:#2b2735;-webkit-text-stroke:0;color:#ffffff90}
.sealed{display:flex;gap:14px;align-items:center}.sealed svg{flex:none;width:148px;height:148px;filter:drop-shadow(0 0 7px var(--x));animation:sealin .7s cubic-bezier(.2,1.2,.4,1) backwards}.sealed h3{font-size:44px!important}.sealed b{display:block;margin-top:5px;font-size:20px}.sealed p{display:flex;gap:6px;margin-top:7px!important}.sealed p span{padding:1px 10px;transform:skewX(-9deg);color:#0d0b14;font-weight:700}@keyframes sealin{from{rotate:-200deg;scale:.2;opacity:0}}.eaten s{display:block;height:6px;margin-top:3px;background:linear-gradient(90deg,#fff var(--k),#0d0b1490 0);text-decoration:none}`;

export function makeFinalPage(G, S, { path, rankOf, button, el, repaint }) {
  S.grown ||= {}; S.blood ||= {}; S.finals ||= {}; let sure = false;
  const xp = q => S.blood[q?.race || q] || 0, grown = q => growth(xp(q)), all = () => !!G.grind?.all, dna = () => { const d = S.race && readDna(S.finals[S.race]); return d?.race === S.race ? d : null; };
  // the two bloods that are meant: the biggest ones besides the own. Each stands for the last one eaten of its race
  const fit = () => { const by = new Map(); for (const q of S.souls) if (q.race !== S.race) by.set(q.race, q); return [...by.values()].sort((p, q) => xp(q) - xp(p)).slice(0, 2).map(q => ({ race: q.race, el: q.el })); };
  const MEAL = 12, grow = (id, n) => { S.blood[id] = Math.min(FULL, Math.round((xp(id) + n) * 100) / 100); };
  const ready = () => { const [a, b] = fit(); return !!a && !!b && rankOf(S.race) >= RANKS && grown(a).top && grown(b).top; };
  const uses = () => Object.fromEntries(WAYS.map(([k]) => [k, G.skills.points[k] || 0]));
  const fuse = () => { const [a, b] = fit(), d = a && b && sealDna({ race: S.race, el: Math.floor((G.level - 1) / 20), a, b, path: path() || 1 }, uses()); if (!d) return null; S.finals[S.race] = packDna(d); sure = false; G.save(); G.kin.wear(); return d; };
  const back = () => { G.kin.page('final'); };
  // the new body, tried out on somebody who does not hit back
  const show = () => { G.kin.close(); G.toRing({ name: 'Rival', trial: G.level, showing: true, difficulty: 0, worth: [0, 0, 0], purse: [0, 0, 0] }, back); };
  // both souls in one body, at their very best, against the player. Nothing is lost by losing
  const trial = () => {
    const [a, b] = fit(), kin = { race: a.race, rank: RANKS, path: 2, tier: 3, born: 0, soul: { race: b.race, el: b.el } }, name = hybridName(a.race, b), level = a.el * 20 + 20, s = statsFor(elementAt(a.el), 1), A = raceOf(a.race);
    const palette = { cloth: ['#120c18', '#2a1d38', raceOf(b.race).glow[0]], hair: A.hair, glow: A.glow[0] };
    G.kin.close(); G.toRing({ name, level, kin, palette, difficulty: 2, trying: true, full: 2000, stats: { ...s, tough: s.tough * 0.95 }, worth: [900, 900, 900], purse: [0, 0, 0], weapon: 'fists', look: 'canyon', line: 'Both of us. Or neither.', onStart() { G.rival.evolve(bodyLook({ ...kin, stage: 4 })); },
      tale() { if (!fuse()) return G.duel.leave(); G.duel.ascend(() => G.duel.leave()); } }, back);
  };
  const go = () => { if (!ready()) return; G.sound.unlock(); if (all()) { if (fuse()) show(); } else trial(); };
  const vein = (race, name, sub, k, full, act) => { const R = raceOf(race), b = el(act ? 'button' : 'div', { className: `vein${full ? ' full' : ''}` }, el('em', { textContent: R?.mark || '\u9b42', ariaHidden: 'true' }), el('b', { textContent: name }), el('span', { textContent: sub })); b.style.setProperty('--c', R?.glow[0] || '#2b2735'); b.style.setProperty('--k', `${Math.round(k * 100)}%`); if (act) b.onclick = act; return b; };
  const page = box => {
    const d = dna(), [a, b] = fit(), n = rankOf(S.race), T = d && !sure ? trioOf(d) : [raceOf(S.race).glow[0], a ? raceOf(a.race).glow[0] : '#2b2735', b ? raceOf(b.race).glow[0] : '#2b2735']; ['--x', '--y', '--z'].forEach((k, i) => box.style.setProperty(k, T[i]));
    if (d && !sure) {
      const f = finalForm(d), chips = el('p', {}, ...[d.race, d.a.race, d.b.race].map((r, i) => { const s = el('span', { textContent: raceOf(r).name }); s.style.background = T[i]; return s; }));
      const row = el('div', { className: 'pair' }, button('finalshow', 'Awaken', 'go', () => { G.hero.rest = 'Idle'; G.hero.dna = d; G.hero.transform(FINAL); G.sound.unlock(); }), button('finaltry', 'Try it', 'go', show), button('finalagain', 'Fuse again', '', () => { sure = true; G.hero.powerDown(); repaint(); }));
      return box.replaceChildren(el('div', { className: 'sealed' }, sealSvg(d, 148), el('div', {}, el('h3', { textContent: f.name }), el('b', { textContent: wayName(d) }), chips)), row);
    }
    const slot = q => { if (!q) return vein(null, 'Soul', '0/10', 0, false); const g = grown(q); return vein(q.race, raceOf(q.race).name, `${elementAt(q.el)} ${g.level}/${TOP}`, Math.min(1, xp(q) / FULL), g.top); };
    const b_ = button('racego', all() ? 'Fuse' : 'Face them both', 'go forge', go); b_.disabled = !ready();
    box.replaceChildren(el('div', { className: 'bloodline' }, slot(a), vein(S.race, raceOf(S.race).name, `${n}/${RANKS}`, n / RANKS, n >= RANKS), slot(b)), b_); if (sure) box.append(el('div', { className: 'pair' }, el('h3', { textContent: `${finalName(d)} will be gone` }), button('finalkeep', 'Keep it', '', () => { sure = false; repaint(); })));
  };
  return {
    page, show, fuse, get dna() { return dna(); }, level: q => grown(q).level, part: q => Math.min(1, xp(q) / FULL), calm() { sure = false; },
    fed({ race, weight = 0 }) {
      if (!(weight > 0) || !S.souls.length) return []; const had = [...new Set(S.souls.map(q => q.race))].filter(r => r !== S.race).sort((p, q) => xp(q) - xp(p)), two = had.slice(0, 2), told = [], before = Object.fromEntries(had.map(r => [r, grown(r).level]));
      for (const r of two) grow(r, weight / two.length); if (had.includes(race)) grow(race, weight); for (const r of had) if (grown(r).level > before[r]) told.push([`${raceOf(r).name} blood ${grown(r).level}/${TOP}`, grown(r).top ? 'Fully grown' : 'It shows more']); return told;
    },
    ate(race) { grow(race, MEAL); },
    // the test page: two grown bloods to fuse, if there are none
    gift() { const L = RACES.filter(r => r.id !== S.race), held = new Set(S.souls.map(q => q.race)); for (const [i, r] of L.entries()) { if (held.size - (held.has(S.race) ? 1 : 0) >= 2) break; if (held.has(r.id)) continue; S.souls.push({ race: r.id, el: (i * 5 + 3) % 15, who: '' }); held.add(r.id); } for (const id of held) S.blood[id] = FULL; },
    // before 2026-12-24 every soul grew by itself and one was worn. All that was earned with the souls of a race counts for its blood
    take(k) {
      const num = v => +v > 0 ? Math.min(FULL, +v) : 0, old = {}; for (const [key, v] of Object.entries(k.grown && typeof k.grown === 'object' ? k.grown : {})) if (/^[a-z]{3,10}\.\d{1,2}$/.test(key) && num(v)) { S.grown[key] = Math.max(S.grown[key] || 0, num(v)); const id = key.split('.')[0]; old[id] = Math.min(FULL, (old[id] || 0) + num(v)); }
      for (const { id } of RACES) { const n = Math.max(S.blood[id] || 0, num(k.blood?.[id]), k.blood ? 0 : old[id] || 0); if (n) S.blood[id] = n; const d = readDna(k.finals?.[id]); if (d?.race === id && !S.finals[id]) S.finals[id] = k.finals[id]; } if (k.shown === true) S.shown = true;
    },
  };
}
