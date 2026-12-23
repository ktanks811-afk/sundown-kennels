// The radio of the open world: the player's own songs while roaming, also through the fights out there. The story and the home screen stay without it.
//   const radio = makeRadio(G, saved)     radio.step(dt) every frame     radio.next() radio.toggle() radio.open()
//   To add a song: put it in songs/ and in SONGS of tunes.js, then name it in a station here. Songs in no other station still play on the first one.
//   Every song of a station is heard once before one comes back. Saved as `radio`: { on, station, song }.
//   It plays on the element of song.js, the only one an iPhone lets make a sound, so whatever else needs that element simply takes it: the radio waits, and goes on where it was.
import { song } from './song.js';
import { SONGS as OWN, fileOf } from './tunes.js';
import { open, shut } from './duel.js';
// the opening song is much louder than the others: songs/soreal.m4a is a copy brought down to them, because an iPhone does not let a page change the volume
export const SONGS = { soreal: { name: 'So real' }, ...OWN };
export const STATIONS = [
  { id: 'all', name: 'Trap Alchemy FM', songs: Object.keys(SONGS) },
  { id: 'hype', name: 'Hype', songs: ['cuh', 'lions', 'uh', 'wild', 'soreal'] },
  { id: 'love', name: 'Love', songs: ['kobe', 'runnin', 'love', 'heart', 'wrongs', 'perfect', 'exotic'] },
];
const LOUD = 0.6, WAIT = 0.8, $ = id => document.getElementById(id), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const pic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, PIC = { play: 'M6 3l15 9-15 9z', pause: 'M5 3h5v18H5zM14 3h5v18h-5z', next: 'M3 3l11 9-11 9zM16 3h5v18h-5z', back: 'M21 3L10 12l11 9zM3 3h5v18H3z', radio: 'M18 1l1 2-9 4h11l1 1v13l-1 1H3l-1-1V8l1-1zM8 10a5 5 0 100 9 5 5 0 000-9zm0 3a2 2 0 110 4 2 2 0 010-4zm7-2v2h5v-2zm0 4v2h5v-2z' };
const CSS = `#dial{position:fixed;left:22px;top:178px;display:flex;align-items:center;gap:8px;z-index:1}#dial button{width:52px;height:52px;min-height:0;padding:0;border-radius:50%;background:#1a1238c9;border:3px solid #ffffffc0}#dial svg,#deck svg{display:block;width:26px;height:26px;margin:auto;fill:currentColor;fill-rule:evenodd;pointer-events:none}#dial.on #radiogo{border-color:#ffd23f;color:#ffd23f}#dial:not(.on) #radionext{display:none}#dial #radionext{width:46px;height:46px}#dial #radionext svg{width:19px;height:19px}
#dial b{position:absolute;left:calc(100% + 10px);white-space:nowrap;font-size:18px;line-height:1;padding:8px 14px;background:#0a0716d0;border-left:5px solid #ffd23f;transform:translateX(-14px) skewX(-9deg);opacity:0;transition:transform .3s cubic-bezier(.2,1,.4,1),opacity .25s;pointer-events:none}#dial b.on{opacity:1;transform:skewX(-9deg)}body.titan #dial{display:none}@container(max-height:350px){#dial{top:171px}#dial button,#dial #radionext{width:38px;height:38px}#dial #radiogo svg{width:20px;height:20px}}
body.pad #dial #radionext{display:none}
#radio{height:fit-content;max-height:calc(100cqh - 20px);margin:auto;border-radius:14px;padding:14px 18px;gap:12px;width:min(760px,calc(100% - 24px))}#radio #radioout{width:auto;padding:0 18px;margin-left:8px}#radio button{border-radius:3px;transform:skewX(-6deg)}
#deck{display:flex;align-items:center;gap:10px}#deck b{flex:1;font:400 30px/1.05 Bangers,Impact,sans-serif;letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#ffd23f}#deck button{width:62px;height:54px;padding:0}#deck #radioplay{width:84px;background:#ffd23f;color:#1a1238}
#bars{display:flex;align-items:flex-end;gap:4px;height:34px;flex:none}#bars i{width:6px;height:100%;background:#ffd23f;transform-origin:50% 100%;transform:scaleY(.14)}#radio.on #bars i{animation:bars .7s infinite alternate ease-in-out}#bars i:nth-child(2){animation-duration:.45s!important}#bars i:nth-child(3){animation-duration:.58s!important}#bars i:nth-child(4){animation-duration:.38s!important}#bars i:nth-child(5){animation-duration:.64s!important}@keyframes bars{to{transform:scaleY(1)}}
#stations{display:flex;gap:8px}#stations button{flex:1 1 auto;min-height:48px;font:400 21px/1 Bangers,Impact,sans-serif;letter-spacing:.03em}#tracks{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;overflow-y:auto;padding:2px 6px 4px;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y}#tracks button{min-height:50px;text-align:left;padding:0 14px;line-height:1.05;background:#201645;border-color:#0000}#tracks button[aria-pressed=true],#stations button[aria-pressed=true]{background:#fff;color:#1a1238;border-color:#ffd23f}
@media(prefers-reduced-motion:reduce){#radio.on #bars i{animation:none;transform:scaleY(.6)}}`;

