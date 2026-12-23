// Demon waves on the phone: up to four friends of one server in one ring, against demons that come stronger every wave, until nobody stands.
//   const waves = makeWaves(G, { send, others, shows, nameOf, mine, joined, spots })      made by online.js
//   waves.hear(m)      a message { t: 'waves', k, ... } from server/waves.js, where all of them are listed
//   waves.step(dt)     every frame, after the fight has been worked out; waves.lost() the line is gone; waves.clear() so is the server
//   waves.lobby()      the window with the team;  waves.on  a run is going;  waves.best  { waves, secs, kills }, saved with everything else
// Every demon belongs to the phone of whoever it goes for: there it is one of a Gang (gang.js) and thinks for itself. The others see it as
// they see any fight of a friend (shows.js), in the same ring. A blow on a friend's demon is shown at once and sent over, and counts there.
import * as THREE from 'three';
import { Gang } from './gang.js';
import { fiend, KINDS } from './fiends.js';
import { puff } from './ninja-tricks.js';
import { goalBox } from './story-tasks.js';
import { open, shut } from './duel.js';
import { WILD } from './grounds.js';
import { EMPTY } from './shows.js';
const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, a = V(), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const SEATS = [-1.5, 1.5, -3.5, 3.5], SAVE = 3, NEAR = 1.9, TONES = ['#ff5a2c', '#ffd23f'], clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// training for a knockout in wave n, and coins for a wave that is cleared; a friend's knockout pays half
export const PAY = { kill: (n, boss) => (10 + 3 * n) * (boss ? 6 : 1), wave: n => 20 + 10 * n };

