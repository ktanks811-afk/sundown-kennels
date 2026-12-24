// Tag team as the player sees it: picking a partner in the fight menu, the Swap and Team buttons, and the partners' health bars. The rules are in team.js.
//   const tag = makeTag(G, saved)    tag.menu(foe, show) draws the choice;  await tag.prepare(foe);  fight.start({ team: tag.spec(foe, rival) })
//   tag.hud(fight, dt)               every frame;  tag.off() after the fight
// Partners: Mako from the start, and every rival of the world once beaten. They fight at the player's own level, with their own element and weapon.
// Saved as `mate` in ninja-game-v1: { on, id }.
import { loadNinja, FORMS, RIVAL } from './ninja-fighter.js';
import { statsFor } from './ninja-forms.js';
import { Arms } from './ninja-arms.js';
import { Tricks } from './ninja-tricks.js';
import { teach } from './poses.js';
import { teachTechs, rivalTechs } from './ninja-techs.js';
import { rivalKin, rivalLook } from './lineage.js';
import { flat } from './skills.js';
import { TOOLS } from './ninja-weapons.js';
import { SAVE, COOL } from './team.js';
import { rivalUlt } from './ult.js';
const $ = id => document.getElementById(id), HURT = /^(Hurt|Stagger|GuardHit)/;
const MAKO = { id: 'mako', name: 'Mako', el: 2, weapon: 'staff', palette: { cloth: ['#0f4c5c', '#f2efe4', '#ff8a3c'], hair: ['#7a2f1a', '#ff9a4a'], glow: '#38c6ff' } };
const CSS = `#tagrow button{min-height:44px}#menu:has(#eat2:not([hidden])) #mates{display:none}#mates{flex-shrink:0;padding:2px 6px 4px}#mates button{flex:none;min-height:44px;border-radius:3px;transform:skewX(-7deg);padding:0 14px 0 20px;background:linear-gradient(90deg,var(--el) 0 9px,#2a1c5c 9px);color:#fff;border:2px solid transparent}#mates button[aria-pressed=true]{background:linear-gradient(90deg,var(--el) 0 9px,#fff 9px);color:#1a1238}
#team{display:none;position:fixed;left:16px;top:132px;pointer-events:none}body.fighting.tagteam #team{display:block}body.won #team,body.feasting #team,body.duo #team,body.pad #team{visibility:hidden}
#team button{position:absolute;top:0;width:62px;height:62px;min-height:0;padding:0;border-radius:50%;font-size:15px;line-height:1.05;color:#fff;background:#1a1238e0;border:3px solid #ffffffa0;pointer-events:auto;touch-action:none;isolation:isolate}#team button::before{content:"";position:absolute;inset:0;border-radius:50%;z-index:-1}#team button[hidden]{display:none}
#tagb{left:0;background:#0f7a5ae8!important;border-color:#8dffd4!important}#tagb::before{background:conic-gradient(#0f0a24d0 calc(var(--cd,0)*360deg),#0000 0)}#duob{left:70px}@container(max-height:350px){#team{top:126px}#team button{width:48px;height:48px;font-size:13px}#duob{left:54px}}#duob::before{background:conic-gradient(var(--c0) calc(var(--full,0)*180deg),#0000 0 180deg,var(--c1) 180deg calc(180deg + var(--full,0)*180deg),#0000 0);opacity:.75}
#team button:is(.held,:active){background:#fff!important;color:#1a1238}#team button.no{opacity:.5}#team .hot{border-color:#fff!important;color:#fff;text-shadow:0 0 5px #000,0 0 3px #000}#duob.hot::before{opacity:1}#team .hot::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:4px solid var(--c0,#8dffd4);animation:cue .5s ease-out infinite;pointer-events:none}
body.fighting.tagteam #combo{left:164px}body.mated :is(#swap,#swapt){visibility:hidden}body.duo :is(#hud,#pad,#swap,#swapt,#combo,#air){visibility:hidden}body.duo.aimed #pad{visibility:visible}body.duo.aimed :is(#stick,#air),body.duo.aimed #acts button:not([data-k=dodge],[data-k=vanish],[data-h=guard]){visibility:hidden}
.mate{display:none;align-items:center;gap:8px;font-size:14px}body.tagteam .mate{display:flex}.mate .bar{width:min(120px,34%);height:9px;border-width:2px}.mate .bar i{background:#5fd35a}#h0 .mate{margin-left:132px}.mate.low .bar i{background:#ff5a3c}.mate.out{opacity:.45}.mate.out span{text-decoration:line-through}.who:last-child .mate{flex-direction:row-reverse}`;

