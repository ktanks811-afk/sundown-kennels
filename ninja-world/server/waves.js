// Demon waves: up to four players of one server stand in one ring against demons that come in waves, stronger every time, until nobody is left standing.
//   const waves = makeWaves({ send, all, placeOf, runEnded });      made by api/online.js
//   waves.heard(p, m)      a message { t: 'waves', k, ... } from a phone;  waves.tick(now) ten times a second;  waves.seen(p) their phone is still there;  waves.leave(p) they are gone
// The server runs all that counts: which wave it is, which demons there are and whose they are, who knocked them out, and how long it lasted.
// Every demon belongs to the phone of the player it goes for. That phone moves it and says when it is down; blows from friends are passed on to it.
//   from a phone: look, open { place }, join { id }, out, go, ready, dead { d, by }, hit { to, i, ... }, down { l }, raise { id }
//   to a phone:   groups { l }, team { ids, host }, dress { place, ids }, begin, wave { n, total }, spawn { d }, kill { by, left, boss, n }, hit { by, ... }, down { id }, up { id, by }, clear { n }, over { waves, secs, l }, board { ok, gang }
export const SIZE = 4;
const FIRST = 2500, REST = 6000, DRESS = 30000, QUIET = 15000, RAISE = 2500;       // milliseconds: before the first wave, between two, getting dressed, a phone that says nothing, and saving a friend
const BOSSES = ['Gate Warden', 'Ash Mother', 'Bone King', 'Night Eater', 'Red Emperor'];

// what comes in wave n against so many players: [kind, health, blows, speed, level]. The kinds are drawn in fiends.js
export function waveOf(n, size, rnd = Math.random) {
  const boss = n % 5 === 0, many = Math.min(26, Math.max(2, Math.round((2.4 + 0.85 * n) * (0.55 + 0.45 * size) * (boss ? 0.6 : 1)))), hard = 1.09 ** (n - 1), power = 1 + 0.06 * (n - 1), quick = Math.min(1.35, 1 + 0.012 * (n - 1));
  const kinds = [['Imp', 150, 1, 1], ...(n > 1 ? [['Stalker', 115, 0.85, 1.3]] : []), ...(n > 2 ? [['Ripper', 190, 1.15, 1]] : []), ...(n > 3 ? [['Brute', 330, 1.5, 0.78]] : [])], L = [];
  const level = Math.floor(rnd() * 15) * 20 + Math.min(20, n), make = ([k, hp, p, s]) => [k, Math.round(hp * hard), +(p * power).toFixed(3), +(s * quick).toFixed(3), level];
  for (let i = 0; i < many; i++) L.push(make(kinds[Math.floor(rnd() * kinds.length)]));
  if (boss) for (let i = 0; i < (size > 2 ? 2 : 1); i++) L.splice(i, 0, make([BOSSES[(n / 5 - 1 + i) % 5], 620 + 170 * size, 1.15, 1]));
  return L;
}
const isBoss = d => BOSSES.includes(d.kind);