// this player's share of the demons
class Horde extends Gang {
  constructor(fight, { run, bodies, edge }, fighter) {
    super(fight, { list: [] }, fighter); this.run = run; this.edge = edge; this.by = 0; this.leaving = 0; this.save = 0; fight.hero.pos.x = run.seat;
    this.mob = bodies.map((n, i) => { const f = i ? fighter(n) : fight.rival; f.foe = fight.hero; f.ranks = fight.rival.ranks; f.victory = fight.rival.victory; f.own = null; this.enlist(f, { hp: 100, name: EMPTY }, 0); f.pos.set(run.seat + i - 1, 0, 4.5); this.away(f); return f; });
  }
  away(f) { f.gone = true; f.fallen = 0; f.hp = 0; f.n.show(false); }
  get left() { return this.run.left; }
  // the demons of friends, as their phones tell it
  get ghosts() { return this.run.mates().flatMap(t => t.fight.cast.slice(1).filter(f => f.hp > 0 && f.vis && !f.gone && f.name !== EMPTY)); }
  get targets() { return [...this.living, ...this.ghosts]; }
  rise([id, kind, hp, power, speed, level, boss], f) {
    const g = this.g, K = KINDS[kind] || KINDS.Imp, h = g.hero, lord = boss && f === this.mob[0]; a.copy(h.pos).setY(0); const w = a.length() > 2 ? Math.atan2(-a.x, -a.z) + (R() - 0.5) * 2.2 : R() * 6.28, r = this.edge - 1.2;
    if (f.n.form) f.n.powerDown(); this.enlist(f, { hp, level, name: kind }, lord); f.id = id; f.boss = !!boss; f.dead = false; f.hx = { power: power * (boss && !lord ? 1.7 : 1), speed, tough: 1, turn: 0, blood: 0, arm: 0 }; fiend(f.n, kind, this.run.scene); f.n.arms.equip(K.arms[Math.floor(R() * K.arms.length)], { quiet: true });
    f.foe = h; f.pos.set(Math.sin(w) * r, 0, Math.cos(w) * r); f.face(1); f.n.show(true); f.safe = 0.5; f.glow = K.c[0]; f.tint = K.c; puff(g.fx, f.pos, 1.4); g.fx.ring(f.pos.clone().setY(0.05), K.c[0], { size: 2.4, life: 0.5 }); g.sound?.play('appear'); g.recast = true; if (boss) this.run.lord(f, kind, K);
  }
  slot(boss) { const L = this.mob.filter(f => f.gone); return boss ? L[0] : L.find(f => f !== this.mob[0]) || L[0]; }
  fell(f) {
    const run = this.run; if (!f.side) { run.send({ k: 'down', l: [...this.living.map(o => [o.id, o.hp]), ...run.spawns.map(d => [d[0], d[2]])] }); run.spawns.length = 0; run.down.add(run.me); this.leaving = 0.6; this.g.sound?.play('ko'); return true; }
    f.fallen = 0.0001; this.turns = this.turns.filter(o => o !== f); run.send({ k: 'dead', d: f.id, by: this.by || run.me }); this.g.sound?.play('ko'); if (f.boss) this.g.slowmo(0.5); return true;
  }
  step(dt) {
    const g = this.g, h = g.hero, run = this.run;
    if (g.state === 'fight') {
      for (const m of run.hits.splice(0)) { const f = g.all[m.i], from = run.ghost(m.by); if (!f?.side || !from || f.dead || f.gone) continue; this.by = m.by; f.take(from, { dmg: 0, raw: m.dmg, react: g.gang === this && f.n.moves[m.react] ? m.react : 'HurtA', freeze: 0, heavy: m.heavy, cut: m.cut, pierce: true, skill: 'help' }); this.by = 0; }
      while (run.spawns.length && !h.dead) { const f = this.slot(run.spawns[0][6]); if (!f) break; this.rise(run.spawns.shift(), f); }
      if (this.leaving > 0 && (this.leaving -= dt) <= 0) for (const f of this.living) { puff(g.fx, f.pos, 1); this.away(f); }
      for (const f of this.mob) if (f.fallen > 1.15 && !f.gone) { puff(g.fx, f.pos, 1); this.away(f); }
    }
    super.step(dt); if (g.state !== 'fight') return;
    // nobody to face: the player looks where they walk
    if (!this.targets.length) { const f = this.mob.find(f => f.gone); if (f) { this.aim(f); if (h.move?.lengthSq() > 0.05) a.copy(h.move).normalize(); else a.set(0, 0, 1).applyQuaternion(h.n.object.quaternion).setY(0); f.pos.copy(h.pos).addScaledVector(a, 6).setY(0); } }
    // friends make room for one another, and whoever stays beside a fallen one gets them up again
    let close = null; for (const t of run.mates()) { const o = t.fight.cast[0], id = t.show.id; if (!o || o.away) continue; a.copy(h.pos).sub(o.pos).setY(0); const d = a.length(); if (run.down.has(id)) { if (!h.dead && !h.down && d < NEAR) close = id; } else if (d < 0.8 && !h.away && !h.down) h.pos.addScaledVector(d > 1e-3 ? a.divideScalar(d) : a.set(1, 0, 0), 0.8 - d); }
    if (close !== run.saving) { run.saving = close; this.save = 0; } if (close && (this.save += dt) > SAVE) { this.save = -1; run.send({ k: 'raise', id: close }); } run.saved = Math.max(0, this.save / SAVE);
  }
}

