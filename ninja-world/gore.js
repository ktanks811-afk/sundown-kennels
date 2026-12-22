// Blood: drops that fly, stains they leave on the ground, blades that drip, and knives that stay in. In the flat, inked look of the rest of the game.
//   const gore = G.gore = makeGore(G, kept.gore)      gore.on: the player's choice, shown on every .gore button and saved as `gore`
//   gore.hit(from, to, dmg, S, at)                    every blow that gets through, from Fighter.take()
//   gore.burst(at, dir, k, blade)                     a big one, for the end of a combo
//   gore.fall(who)                                    somebody was beaten: a pool, if a blade did it
// Drops move with the time of the fight (they hang on fx.update), so slow motion slows them too.
import * as THREE from 'three';
import { buildTool } from './ninja-weapons.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1, b = 0) => b + Math.random() * (a - b), UP = V(0, 1, 0), DROPS = 260, STAINS = 90, REDS = ['#d4102c', '#b00a24', '#ee2a3e'].map(c => new THREE.Color(c)), DARK = '#86071c';
// a round blot with an uneven rim
const blot = (n, rough, seed) => { const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = 1 - rough * (0.5 + 0.5 * Math.sin(a * 5 + seed) * Math.cos(a * 3 - seed * 2)) - rough * 0.6 * ((i * 7919 + seed * 31) % 10) / 10 * (i % n ? 1 : 0); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); };
// a splash as a pen would draw it: long uneven spikes along +X, thin at the end
const spikes = seed => { const s = new THREE.Shape(), n = 9, r = i => ((Math.sin(i * 12.9 + seed * 78.2) * 43758.5) % 1 + 1) % 1; s.moveTo(-0.10, 0); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.9, l = (0.45 + 0.65 * r(i)) * Math.cos(a * 0.75), b = a + 0.10; s.lineTo(Math.cos(a) * l, Math.sin(a) * l); s.lineTo(Math.cos(b) * l * 0.36, Math.sin(b) * l * 0.36); } s.lineTo(-0.10, 0); return new THREE.ShapeGeometry(s); };

