// Self-made ultimates in a fight: the meter that fills with every blow, the button, the rivals who have one too, and the scene itself.
//   fight.ults = makeUlts({ fight, stage, sound, motion, calm, land })      land() is the open world, out of sight while the scene plays
//   fighter.ultimate = recipe      see ult.js. Whoever has none has no button
//   fighter.ult                    the meter, 0 to 1. It fills from blows given and taken, and is separate from energy
//   fight.press('ult')             uses it. A press that comes at a bad moment is remembered for two seconds
//   fight.ultra                    the scene while it plays: Fight.update() then only calls ultra.step(dt), and every press goes to ultra.press()
// While the ring closes, one press on the beat makes the blow harder, or for the one who is hit, softer.
import * as THREE from 'three';
import { hue, ease, smooth, clamp, lerp, V } from './ninja-techfx.js';
import { teachUlt, CHARGE, LEAVE } from './ult-moves.js';
import { SHAPES, FINISHES, makeWorld, gather, rune } from './ult-fx.js';
import { cleanUlt } from './ult.js';
export const TAKEN = 1 / 900, GIVEN = 1 / 1100, DAMAGE = 330, MOST = 0.42;
const START = 0.2, GAP = 6.8, RING = 0.75, WINDOW = 0.14, DISC = new Set(['Lunar', 'Solar', 'Crimson', 'Void', 'Spirit']);

// where the pose holds the power
const HOLD = {
  signs: (n, o, f) => mid(n, o).addScaledVector(f, 0.16).add(UP(0.04)), sky: (n, o) => mid(n, o).add(UP(0.42)), hip: (n, o) => mid(n, o), float: (n, o) => mid(n, o).add(UP(0.95)), ground: (n, o) => n.bone('RightFingers2', o).add(UP(0.02)), finger: (n, o) => n.bone('RightFingers2', o).add(UP(0.28)), roar: (n, o) => n.bone('Head', o).add(UP(0.75)), whirl: (n, o) => n.bone('RightFingers2', o),
}, tmp = V(), up = V(), UP = y => up.set(0, y, 0), mid = (n, o) => { n.bone('LeftFingers1', tmp); n.bone('RightFingers1', o); return o.add(tmp).multiplyScalar(0.5); };
export const holdAt = (n, pose, out) => (HOLD[pose] || HOLD.signs)(n, out, V(0, 0, 1).applyQuaternion(n.object.quaternion)), handsAt = mid;

