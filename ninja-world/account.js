// Online accounts: sign up, log in, and one save per account that follows the player from phone to phone.
// The game itself keeps reading and writing its saves on the device, so it plays the same without a connection.
//   arrive()         before the game reads its saves: fetches the account's save if another device changed it
//   makeAccount(G)   the button and the dialog, and sending the save on while the game runs
// The database side is in server/accounts.sql. This key is made to be public: it only opens the five functions named there.
import { open, shut } from './duel.js';
// Off until server/accounts.sql is in the database. Turn it on in the same change that goes live after that; the tests turn it on themselves.
const ON = self.__accounts ?? false;
const $ = id => document.getElementById(id), HOST = 'https://fikdilgfjponqygiwofa.supabase.co/rest/v1/rpc/', PUBLIC_KEY = 'sb_publishable_X7bhi2RvfjUxUt8cK_c88w_gTw1hB8x';
const SLOTS = { outfit: 'ninja-outfit-v1', world: 'ninja-world-v1', game: 'ninja-game-v1' }, ME = 'ninja-account-v1', NEXT = 'ninja-next-v1', GUEST = 'ninja-guest-v1';

const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); };
const readAll = () => Object.fromEntries(Object.entries(SLOTS).map(([k, key]) => [k, get(key)]).filter(([, v]) => v)), writeAll = d => { for (const k in SLOTS) put(SLOTS[k], d[k]); };
// The database does not keep the order of names, so saves are compared with theirs sorted. Where the player stands does not count as progress.
const text = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
const progress = d => text({ ...d, world: d.world && { found: d.world.found, scrolls: d.world.scrolls } }), empty = d => !d?.game || d.game.fresh === true;
const sent = d => ({ all: text(d), core: progress(d) });

const call = async (name, body, { wait = 12000, leaving = false } = {}) => {
  const r = await fetch(HOST + name, { method: 'POST', headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: leaving, signal: AbortSignal.timeout(wait) });
  if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json();
};

// Two devices played on from the same save: nothing that was earned on either is lost.
export function merge(theirs, mine) {
  if (empty(theirs)) return mine; if (empty(mine)) return theirs;
  const both = (a, b) => [...new Set([...(a || []), ...(b || [])])], a = theirs.game, b = mine.game, power = a.power || b.power || null, same = !a.power || !b.power || a.power === b.power;
  const out = { game: { ...a, ...b, power, xp: same ? Math.max(+a.xp || 0, +b.xp || 0) : a.xp, level: b.power === power ? b.level : a.level, beaten: both(a.beaten, b.beaten), fresh: false } };
  if (a.owned || b.owned) Object.assign(out.game, { owned: both(a.owned, b.owned), earned: Math.max(+a.earned || 0, +b.earned || 0) });
  const world = theirs.world || mine.world, outfit = (mine.outfit?.at || 0) > (theirs.outfit?.at || 0) ? mine.outfit : theirs.outfit || mine.outfit;
  if (world) out.world = { ...world, ...mine.world, found: both(theirs.world?.found, mine.world?.found), scrolls: both(theirs.world?.scrolls, mine.world?.scrolls) }; if (outfit) out.outfit = outfit; return out;
}

export async function arrive() {
  if (!ON) return;
  try {
    // logging in or out leaves the next save here, because the page that is closing still writes its own
    const next = get(NEXT); if (next) { writeAll(next); put(NEXT, null); }
    const me = get(ME); if (!me?.token) return;
    const r = await call('nw_load', { p_token: me.token, p_rev: me.rev }, { wait: 4000 });
    if (r.error === 'session') me.token = null;
    else if (r.rev !== me.rev) { const mine = readAll(); me.rev = r.rev; if (!empty(r.save)) { const changed = me.sent?.core !== progress(mine); writeAll(changed ? merge(r.save, mine) : r.save); me.sent = sent(r.save); } }
    put(ME, me);
  } catch (e) { console.warn('Playing on the save kept here:', e.message); }
}

const WHY = {
  name: 'A name has 3 to 16 letters, numbers or _.', password: 'A password has at least 8 characters.', taken: 'That name is taken. Try another one.', wrong: 'That name and password do not match.', wait: 'Too many tries. Wait a while, then try again.', save: 'This save could not be stored.',
};