export function makeGore(G, kept) {
  const { fx, sound } = G, root = new THREE.Group(), M = new THREE.Object3D(), v = V(), w = V(), hide = new THREE.Matrix4().makeScale(0, 0, 0); let built = null, next = 0, spot = 0, drips = [], stuck = [], pools = [], on = kept !== false, last = null;
  const build = () => { if (built) return built; const flat = (o = {}) => new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, ...o }), drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), flat(), DROPS), stains = new THREE.InstancedMesh(blot(26, 0.34, 2), flat({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), STAINS);
    for (const [m, n] of [[drops, DROPS], [stains, STAINS]]) { m.frustumCulled = false; for (let i = 0; i < n; i++) { m.setMatrixAt(i, hide); m.setColorAt(i, REDS[i % 3]); } root.add(m); } for (let i = 0; i < STAINS; i++) stains.setColorAt(i, new THREE.Color(DARK)); stains.renderOrder = 1; drops.renderOrder = 6;
    return built = { drops, stains, D: Array.from({ length: DROPS }, () => ({ t: 0, p: V(), v: V(), s: 0 })), S: Array.from({ length: STAINS }, () => ({ t: 0 })) }; };
  const live = () => { build(); if (root.parent !== fx.root) { root.position.set(0, 0, 0); fx.root.add(root); } };
  const drop = (at, vel, size, life = 1.6) => { live(); const d = built.D[next = (next + 1) % DROPS]; d.p.copy(at).sub(root.position); d.v.copy(vel); d.s = size; d.t = life; d.i = 0; };
  const floor = () => fx.floor === undefined ? 0.036 : fx.floor;
  const stain = (x, z, size, stretch = 1, yaw = rnd(6.28)) => { const i = spot = (spot + 1) % STAINS, s = built.S[i]; Object.assign(s, { t: 16, x, z, size, stretch, yaw, y: floor() + 0.0002 * i }); };
  // drops thrown out in a cone round dir
  const spray = (at, dir, n, speed, wide, size = 0.017) => { for (let i = 0; i < n; i++) { v.set(rnd(1, -1), rnd(1, -1), rnd(1, -1)).normalize().multiplyScalar(wide * rnd(1, 0.2)); w.copy(dir).multiplyScalar(rnd(1.15, 0.3)).add(v).multiplyScalar(speed); w.y += speed * 0.22; drop(at, w, size * rnd(1.9, 0.5)); } };
  const splash = (at, dir, size, eye) => { const s = rnd(99), e = fx.add(0.34, put => [put(spikes(s), new THREE.MeshBasicMaterial({ color: DARK, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false }), 6), put(spikes(s + 3).scale(0.86, 0.7, 1), new THREE.MeshBasicMaterial({ color: '#e0182f', side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false }), 7)], (P, u, t, dt, g) => {
    const z = V().copy(eye || v.set(0, 0, 1)).sub(g.position); z.addScaledVector(dir, -z.dot(dir)); if (z.lengthSq() < 1e-4) z.set(0, 1, 0); z.normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, V().crossVectors(z, dir), z)); const k = 1 - (1 - Math.min(1, u * 2.4)) ** 3; P.forEach(m => { m.scale.set(size * (0.35 + 0.85 * k), size * (0.55 + 0.45 * k) * (1 - Math.max(0, u - 0.45) * 1.7), 1); m.material.opacity = 1 - Math.max(0, u - 0.55) * 2.2; }); }, at); e.blood = true; };
  const buttons = () => document.querySelectorAll('.gore').forEach(b => { b.textContent = on ? 'Blood on' : 'Blood off'; b.setAttribute('aria-pressed', on); });

  const api = {
    get on() { return on; }, set on(k) { on = !!k; if (!on) api.clear(); buttons(); }, keep: () => ({ gore: on }), root,
    // eye: where the camera is, so that a splash is seen from its flat side
    eye: null,
    // hush: nothing for the moment, the x-ray shows the blood itself a little later
    hush: false,
    hit(from, to, dmg, S, at) {
      last = S.cut && !(from.weapon?.energy) ? to : null; if (!on || api.hush || to.wild || dmg < 6) return; const blade = !!S.cut, k = Math.min(1, dmg / 90); if (!blade && !S.heavy) return;
      const p = (at || to.chest(V())).clone(), d = to.pos.clone().sub(from.pos).setY(0).normalize(); if (!Number.isFinite(d.x) || !d.lengthSq()) d.set(0, 0, 1); d.y = 0.18;
      // a fist or a club only draws a little, from the mouth
      if (!blade) { to.n.bone('Head', p); p.y -= 0.01 * to.n.object.scale.y; return spray(p, d, 5 + Math.round(6 * k), 2.6, 0.5, 0.013); }
      if (from.tool && !S.skill && !S.special && /kunai|star/.test(from.tool.id)) stick(from, to, p, d);
      const side = V().crossVectors(UP, d).multiplyScalar(rnd(1, -1)); d.addScaledVector(side, 0.6).normalize(); splash(p, d, 0.45 + 0.55 * k + (S.heavy ? 0.25 : 0), api.eye); spray(p, d, 9 + Math.round(20 * k), 3 + 2 * k, 0.55); if (S.heavy || Math.random() < 0.3) api.drip(to, 1.2 + k, p); if (from.armed && S.metal) api.drip(from, 0.9, null);
    },
    burst(at, dir, k = 1, blade = true) { if (!on) return; const d = dir.clone().setY(Math.max(0.12, dir.y)).normalize(); if (blade) { for (const s of [-0.35, 0.05, 0.45]) splash(at.clone(), d.clone().addScaledVector(UP, s).normalize(), (1.25 - Math.abs(s)) * k, api.eye); } spray(at, d, Math.round((blade ? 62 : 26) * k), blade ? 4.6 : 3.4, blade ? 0.62 : 0.8, blade ? 0.021 : 0.016); if (blade) spray(at, UP, Math.round(20 * k), 3.2, 0.5); },
    // blood runs for a while: from the place of a wound, or off the tip of the blade when there is none
    drip(who, time, at) { if (!on) return; const n = who.n, bone = n.model.getObjectByName('Chest'); drips = drips.filter(d => d.who !== who || !!d.o !== !!at).concat({ who, t: time, o: at && bone.worldToLocal(at.clone()), bone, s: 0 }); },
    fall(who) { if (on && last === who) pools.push({ who, t: 0 }); },
    // hard to see through for a moment: blood on the glass, only for the last blow
    glass() { if (!on) return; const c = lens(); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); },
    step(dt) {
      if (!built || dt <= 0) return; const { drops, stains, D, S } = built, low = floor(); let any = false;
      for (const s of [...stuck]) if ((s.t -= dt) <= 0 || !s.o.parent) { s.o.removeFromParent(); stuck.splice(stuck.indexOf(s), 1); }
      for (const d of drips) { d.t -= dt; if ((d.s -= dt) > 0) continue; d.s = rnd(0.09, 0.03); if (d.o) v.copy(d.o).applyMatrix4(d.bone.matrixWorld); else if (d.who.n.arms?.model) d.who.n.arms.tip(v); else continue; drop(v.clone(), w.set(rnd(0.4, -0.4), rnd(0.2, -0.3), rnd(0.4, -0.4)), rnd(0.013, 0.007)); } drips = drips.filter(d => d.t > 0);
      for (const p of pools) { p.t += dt; if (p.t > 0.9 && !p.i) { p.who.n.bone('Chest', v).sub(root.position); if (low < -9) { p.i = -1; continue; } stain(v.x, v.z, 0.05); p.i = spot; built.S[spot].t = 22; } if (p.i > 0) { const s = S[p.i]; if (p.t < 7) s.size = 0.62 * (1 - Math.exp(-(p.t - 0.9) * 0.75)); } } pools = pools.filter(p => p.t < 7 && p.i !== -1);
      D.forEach((d, i) => { if (d.t <= 0) { if (!d.i) { drops.setMatrixAt(i, hide); d.i = 1; any = true; } return; } any = true; d.t -= dt; d.v.y -= 9.5 * dt; d.v.multiplyScalar(Math.exp(-dt * 0.9)); d.p.addScaledVector(d.v, dt); if (d.p.y + root.position.y < low) { d.t = 0; const sp = Math.hypot(d.v.x, d.v.z); if (d.s > 0.011) stain(d.p.x, d.p.z, d.s * rnd(4.6, 2.2), 1 + Math.min(1.6, sp * 0.35), Math.atan2(-d.v.z, d.v.x)); drops.setMatrixAt(i, hide); return; }
        const sp = d.v.length(); M.position.copy(d.p); M.quaternion.setFromUnitVectors(UP, w.copy(d.v).divideScalar(sp || 1)); const thin = Math.min(1, d.t * 5) * d.s; M.scale.set(thin, thin * (1 + Math.min(3.4, sp * 0.55)), thin); M.updateMatrix(); drops.setMatrixAt(i, M.matrix); }); if (any) drops.instanceMatrix.needsUpdate = true;
      M.quaternion.identity(); S.forEach((s, i) => { if (!(s.t > 0)) { if (s.t !== 0) { s.t = 0; stains.setMatrixAt(i, hide); } return; } s.t -= dt; const k = s.size * Math.min(1, s.t * 0.7); M.position.set(s.x, s.y - root.position.y, s.z); M.rotation.set(0, s.yaw, 0); M.scale.set(k * s.stretch, 1, k); M.updateMatrix(); stains.setMatrixAt(i, M.matrix); }); stains.instanceMatrix.needsUpdate = true;
    },
    // called by fx.clear(), at the start and the end of every fight
    clear() { for (const s of stuck) s.o.removeFromParent(); stuck = []; drips = []; pools = []; last = null; if (built) { for (const m of [built.drops, built.stains]) { m.geometry.dispose(); m.material.dispose(); m.dispose(); m.removeFromParent(); } built = null; } root.removeFromParent(); glassEl?.classList.remove('on'); },
  };
  // a thrown knife stays where it went in, and moves with the body
  const stick = (from, to, p, d) => { let best = null, far = 1e9; for (const b of ['Chest', 'Hips', 'LeftUpperArm', 'RightUpperArm', 'LeftUpperLeg', 'RightUpperLeg']) { const o = to.n.model.getObjectByName(b), q = o.getWorldPosition(V()), k = q.distanceTo(p); if (k < far) { far = k; best = o; } } const o = buildTool(from.tool.id), h = new THREE.Group(); h.add(o); h.position.copy(p).addScaledVector(v.copy(to.chest(w)).sub(p).setY(0), 0.35); h.quaternion.setFromUnitVectors(UP, v.copy(d).normalize()); h.scale.setScalar(1.35); fx.root.parent.add(h); h.updateMatrixWorld(true); best.attach(h); stuck.push({ o: h, t: 5 }); if (stuck.length > 6) { stuck.shift().o.removeFromParent(); } };
  let glassEl = null; const lens = () => glassEl ||= (() => { const s = document.createElement('style'); s.textContent = `#glass{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;visibility:hidden}#glass.on{animation:glass 2.2s ease-in forwards}#glass svg{position:absolute;inset:0;width:100%;height:100%}@keyframes glass{0%{opacity:1;visibility:visible}55%{opacity:.95;transform:none}100%{opacity:0;visibility:hidden;transform:translateY(3%)}}@media(prefers-reduced-motion:reduce){#glass.on{animation:none}}`; document.head.append(s); const e = document.createElement('div'); e.id = 'glass'; let c = '', q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (const [x, y, n] of [[3, 8, 30], [97, 86, 34], [93, 4, 14], [7, 95, 18]]) for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() ** 1.6 * 17, s = (i < 2 ? 2.1 : 0.9 * (1 - d / 21) + 0.12) * (0.5 + 0.7 * r()), X = x + Math.cos(a) * d, Y = (y + Math.sin(a) * d * 1.7) * 0.46; c += `<ellipse cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" rx="${(s * (1 + d / 20)).toFixed(2)}" ry="${s.toFixed(2)}" transform="rotate(${(Math.atan2(Math.sin(a) * 0.8, Math.cos(a)) * 57.3).toFixed(0)} ${X.toFixed(1)} ${Y.toFixed(1)})"/>`; }
    e.innerHTML = `<svg viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true"><g fill="#7d0519" transform="translate(.35 .4)">${c}</g><g fill="#cf1530">${c}</g></svg>`; document.getElementById('quit').before(e); return e; })();
  fx.also = api; buttons(); document.querySelectorAll('.gore').forEach(b => { b.onclick = () => { api.on = !on; sound.play(on ? 'cut' : 'down'); G.save(); }; });
  return api;
}
