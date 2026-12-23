// Accounts kept on this device: a name, a password and a ninja with its own progress for each. Nothing leaves the phone.
//   arrive()         before the game reads its saves: puts the right player's save in place
//   makeAccount(G)   the button and the login screen
// The player who is in has their save in the game's usual places. Everyone else's waits in the account list until they log in.
// The screen has four views: pick (who is playing), in (that player's password), join (a new account) and me (the player who is in).
import { PerspectiveCamera } from 'three';
import { FORMS } from './ninja-fighter.js';
import { open, shut } from './duel.js';
import { MARK } from './first.js';
import { levelFor } from './train.js';
const $ = id => document.getElementById(id), KEY = 'ninja-accounts-v1', SLOTS = { outfit: 'ninja-outfit-v1', world: 'ninja-world-v1', game: 'ninja-game-v1' };
const blank = () => ({ list: [], on: null, last: '', guest: null }), read = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank(); } }, write = all => localStorage.setItem(KEY, JSON.stringify(all));

// Logging in or out leaves the next save under `next`, because the page that is closing still writes its own on the way out.
let swapped = false;
export function arrive() {
  try {
    const all = read(); if (!all.next) return;
    for (const k in SLOTS) all.next[k] ? localStorage.setItem(SLOTS[k], JSON.stringify(all.next[k])) : localStorage.removeItem(SLOTS[k]);
    delete all.next; write(all); swapped = true;
  } catch (e) { console.error(e); }
}

const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const scramble = async (pass, salt) => { const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, key, 256)); };

// The screen covers everything, the strips beside a camera cutout too. The boxes sit at the top, where a phone's keyboard leaves them in view.
const CSS = `#account{left:calc(-1*var(--l));right:calc(-1*var(--r));width:auto;max-width:none;height:100%;margin:0;border-radius:0;background:#140a22;overflow:hidden;--pic:url(loading.jpg)}
#acart{position:absolute;inset:0;background:var(--pic) 0 0/auto 160% no-repeat}#acart::after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 45%,#140a22e0)}#aclogo{position:absolute;z-index:1;left:calc(var(--l) + 20px);bottom:18px;width:calc(33% - var(--l)*.75);height:auto;transform:rotate(-3deg)}
#acpanel{position:absolute;z-index:2;top:0;bottom:0;right:0;width:59%;padding:16px calc(var(--r) + 22px) 14px 56px;display:flex;flex-direction:column;gap:12px;overflow:hidden auto;outline:none}#account::before{content:"";position:absolute;z-index:1;top:0;bottom:0;right:-60px;width:calc(59% + 60px);transform:skewX(-9deg);background:#1a1238;border-left:6px solid var(--gold)}
#account [hidden]{display:none!important}#achead{font-size:38px;outline:none}#acsay{margin:0;color:var(--gold)}#acsay:empty{display:none}#account .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:auto}#account .row button{min-width:92px}
#acform{display:grid;gap:10px}#acform label{display:block;margin-bottom:3px}#acform span{display:flex;gap:8px}#acform input{font:inherit;font-size:21px;height:48px;width:100%;border-radius:4px;border:2px solid #7d6cc0;background:#0f0a24;color:#fff;padding:0 12px;-webkit-user-select:text;user-select:text}#acform input:focus{border-color:var(--gold);outline:none;box-shadow:0 0 0 2px var(--gold)}#acsee{min-width:72px}
#account .go{background:var(--gold);color:var(--ink);font:400 25px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;min-height:52px;border-radius:3px;transform:skewX(-9deg);margin:0 4px}#account .go:disabled{opacity:.6}
#acrow{display:flex;gap:12px;overflow:auto hidden;padding:6px 10px 10px;margin:0 -10px;flex:none}#acrow button{position:relative;width:126px;height:184px;padding:0;overflow:hidden;border:3px solid #fff3;border-radius:4px;transform:skewX(-5deg);background:linear-gradient(160deg,var(--a),color-mix(in srgb,var(--a) 25%,#1a1238) 75%) border-box;text-align:left}#acrow button:is(:hover,:focus-visible){border-color:#fff}
.acface{position:absolute;inset:0;display:grid;place-items:center;transform:skewX(5deg) scale(1.08)}.acface img{width:100%;height:100%;object-fit:cover;object-position:50% 20%}.acface b{font:900 76px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;margin-bottom:44px;color:#fff;-webkit-text-stroke:6px #1a1238;paint-order:stroke fill}
#acrow .tagline{position:absolute;left:0;right:0;bottom:0;padding:20px 8px 7px 12px;background:linear-gradient(#0000,#1a1238e8 45%);transform:skewX(5deg)}.tagline strong,#acwho{display:block;font:400 23px/1.1 Bangers,Impact,sans-serif;letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tagline small{display:block;font-size:15px;line-height:1.15;white-space:nowrap}
#acrow .more{border-style:dashed;border-color:#8f7fd6;background:#241850}#acrow .more b{color:var(--gold);font:400 70px/1 Bangers,Impact,sans-serif;-webkit-text-stroke:0}
#acme{display:flex;align-items:center;gap:14px;min-width:0}#acme>div+div{flex:1}#acpic{position:relative;flex:none;width:76px;height:76px;overflow:hidden;border:3px solid #fff;border-radius:4px;background:linear-gradient(160deg,var(--a),#1a1238)}#acpic .acface{transform:none}#acpic b{font-size:44px;margin:0}#acpic img{object-position:50% 12%}#acwho{font-size:36px}#acrank{color:#d6cdf5}
#account[data-view=me] #acrow button{width:104px;height:112px}#account[data-view=me] .acface b{font-size:44px;margin-bottom:34px}#account[data-view=me] #acrow .tagline{padding-top:10px}#account[data-view=me] .tagline small{display:none}#account[data-view=me] .tagline strong{font-size:18px}
#account[open]{animation:fadein .2s}#account[open] #acpanel{animation:acin .34s cubic-bezier(.2,1.1,.4,1) backwards}@keyframes acin{from{translate:60%;opacity:0}}
@container(max-height:350px){#acpanel{padding-top:10px;gap:8px}#achead{font-size:30px}#acrow button{height:150px}#acform{gap:6px}#acform input{height:42px}#acform label{margin:0;line-height:1.1}#account .go{min-height:44px}#account .row button{min-height:42px}#acpanel{padding-bottom:8px}}
@container(max-height:300px){#achead{display:none}#account[data-view=in] #acme{display:none}}
@container (orientation:landscape) and (min-height:600px){#acpanel{justify-content:center;padding-left:9%;gap:18px}#acpanel>*{zoom:1.3}#account .row{margin-top:0}#acform,#acsay{max-width:520px}}
@container (orientation:portrait){#acart{background-size:auto 62%}#acart::after{background:linear-gradient(#0000 15%,#140a22 40%)}#aclogo{width:70%;left:20px;bottom:auto;top:24%}#acpanel{top:36%;width:100%;padding:18px 20px}#account::before{display:none}}
@media(prefers-reduced-motion:reduce){#account[open],#account[open] #acpanel{animation:none}}`;

