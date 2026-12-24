// The player's own songs under the story: which song plays where, and the small list to change it.
//   const tunes = makeTunes(G, saved, score)     tunes.scene(key, song)   tunes.fight(key, song)   tunes.stop()   tunes.step(dt) every frame
//   tunes.voice(file)     a recorded scene: played once, on the same element as the songs, with the quiet music off
//   key is `book.episode`, song the one it has when the player has not picked another. 'none' is the quiet music of story-score.js.
// To put another song somewhere, change `songs` of an episode in its book (story-script.js, book-*.js). To add one, put it in songs/ and in SONGS.
//   drop: seconds until it gets going: a scene starts at the beginning, a fight at the drop. The numbers were measured, not heard.
// Saved as `songs` inside the story's own save: { 'lions.2.fight': 'uh' }.
import { song } from './song.js';
export const SONGS = {
  lions: { name: 'Lions and tigers', drop: 0.63 }, cuh: { name: 'F*** cuh', drop: 0.07 }, uh: { name: 'UHHHHHNN', drop: 17.1 }, wild: { name: 'Runnin me wild', drop: 23.3 }, runnin: { name: 'Runnin from love', drop: 13.2 }, kobe: { name: '24 Kobe love', drop: 38.9 },
  exotic: { name: 'Exotic appeal', drop: 30.4 }, perfect: { name: 'Perfect', drop: 12.05 }, love: { name: 'Love don\u2019t live here', drop: 31.5 }, wrongs: { name: 'Right my wrongs', drop: 18 }, heart: { name: 'I heart u', drop: 33.5 },
};
export const fileOf = id => `songs/${id}.m4a`;
const $ = id => document.getElementById(id), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; }, PART = { scene: 'Story', fight: 'Fight' };
const CSS = `#tune{position:fixed;left:16px;bottom:8px;z-index:3;pointer-events:none;color:#fff;font-weight:700;font-size:17px;line-height:1;padding:6px 14px 6px 10px;background:#0a0716c0;border-left:5px solid #ffd23f;transform:translateX(-120%) skewX(-9deg);transition:transform .35s cubic-bezier(.2,1,.4,1)}#tune.on{transform:skewX(-9deg)}
.tunes{display:inline-flex;gap:8px;margin-left:12px;vertical-align:middle}.tunes button{min-height:54px;padding:0 14px;border-radius:3px;transform:skewX(-9deg);background:#0d0b14e6;border-left:5px solid #ffd23f;text-align:left;font-size:17px;line-height:1.05;max-width:170px;color:#fff}.tunes small{display:block;font-size:14px;color:#ffd45a}
#songs{position:absolute;inset:0;background:#07050ff2;z-index:3;display:grid;grid-template-rows:auto 1fr;padding:12px calc(var(--r) + 18px) 14px calc(var(--l) + 22px);gap:10px;animation:fadein .2s}#songs header{display:flex!important;align-items:center;gap:10px}#songs h2{flex:1;font-size:clamp(28px,9cqh,44px);transform:rotate(-2deg);transform-origin:0 100%}#songs header button{min-height:46px;padding:0 20px;border-radius:3px;transform:skewX(-9deg);background:#ffd23f;color:#0d0b14;font:400 22px/1 Bangers,Impact,sans-serif}
#songs .list{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:9px;overflow-y:auto;align-content:start;padding:4px 6px;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y}#songs .list button{min-height:58px;border-radius:3px;transform:skewX(-6deg);background:#201645;border:2px solid #0000;color:#fff;font-size:19px;font-weight:700;text-align:left;padding:0 16px;line-height:1.05}#songs .list button[aria-pressed=true]{background:#fff;color:#0d0b14;border-color:#ffd23f}`;

