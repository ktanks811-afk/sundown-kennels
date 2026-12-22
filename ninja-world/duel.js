// A duel as the player sees it: menu, bars, thumb stick, buttons and camera. The rules are in ninja-fight.js.
//   duel.offer({ title, text, name, palette, level, difficulty, worth, onStart, onEnd, onLeave })   opens the menu; leave out difficulty to let the player choose. worth: training points for a win, by difficulty; purse: coins, the same way; weapon, tool: what the rival carries, by id
//   duel.versus(foe)          starts at once against another player (online.js): foe.net carries the blows, onAgain asks for a rematch, note and gone change the last screen
//   foe.tale(got)              a story fight (story.js): called instead of the result once it is won; foe.breakAt: at this share of the rival's health already. foe.kin, form, air, line: their blood, a form they begin in, a start in the sky, and what they say
//   duel.consume(soul, done)  the soul-eating scene by itself, after a story fight
//   duel.devoured()           the other player eats the soul of this one, see feast.js; here it is only watched
//   duel.update(dt, camera)     runs the fight and points the camera, in stage coordinates
import * as THREE from 'three';
import { FORMS, RIVAL } from './ninja-fighter.js';
import { SIGNATURES } from './ninja-specials.js';
import { Fight, COST } from './ninja-fight.js';
import { flat } from './skills.js';
import { TRICKS } from './form-tricks.js';
import { makeWreck } from './wreck.js';
import { bodyLook, rivalKin } from './lineage.js';
import { RACES, raceOf, formName } from './races.js';
import { formOf } from './ninja-forms.js';
import { nextForm } from './race-fight.js';
import { makeWild } from './beast-duel.js';
import { makeFeast } from './feast.js';
import { makeTag } from './tag.js';
import { makeAuto } from './auto.js';
import { makeUlts } from './ult-fight.js';
import { rivalUlt } from './ult.js';
import { hybridName, tones, elementAt } from './soul.js';
import { WEAPONS, TOOLS } from './ninja-weapons.js';
import { TECHS } from './techs.js';
import { MARK as ULTMARK, hue as ultHue } from './ninja-techfx.js';
import { shot as techView, techReady, warm } from './ninja-techs.js';
const $ = id => document.getElementById(id);
export const open = d => { d.show(); $('shade').hidden = false; }, shut = d => { d.close(); $('shade').hidden = !document.querySelector('dialog[open]'); };