export function makeWaves(G, { send: say1, others, shows, nameOf, mine, joined, spots }) {
  const { sound, motion } = G, send = m => say1({ t: 'waves', ...m }), hud = goalBox(G.game), F = () => G.duel.fight; let team = null, groups = [], run = null, best = G.wavesKept || { waves: 0, secs: 0, kills: 0 }; const read = b => { for (const k of ['waves', 'secs', 'kills']) if (Number.isFinite(b?.[k])) best[k] = Math.max(best[k], Math.round(b[k])); }; best = { waves: 0, secs: 0, kills: 0 }; read(G.wavesKept);
  document.head.append(el('style', { textContent: `#waves{height:fit-content;max-height:calc(100cqh - 24px);margin:auto;border-radius:14px;padding:16px 20px;gap:10px;width:min(560px,calc(100% - 24px))}#waves h2{font-size:30px;flex:1}#waves .row{display:flex;gap:8px;align-items:center}#waves [hidden]{display:none}#waves p{margin:0;color:#ffd23f}#waves p:empty{display:none}#wavelist{display:grid;gap:7px;overflow-y:auto;padding:2px 6px}
#wavejoin{position:fixed;left:50%;bottom:84px;translate:-50% 0;border-radius:3px;transform:skewX(-9deg);font:400 24px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;min-height:52px;max-width:42cqw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:linear-gradient(100deg,#ff5a2c,#c01f4a);color:#fff;animation:popin .3s cubic-bezier(.2,1.6,.4,1) backwards}#wavejoin[hidden],body.fighting #wavejoin{display:none}
#game:has(#banner .on) #goal{visibility:hidden}#waveteam{position:fixed;left:22px;top:150px;display:none;gap:7px;pointer-events:none;z-index:2;width:128px}body.fighting #waveteam.on{display:grid}body.won #waveteam{visibility:hidden}#game:has(#waveteam.on) #combo{margin-left:142px}#waveteam b{display:block;font-size:16px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 5px #1a1238,0 1px 2px #1a1238}#waveteam i{display:block;height:11px;background:#1a1238;border:2px solid #1a1238;transform:skewX(-18deg);overflow:hidden}#waveteam u{display:block;height:100%;transform-origin:0 50%;background:#5fd35a;transition:transform .15s}#waveteam .low u{background:#ff8a2e}#waveteam .out b{color:#ff5a4a;animation:cue2 .5s infinite alternate}
#wavepay{position:fixed;left:50%;top:128px;translate:-50% 0;pointer-events:none;z-index:2;font:400 26px/1 Bangers,Impact,sans-serif;letter-spacing:.04em;color:#ffe27a;-webkit-text-stroke:5px #1a1238;paint-order:stroke fill;opacity:0}` }));
  const mateBox = el('div', { id: 'waveteam' }), rows = new Map(), pay = el('div', { id: 'wavepay' }), joinB = el('button', { id: 'wavejoin', hidden: true }); G.game.insertBefore(pay, $('load')); G.game.insertBefore(mateBox, $('load')); $('meet').after(joinB); const float = t => { pay.textContent = t; pay.animate([{ opacity: 0, transform: 'translateY(14px) scale(.7)' }, { opacity: 1, transform: 'none', offset: 0.15 }, { opacity: 1, transform: 'none', offset: 0.7 }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 1100 }); };
  // the friends in the ring and how they are doing
  const health = () => {
    const r = run, L = r?.shown && !r.over ? r.mates() : []; mateBox.classList.toggle('on', !!L.length); for (const [id, q] of rows) if (!L.some(t => t.show.id === id)) { q.remove(); rows.delete(id); }
    for (const t of L) { const id = t.show.id, f = t.fight.cast[0], out = r.down.has(id), k = out ? 0 : Math.max(0, f.hp / (f.full || 1000)); let q = rows.get(id); if (!q) { rows.set(id, q = el('div', {}, el('b', { textContent: name(id) }), el('i', {}, el('u')))); mateBox.append(q); } q.className = out ? 'out' : k < 0.3 ? 'low' : ''; q.lastChild.firstChild.style.transform = `scaleX(${k.toFixed(3)})`; }
  };
  const name = id => id === mine() ? G.maker.name : nameOf(id), able = () => joined() && !run && !G.story?.on;

  // ---------- the team before it begins
  let painted = ''; const paint = () => {
    const first = !team && able() && groups.find(([id, n]) => n < 4 && others.has(id)); joinB.hidden = !first; if (first) { joinB.textContent = `Join ${nameOf(first[0])}\u2019s demon waves`; joinB.onclick = () => join(first[0]); }
    if (!$('waves').open) { painted = ''; return; } const host = team?.host === mine(), key = JSON.stringify([team, groups, best, [...others.keys()]]); if (key === painted) return; painted = key;
    $('wavego').hidden = !host; $('waveout').hidden = !team; $('wavenew').hidden = !!team; $('wavesay').textContent = team ? host ? '' : `Waiting for ${name(team.host)}` : best.waves ? `Your best: ${best.waves} ${best.waves === 1 ? 'wave' : 'waves'}` : '';
    $('wavelist').replaceChildren(...(team ? team.ids.map(id => el('div', { className: 'netrow' }, el('b', { textContent: name(id) }), el('span', { textContent: id === team.host ? 'Leader' : '' }))) : groups.filter(([id]) => others.has(id)).map(([id, n]) => el('div', { className: 'netrow' }, el('b', { textContent: nameOf(id) }), el('span', { textContent: `${n} of 4 players` }), el('button', { className: 'go', textContent: 'Join', disabled: n > 3, onclick: () => join(id) })))));
  };
  const join = id => { send({ k: 'join', id }); sound.play('dash'); if (!$('waves').open) lobby(); };
  const lobby = () => { if (!able()) return; for (const d of ['net', 'spot']) if ($(d).open) shut($(d)); send({ k: 'look' }); painted = ''; if (!$('waves').open) open($('waves')); paint(); };
  $('wavenew').onclick = () => { send({ k: 'open', place: G.explore.grounds.here(G.explore.pos, spots()) }); sound.play('gong'); }; $('wavego').onclick = () => { $('wavego').disabled = true; send({ k: 'go' }); }; $('waveout').onclick = () => { send({ k: 'out' }); team = null; paint(); }; $('waveclose').onclick = () => shut($('waves')); $('netwaves').onclick = () => lobby();

  // ---------- the run
  const dress = async m => {
    $('wavego').disabled = false; for (const d of ['waves', 'net', 'spot', 'all', 'asked']) if ($(d).open) shut($(d)); if (G.duel.on) { if ($('menu').open) shut($('menu')); G.duel.leave(); } if (!G.rival || G.story?.on || !document.body.classList.contains('world')) return send({ k: 'out' }); $('shut').click(); G.explore.market.close(); G.explore.camps.hide(); G.busy('Demon waves', 12); sound.play('gong');
    const r = run = { me: mine(), ids: m.ids, place: m.place, scene: G.stage.scene, seat: SEATS[Math.max(0, m.ids.indexOf(mine()))], spawns: [], hits: [], down: new Set(), wave: 0, total: 0, left: 0, xp: 0, coins: 0, kills: 0, up: 0, time: 0, shown: false, over: null, saving: null, saved: 0, board: '', send, lord, mates: () => shows.crew.filter(t => t.show && t.ready && t.fight?.cast.length), ghost: id => r.mates().find(t => t.show.id === id)?.fight.cast[0] };
    const slots = m.ids.length > 2 ? 2 : 3, C = G.explore.camps; await C.crewIn(); await shows.team(m.ids.filter(id => id !== mine()), slots + 1); if (run !== r) return; if (!C.ready()) { stop(); return send({ k: 'out' }); }
    r.bodies = [G.rival, ...C.crew].slice(0, slots); for (const t of shows.crew) if (t.fight) t.fight.assist = (f, dmg, S) => { const i = t.fight.cast.indexOf(f); if (t.show && i > 0 && dmg > 0) send({ k: 'hit', to: t.show.id, i, dmg: Math.round(dmg * 10) / 10, react: S.react || 'HurtA', heavy: !!S.heavy, cut: !!S.cut }); }; send({ k: 'ready' });
  };
  const begin = () => {
    const r = run; if (!r?.bodies) return; const Y = G.explore.grounds;
    motion.wipe(() => {
      if (run !== r) return; $('msg').textContent = ''; for (const n of r.bodies) { n.dress?.(null); n.evolve(null); } r.shown = true; joinB.hidden = true;
      r.foe = { name: 'Demons', waves: true, kin: null, level: 1, difficulty: 0, worth: [0, 0, 0], purse: [0, 0, 0], weapon: 'fists', palette: null, once: true, headline: '', gang: { kind: Horde, run: r, bodies: r.bodies, edge: r.place[0] === WILD ? 11 : 8.5 }, onEnd: () => words(r), onLeave() { if (!r.over) send({ k: 'out' }); Y.close(); stop(); } };
      G.explore.versus(Y.open(r.place), r.foe); hud.show(...TONES);
    });
  };
  // everything back to how it was
  const stop = () => { const r = run; if (!r) return; run = null; team = null; hud.hide(); health(); if (r.bodies) for (const n of r.bodies) { fiend(n, ''); n.show(false); } if (r.shown) { const f = F().first; f.hx = null; f.tint = null; G.rival.dress(null); G.rival.evolve(null); } shows.disband(); paint(); };
  const lord = (f, kind, K) => { G.duel.say(kind, 1.6); motion.burst(K.c[0], 1); sound.play('roar', { depth: 1, level: 220 }); G.cutin.show(f.n, K.c[0]); };
  const stand = share => { const h = F().player; if (!h.dead) return; h.dead = false; h.hp = h.shown = share * (h.full || 1000); h.energy = Math.max(h.energy, 0.4); h.want = null; h.safe = 2.2; h.n.speed = 1; h.n.rest = 'Idle'; h.n.play('GetUp'); F().fx.ring(h.pos.clone().setY(0.05), '#4dffd2', { size: 3, life: 0.7 }); sound.play('appear'); motion.burst('#4dffd2', 0.8); };
  const words = r => { const o = r.over || {}; return [`${clock(o.secs || r.time)}.`, `${r.kills} ${r.kills === 1 ? 'demon' : 'demons'} beaten.`, r.xp && `+${Math.round(r.xp)} training.`, r.up && `Level ${r.up} unlocked!`, r.coins && `+${r.coins} coins.`, o.best && 'Your best run!', r.board].filter(Boolean).join(' '); };
  const end = o => {
    const r = run; if (!r || r.over) return; r.over = o; hud.hide(); if (!r.shown) return stop(); o.best = o.waves > best.waves; read({ waves: o.waves, secs: o.secs, kills: r.kills }); G.wavesKept = best; G.save(); r.foe.headline = G.duel.foe.headline = o.lost ? 'You lost the server' : `You lasted ${o.waves} ${o.waves === 1 ? 'wave' : 'waves'}`; G.duel.gone('');
    const g = F(), h = g.player, H = g.gang; if (!H) return; if (g.state === 'ready') g.state = 'fight'; if (!h.dead) { h.dead = true; h.away = 0; h.n.show(true); h.n.speed = 1; h.n.play('KnockOut'); }
    let w = H.living[0]; if (!w) { w = H.mob[0]; if (!w.n.fiend?.name) fiend(w.n, w.name = 'Imp', r.scene); w.full ||= 100; w.hp = w.full; w.dead = w.gone = false; w.fallen = 0; w.away = 0; w.n.rest = 'Idle'; w.n.speed = 1; w.n.play('Idle'); w.pos.copy(h.pos).add(a.set(0, 0, h.pos.z > 0 ? -1.7 : 1.7)); w.n.show(true); puff(g.fx, w.pos, 1.2); }
    H.leaving = 0; w.foe = h; H.aim(w); h.foe = w; w.face(1); g.recast = true; g.knockout(h);
  };
  const earn = (xp, coins) => { const r = run; r.xp += xp; r.coins += coins; if (coins) G.armory.earn(coins); const up = G.training.add(xp); if (up) { r.up = up; G.duel.say(`Level ${up}!`, 1.2, true); sound.play('appear'); } };

  const HEAR = {
    groups(m) { groups = m.l || []; paint(); },
    team(m) { if (run) { for (const id of run.ids) if (!m.ids.includes(id)) run.down.delete(id); return; } team = { ids: m.ids, host: m.host }; $('wavego').disabled = false; paint(); },
    full() { G.busy('That team is full', 2.5); send({ k: 'look' }); },
    dress(m) { dress(m).catch(e => { console.error(e); stop(); send({ k: 'out' }); }); }, begin,
    wave(m) { const r = run; if (!r) return; r.wave = m.n; r.total = r.left = m.total; const g = F(), D = m.n < 5 ? 0 : m.n < 12 ? 1 : 2; if (r.shown && g.gang) { g.difficulty = D; g.might = [0.7, 1.05, 1.35][D]; g.gang.pair = m.n > 3; } G.duel.say(`Wave ${m.n}`, 1.4); motion.burst(TONES[0], 0.9); sound.play('gong'); hud.pop(motion); },
    spawn(m) { if (run && Array.isArray(m.d)) run.spawns.push(m.d); },
    kill(m) { const r = run; if (!r) return; r.left = m.left; const own = m.by === r.me, xp = PAY.kill(m.n, m.boss) * (own ? 1 : 0.5); if (own) { r.kills++; G.grind.ko({ race: 'onikai', weight: m.boss ? 4 : 0.25 }); G.hunt?.ko({ race: 'onikai' }); } earn(xp, 0); float(`+${Math.round(xp)}`); hud.pop(motion); },
    hit(m) { if (run && run.hits.length < 60) run.hits.push(m); },
    down(m) { const r = run; if (!r) return; r.down.add(m.id); if (m.id !== r.me) { G.duel.say(`${name(m.id)} is down`, 1.2); sound.play('lose'); } },
    up(m) { const r = run; if (!r) return; r.down.delete(m.id); if (m.id === r.me) { stand(0.45); G.duel.say(`${name(m.by)} saved you!`, 1.2); } else if (m.by === r.me) { G.duel.say(`You saved ${name(m.id)}!`, 1.2); motion.burst('#4dffd2', 0.8); earn(PAY.kill(r.wave), 0); } },
    clear(m) { const r = run; if (!r) return; r.left = 0; r.down.clear(); const h = F().player; if (h.dead) stand(0.5); else { h.hp = Math.min(h.full || 1000, h.hp + 0.3 * (h.full || 1000)); h.shown = Math.max(h.shown, h.hp); } const c = PAY.wave(m.n); earn(0, c); float(`+${c} coins`); sound.play('coins'); G.duel.say(`Wave ${m.n} cleared!`, 1.4); motion.burst('#ffd23f', 0.8); },
    lost() { lost(); },
    over(m) { end({ waves: m.waves, secs: m.secs }); },
    board(m) { const r = run, t = m.ok ? 'On the leader board.' : m.gang ? '' : 'Join a Gang to get on the leader board.'; if (!r || !t) return; r.board = t; if ($('menu').open && r.over) $('mp').textContent = words(r); },
  };
  const lost = () => { if (run && !run.over) end({ waves: Math.max(0, run.wave - 1), secs: Math.round(run.time), lost: true }); team = null; paint(); };
  let tick = 0, pulse = 0; return {
    hear(m) { if (Object.hasOwn(HEAR, m.k)) HEAR[m.k](m); }, lobby, lost, get on() { return !!run; }, get run() { return run; }, get team() { return team; }, get groups() { return groups; }, get best() { return best; }, read,
    clear() { groups = []; lost(); if ($('waves').open) shut($('waves')); },
    step(dt) {
      if ((tick += dt) > 0.5) { tick = 0; paint(); } const r = run; if (!r?.shown || !G.duel.on) return; const g = F(); for (const n of r.bodies) if (n.fiend?.name) n.fiend.step(dt); health(); if (r.over) return; r.time += dt;
      if (r.saving) hud.set(`Saving ${name(r.saving)}`, r.saved); else hud.set(r.wave ? `Wave ${r.wave}  ${clock(r.time)}` : clock(r.time), r.total ? r.left / r.total : 0);
      if ((pulse += dt) > 0.9) { pulse = 0; for (const t of r.mates()) if (r.down.has(t.show.id)) g.fx.ring(t.fight.cast[0].pos.clone().setY(0.05), '#4dffd2', { size: NEAR, life: 0.8, width: 0.1 }); }
    },
  };
}
