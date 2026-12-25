// The online servers: who is on each one, where they are in the world, challenges, and duels between two players.
// Runs as one Vercel function over WebSockets. A server is the people on it right now; the next one opens by itself when the others are full.
// Each player's own phone decides what happens to their own ninja; this passes it on, checks it (server/referee.js), and has the last word on who won.
// Players with an account also have friends, a crew and a place on the leaderboard. Those are kept in the database (server/social.sql), and only this may write down who won:
// it proves itself with NW_GAME_KEY. Without that key everything else works as before.
// Every message is one JSON object with its kind in `t`. The other side of the talk is online.js in the game.
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { getCache } from '@vercel/functions';
import { newSide, state, claim as landed } from '../server/referee.js';
import { makeWaves } from '../server/waves.js';
import { cleanCodes, cleanMixes } from '../own-name.js';
import { bossOf, fit, honor, placeIn, plainRegal, setOf } from '../honors.js';

const NAMES = ['Emberleaf', 'Stormwatch', 'Moonveil', 'Dragon Peak', 'Tidal Harbor', 'Ashen Crater', 'Frostfang', 'Thornwood', 'Sunken Temple', 'Ironridge', 'Crimson Vale', 'Skyreach', 'Silverfall', 'Duskmire', 'Bone Harbor', 'Starfall'], CAP = 12, SPARE = 3;      // SPARE: seats beyond that, only for joining a friend
const GRACE = 9000, SILENT = 12000, ASK = 20000, SETUP = 25000, ROUND = 150000;      // milliseconds: a lost line, a frozen phone, an unanswered challenge, getting dressed, the longest duel
const rooms = NAMES.map(name => ({ name, players: new Map() })), people = new Map(), inst = Math.random().toString(36).slice(2, 8);      // people: by their secret `sid`, which only their own phone knows
let ids = 0, timer = null, beat = 0;

// Vercel can run several copies of this at once, and players on two copies would never meet. So one copy leads: its name is kept in the cache
// all copies share, and the others send players on (`else`) until they reach it. Each deployment has its own leader.
const KEY = `ninja-online-${process.env.VERCEL_DEPLOYMENT_ID || 'local'}`, STALE = 20000, HEARTBEAT = 8000, pause = ms => new Promise(r => setTimeout(r, ms)); let sure = 0, asking = null;
const leader = async () => { const v = await getCache().get(KEY); return v && Date.now() - v.at < STALE ? v.inst : null; }, claim = () => getCache().set(KEY, { inst, at: Date.now() }, { ttl: STALE / 1000 });
const leads = async () => { if (Date.now() - sure < HEARTBEAT * 1.5) return true; let l = await leader(); if (!l) { await claim(); await pause(600); l = await leader() || inst; } if (l === inst) sure = Date.now(); return l === inst; };
const isLeader = () => asking ||= leads().catch(e => { console.error(e); return true; }).finally(() => { asking = null; });
async function heartbeat() {
  try { const l = await leader(); if (!l || l === inst) { await claim(); sure = Date.now(); return; } } catch (e) { console.error(e); return; }
  sure = 0; for (const p of people.values()) if (!p.duel && !p.run) send(p, { t: 'else' });      // another copy leads now
}

// which fighters of the open world were beaten and for how long they stay away, and what was cleared: the same for everybody on a server
const REST = 150000, fresh = r => { r.gone = new Map(); r.camps = new Map(); r.scars = null; r.event = null; }; rooms.forEach(fresh);
const ids20 = v => Array.isArray(v) && v.length && v.length <= 20 && v.every(i => Number.isInteger(i) && i >= 0 && i < 20000) ? v : null;

