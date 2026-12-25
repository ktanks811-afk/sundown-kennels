// Accounts: a name, a password and a ninja with its own progress for each. An online account follows its player from phone to phone;
// one made before that, or where the game cannot reach the servers, stays on this device until its player takes it online.
//   arrive()         before the game reads its saves: puts the right player's save in place, with what another phone did since
//   makeAccount(G)   the button and the login screen; start() keeps the save online while the game runs
// The player who is in has their save in the game's usual places. Everyone else's waits in the account list until they log in, so the game plays the same without a connection.
// The database side is server/accounts.sql. The key is made to be public: it only opens the functions named there and in server/social.sql. The mail with a code for a forgotten password comes from server/nw-mail/index.ts.
import { PerspectiveCamera } from 'three';
import { FORMS } from './ninja-fighter.js';
import { open, shut } from './duel.js';
import { MARK } from './first.js';
import { levelFor } from './train.js';
import { holds } from './saves.js';
// On since the database (server/accounts.sql) is in place. The tests choose for themselves, and the test page (tools/trial.mjs) turns it off.
const ON = self.__accounts ?? true, HOST = 'https://fikdilgfjponqygiwofa.supabase.co/', PUBLIC_KEY = 'sb_publishable_X7bhi2RvfjUxUt8cK_c88w_gTw1hB8x';
const $ = id => document.getElementById(id), KEY = 'ninja-accounts-v1', SLOTS = { outfit: 'ninja-outfit-v1', world: 'ninja-world-v1', game: 'ninja-game-v1' };
const blank = () => ({ list: [], on: null, last: '', guest: null }), read = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank(); } }, write = all => { if (holds()) localStorage.setItem(KEY, JSON.stringify(all)); };

// Logging in or out leaves the next save under `next`, because the page that is closing still writes its own on the way out.
let swapped = false;
const place = d => { for (const k in SLOTS) d[k] ? localStorage.setItem(SLOTS[k], JSON.stringify(d[k])) : localStorage.removeItem(SLOTS[k]); }, placed = () => Object.fromEntries(Object.entries(SLOTS).map(([k, key]) => [k, JSON.parse(localStorage.getItem(key))]).filter(([, v]) => v));
export async function arrive() {
  try {
    const all = read(); if (all.next) { place(all.next); delete all.next; write(all); swapped = true; }
    const me = ON && all.list.find(a => a.name === all.on), empty = !!me?.online && blankSave(placed()); if (empty && !me.owed) { me.owed = true; write(all); }
    if (!me?.token || navigator.onLine === false) return;
    const r = await call('nw_load', { p_token: me.token, p_rev: me.owed ? -1 : me.rev }, { wait: 4000 }); if (r.error === 'session') { me.token = null; return write(all); }
    // Logged in, but the save on this device is empty: the one online goes in its place. `owed` stays on the account until that is done, so a ninja made meanwhile is never saved over it
    if (me.owed) { if (empty && !blankSave(r.save)) { place(r.save); me.rev = r.rev; me.core = core(r.save); } if (empty || blankSave(r.save)) { delete me.owed; write(all); } return; }
    // Something played here that is not online yet stays: the first save brings the two together
    if (r.rev === me.rev || !r.save) return; const mine = placed(); if (!blankSave(mine) && core(mine) !== me.core) return;
    place(r.save); me.rev = r.rev; me.core = core(r.save); write(all);
  } catch (e) { console.warn('Playing on the save kept here:', e.message); }
}

