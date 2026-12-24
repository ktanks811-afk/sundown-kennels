// Who the ninja is underneath the clothes: their race, how far its forms are awakened, how their body has evolved, the path they walk, and rebirth.
//   G.kin.open()            the Race screen; page('souls') opens it on one page; G.kin.first(next) is the same screen as a step of the first start
//   G.kin.fight()           what the fight needs to know, see race-fight.js; null without a race
//   G.kin.next(form)        the race form that awakens on top of this element form, or 0
//   G.kin.add(points)       training counts for the race too; news() then returns what there is to tell, [title, text] each
//   G.kin.fate(1 or 2)      mercy or taking their power, after a rival falls
//   G.kin.eat({ race, el, who })   the soul of a beaten ninja: it melts into the blood for good and changes the body, the name and the special. Nothing is worn or taken off
//   G.kin.soul              what all of them together have made, see strain.js; G.kin.tree() tells what each one changed
//   bodyLook({ race, stage, path, tier, born, bare, soul })   what ninja.evolve() wears for it; also used for rivals and other players
// Every race keeps its own progress, so changing race loses nothing. Saved in ninja-game-v1 as kin.
import * as THREE from 'three';
import { RACES, RANKS, raceOf, raceForm, awakened, formName, rivalRace } from './races.js';
import { traitGear } from './race-gear.js';
import { seal, erupt, artSound } from './race-arts.js';
import { formOf, FORMS } from './ninja-forms.js';
import { tricksOf } from './race-tricks.js';
import { blendTraits, elementAt, formWith, hues, hybridName, plainSoul, tones, SOUL } from './soul.js';
import { frameOf, shares, strainKey, strainOf } from './strain.js';
import { RARES, foundIn, rareOf } from './rare.js';
import { TRAIT } from './blend-gear.js';
import { bloodOf, clanTraits, cleanLine, lineFor } from './clans.js';
import { ensureArt, fusedId } from './blend-art.js';
import { SIGNATURES } from './ninja-specials.js';
import { TIERS, BORN, tierOf, packKin, cleanKin } from './race-fight.js';
import { infoOf } from './skills.js';
import { chanceOf } from './first.js';
import { TOP } from './train.js';
import { FINAL } from './final.js';
import { makeFinalPage, CSS as FINALCSS } from './final-page.js';
const $ = id => document.getElementById(id), mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const raceCost = n => Math.round(200 + 40 * (n - 1) + 5.5 * (n - 1) ** 2);
const WAY = [null, { name: 'Light', hair: ['#c79a3a', '#fff8dc'], glow: ['#ffd45a', '#fffbe6'], does: ['Powering up heals you', 'Energy returns faster', 'Radiant final form'] }, { name: 'Dark', hair: ['#0c0610', '#8a1030'], glow: ['#e0123a', '#7a2ad0'], does: ['Your blows heal you', 'Specials hit harder', 'Eclipse final form'] }];

// ---------- the body outside any form. stage 0 to 4 is reached at levels 5, 10, 15 and 20
// src: the same in one word, for the phones of the other players (show.js)
export function bodyLook(k = {}) { const L = plainLook(k); if (k.dna) return { ...bodyLook({ ...k, dna: null }), dna: k.dna, src: packKin({ rank: 1, path: 0, tier: 0, born: 0, ...k, born: Math.round(k.born || 0) }, k.bare ? 5 : k.stage || 0) }; return L && k.race ? { ...L, src: packKin({ rank: 1, path: 0, tier: 0, born: 0, ...k, born: Math.round(k.born || 0) }, k.bare ? 5 : k.stage || 0) } : L; }
function plainLook({ race = null, stage = 0, path = 0, tier = 0, born = 0, bare = false, soul = null, line = 0 } = {}) {
  const R = bloodOf(race, line), W = WAY[path], w = W ? 0.16 * tier : 0; if (bare || (!R && !stage && !born && !soul)) return soul && { soul }; if (soul) return fused(plainLook({ race, line, stage, path, tier, born: Math.max(born, R ? 0 : 0.01) }), race, stage, soul, line);
  const hair = (R?.hair || ['#1b3a66', '#8ff0ff']).map((c, i) => mix(W ? mix(c, W.hair[i], w) : c, '#ffffff', i ? 0.13 * born : 0)), glow = (R?.glow || ['#35e0e6', '#d8ffff']).map((c, i) => W ? mix(c, W.glow[i], w) : c), fur = mix(hair[1], hair[0], 0.12);
  hair[0] = mix(hair[0], hair[1], 0.09 * stage);
  return { hair, k: [0, 0.3, 0.52, 0.74, 0.95][stage], shape: stage > 1 ? { Wild: 0.12 * stage, PowerUp: 0.07 * stage } : {}, eye: [0, 0.45, 0.7, 0.9, 1][stage], glow: glow[0], tip: glow[1], aura: Math.min(1, [0, 0, 0.32, 0.5, 0.72][stage] + 0.06 * born + 0.05 * tier),
    marks: R && stage + born ? { kind: R.gear(5, 0, 0.5, { fur, tip: glow[1], glow: glow[0], bone: '#fff' }).marks.kind, k: Math.min(0.75, 0.13 * stage + 0.07 * born) } : null, gear: R ? clanTraits(race, line, stage) || traitGear(race, stage, [fur, glow[1]]) : null, colors: glow };
}

