// The souls fight for control. In the middle of a fight the strongest soul in a body surges: it stands behind the ninja as a big ghost, bends the body its way, strikes along and lends its own special. Knock the ninja
// down and the next strongest tears control away from it.
//   fight.surge = makeSurge(G, fight, say)     asked by ninja-fight.js: reset, frame (every moment), feel (strength), hit (a blow has landed), hear and flags (the line to another phone)
//   fighter.surging = { race, sig, c, t, life }   while a soul is in charge; its race then counts as the fighter's own in race-fight.js
//   surge.off = true                           never, for tests
// Whoever eats nothing is not changed by any of it. Online every phone decides about its own ninja and tells the other one the race, four bits in the flags.
import * as THREE from 'three';
import { clone as copyRig } from 'three/addons/utils/SkeletonUtils.js';
import { RACES, raceOf } from './races.js';
import { teachRace } from './race-moves.js';
import { FORMS } from './ninja-forms.js';
import { vivid } from './soul.js';
import { frameOf, strainOf } from './strain.js';
import { Physique } from './physique.js';
import { endingOf, sparkOf } from './blend-art.js';
import { soulSkin } from './feast.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, R = Math.random, ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3, a = V(), b = V();
export const BIT = 512, MASK = 15 * BIT, LIFE = 7, IN = 0.55, OUT = 0.5, SWAPS = 2, FIRST = [11, 17], AGAIN = [24, 34], BIG = 1.28;
// how each of them fights: strength, and per second or per blow what else it does
const WAY = {
  onikai: { power: 1.22, drink: 0.06 }, volfen: { speed: 1.25, power: 1.06 }, gorum: { tough: 1.35, power: 1.1, speed: 0.95 }, novan: { power: 1.25 }, tengari: { speed: 1.18, power: 1.08 }, abyssan: { mend: 14, tough: 1.1 },
  kumora: { sap: 0.03, speed: 1.1 }, yureth: { tough: 1.2, mend: 6 }, ryuuka: { power: 1.12, echo: 1.6 }, kitsora: { gain: 0.05, power: 1.08 },
};
export const leanOf = race => ({ power: 1, speed: 1, tough: 1, echo: 1, ...WAY[race] });

// the soul itself, bigger than the ninja, doing what the ninja does a moment later
class Shade {
  constructor(n, race, c, scene) {
    this.n = n; this.t = 0; this.model = copyRig(n.model); this.root = new THREE.Group(); const { m, u } = soulSkin(c[0], c[1]); this.m = m; this.u = u; const from = [], to = [], skins = new Set(); n.model.traverse(o => from.push(o)); this.model.traverse(o => to.push(o));
    this.bones = to.map((o, i) => [o, from[i]]).filter(([o]) => o.isBone);
    this.model.traverse(o => { if (o.isMesh) { if (o.isSkinnedMesh && o.visible && !o.userData.layer && o.material.side !== THREE.BackSide) { o.material = m; o.frustumCulled = false; o.renderOrder = 6; o.castShadow = false; skins.add(o.skeleton); } else o.visible = false; } else if (o.isLight) o.visible = false; });
    this.body = new Physique(this.model); for (const s of skins) this.body.dress(s); this.body.to(frameOf(strainOf(Array(7).fill({ race, el: 0 })), 1.5), true);
    this.model.visible = true; this.root.add(this.model); this.root.position.copy(n.object.position); u.s.value = 1; scene.add(this.root); this.place(1);
  }
  // k: how far it is out of the body, 0 to 1
  step(dt, k, show) {
    const u = this.u; this.t += dt; this.root.visible = show; u.t.value += dt; u.s.value = 1 - k; u.k.value = 0.85 * k * (0.86 + 0.14 * Math.sin(this.t * 13)); const q = 1 - Math.exp(-dt * 13);
    for (const [o, from] of this.bones) { o.quaternion.slerp(from.quaternion, q); o.position.copy(from.position); o.scale.copy(from.scale); } this.place(1 - Math.exp(-dt * 9)); this.n.bone('Chest', u.mouth.value); u.foot.value = this.root.position.y;
  }
  place(q) { const o = this.n.object; a.set(0.86, 0, 0.12).applyQuaternion(o.quaternion).add(o.position); a.y += 0.06 * Math.sin(this.t * 2.2); this.root.position.lerp(a, q); this.root.quaternion.slerp(o.quaternion, q); this.root.scale.copy(o.scale).multiplyScalar(BIG); }
  drop() { this.root.removeFromParent(); this.m.dispose(); }
}

