// The volume of the opening song, under the sound button of the home screen: minus, five bars, plus. All the way down is off.
//   How it gets louder and quieter is in song.js.
import { song } from './song.js';
const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3l12-2v15a4 3.4 0 1 1-3-3.3V6.5l-6 1V19a4 3.4 0 1 1-3-3.3z"/></svg>';
const CSS = `#side #music{display:flex;align-items:center;width:166px;margin-right:40px;background:linear-gradient(90deg,#ffd23f 0 6px,#1a1238 6px);border:2px solid #1a1238;border-radius:3px;transform:skewX(-9deg);padding-left:6px;animation:fromright .42s .3s cubic-bezier(.2,1.25,.4,1) backwards}
#side #music button{min-width:0;width:44px;min-height:40px!important;margin:0;padding:0;background:none;border:0;transform:none;animation:none;text-align:center;font-size:28px;line-height:1}#side #music button:active,#side #music button.down{background:#33246b}#side #music button:disabled{opacity:.35}
#music span{flex:1;display:flex;align-items:flex-end;justify-content:center;gap:4px;height:22px}#music svg{width:20px;height:20px;fill:#fff;margin-right:3px}#music i{width:8px;background:#ffffff38;border-radius:1px}#music i.on{background:#ffd23f}
@container(max-height:350px){#side #music{margin-right:0}#side button{min-height:35px!important}#side #music button{min-height:33px!important}}
@media(prefers-reduced-motion:reduce){#side #music{animation:none}}`;

export function makeVolume(side) {
  document.head.append(el('style', { textContent: CSS }));
  const bars = Array.from({ length: song.top }, (_, i) => { const b = el('i'); b.style.height = `${8 + i * 3.5}px`; return b; });
  const less = el('button', { textContent: '\u2212' }), more = el('button', { textContent: '+' }), box = el('div', { id: 'music' }, less, el('span', { innerHTML: NOTE }, ...bars), more);
  less.setAttribute('aria-label', 'Song quieter'); more.setAttribute('aria-label', 'Song louder'); box.setAttribute('role', 'group');
  const paint = () => { const n = song.level; bars.forEach((b, i) => b.classList.toggle('on', i < n)); less.disabled = !n; more.disabled = n === song.top; box.setAttribute('aria-label', n ? `Song volume ${n} of ${song.top}` : 'Song off'); };
  const by = d => () => { song.level += d; paint(); }; less.onclick = by(-1); more.onclick = by(1); side.append(box); paint();
}