// the new blood shows outside a form too: tips, eyes, marks and a body that no single race has
function fused(o, race, stage, soul, line = 0) {
  const T = tones(o.glow, soul, !!race), many = hues(o.glow, soul), gear = blendTraits(race, soul, stage, o, line);
  return { ...o, soul, hair: [mix(o.hair[0], many.at(-1), 0.14), mix(T[1], '#ffffff', 0.12)], k: Math.max(0.5, o.k), eye: Math.max(0.6, o.eye), tip: T[1], aura: Math.max(0.35, o.aura), colors: T, gear, marks: { kind: gear.marks.kind, k: Math.max(0.3, o.marks?.k || 0), c: T[1] } };
}

// the named rivals and camp captains have a race too. level: their element form, 1 to 300
const rivalLine = name => lineFor([...String(name)].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 7));
export const rivalKin = (name, level) => { const r = (Math.round(level) - 1) % 20 + 1; return { race: rivalRace(name), line: rivalLine(name), rank: Math.min(RANKS, Math.round(r * 1.25)), path: 0, tier: 0, born: 0 }; }, rivalLook = (name, level) => bodyLook({ race: rivalRace(name), line: rivalLine(name), stage: Math.min(4, Math.floor(((level - 1) % 20 + 1) / 5)) });

const WHEN = { chain: 'Third hit', heavy: 'Heavy', dodge: 'Clean dodge', vanish: 'Teleport' };
const CSS = `#race{display:none;position:fixed;inset:0;pointer-events:none;--race:#ff7a1f;--tip:#ffe08a}body.racing #race{display:block}body.racing :is(#home0,#dock,#side,#card,#first){display:none!important}
#race button{pointer-events:auto}#racename{position:absolute;left:20px;top:12px;max-width:40%}#racename h2{font-size:clamp(40px,15cqh,72px);transform:rotate(-3deg);transform-origin:0 100%}#racename b{display:block;margin-top:8px;font-size:21px}#racemark{position:absolute;left:1%;bottom:-8%;font:900 min(52cqh,230px)/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;color:var(--race);opacity:.30;pointer-events:none}
#racebox{position:absolute;right:0;top:0;bottom:0;width:min(560px,60%);padding:10px 16px 10px 46px;display:flex;flex-direction:column;gap:8px;pointer-events:auto}#racebox::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(100deg,var(--race) 0 8px,#0d0b14f2 8px);clip-path:polygon(38px 0,100% 0,100% 100%,0 100%);transition:background .3s}
#racetabs{display:flex;gap:7px}#racetabs button{border-radius:3px;transform:skewX(-9deg);background:#2b2735;min-height:42px}#racetabs button[aria-selected=true]{background:var(--race);color:#0d0b14;font-weight:700}#raceout{margin-left:auto}#racetabs [hidden]{display:none}
#raceout.hide{display:none}#racepage{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:7px;line-height:1.2;overscroll-behavior:contain;scrollbar-width:none;padding:2px 4px}#racepage p{margin:0}#racepage h3{margin:0;font:400 26px/1 Bangers,Impact,sans-serif;letter-spacing:.02em}
.bloods{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}.blood{padding:0;min-height:52px;border:3px solid #0d0b14;border-radius:0;transform:skewX(-9deg);font:900 25px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;color:#0d0b14;position:relative}.blood[aria-pressed=true]{border-color:#fff;color:#0d0b14;scale:1.12;z-index:1}.blood.mine::after{content:"";position:absolute;left:-9px;top:-9px;width:18px;height:18px;background:#ffd23f;border:2px solid #0d0b14;transform:rotate(45deg)}
.facts{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:16px;align-items:center}.facts dt{color:var(--tip)}.facts dd{margin:0;display:flex;flex-wrap:wrap;gap:4px}.facts dd span{background:#2b2735;padding:0 7px;white-space:nowrap;transform:skewX(-9deg)}
#racenew{border-radius:3px;transform:skewX(-9deg);min-height:44px;background:#2b2735;color:#fff}#racego{border-radius:3px;transform:skewX(-9deg);min-height:48px;font:400 24px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;position:relative;overflow:hidden}#racego:disabled{opacity:1;background:#2b2735;color:#fff}
.rungs{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}.rungs button{padding:0;min-height:37px;border:2px solid #0000;border-radius:0;transform:skewX(-9deg);font-weight:700;font-size:17px;text-shadow:0 0 4px #000,0 0 4px #000;color:#fff}.rungs .locked{filter:grayscale(.85) brightness(.5)}.rungs [aria-pressed=true]{border-color:#fff;color:#fff;scale:1.1;z-index:1;filter:none}.rungs .using{box-shadow:0 0 0 2px #ffd23f}
#racepage .train{width:100%;grid-template-columns:auto 1fr;align-items:center;gap:12px}#racepage .train i{border-color:#8f889f}#racepage .pair button:not(.go){background:#2b2735}.pair{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pair>:first-child{flex:1}.pair button{min-height:42px;border-radius:3px;transform:skewX(-9deg)}
.tricks{display:grid;grid-template-columns:1fr 1fr;gap:6px}.tricks div{padding:3px 12px;transform:skewX(-9deg);background:#2b2735;opacity:.5;line-height:1.12;font-size:15px}.tricks i{font-style:normal;color:#fff;font-size:15px}.tricks span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tricks .on{opacity:1;background:linear-gradient(90deg,var(--race) 0 5px,#2b2735 5px)}.tricks b{display:flex;justify-content:space-between;gap:8px;white-space:nowrap;color:var(--tip);font-size:18px}
.ages{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.ages span{padding:5px 8px;background:#2b2735;transform:skewX(-9deg);text-align:center;opacity:.55;font-weight:700}.ages .on{opacity:1;background:var(--race);color:#0d0b14}
.wall{display:grid;grid-template-columns:1fr 1fr;gap:8px}.trophy{position:relative;overflow:hidden;display:grid;gap:1px;padding:7px 14px 8px;min-height:74px;border:3px solid #0d0b14;transform:skewX(-9deg);background:linear-gradient(105deg,color-mix(in srgb,var(--a) 82%,#0d0b14),color-mix(in srgb,var(--b) 45%,#0d0b14) 70%);color:#fff;text-shadow:0 0 5px #000,0 0 5px #000,0 1px 2px #000;animation:popin .3s cubic-bezier(.2,1.6,.4,1) backwards}.trophy em{position:absolute;right:2px;top:-6px;font:900 78px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;opacity:.34;text-shadow:none}.trophy>:not(em){position:relative;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.trophy b{font:400 25px/1.02 Bangers,Impact,sans-serif;letter-spacing:.03em}.trophy span,.trophy small{font-size:15px;line-height:1.15}.trophy small{color:var(--tip)}
.hunts{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}.hunt{display:grid;justify-items:center;gap:1px;padding:4px 0 3px;border:3px solid #0d0b14;transform:skewX(-9deg);background:linear-gradient(0deg,color-mix(in srgb,var(--a) 75%,#0d0b14) var(--k),#1b1823 0)}.hunt b{font:900 22px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;text-shadow:0 0 5px #000}.hunt span{font-size:14px;font-weight:700;line-height:1;text-shadow:0 0 4px #000,0 0 4px #000}.hunt.ripe{border-color:#ffd23f}@container(max-width:760px){.hunt{border-width:2px;padding-inline:0}.hunt span{font-size:12px}}
.mixes{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.mix{display:grid;align-content:center;justify-items:center;min-height:50px;padding:3px 0;border:3px solid #0d0b14;transform:skewX(-9deg);background:#0f0d15;color:#6b6478;overflow:hidden;animation:popin .3s cubic-bezier(.2,1.6,.4,1) backwards}.mix b{font:900 24px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif}.mix span{font-size:11px;font-weight:700;line-height:1.1;letter-spacing:-.02em}.mix.got{background:linear-gradient(135deg,color-mix(in srgb,var(--a) 80%,#0d0b14),color-mix(in srgb,var(--b) 55%,#0d0b14));color:#fff;text-shadow:0 0 4px #000,0 0 4px #000}.mix.awake{border-color:#ffd23f}
.souls{display:grid;grid-template-columns:1fr 1fr;gap:8px}.souls div{display:grid;gap:2px;padding:6px 12px;transform:skewX(-9deg);background:linear-gradient(90deg,#ffd45a55,#2b2735)}.souls div+div{background:linear-gradient(270deg,#e0123a66,#2b2735);text-align:right}.souls em{font-style:normal;opacity:.45;font-size:16px;line-height:1.15}.souls em.on{opacity:1}.souls b{font-size:19px}
#racename h2{animation:slamin .34s cubic-bezier(.3,.8,.4,1) backwards}#racebox{animation:fromright .36s cubic-bezier(.2,1.1,.4,1) backwards}.blood,.rungs button{animation:popin .3s cubic-bezier(.2,1.6,.4,1) backwards}#racemark{animation:slamin .5s backwards}#racemark{animation-name:markin}@keyframes markin{from{scale:1.7;opacity:0}}#racego{animation:rise .36s .1s cubic-bezier(.2,1.3,.4,1) backwards}
#hrace.new{background:#ffd23f;color:#0d0b14}
#fate{display:flex;gap:10px}#fate[hidden]{display:none!important}#fate button{flex:1;min-height:52px;font:400 23px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;border-radius:3px;transform:skewX(-9deg);animation:rise .36s .1s cubic-bezier(.2,1.3,.4,1) backwards}#mercy{background:linear-gradient(100deg,#fff3c0,#ffd23f)!important;color:#0d0b14!important}#seize{background:linear-gradient(100deg,#5a0f3a,#d7123a)!important;color:#fff!important}
@container (orientation:portrait){#racebox{width:100%;top:44%;padding-left:16px}#racebox::before{clip-path:none}#racename{max-width:90%}}`;

