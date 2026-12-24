// What to fight for next: three bounties at a time, a chest a day, wins in a row and a ninja title.
//   G.hunt.ko({ race, el, tier })        somebody was beaten by hand (grind.js says so)
//   G.hunt.result(won, foe, fight)       the end of a duel: pays what is done. Returns { times, points, coins } for the training and the coins of the result
//   G.hunt.wants(f)                      a fighter of the world who counts for a bounty, they get a gold mark (fighters.js)
//   G.hunt.title                         the ninja's title, by how many were knocked out
// Three bounties on one day fill the chest. A missed day costs nothing: the track of seven days only counts days that were played.
// Saved in ninja-game-v1 as hunt.
import { open, shut } from './duel.js';
import { ELS } from './fusion.js';
import { FORMS } from './ninja-fighter.js';
import { RACES, raceOf } from './races.js';
import { SOUL } from './soul.js';
export const TITLES = [[0, 'Stray'], [10, 'Blade'], [30, 'Hunter'], [75, 'Reaper'], [150, 'Warden'], [300, 'Warlord'], [500, 'Night King'], [800, 'Oni Breaker'], [1200, 'Sky Breaker'], [2000, 'Legend of the Isle']];
export const FULL = 3, WEEK = [[150, 1, 0, 2], [200, 1, 1, 2], [250, 2, 1, 3], [300, 2, 1, 3], [400, 3, 2, 4], [500, 3, 2, 4], [1000, 6, 5, 12]];      // coins, crystal, spark, soul pieces
export const streakBonus = run => Math.min(0.5, 0.1 * Math.max(0, run - 1)), SWAP = 50;
const s = n => n === 1 ? '' : 's';
// need: how many at a level; from: the level it can come up at; work: about how many plain wins one of them is worth
const KINDS = {
  race: { need: (l, r) => 3 + Math.floor(2 * r) + Math.floor(l / 5), work: 1.6, odds: 4, say: b => `Beat ${b.of} ${raceOf(b.id).name}`, soul: n => 1 + Math.round(n / 2) },
  el: { need: (l, r) => 3 + Math.floor(2 * r) + Math.floor(l / 5), work: 1.6, odds: 3, say: b => `Beat ${b.of} ${ELS[b.id]}`, piece: n => 1 + Math.round(n / 2), icon: 'M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z' },
  any: { need: l => 6 + Math.floor(l / 2), work: 0.7, odds: 2, say: b => `Beat ${b.of} fighters`, icon: 'm12 0 3 7 8-3-4 7 5 5-8 0-1 8-4-6-7 4 2-8-6-4 8-2Z' },
  row: { need: l => 3 + Math.floor(l / 6), work: 1.5, odds: 2, say: b => `Win ${b.of} in a row`, icon: 'M12 1c1 5 8 7 8 14a8 8 0 0 1-16 0c0-4 2-5 3-8 1 2 2 2 3 3 1-3 1-6 2-9Z' },
  camp: { need: () => 1, from: 2, work: 5, odds: 1, say: () => 'Clear a camp', mats: { iron: 5 }, icon: 'M12 2 23 21H15L12 14 9 21H1Z' },
  tier: { need: l => 2 + Math.floor(l / 7), from: 3, work: 3, odds: 2, say: b => `Beat ${b.of} veterans`, mats: { crystal: 2 }, icon: 'm12 1 3.2 7 7.8.8-5.8 5.2 1.700 7.700L12 17.800 5.100 21.700l1.700-7.700L1 8.800 8.800 8Z' },
  group: { need: l => 1 + Math.floor(l / 8), from: 4, work: 3, odds: 1, say: b => `Beat ${b.of} group${s(b.of)}`, mats: { iron: 3, crystal: 1 }, icon: 'M12 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM7 20c0-6 2-9 5-9s5 3 5 9ZM4.500 7a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600ZM1 20c0-4 1-7 3.500-7l1.500.5C5 15 5 17 5 20ZM19.500 7a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600ZM23 20c0-4-1-7-3.500-7l-1.500.5c1 1.500 1 3.500 1 6.500Z' },
  legend: { need: () => 1, from: 6, work: 8, odds: 1, say: () => 'Beat a legend', mats: { crystal: 2, spark: 3 }, icon: 'M2 6l5 5 5-8 5 8 5-5-2 14H4Z' },
};
const CHEST = 'M3 10V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v3h-7V8h-4v2ZM3 12h7v3h4v-3h7v9H3Z', TURN = 'M12 4a8 8 0 0 1 7.700 6H22l-4 5-4-5h2.500A5 5 0 0 0 7.500 8L5.400 5.900A8 8 0 0 1 12 4ZM2 14l4-5 4 5H7.500a5 5 0 0 0 9 2l2.100 2.100A8 8 0 0 1 4.300 14Z';
const MINCHO = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif';
const CSS = `
.ring{--k:0;--a:#ffd23f;position:relative;flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-content:center;background:radial-gradient(#0d0b14 0 56%,#0000 58%),conic-gradient(var(--a) calc(var(--k)*1turn),#ffffff38 0)}.ring b{font:900 18px/1 ${MINCHO};color:var(--a)}.ring svg{display:block;width:18px;height:18px;fill:var(--a)}
.board{display:flex;align-items:center;gap:6px;min-height:46px;padding:3px 8px;border-radius:3px;background:#0d0b14d9;pointer-events:auto}#home0 .line .board{padding:0 10px}.board.full{animation:boardglow .7s infinite alternate}.board.full .ring:last-child{animation:boardhop .7s infinite alternate}@keyframes boardglow{to{box-shadow:0 0 0 3px #ffd23f,0 0 18px #ffd23f}}@keyframes boardhop{to{transform:translateY(-3px) scale(1.12) rotate(6deg)}}.board .ring.bump{animation:ringbump .5s cubic-bezier(.2,1.6,.4,1)}@keyframes ringbump{40%{transform:scale(1.45)}}
body.nopower .board{display:none!important}#wboard{position:fixed;left:92px;top:118px}#drill.on~#wboard,body:is(.titan,.fighting,.shopping) #wboard{display:none}
#bounties{width:min(780px,calc(100% - 16px));height:fit-content;max-height:calc(100cqh - 10px);margin:auto auto 5px;border-radius:14px;padding:10px 16px 14px;gap:10px;overflow:hidden auto}#bounties .row{display:flex;align-items:center;gap:16px;padding:0}#bounties h2{font-size:32px;white-space:nowrap}#fame{flex:1;display:flex;align-items:center;gap:10px;font-size:18px;font-weight:700;white-space:nowrap}
#bounties .tube{display:block;flex:1;height:12px;border-radius:5px;background:#0d0922;overflow:hidden}.tube u{display:block;height:100%;width:0;background:var(--a,#ffd23f);transition:width .6s cubic-bezier(.2,.9,.3,1)}
#hunts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.bounty{--a:#ffd23f;position:relative;display:grid;gap:6px;padding:10px 10px 10px 14px;background:linear-gradient(90deg,var(--a) 0 5px,#2b2735 5px);clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);animation:drop .4s cubic-bezier(.2,1.4,.4,1) backwards}.bounty:nth-child(2){animation-delay:.06s}.bounty:nth-child(3){animation-delay:.12s}.bounty.new{animation:bountyin .5s cubic-bezier(.2,1.4,.4,1)}@keyframes bountyin{from{transform:rotateX(90deg);filter:brightness(3)}}
.bounty .head{display:flex;align-items:center;gap:8px;padding-right:40px;min-height:40px}.bounty .head>b{font:400 21px/1 Bangers,Impact,sans-serif;letter-spacing:.03em}.bounty .bar2{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:700}
.bounty button{position:absolute;right:12px;top:6px;width:44px;height:44px;min-height:0;padding:0;display:grid;place-content:center;justify-items:center;font-size:13px;line-height:1;background:#0000;border:0;color:#ffd23f}.bounty button svg{width:20px;height:20px;fill:#fff}.bounty button:disabled{opacity:.35}
.wins{display:flex;flex-wrap:wrap;gap:3px 9px;font-size:15px;font-weight:700;line-height:1.15;min-height:36px;align-content:start}.wins span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.wins i{width:15px;height:15px;border-radius:50%;border:2px solid #0d0b14}.wins .coin{background:#ffd23f}.wins .iron{background:#b9c4d6;border-radius:3px}.wins .crystal{background:#5ce1ff;transform:rotate(45deg) scale(.8);border-radius:2px}.wins .spark{background:#fff27a;box-shadow:0 0 6px #ffe14a}.wins b{font:900 15px/1 ${MINCHO}}
#daily{display:flex;align-items:center;gap:12px}#chest{position:relative;display:flex;align-items:center;gap:10px;min-height:58px;padding:4px 16px;border-radius:3px;transform:skewX(-6deg);font:400 22px/1 Bangers,Impact,sans-serif;letter-spacing:.03em}#chest svg{width:34px;height:34px;fill:#8d7fc0}#chest.full{background:#ffd23f;color:#0d0b14;animation:boardglow .6s infinite alternate}#chest.full svg{fill:#a3262b;animation:boardhop .35s infinite alternate}
#week{flex:1;display:grid;grid-template-columns:repeat(7,1fr);gap:5px}#week i{position:relative;height:44px;display:grid;place-content:center;font:400 20px/1 Bangers,Impact,sans-serif;background:#0d0922;color:#a79bd0;transform:skewX(-6deg)}#week i:last-child{background:#5b1f4a;color:#ffd23f}#week i svg{width:24px;height:24px;fill:#ffd23f}#week i.got{background:#ffd23f;color:#0d0b14}#week i.now{box-shadow:inset 0 0 0 3px #ffd23f;color:#fff}#daily.open #week{display:none}#spoils{flex:1;display:none;font-size:20px}#daily.open #spoils{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:center;min-height:44px}#spoils span{display:inline-flex;align-items:center;gap:6px;font-size:20px;font-weight:700;animation:slamin .34s cubic-bezier(.3,.8,.4,1) backwards}
#hunted{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}#hunted .tick{display:flex;align-items:center;gap:7px;font-weight:700;font-size:17px;animation:popin .35s cubic-bezier(.2,1.6,.4,1) backwards}#hunted .tick .wins{min-height:0;color:#fff;font-size:16px}#hunted .tick.done{color:#ffd23f}#hunted .tick.done .ring{background:var(--a)}#hunted .tick.done .ring :is(b,svg){color:#0d0b14;fill:#0d0b14}
.foetag.wanted::before{content:"";position:absolute;left:50%;bottom:calc(100% + 3px);width:0;height:0;margin-left:-9px;border:9px solid #0000;border-top:13px solid #ffd23f;border-bottom:0;filter:drop-shadow(0 0 2px #0d0b14) drop-shadow(0 0 1px #0d0b14);animation:wantbob .5s infinite alternate ease-in-out}.foetag.wanted i{border-color:#ffd23f;box-shadow:0 0 0 2px #0d0b14}@keyframes wantbob{to{transform:translateY(-6px)}}
@container(max-width:700px){#bounties h2{font-size:28px}.bounty .head>b{font-size:19px}.wins{font-size:14px}#chest{padding:4px 12px;font-size:19px}}@container(orientation:portrait){#hunts{grid-template-columns:1fr}#daily{flex-wrap:wrap}#week{flex-basis:100%}}@media(prefers-reduced-motion:reduce){.board.full,.board.full .ring:last-child,#chest.full,#chest.full svg,.foetag.wanted::before{animation:none}}`;