export function makeTunes(G, kept, score) {
  document.head.append(el('style', { textContent: CSS })); const tag = el('div', { id: 'tune' }); G.game.insertBefore(tag, $('load')); tag.setAttribute('aria-live', 'polite');
  const mine = {}, take = k => { if (!k || typeof k !== 'object') return; for (const [q, id] of Object.entries(k)) if (/^[a-z]+\.\d\.(scene|fight)$/.test(q) && (SONGS[id] || id === 'none')) mine[q] ||= id; }; take(kept);
  let now = '', part = '', tagT = 0, held = false; const had = new Set();
  const pick = (key, p, usual) => mine[`${key}.${p}`] || usual || 'none';
  // brings a song in ahead of time, so that it starts at once when its scene does
  const fetchAll = ids => { for (const id of ids) if (SONGS[id] && !had.has(id)) { had.add(id); fetch(fileOf(id)).then(r => r.ok ? r.arrayBuffer() : had.delete(id), () => had.delete(id)); } };
  const show = id => { tag.textContent = `\u266a ${SONGS[id].name}`; tag.classList.add('on'); tagT = 3.6; };
  const start = (id, p) => {
    if (id === 'none') return stop(); score.hush = true; const s = SONGS[id], fight = p === 'fight', same = now === id && song.playing === fileOf(id), was = part; now = id; part = p; held = false;
    if (same && was === p) return; song.track(fileOf(id), { from: fight ? s.drop : 0, loop: fight ? s.drop : 0, loud: fight ? 0.9 : 0.6 }); if (G.sound.muted) { held = true; song.rest(true); } else if (!same) show(id);
  };
  const stop = () => { score.hush = false; tag.classList.remove('on'); tagT = 0; if (!now) return; now = part = ''; song.leave(); };
  const api = {
    get now() { return now; }, get part() { return part; }, mine, join: take, keep: () => ({ ...mine }), stop, voice(file) { now = 'voice'; part = 'scene'; score.hush = true; held = false; song.track(file, { loop: null }); if (G.sound.muted) { held = true; song.rest(true); } },
    ready: (key, songs = {}, voices = []) => { for (const f of voices) fetch(f).catch(() => {}); fetchAll(['scene', 'fight'].map(p => pick(key, p, songs[p]))); },
    scene: (key, usual) => start(pick(key, 'scene', usual), 'scene'), fight: (key, usual) => start(pick(key, 'fight', usual), 'fight'),
    // the song keeps up with the sound button
    step(dt) { if (tagT > 0 && (tagT -= dt) <= 0) tag.classList.remove('on'); if (now && held !== G.sound.muted) { held = G.sound.muted; song.rest(held); } if (now && !held && !song.on) score.hush = false; },
    // the buttons beside Play on the episode screen, and the list behind them
    buttons(key, songs = {}, root, again) { return el('span', { className: 'tunes' }, ...['scene', 'fight'].map(p => { const usual = songs[p] || 'none', id = pick(key, p, usual), b = el('button', {}, el('small', { textContent: PART[p] }), `\u266a ${SONGS[id]?.name || 'No song'}`); b.onclick = () => { G.sound.play('dash'); list(key, p, usual, root, again); }; return b; })); },
  };
  const list = (key, p, usual, root, again) => {
    const done = el('button', { textContent: 'Done' }), rows = el('div', { className: 'list' }), box = el('div', { id: 'songs' }, el('header', {}, el('h2', { className: 'big', textContent: `${PART[p]} song` }), done), rows), close = () => { stop(); box.remove(); again(); }; done.onclick = close; api.close = close;
    const paint = () => { const on = pick(key, p, usual); for (const b of rows.children) b.setAttribute('aria-pressed', b.dataset.song === on); };
    for (const id of [...Object.keys(SONGS), 'none']) { const b = el('button', { textContent: SONGS[id]?.name || 'No song' }); b.dataset.song = id; b.onclick = () => { if (id === usual) delete mine[`${key}.${p}`]; else mine[`${key}.${p}`] = id; G.save(); now = ''; if (id === 'none') { song.leave(); score.hush = false; } else start(id, 'fight'); tag.classList.remove('on'); paint(); }; rows.append(b); } paint(); root.append(box);
  };
  return api;
}
