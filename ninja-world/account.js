// Accounts kept on this device: a name, a password and a ninja with its own progress for each. Nothing leaves the phone.
//   arrive()         before the game reads its saves: puts the right player's save in place
//   makeAccount(G)   the button and the dialog
// The player who is in has their save in the game's usual places. Everyone else's waits in the account list until they log in.
import { open, shut } from './duel.js';
const $ = id => document.getElementById(id), KEY = 'ninja-accounts-v1', SLOTS = { outfit: 'ninja-outfit-v1', world: 'ninja-world-v1', game: 'ninja-game-v1' };
const blank = () => ({ list: [], on: null, last: '', guest: null }), read = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank(); } }, write = all => localStorage.setItem(KEY, JSON.stringify(all));

// Logging in or out leaves the next save under `next`, because the page that is closing still writes its own on the way out.
export function arrive() {
  try {
    const all = read(); if (!all.next) return;
    for (const k in SLOTS) all.next[k] ? localStorage.setItem(SLOTS[k], JSON.stringify(all.next[k])) : localStorage.removeItem(SLOTS[k]);
    delete all.next; write(all);
  } catch (e) { console.error(e); }
}

const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const scramble = async (pass, salt) => { const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, key, 256)); };

// bundle(): everything the player has right now
export function makeAccount(G, bundle) {
  let all = read(), joining = !all.list.length; const say = t => { $('acsay').textContent = t; }, find = name => all.list.find(a => a.name.toLowerCase() === name.toLowerCase()), secret = on => { $('acpass').type = on ? 'password' : 'text'; $('acsee').textContent = on ? 'Show' : 'Hide'; };
  const paint = () => {
    const word = joining ? 'Sign up' : 'Log in'; $('acct').textContent = all.on || 'Sign up or log in'; $('acct').classList.toggle('go', !all.on); $('firstlogin').hidden = !!all.on;
    $('acform').hidden = !!all.on; $('acin').hidden = !all.on; $('acwho').textContent = all.on || ''; $('achead').textContent = $('acgo').textContent = word; $('acswap').textContent = joining ? 'I have an account' : 'Make an account'; $('acpass').autocomplete = joining ? 'new-password' : 'current-password'; $('acno').textContent = G.fresh ? 'Play without an account' : 'Back';
    say(joining ? 'Keep your password safe. It cannot be reset.' : G.fresh ? '' : `${G.maker.name} stays on this phone and is back when you log out.`);
  };
  const show = join => { joining = join; $('acname').value = join ? '' : all.last; $('acpass').value = ''; $('acstate').textContent = ''; secret(true); paint(); open($('account')); };
  // the page starts over with the other save
  const swap = (to, d) => { write({ ...to, next: d || {} }); location.reload(); };

  const join = async (name, pass) => {
    if (!/^\w{3,16}$/.test(name)) return say('A name has 3 to 16 letters, numbers or _.'); if (pass.length < 4) return say('A password has at least 4 characters.'); if (find(name)) return say('That name is taken on this phone.');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16))), next = { ...all, list: [...all.list, { name, salt, pass: await scramble(pass, salt), save: null }], on: name, last: name }; write(next); all = next;
    if (G.fresh && !$('firstname').value) $('firstname').value = name; paint(); shut($('account')); G.sound.play('gong'); G.motion.burst();
  };
  const enter = async (name, pass) => { const a = find(name); if (!a || await scramble(pass, a.salt) !== a.pass) return say('That name and password do not match.'); swap({ ...all, on: a.name, last: a.name, guest: G.fresh ? null : bundle() }, a.save); };
  $('acform').onsubmit = async e => { e.preventDefault(); $('acgo').disabled = true; try { await (joining ? join : enter)($('acname').value.trim(), $('acpass').value); } catch (e) { console.error(e); say('That could not be saved on this phone.'); } $('acgo').disabled = false; };
  $('acout').onclick = () => { try { swap({ ...all, on: null, guest: null, list: all.list.map(a => a.name === all.on ? { ...a, save: bundle() } : a) }, all.guest); } catch (e) { console.error(e); $('acstate').textContent = 'That could not be saved on this phone.'; } };
  $('acswap').onclick = () => show(!joining); $('acsee').onclick = () => secret($('acpass').type === 'text'); $('acct').onclick = () => show(!all.list.length); $('firstlogin').onclick = () => show(false); $('acno').onclick = $('acback').onclick = () => shut($('account'));
  // an iPhone scrolls the page to show the box above the keyboard and can leave it there
  $('acname').onblur = $('acpass').onblur = () => scrollTo(0, 0);
  paint(); if (G.fresh && !all.on) show(!all.list.length);
}
