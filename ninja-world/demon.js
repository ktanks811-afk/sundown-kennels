// The inner demon. It lives in every ninja who has eaten a soul, talks to them, and grows with every soul. Full of hunger it can be let in: it takes the body over and goes mad with it.
// Whoever wants the body back has to fight for it: enough presses, and the player stands inside its mouth across from their own double. Win and the demon's body obeys for a while; lose and it goes on alone.
//   G.demon = makeGrowth(G, saved)            how grown it is: stage 0 (not there) to 5, points, wins; keep(), join(save)
//   fight.demon = makeDemon(G, fight, say)    the fight asks it in press, take, update, reset, knockout and stop, see ninja-fight.js
//   demon.begin(foe)       a new fight: may it come out here;   demon.view(camAt, look, dt) every frame, true while it moves the camera;   demon.lens(camera) last of all
//   fighter.demon          { mode, power, speed, tough } while it is out. mode: seize (the takeover), rage, mind (the fight for control), tamed;  demon.inside: the fight stands in the mind
//   G.demon.inBlade        the weapon it lives in instead of the body, or ''; put() moves it into the bound weapon, leave() takes it back. demon.blade is that half of it, see demon-blade.js
// Bodies are in demon-body.js, moves in demon-moves.js, the mouth and the eyes in demon-mind.js.
import * as THREE from 'three';
import { loadNinja } from './ninja-fighter.js';
import { Fighter } from './ninja-fight.js';
import { Arms } from './ninja-arms.js';
import { Tricks } from './ninja-tricks.js';
import { teach } from './poses.js';
import { teachTechs } from './ninja-techs.js';
import { teachCombo, aloft } from './combo.js';
import { RACES, raceOf } from './races.js';
import { DemonBody, BONE } from './demon-body.js';
import { teachDemon, TURN } from './demon-moves.js';
import { makeMind } from './demon-mind.js';
import { makeBlade } from './demon-blade.js';
import { GIFTS } from './bond.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3, R = Math.random, a = V(), b = V(), c = V(), $ = id => document.getElementById(id);

// ---------- how it grows
export const STAGES = [1, 4, 9, 18, 32], NAMES = ['', 'Whisper', 'Hunger', 'Frenzy', 'Ruin', 'Devourer'];
export function makeGrowth(G, kept) {
  const kinds = L => { const seen = new Set(); return L.filter(q => !seen.has(`${q.race}.${q.el}`) && seen.add(`${q.race}.${q.el}`)); };      // the same soul twice feeds it once
  let home = ''; const S = { wins: 0, lost: 0 }, take = d => { if (!home && typeof d?.home === 'string' && d.home in GIFTS) home = d.home; for (const n in S) S[n] = Math.max(S[n], Math.min(9999, Math.round(+d?.[n]) || 0)); }; take(kept);
  const api = {
    get points() { return kinds(G.kin.souls).reduce((n, q) => n + ((G.kin.soulLevel?.(q) || 1) >= 5 ? 2 : 1), 0) + S.wins; }, get wins() { return S.wins; }, get lost() { return S.lost; },
    get stage() { const p = api.points, s = STAGES.filter(n => p >= n).length; return G.grind?.all ? 5 : s; }, get name() { return NAMES[api.stage]; }, get next() { return STAGES[api.stage] || 0; },
    // the colours of the souls inside it, the newest first
    get colors() { const L = [...new Set([...G.kin.souls].reverse().map(q => raceOf(q.race).glow[0]))]; if (L.length < 2 && G.grind?.all) for (const r of RACES) if (!L.includes(r.glow[0])) L.push(r.glow[0]); return L.length ? L : ['#ff3b6b']; },
    get inBlade() { return home && home === G.bond?.id && api.stage > 0 ? home : ''; }, put() { if (!G.bond.id || !api.stage) return false; home = G.bond.id; G.save(); G.armory.refresh(); return true; }, leave() { home = ''; G.save(); G.armory.refresh(); },
    won() { S.wins++; G.save(); }, fell() { S.lost++; G.save(); }, keep: () => ({ demon: { ...S, home } }), join(s) { take(s?.demon); },
  };
  return api;
}