// ---------- the words and the ring
const style = `#ultword{position:fixed;left:46%;right:18px;bottom:14%;z-index:3;pointer-events:none;text-align:right;opacity:0;visibility:hidden}#ultword b{display:inline-block;font:400 clamp(40px,9.6cqw,104px)/.92 Bangers,Impact,sans-serif;letter-spacing:.02em;color:#fff;-webkit-text-stroke:10px #0d0b14;paint-order:stroke fill;transform:rotate(-3deg) skewX(-9deg);filter:drop-shadow(5px 5px 0 var(--a));transform-origin:100% 100%}#ultword b.long{font-size:clamp(32px,7.8cqw,84px)}
#ultword.on{opacity:1;visibility:visible}#ultword.on b{animation:ultin .34s cubic-bezier(.2,.9,.3,1) backwards}#ultword.off{opacity:0;transform:translateX(-9%) skewX(-14deg);transition:opacity .22s,transform .22s,visibility 0s .22s}@keyframes ultin{0%{transform:rotate(-3deg) skewX(-9deg) scale(3.4);opacity:0}70%{transform:rotate(-3deg) skewX(-9deg) scale(.94);opacity:1}}
#ultring{position:fixed;right:58px;bottom:17%;width:120px;height:120px;z-index:3;pointer-events:none;visibility:hidden}#ultring.on{visibility:visible}#ultring i{position:absolute;inset:0;border-radius:50%}#ultring i:first-child{border:7px solid #0d0b14;box-shadow:inset 0 0 0 5px var(--b),0 0 0 3px var(--b)}#ultring i:nth-child(2){border:6px solid #fff;box-shadow:0 0 0 3px #0d0b14,inset 0 0 0 3px #0d0b14}#ultring b{position:absolute;inset:0;display:grid;place-items:center;font:400 32px/1 Bangers,Impact,sans-serif;color:#fff;-webkit-text-stroke:7px #0d0b14;paint-order:stroke fill;transform:rotate(-5deg)}
#ultring.good i{border-color:var(--b);background:#fff6;transform:scale(1.12)!important}#ultring.late{opacity:.35}#ultbars{position:fixed;left:0;right:0;top:0;bottom:0;z-index:2;pointer-events:none}#ultbars i{position:absolute;left:calc(-1*var(--l) - 4px);right:calc(-1*var(--r) - 4px);height:9%;background:#0b0718;transition:transform .22s cubic-bezier(.3,.8,.4,1)}#ultbars i:first-child{top:-1px;transform:translateY(-101%)}#ultbars i:last-child{bottom:-1px;transform:translateY(101%)}#ultbars.on i{transform:none}
body.ultra :is(#hud,#air,#pad,#swap,#swapt,#combo,#quit,#grow,#danger,#team,#eat){visibility:hidden!important}body.ultra #banner{top:11%}@media (prefers-reduced-motion:reduce){#ultword.on b{animation:none}}`;
let words = null; const dom = () => words ||= (() => { const el = (id, ...kids) => { const e = document.createElement('div'); e.id = id; e.append(...kids.map(k => document.createElement(k))); return e; }, w = { name: el('ultword', 'b'), ring: el('ultring', 'i', 'i', 'b'), bars: el('ultbars', 'i', 'i') }; document.head.append(Object.assign(document.createElement('style'), { textContent: style })); document.getElementById('quit').after(w.bars, w.name, w.ring); w.name.setAttribute('aria-live', 'polite'); return w; })();

// The same ultimate on the phone of somebody who only watches (show.js): the poses arrive by themselves, this adds the light. at(t) follows the scene's own clock.
export function watchUlt(g, f, recipe) {
  const R = cleanUlt(recipe), o = f.foe; if (!R) return null; teachUlt(f.n, R.pose, R.shape); const n = f.n, fx = g.fx, sound = g.sound, C = hue(R.el), Sh = SHAPES[R.shape], Fi = FINISHES[R.finish], LET = START + CHARGE, OUT = LET + LEAVE, FIN = OUT + Sh.travel + Sh.hold, BLOW = FIN + Fi.blow; let t = 0, cue = 0, over = false;
  const dir = () => { const d = o.pos.clone().sub(f.pos).setY(0); if (d.lengthSq() < 0.01) d.set(0, 0, 1); return d.normalize(); }, who = () => { const d = dir(); return { el: R.el, colors: C, dir: d, side: V(-d.z, 0, d.x), size: 1, hands: out => t < LET ? HOLD[R.pose](n, out, d) : mid(n, out) }; };
  const shaped = () => { const w = who(), from = mid(n, V()); if (Sh.prep > 0.3) from.copy(f.pos).addScaledVector(w.dir, 0.4).setY(1.35); return { ...w, from, to: o.pos.clone().setY(1.25), floor: o.pos.clone().setY(0), beat() {}, crack: () => sound.play('shatter'), slice: () => sound.play('cut'), lock: () => sound.play('clang') }; };
  const CUES = [[START, () => { sound.play('gather', { level: 260 }); gather(fx, { ...who(), wait: 0.6 }, OUT - START, () => over || t > OUT); }], [0.78, () => { const d = dir(); sound.play('burst', { level: 220 }); rune(fx, R.el, f.pos.clone().addScaledVector(d, -1.7).setY(2), f.pos.clone().addScaledVector(d, 4).setY(1.2), 2.7, OUT - 0.53, C); fx.dust(f.pos.clone().setY(0.05), 2); }],
    [OUT - Sh.prep, () => { Sh.make(fx, shaped()); sound.special(R.el, 'cast'); }], [OUT, () => { sound.play(R.shape === 'beam' ? 'beam' : 'burst', { level: 260 }); fx.dust(f.pos.clone().setY(0.05), 2.4); }], [FIN, () => Fi.make(fx, shaped())], [BLOW, () => { sound.play('crash'); sound.play('burst', { level: 300 }); sound.special(R.el, 'land'); }]].sort((a, b) => a[0] - b[0]);
  return { at(now) { t = Math.max(t, now); while (cue < CUES.length && t >= CUES[cue][0]) CUES[cue++][1](); }, end() { over = true; } };
}