export function makeHunt(G, kept) {
  const $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, any = L => L[Math.floor(Math.random() * L.length)], whole = (v, top = 1e9) => Math.min(top, Math.max(0, Math.round(+v) || 0)), NS = 'http://www.w3.org/2000/svg';
  const svg = d => { const e = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); e.append(p); return e; };
  const S = { list: [], day: '', today: 0, ready: 0, days: 0, run: 0, best: 0, rank: 0, done: 0 }, real = b => KINDS[b?.k] && (b.k !== 'race' || raceOf(b.id)) && (b.k !== 'el' || ELS[b.id]) && b.of > 0;
  const read = h => { if (!h || typeof h !== 'object') return; S.list = (Array.isArray(h.list) ? h.list : []).filter(real).slice(0, 3).map(b => ({ k: b.k, id: b.id, of: whole(b.of, 99), n: whole(b.n, 99), lv: Math.max(1, whole(b.lv, 20)) })); S.day = typeof h.day === 'string' ? h.day : ''; for (const k of ['today', 'ready', 'days', 'run', 'best', 'rank', 'done']) S[k] = whole(h[k]); S.rank = Math.min(S.rank, TITLES.length - 1); };
  read(kept); let touched = new Map(), fresh = null;

  // ---------- the bounties
  const same = (a, b) => a.k === b.k && a.id === b.id, full = b => b.n >= b.of;
  const draw = (not = []) => {
    const lv = G.training.level, bag = Object.entries(KINDS).filter(([k, K]) => lv >= (K.from || 1) && (k === 'race' || k === 'el' || ![...S.list, ...not].some(b => b.k === k))).flatMap(([k, K]) => Array(K.odds).fill(k)); let b; do { const k = any(bag); b = { k, id: k === 'race' ? any(RACES).id : k === 'el' ? Math.floor(Math.random() * ELS.length) : undefined, n: 0, lv }; } while ([...S.list, ...not].some(o => same(o, b))); b.of = KINDS[b.k].need(lv, Math.random()); return b;
  };
  const fill = () => { if (!S.list.length && !S.done) S.list = [{ k: 'any', of: 3, n: 0, lv: 1 }, { k: 'race', id: any(RACES).id, of: 2, n: 0, lv: 1 }, { k: 'row', of: 2, n: 0, lv: 1 }]; while (S.list.length < 3) S.list.push(draw()); };
  const prize = b => { const K = KINDS[b.k], work = K.work * b.of; return { points: Math.round(30 * work * (1 + 0.12 * (b.lv - 1))), coins: Math.round(5 * work) * 5, ...K.mats, soul: K.soul?.(b.of), piece: K.piece?.(b.of) }; };
  const count = (b, n = 1) => { if (full(b)) return; if (!touched.has(b)) touched.set(b, b.n); b.n = Math.min(b.of, b.n + n); }, each = (f, n) => { for (const b of S.list) if (f(b)) count(b, n); };
  const today = () => { const d = api.now(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (k > S.day) { S.day = k; S.today = 0; } };
  // pieces go to the soul the player knows best already
  const closest = () => { const L = RACES.filter(r => G.grind.soul(r.id) < SOUL), most = Math.max(0, ...L.map(r => G.grind.soul(r.id))); return any(L.length ? L.filter(r => G.grind.soul(r.id) === most) : RACES); };

  // ---------- how things look
  const hue = b => b.k === 'race' ? raceOf(b.id).glow[0] : b.k === 'el' ? FORMS[b.id * 20].glow[0] : '#ffd23f', face = b => b.k === 'race' ? el('b', { textContent: raceOf(b.id).mark }) : svg(KINDS[b.k].icon);
  const ring = (inside, k, a) => { const e = el('span', { className: 'ring' }, inside); e.style.setProperty('--k', k); if (a) e.style.setProperty('--a', a); e.setAttribute('aria-hidden', 'true'); return e; };
  const spoils = p => [p.points && el('span', { textContent: `+${p.points} training` }), p.coins && el('span', {}, el('i', { className: 'coin' }), `+${p.coins}`), ...['iron', 'crystal', 'spark'].map(k => p[k] && el('span', {}, el('i', { className: k }), `+${p[k]}`)), p.soul && p.race && el('span', {}, Object.assign(el('b', { textContent: raceOf(p.race).mark }), { style: `color:${raceOf(p.race).glow[0]}` }), `+${p.soul}`), p.piece && el('span', { textContent: `+${p.piece} ${ELS[p.el]}` })].filter(Boolean);
  document.head.append(el('style', { textContent: CSS })); const fame = el('div', { id: 'fame' }), hunts = el('div', { id: 'hunts' }), chest = el('button', { id: 'chest' }), week = el('div', { id: 'week' }), loot = el('div', { id: 'spoils' }), daily = el('div', { id: 'daily' }, chest, week, loot), head = el('h2', { id: 'boardhead' }), out = el('button', { id: 'boardout', textContent: 'Close' }), box = el('dialog', { id: 'bounties' }, el('div', { className: 'row' }, head, fame, out), hunts, daily); box.setAttribute('aria-labelledby', 'boardhead'); loot.setAttribute('role', 'status'); $('skills').after(box);
  const strip = el('div', { id: 'hunted', hidden: true }); $('mp').after(strip); const doors = ['hboard', 'wboard'].map(id => el('button', { id, className: 'board' })); document.querySelector('#home0 .line').append(doors[0]); $('drill').parentNode.append(doors[1]);
  const small = () => { for (const d of doors) { d.replaceChildren(...S.list.map(b => ring(face(b), b.n / b.of, hue(b))), ring(svg(CHEST), S.ready ? 1 : Math.min(1, S.today / FULL), '#ffd23f')); d.classList.toggle('full', S.ready > 0); d.setAttribute('aria-label', `Bounties, ${S.list.map(b => `${KINDS[b.k].say(b)} ${b.n}/${b.of}`).join(', ')}${S.ready ? ', chest ready' : ''}`); } };
  const paint = () => {
    today(); fill(); small(); if (!box.open) return; const i = rankNow(), [at] = TITLES[i], next = TITLES[i + 1]; head.textContent = TITLES[i][1]; const line = el('i', { className: 'tube' }, el('u')); line.firstChild.style.width = `${next ? (G.grind.total - at) / (next[0] - at) * 100 : 100}%`; fame.replaceChildren(line, next ? `${G.grind.total}/${next[0]} K.O.` : `${G.grind.total} K.O.`);
    hunts.replaceChildren(...S.list.map(b => { const swap = el('button', {}, svg(TURN), `${SWAP}`), p = prize(b), tube = el('i', { className: 'tube' }, el('u')), card = el('div', { className: 'bounty' + (b === fresh ? ' new' : '') }, el('div', { className: 'head' }, ring(face(b), 1, hue(b)), el('b', { textContent: KINDS[b.k].say(b) })), el('div', { className: 'bar2' }, tube, `${b.n}/${b.of}`), el('div', { className: 'wins' }, ...spoils({ ...p, race: b.id, el: b.id }))); card.style.setProperty('--a', hue(b)); tube.firstChild.style.width = `${b.n / b.of * 100}%`; swap.setAttribute('aria-label', `Another bounty, ${SWAP} coins`); swap.disabled = G.armory.coins < SWAP || full(b); swap.onclick = () => { if (!G.armory.pay(SWAP)) return; const j = S.list.indexOf(b); S.list.splice(j, 1); fresh = draw([b]); S.list.splice(j, 0, fresh); G.sound.play('swing'); G.save(); paint(); }; card.append(swap); return card; })); fresh = null;
    chest.className = S.ready ? 'full' : ''; chest.replaceChildren(svg(CHEST), S.ready ? 'Open' : `${Math.min(FULL, S.today)}/${FULL}`); const d = S.days % 7; week.replaceChildren(...WEEK.map((_, j) => { const e = el('i', { className: j < d ? 'got' : j === d ? 'now' : '' }, j === 6 ? svg(CHEST) : `${j + 1}`); return e; }));
  };
  const show = () => { daily.classList.remove('open'); if (!box.open) open(box); box.scrollTop = 0; paint(); }; for (const d of doors) d.onclick = show; out.onclick = () => shut(box);
  chest.onclick = () => {
    if (!S.ready) { G.sound.play('guard'); G.motion.jolt(chest, 0.8); return; } const [coins, crystal, spark, soul] = WEEK[S.days % 7], r = closest(); S.ready--; S.days++; G.armory.earn(coins); G.armory.gather({ crystal, spark }, false); G.grind.give({ race: r.id, n: soul }); G.save();
    paint(); loot.replaceChildren(...spoils({ coins, crystal, spark, soul, race: r.id })); [...loot.children].forEach((e, i) => { e.style.animationDelay = `${0.12 + i * 0.13}s`; }); daily.classList.add('open'); G.sound.play('burst', { level: 120 }); G.sound.play('appear'); G.motion.burst('#ffd23f', 1); G.motion.slam(chest);
  };

  // ---------- titles
  const rankNow = () => TITLES.filter(([n]) => G.grind.total >= n).length - 1;
  const tick = (inside, k, a, text, done) => { const e = el('span', { className: 'tick' + (done ? ' done' : '') }, ring(inside, k, a), text); return e; };
  const api = {
    now: () => new Date(), get state() { return S; }, get title() { return TITLES[rankNow()][1]; }, wants: f => S.list.some(b => !full(b) && (b.k === 'race' ? f.race === b.id : b.k === 'el' ? f.el === b.id : b.k === 'tier' ? f.tier > 0 : b.k === 'legend' ? f.tier === 3 : b.k === 'group' && f.size > 1)) && f.rank > 0 && !(f.rank <= G.training.level - 4 && f.tier < 2),
    ko({ race, el: i, tier = 0 }) { fill(); each(b => b.k === 'any' || b.k === 'race' && b.id === race || b.k === 'el' && b.id === i || b.k === 'tier' && tier > 0 || b.k === 'legend' && tier === 3); small(); },
    result(won, foe, fight) {
      const no = { times: 1, points: 0, coins: 0 }; strip.replaceChildren(); strip.hidden = true; if (foe.trial || foe.tale || fight.practice) { touched.clear(); return no; } today(); fill(); const hand = (fight.byHand ?? 1) >= 0.5 && !foe.waves, L = [];
      if (hand) { S.run = won ? S.run + 1 : 0; S.best = Math.max(S.best, S.run); if (won) { each(b => b.k === 'row' || b.k === 'camp' && !!foe.camp || b.k === 'group' && (foe.roam?.size || 1) > 1); } else for (const b of S.list) if (b.k === 'row' && !full(b)) b.n = 0; }
      const had = S.done, times = won && hand ? 1 + streakBonus(S.run) : 1; let points = 0, coins = 0; if (won && hand && S.run > 1) L.push(tick(svg(KINDS.row.icon), Math.min(1, S.run / 6), '#ff8a3d', `${S.run} wins, +${Math.round(100 * (times - 1))}%`));
      for (const b of [...S.list]) { if (!full(b)) { if (touched.has(b)) L.push(tick(face(b), b.n / b.of, hue(b), `${b.n}/${b.of}`)); continue; } const p = prize(b); points += p.points; coins += p.coins; G.armory.gather(p, false); if (p.soul) G.grind.give({ race: b.id, n: p.soul }); if (p.piece) G.grind.give({ el: b.id, n: p.piece }); S.done++; S.today++; if (S.today === FULL) S.ready++; S.list.splice(S.list.indexOf(b), 1, draw([b])); const e = tick(face(b), 1, hue(b), KINDS[b.k].say(b), true); e.append(...spoils({ iron: p.iron, crystal: p.crystal, spark: p.spark, soul: p.soul, race: b.id, piece: p.piece, el: b.id }).map(x => (x.className = 'wins', x))); L.push(e); }
      if (S.done > had && S.today - S.done + had < FULL) L.push(tick(svg(CHEST), Math.min(1, S.today / FULL), '#ffd23f', `${Math.min(FULL, S.today)}/${FULL}`, S.today >= FULL));
      const r = rankNow(); if (r > S.rank) { while (S.rank < r) { S.rank++; coins += 150 * S.rank; G.armory.gather({ spark: S.rank }, false); } L.unshift(tick(svg(KINDS.legend.icon), 1, '#ffd23f', TITLES[r][1], true)); }
      touched.clear(); G.save(); paint(); strip.replaceChildren(...L); [...strip.children].forEach((e, i) => { e.style.animationDelay = `${0.15 + i * 0.1}s`; }); strip.hidden = !L.length; if (L.some(e => e.classList.contains('done'))) { G.sound.play('coins'); G.motion.burst('#ffd23f', 0.8); } return { times, points, coins };
    },
    paint, keep: () => ({ hunt: { v: 1, ...S, list: S.list.map(b => ({ ...b })) } }),
    // a save from another device: whoever got further
    join(h) { h = h?.hunt; if (h && whole(h.done) > S.done) read(h); paint(); },
  };
  return api;
}
