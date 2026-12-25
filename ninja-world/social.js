// Friends, gangs (called crews in the code: a gang there is a group of AI fighters), the world leaderboard and quick chat: the screen behind "Players" and "Friends", and the bubbles over the ninjas.
//   const social = makeSocial(G, net)      made by online.js; net holds what it lends
//   social.open(tab)      'players' (drawn by online.js), 'friends', 'crew' or 'ranks'
//   social.hear           the messages of the game server that belong here
//   social.badge(crew)    the coloured tag of a crew, or '' for somebody without one
//   social.buttons(o)     the buttons that make a friend of another player, or invite them to the gang
//   social.step(dt)       the bubbles
// Friends, crews and scores are in the database (server/social.sql) and need an account; who is on right now comes from the game server.
// There is no typing to strangers: quick chat sends the number of a phrase below. Add new ones at the end, because the number is what travels.
import { call } from './account.js';
import { open, shut } from './duel.js';
import { EMOTES } from './emotes.js';
export const SAYS = ["Let's go!", 'Fight me!', 'Follow me!', 'Help!', 'Good fight!', 'Too easy!', 'Respect.', 'Later!'];
const COLORS = ['#ff3355', '#ff8a2c', '#ffd23f', '#3fdc8a', '#35e0e6', '#3f7bff', '#b06bff', '#ff5fc0', '#ffffff', '#2a2140'], $ = id => document.getElementById(id), HEX = /^#[0-9a-f]{6}$/;
const WHY = {
  session: 'Log in again to use this.', nobody: 'No player has that name.', self: 'That is you.', full: 'Your friends list is full.', theirs: 'Their friends list is full.', many: 'Too many are waiting for an answer.', colour: 'Pick two colors.', has: 'You already have a gang.', name: 'A gang name has 3 to 20 letters.', tag: 'A tag has 2 to 4 letters or numbers.',
  rude: 'Pick another name.', taken: 'That gang name is taken.', tagtaken: 'That tag is taken.', gone: 'That gang is gone.', crewfull: 'That gang is full.', none: 'You have no gang.', theyhave: 'They have a gang already.', leader: 'Only the leader can do that.',
};
const CSS = `#net{width:min(760px,calc(100% - 20px));height:min(480px,calc(100cqh - 16px));padding:12px 16px;gap:8px;overflow:hidden}#nettabs{display:flex;gap:7px;align-items:center}#nettabs button{position:relative;flex:1;min-height:46px;padding:0 4px;font:400 23px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;background:#1e1b27}#nettabs button[aria-pressed=true]{background:#ffd23f;color:#0d0b14}#nettabs #netclose{flex:0 0 84px;font:inherit;background:none;border-color:#8f889f}
[data-n]:not([data-n="0"]):not([hidden])::after{content:attr(data-n);position:absolute;right:-7px;top:-9px;min-width:24px;height:24px;padding:0 5px;box-sizing:border-box;display:grid;place-items:center;background:#ff3355;color:#fff;border:2px solid #0d0b14;font:700 15px/1 inherit;transform:skewX(9deg);z-index:1}#wnet,#hfriends{position:relative}#hfriends{pointer-events:auto}
#net #netlist{flex:1;align-content:start}.netrow.off{--glow:#5a5466;background:linear-gradient(90deg,#5a5466 0 7px,#17141f 7px)}.netrow.off b{color:#cfc9da}.netrow.ask{background:linear-gradient(90deg,#ffd23f 0 7px,#3b3548 7px)}.netrow.me{background:#ffd23f;color:#0d0b14;position:sticky;bottom:0}.netrow.me span{color:#0d0b14}.netrow .mini{padding:0 10px;background:none;border-color:#8f889f}.netrow em{font:400 28px/1 Bangers,Impact,sans-serif;min-width:46px;text-align:right}.netrow .place{min-width:38px;text-align:left}.netrow.k1 .place{color:#ffd23f}.netrow.k2 .place{color:#dfe6f5}.netrow.k3 .place{color:#f0a060}.netrow.me .place{color:#0d0b14}
.crewtag{display:inline-block;padding:1px 8px 0;font:400 .92em/1.2 Bangers,Impact,sans-serif;font-style:normal;letter-spacing:.05em;color:#fff;-webkit-text-stroke:4px #0d0b14;paint-order:stroke fill;text-shadow:none;background:linear-gradient(105deg,var(--c1) 0 52%,var(--c2) 53%);border:2px solid #0d0b14;transform:skewX(-9deg);margin-right:7px;vertical-align:baseline}.netrow .crewtag{transform:none}.traitor{display:inline-block;padding:0 7px;font:400 .8em/1.25 Bangers,Impact,sans-serif;letter-spacing:.04em;background:#1a0208;color:#ff4a5e;border:2px solid #ff1f3d;text-shadow:none;margin-right:6px}
.netform{display:flex;gap:8px;padding:2px 2px 4px}.netform input{font:inherit;font-size:20px;flex:1;min-width:0;height:46px;border-radius:4px;border:2px solid #8f889f;background:#07060b;color:#fff;padding:0 12px;-webkit-user-select:text;user-select:text}.netform input:focus{border-color:#ffd23f;outline:none;box-shadow:0 0 0 2px #ffd23f}.netform button{min-height:46px;border-radius:3px;transform:skewX(-9deg)}.netform .go,.netneed .go{background:#ffd23f;color:#0d0b14;font:400 22px/1 Bangers,Impact,sans-serif;letter-spacing:.03em}
.swatches{display:grid;grid-template-columns:repeat(10,1fr);gap:7px;padding:2px 6px}.swatches button{min-height:38px;padding:0;border:3px solid #0d0b14;border-radius:3px;transform:skewX(-9deg);background:var(--c)!important}.swatches button[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 3px #ffd23f}
.crewhead{display:flex;align-items:center;gap:12px;min-height:66px;padding:0 16px;margin:0 6px;border:3px solid #0d0b14;transform:skewX(-7deg);background:linear-gradient(105deg,var(--c1) 0 40%,var(--c2) 41%)}.crewhead b{flex:1;min-width:0;font:400 36px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;color:#fff;-webkit-text-stroke:7px #0d0b14;paint-order:stroke fill;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.crewhead button{min-height:44px;border-radius:3px;background:#0d0b14e0}
.netneed{display:grid;justify-items:center;gap:14px;padding:26px 0}.netneed p{font-size:21px}.netneed .go{min-height:54px;padding:0 26px;border-radius:3px;transform:skewX(-9deg)}.cuts{display:flex;gap:7px;padding:0 6px 2px}.cuts button{flex:1;min-height:42px;border-radius:3px;transform:skewX(-9deg);background:#1e1b27}.cuts button[aria-pressed=true]{background:#fff;color:#0d0b14}
#says{position:fixed;left:50%;top:62px;translate:-50% 0;z-index:3;display:grid;grid-template-columns:repeat(5,1fr);gap:7px;width:min(530px,calc(100cqw - 24px));padding:10px;background:#0d0b14;border:3px solid #0d0b14;animation:saysin .22s cubic-bezier(.2,1.3,.4,1) backwards}#says[hidden]{display:none}@keyframes saysin{from{translate:-50% -20px;opacity:0}}#says button{min-height:46px;padding:0 3px;border-radius:3px;transform:skewX(-7deg);font-size:17px;line-height:1;background:#2b2735}#says .emote{background:#d7263d}#says[data-page=say] .emote,#says[data-page=emote] .phrase,body:not(.online) #says :is(.phrase,.page){display:none}#says .page{background:none;border-color:#8f889f;grid-column:span 2}#says .page+.page{grid-column:span 3}#says .page[aria-pressed=true]{background:#ffd23f;color:#0d0b14}
.nametag.talks[hidden]{display:none}.bubble{display:block;width:max-content;margin:0 auto 5px;padding:5px 14px 4px;background:#fff;color:#0d0b14;border:3px solid #0d0b14;font:400 25px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;text-shadow:none;transform:skewX(-7deg);animation:slamin .26s cubic-bezier(.3,.8,.4,1) backwards}#mybubble{position:fixed;left:50%;top:22%;translate:-50% 0;pointer-events:none}#mybubble[hidden]{display:none}#feed{position:fixed;left:172px;top:232px;display:grid;gap:4px;justify-items:start;pointer-events:none;font-size:18px}#feed div{background:#0d0b14c9;padding:2px 12px;transform:skewX(-9deg);animation:fromleft .3s cubic-bezier(.2,1.2,.4,1) backwards}#feed b{color:#ffd23f;margin-right:7px}body:is(.fighting,.titan,.shopping,.cine) :is(#says,#feed,#mybubble),body.fighting #wsay{display:none}
@container(max-height:350px){#nettabs button{min-height:40px}#net{padding:8px 12px;gap:6px}#says button{min-height:40px}.crewhead{min-height:52px}}`;

