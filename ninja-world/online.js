// Playing online: finding a server, the other players in the world, challenges, and the line a duel runs over. The servers are in api/online.js.
//   const online = makeOnline(G, enter);     // enter(): goes from the home screen into the world
//   online.step(dt)                          // every frame in the world; draws the others near the player
//   online.players()                         // everyone else on this server, for the small map
// Names and outfits come from other people's phones: names are only ever set as text, and an outfit that cannot be built becomes the default one.
import { shownAs } from './honors.js';
import { readBrands } from './brands.js';
import { readFuses } from './fuse.js';
import { wearCrown } from './kings.js';
import { addOwn } from './clans.js';
import { cleanCodes, cleanMixes } from './own-name.js';
import * as THREE from 'three';
import { loadNinja, FORMS } from './ninja-fighter.js';
import { statsFor } from './ninja-forms.js';
import { defaultOutfit } from './ninja-wardrobe.js';
import { WEAPONS, TOOLS } from './ninja-weapons.js';
import { Arms } from './ninja-arms.js';
import { packFusion, readFusion } from './fusion.js';
import { pack, unpack } from './skills.js';
import { WORTH } from './train.js';
import { PURSE } from './armory.js';
import { open, shut } from './duel.js';
import { bodyLook } from './lineage.js';
import { readKin } from './race-fight.js';
import { FINAL } from './final.js';
import { isRaceId, raceOf, readId, RACES } from './races.js';
import { makeShows } from './shows.js';
import { makeWaves } from './waves.js';
import { DOJO } from './grounds.js';
import { Beast, beastLook, loadBeast, beastReady } from './beasts.js';
import { BeastFX } from './beast-fx.js';
import { clipOf } from './beast-moves.js';
import { formWith } from './soul.js';
import { readScars, scarred } from './horror-body.js';
import { makeSocial } from './social.js';
import { teach } from './poses.js';
import { readBond } from './bond.js';
import { hue } from './ninja-techfx.js';
import { flat } from './skills.js';
const $ = id => document.getElementById(id), REFRESH = 120000, clamp = THREE.MathUtils.clamp, r2 = v => Math.round(v * 100) / 100;
const WHY = { busy: n => `${n} is busy`, no: n => `${n} said not now`, left: n => `${n} left`, quiet: n => `${n} did not answer`, none: n => `${n} has no fighter yet` };
const weaponOf = id => WEAPONS.some(w => w.id === id) ? id : 'fists', toolOf = id => TOOLS.find(t => t.id === id) || null, formOf = level => FORMS[clamp(Math.round(level) || 1, 1, FORMS.length) - 1];

// stage 5 on the line means the player hides their race
const bodyOf = me => me.kin && bodyLook({ ...me.kin, bare: me.kin.stage > 4 });
// the weapon somebody is bound to, in the colour of their own power
const tieOf = me => me.bond && { ...me.bond, hue: hue(FORMS[me.level - 1]?.element)[0] };
const stepsOf = me => id => +(me.forged || '')[WEAPONS.findIndex(w => w.id === id)] || 0;