export function makeSurge(G, fight, say) {
  const wait = ([lo, hi]) => lo + R() * (hi - lo), list = f => f.kin?.soul?.list || [], calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wildly = f => f.wild || f.demon || f.hx?.wild || fight.horror?.still;
  // scenes that take the whole picture end it at once; things that only take a moment let it wait
  const over = () => fight.feast || fight.ascend || fight.soulmind?.on, held = f => fight.duo || fight.ultra || fight.scene || fight.lock || f.n.transforming, fits = f => !f.grunt && !f.gone && !fight.practice && !!list(f).length && !f.n.form?.final;
  const colors = (f, race) => { const q = list(f).find(o => o.race === race), c = vivid(raceOf(race).glow[0]); return [c, q ? FORMS[q.el * 20].glow[0] : raceOf(race).glow[1]]; };
  const begin = (f, race, swaps = 0) => {
    const n = f.n, r = raceOf(race), c = colors(f, race), was = f.surging; if (was) { was.shade.drop(); }
    teachRace(n, race); const L = f.surging = { race, sig: race, c, t: 0, life: LIFE, swaps, hits: 0, spark: 0, beat: 0, way: leanOf(race), floored: f.down, home: was ? was.home : n.build.want, frame: frameOf(strainOf(Array(7).fill({ race, el: 0 }))), shade: new Shade(n, race, c, n.object.parent) }; n.build.to(L.frame);
    const p = f.pos.clone(), at = f.chest(V()), fx = fight.fx; fx.flash(at, c[0], 1.1, 0.2); fx.ring(p.clone().setY(p.y + 0.05), c[0], { size: 3.2, life: 0.55, width: 0.16 }); fx.spray(at, [c[0], c[1], '#ffffff'], { n: 30, speed: 5, shape: sparkOf(race), size: 0.07, life: 0.8 }); for (let i = 0; i < 4; i++) fx.bolt(at.clone(), at.clone().add(V((R() - 0.5) * 2.4, 1.2 * R(), (R() - 0.5) * 2.4)), c[i % 2], { width: 0.05, life: 0.22 });
    fight.sound?.play('roar', { level: 170, depth: f.side ? 0.95 : 0.6 }); fight.shake(swaps ? 1.3 : 1); if (!f.puppet && !fight.net) fight.slowmo(0.35); if (f === fight.player) { say(`${r.name} soul`, 1.1); G.motion?.burst(c[0], 0.9); } fight.emit('surge', f, race);
  };
  const end = f => { const L = f.surging; if (!L) return; f.surging = null; L.shade.drop(); if (f.n.build.want === L.frame) f.n.build.to(L.home); f.surgeAt = wait(AGAIN); };
  const S = {
    off: false, begin, end,
    reset(f) { end(f); f.surgeAt = wait(FIRST); },
    clear() { for (const f of new Set([fight.player, fight.first, ...fight.all])) end(f); },
    frame(dt) {
      if (over() || fight.state === 'idle') return void S.clear(); const t = dt * (fight.slow || 1);
      for (const f of fight.all) {
        const L = f.surging, busy = held(f);
        if (!L) { if (f.puppet || S.off || fight.state !== 'fight' || busy || f.dead || f.away || wildly(f) || !fits(f)) continue; f.surgeAt -= t * (f.hp < 0.35 * (f.full || 1000) ? 2 : 1); if (f.surgeAt <= 0 && !f.down) begin(f, list(f)[0].race); continue; }
        if (f.dead || fight.state === 'over' || wildly(f) || !fits(f)) L.life = Math.min(L.life, L.t + OUT); if (!busy) L.t += t;
        // thrown down, it loses its grip, and the next one is already pulling
        if (f.down && !L.floored && !f.puppet && !f.dead && L.t < L.life - OUT) { L.floored = true; const next = list(f)[(list(f).findIndex(q => q.race === L.race) + 1) % list(f).length]; if (L.swaps < SWAPS && next.race !== L.race) { begin(f, next.race, L.swaps + 1); continue; } } if (!f.down) L.floored = false;
        if (L.t >= L.life) { end(f); continue; }
        const k = Math.min(ease(L.t / IN), clamp((L.life - L.t) / OUT, 0, 1)); L.shade.step(busy ? 0 : t, k, f.n.model.visible && !f.away && !fight.duo && !fight.ultra); if (busy) continue;
        if ((L.spark -= t) < 0 && !f.away) { L.spark = calm ? 0.3 : 0.11; f.chest(b); b.x += (R() - 0.5) * 0.9; b.z += (R() - 0.5) * 0.9; b.y += (R() - 0.6) * 1.2; fight.fx.spray(b.clone(), L.c, { n: 2, speed: 1.2, gravity: -2, shape: sparkOf(L.race), size: 0.05, life: 0.7 }); }
        if (fight.state !== 'fight' || f.puppet || f.dead) continue; const w = L.way, full = f.full || 1000; if (w.mend && f.hp < full) { f.hp = Math.min(full, f.hp + w.mend * t); f.shown = Math.max(f.shown, f.hp); } if (w.gain) f.gain(w.gain * t);
      }
    },
    feel(f, s) { const w = f.surging.way; return { ...s, power: s.power * w.power, speed: s.speed * w.speed, tough: s.tough * w.tough }; },
    // every second clean blow and every heavy one is struck twice: once by the ninja, once by the soul
    hit(from, to, dmg, B) {
      const L = from.surging; if (!L || B.echo || fight.state !== 'fight' || !/attack|heavy/.test(B.skill || '')) return; const w = L.way, big = !!(B.heavy || B.final);
      if (!from.puppet && w.drink) { from.hp = Math.min(from.full || 1000, from.hp + dmg * w.drink); from.shown = Math.max(from.shown, from.hp); } if (w.sap && !to.puppet) to.energy = Math.max(0, to.energy - w.sap); if (!big && ++L.hits % 2) return;
      fight.fx.later(0.14, () => { if (from.surging !== L || to.dead || to.away || fight.state !== 'fight') return; const at = to.chest(V()), fx = fight.fx, src = from.chest(V()), dir = at.clone().sub(src).setY(0).normalize(); fx.flash(at, L.c[0], big ? 0.8 : 0.5, 0.12); fx.spray(at, [L.c[0], L.c[1], '#ffffff'], { n: big ? 22 : 12, speed: 5, shape: sparkOf(L.race), size: 0.06, life: 0.6 });
        if (big) endingOf(L.race).go({ fx, c: [L.c[0], L.c[1], '#ffffff'], from: src, to: at.clone(), floor: to.pos.clone(), dir }); fight.shake(big ? 0.9 : 0.35); to.take(from, { dmg: (big ? 32 : 22) * w.echo, react: 'HurtLow', freeze: 0.02, special: true, heavy: false, skill: 'power', echo: true }); });
    },
    // the line: 0 nobody, else the race and one
    flags: f => f.surging ? (RACES.findIndex(r => r.id === f.surging.race) + 1) * BIT : 0,
    hear(f, bits) { const i = (bits & MASK) / BIT, id = RACES[i - 1]?.id; if (!id) { if (f.surging) f.surging.life = Math.min(f.surging.life, f.surging.t + OUT); return; } if (f.surging?.race === id) { f.surging.life = Math.max(f.surging.life, f.surging.t + 1.5); return; } if (over() || fight.state !== 'fight' || f.dead || !list(f).some(q => q.race === id)) return; begin(f, id, 0); },
  };
  return S;
}
