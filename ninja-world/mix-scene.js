// The cut scene of a fused attack: the first time it is used in a fight, and every time it is tried from Origins.
// Everything else goes dark. One power in the right hand, the other in the left, they are pressed together, and its name slams in. Then the attack itself goes off.
//   const show = makeMixShow(G, fight, () => foe)
//   show.begin(f, id, then)      true when the scene starts; then() is called when it is over    (ninja-techs.js)
//   show.frame(dt)               true while it holds the fight (ninja-fight.js);   show.view(camAt, look, dt)   true while it has the camera (duel.js)
// Not online and not in demon waves: nobody else can wait for it there. The name on the screen is all there is then.
import * as THREE from 'three';
import { artOf } from './art-names.js';
import { elementOrb, fusedOrb, burst, hue, MARK } from './ninja-techfx.js';
import { ground } from './race-arts.js';
import { slamName } from './name-slam.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), smooth = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const PACE = 0.60, MEET = 1.58, NAME = 1.86, END = 3.35;      // seconds. The move is T_fuse (ninja-techs.js), slowed down and held before the throw
export function makeMixShow(G, g, foeOf) {
  const L = V(), R = V(), mid = V(), ahead = V(), side = V(), p = V(), q = V(); let S = null;
  const end = () => { if (!S) return; const s = S; S = null; s.slam?.end(); for (const o of s.orbs) o.drop(); s.one?.drop(); s.room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); s.room.removeFromParent(); for (const [o, v] of s.hid) o.visible = v; s.f.n.speed = 1; document.body.classList.remove('ultra'); };
  const begin = (f, id, then) => {
    const a = artOf(id), foe = foeOf() || {}; if (S || !a?.mix || f !== g.player || f.copying || g.net || g.team || foe.waves || foe.me || g.auto?.on || G.calm || !(foe.mix === id || G.mixes?.fresh(id))) return false;
    if (foe.mix !== id) G.mixes.saw(id); const n = f.n, scene = g.fx.root.parent, room = new THREE.Group(), E = a.mix.map(m => m.el), C = E.map(hue), at = n.object.position;
    // the dark place it happens in, one half in each colour
    const wall = new THREE.Mesh(new THREE.SphereGeometry(11, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: true, fog: false, uniforms: { a: { value: new THREE.Color(C[0][0]) }, b: { value: new THREE.Color(C[1][0]) }, t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;uniform vec3 a,b;uniform float t,k;float h(float n){return fract(sin(n*127.1)*43758.5);}void main(){float w=atan(v.y-.12,v.x)*38.,i=floor(w),r=length(v.xy-vec2(0.,.12)),l=step(.62,h(i+floor(t*14.)*7.))*smoothstep(.25+.5*h(i),1.,r);vec3 c=mix(b,a,smoothstep(-.06,.06,v.x+.10*sin(v.y*9.+t*3.)*(1.-k)));gl_FragColor=vec4(c*(.10+.10*(1.-abs(v.y)))+c*l*(.45+.8*k),1.);}' }));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#07050d', fog: false })); floor.position.y = 0.015; wall.frustumCulled = floor.frustumCulled = false; room.add(wall, floor); room.position.copy(at); room.rotation.y = n.object.rotation.y; scene.add(room);
    // all else is out of sight. Groups with a lamp in them stay, because the light on the ninja must not change
    const lit = o => { let l = false; o.traverse(q => { l ||= !!q.isLight; }); return l; }, holds = (o, q) => { for (; q; q = q.parent) if (q === o) return true; return false; }, others = g.all.filter(o => o !== f).map(o => o.n.object), hid = [...new Set([...others, ...scene.children.filter(o => o !== room && !holds(o, n.object) && !holds(o, g.fx.root) && !lit(o))])].map(o => [o, o.visible]); document.getElementById('banner').firstElementChild.classList.remove('on'); for (const [o] of hid) o.visible = false; document.body.classList.add('ultra'); g.fx.clear();
    n.rest = 'Idle'; n.speed = PACE; n.play('T_fuse'); S = { f, id, then, a, E, C, room, wall, hid, t: 0, orbs: E.map(e => elementOrb(Object.assign(() => {}, { g: room }), e, 0.44)), one: null, slam: null, told: 0, name: foe.mix === id || G.mixes.has(id) ? G.mixes.nameOf(id) || a.name : a.name };
    for (const o of S.orbs) scene.attach(o.g); g.sound?.play('gather', { level: 240 }); g.sound?.special(E[0], 'cast'); return true;
  };
  const once = (n, t, fn) => { if (S && S.t >= t && S.told < n) { S.told = n; fn(); } };
  return {
    get on() { return !!S; }, begin, end,
    frame(dt) {
      if (!S) return false; if (g.state !== 'fight') { end(); return false; } const s = S, n = s.f.n, fx = g.fx; s.t += dt; n.speed = n.time > 1.16 ? 0.015 : PACE; n.travel = false; n.update(dt); fx.update(dt); const u = s.wall.material.uniforms; u.t.value = s.t; u.k.value = smooth((s.t - MEET + 0.3) / 0.3) * (0.35 + 0.65 * Math.exp(-Math.max(0, s.t - MEET) * 2));
      ahead.set(0, 0, 1).applyQuaternion(n.object.quaternion).setY(0).normalize(); n.bone('RightFingers1', R); n.bone('LeftFingers1', L); mid.copy(L).lerp(R, 0.5).add(p.set(0, 0.34, 0));
      const k = smooth((s.t - MEET + 0.34) / 0.34); s.orbs.forEach((o, i) => { const w = s.t * 12 + i * Math.PI; o.g.position.copy(i ? L : R).add(p.set(0, 0.10, 0)).lerp(mid, k * 0.85).add(p.set(Math.cos(w), 0.5 * Math.sin(w), Math.sin(w)).multiplyScalar(0.22 * k)); o.step(s.t + i, smooth((s.t - i * 0.55) / 0.35)); });
      once(1, 0.56, () => { g.sound?.special(s.E[1], 'cast'); burst(fx, s.E[1], L.clone(), 1.2); fx.flash(L.clone(), s.C[1][0], 0.7); });
      once(2, MEET - 0.4, () => { g.sound?.play('clang'); for (let i = 0; i < 5; i++) fx.later(i * 0.07, () => fx.bolt(R.clone(), L.clone(), s.C[i % 2][1], { width: 0.04, life: 0.12, n: 7, jag: 0.8 })); });
      once(3, MEET, () => { for (const o of s.orbs) o.drop(); s.orbs = []; s.one = fusedOrb(Object.assign(() => {}, { g: s.room }), s.E[0] === s.E[1] ? [s.E[0], 'None'] : s.E, 4, 0.95); g.fx.root.parent.attach(s.one.g); g.sound?.play('fuse'); g.sound?.play('burst', { level: 300 }); g.shake(1.8); fx.flash(mid.clone(), '#ffffff', 2.6, 0.2); s.C.forEach((c, i) => { fx.ring(mid.clone(), c[0], { size: 3 + i * 1.4, life: 0.5, flat: false, dir: mid.clone().add(ahead) }); burst(fx, s.E[i], mid.clone(), 2); fx.spray(mid.clone(), c, { n: 26, speed: 7, life: 0.9, gravity: 2 }); }); ground(fx, 'cracks', s.f.pos.clone().setY(0.03), 3.6, 1.6, s.C[0][0], s.C[1][0], 7); G.motion.burst(s.C[0][0], 1); });
      if (s.one) { s.one.g.position.copy(mid); s.one.step(s.t, 1 + 0.9 * Math.exp(-(s.t - MEET) * 6) * Math.cos((s.t - MEET) * 22)); }
      once(4, NAME, () => { s.slam = slamName({ mark: MARK[s.E[0]], name: s.name, under: `${s.a.mix[0].name} + ${s.a.mix[1].name}`, colors: [s.C[0][0], s.C[1][0]], rare: true, calm: G.calm, onHit(i, last) { g.sound?.play(last ? 'ko' : 'heavy'); g.shake(last ? 1.6 : 0.7); } }); }); s.slam?.step(dt);
      if (s.t >= END) { end(); s.then(); g.view = null; } return true;
    },
    view(camAt, look) {
      if (!S) return false; const n = S.f.n, at = n.object.position, t = S.t; ahead.set(0, 0, 1).applyQuaternion(n.object.quaternion).setY(0).normalize(); side.set(-ahead.z, 0, ahead.x);      // side is the ninja's right
      if (t < 0.56) { const u = t / 0.56; camAt.copy(R).addScaledVector(ahead, 1.15 - 0.15 * u).addScaledVector(side, 0.95).add(p.set(0, -0.22, 0)); look.copy(R).lerp(q.copy(at).setY(at.y + 1.5), 0.35); }
      else if (t < MEET - 0.42) { const u = (t - 0.56) / 0.6; camAt.copy(L).addScaledVector(ahead, 1.15 - 0.15 * u).addScaledVector(side, -0.95).add(p.set(0, -0.22, 0)); look.copy(L).lerp(q.copy(at).setY(at.y + 1.5), 0.35); }
      else if (t < MEET) { const u = (t - MEET + 0.42) / 0.42; camAt.copy(at).addScaledVector(ahead, 3.1 - 0.7 * u).add(p.set(0, 1.0, 0)); look.copy(at).setY(at.y + 1.72); }
      else { const u = t - MEET; camAt.copy(at).addScaledVector(ahead, 3.5 + 0.35 * u).addScaledVector(side, 0.5 - 0.35 * u).add(p.set(0, 0.42, 0)); look.copy(at).setY(at.y + 1.42); }
      return true;
    },
  };
}
