// The Forms screen: every form of every element, what it does in a fight, and a way to feel one before it is earned.
//   makeForms(G, choose)       fills in G.pickForm(cb): cb gets the chosen form's number, without it the form is put on at once
// Open are the ninja's own element and those opened by the grind (grind.js) or an eaten soul, up to the level trained to. The tricks are in form-tricks.js.
import { FORMS } from './ninja-fighter.js';
import { trickOf } from './form-tricks.js';
import { open, shut } from './duel.js';
const $ = id => document.getElementById(id), ELS = FORMS.filter(f => f.rank === 1).map(f => f.element), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const paint = (f, deg = 135) => `linear-gradient(${deg}deg,${f.hair[0]},${f.glow[0]} 60%,${f.glow[1]})`;

export function makeForms(G, choose) {
  const T = G.training, { sound, motion } = G; let cb = null, at = 1;
  const rival = i => G.explore?.rings.find(r => r.i === i)?.name, look = n => FORMS[n - 1], openTo = f => T.owns(f.element) && f.rank <= T.level;
  const detail = () => {
    const f = look(at), k = trickOf(f), D = $('forminfo'), can = openTo(f), i = ELS.indexOf(f.element), name = rival(i);
    const use = el('button', { id: 'fuse1', className: 'go', textContent: cb ? 'Choose' : 'Power up' }), attempt = el('button', { id: 'ftry', textContent: 'Try it' }); use.onclick = () => { const go = cb; shut($('all')); choose(at, go); };
    attempt.onclick = () => { shut($('all')); G.tryForm(at); }; attempt.classList.toggle('later', !G.duel); const home = document.body.classList.contains('dojo') && !$('menu').open && !G.duel?.on;
    const need = [!T.owns(f.element) && !G.beaten.has(i) && `Beat ${name || `the ${f.element} rival`} in the world`, !T.owns(f.element) && `${f.element} ${G.grind.pieces(f.element)}/20`, f.rank > T.level && `Reach level ${f.rank}`].filter(Boolean).join('. ');
    D.style.setProperty('--form', f.glow[0]); D.replaceChildren(el('h2', { textContent: f.name }), el('b', { textContent: k.name }), el('p', { textContent: k.how }), el('b', { className: 'twist', textContent: k.twist.name }), el('p', { textContent: k.twist.text }), ...(need ? [el('p', { className: 'lock', textContent: need })] : []), el('div', { className: 'do' }, ...(can ? [use] : []), ...(home ? [attempt] : []))); D.scrollTop = 0;
  };
  const draw = () => {
    const f = look(at), i = ELS.indexOf(f.element); $('alltitle').textContent = `${f.element} forms`;
    $('kinds').replaceChildren(...ELS.map((e, j) => { const own = T.owns(e), g = FORMS[j * 20 + 9], b = el('button', { textContent: e }); b.style.background = own ? paint(g, 100) : ''; b.style.setProperty('--el', g.glow[0]); b.classList.toggle('locked', !own); b.setAttribute('aria-pressed', j === i); b.setAttribute('aria-label', own ? e : `${e}, locked`); b.onclick = () => { at = j * 20 + f.rank; sound.play('dodge'); draw(); motion.slam($('forminfo').firstChild); }; return b; }));
    $('list').replaceChildren(...FORMS.slice(i * 20, i * 20 + 20).map(g => { const b = el('button', { textContent: g.rank }), can = openTo(g); b.classList.toggle('locked', !can); b.setAttribute('aria-label', `Level ${g.rank}, ${g.name}${can ? '' : ', locked'}`); b.setAttribute('aria-current', g.level === at); b.style.background = paint(g); b.onclick = () => { at = g.level; sound.play('dodge'); for (const o of $('list').children) o.setAttribute('aria-current', o === b); detail(); motion.slam($('forminfo').firstChild); }; return b; }));
    detail();
  };
  G.pickForm = (then = null, n = G.level) => { cb = then; at = n; T.paint(); if (!$('all').open) open($('all')); draw(); const E = $('kinds'), b = E.querySelector('[aria-pressed=true]'); E.scrollTop = b.offsetTop - E.clientHeight / 2; };
  $('close').onclick = () => shut($('all'));
}
