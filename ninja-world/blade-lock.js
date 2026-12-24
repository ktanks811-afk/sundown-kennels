// Weapon clash: two weapons that are both bound to their ninja meet in the same moment and lock. Whoever strikes the attack button faster pushes the other back.
// It uses the lock of the beam clash (ninja-techs.js: startLock, lockTick, settle), with L.kind === 'blade' and the numbers in BLADE.
//   meets(a, b)            may these two lock now?   both weapons bound and awake enough, both on the ground, not too soon after the last one
//   grind(g, L, dt)        sparks, shaking and the two of them sliding while it lasts
//   blow(g, winner)        the end: the loser is thrown down and their weapon goes quiet for QUIET seconds. Without a winner both stagger back
// Online the phone that sees them meet says so (clash 4), and the loser's phone says how it ended, as with the beams.
import * as THREE from 'three';
import { meeting } from './hits.js';
import { tie, hush, mood } from './bond.js';
export const BLADE = { pull: 11, long: 4.2, gap: 1.2 }, QUIET = 10, PAUSE = 14;
const V = () => new THREE.Vector3(), a = V(), b = V();
const low = f => f.lift < 0.25 && !(f.game.sky.free && !f.game.sky.free.landed(f));
export const meets = (x, y) => { const g = x.game; return g.state === 'fight' && !g.lock && y.game === g && !g.net?.show && !g.practice && !g.team && !x.grunt && !y.grunt && !x.wild && !y.wild && !x.n.transforming && !y.n.transforming && !x.sure && !y.sure && !(x.frozen > 0) && !(y.frozen > 0) && !x.dead && !y.dead && !x.down && !y.down && tie(x) > 0 && tie(y) > 0 && low(x) && low(y) && g.time - (g.bladed ?? -99) > PAUSE; };
// the other phone has seen them meet: both weapons only have to be bound here
export const ready = g => tie(g.hero) > 0 && tie(g.rival) > 0 && !g.hero.n.transforming;
const tone = f => f.n.arms.hue || f.n.arms.color;
export const middle = (g, out = V()) => { const { a: h, b: r } = g.lock; return out.copy(h.pos).lerp(r.pos, 0.5).setY((h.pos.y + r.pos.y) / 2 + 1.34); };
// how much one strike of the button counts: practice with the weapon, the bond, and how it feels
export const push = f => 1 + 0.04 * (f.rank('weapon') - 1) + 0.03 * tie(f) + ({ f: 0.08, s: -0.12 }[mood(f)] || 0);
export function begin(g, L) { g.bladed = g.time; const at = middle(g); g.sound?.strike(meeting(L.a.weapon, L.b.weapon), 'clang'); g.fx.flash(at, '#ffffff', 0.9, 0.2); g.fx.ring(at, '#fff3b0', { size: 2, life: 0.35, flat: false, dir: L.a.chest(V()) }); g.shake(1.2); }
export function tap(f) { const g = f.game, at = middle(g); g.sound?.strike(meeting(f.weapon, f.foe.weapon), 'clang'); g.fx.spray(at, [tone(f), '#fff3b0', '#ffffff'], { n: 9, speed: 6.5, size: 0.035, life: 0.4, dir: a.copy(f.foe.pos).sub(f.pos).normalize().clone() }); }
export function grind(g, L, dt) {
  const was = L.slid || 0; L.slid = L.shown * 1.15; a.copy(L.b.pos).sub(L.a.pos).setY(0).normalize().multiplyScalar(L.slid - was); if (!L.a.puppet) L.a.pos.add(a); if (!L.b.puppet) L.b.pos.add(a);
  if ((L.spark = (L.spark || 0) - dt) < 0) { L.spark = 0.05; const at = middle(g, b); g.fx.spray(at.clone(), [Math.random() < 0.5 ? tone(L.a) : tone(L.b), '#fff3b0', '#ffffff'], { n: 4, speed: 5, size: 0.03, life: 0.35, gravity: 9 }); g.shake(0.12); }
}
export function blow(g, w, L) {
  const at = L.a.pos.clone().lerp(L.b.pos, 0.5); at.y += 1.3; g.sound?.strike(meeting(L.a.weapon, L.b.weapon), 'clang'); g.fx.flash(at, '#ffffff', 0.9, 0.2);
  if (!w) { for (const f of [L.a, L.b]) { f.safe = 0.4; if (!f.puppet) { f.n.play('Stagger'); f.pos.addScaledVector(a.copy(f.pos).sub(f.foe.pos).setY(0).normalize(), 0.5); g.bound(f); } } g.fx.boom(at, [tone(L.a), tone(L.b)], 1.4); return; }
  const o = w.foe, c = tone(w); g.fx.boom(at, [c, '#ffffff'], 1.1); for (let i = 0; i < 2; i++) g.fx.ring(o.pos.clone().setY(o.pos.y + 0.06 + i * 0.4), c, { size: 2.6 + i, life: 0.5 }); w.gain(0.1); if (tie(w) >= 3 && !(w.woken > 0) && !w.puppet) w.wake = Math.min(0.99, w.wake + 0.4); w.practise('weapon', 4);
  hush(o, QUIET); o.take(w, { dmg: 130, react: 'KnockDown', heavy: true, special: true, freeze: 0.14, skill: 'power' });
}