// ---------- what it says
const LINES = {
  start: ['You smell that? Fear.', 'Wake up. I am hungry.', '{who} is still screaming in here.', 'Another one. Good.', 'I had a dream. You were not in it.'], hurt: ['Let me out.', 'You are losing. I do not lose.', 'That hurt. Give me your hands.', 'I would have caught that.'], low: ['We are dying. Open the door.', 'You can not. I can.', 'Is this how you want to go?'],
  hit: ['More.', 'Harder.', 'Yes. Again.', 'Break something.'], bone: ['I heard that. Do it again.', 'Crack another one.'], full: ['Let me in.', 'Now. Let me in.', 'Say yes.'], wait: ['Why do you make me wait?', 'I can feel your heart. It is mine.', 'I am right behind your eyes.'], refuse: ['You do not get to die.'],
  seize: ['My turn.', 'Mine now.', 'Finally.'], grip: ['Stop that.', 'Lie still.', 'You gave it to me!', 'No. NO.'], mind: ['Then come and take it.', 'You came down here? Good.', 'This is my house.'], win: ['Fine. Use me.', 'This time.', 'You hit like I do.'], lose: ['Sit down.', 'Now watch.'], spent: ['We will do that again.', 'You liked it.'], ko: ['Feed me.', 'Eat. Eat it all.'], sleep: ['I will be here.'],
}, BLADE = {      // the same, from inside a weapon
  start: ['Swing me.', 'I like this skin. It is sharp.', 'Hold tight. I bite.', '{who} tasted better than this one.', 'I have teeth now. Look.'], hurt: ['Block with your face. Not with me.', 'They cut you. Now I cut them.', 'You bleed on my handle.'], low: ['Throw me. I will finish it.', 'Do not drop me.', 'Let go. I fight better alone.'],
  hit: ['Deeper.', 'Again. I can taste it.', 'Do not wipe me clean.'], bone: ['Crunchy.', 'I got a bone. Mine.'], full: ['Let go of me.', 'Open your hand.', 'I am starving. Let go.'], wait: ['Open. Your. Hand.', 'I can chew through your fingers.'], refuse: ['Nobody kills my hand.'], ko: ['Let me lick it.', 'Is there more?'],
  own: ['Mine!', 'Too slow. I did it.', 'I was hungry.', 'That was me.', 'Teeth first.'], loose: ['Finally!', 'Watch me eat.', 'Run. Please run.'], home: ['Full. Carry me.', 'You may hold me again.'], starved: ['Nothing? Then I eat you.', 'You let me starve.'],
}, WHISPER = ['kill', 'mine', 'more', 'eat', 'break it', 'open it', 'tear', 'ha ha ha', 'do not look', 'it is warm', 'again', 'let go', 'who are you', 'run'];
const CSS = `#dvoice{position:fixed;left:50%;bottom:7%;translate:-50% 0;z-index:3;width:max-content;max-width:74%;text-align:center;pointer-events:none;font:900 38px/1.12 Bangers,Impact,sans-serif;color:${BONE};-webkit-text-stroke:5px #05030a;paint-order:stroke fill;opacity:0;transition:opacity .25s}#dvoice.on{opacity:1;transition:none}#dvoice i{display:inline-block;margin:0 .045em;font-style:normal;transform:translateY(var(--y)) rotate(var(--r)) scale(var(--s));animation:dvoice .13s steps(2) infinite alternate;animation-delay:var(--d)}#dvoice.soft{font-size:25px;bottom:auto;top:14%}#dvoice span{display:inline-block;white-space:nowrap;margin:0 .2em}@keyframes dvoice{to{transform:translate(1px,calc(var(--y) - 2px)) rotate(calc(var(--r)*-.5)) scale(var(--s))}}
.dwhisper{position:fixed;z-index:1;pointer-events:none;font:900 var(--z)/1 Bangers,Impact,sans-serif;color:var(--c);-webkit-text-stroke:5px #05030a;paint-order:stroke fill;animation:dwhisper 1.1s ease-out forwards}@keyframes dwhisper{0%{opacity:0;transform:rotate(var(--r)) scale(1.5)}12%{opacity:.95;transform:rotate(var(--r)) scale(1)}70%{opacity:.7}100%{opacity:0;transform:rotate(var(--r)) translateY(-14px) scale(.94)}}
#madness{position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(ellipse 62% 66% at 50% 50%,#0000 60%,#05020ae0 100%)}#madness::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 60% 62% at 50% 50%,#0000 66%,var(--c,#ff3b6b) 130%);opacity:.3;animation:dbeat .74s ease-out infinite}@keyframes dbeat{0%{opacity:.5}60%{opacity:.12}}body.demonic #madness{opacity:.35}body:is(.seized,.raging,.minded) #madness{opacity:1}
#acts [data-k=demon]{--k:0;right:306px;bottom:34px;width:66px;height:66px;background:#0b0812;border-color:#0000;isolation:isolate;overflow:visible}#acts [data-k=demon][hidden]{display:none}#acts [data-k=demon]::before{content:"";position:absolute;inset:-4px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--k)*360deg),#4a3f58a0 0);-webkit-mask:radial-gradient(closest-side,#0000 calc(100% - 6px),#000 calc(100% - 5px));mask:radial-gradient(closest-side,#0000 calc(100% - 6px),#000 calc(100% - 5px));pointer-events:none}#acts [data-k=demon] svg{display:block;width:54px;height:54px;margin:auto;pointer-events:none;overflow:visible}#acts [data-k=demon] .u{transform:translateY(calc(var(--k)*-5px))}#acts [data-k=demon] .d{transform:translateY(calc(var(--k)*5px))}#acts [data-k=demon]:is(.held,:active){background:var(--c)}
#acts [data-k=demon].full{animation:dhungry .74s ease-out infinite}#acts [data-k=demon].full::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:4px solid var(--c);animation:cue .74s ease-out infinite;pointer-events:none}@keyframes dhungry{0%{transform:scale(1.13)}45%{transform:scale(1)}}
body.seized :is(#pad,#air,#swap,#swapt,#combo,#team,#auto,#quit,#grow,#danger){visibility:hidden!important}body.raging :is(#air,#swap,#swapt,#team,#auto,#stick){visibility:hidden!important}body.raging #combo{visibility:hidden}body.raging #acts button:not(.hit){visibility:hidden}body.raging #acts .hit{--g:0;width:132px;height:132px;font-size:28px;color:${BONE};-webkit-text-stroke:5px #05030a;paint-order:stroke fill;background:conic-gradient(var(--c) calc(var(--g)*360deg),#0b0812 0);border:5px solid ${BONE};animation:dfight .2s linear infinite alternate}@keyframes dfight{to{transform:translate(1px,-2px) rotate(1.5deg)}}
body.demonic #acts :is(.tech,[data-k=power],[data-k=ult]){visibility:hidden}body.demonic :is(#swap,#swapt){visibility:hidden}body.demonic #acts :is(.hit,[data-k=heavy],[data-k=special]){background:#0b0812;color:${BONE};border-color:var(--c)}body.minded :is(#swap,#swapt,#team,#auto,#air){visibility:hidden}body.minded #acts [data-k=demon]{visibility:hidden}body:is(.won,.feasting,.ultra,.duo) :is(#dvoice,#madness){visibility:hidden}
@media (prefers-reduced-motion:reduce){#dvoice i,#madness::after,#acts [data-k=demon].full,#acts [data-k=demon].full::after,body.raging #acts .hit{animation:none}}`;
const MOUTH = `<svg viewBox="0 0 54 54" aria-hidden="true"><path fill="var(--c)" d="M9 27q18-15 36 0q-18 15-36 0"/><g class="u"><path fill="${BONE}" d="M5 27C14 9 40 9 49 27l-4-3-2 6-4-9-3 8-4-10-5 11-5-11-4 10-3-8-4 9-2-6z"/></g><g class="d"><path fill="${BONE}" d="M5 27C14 45 40 45 49 27l-5 4-3-5-3 8-4-7-3 8-4-8-4 8-3-8-4 7-3-8-3 5z"/></g></svg>`;

// how long it stays out, in seconds, and how many presses it takes to get to it
const RAGE = 13, WAIT = 1.2, SLIP = 0.10, MIND = 27, TAMED = 14, AGAIN = 7;
const CHAIN = ['D_Rake', 'D_RakeL', 'D_Twin'], BUSY = /^(Sig|T_|K_|Art|Blast)/;