const titleOf = o => { const h = shownAs(o.me.outfit); return h && Object.assign(document.createElement('i'), { className: 'honor', textContent: h.id === 'ten' && o.me.outfit.regal?.place ? `World number ${o.me.outfit.regal.place}` : h.title, style: `--g:${h.glow}` }); };
export function makeOnline(G, enter) {
  const { hero, sound, view, touch } = G, sid = [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(16).padStart(2, '0')).join(''), others = new Map(), MAX = touch ? 3 : 6;
  let ws = null, next = null, own = 0, trying = '', flyTo = 0, flyT = 0, scored = null, born = 0, fails = 0, want = false, room = -1, going = -1, name = '', since = 0, check = 0, told = '', asking = null, asked = null, duel = null, closest = null, drawn = 0, wait = 0;
  const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }, joined = () => room >= 0, el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, inWorld = () => document.body.classList.contains('world');
  const me = () => ({ name: G.maker.name, level: G.level, weapon: G.armory.weapon.id, tool: G.armory.tool?.id || null, ranks: pack(G.skills.ranks()), pose: G.poses.id, kin: G.kin.line(), forged: G.armory.forged, brand: G.brands?.line || '', fuse: G.fuses?.line || '', crown: G.kings?.line || '', own: G.own?.codes || [], mixes: G.mixes?.line || [], bond: G.bond.line, life: G.armory.life.stage, fusion: packFusion(G.fusion.power), scars: G.horror?.line || '', build: G.build?.line || '', turf: G.pupils?.turf?.line || '', outfit: G.maker.outfit });

  // ---------- the line. A server closes every line after five minutes, so a fresh one takes over before that, between duels
  const connect = (n = 0) => {
    want = true; if (next) return; const w = next = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/online`), again = (k, ms) => { if (next === w) next = null; clearTimeout(wait); wait = setTimeout(() => { if (want && !next && (k || !ws)) connect(k); }, ms); }; let up = false, over = false;
    const late = setTimeout(() => w.close(), 8000);
    w.onopen = () => w.send(JSON.stringify({ t: 'hi', sid, n, tok: G.account?.session()?.token }));
    w.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; } if (up) { if (w === ws) hear(m); return; }
      if (m.t === 'else') { over = true; clearTimeout(late); w.close(); again(n + 1, 150 + Math.random() * 300); return; }      // the players are on another copy of the server
      if (m.t !== 'hi') return; up = true; own = m.id; clearTimeout(late); const old = ws; ws = w; next = null; born = Date.now(); fails = 0; if (old && old !== w) old.close();
      if (!m.back && joined()) { waves.lost(); going = room; room = -1; shows.clear(); others.forEach(drop); others.clear(); if (duel) lose(); } if (duel && !m.duel) lose(); if (duel?.up && !duel.done && G.duel.fight.hero.dead) send({ t: 'ko' }); if (!joined()) { if (going >= 0) { trying = 'join'; send({ t: 'join', room: going, me: me() }); } else if (trying) play(trying === 'play' ? '' : trying); } paint();
    };
    w.onclose = () => { clearTimeout(late); if (over) return; if (w === ws) { ws = null; if (want) again(0, 300); return; } if (up || !want) { if (next === w) next = null; return; } if (++fails > 5 && !ws) return giveUp(); again(0, 500 * fails); };
  };
  const hangUp = () => { want = false; clearTimeout(wait); const a = ws, b = next; ws = next = null; a?.close(); b?.close(); };
  const giveUp = () => { const was = joined(); hangUp(); next = null; fails = 0; clear(); if (duel) lose(); if (was || trying) G.busy(was ? 'Lost the server' : 'The servers did not answer. Check your connection.', 4); trying = ''; rush = false; paint(); };
  const clear = () => { waves.clear(); if ($('spot').open) shut($('spot')); shows.clear(); if (live) { live = false; for (const k of ['crowd', 'camps', 'events', 'scars']) G.explore[k].server(null); } others.forEach(drop); others.clear(); room = going = -1; asking = null; flyTo = 0; social.hush(); if (asked) { asked = null; shut($('asked')); } };
  const quit = () => { if (duel) endDuel(); if (joined()) send({ t: 'leave' }); clear(); if (want) hangUp(); told = trying = ''; paint(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && want && !ws && !next) connect(); });

  // the world itself: its fighters, camps, craters and events are the same for everybody on a server. The player's own come back when they leave
  let live = false, ahead = 0; const share = m => { ahead = m.now - Date.now(); const X = G.explore, now = () => Date.now() + ahead, to = t => x => send({ t, ...x }); X.events.server({ now, host: () => ![...others.keys()].some(id => id < own), spots: () => [X.pos, ...[...others.values()].filter(o => o.there).map(o => o.pos)], send: to('event') }); X.crowd.server({ now, gone: m.gone || [], send: to('crowd') }); X.camps.server({ l: (m.camps || []).map(([i, n, at]) => [i, n, at - ahead]), send: i => send({ t: 'camp', i }) }); X.scars.server({ land: m.land, send: to('scar') }); return true; };

  const social = makeSocial(G, { send: m => send(m), joined: () => joined(), paint: () => paint(), stale() { listed = ''; }, jump: (n, id) => jump(n, id), has: id => others.has(id), get: id => others.get(id), ids: () => [...others.keys()] });

  // ---------- what the server says
  // the races players made are learned first, so that everything after it knows them
  const read = m => { for (const c of cleanCodes(m?.own)) addOwn(c); return readMe(m); }, readMe = m => ({ name: String(m?.name || 'Ninja'), acc: /^\w{3,16}$/.test(m?.acc) ? m.acc : '', crew: m?.crew && typeof m.crew === 'object' ? m.crew : null, traitor: !!m?.traitor, level: clamp(Math.round(+m?.level) || 1, 1, 300), weapon: weaponOf(m?.weapon), tool: toolOf(m?.tool)?.id || null, ranks: unpack(m?.ranks), pose: String(m?.pose || ''), forged: /^[0-3]{10,16}$/.test(m?.forged) ? m.forged : '', brand: /^[0-9a]{11}$/.test(m?.brand) ? m.brand : '', fuse: /^[0-9a-z]{22}$/.test(m?.fuse) ? m.fuse : '', crown: /^\d{1,3}$/.test(m?.crown) ? +m.crown : -1, bond: readBond(m?.bond), kin: readKin(m?.kin), life: clamp(Math.round(+m?.life) || 1, 1, 5), fusion: readFusion(m?.fusion), scars: readScars(m?.scars), mixes: Object.fromEntries(cleanMixes(m?.mixes).map(s => s.split('|')).map(([n, name]) => [`m${n}`, name])), turf: /^[0-5]{1,6}$/.test(m?.turf) ? [...m.turf].map(Number) : [], outfit: m?.outfit || null });
  const add = (id, m, w) => { const o = { id, me: read(m), pos: new THREE.Vector3(), goal: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, lean: 0, heard: 0, there: false, far: 1e9, key: '' }; o.key = JSON.stringify(o.me.outfit); return Object.assign(others.get(id) || (others.set(id, o), o), { me: o.me, key: o.key }), w && place(id, w), others.get(id); };
  const place = (id, w) => {
    const o = others.get(id); if (!o || !Array.isArray(w) || ![0, 1, 2, 3, 4, 5, 7, 8].every(i => Number.isFinite(w[i]))) return; const now = performance.now() / 1000, dt = clamp(now - o.heard, 0.05, 1); o.vel.set(w[0], w[1], w[2]).sub(o.goal).divideScalar(dt).clampLength(0, 330); o.goal.set(clamp(w[0], -8000, 8000), clamp(w[1], -50, 3000), clamp(w[2], -8000, 8000)); if (!o.there || now - o.heard > 2) o.vel.set(0, 0, 0); if (!o.there || o.pos.distanceTo(o.goal) > 500) o.pos.copy(o.goal); o.there = true; o.heard = now; o.goalYaw = w[3]; o.goalLean = clamp(w[4], -2, 2); o.count = w[5]; o.move = String(w[6]); o.pace = clamp(w[7], 0.3, 3); o.form = isRaceId(w[8]) || w[8] === FINAL && o.me.kin?.dna ? w[8] : Math.round(clamp(w[8], 0, 300)); o.big = w[10] > 0 && isRaceId(o.form) ? clamp(w[10], 50, 120) : 0; o.clip = String(w[9] || ''); o.ray = o.big && [11, 12, 13].every(i => Number.isFinite(w[i])) && w[13] !== undefined ? [w[11], w[12], w[13]] : null;
  };
  const nameOf = id => others.get(id)?.me.name || 'They';
  const HEAR = {
    ...social.hear,
    rooms() { paint(); },
    full() { const was = trying; trying = ''; going = -1; if (was === 'join') return play(); rush = false; G.busy(was && was !== 'play' ? 'That server is full' : 'Every server is full. Try again soon.', 3); if (!joined() && !$('net').open) hangUp(); paint(); },
    away(m) { trying = ''; rush = false; G.busy(`${m.to} is not on a server now`, 3); if (!joined() && !$('net').open) hangUp(); },
    near(m) { trying = ''; flyTo = m.id; flyT = 0; },
    score(m) { scored = m; if (duel?.shown && $('menu').open) { $('mp').hidden = false; $('mp').append(` ${scoreText()}`); } },
    in(m) { if (joined()) clear(); trying = ''; flyTo = m.near || 0; flyT = 0; $('msg').textContent = ''; room = going = m.room; name = m.name; live = share(m); for (const p of m.l) { add(p.id, p.me, p.w); if (p.show) shows.hear({ k: 'on', id: p.id, c: p.show }); } if (m.event) G.explore.events.told(m.event); told = JSON.stringify(me()); sound.play('appear'); if ($('net').open) shut($('net')); paint(); if (!inWorld()) enter(); else G.explore.banner(name, ''); send({ t: 'waves', k: 'look' }); if (rush) { rush = false; setTimeout(() => waves.lobby(), 700); } },
    new(m) { const o = add(m.id, m.me); if (inWorld() && !duel) G.explore.banner(o.me.name, `${shownAs(o.me.outfit)?.title || ''} joined`.trim()); paint(); },
    me(m) { if (others.has(m.id)) { add(m.id, m.me); paint(); } },
    bye(m) { shows.hear({ k: 'off', id: m.id }); const o = others.get(m.id); if (o) drop(o); others.delete(m.id); paint(); },
    w(m) { for (const [id, busy, ...w] of m.l) if (others.has(id)) { place(id, w); others.get(id).busy = !!busy; } },
    camp(m) { G.explore.camps.told([m.l[0], m.l[1], m.l[2] - ahead]); },
    scar(m) { G.explore.scars.told(m); },
    event(m) { G.explore.events.told(m, m.id); },
    crowd(m) { G.explore.crowd.told(m, m.id); },
    v(m) { if (others.has(m.id)) shows.hear(m); },
    ask(m) { const o = others.get(m.id); if (!o || duel || asked || waves.on || G.duel?.on || !G.rival || !inWorld() || G.explore.market.on) return send({ t: 'nah', id: m.id }); if (m.pupil && !G.pupils.best) return send({ t: 'nah', id: m.id, none: 1 }); asked = o; mine = m.pupil ? G.pupils.best : null; G.pupils.pickers(askWho, false, mine, p => { mine = p; }); askWho.hidden = !m.pupil; for (const d of ['net', 'spot', 'all']) if ($(d).open) shut($(d)); $('shut').click(); $('askname').textContent = m.pupil ? `${o.me.name} sends ${String(m.pupil.name).slice(0, 16)} to fight` : `${o.me.name} wants to duel`; $('asksub').textContent = [m.pupil ? rank({ me: read(m.pupil) }) : rank(o), G.explore.grounds.name(m.place)].filter(Boolean).join('. '); open($('asked')); sound.play('gong'); },
    unask(m) { if (asked?.id !== m.id) return; asked = null; shut($('asked')); },
    no(m) { if (asking !== m.id) return; asking = null; G.busy((WHY[m.why] || WHY.busy)(nameOf(m.id)), 2.5); paint(); },
    duel(m) { prepare(m).catch(e => { console.error(e); send({ t: 'quit' }); duel = null; G.busy('The duel could not start', 3); }); },
    waits() { if (duel?.done) G.duel.note(`${duel.foe.name} wants to fight again.`); },
    go() { if (duel) begin(); },
    s(m) { if (duel) G.duel.fight.hear(m.s); },
    clash(m) { if (duel) G.duel.fight.clash(+m.s?.[0]); },
    eat() { if (duel?.shown) G.duel.devoured(); },
    stagger() { if (duel) G.duel.fight.thrown('stagger'); },
    over(m) { if (!duel) return; if (m.why === 'refused') { duel.foe.worth.fill(0); duel.foe.purse.fill(0); } duel.done = true; duel.why = m.why; if (m.why !== 'ko' && m.why !== 'time' && performance.now() - duel.at < 10000) { duel.foe.worth.fill(0); duel.foe.purse.fill(0); } const go = () => G.duel.fight.finish(!!m.won); if (duel.up) go(); else duel.late = go; },
    gone() { if (!duel) return; if (!duel.shown) { const n = duel.o.me.name; duel = null; G.busy(`${n} left`, 2.5); return; } duel.gone = true; G.duel.gone(leftWord(duel)); },
    waves(m) { waves.hear(m); },
    else() { if (!duel && !next) connect(1); },
  };
  const hear = m => { if (Object.hasOwn(HEAR, m.t)) HEAR[m.t](m); };

  // ---------- duels
  const look = async outfit => { const W = await G.maker.load(); try { return W.build({ ...defaultOutfit(), ...(outfit || {}) }); } catch (e) { console.error(e); return W.build(defaultOutfit()); } };
  const paletteOf = (o, level) => { const d = defaultOutfit(), hex = v => /^#[0-9a-f]{3,8}$/i.test(v) ? v : '#ffffff', f = o || d; return { cloth: [0, 1, 2].map(i => hex(f.colors?.[i] ?? d.colors[i])), hair: [hex(f.hairRoot ?? d.hairRoot), hex(f.hairTip ?? d.hairTip)], glow: formOf(level).glow[0] }; };
  const prepare = async m => {
    asking = asked = null; $('msg').textContent = ''; for (const d of ['net', 'asked', 'spot', 'all']) if ($(d).open) shut($(d)); $('shut').click(); G.explore.market.close(); const o = others.get(m.id); if (!o || !G.rival || !inWorld()) return send({ t: 'quit' }); const Y = G.explore.grounds, place = Y.valid(m.place) ? m.place : [0, 0, 0]; G.busy(`Duel with ${o.me.name}. ${Y.name(place)}`);
    const d = duel = { id: m.id, o, place, up: false, shown: false, done: false, foe: {} }; d.who = m.foe ? read(m.foe) : o.me; d.mine = m.foe ? mine || G.pupils.best : null; if (m.foe) d.who.ranks = flat(1 + Math.floor((formOf(d.who.level).rank - 1) / 6)); const L = await look(d.who.outfit); if (duel !== d) return; d.look = L; L.src = ['@', o.id]; if (JSON.stringify(me()) !== told) tell(); send({ t: 'ready' });
  };
  const begin = () => {
    const d = duel, o = { id: d.o.id, me: d.who }, f = formOf(o.me.level), pupil = d.mine; scored = null; d.up = d.done = d.gone = false; d.late = null; d.why = ''; d.at = performance.now();
    d.foe = Object.assign(d.foe, { name: o.me.name, palette: paletteOf(o.me.outfit, o.me.level), level: f.level, difficulty: 1, worth: pupil ? [40, 40, 40] : [...WORTH.practice], purse: pupil ? [15, 15, 15] : [...PURSE.practice], ...(pupil ? { sent: true, me: G.pupils.actor(pupil), headline: `${G.pupils.whoIs(pupil).name} lost` } : {}), weapon: weaponOf(o.me.weapon), tool: o.me.tool, net: { id: o.id, pose: o.me.pose, steps: stepsOf(o.me), brand: readBrands(o.me.brand), fuse: readFuses(o.me.fuse), mixes: o.me.mixes, crown: o.me.crown, bond: tieOf(o.me), life: o.me.life, fusion: o.me.fusion, stats: statsFor(f.element, G.training.might(f.rank, f.element)), ranks: o.me.ranks, kin: o.me.kin, scars: o.me.scars, build: o.me.build, body: bodyOf(o.me), weapon: weaponOf, tool: toolOf, send: (t, s) => send(s ? { t, s } : { t }) },
      onEnd: won => { const n = d.foe.name; if (d.why === 'refused') return 'This duel did not count.'; if (pupil) { won ? pupil.won++ : pupil.lost++; return performance.now() - d.at < 10000 ? '' : G.pupils.pay(pupil, won ? 260 : 120, won ? 22 : 11); } if (won && scored) return scoreText(); return d.why === 'time' ? 'Time is up.' : d.why === 'ko' ? '' : won ? `${n} left the duel.` : 'You lost the connection.'; }, onAgain() { if (JSON.stringify(me()) !== told) tell(); send({ t: 'ready' }); }, onLeave() { if (duel === d) { duel = null; send({ t: 'quit' }); } G.explore.grounds.close(); if (pupil) G.pupils.shed(hero); G.rival.dress(null); G.rival.evolve(null); paint(); } });
    const go = () => { if (duel !== d) return; $('msg').textContent = ''; if (!d.shown) { d.shown = true; for (const x of others.values()) hide(x); G.rival.dress(d.look); if (pupil) G.pupils.wear(hero, pupil); G.explore.versus(G.explore.grounds.open(d.place), d.foe); } else G.explore.versus(G.explore.dueling, d.foe); d.up = true; d.late?.(); if (d.gone) G.duel.gone(leftWord(d)); };
    G.motion.wipe(go);
  };
  const scoreText = () => scored ? [scored.streak > 1 && `Win streak ${scored.streak}.`, `World rank ${scored.rank}.`].filter(Boolean).join(' ') : '';
  const leftWord = d => /ko|time/.test(d.why) ? `${d.foe.name} left.` : '';      // otherwise the result has said it
  const endDuel = () => { const d = duel; if (!d) return; if (d.shown) G.duel.leave(); if (duel === d) { duel = null; send({ t: 'quit' }); $('msg').textContent = ''; } };
  // the line was gone for too long and the server ended the duel
  const lose = () => { const d = duel; if (!d) return; if (d.shown && d.up && !d.done) { d.done = true; d.why = 'lost'; G.duel.fight.finish(false); } d.gone = true; if (d.shown) G.duel.gone(''); else { duel = null; $('msg').textContent = ''; } };
  // a challenge: first where to fight, right here, at a random place or in the closest dojo, then it goes out
  // `mine`: the pupil who goes instead of the player, on both sides or on none
  let mine = null; const askWho = el('div', { className: 'pickers', hidden: true }), spotWho = el('div', { className: 'pickers', hidden: true }); $('asksub').after(askWho); $('spotrow').before(spotWho);
  let target = null, spots = {}, rush = false; const busySpots = () => [...others.values()].filter(o => o.busy && o.there).map(o => o.goal).concat([...shows.list.values()].map(s => s.c.ring));
  const challenge = o => {
    if (!o || duel || waves.on || !joined() || !G.rival) return; const Y = G.explore.grounds, p = G.explore.pos, busy = busySpots(); target = o.id; spots = { here: Y.here(p, busy), wild: null, dojo: Y.dojo(p, busy) }; if ($('net').open) shut($('net'));
    $('spothead').textContent = `Duel ${o.me.name}`; $('spothere').lastElementChild.textContent = Y.name(spots.here); $('spotdojo').lastElementChild.textContent = Y.name(spots.dojo); $('spotdojo').hidden = spots.here[0] === DOJO; mine = null; G.pupils.pickers(spotWho, true, null, p => { mine = p; }); open($('spot'));
  };
  const ask = kind => {
    const o = others.get(target), Y = G.explore.grounds; if ($('spot').open) shut($('spot')); if (duel || !joined()) return; if (!o) return G.busy('They left', 2.5); if (asking) send({ t: 'unask' }); asking = o.id; send({ t: 'ask', to: o.id, place: spots[kind] || Y.wild(busySpots()), ...(mine ? { pupil: G.pupils.card(mine) } : {}) }); sound.play('dash'); G.busy(`Waiting for ${o.me.name}`, 21); paint();
  };
  for (const k of ['here', 'wild', 'dojo']) $('spot' + k).onclick = () => ask(k); $('spotno').onclick = () => shut($('spot'));
  $('askyes').onclick = () => { if (!asked) return; send({ t: 'yes', id: asked.id, ...(mine ? { pupil: G.pupils.card(mine) } : {}) }); G.busy(`Duel with ${asked.me.name}`, 8); asked = null; shut($('asked')); }; $('askno').onclick = () => shut($('asked'));
  $('asked').addEventListener('close', () => { if (asked) { send({ t: 'nah', id: asked.id }); asked = null; } });

  // ---------- one button to play: the server picks the best place (api/online.js). `to` is a friend to go to
  const play = (to = '') => { if (duel || waves.on) return; trying = to || 'play'; if (ws) send({ t: 'play', me: me(), ...(to ? { to } : {}) }); else connect(); };
  const start = () => { if (!G.power) return $('gift').click(); if (trying || joined()) return; G.busy('Finding players', 9); play(); };
  const jump = (name, id) => { if (!G.power) { shut($('net')); return $('gift').click(); } if (duel || waves.on) return; shut($('net')); if (others.has(id)) { flyTo = id; flyT = 1; return; } G.busy('On the way', 6); play(name); };

  // ---------- the players on this server
  const rank = o => { const f = formOf(o.me.level); return `${raceOf(o.me.kin?.race)?.name || ''} ${f.element} level ${f.rank}`.trim(); };
  let listed = ''; const paint = () => {
    const n = others.size; $('wnet').textContent = joined() ? `Players ${n + 1}` : 'Online'; if (!$('net').open) return; $('netwaves').hidden = !joined() || social.tab !== 'players'; if (social.tab !== 'players') return social.paint(); if (!joined()) return;
    $('netsay').textContent = n ? name : `${name}. Nobody else is here yet.`;
    const L = [...others.values()].map(o => [o.id, o.me.name, `${rank(o)}${o.there ? `, ${Math.max(10, Math.round(G.explore.pos.distanceTo(o.goal) / 10) * 10)} m` : ''}`, o.busy, asking === o.id, o.me.crew, o.me.traitor]), key = JSON.stringify([room, L, social.state()]); if (key === listed) return; listed = key;
    $('netlist').replaceChildren(...L.map(([id, who, sub, busy, wait, crew, bad]) => el('div', { className: 'netrow' }, social.badge(crew), social.traitor(bad), el('b', { textContent: who }), el('span', { textContent: busy ? 'Fighting' : sub }), ...social.buttons(others.get(id)), el('button', { textContent: 'Fly to', disabled: !others.get(id).there, onclick: () => { const o = others.get(id); if (!o) return; shut($('net')); G.motion.wipe(() => G.explore.join(o.goal)); } }), el('button', { textContent: wait ? 'Asked' : 'Duel', className: 'go', disabled: busy || wait, onclick: () => challenge(others.get(id)) }))));
  };
  const lobby = tab => { if (!want) connect(); social.open(tab); };
  $('wnet').onclick = () => joined() ? lobby('players') : start(); $('online').onclick = start; $('hwaves').onclick = () => { if (!G.power) return $('gift').click(); if (joined()) return waves.lobby(); rush = true; start(); }; $('hfriends').onclick = () => lobby('friends'); $('netclose').onclick = () => shut($('net'));
  $('net').addEventListener('close', () => { if (!joined() && going < 0 && !trying) hangUp(); }); $('meet').onclick = () => challenge(closest);
  const tell = () => { told = JSON.stringify(me()); send({ t: 'me', me: me() }); };

  // ---------- the others in the world: the nearest ones as full ninjas, everyone in sight with their name
  const pool = [], tags = $('tags'), v = new THREE.Vector3(); let making = false;
  const hide = o => { if (o.body) { o.body.n.emote.stop(); o.body.n.show(false); o.body.o = null; o.body = null; } }, drop = o => { hide(o); unbeast(o); G.explore?.stride.gone(o); o.tag?.remove(); o.tag = null; };
  const bodyFor = o => {
    let b = pool.find(b => !b.o && b.key === o.key) || pool.find(b => !b.o); if (!b) { if (pool.length >= MAX || making) return; making = true; loadNinja(null, { from: hero, moves: hero }).then(n => { n.show(false); G.stage.scene.add(n.object); new Arms(n, G.stage.scene); teach(n, sound); n.travel = false; pool.push({ n, o: null, key: null, busy: false }); }).catch(console.error).finally(() => { making = false; }); return; }
    if (b.busy) return; b.o = o; o.body = b; o.seen = -1; b.n.object.position.copy(o.pos).sub(G.explore.base); if (b.key === o.key) return dressed(b); b.busy = true; const key = o.key; look(o.me.outfit).then(L => { b.n.dress(L); b.n.repaint(paletteOf(o.me.outfit, o.me.level)); b.key = key; b.kin = null; if (b.o) dressed(b); }).catch(console.error).finally(() => { b.busy = false; });
  };
  const dressed = b => { b.n.show(true); b.n.aura.dim = 0.6; };
  const shows = makeShows(G, { others, send, look, bodyOf, paletteOf, stepsOf, tieOf, mine: () => own }), waves = makeWaves(G, { send, others, shows, nameOf, mine: () => own, joined, spots: () => busySpots() });
  // somebody who has turned into the giant beast of their race: it does what they do
  let giants = null; const MOUTH = [0, 1.5, 1], AIM = new THREE.Vector3(), unbeast = o => { if (!o.beast) return; if (o.jet) giants.end(o.jet); o.jet = null; o.beast.dispose(); o.beast = null; };
  const roam = (o, dt) => {
    if (!o.big || o.far > 4000 || shows.of(o.id)) return unbeast(o); const race = RACES[readId(o.form).race].id; giants ||= new BeastFX(G.explore.scene, G.calm); if (!o.beast) { if (!beastReady(race)) { if (!(o.askBeast > performance.now())) { o.askBeast = performance.now() + 8000; loadBeast(race).catch(() => {}); } return; } const f = formWith(o.form, null); o.beast = new Beast(race, beastLook(f), o.big / 2); o.glow = f.glow; o.grow = 0; o.clipWas = ''; G.explore.scene.add(o.beast.object); if (o.far < 2000) { giants.wave(o.pos.clone(), 2 * o.big, o.glow, 1.3); giants.burst(o.pos.clone().setY(o.pos.y + 0.5 * o.big), o.big, o.glow, 0.6); sound.play('roar', { level: 300 * (1 - o.far / 2000) }); } }
    const b = o.beast; o.grow = Math.min(1, o.grow + dt / 0.75); b.object.scale.setScalar(o.big / 2 * (0.06 + 0.94 * o.grow * o.grow * (3 - 2 * o.grow))); b.object.position.copy(o.pos); b.object.rotation.set(0, o.yaw, 0, 'YXZ'); b.move.air = o.pos.y - Math.max(0, G.explore.world.heightAt(o.pos.x, o.pos.z)) > 0.25 * o.big; b.go(Math.hypot(o.vel.x, o.vel.z) / o.big, 0); if (o.clip !== o.clipWas) { o.clipWas = o.clip; if (/^[a-zA-Z]{2,12}$/.test(o.clip) && clipOf(b.info.plan, o.clip)) { b.play(o.clip); if (o.far < 900) sound.play('bigswing'); } } b.update(dt);
    if (o.ray) { (o.end ||= new THREE.Vector3(...o.ray)).lerp(AIM.set(...o.ray), 1 - Math.exp(-dt * 12)); if (!o.jet) { o.jet = giants.beam(q => { b.spot('head', b.info.mouth || MOUTH, q); return q; }, q => q.copy(o.end), 0.15 * o.big, o.glow, 6); sound.play('beam'); } } else if (o.jet) { giants.end(o.jet); o.jet = o.end = null; }
  };
  const draw = (dt, base, cam) => {
    cam.updateMatrixWorld();
    const L = [...others.values()].filter(o => o.there); for (const o of L) { const age = performance.now() / 1000 - o.heard; if (age < 0.4) o.goal.addScaledVector(o.vel, dt); o.pos.lerp(o.goal, 1 - Math.exp(-dt * 9)); o.yaw += Math.atan2(Math.sin(o.goalYaw - o.yaw), Math.cos(o.goalYaw - o.yaw)) * (1 - Math.exp(-dt * 10)); o.lean += (o.goalLean - o.lean) * (1 - Math.exp(-dt * 8)); o.far = o.pos.distanceTo(G.explore.pos); }
    for (const o of L) { roam(o, dt); o.out = !shows.of(o.id) && G.explore.stride.other(o, dt); } giants?.step(dt); L.sort((a, b) => a.far - b.far); drawn++; closest = !duel && !waves.on && !asking && L[0] && L[0].far < 40 && !L[0].busy ? L[0] : null;
    if (G.story?.on) { closest = null; for (const o of L) { hide(o); unbeast(o); G.explore.stride.gone(o); if (o.tag) o.tag.hidden = true; } return; } L.forEach((o, i) => { const near = i < MAX && o.far < 300 && !shows.of(o.id); if (!near) hide(o); }); L.forEach((o, i) => {
      if (shows.of(o.id)) { if (o.tag) o.tag.hidden = true; return; } if (i < MAX && o.far < 300 && !o.body) bodyFor(o); const b = o.body; if (b && b.key === o.key && !b.busy) {
        const n = b.n; n.object.position.copy(o.pos).sub(base); n.object.rotation.set(o.lean, o.yaw, 0, 'YXZ'); n.arms.steps = stepsOf(o.me); n.arms.brandOf = readBrands(o.me.brand); n.arms.fuseOf = readFuses(o.me.fuse); wearCrown(n, o.me.crown); n.arms.bond = () => tieOf(o.me); { const k = JSON.stringify([o.me.kin, o.me.scars]); if (b.kin !== k) { b.kin = k; n.evolve(bodyOf(o.me)); scarred(n, o.me.scars); } } n.arms.stages = () => o.me.life; if (n.arms.id !== o.me.weapon || n.arms.step !== n.arms.steps(n.arms.id)) n.arms.equip(o.me.weapon, { quiet: true }); if (o.form && n.form?.level !== o.form && n.into !== o.form) { n.onStage = s => { if (s === 'burst' && o.far < 200) sound.play('burst', { level: 200 * (1 - o.far / 200) }); }; n.transform(o.form, { instant: o.move !== 'PowerUp' }); } else if (!o.form && n.form) n.powerDown();
        if (o.count !== o.seen) { o.seen = o.count; const m = n.moves[o.move]; if (m && !m.phase) { n.rest = m.loop ? o.move : 'Idle'; n.play(o.move); } } n.speed = o.pace; n.show(!o.beast && !o.out); n.travel = false; n.emote.near = clamp(1 - o.far / 70, 0, 1); n.update(dt); n.object.position.copy(o.pos).sub(base); if (n.arms.chain) n.arms.chain.root.position.copy(n.object.position);
      } else if (b && b.key !== o.key && !b.busy) hide(o);
      // the name over their head
      if (!o.tag) { o.tag = el('div', { className: 'nametag soft' }, el('b'), el('span')); tags.append(o.tag); } v.copy(o.pos).y += 2.7 + Math.min(6, o.far * 0.012); v.project(cam); const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && o.far < 2500; o.tag.hidden = !on; if (!on) return;
      { const k = JSON.stringify([o.me.crew, o.me.traitor, o.me.name, o.key]); if (o.tag.dataset.k !== k) { o.tag.dataset.k = k; o.tag.querySelector('b').replaceChildren(...[social.badge(o.me.crew), social.traitor(o.me.traitor), o.me.name, titleOf(o)].filter(Boolean)); } } social.bubble(o, dt); const d = o.far > 60 ? `${Math.round(o.far / 10) * 10} m` : ''; if (o.tag.lastChild.textContent !== d) o.tag.lastChild.textContent = d; o.tag.style.transform = `translate(${((v.x + 1) / 2 * view.w - view.left).toFixed(1)}px,${((1 - v.y) / 2 * view.h).toFixed(1)}px) translate(-50%,-100%)`;
    });
  };

  return {
    badge: c => social.badge(c),
    social, play, jump, shows, waves, draw(renderer, camera) { if (joined()) shows.draw(renderer, camera); }, quit, challenge, lobby, players: () => joined() ? [...others.values()].filter(o => o.there) : [], get joined() { return joined(); }, get dueling() { return !!duel; }, get closest() { return closest; }, get bodies() { return pool.filter(b => b.o).length; }, others,
    step(dt, base, cam, busy) {
      document.body.classList.toggle('online', joined());
      if (!joined()) { $('meet').hidden = true; return; } social.step(dt); if (flyTo && !duel && (flyT += dt) > 0.7) { const o = others.get(flyTo); if (o?.there) { flyTo = 0; G.motion.wipe(() => { if (joined()) G.explore.join(o.goal); }); } else if (flyT > 8) flyTo = 0; } shows.report(dt); shows.step(dt, cam); waves.step(dt); if (!duel?.shown) draw(dt, base, cam); const c = closest; $('meet').hidden = !c; if (c && $('meet').textContent !== `Duel ${c.me.name}`) $('meet').textContent = `Duel ${c.me.name}`;
      if ((since += dt) > 0.12) { since = 0; const p = G.explore.pos, r = hero.object.rotation, s = [r2(p.x), r2(p.y), r2(p.z), r2(Math.atan2(Math.sin(r.y), Math.cos(r.y))), r2(r.x), hero.starts, hero.transforming ? 'PowerUp' : hero.current, r2(hero.speed < 0.1 ? 1 : hero.speed), hero.form?.level || 0], B = G.explore.beast, _ = B.on && B.beast && (s[3] = r2(Math.atan2(Math.sin(B.facing), Math.cos(B.facing))), s.push(B.beast.move.name || '', Math.round(B.height)), B.ray && s.push(...B.ray)), _2 = !(B.on && B.beast) && G.explore.stride.tag && s.push(G.explore.stride.tag), m = JSON.stringify({ t: 'w', s, b: busy ? 1 : 0 }); if (m !== this.last || (this.still = (this.still || 0) + 1) > 8) { this.last = m; this.still = 0; if (ws?.readyState === 1) ws.send(m); } }
      if ((check += dt) > 1) { check = 0; if (!duel && JSON.stringify(me()) !== told) tell(); if ($('net').open) paint(); if (!duel && !asking && !asked && ws && !next && Date.now() - born > REFRESH) connect(); }
    },
  };
}