// bundle(): everything to save, apply(save): take a merged save into the running game
export function makeAccount(G, { bundle, apply, started }) {
  if (!ON) { $('acct').hidden = $('firstlogin').hidden = true; return { start() {} }; }
  let me = get(ME), joining = true, busy = null, again = false, over = false, timer = 0; const keep = () => { try { put(ME, me); } catch {} }, say = t => { $('acsay').textContent = t; };
  const paint = () => {
    const inside = !!me?.token, back = !!me && !inside, join = joining && !me; $('acct').textContent = inside ? me.name : back ? 'Log in again' : 'Sign up or log in'; $('acct').classList.toggle('go', !inside); $('firstlogin').hidden = !!me;
    $('acform').hidden = inside; $('acin').hidden = !inside; $('achead').textContent = join ? 'Sign up' : 'Log in'; $('acgo').textContent = join ? 'Sign up' : 'Log in'; $('acswap').textContent = join ? 'I have an account' : 'Make an account'; $('acswap').hidden = !!me; $('acleave').hidden = !back; $('acpass').autocomplete = join ? 'new-password' : 'current-password';
    $('acname').readOnly = back; if (back) $('acname').value = me.name; if (inside) $('acwho').textContent = me.name; $('acno').textContent = G.fresh && !me ? 'Play without an account' : 'Back';
    say(join ? 'Keep your password safe. It cannot be reset by email.' : !me && !G.fresh ? `${G.maker.name} stays on this phone and is back when you log out.` : '');
  };
  const show = (join = joining) => { joining = join; $('acpass').value = ''; secret(true); paint(); $('acstate').textContent = ''; open($('account')); }, secret = on => { $('acpass').type = on ? 'password' : 'text'; $('acsee').textContent = on ? 'Show' : 'Hide'; };

  // ---------- sending the save on. One at a time; a change made meanwhile goes right after
  const push = async (all, leaving) => {
    for (let i = 0; i < 4 && me?.token && !G.fresh && !over; i++) {
      const data = bundle(), now = sent(data); if (me.sent && (all ? me.sent.all === now.all : me.sent.core === now.core)) return true;
      const r = await call('nw_save', { p_token: me.token, p_rev: me.rev, p_save: data }, { leaving }); if (over) return false;
      if (r.error === 'newer') { me.rev = r.rev; me.sent = null; keep(); await apply(merge(r.save, bundle())); continue; }
      if (r.error === 'session') { me.token = null; keep(); paint(); return false; } if (r.error) throw new Error(r.error);
      me.rev = r.rev; me.sent = now; keep(); return true;
    }
    return !!me?.token;
  };
  const sync = async (all = false, leaving = false) => {
    if (busy) { again ||= all; return busy; } busy = push(all, leaving).catch(e => { console.warn('Not saved online yet:', e.message); return false; }); const ok = await busy; busy = null;
    if (again) { again = false; return sync(true, leaving); } return ok;
  };
  const leave = () => { if (started()) sync(true, true); };
  addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); }); addEventListener('online', () => { if (started()) sync(); });

  // ---------- in and out
  // the page starts over with the other save
  const swap = d => { over = true; clearInterval(timer); put(NEXT, d || {}); location.reload(); };
  const join = async (name, pass) => {
    const data = G.fresh ? null : bundle(), r = await call('nw_signup', { p_name: name, p_pass: pass, p_save: data }); if (r.error) return say(WHY[r.error] || 'That did not work. Try again.');
    me = { name: r.name, token: r.token, rev: r.rev, sent: data && sent(data) }; put(ME, me); if (G.fresh && !$('firstname').value) $('firstname').value = r.name; paint(); shut($('account')); G.sound.play('gong'); G.motion.burst();
  };
  const enter = async (name, pass) => {
    const r = await call('nw_login', { p_name: name, p_pass: pass }); if (r.error) return say(WHY[r.error] || 'That did not work. Try again.');
    const mine = G.fresh ? null : bundle(), next = { name: r.name, token: r.token, rev: r.rev, sent: r.save && sent(r.save) };
    // an account without a ninja takes the one that is here, and an account that comes back keeps what was played meanwhile
    if (empty(r.save) || me) { const d = mine ? merge(r.save, mine) : r.save; me = next; put(ME, me); return swap(d); }
    if (mine) put(GUEST, mine); me = next; put(ME, me); swap(r.save);
  };
  const out = async () => {
    const tell = t => { say(t); $('acstate').textContent = t; };
    if (me.token) { tell('Saving'); if (busy) await busy; if (!await sync(true) && !G.fresh) return tell('Not saved online yet. Connect to the internet, then log out.'); call('nw_logout', { p_token: me.token }, { leaving: true }).catch(() => {}); }
    else if (me.sent?.core !== progress(bundle()) && !G.fresh) return tell('Log in first, so nothing you did here is lost.');
    const d = get(GUEST); put(GUEST, null); me = null; put(ME, null); swap(d);
  };
  $('acform').onsubmit = async e => {
    e.preventDefault(); const name = $('acname').value.trim(), pass = $('acpass').value, joins = joining && !me; if (!/^\w{3,16}$/.test(name)) return say(joins ? WHY.name : WHY.wrong); if (pass.length < 8) return say(joins ? WHY.password : WHY.wrong);
    $('acgo').disabled = true; say('One moment'); try { await (joins ? join : enter)(name, pass); } catch (e) { console.warn(e.message); say('No connection. Check your internet, then try again.'); } $('acgo').disabled = false;
  };
  const leaveAccount = async b => { b.disabled = true; try { await out(); } finally { b.disabled = false; } };
  $('acout').onclick = e => leaveAccount(e.target); $('acleave').onclick = e => leaveAccount(e.target);
  $('acswap').onclick = () => { joining = !joining; paint(); }; $('acsee').onclick = () => secret($('acpass').type === 'text'); $('acct').onclick = () => show(); $('firstlogin').onclick = () => show(false); $('acno').onclick = $('acback').onclick = () => shut($('account'));
  // an iPhone scrolls the page to show the box above the keyboard and can leave it there
  $('acname').onblur = $('acpass').onblur = () => scrollTo(0, 0);
  paint(); if (G.fresh && !me) show(true);
  return { start() { sync(); timer = setInterval(() => { if (!document.hidden) sync(); }, 15000); } };
}