export function makeRadio(G, kept) {
  const { sound } = G, S = { on: true, station: 'all', song: '' }; let queue = [], heard = [], at = 0, wait = 0, playing = false, failed = 0, rest = 0, nextIn = false, tagT = 0;
  const take = k => { if (!k || typeof k !== 'object') return; S.on = k.on !== false; if (STATIONS.some(s => s.id === k.station)) S.station = k.station; if (SONGS[k.song]) S.song = k.song; };
  take(kept); document.head.append(el('style', { textContent: CSS }));
  const songs = () => STATIONS.find(s => s.id === S.station).songs, mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // the songs still to come: refilled before it runs out, and never the same song twice in a row
  const fill = () => { if (queue.length) return; queue = mix(songs()); if (queue[0] === S.song && queue.length > 1) queue.push(queue.shift()); };
  const file = () => fileOf(S.song), mine = () => song.playing === file();
  if (!songs().includes(S.song)) { S.song = ''; } fill(); S.song = queue.shift(); // every start of the game opens with another song

  // ---------- the button in the world, and the radio itself
  const go = el('button', { id: 'radiogo', innerHTML: pic(PIC.radio) }), skip = el('button', { id: 'radionext', innerHTML: pic(PIC.next) }), tag = el('b'), dial = el('div', { id: 'dial' }, go, skip, tag); go.setAttribute('aria-label', 'Radio'); skip.setAttribute('aria-label', 'Next song'); tag.setAttribute('aria-live', 'polite'); $('whud').append(dial);
  const out = el('button', { id: 'radioout', textContent: 'Close' }), name = el('b'), back = el('button', { innerHTML: pic(PIC.back) }), play = el('button', { id: 'radioplay' }), on = el('button', { innerHTML: pic(PIC.next) }), bands = el('div', { id: 'stations' }), list = el('div', { id: 'tracks' });
  back.setAttribute('aria-label', 'Song before'); on.setAttribute('aria-label', 'Next song');
  const box = el('dialog', { id: 'radio' }, el('div', { id: 'deck' }, el('div', { id: 'bars', innerHTML: '<i></i>'.repeat(5) }), name, back, play, on, out), bands, list); box.setAttribute('aria-label', 'Radio'); G.game.append(box);
  for (const s of STATIONS) { const b = el('button', { textContent: s.name }); b.dataset.id = s.id; b.onclick = () => tune(s.id); bands.append(b); }
  const press = (b, v) => { if (b.getAttribute('aria-pressed') !== String(v)) b.setAttribute('aria-pressed', v); };
  const paint = () => {
    const live = S.on && !sound.muted; dial.classList.toggle('on', live); box.classList.toggle('on', live); name.textContent = SONGS[S.song].name; play.innerHTML = pic(live ? PIC.pause : PIC.play); play.setAttribute('aria-label', live ? 'Pause' : 'Play'); for (const b of bands.children) press(b, b.dataset.id === S.station);
    if (list.dataset.of !== S.station) { list.dataset.of = S.station; list.replaceChildren(...songs().map(id => { const b = el('button', { textContent: SONGS[id].name }); b.dataset.id = id; b.onclick = () => { queue = queue.filter(q => q !== id); start(id); }; return b; })); } for (const b of list.children) press(b, b.dataset.id === S.song);
  };
  const say = () => { tag.textContent = `\u266a ${SONGS[S.song].name}`; tag.classList.add('on'); tagT = 3.4; };

  // ---------- what is on
  const begin = () => { playing = true; nextIn = false; wait = 0; song.track(file(), { from: at, loop: null, loud: LOUD }); };
  // a song from its beginning; asking for one also turns the radio, and the game's sound, on
  const start = (id, asked = true) => { if (asked) { heard.push(S.song); if (heard.length > 30) heard.shift(); failed = rest = 0; } S.song = id; at = 0; if (asked) wake(); if (S.on && !sound.muted && free()) { begin(); say(); } paint(); G.save(); };
  const wake = () => { S.on = true; if (sound.muted) G.soundOn(); };
  const forth = (asked = true) => { fill(); if (!asked) heard.push(S.song); start(queue.shift(), asked); };
  const tune = id => { if (id === S.station) return; S.station = id; queue = []; sound.play('dash'); if (songs().includes(S.song)) { fill(); queue = queue.filter(q => q !== S.song); wake(); paint(); G.save(); } else forth(); };
  const halt = () => { if (mine()) { at = song.time ?? at; song.leave(); } playing = false; };
  // in the open world, also in a fight there, unless a story is being told
  const free = () => { const c = document.body.classList; return c.contains('world') && !c.contains('taling') && !G.story?.on && !G.story?.singing; };
  const api = {
    get on() { return S.on; }, get song() { return S.song; }, get station() { return S.station; }, get playing() { return playing && mine(); },
    next: () => forth(), toggle() { if (S.on && !sound.muted) { S.on = false; halt(); } else wake(); paint(); G.save(); },
    before() { if ((song.time ?? 0) > 4 || !heard.length) return start(S.song); const id = heard.pop(); queue.unshift(S.song); start(id); heard.pop(); },
    open() { paint(); open(box); },
    step(dt) {
      if (tagT > 0 && (tagT -= dt) <= 0) tag.classList.remove('on'); if (dial.classList.contains('on') !== (S.on && !sound.muted)) paint();
      if (!(S.on && !sound.muted && free())) { wait = 0; if (playing) { if (G.story?.tunes?.now) playing = false; else halt(); } return; }
      if (playing && !mine()) { playing = false; wait = 0; }
      if (!playing) { if ((wait += dt) < WAIT || rest > 0 && (rest -= dt) > 0) return; begin(); if (!at) say(); return; }     // the song before it fades out first
      if (song.failed) { playing = false; wait = 0; rest = ++failed < songs().length ? 1 : 30; if (failed >= songs().length) failed = 0; fill(); S.song = queue.shift(); at = 0; paint(); return; }      // no connection, and this one is not on the phone yet
      const t = song.time; if (t !== null) { at = t; if (t > 1) failed = 0; if (t > 12 && !nextIn) { nextIn = true; fill(); fetch(fileOf(queue[0])).then(r => r.arrayBuffer()).catch(() => {}); } }
      if (song.ended) forth(false);
    },
    keep: () => ({ radio: { ...S } }), join(d) { if (!d?.radio) return; const was = S.song; take(d.radio); S.song = songs().includes(was) ? was : songs()[0]; queue = []; paint(); },
  };
  go.onclick = () => { sound.play('dash'); api.open(); }; skip.onclick = on.onclick = api.next; back.onclick = api.before; play.onclick = api.toggle; out.onclick = () => shut(box);
  addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || !free() || document.body.classList.contains('fighting') || e.target.closest?.('input,textarea')) return; if (box.open) { if (e.code === 'KeyR') shut(box); return; } if (document.querySelector('dialog[open]') || $('atlas').classList.contains('on') || document.body.classList.contains('shopping')) return; if (e.code === 'KeyR') api.open(); if (e.code === 'KeyN') api.next(); });
  paint(); return api;
}