export function makeDemon(G, g, say) {
  const { sound, motion, calm, stage, fx } = G, el = (t, p) => Object.assign(document.createElement(t), p), body = (...x) => document.body.classList.toggle(...x);
  document.head.append(el('style', { textContent: CSS })); const voice = el('div', { id: 'dvoice' }), mad = el('div', { id: 'madness' }), btn = el('button', { innerHTML: MOUTH, hidden: true }); btn.dataset.k = 'demon'; btn.setAttribute('aria-label', 'Let it in'); $('acts').append(btn); $('hud').before(mad); $('banner').before(voice);
  const words = { hit: $('acts').querySelector('[data-k=attack]'), heavy: $('acts').querySelector('[data-k=heavy]'), special: $('acts').querySelector('[data-k=special]') };
  const me = g.player, mind = makeMind(stage.scene, calm); mind.set({}, 0); let P = null, allowed = false, stageNow = 0, colors = ['#ff3b6b', '#ff3b6b'], hunger = 0, once = false, flesh = null, quiet = 0, voiceT = 0, whisperT = 0, waited = 0, clock = 0, beatT = 0, dark = 0, eyes = 0, roll = 0, zoom = 1, shot = -1, since = 0, used = 0, last = '';

  // ---------- its voice: every letter a little out of place
  const inside = () => !P && !!blade.home;
  const talk = (kind, { force = false, soft = false, time = 0 } = {}) => {
    if (!force && (quiet > 0 || voiceT > 0)) return; const souls = G.kin.souls.filter(q => q.who), from = inside() && BLADE[kind] || LINES[kind], L = from.filter(t => t !== last && (souls.length || !t.includes('{'))); last = L[Math.floor(R() * L.length)] || from[0]; const t = last.replace('{who}', souls.at(-1)?.who || ''); voice.replaceChildren(...t.split(' ').map(w => { const s = el('span'); s.append(...[...w].map(ch => { const i = el('i', { textContent: ch }); i.style.cssText = `--r:${(R() * 14 - 7).toFixed(1)}deg;--y:${(R() * 6 - 3).toFixed(1)}px;--s:${(0.9 + R() * 0.22).toFixed(2)};--d:${(-R()).toFixed(2)}s`; return i; })); return s; })); voice.classList.toggle('soft', soft || !P || P.mode === 'mind' || P.mode === 'tamed'); voice.classList.add('on'); voiceT = time || 1.3 + t.length * 0.035; quiet = 9; if (inside()) me.n.arms?.maw?.say(voiceT * 0.75); else flesh?.say(voiceT * 0.75); sound.play('whisper', { depth: soft ? 0.3 : 1 });
  };
  const blade = makeBlade(G, g, { talk, shake: k => shake(k), get stage() { return stageNow; }, get hunger() { return hunger; }, set hunger(v) { hunger = clamp(v, 0, 1); } }), dwells = () => blade.held || blade.out;
  const whisper = () => { const w = el('div', { className: 'dwhisper', textContent: WHISPER[Math.floor(R() * WHISPER.length)] }), left = R() < 0.5; w.style.cssText = `left:${left ? 6 + R() * 26 : 52 + R() * 30}%;top:${20 + R() * 48}%;--z:${Math.round(20 + R() * 34)}px;--r:${(R() * 40 - 20).toFixed(0)}deg;--c:${R() < 0.5 ? BONE : colors[Math.floor(R() * 2)]}`; mad.after(w); setTimeout(() => w.remove(), 1200); if (R() < 0.5) sound.play('whisper', { depth: R() * 0.6 }); };
  const hush = () => { voiceT = 0; voice.classList.remove('on'); for (const w of document.querySelectorAll('.dwhisper')) w.remove(); };

  // ---------- the double in the mind: the player's own ninja a second time, made when a demon first may come out
  let twin = null, making = null; const prepare = () => making ||= (async () => {
    const own = new Set(G.hero.animations.map(q => q.name)), n = await loadNinja(null, { from: G.hero, moves: { animations: G.hero.animations, moves: Object.fromEntries(Object.entries(G.hero.bareMoves).filter(([k]) => own.has(k))) } }); n.show(false); n.travel = false; await G.breathe(); const A = new Arms(n, stage.scene); A.tricks = new Tricks(n, stage.scene, fx); teach(n); teachTechs(n); teachCombo(n); teachDemon(n); stage.scene.add(n.object); twin = { n, flesh: new DemonBody(n, stage.scene), key: '' };
  })().catch(e => { console.error(e); making = null; });
  const wear = () => { const o = G.maker?.outfit, key = JSON.stringify(o || 0); if (twin.key !== key) { twin.key = key; twin.n.dress(o ? G.maker.wardrobe().build(o) : null); } };

  const able = () => allowed && stageNow > 0 && !!twin && !P && g.hero === me && g.state === 'fight' && !g.net && !g.lock && !g.scene && !g.ultra && !g.duo && !g.feast && !g.soulmind?.on && !g.ascend && !g.view && !me.n.transforming && !me.wild && !me.star && !me.copying && !me.dead && !me.tagIn && !(me.frozen > 0) && !(me.bound > 0) && !(me.foe.frozen > 0) && !g.xray?.on;
  const shake = k => { if (!calm) g.shake(k); }, shreds = (at, n = 16, speed = 4) => { fx.spray(at.clone(), ['#120c1c', '#1c1428', '#05030a'], { n, speed, size: 0.055, shape: 'chip', life: 0.8, gravity: 9 }); fx.spray(at.clone(), colors, { n: Math.round(n / 2), speed: speed * 1.2, life: 0.5 }); };
  const blood = (at, dir, k = 1) => G.gore?.burst(at.clone(), dir, k, true), chest = (o = V()) => me.n.bone('Chest', o);
  const bare = () => { P.weapon = me.n.arms?.id || 'fists'; if (P.weapon !== 'fists') { fx.vanish(me.pos.clone(), colors[0]); me.n.arms.equip('fists', { quiet: true }); } }, rearm = id => { if (id && id !== 'fists' && me.n.arms?.id === 'fists') me.n.arms.equip(id, { quiet: true }); };
  const label = (h, w, s) => { words.heavy.textContent = w; words.special.textContent = s; words.hit.dataset.demon = h; };
  const mode = m => { P.mode = m; P.t = 0; shot = -1; body('seized', m === 'seize'); body('raging', m === 'rage' && !P.lost); body('minded', m === 'mind'); body('demonic', m === 'tamed'); if (m === 'tamed') label('Claw', 'Bite', 'Howl'); else label('', 'Heavy', 'Special'); };

  // ---------- the takeover. Every part once, also when it is skipped
  const push = V(), side = V(), dir = V(), start = V(), CUES = [
    [0, () => { const n = me.n; n.speed = 1; n.rest = 'Idle'; n.play('D_Turn'); flesh.want.flesh = 0.42; flesh.gape = 0; sound.play('heartbeat'); sound.play('curse'); sound.play('slowin'); shake(0.6); talk('seize', { force: true, time: 1.6 }); }],
    [0.45, () => { sound.play('heartbeat'); sound.yell(me.n, 'charge', me.form, true); shake(0.4); }],
    [TURN.snap, () => { flesh.want.flesh = 0.72; sound.play('bone'); sound.play('heavy'); shake(1.3); shreds(chest(), 16); motion.burst(colors[0], 0.5); }], [1.25, () => { sound.play('bone'); flesh.want.gear = 1; shake(0.7); }],
    [TURN.maw, () => { flesh.want.maw = 1; flesh.want.flesh = 1.1; flesh.gape = 0.9; sound.play('gush'); sound.play('bone'); shake(1.6); const p = chest(); blood(p, dir, 0.9); shreds(p, 22, 5); motion.burst(colors[0], 0.7); }],
    [TURN.arms, () => { flesh.want.arms = 1; flesh.gape = 0.2; sound.play('impact', { level: 160 }); sound.play('bone'); sound.play('gush'); shake(1.8); const p = chest(); blood(p, a.copy(dir).negate().setY(0.7), 0.8); shreds(p, 30, 6); fx.dust(me.pos.clone(), 2); g.wreck?.crater?.(me.pos, 0.9); fx.ring(me.pos.clone().setY(0.06), colors[0], { size: 3.4, life: 0.5, width: 0.12 }); }],
    [TURN.eyes, () => { flesh.want.eyes = 1; sound.play('eye'); sound.play('heartbeat'); }], [TURN.look, () => { sound.quiet(me.n, 0.12); sound.play('bone'); flesh.say(0.5); }],
    [TURN.roar, () => {
      flesh.want = { flesh: 1.1, maw: 1, arms: 1, eyes: 1, gear: 1 }; flesh.gape = 1; sound.quiet(me.n, 0.1); sound.play('roar', { depth: 1, level: 300 }); sound.play('roar', { depth: 0.75, level: 200, at: 0.06 }); sound.play('burst', { level: 300 }); shake(2.6); motion.burst(colors[0], 1); motion.burst('#ffffff', 0.5); P.roared = true; const at = me.pos.clone(); fx.boom(at.clone().setY(1.1), colors, 2.6); [0, 0.1, 0.22].forEach((t, i) => fx.later(t, () => fx.ring(at.clone().setY(0.06 + 0.3 * i), colors[i % 2], { size: 5 + i, life: 0.6, width: 0.14 }))); shreds(at.setY(1.2), 40, 8); g.wreck?.blast?.(me.pos, 2.4);
      const S = { dmg: 46, react: 'KnockDown', freeze: 0, heavy: true, skill: 'power' }, f = me.foe; if (!f.dead && !f.down) { f.safe = 0; f.take(me, S); } g.gang?.splash(me, me.pos, 5, S, f);
    }],
  ];
  const seize = kind => {
    if (g.sky.on) g.sky.grounding(); const n = me.n; teachDemon(n); flesh ||= new DemonBody(n, stage.scene); flesh.dress({ stage: stageNow, souls: colors, own: me.form?.glow?.[0] || G.kin.fight?.()?.race && raceOf(G.kin.race).glow[0] || '#35e0e6' }); me.cursed = false; me.infused = 0; me.want = null; me.casting = null; me.hue = null; me.charging = false; sound.charge(false); G.cutin.clear();
    P = me.demon = { mode: 'seize', t: 0, cue: 0, left: 1, grip: 0, power: 1.0 + 0.035 * stageNow, speed: 1.15 + 0.03 * stageNow, tough: 1.15 + 0.03 * stageNow, size: n.object.scale.x, weapon: null, sky: g.sky.allowed, chain: 0, wait: WAIT, lost: false, roared: false }; g.sky.allowed = false; hunger = 0; used++; waited = 0; bare(); mode('seize'); me.away = 0; n.show(true); me.safe = 9; me.dazed = 0; me.combo = 0; me.pos.y = 0;
    // a step of room between the two, so that nothing hides what happens
    const f = me.foe; dir.copy(f.pos).sub(me.pos).setY(0); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize(); side.set(-dir.z, 0, dir.x); n.object.rotation.y = Math.atan2(dir.x, dir.z); start.copy(f.pos); push.copy(me.pos).addScaledVector(dir, 4.4); if (Math.hypot(push.x, push.z) > 7.6) { me.pos.addScaledVector(dir, -2); push.addScaledVector(dir, -2); } f.away = 0; f.n.show(true); f.want = null; if (f.free) f.n.play('HopBack'); f.casting = null; mind.at(me.pos); mind.dress(colors); if (kind) { quiet = 0; P.word = kind; } g.emit('demon', me, 'seize'); };
  const scene = dt => {
    P.t += dt; const n = me.n, f = me.foe; while (P.cue < CUES.length && P.t >= CUES[P.cue][0]) CUES[P.cue++][1](); if (P.word && P.t > 0.05) { talk(P.word, { force: true, time: 1.6 }); P.word = null; }
    if (P.t < TURN.roar && !f.down) { a.copy(start).lerp(push, ease(P.t / 0.45)); f.pos.x = a.x; f.pos.z = a.z; } if (P.t < 0.9 || P.roared) shake(0.12); me.pos.y = 0; f.n.travel = false; f.n.speed = 1; n.update(dt); f.n.update(dt * (P.roared ? 1 : 0.35)); f.n.travel = true; if (f.down) f.pos.addScaledVector(dir, dt * 2.6 * Math.max(0, 1 - (P.t - TURN.roar) / 0.7)); for (const o of g.all) if (o !== me && o !== f && !o.gone) o.n.update(dt * 0.35); if ((beatT -= dt) < 0) { beatT = 0.74 - 0.12 * P.t; if (P.t < TURN.look) sound.play('heartbeat'); }
    n.object.scale.setScalar(P.size * (1 + (0.09 + 0.02 * stageNow) * smooth((P.t - 1.4) / 1.4))); if (P.t > 0.2 && P.t < TURN.look && R() < dt * 9) shreds(chest(), 4, 2); fx.update(dt); if (P.t >= TURN.end) { flesh.gape = 0; me.safe = 0; n.rest = 'Idle'; n.play('Idle'); mode('rage'); }
  };
  const skip = () => { if (P.t < 0.3) return; if (!P.roared) { while (P.cue < CUES.length - 1) CUES[P.cue++][1](); flesh.want = { flesh: 1.1, maw: 1, arms: 1, eyes: 1, gear: 1 }; flesh.jump(); P.t = TURN.roar; } else if (P.t > TURN.roar + 0.35) P.t = TURN.end; };

  // ---------- blows. Used by the demon itself, by the double in the mind, and by a player who has won
  const claw = (f, k) => {
    if (f === me && P.mode === 'tamed' && g.gang && !f.attacking) g.gang.aim(g.gang.near(f.pos, f.move)); const n = f.n, foe = f.foe, B = f === me ? flesh : twin?.flesh; if (n.transforming || f.dead || f.away || f.frozen > 0 || f.bound > 0) return true; if (f.down) return k !== 'vanish'; if (!f.free || BUSY.test(n.current)) { f.want = { k, t: 0.4 }; return true; } const d = f.pos.distanceTo(foe.pos), go = (m, s) => { f.swing(() => n.play(m)); B?.swing(s); return true; };
    if (k === 'attack') { if (foe.down && !aloft(foe) && !foe.away && foe.n.current !== 'GetUp' && d < 2.4 && !foe.stomped) { foe.stomped = true; return go('D_Maul', 0); } if (d > 2.3 && d < 4.8 && !foe.down) return go('D_Pounce', 0); if (g.time - (f.clawT || -9) > 1.1) f.clawI = 0; f.clawT = g.time; const m = CHAIN[(f.clawI = (f.clawI || 0) + 1, f.clawI - 1) % 3]; return go(m, m === 'D_Rake' ? -1 : m === 'D_RakeL' ? 1 : 0); }
    if (k === 'heavy') { if (d > 2.6) return go('D_Pounce', 0); go('D_Bite', 0); if (B) { B.gape = 1; B.grab = 0.6; } sound.play('roar', { depth: 1, level: 10 }); return true; }
    if (k === 'special') { if (!f.spend('special')) return true; f.face(1); n.play('D_Howl'); f.howl = { t: 0, n: 0 }; if (B) B.gape = 0; sound.play('gather', { level: 200 }); return true; } return false;
  };
  // the howl: what it has eaten comes out of the chest and goes for the enemy
  const SOULS = 8, howl = (f, dt) => {
    const H = f.howl; if (!H) return; if (f.n.current !== 'D_Howl') { f.howl = null; return; } H.t += dt; const at = f.n.time, B = f === me ? flesh : twin.flesh; if (B) B.gape = at > 0.5 ? 1 : 0; if (at > 0.52 && !H.go) { H.go = true; sound.play('roar', { depth: 0.9, level: 260 }); sound.play('beam'); shake(1.4); motion.burst(colors[0], 0.7); }
    while (at > 0.55 + H.n * 0.085 && H.n < SOULS) { const i = H.n++, from = f.chest(V()), foe = f.foe, hue = colors[i % colors.length], sd = V(Math.cos(i * 2.4), 0.55 + 0.6 * Math.abs(Math.sin(i * 1.7)), Math.sin(i * 2.4)).multiplyScalar(1.5), end = V(), last = i === SOULS - 1; if (i % 2 === 0) sound.special('Spirit', 'cast');
      fx.fly(0.55 + 0.04 * (i % 3), put => { const M = (col, o) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: col === '#05030a' ? THREE.NormalBlending : THREE.AdditiveBlending }); return [put(new THREE.SphereGeometry(0.17, 14, 10).scale(0.85, 1, 1), M(hue, 0.95)), put(new THREE.ConeGeometry(0.17, 1.1, 12, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.55), M(hue, 0.5)), ...[-1, 1].map(s => put(new THREE.SphereGeometry(0.045, 8, 6).translate(s * 0.065, 0.03, 0.15), M('#05030a', 1), 8)), put(new THREE.SphereGeometry(0.055, 10, 8).scale(1, 1.5, 0.6).translate(0, -0.08, 0.145), M('#05030a', 1), 8)]; },
        u => { foe.chest(end); const q = 1 - u; return V().copy(from).multiplyScalar(q * q).addScaledVector(c.copy(from).lerp(end, 0.4).add(sd), 2 * q * u).addScaledVector(end, u * u); },
        () => { if (g.state !== 'fight' || foe.dead) return; shreds(end.clone(), 7, 4); if (foe.away || foe.safe > 0) return; fx.flash(end.clone(), hue, 0.7, 0.16); shake(last ? 1.2 : 0.4); f.combo++; f.comboT = 1.5; foe.take(f, { dmg: last ? 52 : 20, react: last ? 'KnockDown' : 'HurtLow', freeze: last ? 0.1 : 0.01, heavy: last, special: true, skill: 'special' }); }); }
  };
  // what it does with the body by itself: it never waits, it never blocks
  const O = V(), feral = dt => {
    const f = me, gang = g.gang; if (gang && !f.attacking) gang.aim(gang.near(f.pos)); const foe = f.foe; f.want = null; if (g.state !== 'fight' || foe.dead) return O.set(0, 0, 0); f.rest = 0; const d = a.copy(foe.pos).sub(f.pos).setY(0).length(); a.normalize(); O.copy(a).addScaledVector(b.set(-a.z, 0, a.x), 0.5 * Math.sin(g.time * 7)).normalize(); P.wait -= dt;
    if (!f.free || foe.away || P.wait > 0) return O; if (d > 5.2 && R() < dt * 1.2) { f.vanish(); return O; } if (foe.down && foe.stomped) { if (d < 1.4) O.negate().multiplyScalar(0.6); return O; } if (d < 4.6 && (d > 2.3 ? R() < dt * 7 : true)) { const r = R(); claw(f, d < 2 && r < 0.18 && !foe.down ? 'heavy' : 'attack'); if (r > 0.86) P.wait = 0.25; if (R() < 0.3) { flesh.say(0.4); sound.play('roar', { depth: 1, level: 0 }); } } return O;
  };

  // ---------- the fight for control
  const enter = () => {
    const n = me.n, r = g.rival, f = P.foe = { rival: r, gang: g.gang, team: g.team, ward: g.ward, mind: g.mind, wreck: g.wreck, foe: me.foe, all: g.all.filter(o => o !== me), hp: me.hp, shown: me.shown, full: me.full, energy: me.energy, pos: me.pos.clone(), yaw: n.object.rotation.y };
    sound.play('fall', { level: 0 }); sound.play('slowin'); sound.play('timebreak', { level: 100 }); motion.burst('#ffffff', 1); shake(1.6); mode('mind'); P.over = null; mind.at(V()); fx.clear(); G.gore?.drip && (G.gore.hush = false);
    for (const o of f.all) { o.n.show(false); o.want = null; } P.hidden = [stage.ground, G.explore?.land, ...stage.rocks.map(q => q.o)].filter(q => q?.visible); for (const q of P.hidden) q.visible = false; Object.assign(g, { gang: null, team: null, ward: null, mind: null, wreck: null });
    flesh.off(); n.object.scale.setScalar(P.size); rearm(P.weapon); wear(); const t = twin, S = P.twin ||= new Fighter(g, t.n, 1); S.n = t.n; S.full = 440 + 50 * stageNow; S.kin = null; S.grunt = false; S.name = NAMES[stageNow]; S.ranks = null; S.tint = colors; S.techs = []; S.own = me.own; g.rival = S; S.foe = me; me.foe = S; S.reset(2.0, me.level); S.shown = S.hp; me.full = 720; me.hp = me.shown = 720; me.energy = 0.6; me.pos.set(0, 0, -2.0); n.object.rotation.y = 0; me.safe = 0.4; me.combo = 0; me.freeze = 0; me.dead = false; n.speed = 1; n.rest = 'Idle'; n.play('Idle'); n.show(true);
    S.demon = { mode: 'twin', power: 1.05, speed: 1.05, tough: 1 }; t.flesh.dress({ stage: stageNow, souls: colors, own: colors[0] }); t.flesh.want = { flesh: 1.1, maw: 1, arms: 1, eyes: 1, gear: 1 }; t.flesh.jump(); t.n.object.scale.multiplyScalar(1.1); t.flesh.say(1.6); talk('mind', { force: true }); g.ai = { t: 0.9, plan: 'wait', move: V(), guard: false, charge: false, hits: 0, side: 1 }; flash(); g.emit('demon', me, 'mind');
  };
  const flash = () => { if (calm) return; dark = 1; };
  // somebody is down in the mind, or the jaws have closed
  const decide = win => { if (P.over) return; P.over = { win, t: 0 }; g.slowmo(0.7); sound.play('ko'); shake(1.8); motion.burst(win ? me.colors[0] : colors[0], 1); const l = win ? g.rival : me; sound.play(win ? 'shatter' : 'roar', { depth: 1, level: 200 }); if (!l.dead) { l.dead = true; l.hp = 0; l.n.speed = 1; l.n.play('KnockOut'); } talk(win ? 'win' : 'lose', { force: true, time: 1.9 }); if (win) twin.flesh.want = { flesh: 0.5, maw: 0, arms: 0, eyes: 0, gear: 0 }; };
  const leaveMind = () => {
    const f = P.foe; if (!f) return; P.foe = null; twin.n.show(false); twin.flesh.off(); const S = g.rival; if (S) { S.n.arms?.tricks?.clear(); S.n.object.scale.setScalar(S.n.object.scale.x / 1.1); } fx.clear(); for (const q of P.hidden) q.visible = true; Object.assign(g, { rival: f.rival, gang: f.gang, team: f.team, ward: f.ward, mind: f.mind, wreck: f.wreck }); me.foe = f.foe; Object.assign(me, { full: f.full, hp: f.hp, shown: f.shown, energy: f.energy, dead: false, want: null, combo: 0, away: 0, freeze: 0, doom: 0, howl: null }); me.pos.copy(f.pos); me.n.object.rotation.y = f.yaw; me.n.show(true); for (const o of f.all) if (!o.gone) { o.n.show(true); o.away = 0; o.safe = Math.max(o.safe, 0.5); } if (g.team) for (const s of g.team.sides) for (const o of s.list) if (o !== g.hero && o !== g.rival) o.n.show(false);
    mind.at(me.pos);
  };
  const back = win => {
    leaveMind(); const n = me.n; bare(); flesh.want = { flesh: 1.1, maw: 1, arms: 1, eyes: 1, gear: 1 }; flesh.tame = win ? 1 : 0; flesh.jump(); n.object.scale.setScalar(P.size * (1.09 + 0.02 * stageNow)); n.rest = 'Idle'; me.safe = 0.9; motion.burst('#ffffff', 1); shake(2); const f = me.foe;
    if (win) { G.demon.won(); mode('tamed'); P.power += 0.12; P.left = 1; P.lasts = TAMED + Math.min(10, G.demon.wins); n.play('D_Snap'); const c2 = [flesh.own, '#ffffff'], at = me.pos.clone(); g.fx.later(0.42, () => { fx.boom(at.clone().setY(1.1), c2, 2.4); [0, 0.1].forEach((t, i) => fx.later(t, () => fx.ring(at.clone().setY(0.06 + 0.3 * i), c2[i], { size: 5, life: 0.6, width: 0.14 }))); sound.play('fuse'); sound.play('burst', { level: 300 }); shake(1.6); if (P && !f.dead && !f.down && f.pos.distanceTo(me.pos) < 4) f.take(me, { dmg: 40, react: 'KnockDown', freeze: 0.05, heavy: true, skill: 'power' }); }); sound.yell(n, 'burst', me.form, true); g.fx.later(0.8, () => sound.quiet(n, 0.4)); say('Under control', 1.5); G.cutin.show(n, flesh.own); me.energy = Math.max(me.energy, 0.7); }
    else { G.demon.fell(); P.lost = true; mode('rage'); P.left = AGAIN / RAGE; P.grip = 0; n.play('PowerUp'); sound.play('roar', { depth: 1, level: 300 }); P.wait = 0.8; }
    g.emit('demon', me, win ? 'won' : 'lost');
  };
  // it goes back inside
  const sleep = ({ tired = false, fast = false } = {}) => {
    if (!P) return; if (P.mode === 'mind') { leaveMind(); } const n = me.n, p = P; P = me.demon = null; me.howl = null; g.sky.allowed = p.sky; body('seized', false); body('raging', false); body('minded', false); body('demonic', false); label('', 'Heavy', 'Special'); n.object.scale.setScalar(p.size); me.safe = Math.min(me.safe, 0.5); sound.quiet(n, 0.2); flesh.tame = 0; flesh.gape = 0; if (fast) flesh.off(); else { flesh.want = { flesh: 0, maw: 0, arms: 0, eyes: 0, gear: 0 }; shreds(chest(), 26, 4); fx.vanish(me.pos.clone(), colors[0]); sound.play('down'); } rearm(p.weapon); if (fast) { dark = eyes = 0; mind.set({ dark: 0, eyes: 0, inside: 0, shut: 0 }, 0); }
    if (g.state === 'fight' && !me.dead && !fast) { if (tired) { me.energy = 0; me.dazed = 1.7; n.play('Stagger'); talk('spent', { force: true }); if (n.form) { n.powerDown(); } } else { n.play('Idle'); talk('sleep', { force: true, soft: true }); } } g.emit('demon', me, 'sleep');
  };

  const demon = {
    get inside() { return !!P?.foe; }, get out() { return !!P || blade.out; }, blade, get state() { return P; }, get hunger() { return hunger; }, set hunger(v) { hunger = clamp(v, 0, 1); }, get ready() { return hunger >= 1 && able(); }, get flesh() { return flesh; }, get twin() { return twin; }, prepare, talk, mind,
    begin(foe) { const real = !foe.net && !foe.trial && !foe.me && !foe.task; allowed = real && !blade.home && !G.online?.joined; stageNow = allowed || real && blade.home ? G.demon.stage : 0; blade.begin(real); hunger = Math.min(0.4, 0.10 + 0.05 * stageNow); once = false; used = 0; waited = 0; quiet = 3 + R() * 5; if (stageNow) { const L = G.demon.colors; colors = [L[0], L[1] || L[0], ...L.slice(2)]; for (const o of [btn, mad]) o.style.setProperty('--c', colors[0]); $('acts').style.setProperty('--c', colors[0]); if (allowed) prepare(); } btn.hidden = true; },
    word: k => P && k === 'attack' ? P.mode === 'rage' && !P.lost ? 'Fight it' : P.mode === 'tamed' ? 'Claw' : '' : '',
    // buttons, before the fight sees them. True: used up
    tap(k) {
      if (g.state !== 'fight') return k === 'demon';
      if (!P) { if (k !== 'demon') return false; if (blade.home) { if (blade.out) blade.back(); else if (hunger >= 1 && blade.can()) blade.loose(); else sound.play('empty'); return true; } if (hunger >= 1 && able()) seize(); else sound.play('empty'); return true; }
      if (P.mode === 'seize') { skip(); return true; } if (P.mode === 'rage') { if (!P.lost && g.state === 'fight' && P.t > 0.25) { P.grip = Math.min(1, P.grip + 0.10 - 0.006 * stageNow); sound.play('heartbeat'); shake(0.35); if (P.grip > 0.45 && !P.told) { P.told = true; talk('grip', { force: true }); } } return true; }
      if (k === 'demon') { if (P.mode === 'tamed' && P.t > 1) sleep(); return true; } return P.mode === 'tamed' ? /^(ult|power|tag|team|fly|up|down)$/.test(k) || k.startsWith('t:') : /^(ult|tag|team|fly|up|down)$/.test(k);
    },
    // what a fighter with a demon's body does with a press; also asked by the computer
    press(f, k) { if (!f.demon) return false; if (f === me && P.mode !== 'tamed') return P.mode !== 'mind'; if (/^(power|t:.*|fly)$/.test(k)) return true; return claw(f, k); },
    // who moves the body: null while the player does
    drive(f, dt) { if (!P && blade.home) return blade.drive(f); if (f.demon) { howl(f, dt); f.stone = f.demon.mode === 'rage' ? 0.2 : f.stone; } if (f !== me || !P) return null; if (P.mode === 'rage') return feral(dt); if (P.over) return O.set(0, 0, 0); return null; },
    // hits on a raging body do not stop it
    struck(f, S) { if (!f.demon) return S; if (f === me && P.mode === 'seize') return null; return f === me && P.mode === 'rage' ? { ...S, heavy: false, freeze: Math.min(S.freeze || 0, 0.03) } : S; },
    // the blow that would have ended it: a starving demon does not let its body die. Once in a fight
    refuse(f) { if (f === me && !once && hunger >= 0.6 && blade.can()) { once = true; f.hp = f.shown = Math.round(0.28 * (f.full || 1000)); g.slowmo(0.3); f.safe = 0.6; blade.loose(); talk('refuse', { force: true }); return true; } if (f !== me || once || hunger < 1 || !able()) return false; once = true; f.hp = f.shown = Math.round(0.28 * (f.full || 1000)); g.slowmo(0.3); seize('refuse'); return true; },
    note(type, who, d) {
      if (!stageNow) return; if (type === 'demon' || blade.home && !dwells()) return; if (type === 'tied' && who === me) blade.bit(); if (type === 'damage' && !P && !blade.out) { const k = (1 + 0.08 * stageNow) * (used ? 0.6 : 1); if (who === me) { hunger = Math.min(1, hunger + d / 820 * k); if (d > 30 && R() < 0.35) talk(me.hp < 0.32 * (me.full || 1000) ? 'low' : 'hurt', { soft: true }); } else if (who.side && who.foe === me) { hunger = Math.min(1, hunger + d / 1900 * k); if (me.combo > 5 && R() < 0.12) talk('hit', { soft: true }); } }
      if (type === 'combohit' && who === me && !P) talk('bone', { soft: true }); if (type === 'fight') { if (R() < 0.55) { quiet = 0; g.fx.later(1.8, () => talk('start', { soft: true })); } } if (type === 'ko' && who !== me && who.side) { quiet = 0; g.fx.later(0.5, () => talk('ko', { soft: !P })); }
    },
    fell(who) { if (!P?.foe) return false; decide(who !== me); return true; },
    reset(f) { if (f !== me) return; blade.end({ fast: true }); if (P) sleep({ fast: true }); flesh?.off(); hush(); },
    end() { blade.end({ fast: true }); if (P) sleep({ fast: true }); },
    clear() { blade.end({ fast: true }); if (P) sleep({ fast: true }); flesh?.off(); twin?.flesh.off(); hush(); dark = eyes = 0; mind.set({ dark: 0, eyes: 0, inside: 0, shut: 0 }, 0); btn.hidden = true; stageNow = 0; },
    // the time of the fight. True while the takeover has it for itself
    frame(dt) {
      if (g.state === 'idle') return false; clock += dt; quiet -= dt; if (voiceT > 0 && (voiceT -= dt) <= 0) voice.classList.remove('on'); if (!P) { if (blade.home) blade.frame(dt * (g.slow || 1)); if (g.state === 'fight' && stageNow && (!blade.home || blade.held)) { if (hunger >= 1) { if (!waited) talk('full', { force: true }); waited += dt; if (waited > 9 && quiet <= 0) talk('wait', { soft: true }); if (g.auto?.on && waited > 1.2 && able()) seize(); } } return false; }
      if (P.mode === 'seize') { if (g.state !== 'fight') { sleep({ fast: true }); return false; } g.time += dt; scene(dt); return true; }
      const t = dt * (g.slow || 1); P.t += t; if (g.state !== 'fight') { if (g.state === 'over' && (P.end = (P.end || 0) + dt) > 1.15) sleep(); return false; } if ((beatT -= dt) < 0) { beatT = 0.74; if (P.mode !== 'tamed') sound.play('heartbeat'); }
      if (P.mode === 'rage') {
        P.left -= t / RAGE; const full = me.full || 1000; if (me.hp > 0.12 * full) { me.hp -= full * t * (P.lost ? 0.022 : 0.012); me.shown = Math.max(me.shown, me.hp); } if (g.auto?.on && !P.lost) P.grip += dt * 0.24; else if (P.grip < 1) P.grip = Math.max(0, P.grip - SLIP * dt); if ((whisperT -= dt) < 0) { whisperT = 0.35 + R() * 0.7; whisper(); }
        if (P.grip >= 1 && !me.down && !me.away) enter(); else if (P.left <= 0 && me.n.free) sleep({ tired: true });
      } else if (P.mode === 'mind') {
        if (P.over) { P.over.t += dt; if (P.over.t > 1.5) back(P.over.win); } else { for (const f of [me, g.rival]) { const r = Math.hypot(f.pos.x, f.pos.z); if (r > 6) { f.pos.x *= 6 / r; f.pos.z *= 6 / r; } } if (P.t > MIND) decide(false); }
      } else if (P.mode === 'tamed') { P.left -= t / P.lasts; if (P.left <= 0 && me.n.free) sleep(); } return false;
    },
    // everything that is only looked at, and the camera while it has one
    view(camAt, look, dt) {
      if (P && (g.feast || g.ultra || g.duo)) sleep({ fast: true }); blade.view(dt); const T = Math.min(dt, 0.05) * (P?.mode === 'seize' ? 1 : g.slow || 1); if (flesh) flesh.step(T); if (P?.foe) twin.flesh.step(T);
      const m = P?.mode, D = m === 'seize' ? smooth(P.t / 0.5) * 0.92 : m === 'rage' ? 0.94 : m === 'mind' ? 1 : m === 'tamed' ? 0 : 0, E = m === 'seize' ? smooth((P.t - TURN.eyes) / 0.7) : m === 'rage' || m === 'mind' ? 1 : 0; dark += clamp(D - dark, -dt * 1.8, dt * 4); eyes += clamp(E - eyes, -dt * 3, dt * 2.5); const inn = m === 'mind' ? smooth(P.t / 0.9) : 0; if (dark > 0 || mind.g.visible) { if (m === 'rage') { mind.g.position.x += (me.pos.x - mind.g.position.x) * (1 - Math.exp(-dt * 2)); mind.g.position.z += (me.pos.z - mind.g.position.z) * (1 - Math.exp(-dt * 2)); } mind.set({ dark, eyes, inside: inn, shut: m === 'mind' ? P.over ? P.shut : P.shut = clamp(P.t / MIND, 0, 1) : 0 }, dt, m === 'mind' ? [me.pos, g.rival.pos] : null); }
      btn.hidden = !stageNow || (blade.home ? !dwells() : !twin) || g.hero !== me || m === 'mind' || g.state === 'over' || !!g.practice || !!g.soulmind?.on; if (!btn.hidden) { const k = m === 'tamed' || m === 'rage' ? P.left : blade.out ? blade.left : hunger; btn.style.setProperty('--k', clamp(k, 0, 1).toFixed(3)); btn.classList.toggle('full', !P && hunger >= 1); } if (m === 'rage') words.hit.style.setProperty('--g', P.grip.toFixed(3));
      roll += ((m === 'rage' && !calm ? 0.055 * Math.sin(clock * 1.9) + 0.02 * Math.sin(clock * 5.3) : m === 'mind' && !calm ? 0.025 * Math.sin(clock * 0.9) : m === 'seize' && !calm ? P.roll || 0 : 0) - roll) * (1 - Math.exp(-dt * (m === 'seize' ? 14 : 4))); zoom += ((m === 'rage' && !calm ? 1.07 + 0.05 * Math.sin(clock * 8.5) * Math.exp(-(clock * 1.35 % 1) * 4) : m === 'seize' ? P.zoom || 1 : 1) - zoom) * (1 - Math.exp(-dt * 10));
      if (m !== 'seize') return false; const t = P.t, k = t < TURN.snap ? 0 : t < TURN.maw ? 1 : t < TURN.arms ? 2 : t < TURN.eyes ? 3 : t < TURN.roar ? 4 : 5; if (k !== shot) { shot = k; since = 0; } since += dt; const s = calm ? 0 : since, p = me.pos, j = () => calm ? 0 : (R() - 0.5) * 0.035;
      if (k === 0) { camAt.copy(p).addScaledVector(dir, 2.7 - 0.7 * s).addScaledVector(side, 0.9).setY(0.75); look.copy(p).setY(0.95); P.roll = 0.05; P.zoom = 1; }                                       // bent over, the camera creeping in
      else if (k === 1) { camAt.copy(p).addScaledVector(side, 2.7).addScaledVector(dir, 0.75 - 0.4 * s).setY(0.95); look.copy(p).setY(1.12); P.roll = -0.12; }                                     // from the side, as the back bends the wrong way
      else if (k === 2) { me.n.bone('Chest', a); camAt.copy(a).addScaledVector(dir, 1.75 - 0.35 * s).addScaledVector(side, 0.25); camAt.y = a.y + 0.55; look.copy(a); look.y += 0.12; camAt.x += j(); camAt.y += j(); P.roll = 0.10; }        // the mouth
      else if (k === 3) { camAt.copy(p).addScaledVector(dir, -2.3 - 0.8 * ease(s * 3)).addScaledVector(side, 1.7).setY(2.15 + 0.2 * s); look.copy(p).setY(0.95); P.roll = -0.10; }                     // from behind and above: the arms
      else if (k === 4) { me.n.bone('Head', a); camAt.copy(a).addScaledVector(dir, 1.65 - 0.35 * s).addScaledVector(side, -0.30).setY(0.42); look.copy(a); look.y += 0.06; P.roll = 0.06; P.zoom = 0.9; }  // on the floor in front of the face
      else { camAt.copy(p).addScaledVector(dir, 2.4 + 1.6 * ease(s / 0.5)).addScaledVector(side, -0.9).setY(0.55 + 0.25 * s); look.copy(p).setY(1.25); P.roll = 0.08 * Math.sin(s * 30) * Math.exp(-s * 3); P.zoom = 1.12; } return true;
    },
    lens(camera) { if (Math.abs(roll) > 1e-3) camera.rotateZ(roll); if (Math.abs(zoom - 1) > 2e-3) { camera.fov *= zoom; camera.updateProjectionMatrix(); } },
  };
  // while it has the body, a touch anywhere is a struggle
  $('game').addEventListener('pointerdown', e => { if (P && !e.target.closest('dialog,button') && (P.mode === 'seize' || P.mode === 'rage')) demon.tap('any'); }, true);
  return demon;
}