export function makeWaves({ send, all, placeOf, runEnded, rnd = Math.random }) {
  const runs = new Set(); let ids = 0;
  const say = (r, m) => { for (const p of r.team) send(p, { t: 'waves', ...m }); }, up = r => r.team.filter(p => !p.run.down), most = r => r.size > 2 ? 2 : 3;      // demons one player has to face at once
  const groups = room => ({ t: 'waves', k: 'groups', l: [...runs].filter(r => r.room === room && r.state === 'gather').map(r => [r.team[0].id, r.team.length]) }), show = room => all(room, groups(room));
  const team = r => say(r, { k: 'team', ids: r.team.map(p => p.id), host: r.team[0].id });
  const enter = (p, r) => { p.run = { r, down: false, kills: 0, ready: false, at: Date.now() }; r.team.push(p); team(r); show(r.room); };
  // the end for one player, who may have left the others behind
  const settle = (p, r) => {
    const res = { waves: r.cleared, kills: p.run.kills, secs: Math.round((r.secs ?? Date.now() - r.began) / 1000), size: r.size }; if (!r.began) return;
    Promise.resolve().then(() => runEnded(p, res)).then(ok => { if (ok !== undefined) send(p, { t: 'waves', k: 'board', ok: !!ok, gang: !!p.acc?.crew }); }).catch(e => console.error(e));
  };
  const over = r => {
    r.state = 'over'; r.secs = Date.now() - r.began; runs.delete(r); const l = r.team.map(p => [p.id, p.run.kills]); say(r, { k: 'over', waves: r.cleared, wave: r.wave, secs: Math.round(r.secs / 1000), l }); for (const p of r.team) { settle(p, r); p.run = null; }
  };
  // demons nobody faces any more go back to the ones still to come
  const back = (r, p) => { for (const d of [...r.live.values()]) if (d.p === p && !d.by) { r.live.delete(d.id); r.next.unshift({ ...d, p: null }); } };
  const out = p => {
    const r = p.run?.r; if (!r) return; if (r.state !== 'gather') settle(p, r); r.team = r.team.filter(q => q !== p); p.run = null; if (!r.team.length) { runs.delete(r); if (r.state === 'gather') show(r.room); return; }
    team(r); if (r.state === 'gather') return show(r.room); if (r.live) { back(r, p); if (!up(r).length) over(r); }
  };
  const begin = r => { for (const p of r.team) p.run.at = Date.now(); r.state = 'rest'; r.size = r.team.length; r.wave = r.cleared = 0; r.live = new Map(); r.next = []; r.began = Date.now(); r.at = r.began + FIRST; r.breath = 8; say(r, { k: 'begin', ids: r.team.map(p => p.id) }); };
  const wave = r => { r.wave++; r.state = 'fight'; r.next = waveOf(r.wave, r.size, rnd).map(([kind, hp, power, speed, level]) => ({ id: ++ids, kind, hp, power, speed, level })); r.total = r.next.length; say(r, { k: 'wave', n: r.wave, total: r.total }); };
  const left = r => r.next.length + r.live.size;
  const fallen = (r, d, p) => {
    p.run.kills++; say(r, { k: 'kill', by: p.id, left: left(r), boss: isBoss(d), n: r.wave }); if (left(r) || r.state !== 'fight') return;
    r.cleared = r.wave; r.state = 'rest'; r.at = Date.now() + REST; for (const q of r.team) q.run.down = false; say(r, { k: 'clear', n: r.wave });
  };

  const DO = {
    look(p) { if (p.room) send(p, groups(p.room)); },
    open(p, m) { if (!p.room || p.run || p.duel) return; const r = { room: p.room, place: placeOf(m), state: 'gather', team: [] }; runs.add(r); enter(p, r); },
    join(p, m) { const r = p.room?.players.get(m.id)?.run?.r; if (p.run || p.duel) return; if (!r || r.room !== p.room || r.state !== 'gather' || r.team.length >= SIZE) return send(p, { t: 'waves', k: 'full' }); enter(p, r); },
    out,
    go(p) { const r = p.run?.r; if (r?.state !== 'gather' || r.team[0] !== p) return; r.state = 'dress'; r.at = Date.now() + DRESS; show(r.room); say(r, { k: 'dress', place: r.place, ids: r.team.map(q => q.id) }); },
    ready(p) { const r = p.run?.r; if (r?.state !== 'dress') return; p.run.ready = true; if (r.team.every(q => q.run.ready)) begin(r); },
    // whose demon it is says when it is down, and who did it. Nobody can knock out more of them than hands allow, so faster claims only count later
    dead(p, m) { const r = p.run?.r, d = r?.live?.get(m.d); if (d?.p !== p || d.by) return; const q = r.team.find(q => q.id === m.by) || p; d.by = q; r.dying ||= []; r.dying.push(d); },
    hit(p, m) {
      const r = p.run?.r, q = r?.team.find(q => q.id === m.to); if (!q || q === p || r.state !== 'fight' || p.run.down || !Number.isInteger(m.i) || m.i < 1 || m.i > 3 || !(m.dmg > 0) || typeof m.react !== 'string' || !/^[A-Za-z]{1,12}$/.test(m.react)) return;
      send(q, { t: 'waves', k: 'hit', by: p.id, i: m.i, dmg: Math.min(900, m.dmg), react: m.react, heavy: !!m.heavy, cut: !!m.cut });
    },
    down(p, m) {
      const r = p.run?.r; if (!r?.live || p.run.down) return; for (const q of Array.isArray(m.l) ? m.l.slice(0, 3) : []) { const d = Array.isArray(q) && r.live.get(q[0]); if (d?.p === p && q[1] > 0) d.hp = Math.min(d.hp, Math.ceil(q[1])); }
      p.run.down = true; p.run.fell = Date.now(); if (!up(r).length) return over(r); back(r, p); say(r, { k: 'down', id: p.id });
    },
    raise(p, m) { const r = p.run?.r, q = r?.team.find(q => q.id === m.id); if (!r?.live || !q?.run.down || p.run.down || Date.now() - q.run.fell < RAISE) return; q.run.down = false; say(r, { k: 'up', id: q.id, by: p.id }); },
  };
  return {
    runs, heard(p, m) { if (typeof m.k === 'string' && Object.hasOwn(DO, m.k)) DO[m.k](p, m); }, leave: out, seen(p) { if (p.run) p.run.at = Date.now(); },
    tick(now) {
      for (const r of [...runs]) {
        if (r.state === 'gather') continue; for (const p of [...r.team]) if (now - p.run.at > QUIET && (r.state !== 'dress' || now > r.at)) { send(p, { t: 'waves', k: 'lost' }); out(p); } if (!runs.has(r)) continue;
        if (r.state === 'dress') { if (now > r.at) { for (const p of [...r.team]) if (!p.run.ready) { send(p, { t: 'waves', k: 'lost' }); out(p); } if (r.team.length) begin(r); } continue; }
        r.breath = Math.min(8, r.breath + 0.13 * r.size); while (r.dying?.length && r.breath >= 1) { r.breath--; const d = r.dying.shift(), p = r.team.includes(d.by) ? d.by : r.team.includes(d.p) ? d.p : r.team[0]; if (r.live.delete(d.id)) fallen(r, d, p); }
        if (r.state === 'rest') { if (now > r.at) wave(r); continue; }
        // one at a time they come up, for whoever faces the fewest
        if (r.next.length && now > (r.pour || 0)) { const has = p => [...r.live.values()].filter(d => d.p === p), L = up(r).map(p => ({ p, h: has(p) })).filter(o => o.h.length < most(r)).sort((a, b) => a.h.length - b.h.length); if (!L.length) continue; const i = r.next.findIndex(d => !isBoss(d) || L.some(o => !o.h.some(isBoss))); if (i < 0) continue; const [d] = r.next.splice(i, 1), o = isBoss(d) ? L.find(o => !o.h.some(isBoss)) : L[0]; d.p = o.p; delete d.by; r.live.set(d.id, d); r.pour = now + 450; send(o.p, { t: 'waves', k: 'spawn', d: [d.id, d.kind, d.hp, d.power, d.speed, d.level, isBoss(d) ? 1 : 0] }); }
      }
    },
  };
}