export function makeDuel(G) {
  const { hero, rival, fx, sound, stage, view, touch, calm, motion } = G; const A0 = G.armory; let warmed = false, punch = 0, eyes = -99, hits = 0, orbit = null, wide = 0, high = 0; let cut = false, ultLast = false, on = false, foe = null, again = false, paused = false, bannerT = 0, shake = 0, clock = 0, word = '', alone = false, grown = [], judging = false, staged = false;
  const pad = { x: 0, y: 0, guard: false, charge: false }, keys = new Set(), held = new Set(), stick = new THREE.Vector2(), input = { move: new THREE.Vector3(), guard: false, charge: false }, H = ['h0', 'h1'].map(id => ({ name: $(id).querySelector('b'), lag: $(id).querySelector('.lag'), hp: $(id).querySelector('.hp .now'), en: $(id).querySelector('.en .now') }));
  const say = (t, s = 1.2, small = false) => { const b = $('banner').firstElementChild; b.textContent = t; b.classList.toggle('trick', small); b.classList.add('on'); motion.slam(b); bannerT = s; };
  const drop = () => { keys.clear(); held.clear(); Object.assign(pad, { x: 0, y: 0, guard: false, charge: false }); stick.set(0, 0); $('stick').firstElementChild.style.transform = ''; fight.sky.input.rise = 0; document.querySelectorAll('#acts .held, #air .held').forEach(b => b.classList.remove('held')); };
  const formText = () => { const f = FORMS[G.level - 1]; $('mform').textContent = `Level ${f.rank}. ${f.name}`; };
  const menu = (title, text) => {
    drop(); $('mt').textContent = title; if (ate) text = [ate, text].filter(Boolean).join(' '); if (alone || word) text = [text, word].filter(Boolean).join(' '); $('mp').textContent = text; $('mp').hidden = !text; $('begin').hidden = alone; $('begin').disabled = false; formText(); $('mline').hidden = paused || alone; tag.menu(foe, !paused && !alone); $('begin').textContent = paused ? 'Keep fighting' : again ? 'Fight again' : 'Start'; $('leave').textContent = on ? 'Leave the fight' : 'Not now';
    $('fate').hidden = !judging; eatAgain.hidden = paused || !prey; $('mgo').hidden = judging; $('diff').hidden = paused || foe.difficulty !== undefined; $('diff').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === G.difficulty)); if (!$('menu').open) open($('menu'));
  };
  const onEvent = (type, who, d) => {
    auto.note(type, who, d);
    if (type === 'ko') offerSoul(who); if (type === 'devour') devour(); if (type === 'result') hideSoul();
    const mine = who === fight.hero;
    if (type === 'ready') say('Ready', 1.3); if (type === 'fight') { say('Fight!', 0.8); motion.burst(); } if (type === 'ko') { say('K.O.', 2.2); motion.burst(); punch = 1.6; }
    if (type === 'damage' && d > 4) { motion.jolt(H[who.side].hp.parentNode, Math.min(1.6, 0.4 + d / 60)); punch = Math.max(punch, Math.min(1, d / 70)); }
    if (type === 'special') { say(SIGNATURES[d], 1.1); motion.burst(); } if (type === 'tech') { say(d === 'fuse' ? who.fuse?.name || 'Fusion' : TECHS[d].name, 0.9); motion.burst(d === 'cursed' || d === 'threads' ? '#ff1f3d' : undefined); } if (type === 'locked' && who) { say(who === fight.hero ? 'You won the clash!' : 'Overpowered', 0.9); punch = 1.6; } if (type === 'art') { say(d.art, 0.8); motion.burst(who.n.arms.color); } if (type === 'crash') { say('Smash!', 0.6); punch = 0.9; } if (type === 'clash') { say('Clash!', 0.6); punch = 0.8; } if (type === 'dodged' && mine) say('Dodged', 0.5); if (type === 'repel' && mine) say('Repelled!', 0.7);
    if (type === 'awaken') { say(raceOf(formOf(d).race).mark, 1.1); motion.burst(formOf(d).glow[0], 1); if (!calm) fight.stare(who); }
    if (type === 'racetrick' && mine) { say(d.name, 0.7); motion.burst(who.form.glow[0], 0.45); }
    if (type === 'takeoff') { punch = 1.2; motion.burst(who.colors[0], 0.8); } if (type === 'pierced') { say('Crash!', 0.8); punch = 1.6; motion.burst('#fff', 1); } if (type === 'recovered' && mine) say('Recovered!', 0.7); if (type === 'chase' && mine) motion.burst(who.colors[0], 0.7);
    if (type === 'ultready') { motion.burst(who.colors[0], 0.5); motion.pop(ultB, 1.6); } if (type === 'perfect') say('Perfect!', 1); if (type === 'braced') say('Braced!', 1);
    if (type === 'ult') { bannerT = 0; $('banner').firstElementChild.classList.remove('on'); G.cutin.clear(); drop(); }
    if (type === 'fight' && foe.ult) { fight.hero.ult = 1; fight.press('ult'); }
    if (type === 'risen') { say('Not yet', 1); motion.burst('#4dffc8', 1); punch = 1.2; }
    if (type === 'trick') { say(TRICKS[d].name, 0.9, true); motion.burst(who.colors[1]); punch = Math.max(punch, 0.8); }
    if (type === 'stage' && d.stage === 'burst') { say(d.form.name, d.form.race ? 1.8 : 1.3); motion.burst(d.form.race ? d.form.glow[0] : '#fff', d.form.race ? 1 : 0.75); if (d.form.race) punch = 1.4; stage.tone.set(d.form.glow[0]); }
    if (type === 'tag') { say(`${who.name}!`, 0.8); motion.burst(who.colors[0], d.burst ? 1 : 0.6); punch = d.burst ? 1.5 : 1; } if (type === 'fell') { say(`${who.name} is down`, 1); motion.burst('#fff', 0.7); } if (type === 'duo') { say(d.name, 1.7); motion.burst(who.colors[0], 1); punch = 0; sky.input.rise = 0; }
    if (type === 'skill' && !foe.trial && !auto.on && who === fight.player) { if (G.skills.use(d.k, d.n)) { if (!foe.net) fight.player.ranks = G.skills.ranks(); grown = grown.filter(k => k !== d.k).concat(d.k); $('grow').replaceChildren(Object.assign(document.createElement('b'), { textContent: G.skills.name(d.k) }), Object.assign(document.createElement('span'), { textContent: G.skills.change(d.k) })); $('grow').classList.add('on'); motion.slam($('grow').firstChild); motion.burst(); sound.play('appear'); $('grow').dataset.t = clock + 2.4; } }
    // a rival who has read the player's move, see memory.js
    if (type === 'read') { say({ attack: 'Caught!', heavy: 'Behind you!', shot: 'Returned!', special: 'Too slow!', guard: 'Guard break!', vanish: 'Found you!', charge: 'No rest!', dodge: 'Got you!' }[d.k], 0.9); motion.burst(who.colors[0]); punch = Math.max(punch, 1.1); if (d.first || clock - eyes > 11) { eyes = clock; G.cutin.show(who.n, who.colors[0]); } }
    if (type === 'learn') { eyes = clock; G.cutin.show(who.n, who.colors[0]); G.cutin.words('I see how you fight now.', 1.5); } if (type === 'outwit') { say('Outsmarted!', 0.9); motion.burst(who.colors[0]); }
    if (type === 'fused' && mine && !auto.on && G.fusion.used()) { const p = who.fuse = G.fusion.power; say(`${p.name} evolves`, 1.6); motion.burst(who.colors[0]); fight.slowmo(0.5); sound.play('fuse'); grown = grown.filter(k => k !== 'fusion').concat('fusion'); }
    if (type === 'fed' && !auto.on) { const up = A0.feed(d); if (up === 2) evolve(); else if (up) { say(`${A0.arms.name} ${A0.life.level}`, 0.8); motion.burst(A0.arms.color); sound.play('appear'); } }
    if (type === 'down') { say(d === 1 ? 'One left' : `${d} left`, 0.9); motion.burst(); }
    if (type === 'pose') document.body.classList.add('won');
    if (type === 'fight' && foe.air) sky.takeoff(fight.rival); if (type === 'result' && mine && foe.tale) return won();
    if (type === 'result') { G.memory.end(mine); again = true; paused = false; const D = foe.difficulty ?? G.difficulty, all = foe.worth[D] * (fight.team ? 1.5 : 1), points = mine ? all : all * 0.25 * (fight.gang ? fight.gang.beaten / fight.gang.total : fight.team ? 1 - fight.team.sides[1].list.reduce((n, f) => n + Math.max(0, f.hp) / f.full, 0) / fight.team.sides[1].list.length : 1 - Math.max(0, fight.rival.hp) / 1000), extra = foe.onEnd?.(mine), loot = mine && foe.loot ? A0.gather(foe.loot, false) : '', up = G.training.add(points), kin = G.kin.news().map(n => n.join(', ') + '.'), coins = Math.round((foe.purse?.[D] || 0) * (fight.team ? 1.5 : 1) * (mine ? G.charms?.has('cat') ? 1.2 : 1 : 0.1)); if (coins) A0.earn(coins); if (up) { sound.play('appear'); motion.burst(); formText(); } if (mine && foe.once) alone = true; judging = mine && !!foe.fate && !foe.net && !foe.revenge; foe.fate = false; menu(mine ? 'You win!' : 'You lose', [extra, up ? `Level ${up} unlocked: ${FORMS[G.level - 1].name}!` : points >= 0.5 && `+${Math.round(points)} training.`, ...kin, coins && `+${coins} coins.`, loot, grown.length && `Ranked up: ${grown.map(k => k === 'fusion' ? G.fusion.power.name : k === 'living' ? A0.arms.id === k ? A0.arms.name : 'Living sword' : G.skills.name(k)).join(', ')}.`].filter(Boolean).join(' ')); }
  };
  // a story fight is won: the training counts, and the story goes on instead of the result
  const won = () => { G.memory.end(true); drop(); const up = G.training.add(foe.worth[foe.difficulty ?? G.difficulty]); G.kin.news(); foe.tale({ up }); };
  // or it is broken off, because the rival has had enough
  const broken = () => { wild.over(); sky.grounding(); G.cutin.clear(); sound.charge(false); sound.play('ko'); motion.burst('#fff', 1); punch = 1.6; Object.assign(fight, { state: 'over', winner: fight.hero, slow: 0.25, clock: 1e9, posed: false, told: true }); won(); };
  // the living sword grows a new body in the middle of a fight
  const evolve = () => { const at = new THREE.Vector3(), c = A0.arms.color; say(A0.arms.name, 1.6); motion.burst(c); fight.slowmo(0.7); sound.play('roar', { depth: 1, level: 240 }); sound.play('fuse'); [0, 0.12, 0.26].forEach((t, i) => fx.later(t, () => { if (!on) return; hero.bone('RightHand', at); fx.boom(at.clone(), [c, '#fff0d2'], 0.8 + 0.5 * i); fx.ring(at.clone(), c, { size: 1.6 + i, life: 0.5, flat: false, dir: at.clone().add(line) }); })); shake = calm ? 0 : 1.6; grown = grown.filter(n => n !== 'living').concat('living'); fight.hero.second = A0.second?.id || null; };
  const wreck = makeWreck({ scene: stage.ground, fx, sound });
  const fight = new Fight({ hero, rival, fx, sound, wreck, onEvent, onShake: k => { shake = calm ? 0 : Math.max(shake, k); } }); if (calm) fight.slowmo = () => {};
  const wild = fight.wild = makeWild(G, fight, say), tag = G.tag = makeTag(G, G.mateKept, k => fight.press(k)), ults = fight.ults = makeUlts({ fight, stage, sound, motion, calm, land: () => G.explore?.land });
  const camAt = new THREE.Vector3(), look = new THREE.Vector3(), sky = fight.sky; sky.build(stage.scene, stage.ground, [camAt, look]);
  // watching: cut makes the usual camera start afresh behind the hero
  const auto = fight.auto = makeAuto({ G, fight, calm, onChange: go => { drop(); if (!go) cut = true; if (go) motion.burst('#ffffff', 0.7); } });
  const still = { busy: false, ready() {} }, f1 = new THREE.Vector3(), f2 = new THREE.Vector3(), f3 = new THREE.Vector3(), f4 = new THREE.Vector3(), f5 = new THREE.Vector3(), line = new THREE.Vector3(0, 0, 1), put = (el, k) => { el.style.transform = `scaleX(${Math.max(0, k).toFixed(3)})`; };
  const enter = () => {
    endFeast(); ate = ''; prey = null;
    sound.unlock(); document.body.classList.remove('won'); if (!on) foe.onStart?.(); on = true; punch = hits = 0; orbit = null; rival.repaint(foe.palette || { ...RIVAL.palette }); rival.show(true); hero.aura.dim = 0.45; document.body.classList.add('fighting');
    A0.solo.end(); A0.holdOwn(); wide = 0; const armed = A0.weapon.id !== 'fists', any = L => L[Math.floor(Math.random() * L.length)]; if (A0.foe.chain) A0.foe.chain.root.position.set(0, 0, 0);
    // a practice rival brings a weapon when the player does
    A0.foe.steps = foe.net?.steps || null; { const s = foe.net ? foe.net.life : 1 + Math.floor((foe.level ? FORMS[foe.level - 1].rank : G.training.level) / 5); A0.foe.stages = () => s; } A0.foe.equip(foe.purse && foe.weapon || (armed ? any(WEAPONS.slice(1)).id : 'fists'), { quiet: true }); if (A0.foe.chain) A0.foe.chain.root.position.set(0, 0, 0); fight.hero.tool = A0.tool; fight.rival.tool = foe.weapon ? TOOLS.find(t => t.id === foe.tool) || null : armed ? any([null, TOOLS[0], TOOLS[1]]) : null; A0.refresh();
    const near = Math.round(G.training.might() * 300) - 8 + Math.floor(Math.random() * 20);      // a practice rival is about as strong as the player
    wreck.set(foe.look || 'canyon'); grown = []; judging = false; const mineK = G.kin.fight(), theirs = foe.net ? foe.net.kin : foe.kin !== undefined ? foe.kin : !mineK ? null : foe.camp ? rivalKin(foe.camp.boss, foe.level) : foe.level ? rivalKin(foe.name, foe.level) : { race: any(RACES).id, rank: Math.min(30, Math.max(1, mineK.rank + Math.floor(Math.random() * 5) - 2)), path: 0, tier: 0, born: 0 };
    if (foe.net) rival.evolve(foe.net.body); else if (!foe.level) rival.evolve(bodyLook({ race: theirs?.race, stage: G.kin.stage })); const skill = foe.level ? 1 + Math.floor((FORMS[foe.level - 1].rank - 1) / 7) : G.skills.average;      // a practice rival is as practised as the player
    const other = { level: foe.level || Math.min(300, Math.max(1, near)), kin: theirs, ranks: flat(skill) };
    fight.player.cursedDrain = 1; fight.player.always = !!foe.ult; techBtns.forEach(b => { b.id2 = null; }); fight.start({ team: tag.spec(foe, other), practice: !!foe.trial, spar: foe.trial && !foe.ult ? FORMS[foe.trial - 1].element : null, techs: G.techs?.list || [], fusion: G.fusion?.power || null, second: A0.second?.id || null, ultimates: foe.net ? [] : [G.ultimate?.recipe || null, foe.trial ? null : rivalUlt(foe.name, FORMS[other.level - 1]?.element)], net: foe.net || null, ranks: G.skills.ranks(), rivalRanks: flat(skill), level: foe.trial || G.level, gang: foe.gang || null, kins: [G.kin.fight(), theirs], poses: [G.poses.id, foe.net?.pose || foe.pose || G.poses.random()], stats: G.training.stats(), difficulty: foe.difficulty ?? G.difficulty, rivalLevel: other.level }); { const id = foe.mind || (!foe.net && !foe.gang && !foe.level ? 'dojo' : null), line = id && G.memory.say(id, fight.difficulty); G.memory.begin(fight, id, foe.grudge || 0); G.cutin.clear(); if (line || foe.tale) G.cutin.words(line || foe.line, 2.4); if (foe.tale) { const s = G.training.stats(); fight.rival.own = foe.form ? { ...s, power: s.power * 0.52, tough: s.tough * 0.74 } : s; } if (foe.form) { rival.transform(foe.form, { instant: true }); hero.transform(G.level, { instant: true }); fight.rival.energy = 0.7; fight.hero.energy = 1; } if (!foe.net && G.charms?.has('gourd')) fight.hero.energy = 0.75; } A0.arms.tricks.ready(); A0.foe.tricks.ready(); if (!warmed) { warmed = true; warm(fx, hero); } line.set(0, 0, 1); camAt.set(-1.6, 1.9, -6.5); look.set(0, 1, 0); stage.shadowSize(true);
  };
  const leave = () => {
    paused = false; if (!on) return; endFeast(); prey = null; hideSoul(); on = false; G.cutin.clear(); fight.stop(); tag.off(); wreck.clear(); for (const a of [A0.arms, A0.foe]) a.tricks.act = null; drop(); hero.aura.dim = 1; document.body.classList.remove('fighting', 'hurt', 'won'); $('grow').classList.remove('on'); $('banner').firstElementChild.classList.remove('on'); $('combo').classList.remove('on'); stage.shadowSize(false); foe.onLeave?.();
  };
  $('diff').onclick = e => { if (e.target.dataset.d) { G.difficulty = +e.target.dataset.d; G.save(); $('diff').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === G.difficulty)); } };
  $('begin').onclick = () => { if (foe.net && !paused) { $('begin').disabled = true; $('mp').hidden = false; $('mp').textContent = `Waiting for ${foe.name}`; return foe.onAgain(); } shut($('menu')); G.fullscreen(); if (paused) paused = false; else if (tag.wanted && tag.able(foe)) { const f = foe; tag.prepare(foe).then(() => { if (foe === f && !$('menu').open && (!on || again)) enter(); }); } else enter(); };
  // the rival is beaten: what happens to them decides the path
  const judge = way => { if (!judging) return; judging = false; const c = way === 1 ? ['#ffd45a', '#fffbe6'] : ['#e0123a', '#7a2ad0'], from = fight.rival.pos.clone().setY(0.5), to = hero.object.position.clone().setY(1.1); sound.play(way === 1 ? 'appear' : 'roar', { level: 90, depth: 0.8 }); motion.burst(c[0], 1); shake = calm ? 0 : 1;
    if (way === 1) { fx.ring(from.clone().setY(0.05), c[0], { size: 2.6, life: 0.8 }); fx.spray(from.clone().setY(0.6), c, { n: 34, speed: 2.4, gravity: -2.5, life: 1.3 }); } else for (let i = 0; i < 9; i++) fx.later(i * 0.05, () => { const a = from.clone().lerp(to, i / 8).setY(0.6 + Math.sin(i / 8 * 3.14) * 0.9); fx.spray(a, c, { n: 7, speed: 1.6, life: 0.7 }); fx.flash(a, c[1], 0.35); });
    const t = G.kin.fate(way); menu($('mt').textContent, t); }; $('mercy').onclick = () => judge(1); $('seize').onclick = () => judge(2);
  // ---------- eating the soul of whoever was beaten: a big button while they fall, and another on the result for those who let it pass
  let prey = null, ate = '', back = null, after = null; const eatBtn = Object.assign(document.createElement('button'), { id: 'eat', textContent: 'Eat soul', hidden: true }), eatAgain = Object.assign(document.createElement('button'), { id: 'eat2', textContent: 'Eat soul', hidden: true });
  document.head.append(Object.assign(document.createElement('style'), { textContent: `#eat{position:fixed;left:50%;bottom:16%;translate:-50% 0;min-width:250px;min-height:76px;z-index:3;padding:0 34px;font:400 40px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;border-radius:3px;border:4px solid #1a1238;transform:skewX(-9deg);touch-action:none;animation:slamin .3s cubic-bezier(.3,.8,.4,1) backwards}#eat,#eat2{background:linear-gradient(100deg,var(--s0,#35e0e6) 0 49%,var(--s1,#ff3355) 51%)!important;color:#fff!important;-webkit-text-stroke:7px #1a1238;paint-order:stroke fill}#eat2{min-height:52px;font:400 26px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;-webkit-text-stroke:5px #1a1238;border-radius:3px;transform:skewX(-9deg)}
#eat[hidden],#eat2[hidden]{display:none!important}body.feasting :is(#hud,#air,#pad,#swap,#swapt,#combo,#quit,#grow,#danger){visibility:hidden!important}body.feasting #banner{top:7%}body.souled:not(.feasting) :is(#air,#pad,#swap,#swapt){visibility:hidden}@container(orientation:portrait){#eat{bottom:26%}}` })); $('quit').after(eatBtn); $('fate').after(eatAgain);
  const hideSoul = () => { eatBtn.hidden = true; document.body.classList.remove('souled'); };
  // everybody has a race when it comes to their soul, also when the player has not chosen one yet
  const offerSoul = who => { if (who === fight.hero || foe.trial || foe.tale || fight.practice) return; const race = who.kin?.race || rivalKin(foe.camp?.boss || foe.name || 'Rival', who.level || 1).race; prey = { race, el: Math.floor((Math.min(300, Math.max(1, who.level || 1)) - 1) / 20), who: foe.camp?.boss || foe.name || '' }; const c = tones(raceOf(G.kin.race)?.glow[0] || G.glow[0], prey); for (const b of [eatBtn, eatAgain]) { b.style.setProperty('--s0', c[0]); b.style.setProperty('--s1', c[1]); } eatBtn.hidden = false; document.body.classList.add('souled'); };
  const endFeast = () => { fight.feast?.end(); document.body.classList.remove('feasting'); back = null; };
  const feast = (winner, soul, onTake) => { hideSoul(); back = $('menu').open ? [$('mt').textContent, $('mp').textContent] : null; if (back) shut($('menu')); G.cutin.clear(); drop(); punch = 0; orbit = null; fight.posed = true; document.body.classList.remove('won'); document.body.classList.add('feasting'); fight.sky.grounding(); fight.feast = makeFeast({ fight, winner, stage, soul, calm, sound, motion, say, onTake }); };
  const devour = () => {
    if (fight.ultra?.dealt) fight.ultra.end(); if (!prey || !on || fight.feast || fight.state !== 'over' || fight.winner !== fight.hero || paused) return; fight.team?.home(); const soul = prey, me = fight.hero; prey = null; if (foe.net) foe.net.send('eat');
    // a soul taken is a power taken: it counts for the path, where there was a choice to make
    if (judging || foe.fate && !foe.net && !foe.revenge) { judging = false; foe.fate = false; G.kin.fate(2); }
    feast(me, soul, () => { G.kin.eat(soul); me.kin = G.kin.fight(); G.fusion?.refresh?.(); ate = G.kin.race ? `You are ${/^[AO]/.test(G.kin.name) ? 'an' : 'a'} ${G.kin.name} now.` : `The soul of ${soul.who || 'your rival'} is yours.`; });
  };
  eatBtn.onpointerdown = e => { e.preventDefault(); devour(); }; eatBtn.onclick = eatAgain.onclick = () => devour();
  $('game').addEventListener('pointerdown', e => { if (e.target.closest('dialog')) return; if (fight.feast) fight.feast.skip(); else if (fight.ultra && !auto.on) fight.ultra.press(); }, true);
  // the picture goes back to the fight: the winner stands in the new form, then the result comes
  const afterFeast = () => { const b = back, f = after; endFeast(); after = null; if (f) f(); else if (b) menu(b[0], b[1]); else { fight.clock = 0.6; document.body.classList.add('won'); } };
  $('leave').onclick = () => { shut($('menu')); if (on) leave(); else foe.onDecline?.(); };
  $('mpick').onclick = () => G.pickForm(formText);
  $('quit').onclick = () => { if ($('menu').open) shut($('menu')); leave(); };
  // thumb stick: touch anywhere on it and drag
  { const S = $('stick'), K = S.firstElementChild; let id = null; const at = e => { const r = S.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - r.left - R, dy = e.clientY - r.top - R; stick.set((view.turned ? dy : dx) / (R * 0.75), (view.turned ? dx : -dy) / (R * 0.75)); if (stick.length() > 1) stick.normalize(); K.style.transform = `translate(${stick.x * R * 0.6}px,${-stick.y * R * 0.6}px)`; };
    S.onpointerdown = e => { id = e.pointerId; try { S.setPointerCapture(id); } catch {} at(e); e.preventDefault(); }; S.onpointermove = e => { if (e.pointerId === id) at(e); }; S.onpointerup = S.onpointercancel = S.onlostpointercapture = e => { if (e.pointerId === id) { id = null; stick.set(0, 0); K.style.transform = ''; } }; }
  for (const b of $('acts').children) { const { k, h } = b.dataset; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} if (h) { held.add(h); b.classList.add('held'); } else fight.press(k); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (h) { held.delete(h); b.classList.remove('held'); } }; b.onclick = e => { if (e.detail === 0 && k) fight.press(k); }; }
  const swap = () => { if (!on) return G.explore?.ACT.swap(); if (fight.hero !== fight.player || !fight.hero.free || $('menu').open || A0.weapons.length < 2 || fight.hero.star || fight.hero.copying) return; const w = A0.nextWeapon(); A0.drawn(); fight.hero.second = A0.second?.id || null; fx.flash(hero.bone('RightHand', new THREE.Vector3()), A0.arms.color, 0.5); say(A0.arms.name, 0.8); }, swapTool = () => { if (!on || $('menu').open || fight.hero !== fight.player) return; const t = A0.nextTool(); fight.hero.tool = A0.tool; sound.play('throw'); say(t.name, 0.7); }; $('swap').onclick = swap; $('swapt').onclick = swapTool;
  const techBtns = [0, 1, 2].map(i => $('acts').querySelector(`[data-k="t:${i}"]`)), turnBtn = $('acts').querySelector('[data-k="t:swap"]'), ultB = $('acts').querySelector('[data-k=ult]'); fight.hero.onSwap = id => { fight.hero.star = null; A0.swapped(id); say(A0.arms.name, 0.7); };
  // flying: take off or land, and up and down beside the thumb stick while in the air. Attack turns into the chase, Dodge into the recovery
  const airBtns = [...$('air').children], [upB, flyB, downB] = airBtns, hitB = $('acts').querySelector('[data-k=attack]'), dodgeB = $('acts').querySelector('[data-k=dodge]');
  for (const b of airBtns) { const { k, h } = b.dataset; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('held'); if (h) held.add(h); fight.press(k); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { b.classList.remove('held'); if (h) held.delete(h); }; b.onclick = e => { if (e.detail === 0) fight.press(k); }; }
  const word1 = (b, t) => { if (b.textContent !== t) b.textContent = t; }, airKeys = me => {
    const c = sky.cue, fly = sky.allowed; flyB.hidden = !fly; upB.hidden = downB.hidden = !fly || !sky.on; word1(flyB, c?.k === 'fly' ? c.label : sky.on ? 'Land' : 'Fly'); word1(hitB, c?.k === 'attack' ? c.label : 'Attack'); word1(dodgeB, c?.k === 'dodge' ? c.label : 'Dodge');
    flyB.classList.toggle('cue', c?.k === 'fly'); if (c?.k === 'attack') hitB.classList.add('cue'); if (c?.k === 'dodge') dodgeB.classList.add('cue'); $('air').style.setProperty('--cue', me.colors[0]);
  };
  const KEY = { Digit1: 't:0', Digit2: 't:1', Digit3: 't:2', KeyR: 't:swap', KeyJ: 'attack', KeyK: 'heavy', KeyL: 'shot', KeyU: 'special', KeyI: 'vanish', KeyP: 'power', KeyO: 'ult', Space: 'dodge', KeyF: 'fly', KeyH: 'auto', KeyV: 'tag', KeyB: 'team' };
  addEventListener('keydown', e => { if (!on || $('menu').open || e.metaKey || e.ctrlKey) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code); if (!e.repeat && e.code === 'KeyQ') swap(); if (!e.repeat && e.code === 'KeyE') swapTool(); if (KEY[e.code] && !e.repeat) fight.press(KEY[e.code]); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', drop);
  return {
    fight, wreck, input, held, stick, pad, drop, leave, swap, swapTool,
    pause() { if (!on || $('menu').open) return; paused = true; drop(); sound.charge(false); menu(foe.net ? 'Leave the duel?' : 'Paused', ''); }, back() { $(paused ? 'begin' : 'leave').click(); }, get on() { return on; }, get foe() { return foe; },
    offer(o) { foe = o; again = paused = alone = false; word = ''; menu(o.title, o.text); },
    versus(o) { if ($('menu').open) shut($('menu')); foe = o; again = paused = alone = false; word = ''; enter(); },
    note(t) { word = t; if (again && $('menu').open && !$('begin').disabled) menu($('mt').textContent, ''); },
    gone(t) { word = t; alone = true; if (again && $('menu').open) menu($('mt').textContent, ''); },
    consume(soul, done) { const me = fight.hero; after = done; feast(me, soul, () => { G.kin.eat(soul); me.kin = G.kin.fight(); G.fusion?.refresh?.(); }); },
    devoured() { const w = fight.rival; if (!on || !foe.net || fight.feast || fight.state !== 'over' || fight.winner !== w) return; const k = G.kin.fight(), soul = { race: k?.race || 'novan', el: Math.floor((G.level - 1) / 20), who: '' }; feast(w, soul, () => { if (w.kin) w.kin = { ...w.kin, soul: { race: soul.race, el: soul.el } }; rival.evolve(bodyLook({ ...(foe.net.kin || {}), soul })); }); },
    update(dt, camera) {
      if (paused && !foe.net) return;
      clock += dt; const K = (...c) => c.some(k => keys.has(k)) ? 1 : 0; let x = stick.x + pad.x + K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), y = stick.y + pad.y + K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown'); const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
      f1.copy(look).sub(camAt).setY(0).normalize(); f2.set(-f1.z, 0, f1.x); input.move.copy(f1).multiplyScalar(y).addScaledVector(f2, x); input.guard = held.has('guard') || pad.guard || !!K('ShiftLeft', 'ShiftRight'); input.charge = held.has('charge') || pad.charge || !!K('KeyC');
      const rise = held.has('up') || pad.rise > 0.4 || K('KeyT') ? 1 : held.has('down') || pad.rise < -0.4 || K('KeyG') ? -1 : 0; sky.input.rise = rise;
      fight.eye = camera; fight.update(dt, input); if (foe.breakAt && fight.state === 'fight' && !fight.ultra && fight.rival.hp <= foe.breakAt * (fight.rival.full || 1000) && !fight.hero.dead) broken(); const own = fight.hero.n; wreck.step(dt, camAt, own.object.position);
      const T1 = own.arms?.tricks || still, them = fight.rival.n, T2 = them.arms?.tricks || still, many = fight.gang ? 0.9 : 0, A = f4.copy(T1.busy ? T1.anchor : own.object.position), B = f5.copy(T2.busy ? T2.anchor : them.object.position), tall = view.w < view.h; f3.copy(B).sub(A).setY(0); const gap = f3.length(); if (gap > 0.6 && !fight.hero.away && !fight.rival.away) { const now = Math.atan2(line.x, line.z); let turn = Math.atan2(f3.x, f3.z) - now; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const w = now + turn * (1 - Math.exp(-dt * (Math.abs(turn) > 1 ? 7 : 3.6))); line.set(Math.sin(w), 0, Math.cos(w)); } f2.set(-line.z, 0, line.x);
      // behind the hero and off to one side, pulling back as the fighters separate
      wide += ((T1.busy || T2.busy ? 1 : 0) - wide) * (1 - Math.exp(-dt * 6));
      const back = (tall ? 3.7 : 3.0) + 1.5 * wide + many + (own.arms?.info.reach || 0) * 0.6 + Math.min(2.2, gap * 0.22), near = Math.max(0, 1 - Math.max(0, gap - 1) / 2.5), off = (tall ? 1.35 : 1.9) + near * (tall ? 1.35 : 1.5); f1.copy(A).addScaledVector(line, -back * (1 - 0.18 * near)).addScaledVector(f2, off).setY(1.75 + many * 0.5 + gap * 0.05); const done = !calm && fight.state === 'over' && fight.posed; if (!done) camAt.lerp(f1, 1 - Math.exp(-dt * 4.5)); f1.copy(A).lerp(B, 0.5).setY(1.0 + 0.4 * wide); if (gap > 4) f1.copy(A).addScaledVector(line, 2 + (gap - 4) * 0.4).setY(1.0); if (!done) look.lerp(f1, 1 - Math.exp(-dt * 7));
      // a ninja who leaps high in a trick stays in the picture
      high += (Math.max(0, fight.hero.tagIn ? 0 : own.bone('Hips', f2).y - 1.25) - high) * (1 - Math.exp(-dt * 9)); if (!done && high > 0.01) { look.y += high * 0.55 * (1 - Math.exp(-dt * 7)); f1.copy(camAt).sub(look).setY(0).normalize(); camAt.addScaledVector(f1, high * 3.2 * dt); }
      if (!calm) {
        // the round opens on the rival's face, then swings back behind the hero; when it is over the camera circles the winner
        if (fight.state === 'ready' && fight.clock > 0.62) { const u = (1.5 - fight.clock) / 0.88; camAt.copy(B).addScaledVector(line, -1.95 - (them.arms?.info.reach || 0) * 0.7 + u * 0.35).addScaledVector(f2.set(-line.z, 0, line.x), 0.9 - u * 0.5).setY(1.25 + u * 0.25); look.copy(B).setY(1.42); }
        if (done) { const W = fight.winner.pos; const face = fight.winner.n.object.rotation.y; orbit ??= Math.atan2(Math.sin(Math.atan2(camAt.x - W.x, camAt.z - W.z) - face), Math.cos(Math.atan2(camAt.x - W.x, camAt.z - W.z) - face)); orbit += (0.35 - orbit) * (1 - Math.exp(-dt * 2.4)); const turn = orbit + face + 0.25 * Math.sin(clock * 0.5); camAt.lerp(f1.set(W.x + Math.sin(turn) * 3.4, 0.95, W.z + Math.cos(turn) * 3.4), 1 - Math.exp(-dt * 3)); look.lerp(f1.copy(W).setY(1.15), 1 - Math.exp(-dt * 5)); }
      }
      if (auto.directing) { sky.wide = 0; sky.tall = null; auto.view(camAt, look, dt, camera); high = 0; } else { if (auto.on) auto.cut(); if (sky.view(camAt, look, line, dt, tall, calm)) high = 0; }
      // a first awakening: low in front while power gathers, close on the face as it breaks, then far back for the burst
      const S = fight.scene; if (S) {
        const n = S.who.n, o = n.object, u = n.current, shot = u.startsWith('Gather') ? 0 : u.startsWith('Strain') ? 1 : 2, big = formOf(S.who.into).gear?.giant ? 1.5 : 0, [turn, far, high, up] = [[0.95, 3.3, 0.5, 1.15], [-0.75, 1.75, 1.35, 1.5], [1.0, 4.9 + big, 0.7, 1.65 + big * 0.4]][shot]; if (S.shot !== shot) { S.shot = shot; S.s = 0; punch = shot === 2 ? 1.6 : 0.8; } S.s += dt;
        n.bone('Head', f2); if (shot !== 1) f2.set(o.position.x, up, o.position.z); const w = o.rotation.y + turn + S.s * 0.14, r = far - (shot === 2 ? -0.25 : 0.28) * S.s; f1.set(o.position.x + Math.sin(w) * r, shot === 1 ? f2.y - 0.1 : high, o.position.z + Math.cos(w) * r); if (S.s <= dt * 1.5) look.copy(f2); else look.lerp(f2, 1 - Math.exp(-dt * 9)); camAt.copy(f1); staged = true;
      } else if (staged) { staged = false; f1.copy(own.object.position).addScaledVector(line, -3.4); f1.x += -line.z * 2.2; f1.z += line.x * 2.2; camAt.copy(f1).setY(1.8); look.copy(own.object.position).lerp(them.object.position, 0.5).setY(1); }
      if (!calm && !fight.scene && !auto.directing) techView(fight, camAt, look, dt);
      if (clock > +$('grow').dataset.t) $('grow').classList.remove('on');
      if (fight.feast) { if (fight.feast.over) afterFeast(); else fight.feast.view(camAt, look, dt); }
      if (fight.duo) { fight.duo.view(camAt, look, calm); cut = true; } else if (cut) { cut = false; high = 0; f3.copy(them.object.position).sub(own.object.position).setY(0); if (f3.lengthSq() > 0.1) line.copy(f3).normalize(); camAt.copy(own.object.position).addScaledVector(line, -4).add(f1.set(-line.z, 0, line.x).multiplyScalar(2)); camAt.y += 1.9; look.copy(them.object.position); look.y += 1; } tag.hud(fight);
      if (fight.ultra) { fight.ultra.view(camAt, look, dt); punch = 0; ultLast = true; } else if (ultLast) { ultLast = false; f1.copy(own.object.position).addScaledVector(line, -3.4); f1.x += -line.z * 2.2; f1.z += line.x * 2.2; camAt.copy(f1).setY(1.8); look.copy(own.object.position).lerp(them.object.position, 0.5).setY(1); }
      camera.position.copy(camAt); camera.lookAt(look);
      wild.view(camera, camAt, look, line, dt, auto.directing);
      shake *= Math.exp(-dt * 7); camera.position.x += shake * 0.030 * Math.sin(clock * 61); camera.position.y += shake * 0.030 * Math.sin(clock * 73 + 1);
      if (!calm) camera.rotateZ(shake * 0.012 * Math.sin(clock * 47)); punch *= Math.exp(-dt * 8); const film = auto.directing; if (film && !calm) camera.rotateZ(auto.roll); const fov = (film ? auto.fov : (tall ? 54 : 40) + sky.fov) * (1 - (calm ? 0 : 0.09 * punch)); if (camera.fov !== fov || camera.zoom !== 1) { camera.fov = fov; camera.zoom = 1; camera.updateProjectionMatrix(); }
      [fight.hero, fight.rival].forEach((f, i) => { const h = H[i], full = f.full || 1000, n = fight.team ? f.name : i ? fight.gang ? `${f.name}, ${fight.gang.left} left` : foe.name || 'Rival' : G.maker.name, t = f.form ? `${n}, ${f.form.name}` : n; if (h.name.textContent !== t) h.name.textContent = t; put(h.hp, f.hp / full); put(h.lag, f.shown / full); put(h.en, f.energy); h.hp.parentNode.classList.toggle('low', f.hp < full * 0.3); h.en.parentNode.classList.toggle('ready', f.energy >= f.cost('special')); });
      const me = fight.hero, pw = wild.word(me) || (!me.form ? 'Power up' : nextForm(me) && me.energy >= me.cost('power') ? 'Awaken' : 'Power down'), pb = $('acts').querySelector('[data-k=power]'); if (pb.textContent !== pw) pb.textContent = pw; $('acts').style.setProperty('--cue', me.colors[0]); for (const b of $('acts').children) { const c = COST[b.dataset.k] && me.cost(b.dataset.k); b.classList.toggle('cue', !!me.cue && me.cue.k === b.dataset.k); b.classList.toggle('no', !!c && me.energy < c && !(b.dataset.k === 'power' && me.form)); }
      ultB.hidden = !ults.has(me); if (!ultB.hidden) { ultB.style.setProperty('--k', me.ult.toFixed(3)); ultB.classList.toggle('full', me.ult >= 1); if (ultB.el2 !== me.ultimate.el) { ultB.el2 = me.ultimate.el; const c = ultHue(ultB.el2); ultB.style.setProperty('--a', c[0]); ultB.style.setProperty('--b', c[1]); ultB.firstElementChild.textContent = ULTMARK[ultB.el2]; } }
      airKeys(me); pb.classList.toggle('wild', !me.wild && pw === 'Beast');
      techBtns.forEach((b, i) => { const id = me.techs[i]; if (b.id2 !== id) { b.id2 = id; b.hidden = !id; if (id) { b.querySelector('path').setAttribute('d', TECHS[id].icon); b.setAttribute('aria-label', TECHS[id].name); b.dataset.t = id; } } if (!id) return; const cd = Math.max(0, me.cd[id] || 0) / TECHS[id].cool; b.style.setProperty('--cd', cd.toFixed(3)); b.classList.toggle('no', !techReady(me, id) && !(id === 'cursed' && me.cursed)); b.classList.toggle('lit', id === 'cursed' && me.cursed || id === 'infuse' && me.infused > 0 || id === 'copy' && !!me.saw && !(cd > 0)); });
      if (turnBtn.id2 !== me.second) { turnBtn.id2 = me.second; turnBtn.hidden = !me.second; if (me.second) { A0.paint(turnBtn.firstElementChild, me.second); turnBtn.setAttribute('aria-label', `Switch to ${A0.titleOf(me.second)}`); } } turnBtn.style.setProperty('--cd', (Math.max(0, me.swapped) / 1.6).toFixed(3)); turnBtn.classList.toggle('lit', me.attackMove && me.swapped <= 0); $('acts').classList.toggle('mash', !!fight.lock); $('acts').querySelector('.sig').classList.toggle('lit', me.star?.phase === 1);
      document.body.classList.toggle('hurt', me.hp > 0 && me.hp < 0.3 * (me.full || 1000)); if (me.combo > hits && me.combo > 1) motion.pop($('combo'), 1.4 + Math.min(1, me.combo * 0.08)); hits = me.combo; if (me.combo > 1) { $('combo').textContent = `${me.combo} hits`; $('combo').classList.add('on'); } else $('combo').classList.remove('on'); if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').firstElementChild.classList.remove('on');
    },
  };
}
