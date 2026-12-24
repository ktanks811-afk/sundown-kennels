// The Forms screen: the twenty steps of the one form the ninja has, its own power with every eaten soul in it, what each does in a fight, and a way to feel one before it is reached.
//   makeForms(G, wear)       fills in G.pickForm(n): opens it, on step n when given. wear() puts the form on
// There is nothing to choose: the blood decides (training.form and training.strands in train.js). The column on the left is what the form is made of. The tricks are in form-tricks.js.
import { formWith } from './soul.js';
import { MARK, hue } from './ninja-techfx.js';
import { trickOf } from './form-tricks.js';
import { open, shut } from './duel.js';
const $ = id => document.getElementById(id), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const paint = (f, deg = 135) => `linear-gradient(${deg}deg,${f.hair[0]},${f.glow[0]} 45%,${f.many?.[2] || f.glow[1]} 75%,${f.glow[1]})`;

export function makeForms(G, wear) {
  const T = G.training, { sound, motion } = G; let at = 1; const look = n => formWith(n, G.kin.fight()?.soul), first = () => T.allow() - T.level + 1;
  const detail = () => {
    const f = look(at), k = trickOf(f), D = $('forminfo'), own = at === T.allow(), home = document.body.classList.contains('dojo') && !$('menu').open && !G.duel?.on;
    const use = el('button', { id: 'fuse1', className: 'go', textContent: 'Power up' }), attempt = el('button', { id: 'ftry', textContent: 'Try it' }); use.onclick = () => { shut($('all')); wear(); };
    attempt.onclick = () => { shut($('all')); G.tryForm(at); }; attempt.classList.toggle('later', !G.duel);
    D.style.setProperty('--form', f.glow[0]); D.replaceChildren(el('h2', { textContent: f.name }), el('b', { textContent: k.name }), el('p', { textContent: k.how }), el('b', { className: 'twist', textContent: k.twist.name }), el('p', { textContent: k.twist.text }), ...(f.rank > T.level ? [el('p', { className: 'lock', textContent: `Reach level ${f.rank}` })] : []), el('div', { className: 'do' }, ...(home ? own ? [use, attempt] : [attempt] : []))); D.scrollTop = 0;
  };
  const draw = () => {
    $('alltitle').textContent = 'Your form';
    $('kinds').replaceChildren(...T.strands().map(q => { const b = el('div', {}, el('i', { textContent: MARK[q.el], ariaHidden: 'true' }), el('b', { textContent: q.el }), el('span', { textContent: `${Math.max(1, Math.round(q.k * 100))}%` })); b.style.setProperty('--el', hue(q.el)[0]); b.style.setProperty('--k', q.k); b.dataset.el = q.el; return b; }));
    $('list').replaceChildren(...Array.from({ length: 20 }, (_, i) => { const g = look(first() + i), n = first() + i, b = el('button', { textContent: g.rank }), can = g.rank <= T.level; b.classList.toggle('locked', !can); b.setAttribute('aria-label', `Level ${g.rank}, ${g.name}${can ? '' : ', locked'}`); b.setAttribute('aria-current', n === at); b.style.background = paint(g); b.onclick = () => { at = n; sound.play('dodge'); for (const o of $('list').children) o.setAttribute('aria-current', o === b); detail(); motion.slam($('forminfo').firstChild); }; return b; }));
    detail();
  };
  G.pickForm = (n = T.allow()) => { at = n; T.paint(); if (!$('all').open) open($('all')); draw(); $('kinds').scrollTop = 0; };
  $('close').onclick = () => shut($('all'));
}