// bundle(): everything the player has right now
export function makeAccount(G, bundle) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  let all = read(), view = '', who = null; const say = t => { $('acsay').textContent = t; }, find = name => all.list.find(a => a.name.toLowerCase() === name.toLowerCase()), secret = on => { $('acpass').type = on ? 'password' : 'text'; $('acsee').textContent = on ? 'Show' : 'Hide'; };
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
  const fact = a => { const g = a.name === all.on ? G.keep() : a.save?.game, power = g?.power; return { power, text: power ? `${power} level ${levelFor(+g.xp || 0).n}` : 'New ninja', color: FORMS.find(f => f.element === power)?.glow[0] || '#7d6cc0' }; };
  const face = a => el('div', { className: 'acface' }, a.pic ? el('img', { src: a.pic, alt: '' }) : el('b', { textContent: MARK[fact(a).power] || a.name[0].toUpperCase(), ariaHidden: 'true' }));
  const card = a => { const f = fact(a), b = el('button', { type: 'button', onclick: () => { who = a; show('in'); } }, face(a), el('div', { className: 'tagline' }, el('strong', { textContent: a.name }), el('small', { textContent: f.text }))); b.dataset.name = a.name; b.style.setProperty('--a', f.color); return b; };
  const more = () => el('button', { type: 'button', className: 'more', id: 'acnew', onclick: () => show('join') }, el('div', { className: 'acface' }, el('b', { textContent: '+', ariaHidden: 'true' })), el('div', { className: 'tagline' }, el('strong', { textContent: 'New player' })));

  const label = () => { $('acct').textContent = all.on || 'Sign up or log in'; $('acct').classList.toggle('go', !all.on); $('firstlogin').hidden = !!all.on; $('firstlogin').textContent = all.list.length ? 'Log in' : 'Sign up'; };
  const paint = () => {
    const pick = view === 'pick', join = view === 'join', me = view === 'me', form = join || view === 'in', shown = me ? find(all.on) : who; $('account').dataset.view = view;
    $('achead').textContent = { pick: "Who's playing?", in: 'Log in', join: 'Sign up', me: 'Your account' }[view]; $('achead').hidden = view === 'in';
    $('acrow').hidden = form; if (!form) $('acrow').replaceChildren(...all.list.filter(a => a.name !== all.on).sort((a, b) => (b.name === all.last) - (a.name === all.last)).map(card), more());
    $('acme').hidden = pick || join; if (!$('acme').hidden) { const f = fact(shown); $('acwho').textContent = shown.name; $('acrank').textContent = f.text; $('acpic').replaceChildren(face(shown)); $('acpic').style.setProperty('--a', f.color); }
    $('acform').hidden = !form; $('acnamed').hidden = !join; $('acgo').textContent = join ? 'Sign up' : 'Log in'; $('acpass').autocomplete = join ? 'new-password' : 'current-password';
    $('acswap').hidden = !join || !all.list.length || !!all.on; $('acno').hidden = me; $('acno').textContent = G.fresh && !all.on && view !== 'in' ? 'Play without an account' : 'Back'; $('acback').hidden = $('acout').hidden = !me;
    say(join ? 'Keep your password safe. It cannot be reset.' : view === 'in' && !all.on && !G.fresh ? `${G.maker.name} stays on this phone and is back when you log out.` : '');
  };
  const show = to => {
    view = to; const own = (G.maker.name || '').replace(/\W/g, '').slice(0, 16); $('acname').value = to === 'in' ? who.name : to === 'join' && !G.fresh && !all.on && own.length > 2 && !find(own) ? own : ''; $('acpass').value = ''; secret(true); paint();
    if (!$('account').open) open($('account')); else G.motion.slide($('acpanel'), 40);
    // the password box is the one thing to do there; elsewhere a keyboard that jumps up would hide the screen
    (to === 'in' ? $('acpass') : $('achead')).focus({ preventScroll: true });
  };
  const start = () => { if (all.on) { const a = find(all.on), pic = picture(); if (a && pic) { a.pic = pic; try { write(all); } catch (e) { console.error(e); } } } show(all.on ? 'me' : all.list.length ? 'pick' : 'join'); };
  // the page starts over with the other save
  const swap = (to, d) => { write({ ...to, next: d || {} }); location.reload(); };
  // the list with the progress of the player who is in put away
  const kept = () => { if (!all.on) return all.list; const save = bundle(), pic = picture(); return all.list.map(a => a.name === all.on ? { ...a, save, ...(pic ? { pic } : {}) } : a); };

  const join = async (name, pass) => {
    if (!/^\w{3,16}$/.test(name)) return wrong('A name has 3 to 16 letters, numbers or _.'); if (find(name)) return wrong('That name is taken on this phone.'); if (pass.length < 4) return wrong('A password has at least 4 characters.');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16))), a = { name, salt, pass: await scramble(pass, salt), save: null };
    if (all.on) return swap({ ...all, list: [...kept(), a], on: name, last: name });
    const next = { ...all, list: [...all.list, a], on: name, last: name }; write(next); all = next;
    if (G.fresh && !$('firstname').value) $('firstname').value = name; label(); shut($('account')); G.sound.play('gong'); G.motion.burst();
  };
  const enter = async (a, pass) => { if (await scramble(pass, a.salt) !== a.pass) { wrong('That password is not right.'); $('acpass').select(); return; } swap({ ...all, list: kept(), on: a.name, last: a.name, guest: all.on ? all.guest : G.fresh ? null : bundle() }, a.save); };
  $('acform').onsubmit = async e => { e.preventDefault(); if ($('acgo').disabled) return; if (view === 'join' && $('acname').value && !$('acpass').value && document.activeElement === $('acname')) return $('acpass').focus(); $('acgo').disabled = true; try { await (view === 'join' ? join($('acname').value.trim(), $('acpass').value) : enter(who, $('acpass').value)); } catch (e) { console.error(e); say('That could not be saved on this phone.'); } $('acgo').disabled = false; };
  $('acout').onclick = () => { try { swap({ ...all, on: null, guest: null, list: kept() }, all.guest); } catch (e) { console.error(e); say('That could not be saved on this phone.'); } };
  $('acswap').onclick = () => show('pick'); $('acsee').onclick = () => secret($('acpass').type === 'text'); $('acct').onclick = $('firstlogin').onclick = start; $('acback').onclick = () => shut($('account'));
  $('acno').onclick = () => { if (view === 'in' || view === 'join' && all.on) return show(all.on ? 'me' : 'pick'); shut($('account')); };
  // an iPhone scrolls the page to show the box above the keyboard and can leave it there
  $('acname').onblur = $('acpass').onblur = () => scrollTo(0, 0);
  label(); if (G.fresh && !all.on) start(); if (G.fresh && all.on && !$('firstname').value) $('firstname').value = all.on;
  return { greet() { if (swapped && all.on && !G.fresh) { swapped = false; G.dojo.title(`Welcome back, ${all.on}`, 2.6); G.motion.burst(); } } };
}
