// The name of a new body, slammed onto the screen letter by letter with its sign behind it.
//   const s = slamName({ mark, name, under, colors: [c1, c2], rare, calm, wait, onHit(i, end) })     s.step(dt) every frame, s.end() takes it away
import { raceOf } from './races.js';
export const raceSign = id => raceOf(id)?.mark || '';
let styled = false; const el = (t, o = {}) => Object.assign(document.createElement(t), o);
const CSS = `#newname{position:fixed;inset:0;z-index:4;pointer-events:none;display:grid;justify-items:center;align-content:end;padding-bottom:7%;overflow:hidden;contain:layout paint}
#newname em{position:absolute;left:50%;top:44%;font:900 min(74cqh,330px)/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;color:var(--a);opacity:0;translate:-50% -50%;mix-blend-mode:screen}
#newname p{margin:0;display:flex;transform:rotate(-4deg);transform-origin:50% 100%;font:400 var(--z)/1 Bangers,Impact,sans-serif;white-space:nowrap}
#newname p b{font-weight:400;color:#fff;-webkit-text-stroke:.13em #0d0b14;paint-order:stroke fill;opacity:0;text-shadow:0 .07em 0 var(--a)}#newname.rare p b{color:var(--b);text-shadow:0 .07em 0 var(--a)}
/* the glow lies under the whole word: a glow on each letter is painted over the letters before it */
#newname.rare p::before{content:attr(aria-label);position:absolute;left:0;top:0;z-index:-1;color:transparent;font-kerning:none;text-shadow:0 0 .4em var(--a);opacity:var(--lit,0)}
#newname span{font:400 30px/1.1 Bangers,Impact,sans-serif;color:var(--b);-webkit-text-stroke:5px #0d0b14;paint-order:stroke fill;transform:rotate(-4deg);opacity:0;margin-top:6px}`;
export function slamName({ mark, name, under = '', colors, rare = false, calm = false, wait = 0, onHit }) {
  if (!styled) { styled = true; document.head.append(el('style', { textContent: CSS })); } document.getElementById('newname')?.remove();
  const root = el('div', { id: 'newname', className: rare ? 'rare' : '' }), sign = el('em', { textContent: mark, ariaHidden: 'true' }), line = el('p', { ariaLabel: name }), small = el('span', { textContent: under }), L = [...name].map(c => el('b', { textContent: c === ' ' ? '\u00a0' : c })); line.append(...L); root.append(sign, line, small); root.setAttribute('aria-live', 'polite');
  root.style.setProperty('--a', colors[0]); root.style.setProperty('--b', colors[1]); root.style.setProperty('--z', `min(${(150 / Math.max(5, name.length)).toFixed(1)}cqw,${rare ? 34 : 29}cqh)`); ($('game') || document.body).append(root);
  let t = 0, hit = 0; const gap = Math.min(0.055, 0.42 / L.length), at = i => wait + i * gap, done = at(L.length - 1) + 0.12;
  return {
    step(dt) {
      t += dt; const put = (o, k, from, tilt) => { const u = Math.min(1, Math.max(0, k)), e = 1 - (1 - u) ** 3; o.style.opacity = u > 0 ? Math.min(1, u * 3) : 0; if (!calm) { o.style.scale = from + (1 - from) * e; o.style.rotate = `${tilt * (1 - e)}deg`; } };
      L.forEach((b, i) => { put(b, (t - at(i)) / 0.13, 3.4, i % 2 ? 24 : -24); if (hit === i && t >= at(i) + 0.10) { hit++; if (i % 3 === 0 || i === L.length - 1) onHit?.(i, i === L.length - 1); } }); put(small, (t - done - 0.12) / 0.16, 1.8, 6);
      const u = Math.max(0, t - wait + 0.1); sign.style.opacity = Math.min(1, u * 5) * (0.34 + 0.4 * Math.exp(-u * 4)); if (!calm) sign.style.scale = 1.08 + 0.05 * u + 1.2 * Math.exp(-u * 11);
      if (rare) line.style.setProperty('--lit', Math.min(1, Math.max(0, (t - wait) / (done - wait))).toFixed(2));
      // it shivers once when the last letter is in
      const q = t - done, low = Math.min(1, Math.max(0, (q - 0.45) / 0.3)), sm = 1 - 0.36 * low * low * (3 - 2 * low); if (!calm) line.style.scale = sm; line.style.translate = !calm && q > 0 && q < 0.3 ? `${8 * Math.sin(q * 90) * (1 - q / 0.3)}px ${5 * Math.cos(q * 70) * (1 - q / 0.3)}px` : '';
    },
    end() { root.remove(); },
  };
}
const $ = id => document.getElementById(id);