// ---------- the database
const DB = process.env.NW_DB || 'https://fikdilgfjponqygiwofa.supabase.co', PUBLIC_KEY = 'sb_publishable_X7bhi2RvfjUxUt8cK_c88w_gTw1hB8x', GAME_KEY = process.env.NW_GAME_KEY || '';
const ask1 = async (name, body) => { const r = await fetch(`${DB}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_key: GAME_KEY, ...body }), signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`${name} ${r.status}`); const d = await r.json(); if (d.error === 'key') throw new Error(`${name}: NW_GAME_KEY does not fit nw.keys`); return d; };
const ask = async (name, body, tries = 1) => { for (let i = 1; ; i++) try { return await ask1(name, body); } catch (e) { if (i >= tries) { console.error(e.message); return null; } await pause(700 * i); } };

const RUDE = /n[i1]gg|f[a4]gg?[o0]t|fuck|shit|cunt|bitch|rape|nazi|hitler|porn|penis|vagina|whore|slut|retard|k[i1]ke|pedo/;
export const cleanName = (v, n = 16) => { const s = String(v ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n); return !s || RUDE.test(s.toLowerCase().replace(/[ _.'-]/g, '')) ? 'Ninja' : s; };
const num = (v, lo, hi, d = lo) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, word = v => typeof v === 'string' && /^[a-z]{1,12}$/.test(v) ? v : null;
const cleanMe = m => ({ name: cleanName(m?.name), level: Math.round(num(m?.level, 1, 300)), weapon: word(m?.weapon) || 'fists', tool: word(m?.tool), ranks: Array.isArray(m?.ranks) ? m.ranks.slice(0, 40).map(v => Math.round(num(v, 1, 5))) : [], pose: word(m?.pose), kin: /^[a-z]{3,10}(\.\d{1,2}){5}(\.\d{1,2}\.\d{1,2})?(~([0-9a-f]{8}[0-9a-z]{1,7})?)?(~(\d{2}[0-9a-z]{17,44})?)?(~([0-9a-c]|d[0-9a-z]{3}){1,11})?$/.test(m?.kin) ? m.kin : '', forged: /^[0-3]{10,16}$/.test(m?.forged) ? m.forged : '', brand: /^[0-9a]{11}$/.test(m?.brand) ? m.brand : '', fuse: /^[0-9a-z]{22}$/.test(m?.fuse) ? m.fuse : '', crown: /^\d{1,3}$/.test(m?.crown) ? m.crown : '', own: cleanCodes(m?.own), mixes: cleanMixes(m?.mixes), bond: /^[a-z]{2,8}[1-5][fhs]?(d[1-5])?$/.test(m?.bond) ? m.bond : '', life: Math.round(num(m?.life, 1, 5)), scars: /^[a-l]{1,24}$/.test(m?.scars) ? m.scars : '', build: /^\d{24}$/.test(m?.build) ? m.build : '', turf: /^[0-5]{1,6}$/.test(m?.turf) ? m.turf : '', fusion: Array.isArray(m?.fusion) ? m.fusion.slice(0, 4).map(v => Math.round(num(v, 0, 14))) : [], outfit: m?.outfit && typeof m.outfit === 'object' && JSON.stringify(m.outfit).length < 5000 ? m.outfit : null });
const cleanPupil = m => { const q = cleanMe(m); return { ...q, outfit: fit(q.outfit, () => false) }; };
// where a duel is fought: [kind, a, b], see grounds.js. A phone that still runs an older game only knows the rings
const placeOf = m => Array.isArray(m.place) && m.place.length === 3 && m.place.every(Number.isFinite) && [0, 1, 2].includes(m.place[0]) ? m.place.map(v => num(v, -8000, 8000)) : [0, Math.round(num(m.ring, 0, 99)), 0], ringOf = p => p[0] ? 0 : p[1];
// what the others get to know: the ninja, and with an account its name and crew
// the exclusive outfits that are held, not earned for good (honors.js): only for somebody the database names as a Gang's leader or one of the best, and with the real Gang and place on them.
// Asked only for players who wear one. The database answers with their own token, so this needs nothing new in it
const heldOnes = o => !!o?.slots && typeof o.slots === 'object' && (!!honor(o.regal?.id)?.held || Object.values(o.slots).some(q => setOf(q?.n)?.held));
const right = p => id => { const h = honor(id), r = p.acc && p.rights; return !h?.held || !!r && r.acc === p.acc.id && (h.kind === 'boss' ? !!r.boss : r.place > 0 && r.place <= h.need); };
const dressed = p => { const o = fit(p.me?.outfit, right(p)); return o?.regal ? { ...o, regal: plainRegal({ id: o.regal.id, ...(o.regal.id === 'boss' ? p.rights.boss : o.regal.id === 'ten' ? { place: p.rights.place } : {}) }) } : o; };
const ask2 = async (name, tok) => { const r = await fetch(`${DB}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_token: tok }), signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json(); };
const prove = (p, again = false) => {
  if (!p.acc || !p.tok || !heldOnes(p.me?.outfit)) return; const acc = p.acc.id; if (!again && p.rights?.acc === acc && Date.now() - p.rights.at < 120000) return; if (p.proving) { p.reprove ||= again; return; }
  p.proving = true; Promise.all([ask2('nw_board', p.tok), ask2('nw_social', p.tok)]).then(([b, s]) => { if (p.acc?.id !== acc || !people.has(p.sid)) return; const was = JSON.stringify(dressed(p)); p.rights = { acc, at: Date.now(), place: placeIn(b), boss: bossOf(s.crew) }; if (p.room && JSON.stringify(dressed(p)) !== was) all(p.room, { t: 'me', id: p.id, me: pub(p) }, p); }).catch(e => console.error(e.message)).finally(() => { p.proving = false; if (p.reprove) { p.reprove = false; prove(p, true); } });
};
const pub = p => ({ ...p.me, outfit: dressed(p), ...(p.acc ? { acc: p.acc.shown, crew: p.acc.crew, traitor: p.acc.traitor || undefined } : {}) });
const row = (s, n) => Array.isArray(s) && s.length <= n && s.every(v => Number.isFinite(v) || typeof v === 'string' && v.length < 24) ? s : null;