export function makeSocial(G, net) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); const { sound, motion } = G;
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k !== '' && k != null)); return e; };
  let tab = 'players', data = null, board = null, pals = new Map(), cut = 'wins', trouble = '', drawn = '', form = null, busy = false, sure = '', seen = null, paints = false; const session = () => G.account?.session() || null, joined = () => net.joined();
  const say = t => { $('netsay').textContent = trouble = t; }, badge = c => c && HEX.test(c.c1) && HEX.test(c.c2) && /^[A-Z0-9]{2,4}$/.test(c.tag) ? (e => { e.style.setProperty('--c1', c.c1); e.style.setProperty('--c2', c.c2); return e; })(el('i', { className: 'crewtag', textContent: c.tag })) : '';

  const traitor = on => on ? el('i', { className: 'traitor', textContent: 'Traitor' }) : '';

  // ---------- the database
  const count = () => { const n = data ? data.asks.length + data.invites.length : 0; for (const id of ['wnet', 'hfriends']) $(id).dataset.n = n; for (const [k, L] of [['friends', data?.asks], ['crew', data?.invites]]) $('nettabs').querySelector(`[data-tab=${k}]`).dataset.n = L?.length || 0; };
  // new requests are announced once; what was waiting when the game began only shows as a number
  const take = d => { const now = new Set([...d.asks.map(a => `f${a.name}`), ...d.invites.map(i => `c${i.tag}`)]); if (seen && document.body.classList.contains('world') && !document.body.classList.contains('fighting')) { const a = d.asks.find(a => !seen.has(`f${a.name}`)), i = d.invites.find(i => !seen.has(`c${i.tag}`)), f = data && d.friends.find(f => !data.friends.some(o => o.name === f.name) && !data.asks.some(o => o.name === f.name)); if (a) G.explore?.banner(a.shown, 'wants to be friends'); else if (i) G.explore?.banner(i.name, 'wants you in their gang'); else if (f) G.explore?.banner(f.shown, 'is your friend now'); if (a || i || f) sound.play('appear'); } seen = now; data = d; count(); if (busy) drawn = ''; paint(); };      // news from elsewhere waits while somebody types, see paint()
  const db = async (fn, body = {}) => { const s = session(); if (!s) return { error: 'session' }; return call(fn, { p_token: s.token, ...body }); };
  const load = async () => { if (!session()) return; try { const d = await db('nw_social'); if (d.error) return say(WHY[d.error] || ''); take(d); } catch (e) { console.warn(e.message); if (!data) { data = null; say(/ 404/.test(e.message) ? 'This is not open yet.' : 'No connection. Check your internet, then try again.'); } } };
  // one change at a time; whoever it concerns is told by the game server
  const change = async (fn, body, { to, crew, done } = {}) => { if (busy) return; busy = true; try { const d = await db(fn, body); if (d.error) { say(WHY[d.error] || 'That did not work. Try again.'); sound.play('guard'); motion.jolt($('netlist')); } else { say(''); sound.play('appear'); done?.(); take(d); net.send({ t: 'social', ...(to ? { to } : {}), ...(crew ? { crew: true } : {}) }); } } catch (e) { console.warn(e.message); say('No connection. Check your internet, then try again.'); } busy = false; };
  const friend = (what, name) => change('nw_friend', { p_do: what, p_name: name }, { to: name }), crew = (what, more = {}, opt = {}) => change('nw_crew', { p_do: what, ...more }, opt);
  const ranks = async () => { try { board = await call('nw_board', { p_token: session()?.token || null }); drawn = ''; say(''); } catch (e) { console.warn(e.message); say(/ 404/.test(e.message) ? 'This is not open yet.' : 'No connection. Check your internet, then try again.'); } paint(); };

  // ---------- the screen
  const btn = (text, onclick, more = {}) => el('button', { type: 'button', textContent: text, onclick, ...more });
  // what cannot be taken back asks once more on the same button
  const twice = (key, text, go) => btn(sure === key ? 'Sure?' : text, () => { if (sure !== key) { sure = key; drawn = ''; return paint(); } sure = ''; go(); }, { className: 'mini' });
  const row = (who, sub, ...buttons) => el('div', { className: 'netrow' }, badge(who.crew), traitor(who.traitor), el('b', { textContent: who.shown ?? who.name }), el('span', { textContent: sub }), ...buttons);
  const input = (id, label, max, value, more = {}) => el('input', { id, type: 'text', maxLength: max, placeholder: label, ariaLabel: label, value, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', ...more });
  const where = name => { const p = pals.get(name); return !p ? 'Offline' : p[0] ? p[0] : 'Online'; }, here = name => { const p = pals.get(name); return p?.[1] && net.has(p[1]); }, jump = name => pals.get(name)?.[1] ? btn(here(name) ? 'Fly to' : 'Join', () => net.jump(name, pals.get(name)[1]), { className: 'go' }) : '';
  const known = name => data?.friends.some(f => f.name === name), invited = new Set(), invite = name => btn(invited.has(name) ? 'Invited' : 'Invite', () => crew('invite', { p_name: name }, { to: name, done: () => invited.add(name) }), { disabled: invited.has(name) });
  // the ones who are on come first
  const order = L => [...L].sort((a, b) => (pals.has(b.name) ? pals.get(b.name)[0] ? 2 : 1 : 0) - (pals.has(a.name) ? pals.get(a.name)[0] ? 2 : 1 : 0)), dim = (e, name) => { if (!pals.has(name)) e.classList.add('off'); return e; };
  const VIEWS = {
    friends() {
      const box = input('palname', 'Player name', 16, form?.pal || '', { oninput() { form = { ...form, pal: this.value }; } }), add = () => { const n = box.value.trim().replace(/\s+/g, '_'); if (!/^\w{3,16}$/.test(n)) return say(WHY.nobody); change('nw_friend', { p_do: 'ask', p_name: n }, { to: n, done() { form = null; say(''); } }); }; box.onkeydown = e => { if (e.key === 'Enter') { box.blur(); add(); } };
      return [el('div', { className: 'netform' }, box, btn('Add', add, { className: 'go' })), ...data.asks.map(a => { const e = row(a, 'wants to be friends', btn('Accept', () => friend('yes', a.name), { className: 'go' }), btn('No', () => friend('no', a.name), { className: 'mini' })); e.classList.add('ask'); return e; }),
        ...order(data.friends).map(f => dim(row(f, where(f.name), jump(f.name), data.crew && !f.crew ? invite(f.name) : '', twice(`f${f.name}`, 'Remove', () => friend('drop', f.name))), f.name)), ...data.sent.map(n => { const e = row({ name: n }, 'Asked'); e.classList.add('off'); return e; })];
    },
    crew() {
      const C = data.crew, asks = data.invites.map(i => { const e = row({ name: i.name, crew: i }, 'wants you', btn('Join', () => crew('join', { p_tag: i.tag }, { crew: true }), { className: 'go' }), btn('No', () => crew('refuse', { p_tag: i.tag }), { className: 'mini' })); e.classList.add('ask'); return e; });
      const swatches = k => el('div', { className: 'swatches' }, ...COLORS.map(c => { const b = btn('', () => { form = { ...form, [k]: c }; drawn = ''; if (C) crew('paint', { p_c1: form.c1, p_c2: form.c2 }, { crew: true }); else paint(); }, { ariaLabel: `Color ${c}` }); b.style.setProperty('--c', c); b.setAttribute('aria-pressed', c === form[k]); return b; }));
      const head = (c, ...more) => { const e = el('div', { className: 'crewhead' }, badge(c), el('b', { textContent: c.name }), ...more); e.style.setProperty('--c1', c.c1); e.style.setProperty('--c2', c.c2); return e; };
      if (!C) {
        form = { name: '', tag: '', c1: COLORS[6], c2: COLORS[2], ...form }; const show = () => { const h = $('netlist').querySelector('.crewhead'); h?.replaceWith(head({ name: form.name || 'Your gang', tag: form.tag || 'TAG', c1: form.c1, c2: form.c2 })); };
        const name = input('crewname', 'Gang name', 20, form.name, { oninput() { form.name = this.value; show(); } }), tag = input('crewtag', 'Tag', 4, form.tag, { oninput() { form.tag = this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); show(); } }); tag.style.flex = '0 0 110px';
        return [...asks, head({ name: form.name || 'Your gang', tag: form.tag || 'TAG', c1: form.c1, c2: form.c2 }), el('div', { className: 'netform' }, name, tag, btn('Make gang', () => crew('make', { p_name: form.name, p_tag: form.tag, p_c1: form.c1, p_c2: form.c2 }, { done() { form = null; motion.burst(); } }), { className: 'go' })), swatches('c1'), swatches('c2')];
      }
      if (paints) form = { ...form, c1: C.c1, c2: C.c2 }; const me = session()?.name;
      return [head(C, C.mine ? btn('Colors', () => { paints = !paints; drawn = ''; paint(); }) : '', twice('leave', 'Betray', () => crew('betray', {}, { crew: true, done() { sound.play('roar', { depth: 1, level: 200 }); motion.burst('#ff1f3d', 1); } }))), ...(paints && C.mine ? [swatches('c1'), swatches('c2')] : []), ...order(C.members).map(m => { const own = m.name === me, e = row(m, [m.lead && 'Leader', `${m.wins} ${m.wins === 1 ? 'win' : 'wins'}`, own ? '' : where(m.name)].filter(Boolean).join(', '), own ? '' : jump(m.name)); return own ? e : dim(e, m.name); })];
    },
    ranks() {
      const B = board[cut], line = (k, n, who, me) => { const e = el('div', { className: `netrow k${k}` }, el('em', { className: 'place', textContent: k }), badge(who.crew), traitor(who.traitor), el('b', { textContent: who.name }), el('span'), el('em', { textContent: n })); if (me) e.classList.add('me'); return e; };
      return [el('div', { className: 'cuts' }, ...[['wins', 'Wins'], ['best', 'Win streak'], ['souls', 'Souls eaten'], ['waves', 'Waves']].map(([k, t]) => { const b = btn(t, () => { cut = k; drawn = ''; paint(); }); b.setAttribute('aria-pressed', k === cut); return b; })), ...B.l.map(r => line(r.k, r.n, r, r.me)), ...(B.me && !B.l.some(r => r.me) ? [line(B.me.k, B.me.n, { name: session()?.name || '', crew: data?.crew }, true)] : []), ...(B.l.length ? [] : [el('div', { className: 'netneed' }, el('p', { textContent: 'Nobody yet. Be the first.' }))])];
    },
  };
  const need = () => el('div', { className: 'netneed' }, el('p', { textContent: 'You need an account for this.' }), btn($('acct').textContent, () => { shut($('net')); if (document.body.classList.contains('world')) { $('home').click(); setTimeout(() => $('acct').click(), 900); } else $('acct').click(); }, { className: 'go' }));
  const paint = () => {
    if (!$('net').open) return; for (const b of $('nettabs').querySelectorAll('[data-tab]')) { b.setAttribute('aria-pressed', b.dataset.tab === tab); if (b.dataset.tab === 'players') b.hidden = !joined(); } if (tab === 'players') return net.paint();
    const locked = tab !== 'ranks' && !session(), ready = tab === 'ranks' ? board : data, key = JSON.stringify([tab, cut, locked, !!ready, sure, paints, [...invited], tab === 'ranks' ? board : [data, [...pals], net.ids()]]); if (key === drawn) return; if ($('netlist').contains(document.activeElement) && document.activeElement.tagName === 'INPUT' && drawn && !busy) return;
    drawn = key; const top = $('netlist').scrollTop; $('netlist').replaceChildren(...(locked ? [need()] : ready ? VIEWS[tab]() : [])); $('netlist').scrollTop = top; $('netsay').textContent = trouble || (locked || ready ? '' : 'One moment');
  };
  const to = t => { tab = t; drawn = ''; net.stale(); sure = ''; paints = false; trouble = ''; $('netsay').textContent = ''; $('netlist').replaceChildren(); $('netlist').scrollTop = 0; paint(); if (t === 'ranks') ranks(); else if (t !== 'players') { load(); net.send({ t: 'pals' }); } };
  $('nettabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b && b.dataset.tab !== tab) to(b.dataset.tab); });

  // ---------- quick chat
  const mine = el('div', { id: 'mybubble', hidden: true }), feed = el('div', { id: 'feed' }), panel = el('div', { id: 'says', hidden: true }); $('whud').append(feed, mine, panel); let mineT = 0, rest = 0;
  const speak = i => { panel.hidden = true; if (rest > 0) return; rest = 1.2; net.send({ t: 'say', i }); mine.replaceChildren(el('i', { className: 'bubble', textContent: SAYS[i] })); mine.hidden = false; mineT = 3; sound.play('appear'); };
  // two pages, phrases and emotes; the last one used comes back. Alone in the world there are only emotes
  const page = p => { panel.dataset.page = p; for (const b of panel.querySelectorAll('.page')) b.setAttribute('aria-pressed', b.dataset.to === p); }, turn = (p, t) => { const b = btn(t, () => page(p), { className: 'page' }); b.dataset.to = p; return b; };
  panel.append(turn('say', 'Say'), turn('emote', 'Emotes'), ...SAYS.map((t, i) => btn(t, () => speak(i), { className: 'phrase' })), ...EMOTES.map(([m, t]) => btn(t, () => { panel.hidden = true; if (G.explore.emote(m) && m[0] !== 'E') sound.play('dodge'); }, { className: 'emote' }))); page('emote');
  $('wsay').onclick = () => { if (!document.body.classList.contains('online')) page('emote'); panel.hidden = !panel.hidden; }; addEventListener('pointerdown', e => { if (!panel.hidden && !e.target.closest?.('#says,#wsay')) panel.hidden = true; }, true);

  count(); setTimeout(load, 2500);
  return {
    get tab() { return tab; }, to, paint, badge, traitor, load, get data() { return data; }, open(t) { if (!$('net').open) open($('net')); $('net').focus({ preventScroll: true }); to(t); }, hush() { panel.hidden = mine.hidden = true; feed.replaceChildren(); }, trouble: say,
    buttons(o) { const n = o.me.acc; if (!n || !data) return []; const L = data.crew && !o.me.crew ? [invite(n)] : []; if (known(n)) return L; if (data.asks.some(a => a.name === n)) return [btn('Accept', () => friend('yes', n)), ...L]; const sent = data.sent.includes(n); return [btn(sent ? 'Asked' : 'Add', () => friend('ask', n), { disabled: sent }), ...L]; },
    state: () => JSON.stringify([data?.friends.map(f => f.name), data?.asks, data?.sent, data?.crew?.tag, [...invited]]),
    hear: {
      you() {}, social() { load(); }, pals(m) { if (!Array.isArray(m.l)) return; pals = new Map(m.l.filter(q => Array.isArray(q)).map(([n, room, id]) => [String(n), [String(room || ''), +id || 0]])); paint(); },
      say(m) { const o = net.get(m.id), t = SAYS[m.i]; if (!o || !t) return; o.said = { t, left: 3.2 }; if (o.tag && !o.tag.hidden) sound.play('appear'); else if (o.far < 1500) { const e = el('div', {}, el('b', { textContent: o.me.name }), t); feed.append(e); while (feed.children.length > 3) feed.firstChild.remove(); setTimeout(() => e.remove(), 4000); } },
    },
    // what somebody says hangs over their name
    bubble(o, dt) { const s = o.said; if (!s) return; s.left -= dt; if (!s.on) { o.tag.querySelector('.bubble')?.remove(); o.tag.prepend(el('i', { className: 'bubble', textContent: s.t })); s.on = true; } if (s.left <= 0) { o.tag.querySelector('.bubble')?.remove(); o.said = null; } },
    step(dt) { rest -= dt; if (mineT > 0 && (mineT -= dt) <= 0) mine.hidden = true; },
  };
}