export function makeUlts({ fight: g, stage, sound, motion, calm, land = () => null }) {
  const D = dom(), mine = f => f === g.hero;
  // may it start right now; if not, a press waits a little
  const quiet = f => { const o = f.foe; return !!f.ultimate && f.ult >= 1 && !f.dead && !o.dead && !f.away && !o.away && !f.n.transforming && !o.n.transforming && !f.tagIn && !o.tagIn && !(f.frozen > 0 || o.frozen > 0 || f.bound > 0) && !g.scene && !g.lock && !(g.sky.on && (g.sky.busy(f) || g.sky.busy(o))) && !g.sky.flight && !g.sky.glide && !g.sky.up; };
  const allowed = () => g.state === 'fight' && !g.net && !g.ultra && !g.duo && !g.feast && !g.hero.wild && !g.rival.wild && !g.soulmind?.on;
  const cut = () => { g.ultra?.end(); };
  return {
    get ready() { return allowed() && g.hero.ult >= 1 && !!g.hero.ultimate; },
    has: f => !!f.ultimate && !g.net,
    press(f) { if (!f.ultimate || g.net || g.state !== 'fight') return; if (f.ult < 1) { if (mine(f)) sound?.play('empty'); return; } if (allowed() && quiet(f)) begin(f); else f.ultWant = 2; },
    // every blow fills both meters
    blow(from, to, dmg, S) { if (S.skill === 'ult' || g.net) return; if (from.ultimate && from.ult < 1) { from.ult = Math.min(1, from.ult + dmg * GIVEN); if (from.ult >= 1) this.full(from); } if (to.ultimate && to.ult < 1) { to.ult = Math.min(1, to.ult + dmg * TAKEN); if (to.ult >= 1) this.full(to); } },
    full(f) { if (!mine(f)) return; sound?.play('ready'); g.emit('ultready', f); },
    tick(dt) {
      if (g.state !== 'fight' || g.net) return;
      for (const f of [g.hero, g.rival]) { if (!f.ultimate) continue; if (f.always) f.ult = 1; if (f.ultWant > 0) { f.ultWant -= dt; if (allowed() && quiet(f)) { f.ultWant = 0; begin(f); return; } } }
      const r = g.rival, D3 = g.difficulty; if (r.ultimate && !r.grunt && !g.practice && !g.spar && r.ult >= 1 && r.hp < (r.full || 1000) * 0.7 && allowed() && quiet(r) && !g.hero.down && Math.random() < dt * [0, 0.35, 0.8][D3]) begin(r);
    },
    begin: f => begin(f), end: cut, get dom() { return D; },
  };

  function begin(f) {
    const o = f.foe, R = cleanUlt(f.ultimate); if (!R) return; const n = f.n, m = o.n, fx = g.fx, Sh = SHAPES[R.shape], Fi = FINISHES[R.finish], C = hue(R.el), P = f.pos, Q = o.pos;
    f.ult = 0; f.ultWant = 0; f.want = o.want = null; const mob = g.gang ? g.gang.mob.filter(x => x !== o && !x.gone) : [], mates = g.team ? g.team.all.filter(x => x !== f && x !== o && !x.dead) : [];
    if (g.sky.on) g.sky.grounding(); g.slow = 1; g.bullet = 0; sound?.charge(false);
    // face to face across the middle of the ring
    const dir = V().copy(Q).sub(P).setY(0); if (dir.lengthSq() < 0.01) dir.set(Math.sin(n.object.rotation.y), 0, Math.cos(n.object.rotation.y)); dir.normalize(); const side = V(-dir.z, 0, dir.x), home = V(), target = V(), stand = () => { P.copy(home); n.object.rotation.y = Math.atan2(dir.x, dir.z); }, base = V().copy(P).add(Q).multiplyScalar(0.5).setY(0).clampLength(0, 3);
    home.copy(base).addScaledVector(dir, -GAP / 2); target.copy(base).addScaledVector(dir, GAP / 2);
    const [charge, release] = teachUlt(n, R.pose, R.shape), LET = START + CHARGE, OUT = LET + LEAVE, HIT = OUT + Sh.travel, FIN = HIT + Sh.hold, BLOW = FIN + Fi.blow, BEAT = BLOW - 0.12; let END = BLOW + Math.max(1.35, Fi.life - Fi.blow + 0.15);
    const root = new THREE.Group(), world = makeWorld(R.el, 24), chest = V(), hands = V(), head = V(), face = V(), want = V(), aim = V(); world.g.position.copy(base); root.add(world.g); stage.scene.add(root); const hidden = [stage.ground, land(), ...stage.rocks.map(r => r.o)].filter(m => m?.visible); for (const m of hidden) m.visible = false;
    let t = 0, clock = 0, cue = 0, shot = -1, since = 0, tap = null, flash = 0, slow = 0, heat = 0, lift = 0, over = false, dealt = false, pain = 0; const look0 = V(), cam0 = V();
    const who = { el: R.el, colors: C, dir, side, size: 1, hands: out => t < LET ? HOLD[R.pose](n, out, dir) : mid(n, out) }, shake = k => { if (!calm) g.shake(k); }, beat = k => shake(k);
    for (const x of [f, o]) { x.freeze = 0; x.hue = null; x.casting = null; x.dazed = 0; x.charging = false; x.lift = 0; x.n.speed = 1; x.n.travel = false; x.n.show(true); x.n.rest = 'Idle'; x.n.arms?.show(false); } for (const x of [...mob, ...mates]) x.n.show(false);
    stand(); Q.copy(target); m.object.rotation.y = Math.atan2(-dir.x, -dir.z); m.play('Idle'); n.play('Idle'); D.name.style.setProperty('--a', C[0]); D.ring.style.setProperty('--b', C[1]); D.name.firstChild.textContent = R.name; D.name.firstChild.classList.toggle('long', R.name.length > 14); D.ring.lastChild.textContent = mine(f) ? 'Strike' : 'Brace'; document.body.classList.add('ultra'); D.bars.classList.toggle('on', !calm);
    const say = on => { D.name.classList.toggle('on', on); D.name.classList.toggle('off', !on && D.name.classList.contains('seen')); D.name.classList.toggle('seen', on); }, ring = on => { D.ring.classList.toggle('on', on); if (!on) D.ring.classList.remove('good', 'late'); };
    const shaped = () => { mid(n, hands); if (Sh.prep > 0.3) hands.copy(home).addScaledVector(dir, 0.4).setY(1.35); o.chest(chest); return { ...who, from: hands.clone(), to: target.clone().setY(1.25), floor: target.clone().setY(0), beat, crack: () => sound?.play('shatter'), slice: () => sound?.play('cut'), lock: () => sound?.play('clang') }; };
    const deal = () => {
      if (dealt) return; dealt = true; ring(false); const lead = !mine(f), rnd = Math.random(), good = tap !== null && tap, helped = lead ? 1 + (rnd < [0, 0.3, 0.55][g.difficulty] ? 0.2 : 0) : 1 + (good ? 0.2 : 0), held = lead ? good ? 0.5 : 1 : rnd < [0.05, 0.2, 0.35][g.difficulty] ? 0.5 : 1;
      const full = o.full || 1000, raw = Math.min(full * MOST, DAMAGE * 0.85 * f.stats.power / o.stats.tough * (f.side ? g.might : 1)) * helped * held; Q.setY(0); lift = 0; f.combo = 0; o.safe = 0; o.stone = 0; o.take(f, { dmg: raw, raw, react: Fi === FINISHES.boom || Sh.lifts ? 'Launch' : 'KnockDown', freeze: 0, heavy: true, special: true, pierce: true, skill: 'ult' });
      if (g.gang) g.gang.splash?.(f, target, 5, { dmg: raw * 0.6, react: 'KnockDown', heavy: true, special: true, skill: 'ult' }, o); if (o.dead) END = Math.min(END, BLOW + 1.35); if (held < 1 && lead) g.emit('braced', o); if (good && !lead) g.emit('perfect', f);
      g.wreck?.blast(target.clone(), 3); g.wreck?.crater?.(target.clone(), 1.6); g.wreck?.scar?.(target.clone(), { size: 4.4, kind: R.shape, element: R.el });
    };
    const CUES = [
      [0, () => { sound?.play('freeze'); fx.ring(P.clone().setY(0.06), C[0], { size: 3, life: 0.5, width: 0.1 }); }],
      [START, () => { n.play(charge); sound?.play('gather', { level: 260 }); motion?.burst(C[0], 0.8); gather(fx, { ...who, wait: 0.6 }, OUT - START + 0.04, () => over); }],
      [0.78, () => { say(true); sound?.play(R.pose === 'roar' ? 'roar' : 'burst', { level: 220, depth: f.side ? 0.9 : 0.3 }); if (!calm) motion?.burst(C[1], 1); shake(1); rune(fx, R.el, home.clone().addScaledVector(dir, -1.7).setY(2.0), home.clone().addScaledVector(dir, 4).setY(1.2), 2.7, OUT - 0.78 + 0.25, C); fx.ring(P.clone().setY(0.06), C[0], { size: 4.5, life: 0.6, width: 0.1 }); fx.dust(P.clone().setY(0.05), 2); }],
      [LET, () => { n.play(release); say(false); }],
      [OUT - Sh.prep, () => { Sh.make(fx, shaped()); sound?.special(R.el, 'cast'); if (Sh.prep > 0.3) shake(0.8); }],
      [OUT, () => { flash = calm ? 0 : 0.85; sound?.play({ beam: 'beam', beast: 'roar', blade: 'bigswing', fist: 'bigswing', storm: 'roar', quake: 'crash' }[R.shape] || 'burst', { level: 260, depth: 0.8 }); shake(1.6); fx.dust(P.clone().setY(0.05), 2.4); motion?.burst(C[0], 1); }],
      [HIT, () => { if (!m.moves.HurtLow) return; m.play('HurtLow'); sound?.play('heavy'); sound?.play('impact'); sound?.special(R.el, 'land'); shake(2); flash = calm ? 0 : 0.5; }],
      [FIN, () => { Fi.make(fx, { ...shaped(), size: 1 }); if (R.finish === 'hole') sound?.special('Void', 'cast'); if (Fi.passes) { fx.vanish(P.clone(), C[0]); sound?.play('vanish'); n.show(false); } else sound?.play('gather', { level: 200 }); }],
      [BLOW, () => { flash = calm ? 0.25 : 1; slow = calm ? 0 : 0.5; sound?.play('crash'); sound?.play('thunder', { level: 240 }); sound?.play('burst', { level: 300 }); sound?.special(R.el, 'land'); shake(3); motion?.burst('#ffffff', 1); if (Fi.passes) { home.copy(target).addScaledVector(dir, 2.6); P.copy(home); n.show(true); n.arms?.show(false); n.play(release); fx.vanish(P.clone(), C[0]); } deal(); }],
      [Infinity, () => {}],
    ].sort((a, b) => a[0] - b[0]);
    const go = () => { while (cue < CUES.length && t >= CUES[cue][0]) CUES[cue++][1](); };
    const S = g.ultra = {
      who: f, recipe: R, get time() { return t; }, get over() { return over; }, get dealt() { return dealt; }, times: { LET, OUT, HIT, FIN, BLOW, get END() { return END; } },
      step(dt) {
        if (over) return; clock += dt; const rate = slow > 0 ? 0.28 : 1; slow -= dt; const h = dt * rate; t += h; go(); if (over) return;
        if (t >= END) return S.end();
        n.update(h); if (t > HIT && !dealt) { if ((pain -= h) <= 0) { pain = 0.26; m.play('HurtLow'); if (g.state === 'fight') sound?.play('hit'); } } m.update(h); if (t < BLOW || !Fi.passes) P.copy(home); P.y = 0; if (!dealt) { lift += ((Sh.lifts && t > HIT - 0.3 || R.finish === 'hole' && t > FIN + 0.1 ? 1.5 : 0) - lift) * (1 - Math.exp(-h * 5)); Q.copy(target); Q.y = lift + (lift > 0.1 ? 0.08 * Math.sin(clock * 9) : 0); if (lift > 0.3) m.object.rotation.y += h * (Sh.lifts ? 9 : 5); if (t > HIT) Q.addScaledVector(side, 0.03 * Math.sin(clock * 70)); } else { Q.x = target.x; Q.z = target.z; Q.y = Math.max(0, Q.y - h * 6); if (o.slam) o.slam = 0; }
        for (const x of [f, o]) x.n.techLook?.skin.step(h); fx.update(h); heat = lerp(heat, t < START ? 0 : t < OUT ? 0.65 * smooth((t - START) / CHARGE) : t < BLOW ? 0.8 : lerp(1, 0.25, smooth((t - BLOW) / 1)), 1 - Math.exp(-h * 9)); flash *= Math.exp(-dt * 7);
        world.set(clock, smooth(t / 0.18) * (1 - smooth((t - END + 0.5) / 0.45)), { heat, flash, rush: calm ? 0 : t < 0.78 ? 0.5 : t < OUT ? 0.12 : t < BLOW ? 0.55 : 0.9 * Math.exp(-(t - BLOW) * 3), disc: DISC.has(R.el) ? 1 : 0 });
        // the ring closes on the last blow
        const left = BEAT - t; if (!dealt && left < RING && left > -0.12) { ring(true); D.ring.children[1].style.transform = `scale(${(1 + 1.15 * clamp(left / RING)).toFixed(3)})`; }
      },
      // before the power leaves, a press goes straight to the release; while the ring closes, the first press is the one that counts
      press() {
        if (over) return; if (dealt) { if (t > BLOW + 0.7) t = Math.max(t, END - 0.35); return; } const near = OUT - Math.max(Sh.prep, 0.42); if (t < near) { if (clock > 0.6) { t = near; if (t >= LET - 0.05) t = Math.max(t, LET); say(false); go(); } return; }
        if (BEAT - t < RING && tap === null) { tap = Math.abs(BEAT - t) <= WINDOW; D.ring.classList.add(tap ? 'good' : 'late'); if (tap) { sound?.play('catch'); motion?.pop?.(D.ring, 1.2); shake(0.6); } }
      },
      view(camAt, look, dt) {
        const k = calm ? t < OUT - Math.min(0.1, Sh.prep) ? 1 : 3 : t < 0.78 ? 0 : t < Math.max(0.9, OUT - 0.12) ? 1 : t < HIT - 0.02 ? 2 : t < FIN + 0.05 ? 3 : t < BLOW ? 4 : 5; if (k !== shot) { shot = k; since = 0; } since += dt; const s = calm ? 0 : since; n.bone('Head', head); if (since <= dt) face.copy(head); else face.lerp(head, 1 - Math.exp(-dt * 10));
        const tall = { orb: 5.2, blade: 6, beast: 3.6, fist: 2.6 }[R.shape] || 0, big = smooth((t - (OUT - Sh.prep)) / 0.4) * (Sh.prep > 0.3 ? 1 : 0);
        if (k === 0) { camAt.copy(face).addScaledVector(dir, 1.30 - 0.22 * s).addScaledVector(side, 0.42 - 0.25 * s); camAt.y = face.y - 0.10; look.copy(face); look.y += 0.02; }
        else if (k === 1) { const r = 2.7 + 0.9 * s + tall * 0.85 * big; camAt.copy(home).addScaledVector(dir, r * 0.86).addScaledVector(side, r * 0.52 + 0.2 * s).setY(0.42 + 0.10 * s); look.copy(home).setY(lerp(1.45, 1.25 + tall * 0.42, big)); if (R.pose === 'float') look.y += 0.4; }
        else if (k === 2) { const r = R.shape === 'rain' ? 4.6 : R.shape === 'beast' ? 5.6 : 3.3 + tall * 0.42; camAt.copy(home).addScaledVector(dir, -r + 1.2 * s).addScaledVector(side, 1.75).setY(1.5 + tall * 0.12); look.copy(home).lerp(target, 0.75).setY(1.55 + tall * 0.12 + (R.shape === 'rain' ? 1.6 : 0)); }
        else if (k === 3) { const r = 9.6 + 0.9 * s + (R.shape === 'storm' || R.shape === 'rain' ? 1.8 : 0); camAt.copy(target).addScaledVector(side, r * 0.86).addScaledVector(dir, -r * 0.5).setY(1.7 + 0.4 * s); look.copy(target).addScaledVector(dir, -1.4).setY(1.9 + (R.shape === 'storm' || R.shape === 'rain' ? 0.9 : 0)); }
        else if (k === 4) { const r = 6.4 - 0.7 * s + ({ beam: 3.4, quake: 3.6, storm: 1.4 }[R.shape] || 0); camAt.copy(target).addScaledVector(side, r * 0.8).addScaledVector(dir, -r * 0.62).setY(0.7 + 0.2 * s); look.copy(target).setY(1.75); }
        else { const r = 9.6 + 2.6 * ease(s / 1.1); camAt.copy(target).addScaledVector(side, r * 0.82).addScaledVector(dir, (Fi.passes ? 0.62 : -0.58) * r).setY(1.3 + 0.5 * s); look.copy(target).addScaledVector(dir, Fi.passes ? 0.8 : -0.8).setY(lerp(2.3, 1.5, smooth(s / 1.2))); }
        if (since <= dt || k === 1) world.aim(want.copy(look).sub(camAt).normalize().add(aim.set(0, k === 0 ? 0.05 : 0.12, 0)));
      },
      // whatever had not happened yet still counts: a scene that is cut short deals its blow
      end(quietly = false) {
        if (over) return; over = true; say(false); ring(false); D.bars.classList.remove('on'); document.body.classList.remove('ultra'); if (!dealt && !quietly && g.state === 'fight') deal(); dealt = true; world.drop(); root.removeFromParent(); for (const m of hidden) m.visible = true;
        for (const x of [f, o]) { x.n.travel = true; x.n.speed = 1; x.n.show(true); x.pos.y = 0; } for (const x of mob) if (!x.gone) x.n.show(true); if (g.team) for (const x of mates) g.team.rest(x, true); if (!f.dead) { n.rest = 'Idle'; n.play('Idle'); f.safe = Math.max(f.safe, 0.4); } if (g.ultra === S) g.ultra = null; g.emit('ultend', f); D.name.classList.remove('off', 'seen');
      },
    };
    g.emit('ult', f, R); go();
  }
}
