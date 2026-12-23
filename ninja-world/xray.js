// The x-ray hit: when the last swing of a good combo comes in, time slows down, the camera follows the weapon, the body it is going to hit turns to glass, and the bone it meets breaks.
//   const xray = fight.xray = makeXray({ G, fight, calm, say })
//   xray.note(type, who, data)              the events of the fight: 'comboend' (the swing starts and will land) begins the scene, 'combohit' (contact) breaks the bone
//   dt = xray.time(dt)                      Fight.update() asks first how much time passes for the fighters; the scene itself runs on real time
//   xray.view(camAt, look, dt)              sets the camera and says true while the scene plays; then xray.fov
//   xray.end()
// Not more than once every GAP seconds, but always for the blow that ends the fight. Online there is no slow motion, because both phones share one clock: there the bones only show for a moment.
import * as THREE from 'three';
import { Bones, heat, splinters } from './bones.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), { clamp, lerp } = THREE.MathUtils, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3, back = t => { t = clamp(t, 0, 1) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
export const GAP = 10; const SWING = 1.05, HOLD = 1.4, LAST = 2.1, OUT = 0.45, BITS = 22, FAR = 1 << 30;

export function makeXray({ G, fight: g, calm, say }) {
  const { stage, sound } = G, kept = new WeakMap(), of = n => { let b = kept.get(n); if (!b) kept.set(n, b = new Bones(n)); return b; }, a = V(), b = V(), c = V(), side = V(), p = V(), l = V(); let S = null, since = 1e9, last = null, warmed = false, set = null;
  const style = document.createElement('style'); style.textContent = 'body.xray :is(#hud,#air,#pad,#swap,#swapt,#combo,#quit,#grow,#danger,#team,#eat,#shard,#auto,#goal){visibility:hidden!important}body.xray #banner{top:auto;bottom:5%}'; document.head.append(style);
  // the dark around the two, with lines that rush away from the blow
  const build = () => set ||= (() => {
    const u = { k: { value: 0 }, burst: { value: 0 }, mid: { value: new THREE.Vector2() }, t: { value: 0 } }, dome = new THREE.Mesh(new THREE.SphereGeometry(7.5, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec4 q;varying vec3 d;void main(){d=normalize(position);q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q;}',
      fragmentShader: `uniform float k,burst,t;uniform vec2 mid;varying vec4 q;varying vec3 d;float h(float x){return fract(sin(x*91.7)*4375.5);}void main(){vec2 v=q.xy/q.w-mid;v.x*=1.9;float r=length(v),w=atan(v.y,v.x),i=floor(w*26.),n=h(i+floor(t*14.)*.37),line=step(.62,n)*smoothstep(.45+.6*h(i+3.),1.5,r)*smoothstep(.5,.2,abs(fract(w*26.)-.5));
      vec3 c=mix(vec3(.0012,.002,.014),vec3(.004,.020,.085),smoothstep(1.6,.0,r));c=mix(c,vec3(.10,.42,.75),line*(.05+.6*burst));c+=vec3(.002,.012,.035)*smoothstep(.02,.0,abs(fract(d.y*9.-t*.25)-.5)-.47);gl_FragColor=vec4(c,k*.97);
      #include <colorspace_fragment>
      }` })), ground = new THREE.Mesh(new THREE.CircleGeometry(7.4, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#040a1c', transparent: true, depthWrite: false, fog: false })), bits = splinters(BITS), flash = new THREE.Mesh(new THREE.CircleGeometry(1, 5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    { const s = new THREE.Shape(), n = 11; for (let i = 0; i < n * 2; i++) { const w = i / n * Math.PI, r = i % 2 ? 0.26 : 0.75 + 0.4 * ((i * 37) % 11) / 11; s[i ? 'lineTo' : 'moveTo'](Math.cos(w) * r, Math.sin(w) * r); } flash.geometry = new THREE.ShapeGeometry(s); }
    dome.renderOrder = -50; ground.renderOrder = -49; flash.renderOrder = 20; const root = new THREE.Group(); root.add(dome, ground, bits, flash); for (const m of root.children) m.frustumCulled = false; bits.visible = flash.visible = false; return { root, dome, ground, bits, flash, u, B: Array.from({ length: BITS }, () => ({ p: V(), v: V(), r: V(), s: 1 })), m: new THREE.Object3D() };
  })();
  const chest = (f, o) => f.n.bone('Chest', o), big = f => f.n.object.scale.y, limb = (f, d) => f.n.moves[d.move]?.limb || (/Kick|Round/.test(d.move) ? 'RightFoot' : 'RightHand'), armed = (f, d) => d.weapon && f.n.arms?.model;
  // where the blow begins and ends: the handle and the tip of the weapon, or the knee and the toes
  const grip = (f, d, o) => { if (armed(f, d)) return f.n.arms.R.getWorldPosition(o); const m = limb(f, d); return f.n.bone(m.replace('Foot', 'LowerLeg').replace('Hand', 'LowerArm'), o); }, tip = (f, d, o) => armed(f, d) ? f.n.arms.tip(o) : f.n.bone(limb(f, d).replace('Foot', 'Toes').replace('Hand', 'Fingers1'), o);
  const fits = (who, foe) => !!foe && g.state !== 'idle' && !g.net && !who.wild && !foe.wild && !g.duo && !g.ultra && !g.feast && !g.scene && !g.lock && !S;
  // everything is compiled before it is needed, or the first time would stutter
  const warm = () => { if (warmed) return; warmed = true; const s = build(); for (const f of [g.hero, g.rival]) of(f.n).show(true); stage.scene.add(s.root); s.bits.visible = s.flash.visible = true; try { G.renderer.compile(stage.scene, G.camera); } catch {} s.bits.visible = s.flash.visible = false; s.root.removeFromParent(); for (const f of [g.hero, g.rival]) of(f.n).show(false); };

  const glass = () => { if (S.seen) return; S.seen = true; const s = build(); of(S.foe.n).show(true); heat.heat.value = 0; heat.k.value = 1; if (!S.lite) { stage.scene.add(s.root); s.u.k.value = 0.6; hide(); for (const f of g.all) if (f !== S.who && f !== S.foe && f.n.object.visible) { f.n.object.visible = false; S.away.push(f.n.object); } } sound?.play('xray'); };
  // only the two fighters stay in the picture: no rocks, no afterimages, and after the blow not even the light trail of the weapon
  const hide = () => { const A = [S.who, S.foe].map(f => f.n.arms), stay = new Set([S.who.n.object, S.foe.n.object, set.root, g.fx.root, ...A.map(x => x?.chain?.root), ...(S.hit < 0 ? A.flatMap(x => Object.values(x?.sweeps || {}).map(y => y.mesh)) : [])]); for (const o of stage.scene.children) if (!stay.has(o) && !o.isLight) o.traverse(m => { if ((m.isMesh || m.isPoints || m.isLine || m.isSprite) && m.layers.mask !== FAR) { S.gone.push([m, m.layers.mask]); m.layers.mask = FAR; } }); }, show = q => { for (const [m, k] of q.gone) m.layers.mask = k; q.gone = []; };
  const begin = (who, foe, d, lite = false) => { S = { who, foe, d, lite, t: 0, run: 0, hit: -1, until: Math.max(0.05, d.until || 0.05), seen: false, away: [], gone: [], cracks: [], hid: [], turn: 1, dir: V() }; since = 0; S.dir.copy(foe.pos).sub(who.pos).setY(0); if (S.dir.lengthSq() < 1e-4) S.dir.set(0, 0, 1); S.dir.normalize(); if (lite) return; document.body.classList.add('xray'); sound?.play('slowin'); };
  // which side shows the bone: nobody in front of it, and rather the side the camera is on
  const best = at => { const s = k => { side.crossVectors(UP, S.dir).multiplyScalar(k); a.copy(at).addScaledVector(side, 1.4).addScaledVector(S.dir, -0.2); let n = k === S.turn ? 0.12 : 0; const w = new THREE.Line3(at, a.clone()); for (const q of ['Chest', 'Head', 'RightUpperArm', 'LeftUpperArm']) n -= Math.max(0, 0.42 - w.closestPointToPoint(S.who.n.bone(q, b), true, c).distanceTo(b)); return n + a.copy(at).sub(S.foe.pos).dot(side) * 3; }; return s(1) >= s(-1) ? 1 : -1; };
  const contact = d => {
    S.d = { ...S.d, ...d }; S.hit = 0; S.d.at = d.at?.clone() || chest(S.foe, V()); glass(); if (d.dir && d.dir.lengthSq() > 0.01) S.push = d.dir.clone().normalize(); else S.push = S.dir.clone(); const B = of(S.foe.n); S.who.n.object.updateWorldMatrix(true, true); const from = grip(S.who, S.d, V()), to = tip(S.who, S.d, V()), T = B.pick(from.lerp(to, S.d.weapon ? 0.25 : 0.6), to, last, S.lying = Math.abs(S.foe.n.bone('Head', b).y - S.foe.n.bone('Hips', c).y) < 0.35 * big(S.foe)); S.clean = !!d.cut;
    // of the two sides of the chest, the one the camera sees
    if (/^ribs/.test(T.key) && S.cam) { side.crossVectors(UP, S.dir).multiplyScalar(S.turn); const at = k => B.middle(k, V()), L = at('ribsL'), R = at('ribsR'), l = L.dot(side) > R.dot(side); T.key = l ? 'ribsL' : 'ribsR'; T.at.copy(l ? L : R); } else S.turn = best(T.at);
    last = T.key; S.T = T;
    // the body comes a little towards the blade, so that they really meet
    S.nudge = g.net ? null : T.touch.clone().sub(T.at).setY(0).clampLength(0, S.lying ? 0.4 : 0.26); S.nudged = 0; S.jobs = [{ t: 0.07, key: T.key, label: T.label }]; if (d.fatal && !S.lite) { const more = T.key === 'spine' ? 'skull' : /^ribs/.test(T.key) ? 'spine' : /skull|jaw/.test(T.key) ? 'spine' : S.turn * S.dir.z > 0 ? 'ribsL' : 'ribsR'; S.jobs.push({ t: 0.85, key: more, label: '' }); }
    S.hold = S.lite ? 0.55 : d.fatal ? LAST : HOLD; if (G.gore && !S.lite) G.gore.hush = true;
  };
  const crack = J => {
    const B = of(S.foe.n), s = build(), at = B.middle(J.key, V()); if (J.key === S.T.key) at.copy(S.T.touch).lerp(at, 0.35); B.crack(J.key, at, S.push, S.clean); S.cracks.push({ key: J.key, t: 0 }); S.at = at.clone(); heat.hit.value.copy(at); heat.heat.value = 1; if (J.label) say(J.label, 1.1); sound?.play('bone'); if (!calm) g.shake(1.3); if (S.lite) return;
    s.u.burst.value = calm ? 0 : 1; s.bits.visible = true; S.bits = 0; const n = S.clean ? 12 : BITS; s.B.forEach((q, i) => { q.s = i < n ? 0.007 + 0.016 * Math.random() ** 2 : 0; q.p.copy(at).add(a.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.06)); q.v.copy(S.push).multiplyScalar(0.5 + 1.3 * Math.random()).add(a.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(1.9)); q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 9 - 4); });
    if (!calm) { s.flash.visible = true; s.flash.position.copy(at); S.flash = 0; }
  };

  const api = {
    get on() { return !!S; }, get lite() { return !!S?.lite; }, fov: 40, bones: of,
    note(type, who, d) {
      if (type === 'ready') { api.end(); last = null; since = 1e9; warm(); }
      if (type === 'comboend' && fits(who, d.foe) && (since > GAP || d.foe.hp < 140)) begin(who, d.foe, d);
      if (type === 'combohit') { if (S && S.who === who && S.foe === d.foe && S.hit < 0) contact(d); else if (!S && g.net && !d.foe.wild && since > GAP) { begin(who, d.foe, { ...d, until: 0.05 }, true); contact(d); } else if (d.fatal && fits(who, d.foe)) { begin(who, d.foe, { ...d, until: 0.05 }); contact(d); } else if (!S && !d.foe.wild && !g.net) G.gore?.burst(d.at, d.dir || a.copy(d.foe.pos).sub(who.pos).normalize(), d.fatal ? 1.2 : 0.8, d.cut); }
    },
    time(dt) {
      since += dt; if (!S) return dt; const s = set || build(); S.t += dt; s.u.t.value += dt; let k = 1;
      if (S.hit < 0) {                                                       // the swing: quick at first, then slower and slower
        const u = S.run / S.until, T = calm ? 0.55 : SWING; k = u > 1 ? 0.4 : clamp(S.until / T * 1.154 * (1.9 - 1.6 * u), 0.07, 1); S.run += dt * k; if (u > 0.5) glass(); if (S.seen) s.u.k.value = Math.min(1, s.u.k.value + dt * 5); if (S.t > 3.5 || S.run > S.until + 0.45 || S.foe.away || S.who.dead || g.state === 'idle') { api.end(); return dt; }
      } else {
        S.hit += dt; const h = S.hit, end = S.hold; if (G.gore) G.gore.hush = false; s.u.k.value = Math.min(1, s.u.k.value + dt * 8); if (S.seen && !S.lite && h < end) hide();
        if (!S.lite) { S.who.freeze = S.foe.freeze = 0; k = h < 0.09 ? 0.02 : calm ? 0.3 : h < end ? 0.085 : lerp(0.085, 1, smooth((h - end) / OUT)); if (S.nudge && S.nudged < 1) { const q = Math.min(1, h / 0.12); S.foe.pos.addScaledVector(S.nudge, q - S.nudged); S.nudged = q; }
        }
        while (S.jobs.length && h >= S.jobs[0].t) crack(S.jobs.shift());
        for (const c1 of S.cracks) { c1.t += dt; of(S.foe.n).bend(c1.key, back(c1.t / 0.34) + 0.12 * Math.min(1, c1.t)); }
        if (!S.bled && h > (S.lite ? 0.05 : 0.56)) { S.bled = true; G.gore?.burst(S.at || S.d.at, S.push, S.d.fatal ? 0.7 : 0.8, S.clean); if (S.clean) G.gore?.drip(S.foe, 2.5, S.d.at); if (G.gore?.on && S.clean) sound?.play('gush'); } if (S.d.fatal && S.clean && !S.wet && h > 0.95 && !S.lite) { S.wet = true; G.gore?.burst(S.at, S.push, 0.72, true); if (!calm) G.gore?.glass(); }
        if (S.bits !== undefined) { S.bits += dt; const step = dt * (S.bits < 0.12 ? 1 : 0.22); s.B.forEach((q, i) => { q.p.addScaledVector(q.v, step); q.v.y -= 2.2 * step; s.m.position.copy(q.p); s.m.rotation.set(q.r.x + q.r.z * S.bits * 0.5, q.r.y + q.r.z * S.bits * 0.3, 0); s.m.scale.setScalar(q.s); s.m.updateMatrix(); s.bits.setMatrixAt(i, s.m.matrix); }); s.bits.instanceMatrix.needsUpdate = true; }
        if (S.flash !== undefined) { S.flash += dt; const q = S.flash / 0.16; s.flash.visible = q < 1; s.flash.scale.setScalar(0.12 + 0.5 * ease(q)); s.flash.material.opacity = 1 - q * q; }
        heat.heat.value = Math.max(0.55, heat.heat.value - dt * 0.6); s.u.burst.value *= Math.exp(-dt * 2.6); if (h > end) { const q = 1 - (h - end) / OUT; s.u.k.value = Math.max(0, q); heat.k.value = Math.max(0, q); if (q < 0.6 && S.seen) { S.seen = false; show(S); for (const e of S.hid) e.g.visible = true; S.hid = []; of(S.foe.n).show(false); s.bits.visible = false; for (const o of S.away) o.visible = true; S.away = []; } if (q <= 0) { api.end(); return dt; } }
      }
      // flashes and shock waves would hang in front of the bones the whole time: they wait, and go off when time runs again
      if (S.seen && !S.lite) for (const e of g.fx.list) if (!e.blood && e.g.visible) { e.g.visible = false; S.hid.push(e); }
      // the line of light that runs over the body as it turns to glass
      if (S.seen) { S.lit = (S.lit || 0) + dt; heat.scan.value = S.foe.pos.y + big(S.foe) * (2.1 - S.lit * 5.2); s.dome.position.copy(S.foe.pos); s.ground.position.copy(S.foe.pos); s.ground.position.y = 0.033; s.ground.visible = !g.sky.on; s.ground.material.opacity = 0.93 * s.u.k.value; if (S.at) of(S.foe.n).middle(S.cracks.at(-1)?.key || S.T.key, heat.hit.value); }
      return dt * (S?.lite ? 1 : k);
    },
    view(camAt, look, dt, camera) {
      if (!S || S.lite || calm) return false; const { who, foe } = S, H = big(foe), s = set; if (!S.cam) { side.crossVectors(UP, S.dir); S.turn = b.copy(camAt).sub(foe.pos).dot(side) >= 0 ? 1 : -1; } side.crossVectors(UP, S.dir).multiplyScalar(S.turn); let snap = !S.cam;
      if (S.hit < 0) {                                                       // beside the weapon, and along with it to the body
        const e = smooth(S.run / S.until), T = chest(foe, b); grip(who, S.d, c).lerp(tip(who, S.d, a), 0.6); p.copy(who.pos).lerp(foe.pos, 0.15 + 0.6 * e).addScaledVector(side, lerp(2.15, 1.75, e) * H + 0.5 * (S.d.weapon?.reach || 0) * (1 - 0.6 * e)).addScaledVector(S.dir, lerp(-0.55, -0.15, e)); p.y += lerp(0.75, 1.15, e) * H; l.copy(c).lerp(T, 0.35 + 0.5 * e); api.fov = lerp(48, 36, e);
      } else {
        const h = S.hit, J = S.cracks.at(-1)?.key || S.T.key, T = of(foe.n).middle(J, b), o = smooth((h - S.hold) / OUT), w = (S.lying ? 0.12 : -0.30) + 0.34 * h; if (S.shot !== 1) { S.shot = 1; snap = true; } const r = lerp(1.55 - 0.5 * ease(h / 0.5) - 0.08 * h, 2.9, o) * H; p.copy(T).addScaledVector(side, Math.cos(w) * r).addScaledVector(S.dir, Math.sin(w) * r); p.y += lerp(0.12, 0.35, o) * H; l.copy(T); l.y -= 0.05 * o; api.fov = lerp(38, 42, o);
      }
      if (!g.sky.on) p.y = Math.max(p.y, 0.22); S.cam ||= V(); S.look ||= V(); if (snap) { S.cam.copy(p); S.look.copy(l); } else { S.cam.lerp(p, 1 - Math.exp(-dt * 12)); S.look.lerp(l, 1 - Math.exp(-dt * (S.hit < 0 ? 16 : 10))); } camAt.copy(S.cam); look.copy(S.look); if (G.gore) G.gore.eye = S.cam;
      if (s) { camera.position.copy(camAt); camera.lookAt(look); camera.updateMatrixWorld(); a.copy(S.at || l).project(camera); s.u.mid.value.set(a.x, a.y); s.flash.quaternion.copy(camera.quaternion); } return true;
    },
    end() { if (!S) return; const s = set, q = S; S = null; of(q.foe.n).show(false); show(q); for (const o of q.away) o.visible = true; for (const e of q.hid) e.g.visible = true; if (s) { s.root.removeFromParent(); s.bits.visible = s.flash.visible = false; s.u.k.value = s.u.burst.value = 0; } heat.scan.value = -9; heat.heat.value = 0; if (G.gore) { G.gore.hush = false; G.gore.eye = null; } document.body.classList.remove('xray'); },
  };
  return api;
}