const near = (p, q) => !p.w || !q.w || Math.hypot(p.w[0] - q.w[0], p.w[2] - q.w[2]) < 900, plain = (v, n) => Array.isArray(v) && v.length <= n && v.every(x => Number.isFinite(x) || typeof x === 'string' && /^[\w#.@~-]{0,96}$/.test(x)) ? v : 0;
const cleanCast = c => !Array.isArray(c?.r) || c.r.length !== 3 || !c.r.every(Number.isFinite) || !Array.isArray(c.f) || c.f.length > 4 || !c.f.every(Array.isArray) ? null : { r: c.r, up: plain(c.up, 2), out: plain(c.out, 8) || [], f: c.f.map(q => [q[0] ? cleanName(q[0], 24) : '', ...[1, 2, 3, 4, 5].map(i => plain([q[i]], 1)?.[0] ?? 0), plain(q[6], 7), plain(q[7], 6), ...[8, 9, 10, 11].map(i => plain([q[i]], 1)?.[0] ?? 0), plain(q[12], 4) || []]) };

// what a player whose line just dropped must still hear waits until they are back; positions do not
const send = (p, m) => { if (p.ws?.readyState === 1) p.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); else if (typeof m !== 'string' && m.t !== 's' && p.held.length < 40) p.held.push(m); };
const all = (room, m, but = null) => { const s = m.t === 'w' ? JSON.stringify(m) : m; for (const p of room.players.values()) if (p !== but) send(p, s); };
// the servers somebody is on, and at least the first six. A phone joins one by its place in this list
const list = () => { let n = 6; rooms.forEach((r, i) => { if (r.players.size) n = Math.max(n, i + 1); }); return { t: 'rooms', l: rooms.slice(0, n).map(r => [r.name, r.players.size, CAP]) }; };
const lobby = () => { const s = JSON.stringify(list()); for (const p of people.values()) if (!p.room) send(p, s); };
const free = p => p.room && !p.duel && !p.run && !p.busy && p.ws;
const waves = makeWaves({ send, all: (...a) => all(...a), placeOf: m => placeOf(m), runEnded: (p, r) => runEnded(p, r) });

// ---------- friends and crews
const holds = (p, q) => p.acc && q.acc && (p.acc.friends.has(q.acc.id) || !!p.acc.crew && p.acc.crew.tag === q.acc.crew?.tag), byName = n => { const k = String(n || '').toLowerCase(); return k && [...people.values()].filter(q => q.acc?.name.toLowerCase() === k).sort((a, b) => !!b.room - !!a.room)[0] || null; };
// who of the friends and the crew is on, and where: [name, server or '', their number there]
const pals = p => { if (p.acc) send(p, { t: 'pals', l: [...people.values()].filter(q => q !== p && holds(p, q)).map(q => [q.acc.name, q.room?.name || '', q.room ? q.id : 0]) }); }, moved = p => { if (p.acc) for (const q of people.values()) if (q !== p && holds(q, p)) pals(q); };
const signIn = (p, tok = p.tok) => { if (!GAME_KEY || typeof tok !== 'string' || !/^[0-9a-f]{64}$/.test(tok)) return; p.tok = tok; const mine = p.signing = ask('nw_play', { p_token: tok }).then(d => { if (p.signing !== mine || !people.has(p.sid) || !d) return; const was = JSON.stringify(p.acc && [p.acc.shown, p.acc.crew, p.acc.traitor]); if (d.error) p.acc = null; else p.acc = { id: d.id, name: d.name, shown: RUDE.test(d.name.toLowerCase().replace(/_/g, '')) ? '' : d.name, crew: d.crew, traitor: d.traitor, friends: new Set(d.friends) }; if (p.room && was !== JSON.stringify(p.acc && [p.acc.shown, p.acc.crew, p.acc.traitor])) all(p.room, { t: 'me', id: p.id, me: pub(p) }, p); prove(p, true); send(p, { t: 'you', acc: p.acc?.name || '' }); pals(p); moved(p); }); return mine; };
function enter(p, r, me, near = 0) {
  leave(p); p.me = cleanMe(me); prove(p); p.room = r; p.busy = false; r.players.set(p.id, p); send(p, { t: 'in', room: rooms.indexOf(r), name: r.name, near, now: Date.now(), gone: [...r.gone].map(([id, [turn, until]]) => [id, turn, until]), camps: [...r.camps].map(([i, c]) => [i, ...c]), land: r.scars, event: r.event, l: [...r.players.values()].filter(q => q !== p).map(q => ({ id: q.id, me: pub(q), w: q.w, show: q.show || undefined })) }); all(r, { t: 'new', id: p.id, me: pub(p) }, p); lobby(); moved(p);
}

function unask(p, tell = true) { const q = p.asked; if (!q) return; p.asked = null; if (tell) send(q.to, { t: 'unask', id: p.id }); }
function endDuel(p, why) {
  const d = p.duel; if (!d) return; const q = d.a === p ? d.b : d.a; if (d.on) over(d, q, why); p.duel = q.duel = null; send(q, { t: 'gone', id: p.id, why });
}
function over(d, winner, why) { if (!d.on) return; d.on = false; d.won = winner; d.a.ready = d.b.ready = false; for (const p of [d.a, d.b]) send(p, { t: 'over', won: p === winner, why }); write(d, winner, why); }
// the leaderboard: duels between two accounts that were really fought. One that a phone cheated in gives nobody a win, only a mark
function write(d, w, why) {
  const l = d.a === w ? d.b : d.a, A = w.acc?.id, B = l.acc?.id; d.saved = null; if (process.env.NW_TALK) console.log('duel', why, Date.now() - d.at, JSON.stringify([w.side, l.side])); if (!GAME_KEY || !A || !B || A === B || d.pupils) return;
  if (why === 'refused') return void ask('nw_mark', { p_account: B, p_foe: A }, 3); if (Date.now() - d.at < 10000) return;
  d.saved = ask('nw_result', { p_winner: A, p_loser: B }, 3).then(r => { if (r?.counted) send(w, { t: 'score', wins: r.wins, streak: r.streak, rank: r.rank }); if (r?.counted) for (const q of people.values()) prove(q, true); return r?.duel; });
}
// a run against the waves of demons has ended (server/waves.js): true when it is on the leaderboard, which takes an account and a gang
export const runEnded = async (p, { waves, kills }) => !!GAME_KEY && !!p.acc?.crew && !!(await ask('nw_run', { p_account: p.acc.id, p_waves: waves, p_kills: kills }, 3))?.stored;
function leave(p) { const r = p.room; waves.leave(p); endDuel(p, 'left'); unask(p); for (const q of people.values()) if (q.asked?.to === p) { q.asked = null; send(q, { t: 'no', id: p.id, why: 'left' }); } if (!r) return; r.players.delete(p.id); p.show = null; p.room = null; if (!r.players.size) fresh(r); p.w = null; all(r, { t: 'bye', id: p.id }); lobby(); moved(p); }
function begin(d) { d.on = true; d.at = Date.now(); for (const p of [d.a, d.b]) { p.side = newSide(d.at); p.heard = d.at; send(p, { t: 'go' }); } }

const DO = {
  join(p, m) { const r = rooms[m.room]; if (!r) return; if (r.players.size >= CAP && !r.players.has(p.id)) { leave(p); send(p, { t: 'full' }); return send(p, list()); } enter(p, r, m.me); },
  // one button: to a friend or somebody of the crew (`to`), else to where friends are, else to the fullest server with a free place, so nobody lands in an empty world
  async play(p, m) {
    await p.signing; if (!people.has(p.sid)) return; const room = (r, more = 0) => r.players.size < CAP + more;
    if (m.to) { const q = byName(m.to); if (!q?.room || !holds(p, q)) return send(p, { t: 'away', to: String(m.to).slice(0, 16) }); if (q.room === p.room) return send(p, { t: 'near', id: q.id }); if (!room(q.room, SPARE)) return send(p, { t: 'full' }); return enter(p, q.room, m.me, q.id); }
    if (p.room) return; const mates = r => [...r.players.values()].filter(q => holds(p, q)).length, r = rooms.filter(r => room(r, mates(r) ? SPARE : 0)).sort((a, b) => mates(b) - mates(a) || b.players.size - a.players.size)[0]; if (!r) return send(p, { t: 'full' }); enter(p, r, m.me);
  },
  pals(p) { pals(p); },
  // something changed in the database: friends, or the crew. `to` is who else it concerns; their phone looks for itself what is new
  social(p, m) {
    const now = Date.now(); if (!p.acc || now - (p.told || 0) < 150) return; p.told = now; const old = p.acc.crew?.tag, crew = tag => { if (m.crew && tag) for (const q of people.values()) if (q !== p && q.acc?.crew?.tag === tag) { signIn(q); send(q, { t: 'social' }); } }; crew(old); signIn(p)?.then(() => { const tag = p.acc?.crew?.tag; if (tag !== old) crew(tag); });
    const q = m.to && byName(m.to); if (q && q !== p) { signIn(q); send(q, { t: 'social' }); }
  },
  // quick chat: only the number of a ready-made phrase
  say(p, m) { const now = Date.now(); if (!p.room || !Number.isInteger(m.i) || m.i < 0 || m.i > 40 || now - (p.said || 0) < 1000) return; p.said = now; all(p.room, { t: 'say', id: p.id, i: m.i }, p); },
  leave(p) { leave(p); send(p, list()); },
  me(p, m) { p.me = cleanMe(m.me); prove(p); if (p.room) all(p.room, { t: 'me', id: p.id, me: pub(p) }, p); },
  w(p, m) { const s = row(m.s, 14); if (!s || !p.room) return; waves.seen(p); p.w = s; p.busy = !!m.b; p.fresh = true; },
  crowd(p, m) {
    const r = p.room, ids = ids20(m.ids); if (!r || !ids) return; if (m.k !== 'out') { if (m.k === 'blow' || m.k === 'hunt') all(r, { t: 'crowd', k: m.k, id: p.id, ids }, p); return; }
    const until = Date.now() + REST, l = []; for (const id of ids) { const g = r.gone.get(id); if (g && g[1] > Date.now()) continue; const e = [(g?.[0] || 0) + 1, until + id % 7 * 9000]; r.gone.set(id, e); l.push([id, ...e]); } if (l.length) all(r, { t: 'crowd', k: 'out', l });
  },
  camp(p, m) { const r = p.room, i = m.i; if (!r || !Number.isInteger(i) || i < 0 || i > 40) return; const c = [(r.camps.get(i)?.[0] || 0) + 1, Date.now()]; r.camps.set(i, c); all(r, { t: 'camp', l: [i, ...c] }); },
  // big attacks on the land, and the whole land from the phone of the one who changed it last
  scar(p, m) {
    const r = p.room, xyz = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite); if (!r) return; if (m.k === 'land') { const L = m.land, ok = (q, n, l) => Array.isArray(q) && q.length <= n && q.every(v => Array.isArray(v) && v.length === l && v.every(Number.isFinite)); if (!ok(L?.land, 44, 8) || !ok(L.towers, 26, 2)) return; r.scars = { land: L.land, towers: L.towers }; return all(r, { t: 'scar', k: 'land', land: r.scars }, p); }
    if (m.k === 'topple') { if (Number.isInteger(m.i) && xyz(m.d)) all(r, { t: 'scar', k: 'topple', i: m.i, d: m.d }, p); return; } if (m.k !== 'fire' && m.k !== 'impact' || !xyz(m.p) || m.k === 'fire' && !xyz(m.d) || !Array.isArray(m.c) || m.c.length !== 2 || !m.c.every(c => /^#[0-9a-f]{3,6}$/i.test(c))) return;
    all(r, { t: 'scar', k: m.k, p: m.p, d: m.d, r: num(m.r, 1, 72), c: m.c, kind: word(m.kind) || 'beam', flat: !!m.flat, deep: num(m.deep, 0, 1, 0.5), quiet: !!m.quiet }, p);
  },
  // the one random event of a server: the player with the lowest number picks it
  event(p, m) {
    const r = p.room; if (!r) return; if (m.k === 'on') { const e = m.e, f = v => Number.isFinite(v) ? v : undefined; if (!e || !['meteor', 'raid', 'trader'].includes(e.type) || !Number.isFinite(e.x) || !Number.isFinite(e.z) || [...r.players.keys()].some(id => id < p.id)) return; r.event = { t: 'event', k: 'on', at: Date.now(), hits: 0, e: { type: e.type, x: num(e.x, -8000, 8000), z: num(e.z, -8000, 8000), side: f(e.side), shower: f(e.shower), place: word(e.place) || undefined, lo: f(e.lo), hi: f(e.hi), gang: f(e.gang), n: f(e.n) === undefined ? undefined : Math.round(num(e.n, 0, 9)) } }; return all(r, r.event, p); }
    if (!r.event) return; if (m.k === 'hit') { const n = Math.round(num(m.n, 1, 4)); r.event.hits += n; all(r, { t: 'event', k: 'hit', id: p.id, n }, p); if (r.event.hits >= 9) r.event = null; } else if (m.k === 'won') { r.event = null; all(r, { t: 'event', k: 'won', id: p.id }, p); }
  },
  // a fight in the open world, as the phone of the one who fights tells it: who is in it, how they move, and great moments. Everybody close enough can watch, see shows.js
  v(p, m) {
    if (!p.room) return; const send1 = o => { const s = JSON.stringify(o); for (const q of p.room.players.values()) if (q !== p && (o.k === 'on' || o.k === 'off' || near(p, q))) send(q, s); };
    if (m.k === 'on') { const c = cleanCast(m.c); if (!c) return; p.show = c; send1({ t: 'v', k: 'on', id: p.id, c }); } else if (!p.show) return; else if (m.k === 'off') { p.show = null; send1({ t: 'v', k: 'off', id: p.id }); }
    else if (m.k === 'f' && Array.isArray(m.s) && m.s.length < 6 && m.s.every(s => row(s, 20))) send1({ t: 'v', k: 'f', id: p.id, s: m.s }); else if (m.k === 'e' && row(m.e, 8)) send1({ t: 'v', k: 'e', id: p.id, e: m.e });
  },
  ask(p, m) { const q = p.room?.players.get(m.to); if (!q || q === p || p.duel || p.run) return send(p, { t: 'no', id: m.to, why: 'left' }); if (!free(q) || q.asked || [...p.room.players.values()].some(o => o.asked?.to === q)) return send(p, { t: 'no', id: q.id, why: 'busy' }); unask(p); p.asked = { to: q, place: placeOf(m), at: Date.now(), pupil: m.pupil ? cleanPupil(m.pupil) : null }; send(q, { t: 'ask', id: p.id, place: p.asked.place, pupil: p.asked.pupil || undefined }); },
  unask(p) { unask(p); },
  yes(p, m) { const q = p.room?.players.get(m.id), a = q?.asked; if (a?.to !== p || p.duel || q.duel || p.run || q.run) return send(p, { t: 'unask', id: m.id }); if (a.pupil && !m.pupil) return DO.nah(p, { id: m.id, none: 1 }); const pupils = a.pupil ? [cleanPupil(m.pupil), a.pupil] : [];      // one trained fighter against another: the players only watch, and it is not for the leaderboard
    q.asked = null; unask(p); const d = { a: q, b: p, on: false, at: Date.now(), pupils: !!a.pupil }; q.duel = p.duel = d; q.ready = p.ready = false; [[q, p], [p, q]].forEach(([o, foe], i) => send(o, { t: 'duel', id: foe.id, place: a.place, ring: ringOf(a.place), foe: pupils[i] })); },
  nah(p, m) { const q = p.room?.players.get(m.id); if (q?.asked?.to !== p) return; q.asked = null; send(q, { t: 'no', id: p.id, why: m.none ? 'none' : 'no' }); },
  // dressed and standing on the ring; also how a rematch is asked for, because the duel starts when both have said it
  ready(p) { const d = p.duel; if (!d || d.on) return; p.ready = true; const q = d.a === p ? d.b : d.a; if (q.ready) begin(d); else { d.at = Date.now(); send(q, { t: 'waits', id: p.id }); } },
  s(p, m) { const d = p.duel, s = row(m.s, 20); if (!s || !d?.on) return; p.heard = Date.now(); const v = state(p.side, s, p.heard), q = d.a === p ? d.b : d.a; send(q, { t: 's', s }); if (v.down) over(d, q, 'ko'); },
  // what this phone saw land on the other one
  hit(p, m) { const d = p.duel, s = row(m.s, 1); if (!s || !d?.on) return; const q = d.a === p ? d.b : d.a; if (landed(q.side, p.side, s[0], Date.now())) over(d, p, 'refused'); },
  // two beams locked: 1 it began, 2 the sender lost, 3 nobody won
  clash(p, m) { const d = p.duel, s = row(m.s, 1); if (s && d?.on) send(d.a === p ? d.b : d.a, { t: 'clash', s }); },
  stagger(p) { const d = p.duel; if (d?.on) send(d.a === p ? d.b : d.a, { t: 'stagger' }); },
  ko(p) { const d = p.duel; if (d?.on) over(d, d.a === p ? d.b : d.a, 'ko'); },
  // the winner eats the soul of the loser: both watch it, once a duel
  eat(p) { const d = p.duel; if (!d || d.on || d.won !== p) return; d.won = null; send(d.a === p ? d.b : d.a, { t: 'eat' }); d.saved?.then(id => { if (id) ask('nw_soul', { p_duel: id }, 3); }); },
  quit(p) { endDuel(p, 'left'); },
  waves(p, m) { waves.heard(p, m); },
  ping(p, m) { send(p, { t: 'pong', at: m.at }); },
};

function tick() {
  const now = Date.now(); beat++; waves.tick(now);
  for (const r of rooms) { const l = []; for (const p of r.players.values()) if (p.fresh) { p.fresh = false; l.push([p.id, p.duel || p.show ? 1 : 0, ...p.w]); } if (l.length) all(r, { t: 'w', l }); }
  if (beat % (HEARTBEAT / 100) === 0) heartbeat(); if (beat % 5) return;
  for (const [sid, p] of people) {
    if (!p.ws && now - p.lost > GRACE) { leave(p); people.delete(sid); moved(p); continue; }
    if (p.asked && now - p.asked.at > ASK) { const q = p.asked.to; unask(p); send(p, { t: 'no', id: q.id, why: 'quiet' }); }
    const d = p.duel; if (!d) continue; if (d.on) { if (now - p.heard > SILENT) endDuel(p, 'lost'); else if (now - d.at > ROUND) over(d, d.a.side.hp >= d.b.side.hp ? d.a : d.b, 'time'); } else if (d.a.ready !== d.b.ready && !p.ready && now - d.at > SETUP) endDuel(p, 'quiet');
  }
  if (!people.size) { clearInterval(timer); timer = null; sure = 0; getCache().delete(KEY).catch(() => {}); }
}

const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 });
const server = http.createServer(async (q, r) => { const lead = await leader().catch(e => String(e)); r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-store'); r.end(JSON.stringify({ inst, lead, servers: rooms.map(x => [x.name, x.players.size, CAP]) })); });
server.on('upgrade', (q, socket, head) => {
  let from = ''; try { from = new URL(q.headers.origin).host; } catch {} const here = q.headers['x-forwarded-host'] || q.headers.host;
  if (from !== here || people.size > 240) { socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return socket.destroy(); }
  wss.handleUpgrade(q, socket, head, ws => {
    let p = null, n = 0, since = Date.now(); const late = setTimeout(() => { if (!p) ws.close(); }, 10000);
    ws.on('error', () => {});
    const first = isLeader();
    ws.on('message', async data => {
      const now = Date.now(); if (now - since > 1000) { since = now; n = 0; } if (++n > 150) return ws.close(1008); let m; try { m = JSON.parse(data); } catch { return; } if (!m || typeof m !== 'object') return;
      if (!p) {      // the first message says who this is; someone whose line dropped carries on where they were
        if (m.t !== 'hi' || typeof m.sid !== 'string' || !/^[\w-]{16,64}$/.test(m.sid)) return ws.close(1008); clearTimeout(late); if (!(m.n >= 15) && !people.has(m.sid) && !await first) { ws.send('{"t":"else"}'); return ws.close(4002); } if (p || ws.readyState !== 1) return; const known = people.get(m.sid);
        if (known) { p = known; const old = p.ws; p.ws = ws; old?.close(4001); } else people.set(m.sid, p = { sid: m.sid, id: ++ids, acc: null, tok: null, signing: null, ws, room: null, show: null, me: null, w: null, duel: null, asked: null, busy: false, ready: false, side: newSide(now), heard: 0, lost: 0, fresh: false, held: [] });
        timer ||= setInterval(tick, 100); send(p, { t: 'hi', id: p.id, inst, back: !!known && !!p.room, duel: !!p.duel }); for (const h of p.held.splice(0)) send(p, h); if (!p.room) send(p, list()); if (m.tok && m.tok !== p.tok) signIn(p, m.tok); return;
      }
      if (p.ws === ws && Object.hasOwn(DO, m.t)) DO[m.t](p, m);
    });
    ws.on('close', () => { clearTimeout(late); if (p && p.ws === ws) { p.ws = null; p.lost = Date.now(); } });
  });
});
export default server;