export function makeLineage(G, kept) {
  const { hero, fx, sound, motion } = G, el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
  document.head.append(el('style', { textContent: CSS + FINALCSS })); sound.voice = artSound;
  const S = { race: null, line: 0, points: {}, light: 0, dark: 0, born: 0, top: 0, bare: false, gave: false, souls: [], soul: '', fused: false }, MOST = 240, whole = (v, hi = 1e9) => Math.min(hi, Math.max(0, Math.round(+v) || 0));
  // the souls eaten so far in the order they were eaten, the newest last; the same one can be in it twice. strain(n): what the first n of them made
  const keyOf = q => `${q.race}.${q.el}${q.line ? '.' + q.line : ''}`, tidy = q => { const c = plainSoul(q); return c && { ...c, who: String(q.who || '').slice(0, 16) }; }, bonus = id => Math.floor((F.level(id) - 1) / 3), strain = (n = S.souls.length) => { const all = n === S.souls.length, key = `${n}|${S.souls.length}|${all ? RACES.map(r => bonus(r.id)).join('') : ''}|${last(n)}`; if (memo.key !== key) memo = { key, s: strainOf(S.souls.slice(0, n), all ? bonus : undefined) }; return memo.s; }, last = n => { const q = S.souls[n - 1]; return q ? keyOf(q) : ''; }; let memo = {};
  // two saves become one: the longer list stays as it is, and whatever only the other one has comes on top. Doing it twice changes nothing
  const count = L => { const m = new Map(); for (const q of L) m.set(keyOf(q), (m.get(keyOf(q)) || 0) + 1); return m; };
  const merge2 = L => { let a = S.souls, b = L; if (b.length > a.length) [a, b] = [b, a]; const have = count(a), more = []; for (const q of b) { const n = have.get(keyOf(q)) || 0; if (n) have.set(keyOf(q), n - 1); else more.push(q); } const all = [...a, ...more].slice(-MOST); S.souls.splice(0, S.souls.length, ...all); memo = {}; };
  const take = k => { if (!k || typeof k !== 'object') return; if (raceOf(k.race) && !S.race) { S.race = k.race; S.line = cleanLine(k.line); S.bare = k.bare === true; } for (const { id } of RACES) { const n = Math.max(S.points[id] || 0, whole(k.points?.[id])); if (n) S.points[id] = n; } for (const n of ['light', 'dark']) S[n] = Math.max(S[n], whole(k[n], 999)); S.born = Math.max(S.born, whole(k.born, BORN)); S.top = Math.max(S.top, whole(k.top, 4)); S.gave ||= k.gave === true; F.take(k); const old = !k.fused && Array.isArray(k.souls) && k.souls.length, L = (Array.isArray(k.souls) ? k.souls : []).map(tidy).filter(Boolean);
    // before 2026-12-24 one of them was worn: that one counts as eaten last, so it stays the strongest of equals
    if (old) { const i = L.findIndex(q => keyOf(q) === k.soul); if (i >= 0) L.push(...L.splice(i, 1)); S.stir = true; } if (L.length) { merge2(L); S.soul = keyOf(S.souls.at(-1)); } if (!S.fused) S.fused = !!k.fused; };
  const F = makeFinalPage(G, S, { path: () => path(), rankOf: id => rankOf(id), button: (...a) => button(...a), el, repaint: () => { if (on && tab === 'final') P.final(); } });
  take(kept.kin); let told = [], pending = null, shownStage = 0;
  const split = id => { let n = 1, left = S.points[id] || 0; while (n < RANKS && left >= raceCost(n)) left -= raceCost(n++); return { n, left, need: n < RANKS ? raceCost(n) : 0 }; };
  const rankOf = id => split(id).n, path = () => S.light > S.dark ? 1 : S.dark > S.light ? 2 : 0, tier = () => tierOf(Math.max(S.light, S.dark) * (path() ? 1 : 0));
  const stage = () => Math.max(S.top, G.power ? Math.floor(G.training.level / 5) : 0), look = (more = {}) => bodyLook({ race: S.race, line: more.race && more.race !== S.race ? 0 : S.line, stage: stage(), path: path(), tier: tier(), born: S.born, bare: S.bare && !S.souls.length, soul: more.race && more.race !== S.race ? null : strain(), dna: more.race && more.race !== S.race ? null : F.dna, ...more });
  const wear = (more, own = hero) => own.evolve(look(more)), at = () => hero.object.position.clone();
  const idFor = (race, rank, w = path()) => awakened({ race, line: race === S.race ? S.line : 0, rank, level: G.level, path: rank === RANKS ? w || 1 : 0 });

  // ---------- the Race screen
  const name = el('div', { id: 'racename', className: 'soft' }), mark = el('div', { id: 'racemark', ariaHidden: 'true' }), tabs = el('div', { id: 'racetabs', role: 'tablist' }), page = el('div', { id: 'racepage' }), root = el('div', { id: 'race' }, mark, name, el('div', { id: 'racebox' }, tabs, page)); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Race'); G.game.insertBefore(root, $('load'));
  let on = false, after = null, tab = 'race', picked = null, seen = 1, sure = false, leaving = 0;
  const P = {}, R = () => raceOf(picked), an = r => `${/^[AEIOU]/.test(r.name) ? 'an' : 'a'} ${r.name}`;
  const title = () => { const r = picked === S.race && tab !== 'race' ? bloodOf(S.race, S.line) : R(), whole = picked === S.race && (tab !== 'race' || !S.line); root.style.setProperty('--race', r.glow[0]); root.style.setProperty('--tip', r.glow[1]); name.replaceChildren(el('h2', { className: 'big', textContent: whole ? hybridName(picked, strain(), S.line) : r.name }), el('b', { textContent: r.beast })); mark.replaceChildren(); mark.textContent = r.mark; mark.style.animation = 'none'; void mark.offsetWidth; mark.style.animation = ''; };
  // the ninja on the left tries on whatever is looked at
  const tryOn = () => { if (hero.form || hero.transforming) hero.powerDown(); wear({ race: picked, stage: Math.max(2, stage()), bare: false }); const p = at(), g = R().glow; fx.ring(p.clone().setY(0.05), g[0], { size: 2.4, life: 0.5 }); fx.spray(p.clone().setY(1), g, { n: 26, speed: 4.5 }); if (!G.calm) seal(fx, picked, p.clone().add(new THREE.Vector3(0, 2.35, -0.3)), 1.1, g, 0.7); hero.rest = 'Idle'; hero.play('PowerUp'); leaving = 0.8; };
  const button = (id, text, cls, act) => { const b = el('button', { id, textContent: text, className: cls }); b.onclick = act; return b; };
  P.race = () => {
    const r = R(), mine = picked === S.race && !S.line, odds = chanceOf(r.likes);
    page.replaceChildren(el('div', { className: 'bloods' }, ...RACES.map((q, i) => { const b = el('button', { className: 'blood' + (q.id === S.race ? ' mine' : ''), textContent: q.mark }); b.dataset.race = q.id; b.style.background = `linear-gradient(135deg,${q.hair[1]},${q.glow[0]} 70%)`; b.style.animationDelay = `${i * 22}ms`; b.setAttribute('aria-label', q.name); b.setAttribute('aria-pressed', q.id === picked); b.onclick = () => { if (picked === q.id) return; picked = q.id; sound.play('dash'); motion.burst(q.glow[0], 0.5); title(); P.race(); for (const o of page.querySelectorAll('.blood')) o.style.animation = 'none'; tryOn(); }; return b; })),
      el('p', { textContent: r.story }), el('dl', { className: 'facts', style: 'margin:0' },
        el('dt', { textContent: 'Knows' }), el('dd', {}, ...Object.entries(r.gift).map(([k, n]) => el('span', { textContent: `${infoOf(k).name} ${n}` }))),
        el('dt', { textContent: 'Likely' }), el('dd', {}, ...r.likes.map(e => el('span', { textContent: `${e} ${Math.round(odds[e])}%` }))),
        el('dt', { textContent: 'Blood' }), el('dd', {}, r.perk)));
    const go = button('racego', mine && !after ? 'Your race' : !after && S.race ? `Become ${an(r)}` : `I am ${an(r)}`, 'go', () => { const back = picked === S.race && S.line; choose(picked); if (back) { S.line = 0; G.save(); wear(); title(); P.race(); refresh(); } }); go.disabled = mine && !after; page.append(go); if (!after && G.codex) page.append(button('racenew', `New races ${G.codex.count('races')}`, 'go', () => G.codex.show('races')));
  };
  P.forms = () => {
    const r = R(), { n, left, need } = split(picked), own = picked === S.race, id = idFor(picked, seen), eaten = own ? strain() : null, f = formWith(id, eaten), bar = el('div', { className: 'train soft' }, el('span', { textContent: `${r.name} level ${n}` }), el('i', {}, el('u'))); bar.querySelector('u').style.width = `${need ? left / need * 100 : 100}%`;
    const row = el('div', { className: 'pair' }, el('h3', { textContent: f.name })); row.append(button('raceshow', 'Awaken', 'go', () => { hero.rest = 'Idle'; hero.transform(idFor(picked, seen)); sound.unlock(); }));
    page.replaceChildren(bar, el('div', { className: 'rungs' }, ...Array.from({ length: RANKS }, (_, i) => { const k = i + 1, q = formWith(idFor(picked, k), eaten), b = el('button', { textContent: k, className: (k > n ? 'locked' : '') + (own && k === rankOf(picked) ? ' using' : '') }); b.dataset.rank = k; b.style.background = `linear-gradient(135deg,${q.hair[0]},${q.glow[0]} 60%,${q.glow[1]})`; b.style.animationDelay = `${i * 9}ms`; b.setAttribute('aria-label', `${q.name}${k > n ? ', locked' : ''}`); b.setAttribute('aria-pressed', k === seen); b.onclick = () => { seen = k; P.forms(); for (const o of page.querySelectorAll('.rungs button')) o.style.animation = 'none'; preview(); }; return b; })),
      row, el('div', { className: 'tricks' }, ...tricksOf(picked, seen, eaten).map(q => el('div', { className: q.open ? 'on' : '' }, el('b', { textContent: q.name }, el('i', { textContent: q.open ? WHEN[q.on] : `Form ${q.from}` })), el('span', { textContent: q.text }))))); 
  };
  const preview = () => { const f = hero.transform(idFor(picked, seen), { instant: true }), p = at(); sound.play('burst', { level: 60 + seen * 6 }); erupt(fx, p, f, true); motion.burst(f.glow[0], 0.5); G.dojo.lean(f); };
  P.path = () => {
    const now = stage(), w = path(), t = tier(), side = (way, n) => el('div', {}, el('b', { textContent: `${WAY[way].name} ${n}` }), ...WAY[way].does.map((d, i) => el('em', { className: w === way && t > i ? 'on' : '', textContent: d }))), lvl = G.power ? G.training.level : 0;
    page.replaceChildren(el('h3', { textContent: 'Body' }), el('div', { className: 'ages' }, ...[5, 10, 15, 20].map((n, i) => el('span', { className: now > i ? 'on' : '', textContent: `Level ${n}` }))), el('h3', { textContent: 'Path' }), el('div', { className: 'souls' }, side(1, S.light), side(2, S.dark)));
    const born = el('div', { className: 'pair' }, el('h3', { textContent: S.born ? `Reborn ${S.born} of ${BORN}` : 'Rebirth' }));
    if (sure) { born.replaceChildren(el('p', { style: 'flex:1 0 100%',  textContent: 'Back to level 1, 4% stronger for good.' }), button('rebornnew', 'New scroll', 'go', () => rebirth(true)), button('rebornkeep', `Keep ${G.power}`, 'go', () => rebirth(false)), button('rebornno', 'Not now', '', () => { sure = false; P.path(); })); }
    else { const b = button('reborn', lvl >= TOP || S.born >= BORN ? S.born >= BORN ? 'Complete' : 'Be reborn' : 'Level 20', 'go', () => { sure = true; P.path(); page.scrollTop = 999; }); b.disabled = lvl < TOP || S.born >= BORN; born.append(b); }
    page.append(born); if (!sure && !S.souls.length) page.append(el('div', { className: 'pair' }, el('p', { textContent: 'Race on your body' }), button('racebare', S.bare ? 'Hidden' : 'Shown', '', () => { S.bare = !S.bare; wear(); G.save(); sound.play('dodge'); P.path(); })));
  };
  // everybody eaten so far, the newest first: a wall of trophies. There is nothing to choose, they are all in the blood
  P.souls = () => {
    const hunt = q => { const n = G.grind.soul(q.id), b = el('div', { className: 'hunt' + (n >= SOUL ? ' ripe' : '') }, el('b', { textContent: q.mark, ariaHidden: 'true' }), el('span', { textContent: n })); b.dataset.hunt = q.id; b.setAttribute('role', 'img'); b.setAttribute('aria-label', `${q.name} soul, ${n} pieces`); b.style.setProperty('--a', q.glow[0]); b.style.setProperty('--k', `${Math.min(1, n / SOUL) * 100}%`); return b; };
    const wall = api.tree().reverse().slice(0, 60).map((q, i) => { const d = el('div', { className: 'trophy' }, el('em', { textContent: q.mark, ariaHidden: 'true' }), el('b', { textContent: q.who || q.name }), el('span', { textContent: `${q.name}, ${q.element}` }), el('small', { textContent: q.move })); d.style.setProperty('--a', q.c[0]); d.style.setProperty('--b', q.c[1]); d.style.animationDelay = `${Math.min(i, 12) * 30}ms`; return d; });
    // the secret mixes: only those found have a face
    const have = foundIn(strain()), awake = rareOf(strain()), secrets = el('div', { className: 'mixes' }, ...RARES.map((r, i) => { const got = have.includes(r), d = el('div', { className: `mix${got ? ' got' : ''}${r === awake ? ' awake' : ''}` }, el('b', { textContent: got ? r.mark : '?', ariaHidden: 'true' }), el('span', { textContent: got ? r.name : '' })); d.setAttribute('role', 'img'); d.setAttribute('aria-label', got ? `${r.name}${r === awake ? ', awake' : ''}` : 'Not found yet'); d.style.setProperty('--a', r.glow[0]); d.style.setProperty('--b', r.glow[1]); d.style.animationDelay = `${i * 25}ms`; return d; }));
    page.replaceChildren(el('div', { className: 'hunts' }, ...RACES.map(hunt)), secrets, S.souls.length ? el('h3', { textContent: `${S.souls.length} eaten` }) : el('h3', { textContent: 'Nobody eaten yet' }), el('div', { className: 'wall' }, ...wall));
  };
  P.final = () => F.page(page);
  const paint = () => {
    tabs.replaceChildren(...[['race', 'Race'], ['forms', 'Forms'], ['souls', 'Souls'], ['path', 'Path'], ['final', 'Final']].map(([k, t]) => { const b = button('', t, '', () => { if (tab === k) return; tab = k; sure = false; F.calm(); sound.play('dodge'); if (S.race && /path|souls|final/.test(k)) picked = S.race; title(); if (k === 'forms') seen = picked === S.race ? rankOf(picked) : 1; paint(); if (k !== 'forms') { hero.powerDown(); wear(k === 'race' && picked !== S.race ? { race: picked, stage: Math.max(2, stage()), bare: false } : {}); G.dojo.lean(null); } else preview(); }); b.dataset.tab = k; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === tab); b.hidden = !!after || /path|souls|final/.test(k) && !S.race; return b; }), button('raceout', 'Close', after ? 'hide' : '', () => close()));
    page.scrollTop = 0; P[tab]();
  };
  const show = (page_ = 'race') => { on = true; tab = S.race ? page_ : 'race'; sure = false; picked = S.race || RACES[Math.floor(Math.random() * RACES.length)].id; seen = rankOf(picked); document.body.classList.add('racing'); G.framing = 0.24; G.armory.hold('fists'); title(); paint(); G.dojo.home(); if (picked !== S.race) tryOn(); else if (tab === 'forms') preview(); };
  const close = () => { if (!on) return; on = false; after = null; document.body.classList.remove('racing'); G.framing = 0; if (hero.form) hero.powerDown(); wear(); G.armory.holdOwn(); G.dojo.lean(null); G.dojo.home(); G.dojo.show(G.level); refresh(); };
  const choose = id => {
    const next = after; if (S.race !== id) S.line = 0; S.race = id; if (!S.gave) { S.gave = true; const w = Object.keys(raceOf(id).gift).find(k => k.startsWith('w:')); if (w) G.armory.grant(w.slice(2), G.fresh); } G.skills.fresh(); G.save(); sound.unlock(); wear();
    const p = at(), r = raceOf(id); erupt(fx, p, { race: id, rank: 9, glow: r.glow }, true); if (!G.calm) seal(fx, id, p.clone().add(new THREE.Vector3(0, 1.5, -0.9)), 2.1, r.glow, 1.1); sound.play('roar', { level: 60 }); sound.play('burst', { level: 120 }); motion.burst(r.glow[0], 1); G.dojo.jolt(1); hero.rest = 'Idle'; hero.play('PowerUp'); leaving = 1.1; if (on) title();
    if (next) { page.querySelectorAll('button').forEach(b => { b.disabled = true; }); setTimeout(() => { close(); next(); }, G.calm ? 300 : 1500); } else { if (on) paint(); refresh(); }
  };
  const rebirth = fresh => {
    if (S.born >= BORN || G.training.level < TOP) return; S.top = Math.max(S.top, stage()); S.born++; G.grind.hold(); sure = false; const p = at(), r = raceOf(S.race); G.xp = 0; if (fresh) { G.power = null; G.level = 1; } else G.level = FORMS.findIndex(f => f.element === G.power) + 1; G.save(); G.training.paint();
    hero.powerDown(); wear(); erupt(fx, p, { race: S.race, rank: 30, glow: ['#ffffff', r.glow[0]] }); sound.play('win'); sound.play('burst', { level: 280 }); motion.burst('#fff', 1); G.dojo.jolt(1.4); hero.rest = 'Idle'; hero.play('PowerUp'); leaving = 1.6; paint();
    if (fresh) setTimeout(() => { close(); $('gift').hidden = false; $('gift').click(); }, G.calm ? 400 : 1900);
  };
  const refresh = () => { const b = $('hrace'); b.textContent = S.race ? 'Race' : 'Choose your race'; b.classList.toggle('new', !S.race); b.classList.toggle('go', !S.race); document.body.classList.toggle('raced', !!S.race); };
  $('hrace').onclick = () => { if (!G.power && !S.race) return $('gift').click(); after = null; show(); };

  const api = {
    get on() { return on; }, get race() { return S.race; }, get path() { return path(); }, get tier() { return tier(); }, get stage() { return stage(); }, get born() { return S.born; }, get level() { return S.race ? rankOf(S.race) : 0; }, state: S, open: () => $('hrace').click(), page(k) { after = null; show(k); }, progress() { const { n, left, need } = split(S.race); return { level: n, part: need ? left / need : 1 }; }, close, refresh, wear, look, choose, rebirth,
    first(next) { after = next; if (hero.form) hero.powerDown(); show(); },
    fight: () => S.race ? cleanKin({ race: S.race, line: S.line, rank: rankOf(S.race), path: path(), tier: tier(), born: S.born, soul: strain(), dna: F.dna }) : null,
    // fusion.js opens the element of every soul that was eaten
    get soul() { return strain(); }, get name() { return hybridName(S.race, strain(), S.line); }, get breed() { return S.line; }, get blood() { return bloodOf(S.race, S.line); },
    // one of the new races (clans.js)
    descend(race, line) { choose(race); S.line = cleanLine(line); G.save(); wear(); refresh(); }, souls: S.souls, known: e => S.souls.some(q => elementAt(q.el) === e),
    // what the blood would be with one more in it
    taste: q => strainOf([...S.souls, q], bonus),
    eat(q) { const c = tidy(q); if (!c) return null; if (S.souls.length >= MOST) S.souls.shift(); S.souls.push(c); memo = {}; F.ate(c.race); S.soul = keyOf(c); S.fused = true; G.save(); wear(); refresh(); G.onEaten?.(c, strain()); return strain(); },
    // every soul in the order it was eaten, and what it changed: the name, the special, the build, and how much of the blood its race is now
    tree() {
      const own = raceOf(S.race) || RACES[0], now = strain(), part = now ? Object.fromEntries(shares(S.race, now).map(q => [q.race, q.k])) : {}, power = s => { const c = bloodOf(S.race, S.line)?.clan, id = c?.own ? c.sig : fusedId(S.race || G.training.element, s); ensureArt(id); return SIGNATURES[id]; }; let was = null, from = Math.max(0, S.souls.length - 60);
      if (from) was = strainOf(S.souls.slice(0, from)); return S.souls.slice(from).map((q, i) => { const s = strainOf(S.souls.slice(0, from + i + 1)), a = frameOf(was), b = frameOf(s), R = bloodOf(q.race, q.line), D = [['tall', 'Taller', 'Shorter'], ['broad', 'Broader', 'Narrower'], ['thick', 'Heavier', 'Leaner'], ['arm', 'Longer arms', 'Shorter arms'], ['hunch', 'Lower stance', 'Prouder stance']].map(([k, up, down]) => [Math.abs(b[k] - a[k]) * (k === 'tall' ? 2.4 : k === 'arm' ? 2 : 1), b[k] > a[k] ? up : down]).sort((p, r) => r[0] - p[0]);
        const o = { ...q, i: from + i, mark: R.mark, name: R.name, element: elementAt(q.el), c: tones(own.glow[0], q).reverse(), blood: hybridName(S.race, s, S.line) || R.name, move: power(s), woke: rareOf(s) !== rareOf(was) && rareOf(s) || null, brings: TRAIT[q.race], body: D[0][0] > 0.012 ? D[0][1] : 'Settled', share: part[q.race] || 0, level: F.level(q.race), big: now.race === q.race }; was = s; return o; });
    },
    line: () => packKin(api.fight(), S.bare && !S.souls.length ? 5 : stage()),
    next: () => S.race && G.power && G.grind.open('awaken') ? awakened({ ...api.fight(), level: G.level }) : 0,
    // what comes on top of a form outside a fight: the race form, and then the final form
    after(f) { if (!f || f.final) return 0; if (!f.race) return api.next(); hero.dna = F.dna; return hero.dna && G.grind.open('awaken') ? FINAL : 0; },
    label: f => !f ? 'Power up' : api.after(f) ? f.race ? 'Final form' : 'Awaken' : 'Power down',
    // the final form: how far a soul has grown, what one more knockout does, and whether its birth is seen for the first time
    final: F, soulLevel: q => F.level(q), fed(ko) { const was = strainKey(strain()), n = F.fed(ko); told.push(...n); memo = {}; if (n.length && strainKey(strain()) !== was) pending ||= { t: 0 }; }, ascended() { const first = !S.shown; S.shown = true; if (first) G.save(); return first; },
    // the head start of the race: points that count on top of the ones earned by practice
    gift: () => raceOf(S.race)?.gift || {}, likes: () => raceOf(S.race)?.likes || [],
    add(points) {
      const n = Math.max(0, Math.round(points)), before = shownStage; if (S.race && n) { const was = rankOf(S.race); S.points[S.race] = (S.points[S.race] || 0) + n; const now = rankOf(S.race); if (now > was) G.grind.risen(was, now, true); if (now > was) told.push([formName(S.race, now, path()), `${raceOf(S.race).name} level ${now}`]); }
      const now = stage(); if (now > before) { S.top = now; shownStage = now; pending = { t: 0 }; told.push(['Your body evolves', `Stage ${now} of 4`]); }
    },
    news() { const n = [...told, ...G.grind.news(), ...(G.build?.news() || [])]; told = []; return n; },
    fate(way) { const was = tier(), before = path(); S[way === 1 ? 'light' : 'dark']++; const w = path(), t = tier(); G.save(); if (w !== before || t !== was) pending ||= { t: 0 }; return w && (t > was || w !== before && t) ? `${WAY[w].name} path: ${WAY[w].does[t - 1]}.` : way === 1 ? 'They will remember your mercy.' : 'Their power is yours.'; },
    // an evolution waits until nothing else is going on, then happens in front of the player
    step(dt, quiet) {
      if (leaving > 0 && (leaving -= dt) <= 0 && hero.current === 'PowerUp') hero.play('Idle');
      if (!pending || !quiet || on || hero.transforming || hero.form) return; const p = pending, c = look()?.colors || ['#35e0e6', '#d8ffff'];
      if (!p.t) { if (!hero.moves[hero.current].loop) return; hero.rest = 'Idle'; hero.play('PowerUp'); sound.play('gather', { level: 120 }); } p.t += dt; if ((p.s = (p.s || 0) - dt) < 0) { p.s = 0.07; fx.charge(at(), c[0]); }
      if (p.t < 1.5) return; pending = null; wear(); erupt(fx, at(), { race: S.race || 'novan', rank: 6 + 5 * stage(), glow: c }, !S.race); sound.play('burst', { level: 160 }); sound.play('roar', { level: 90 }); motion.burst(c[0], 1); hero.play('Idle');
    },
    // the look settles without a show when the game opens or a save comes in
    settle() { shownStage = stage(); S.top = Math.max(S.top, shownStage); wear(); refresh(); if (S.stir && !S.fused && S.souls.length) { pending = { t: 0, first: true }; told.push(['Your souls became one blood', hybridName(S.race, strain(), S.line)]); } S.fused = true; delete S.stir; },
    keep: () => ({ kin: { ...S, points: { ...S.points }, souls: S.souls.map(q => ({ ...q })), grown: { ...S.grown }, blood: { ...S.blood }, finals: { ...S.finals } } }), join(s) { if (!s?.kin) return; take(s.kin); G.skills.fresh(); api.settle(); },
  };
  return api;
}