export const call = async (name, body, { wait = 12000, leaving = false } = {}) => {
  const text = JSON.stringify(body), r = await fetch(HOST + (name === 'nw-mail' ? 'functions/v1/' : 'rest/v1/rpc/') + name, { method: 'POST', headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' }, body: text, keepalive: leaving && text.length < 60000, signal: AbortSignal.timeout(wait) });
  if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json();
};
// A short fingerprint of a save, to see whether anything changed. The database does not keep the order of names, so they are sorted. Where the player stands does not count.
const sorted = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x), blankSave = d => !d?.game || d.game.fresh === true;
const core = d => { const { pos, yaw, flying, gps, ...world } = d.world || {}, t = sorted({ ...d, world }); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}.${t.length}`; };

const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const scramble = async (pass, salt) => { const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, key, 256)); };

// The screen covers everything, the strips beside a camera cutout too. The boxes sit at the top, where a phone's keyboard leaves them in view.
const CSS = `#account{left:calc(-1*var(--l));right:calc(-1*var(--r));width:auto;max-width:none;height:100%;margin:0;border-radius:0;background:#140a22;overflow:clip;--pic:url(loading.jpg)}
#acart{position:absolute;inset:0;background:var(--pic) 0 0/auto 160% no-repeat}#acart::after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 45%,#140a22e0)}#aclogo{position:absolute;z-index:1;left:calc(var(--l) + 20px);bottom:18px;width:calc(33% - var(--l)*.75);height:auto;transform:rotate(-3deg)}
#acpanel{position:absolute;z-index:2;top:0;bottom:0;right:0;width:59%;padding:16px calc(var(--r) + 22px) 14px 56px;display:flex;flex-direction:column;gap:12px;overflow:hidden auto;outline:none}#account::before{content:"";position:absolute;z-index:1;top:0;bottom:0;right:-60px;width:calc(59% + 60px);transform:skewX(-9deg);background:#0d0b14;border-left:6px solid var(--gold)}
#account [hidden]{display:none!important}#achead{font-size:38px;outline:none}#acsay{margin:0;color:var(--gold)}#acsay:empty{display:none}#account .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:auto}#account .row button{min-width:92px}
#acform{display:grid;gap:10px}#acform label{display:block;margin-bottom:3px}#acform span{display:flex;gap:8px}#acform input{font:inherit;font-size:21px;height:48px;width:100%;border-radius:4px;border:2px solid #8f889f;background:#07060b;color:#fff;padding:0 12px;-webkit-user-select:text;user-select:text}#acform input:focus{border-color:var(--gold);outline:none;box-shadow:0 0 0 2px var(--gold)}#acsee{min-width:72px}
#account .go{background:var(--gold);color:var(--ink);font:400 25px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;min-height:52px;border-radius:3px;transform:skewX(-9deg);margin:0 4px}#account .go:disabled{opacity:.6}
#acrow{display:flex;gap:12px;overflow:auto hidden;padding:6px 10px 10px;margin:0 -10px;flex:none}#acrow button{position:relative;width:126px;height:184px;padding:0;overflow:hidden;border:3px solid #fff3;border-radius:4px;transform:skewX(-5deg);background:linear-gradient(160deg,var(--a),color-mix(in srgb,var(--a) 25%,#0d0b14) 75%) border-box;text-align:left}#acrow button:is(:hover,:focus-visible){border-color:#fff}
.acface{position:absolute;inset:0;display:grid;place-items:center;transform:skewX(5deg) scale(1.08)}.acface img{width:100%;height:100%;object-fit:cover;object-position:50% 20%}.acface b{font:900 76px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;margin-bottom:44px;color:#fff;-webkit-text-stroke:6px #0d0b14;paint-order:stroke fill}
#acrow .tagline{position:absolute;left:0;right:0;bottom:0;padding:20px 8px 7px 12px;background:linear-gradient(#0000,#0d0b14e8 45%);transform:skewX(5deg)}.tagline strong,#acwho{display:block;font:400 23px/1.1 Bangers,Impact,sans-serif;letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tagline small{display:block;font-size:15px;line-height:1.15;white-space:nowrap}
#acrow .more{border-style:dashed;border-color:#8f7fd6;background:#1e1b27}#acrow .more b{color:var(--gold);font:400 70px/1 Bangers,Impact,sans-serif;-webkit-text-stroke:0}
#acme{display:flex;align-items:center;gap:14px;min-width:0}#acme>div+div{flex:1}#acpic{position:relative;flex:none;width:76px;height:76px;overflow:hidden;border:3px solid #fff;border-radius:4px;background:linear-gradient(160deg,var(--a),#0d0b14)}#acpic .acface{transform:none}#acpic b{font-size:44px;margin:0}#acpic img{object-position:50% 12%}#acwho{font-size:36px}#acrank{color:#d6cdf5}
#account[data-view=me] #acrow button{width:104px;height:112px}#account[data-view=me] .acface b{font-size:44px;margin-bottom:34px}#account[data-view=me] #acrow .tagline{padding-top:10px}#account[data-view=me] .tagline small{display:none}#account[data-view=me] .tagline strong{font-size:18px}
#acform .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(40%,1fr));gap:10px}#accodein{letter-spacing:.2em}#account .row .go{font-size:21px;min-height:46px}
#account[open]{animation:fadein .2s}#account[open] #acpanel{animation:acin .34s cubic-bezier(.2,1.1,.4,1) backwards}@keyframes acin{from{translate:60%;opacity:0}}
@container(max-height:350px){#acpanel{padding-top:10px;gap:8px}#achead{font-size:30px}#acrow button{height:150px}#acform{gap:6px}#acform input{height:42px}#acform label{margin:0;line-height:1.1}#account .go{min-height:44px}#account .row button{min-height:42px}#acpanel{padding-bottom:8px}}
@container(max-height:300px){#achead{display:none}#account[data-view=in] #acme{display:none}}
@container (orientation:landscape) and (min-height:600px){#acpanel{justify-content:center;padding-left:9%;gap:18px}#acpanel>*{zoom:1.3}#account .row{margin-top:0}#acform,#acsay{max-width:520px}}
@container (orientation:portrait){#acart{background-size:auto 62%}#acart::after{background:linear-gradient(#0000 15%,#140a22 40%)}#aclogo{width:70%;left:20px;bottom:auto;top:24%}#acpanel{top:36%;width:100%;padding:18px 20px}#account::before{display:none}}
@media(prefers-reduced-motion:reduce){#account[open],#account[open] #acpanel{animation:none}}`;

const WHY = { name: 'A name has 3 to 16 letters, numbers or _.', taken: 'That name is taken. Try another one.', wrong: "That name and password do not match. Use your account's name, not your email.", wait: 'Too many tries. Wait 15 minutes, then try again.', mail: 'That email address does not look right.', code: 'That code is not right, or it has run out.', later: 'Too many emails. Try again in an hour.', send: 'The email could not be sent. Try again later.', save: 'This save could not be stored online.' };
const LEAST = ON ? 6 : 4, MAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}$/; WHY.password = `A password has at least ${LEAST} characters.`;
// what each view shows: its title, the boxes to fill in and the word on the big button
const VIEWS = {
  pick: { head: "Who's playing?" }, me: { head: 'Your account' }, in: { pass: 'current-password', go: 'Log in' }, other: { head: 'Log in', name: 1, pass: 'current-password', go: 'Log in' },
  join: { head: 'Sign up', name: 1, mail: ON, pass: 'new-password', go: 'Sign up' }, up: { head: 'Play on any phone', name: 1, mail: 1, pass: 'new-password', go: 'Go online' },
  forgot: { head: 'Forgot password', name: 1, go: 'Email me a code' }, renew: { head: 'New password', code: 1, pass: 'new-password', go: 'Save' }, mail: { head: 'Change email', mail: 1, pass: 'current-password', go: 'Save' },
};

// bundle(): everything the player has right now; absorb(save): takes in what another phone did; calm(): nothing would be interrupted
export function makeAccount(G, { bundle, absorb, calm }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  let all = read(), view = '', who = null, asked = '', busy = null, over = false; const say = t => { $('acsay').textContent = t; }, set = (name, d) => { all = { ...all, list: all.list.map(a => a.name === name ? { ...a, ...d } : a) }; write(all); }, find = name => all.list.find(a => a.name.toLowerCase() === name.toLowerCase()), secret = on => { $('acpass').type = on ? 'password' : 'text'; $('acsee').textContent = on ? 'Show' : 'Hide'; };
  const wrong = t => { say(t); G.motion.jolt($('acform')); G.sound.play('guard'); };

  // A picture of the ninja as it stands there now, small enough to keep many of them.
  const picture = () => {
    if (G.fresh || !G.dojo.ninja) return null;
    try {
      const { renderer, view: v } = G, W = 180, H = 264, cam = new PerspectiveCamera(24, v.w / v.h, 0.1, 200), p = G.hero.object.position, a = G.hero.object.rotation.y + 0.35, c = el('canvas', { width: W, height: H });
      cam.position.set(p.x + Math.sin(a) * 4.6, p.y + 1.45, p.z + Math.cos(a) * 4.6); cam.lookAt(p.x, p.y + 1.22, p.z); renderer.render(G.stage.scene, cam);
      const from = renderer.domElement, h = from.height, w = Math.min(from.width, h * W / H); c.getContext('2d').drawImage(from, (from.width - w) / 2, 0, w, h, 0, 0, W, H); G.dojo.draw(); return c.toDataURL('image/jpeg', 0.8);
    } catch (e) { console.error(e); return null; }
  };
  const fact = a => { const g = a.name === all.on ? G.keep() : a.save?.game, power = g?.power; return { power, text: power ? `${power} level ${levelFor(+g.xp || 0).n}` : 'New ninja', color: FORMS.find(f => f.element === power)?.glow[0] || '#8f889f' }; };
  const face = a => el('div', { className: 'acface' }, a.pic ? el('img', { src: a.pic, alt: '' }) : el('b', { textContent: MARK[fact(a).power] || a.name[0].toUpperCase(), ariaHidden: 'true' }));
  const card = a => { const f = fact(a), b = el('button', { type: 'button', onclick: () => { who = a; show('in'); } }, face(a), el('div', { className: 'tagline' }, el('strong', { textContent: a.name }), el('small', { textContent: f.text }))); b.dataset.name = a.name; b.style.setProperty('--a', f.color); return b; };
  const door = (id, mark, text, to) => el('button', { type: 'button', className: 'more', id, onclick: () => { who = null; show(to); } }, el('div', { className: 'acface' }, el('b', { textContent: mark, ariaHidden: 'true' })), el('div', { className: 'tagline' }, el('strong', { textContent: text })));
  // whoever has played before finds the way back first. Signing up takes the ninja on this phone along, unless there is none or somebody is in
  const more = () => [...(ON ? [door('acold', '\u21a9', 'Log in', 'other')] : []), door('acnew', '+', G.fresh || all.on ? 'New player' : 'Sign up', 'join')];

  const expired = () => { const on = all.on && find(all.on); return !!on && !!on.online && !on.token; };
  const label = () => { const on = all.on && find(all.on), again = expired(); $('acct').textContent = again ? 'Log in again' : all.on || 'Sign up or log in'; $('acct').classList.toggle('go', !on || !!again); $('firstlogin').hidden = !!all.on && !again; $('firstlogin').textContent = ON || all.list.length ? 'Log in' : 'Sign up'; };
  const paint = () => {
    const V = VIEWS[view], on = all.on && find(all.on), me = view === 'me', shown = me ? on : who, is = (id, yes) => { $(id).hidden = !yes; }; $('account').dataset.view = view;
    $('achead').textContent = V.head || ''; is('achead', V.head); is('acrow', view === 'pick' || me); if (!$('acrow').hidden) $('acrow').replaceChildren(...all.list.filter(a => a.name !== all.on).sort((a, b) => (b.name === all.last) - (a.name === all.last)).map(card), ...more());
    is('acme', me || !V.head); if (!$('acme').hidden) { const f = fact(shown); $('acwho').textContent = shown.name; $('acrank').textContent = f.text; $('acpic').replaceChildren(face(shown)); $('acpic').style.setProperty('--a', f.color); }
    is('acform', V.go); is('acnamed', V.name); is('acmailed', V.mail); is('accoded', V.code); is('acpassed', V.pass); if (V.go) { $('acgo').textContent = V.go; $('acpass').autocomplete = V.pass || 'off'; $('acplabel').textContent = view === 'renew' ? 'New password' : 'Password'; }
    is('acup', ON && me && !(on.online && on.token)); $('acup').textContent = on?.online ? 'Log in again' : 'Play on any phone'; is('acmail2', ON && me && on.online && on.token); is('acforget', ON && (view === 'other' || view === 'in' && who.online)); is('acoff', view === 'in' && who.online && who.name !== all.on && (blankSave(who.save) || core(who.save) === who.core));
    is('acswap', ON ? /^(join|up)$/.test(view) : view === 'join' && all.list.length && !all.on); is('acno', !me); $('acno').textContent = G.fresh && !all.on && /^(pick|join)$/.test(view) ? 'Play without an account' : 'Back'; is('acback', me); is('acout', me);
    say(view === 'renew' ? 'Check your email for the code. Look in spam too.' : view === 'join' ? ON ? '' : 'Keep your password safe. It cannot be reset.' : view === 'in' && !all.on && !G.fresh ? `${G.maker.name} stays on this phone and is back when you log out.` : '');
  };
  const show = to => {
    const typed = $('acname').value, own = (G.maker.name || '').replace(/\W/g, '').slice(0, 16); view = to; $('acname').value = to === 'up' ? all.on : to === 'forgot' ? who?.name || typed : to === 'join' && !G.fresh && !all.on && own.length > 2 && !find(own) ? own : ''; $('acpass').value = $('accodein').value = $('acmail').value = ''; secret(true); paint();
    if (!$('account').open) open($('account')); else G.motion.slide($('acpanel'), 40);
    // the password box is the one thing to do there; elsewhere a keyboard that jumps up would hide the screen
    (to === 'in' ? $('acpass') : to === 'renew' ? $('accodein') : $('achead')).focus({ preventScroll: true });
  };
  const start = () => { who = null; if (all.on) { const pic = picture(); if (pic) try { set(all.on, { pic }); } catch (e) { console.error(e); } } if (expired()) { who = find(all.on); return show('in'); } show(all.on ? 'me' : ON || all.list.length ? 'pick' : 'join'); }, leave = () => { shut($('account')); G.sound.play('gong'); G.motion.burst(); };
  const lock = async pass => { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); return { salt, pass: await scramble(pass, salt) }; }, fits = async (a, pass) => !!a?.salt && await scramble(pass, a.salt) === a.pass;

  // ---------- keeping the save online. One at a time; it plays on when there is no connection and catches up later
  const push = async leaving => {
    for (let i = 0; i < 3; i++) {
      const me = all.on && find(all.on); if (!ON || !me?.online || !me.token || over || !holds()) return !me?.online || !!me.token;
      // the save online was never brought to this phone (see arrive): it comes first, and a ninja made in the meantime is put aside
      if (me.owed) {
        if (leaving || !G.fresh && !calm()) return false; const r = await call('nw_load', { p_token: me.token, p_rev: -1 }); if (over) return false;
        if (r.error === 'session') { set(me.name, { token: null }); label(); return false; }
        if (!blankSave(r.save)) { const own = G.fresh ? null : bundle(); swap({ ...all, ...aside(own), list: all.list.map(a => a === find(me.name) ? { ...a, rev: r.rev, core: core(r.save), owed: undefined } : a) }, r.save); return false; }
        set(me.name, { owed: undefined }); continue;
      }
      if (G.fresh) return true;
      const d = bundle(), now = core(d); if (now === me.core) return true;
      const r = await call('nw_save', { p_token: me.token, p_rev: me.rev, p_save: d }, { leaving, wait: leaving ? 5000 : 12000 }); if (over) return false;
      if (r.error === 'session') { set(me.name, { token: null }); label(); if ($('account').open && view === 'me') paint(); return false; }
      if (r.error === 'newer') { if (!blankSave(r.save)) { if (!calm()) return false; await absorb(r.save); } set(me.name, { rev: r.rev }); continue; }
      if (r.error) throw new Error(r.error); set(me.name, { rev: r.rev, core: now }); return true;
    }
    return false;
  };
  const sync = leaving => busy ||= push(leaving).catch(e => { console.warn('Not saved online yet:', e.message); return false; }).finally(() => { busy = null; });

  // ---------- in and out
  // the page starts over with the other save
  const swap = (to, d) => { write({ ...to, next: d || {} }); over = true; location.reload(); };
  // The list with the progress of the player who is in put away. What could not be sent waits here for their next login.
  const kept = async () => {
    if (!all.on) return all.list; const me = find(all.on); if (me.online && me.token) { if (busy) await busy; await sync(true); if (find(all.on).token) call('nw_logout', { p_token: me.token }, { leaving: true }).catch(() => {}); }
    const save = bundle(), pic = picture(); return all.list.map(a => a.name === all.on ? { ...a, save, ...(a.online ? { token: null } : {}), ...(pic ? { pic } : {}) } : a);
  };
  // a ninja that has to make room waits as the guest of this phone, or in `spare` when there is one already
  const aside = d => blankSave(d) ? {} : blankSave(all.guest) ? { guest: d } : { spare: [...(all.spare || []), d] };
  const guest = () => all.on ? all.guest : G.fresh ? null : bundle();

  // the name is taken, often by the same player: the login is right there
  const theirs = name => { who = null; show('other'); $('acname').value = name; $('acpass').focus({ preventScroll: true }); wrong('That name is taken. If it is yours, type your password.'); };
  const join = async (name, pass, mail) => {
    if (!/^\w{3,16}$/.test(name)) return wrong(WHY.name); const here = find(name), up = view === 'up'; if (here && !(up && here.name === all.on)) return ON ? theirs(here.name) : wrong('That name is taken on this phone.'); if (ON && !MAIL.test(mail)) return wrong(WHY.mail); if (pass.length < LEAST) return wrong(WHY.password);
    // a new player next to the one who is in starts from nothing; otherwise the ninja on the phone comes along
    const d = G.fresh || all.on && !up ? null : bundle(), a = { name, ...await lock(pass), save: null };
    if (ON) { const r = await call('nw_signup', { p_name: name, p_pass: pass, p_mail: mail, p_save: d }); if (r.error === 'taken' && !up) return theirs(name); if (r.error) return wrong(WHY[r.error] || 'That did not work. Try again.'); Object.assign(a, { online: true, token: r.token, rev: r.rev, core: d && core(d) }); }
    if (up) { all = { ...all, list: all.list.map(x => x.name === all.on ? { ...x, ...a, save: x.save } : x), on: name, last: name }; write(all); label(); return leave(); }
    if (all.on) { all = { ...all, list: [...all.list, a] }; write(all); return swap({ ...all, list: await kept(), on: name, last: name }, {}); }
    const next = { ...all, list: [...all.list, a], on: name, last: name }; write(next); all = next;
    if (G.fresh && !$('firstname').value) $('firstname').value = name; label(); leave();
  };
  // an account that is only on this phone, or any account on it while there is no connection
  const local = async a => { const list = await kept(); swap({ ...all, list, on: a.name, last: a.name, guest: guest() }, a.save); };
  // the servers let the player in
  const land = async (r, pass) => {
    const keys = { ...await lock(pass), online: true, token: r.token }; if (r.name === all.on && find(r.name).online) { set(r.name, keys); label(); leave(); sync(); return; }
    let list = await kept(), a = list.find(x => x.name.toLowerCase() === r.name.toLowerCase()), d = r.save, line = { rev: r.rev, core: r.save && core(r.save) };
    // the same name was made on this phone before accounts went online: with the same password it is the same player, and both are brought together. Someone else keeps theirs under another name
    if (a && !a.online) { if (await fits(a, pass)) { if (!blankSave(a.save)) { d = a.save; line = { rev: 0, core: null }; } } else { let n = 2, name; do name = `${a.name.slice(0, 13)}_${n++}`; while (find(name)); list = list.map(x => x === a ? { ...a, name } : x); a = null; } }
    else if (a?.owed && !blankSave(r.save)) { all = { ...all, ...aside(a.save) }; a = { ...a, owed: undefined }; list = list.map(x => x.name === a.name ? a : x); }
    else if (a && !blankSave(a.save) && core(a.save) !== a.core) { d = a.save; line = { rev: a.rev, core: a.core }; }
    const me = { save: null, ...a, name: r.name, ...keys, ...line }; swap({ ...all, list: a ? list.map(x => x.name === a.name ? me : x) : [...list, me], on: r.name, last: r.name, guest: guest() }, d);
  };
  const enter = async (name, pass) => {
    const a = find(name), no = () => { wrong(view === 'in' ? 'That password is not right.' : WHY.wrong); $('acpass').select(); }; if (!ON || a && !a.online && view === 'in') return await fits(a, pass) ? local(a) : no(); if (!/^\w{3,16}$/.test(name)) return no();
    let r; try { r = await call('nw_login', { p_name: name, p_pass: pass }); } catch (e) { if (a && a.name !== all.on && await fits(a, pass)) return local(a); throw e; }
    if (r.error === 'wrong') return a && !a.online && await fits(a, pass) ? local(a) : no(); if (r.error) return wrong(WHY[r.error] || 'That did not work. Try again.'); return land(r, pass);
  };
  // a forgotten password: a code to the player's email, then the new password. Whether the player exists is not told
  const ask = async name => { if (!/^\w{3,16}$/.test(name)) return wrong(WHY.name); const r = await call('nw-mail', { name }, { wait: 20000 }); if (r.error) return wrong(WHY[r.error] || 'That did not work. Try again.'); asked = find(name)?.name || name; show('renew'); };
  const renew = async (_, pass) => { if (!/^\d{6}$/.test($('accodein').value.replace(/\D/g, ''))) return wrong('The code has 6 numbers.'); if (pass.length < LEAST) return wrong(WHY.password); const r = await call('nw_reset', { p_name: asked, p_code: $('accodein').value, p_pass: pass }); if (r.error) return wrong(WHY[r.error] || 'That did not work. Try again.'); return land(r, pass); };
  const remail = async (_, pass, mail) => { if (!MAIL.test(mail)) return wrong(WHY.mail); const r = await call('nw_mail', { p_name: all.on, p_pass: pass, p_mail: mail }); if (r.error) return wrong(r.error === 'wrong' ? 'That password is not right.' : WHY[r.error] || 'That did not work. Try again.'); show('me'); say('Email changed.'); };

  const wait = async (b, f) => { if (b.disabled) return; const word = b.textContent; b.disabled = true; if (ON) b.textContent = 'One moment'; try { await f(); } catch (e) { console.warn(e); say(/fetch|network|abort|time|nw_/i.test(`${e.name} ${e.message}`) ? 'No connection. Check your internet, then try again.' : 'That could not be saved on this phone.'); } b.disabled = false; if (b.textContent === 'One moment') b.textContent = word; };
  $('acform').onsubmit = e => {
    e.preventDefault(); const boxes = [...$('acform').querySelectorAll('input')].filter(i => i.getClientRects().length), at = boxes.indexOf(document.activeElement); if (at >= 0 && at < boxes.length - 1 && !boxes.at(-1).value) return boxes[at + 1].focus();
    const name = view === 'in' ? who.name : $('acname').value.trim().replace(/\s+/g, '_'), pass = $('acpass').value; wait($('acgo'), () => ({ join, up: join, forgot: ask, renew, mail: remail }[view] || enter)(name, pass, $('acmail').value.trim()));
  };
  $('acout').onclick = () => wait($('acout'), async () => { const list = await kept(); swap({ ...all, on: null, guest: null, list }, all.guest); });
  $('acup').onclick = () => { if (!find(all.on).online) return show('up'); who = find(all.on); show('in'); }; $('acmail2').onclick = () => show('mail'); $('acforget').onclick = () => show('forgot');
  $('acoff').onclick = () => { all = { ...all, list: all.list.filter(a => a !== who && a.name !== who.name), last: '' }; write(all); label(); show(all.on ? 'me' : 'pick'); };
  $('acswap').onclick = () => { who = null; show(ON ? 'other' : 'pick'); }; $('acsee').onclick = () => secret($('acpass').type === 'text'); $('acct').onclick = $('firstlogin').onclick = start; $('acback').onclick = () => shut($('account'));
  $('acno').onclick = () => { if (view === 'renew') { show('forgot'); $('acname').value = asked; return; } if (view === 'forgot') return show(who ? 'in' : 'other'); if (view === 'pick' || view === 'join' && !all.on && (G.fresh || !ON && !all.list.length)) return shut($('account')); show(all.on ? 'me' : ON || all.list.length ? 'pick' : 'join'); };
  // an iPhone scrolls the page to show the box above the keyboard and can leave it there
  $('acname').onblur = $('acpass').onblur = $('accodein').onblur = $('acmail').onblur = () => scrollTo(0, 0);
  label(); if (G.fresh && (!all.on || expired())) start(); if (G.fresh && all.on && !$('firstname').value) $('firstname').value = all.on;
  const away = () => { if (!over && holds()) sync(true); };
  return { session() { const me = all.on && find(all.on); return ON && me?.online && me.token ? { name: me.name, token: me.token } : null; }, start() { if (!ON) return; sync(); setInterval(() => { if (!document.hidden) sync(); }, 20000); addEventListener('pagehide', away); addEventListener('online', () => sync()); document.addEventListener('visibilitychange', () => { if (document.hidden) away(); }); }, greet() { if (swapped && all.on && !G.fresh) { swapped = false; G.dojo.title(`Welcome back, ${all.on}`, 2.6); G.motion.burst(); } } };
}