export function makeTag(G, kept, press) {
  const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; }, state = { on: kept?.on === true, id: typeof kept?.id === 'string' ? kept.id : 'mako' };
  document.head.append(el('style', { textContent: CSS }));
  const rings = () => G.explore?.rings || [], ofRing = r => ({ id: `r${r.i}`, name: r.name, el: Math.floor((r.level - 1) / 20), weapon: r.weapon, tool: r.tool, palette: r.palette });
  const list = () => [MAKO, ...rings().filter(r => G.beaten.has(r.i)).map(ofRing), ...(G.pupils?.mates() || [])], chosen = () => list().find(m => m.id === state.id) || MAKO, able = foe => !!foe && !foe.net && !foe.gang && !foe.trial && !foe.camp && !foe.tale && !foe.solo && !foe.free;

  // ---------- the choice in the menu
  const alone = el('button', { id: 'tagoff', textContent: 'Fight alone' }), both = el('button', { id: 'tagon' }), row = el('div', { className: 'row', id: 'tagrow' }, alone, both), rack = el('div', { className: 'rack', id: 'mates' }); $('diff').after(row, rack); let now = null;
  const paint = () => {
    alone.setAttribute('aria-pressed', !state.on); both.setAttribute('aria-pressed', state.on); const c = chosen(), L = list(); both.textContent = state.on ? `Tag team with ${c.name}` : 'Tag team'; rack.hidden = !state.on || L.length < 2 || row.hidden;
    if (!rack.hidden) rack.replaceChildren(...L.map(m => { const b = el('button', { textContent: m.name }); b.style.setProperty('--el', FORMS[m.el * 20].glow[0]); b.setAttribute('aria-pressed', m.id === c.id); b.onclick = () => { const x = rack.scrollLeft; state.id = m.id; if (now) now.pal = null; G.save(); paint(); rack.scrollLeft = x; }; return b; }));
  };
  alone.onclick = () => { state.on = false; G.save(); paint(); }; both.onclick = () => { state.on = true; G.save(); paint(); if (now) prepare(now).catch(() => {}); };

  // ---------- the bodies: two more copies of the rival, made the first time they are needed
  const bodies = []; let making = null;
  const prepare = foe => { if (!state.on || !able(foe)) return Promise.resolve(); return making ||= (async () => { for (let i = 0; i < 2; i++) { const n = await loadNinja(null, { ...RIVAL, cape: !!i, size: i ? 1.06 : 1, from: G.rival, moves: G.hero }); n.show(false); n.travel = false; const A = new Arms(n, G.stage.scene); A.tricks = new Tricks(n, G.stage.scene, G.fx); teach(n); teachTechs(n); G.stage.scene.add(n.object); bodies.push(n); await G.breathe(); } })().catch(e => { console.error(e); making = null; bodies.length = 0; }); };
  const wear = (n, m, level) => { n.dress(null); n.repaint(m.palette); if (n.form) n.powerDown(); n.evolve(rivalLook(m.name, level)); if (m.pupil) G.pupils.wear(n, m.pupil); n.arms.equip(m.weapon || 'fists', { quiet: true }); n.arms.chain?.root.position.set(0, 0, 0); n.arms.tricks.clear(); n.arms.tricks.ready(); };
  const member = (n, m, rank, more) => { const level = m.el * 20 + rank; wear(n, m, level); return { n, name: m.name, level, techs: rivalTechs(level), tint: FORMS[m.el * 20].glow, tool: TOOLS.find(t => t.id === m.tool) || null, pose: G.poses.random(), ultimate: rivalUlt(m.name, FORMS[m.el * 20].element), ...more, kin: m.pupil ? m.kin : more.kin ? rivalKin(m.name, level) : null }; };

  // ---------- buttons and bars
  const tagB = el('button', { id: 'tagb', textContent: 'Swap' }), duoB = el('button', { id: 'duob', textContent: 'Team' }), box = el('div', { id: 'team' }, tagB, duoB); $('pad').before(box);
  for (const [b, k] of [[tagB, 'tag'], [duoB, 'team']]) { b.onpointerdown = e => { e.preventDefault(); b.classList.add('held'); press(k); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => b.classList.remove('held'); b.onclick = e => { if (e.detail === 0) press(k); }; }
  const bars = ['h0', 'h1'].map(id => { const name = el('span'), now = el('i'), e = el('div', { className: 'mate' }, name, el('div', { className: 'bar' }, now)); $(id).append(e); return { e, name, now }; }), text = (b, t) => { if (b.textContent !== t) b.textContent = t; }, cls = (...a) => document.body.classList.toggle(...a);

  return {
    state, list, prepare, able, press, get wanted() { return state.on; }, keep: () => ({ mate: { ...state } }), join(s) { if (s?.mate && typeof s.mate.id === 'string') { state.id = s.mate.id; state.on = s.mate.on === true; } },
    menu(foe, show) { now = show ? foe : null; row.hidden = !show || !able(foe); paint(); if (!row.hidden) prepare(foe); },
    // what Fight.start needs. rival: { level, kin } of the one the player challenged
    spec(foe, rival) {
      if (!state.on || !able(foe) || bodies.length < 2) return null; const mine = chosen(), rank = G.training.level, el = FORMS[mine.el * 20].element, kin = !!rival.kin, skill = G.skills.average;
      // the challenged one brings somebody just as strong
      const others = rings().map(ofRing).filter(m => m.name !== foe.name && m.id !== mine.id), theirs = others[Math.floor(Math.random() * others.length)] || { ...MAKO, id: 'x', name: 'Shade', el: 10, palette: RIVAL.palette };
      return { names: [G.maker.name, foe.name || 'Rival'], mate: member(bodies[0], mine, mine.rank || rank, { stats: mine.stats || statsFor(el, G.training.might(rank, el)), ranks: flat(skill), kin }), second: member(bodies[1], theirs, (rival.level - 1) % 20 + 1, { ranks: rival.ranks, kin }) };
    },
    hud(fight) {
      const T = fight.team; cls('tagteam', !!T); cls('mated', !!T && fight.hero !== fight.player); const D = fight.duo; cls('duo', !!D); cls('aimed', !!D && D.target.side === 0 && D.open); if (!T) return; const S = T.sides[0], me = fight.hero, m = T.mate(0);
      const hurt = HURT.test(me.n.current); tagB.hidden = duoB.hidden = !m; text(tagB, hurt && S.gauge >= SAVE ? 'Save me!' : 'Swap'); tagB.classList.toggle('hot', hurt && S.gauge >= SAVE && !me.down); tagB.style.setProperty('--cd', (hurt ? 0 : S.cool / COOL).toFixed(3)); duoB.style.setProperty('--full', S.gauge.toFixed(3)); duoB.classList.toggle('hot', S.gauge >= 1); if (m) { box.style.setProperty('--c0', FORMS[me.level - 1].glow[0]); box.style.setProperty('--c1', FORMS[m.level - 1].glow[0]); }
      T.sides.forEach((_, i) => { const o = T.other(i), B = bars[i]; B.e.style.display = o ? '' : 'none'; if (!o) return; text(B.name, o.name); B.now.style.transform = `scaleX(${Math.max(0, o.hp / o.full).toFixed(3)})`; B.e.classList.toggle('low', o.hp < 0.3 * o.full); B.e.classList.toggle('out', o.dead); });
    },
    off() { for (const c of ['tagteam', 'mated', 'duo', 'aimed']) cls(c, false); for (const n of bodies) { n.show(false); n.arms.tricks.act = null; } },
  };
}
