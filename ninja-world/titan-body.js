// A titan's body: its pieces from titans.bin (made by tools/titans/sculpt.py), how they are painted, and how they move.
// Nothing here is a recorded animation. Feet are planted on the land and step when the body has moved on, arms and legs bend to reach a point,
// and everything else follows springs, so a titan can walk on any ground and hit any spot.
//   const pieces = await loadPieces();   const b = new TitanBody(pieces, world, KINDS[0]);   scene.add(b.group)
//   b.place(x, z, yaw)      b.want.crouch = 0.4 ...      b.hand(0, point, 16)      b.step(dt)
//   b.seg.torso.mesh        one mesh per bone, for finding where somebody stands on it; b.point('fist0') a spot in the world
// Sides: 0 is the titan's left (+x), 1 its right.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, UP = V(0, 1, 0), Z = V(0, 0, 1);
export const HIP = 49, TALL = 110;

export async function loadPieces(url = 'titans.bin') {
  const r = await fetch(url); if (!r.ok) throw new Error('titans.bin ' + r.status); const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let at = 4 + n; const out = {};
  for (const [name, nv, ni] of head) {
    const raw = new Int16Array(buf, at, nv * 4), by = new Uint8Array(buf, at, nv * 8), nor = new Int8Array(buf, at + nv * 8, nv * 4), idx = new Uint16Array(buf, at + nv * 12, ni * 3); at += nv * 12 + ni * 6; at += -(nv * 12 + ni * 6) & 3;
    const make = s => { const p = new Float32Array(nv * 3), q = new Float32Array(nv * 3), m = new Float32Array(nv * 2), ix = new Uint16Array(idx); for (let i = 0; i < nv; i++) { p[i * 3] = s * raw[i * 4] / 400; p[i * 3 + 1] = raw[i * 4 + 1] / 400; p[i * 3 + 2] = raw[i * 4 + 2] / 400; q[i * 3] = s * nor[i * 4] / 127; q[i * 3 + 1] = nor[i * 4 + 1] / 127; q[i * 3 + 2] = nor[i * 4 + 2] / 127; m[i * 2] = by[i * 8 + 6]; m[i * 2 + 1] = by[i * 8 + 7] / 255; }
      if (s < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('kind', new THREE.BufferAttribute(m, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
    let L, R; out[name] = side => side ? R ||= make(-1) : L ||= make(1);
  } return out;
}

// colours: rock, armour, trim, glow, horn or crystal, joints, leaves
export const KINDS = [
  { id: 0, name: 'Gorogan', title: 'The Walking Mountain', el: 'Stone', tones: ['#8c8478', '#6f7f6a', '#d9b45a', '#ffc94a', '#efe2c4', '#4d4650', '#4f9a4a'], glow: '#ffb52e', moss: '#6fa64e' },
  { id: 1, name: 'Magmaruk', title: 'The Furnace', el: 'Ember', tones: ['#4a3a44', '#8c2f2c', '#e09a3a', '#ff7a1f', '#e8d2ae', '#2b2230', '#5a4650'], glow: '#ff5a14', moss: '#6b5a5e' },
  { id: 2, name: 'Yukimora', title: 'The White Grave', el: 'Frost', tones: ['#7f93b8', '#e6eef8', '#d8b25c', '#6fe6ff', '#a8e4ff', '#43507a', '#f4fbff'], glow: '#4fd8ff', moss: '#f4fbff' },
  { id: 3, name: 'Raigorn', title: 'The Thunder King', el: 'Storm', tones: ['#5d5686', '#3b3568', '#f0c040', '#ffe95a', '#f2ead2', '#2a2448', '#8d86c0'], glow: '#ffe23a', moss: '#a8956a' },
];

const paint = (world, kind, U) => {
  const K = world.uniforms, own = { tones: { value: kind.tones.map(c => new THREE.Color(c)) }, glow: { value: new THREE.Color(kind.glow) }, mossy: { value: new THREE.Color(kind.moss) }, ...U }, base = f => ({ uniforms: { ...K, ...own, flash: { value: 0 }, wound: { value: 0 } }, vertexShader: f });
  return {
    skin: () => new THREE.ShaderMaterial({ ...base('attribute vec2 kind;varying vec3 w,n,p,q;varying vec2 k;void main(){p=position;q=normal;k=kind;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*a;}'),
      fragmentShader: world.common + `uniform vec3 tones[7],glow,mossy;uniform float heat,life,moss,flash,wound;varying vec3 w,n,p,q;varying vec2 k;
        float tri(vec3 a,vec3 b,float s){b=abs(b);b/=b.x+b.y+b.z;return ns(a.zy*s)*b.x+ns(a.xz*s)*b.y+ns(a.xy*s)*b.z;}
        void main(){int m=int(k.x+.5);vec3 N=normalize(n),E=normalize(cameraPosition-w);float d=distance(cameraPosition,w),t1=tri(p,q,.22),t2=tri(p+7.,q,1.1),near=smoothstep(420.,60.,d);vec3 c=tones[m];
          // painted stone: big soft patches, small chips, and dark hollows
          c*=.90+.16*smoothstep(.46,.54,t1)+.10*(smoothstep(.60,.66,t2)-smoothstep(.36,.30,t2))*near;float hollow=1.-smoothstep(.22,.74,k.y);
          c*=mix(vec3(1.),vec3(.46,.40,.56),hollow);
          float up=smoothstep(.35,.62,N.y+.5*(t1-.5)+.35*(t2-.5))*smoothstep(.1,.5,k.y);if(m!=3)c=mix(c,mossy*(.82+.3*t2),up*moss);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.98,.95,.92),.45*step(.9,moss)*(1.-up));
          float l=dot(N,sunDir),r=.36*smoothstep(-.06,.02,l)+.34*smoothstep(.34,.40,l)+.10*smoothstep(.80,.84,l);vec3 lit=c*(mix(vec3(.50,.47,.68),top,.18)*(.62+.14*N.y)+sunCol*r*1.18)*mix(.62,1.,amb);
          float rim=smoothstep(.60,.70,1.-abs(dot(N,E)))*smoothstep(-.2,.4,l+N.y*.5);lit+=sunCol*rim*.20*amb;
          // light from inside: the cracks fill with it as the titan gets angry, and a wounded part burns
          float beat=.78+.22*sin(time*3.4+p.y*.12),crack=smoothstep(.62,.30,k.y+.22*(t2-.5)),h=max(heat,wound)*crack*beat;if(m!=3&&m!=6&&m!=4)lit=mix(lit,mix(glow,vec3(1.,.96,.80),smoothstep(.55,1.,h)*.55)*1.15,smoothstep(.12,.62,h));
          if(m==4)lit+=glow*heat*.22*(1.-abs(dot(N,E)));if(m==3)lit=mix(c*.16,mix(tones[3],vec3(1.,.98,.9),.62*smoothstep(.72,.98,abs(dot(N,E))))*(1.02+.12*sin(time*5.)),life);
          lit=mix(lit,vec3(1.,.97,.88),flash);gl_FragColor=vec4(fogged(lit,d),1.);
          #include <colorspace_fragment>
        }` }),
    line: () => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: K, vertexShader: 'varying float d;void main(){vec4 a=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);d=distance(cameraPosition,a.xyz);a.xyz+=n*(.05+.0017*min(d,260.));gl_Position=projectionMatrix*viewMatrix*a;}', fragmentShader: world.common + 'varying float d;void main(){if(d<9.)discard;gl_FragColor=vec4(fogged(vec3(.028,.014,.055),d),1.);\n#include <colorspace_fragment>\n}' }),
  };
};

// a value that swings to where it should be, a little past it when told to
class Spring { constructor(x = 0, w = 5, z = 0.8) { this.x = x; this.v = 0; this.w = w; this.z = z; } to(t, dt, w = this.w) { const n = Math.ceil(dt * w / 0.35) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((t - this.x) * w * w - 2 * this.z * w * this.v) * h; this.x += this.v * h; } return this.x; } }
class Spring3 { constructor(z = 0.8) { this.x = V(); this.v = V(); this.z = z; } to(t, dt, w) { const n = Math.ceil(dt * w / 0.35) || 1, h = dt / n; for (let i = 0; i < n; i++) for (const a of ['x', 'y', 'z']) { this.v[a] += ((t[a] - this.x[a]) * w * w - 2 * this.z * w * this.v[a]) * h; this.x[a] += this.v[a] * h; } return this.x; } }

const a = V(), b = V(), c = V(), d = V(), ax = V(), ay = V(), az = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
// turns -y along `dir`, with +z as close to `front` as it goes
const aim = (q, dir, front) => { ay.copy(dir).negate().normalize(); ax.crossVectors(ay, front); if (ax.lengthSq() < 1e-6) ax.set(1, 0, 0); ax.normalize(); az.crossVectors(ax, ay); return q.setFromRotationMatrix(M.makeBasis(ax, ay, az)); };

export class TitanBody {
  constructor(pieces, world, kind, { scale = 1 } = {}) {
    this.world = world; this.kind = kind; this.scale = scale; this.group = new THREE.Group(); this.u = { heat: { value: 0 }, life: { value: 0 }, moss: { value: 1 } }; const P = paint(world, kind, this.u), line = P.line(); this.seg = {}; this.time = 0;
    const add = (name, piece, side = 0, on = null) => { const g = pieces[piece](side), mesh = new THREE.Mesh(g, P.skin()), edge = new THREE.Mesh(g, line); mesh.name = name; mesh.add(edge); edge.raycast = () => {}; mesh.userData = { bone: name, piece }; (on ? this.seg[on].mesh : this.group).add(mesh); this.seg[name] = { name, mesh, side, on, q: mesh.quaternion, p: mesh.position }; };
    add('pelvis', 'pelvis'); add('torso', 'torso'); add('core', 'core', 0, 'torso'); add('chest', 'chest', 0, 'torso'); add('back', `back${kind.id}`, 0, 'torso'); add('head', `head${kind.id}`); add('jaw', `jaw${kind.id}`, 0, 'head'); add('crown', `crown${kind.id}`, 0, 'head'); this.seg.jaw.mesh.position.set(0, 1, 1);
    for (const s of [0, 1]) { add('upper' + s, 'upper', s); add('fore' + s, 'fore', s); add('fist' + s, 'fist', s); add('shoulder' + s, `shoulder${kind.id}`, s, 'upper' + s); add('thigh' + s, 'thigh', s); add('shin' + s, 'shin', s); add('foot' + s, 'foot', s); add('knee' + s, 'knee', s, 'shin' + s); }
    this.group.scale.setScalar(1); this.pos = V(); this.yaw = 0; this.move = V();
    // where everything should be; step() follows with springs
    this.want = { crouch: 0, lean: 0, twist: 0, tilt: 0, sway: 0, jaw: 0, nod: 0, turn: 0, back: 0 }; this.pace = {}; this.now = Object.fromEntries(Object.keys(this.want).map(k => [k, new Spring(0, 4.5, 0.75)])); this.y = new Spring(0, 5, 1);
    this.arms = [0, 1].map(() => ({ s: new Spring3(0.72), goal: V(), w: 5, local: true, last: V(), speed: 0 })); this.legs = [0, 1].map(s => ({ s, at: V(), from: V(), to: V(), t: 1, time: 0.6, lift: 9, yaw: 0, y0: 0, up: null })); this.onStep = null; this.quake = 0; this.stride = 1; this.wait = 0;
  }
  get s() { return this.scale; }
  ground(x, z) { return Math.max(-14, this.world.heightAt(x, z)); }
  side(s) { return s ? -1 : 1; }
  // a spot given in the titan's own frame (feet at 0, looking along z) as a spot in the world
  local(x, y, z, out = V()) { const k = this.s, S = Math.sin(this.yaw), C = Math.cos(this.yaw); return out.set(this.pos.x + (x * C + z * S) * k, this.pos.y + y * k, this.pos.z + (-x * S + z * C) * k); }
  place(x, z, yaw) { this.pos.set(x, 0, z); this.yaw = yaw; for (const L of this.legs) { this.rest(L, L.at); L.t = 1; L.yaw = yaw; } this.y.x = this.pos.y = Math.min(...this.legs.map(L => L.at.y)); this.y.v = 0; this.settle(); }
  // jump straight to the wanted pose
  settle() { for (const k in this.want) { this.now[k].x = this.want[k]; this.now[k].v = 0; } for (const [s, A] of this.arms.entries()) { this.goal(s, A.s.x); A.s.v.set(0, 0, 0); } this.step(0.0001); }
  rest(L, out) { const q = this.stance?.[L.s]; this.local(this.side(L.s) * (q ? q[0] : 12.5), 0, q ? q[1] : 1, out); out.y = this.ground(out.x, out.z); return out; }
  // where a hand goes: a world point, or a spot in the titan's own frame
  hand(s, x, y, z, w = 5) { const A = this.arms[s]; A.local = true; A.goal.set(x * this.side(s), y, z); A.w = w; }
  reach(s, p, w = 14) { const A = this.arms[s]; A.local = false; A.goal.copy(p); A.w = w; }
  goal(s, out) { const A = this.arms[s]; return A.local ? this.local(A.goal.x, A.goal.y, A.goal.z, out) : out.copy(A.goal); }
  point(name, x = 0, y = 0, z = 0, out = V()) { const g = this.seg[name].mesh; return out.set(x, y, z).applyMatrix4(g.matrixWorld); }
  walking() { return this.legs.some(L => L.t < 1); }
  // raise a foot and bring it down hard at a spot
  lift(s, high) { const L = this.legs[s]; L.up = high; if (L.t >= 1) { L.from.copy(L.at); L.t = 1; } }
  bones(upper, lower, foot, root, tip, l1, l2, pole, front) {      // two bones that reach for a point, bending towards `pole`
    a.copy(tip).sub(root); let D = a.length(); const max = (l1 + l2) * 0.998; if (D > max) { a.multiplyScalar(max / D); D = max; tip = c.copy(root).add(a); } a.divideScalar(D || 1); b.copy(pole).addScaledVector(a, -pole.dot(a)).normalize(); const x = clamp((l1 * l1 - l2 * l2 + D * D) / (2 * D), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), U = this.seg[upper], W = this.seg[lower]; d.copy(root).addScaledVector(a, x).addScaledVector(b, h);
    const f = front || b; U.p.copy(root); aim(U.q, ax.copy(d).sub(root).clone(), f); W.p.copy(d); const down = V().copy(tip).sub(d); aim(W.q, down, f); this.seg[foot].p.copy(tip); return down;
  }
  step(dt) {
    this.time += dt; const k = this.s, W = this.want, N = {}, t = this.time; for (const n in W) N[n] = this.now[n].to(W[n], dt, this.pace[n]);
    // ---------- feet
    this.wait -= dt; for (const L of this.legs) {
      const other = this.legs[1 - L.s]; this.rest(L, a); a.addScaledVector(this.move, 0.32); const off = Math.hypot(a.x - L.at.x, a.z - L.at.z), turned = Math.abs(Math.atan2(Math.sin(this.yaw - L.yaw), Math.cos(this.yaw - L.yaw)));
      if (L.up !== null) { L.t = 1; b.copy(L.from); b.y += L.up * k; L.at.lerp(b, 1 - Math.exp(-dt * 5)); continue; }
      if (L.t >= 1 && other.t >= 1 && other.up === null && (off > 8 * k * this.stride || turned > 0.42 || off > 2.5 * k && this.wait < 0 && this.move.lengthSq() < 1)) { L.t = 0; L.from.copy(L.at); L.y0 = L.yaw; L.lift = Math.min(10, 4 + off * 0.35); L.time = clamp(0.34 + off * 0.018 / k, 0.42, 0.8) / (this.hurry || 1); this.wait = 1.2; }
      if (L.t < 1) { L.t = Math.min(1, L.t + dt / L.time); a.y = this.ground(a.x, a.z); L.to.copy(a); const u = L.t * L.t * (3 - 2 * L.t); L.at.lerpVectors(L.from, L.to, u); L.at.y += L.lift * k * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.8; L.yaw = L.y0 + Math.atan2(Math.sin(this.yaw - L.y0), Math.cos(this.yaw - L.y0)) * u; if (L.t >= 1) { L.at.copy(L.to); this.onStep?.(L.s, L.at, 1); } } else L.at.y += (this.ground(L.at.x, L.at.z) - L.at.y) * (1 - Math.exp(-dt * 10));
    }
    const [l, r] = this.legs, low = Math.min(l.up === null && l.t >= 1 ? l.at.y : 1e9, r.up === null && r.t >= 1 ? r.at.y : 1e9), base = low < 1e8 ? low : Math.min(l.at.y, r.at.y); this.pos.y = this.y.to(Math.max(base, Math.max(l.at.y, r.at.y) - 14 * k), dt); if (dt < 0.001) this.pos.y = this.y.x = base;
    // ---------- body: it dips on every step, leans over the foot that carries it, and breathes
    const step = l.t < 1 ? l : r.t < 1 ? r : null, bob = step ? Math.sin(step.t * Math.PI) * 1.6 - 1.4 : 0, carry = (step ? -this.side(step.s) * Math.sin(step.t * Math.PI) : l.up !== null ? -1.6 : r.up !== null ? 1.6 : 0); this.shift ||= new Spring(0, 5, 0.8); const sway = this.shift.to(carry * 3.2, dt) + N.sway, breath = Math.sin(t * 1.5) * this.u.life.value, q = this.quake, j = q ? [Math.sin(t * 47) * q, Math.sin(t * 39 + 1) * q, Math.sin(t * 53 + 2) * q] : [0, 0, 0];
    const P = this.seg.pelvis, T = this.seg.torso, H = this.seg.head; this.local(sway + j[0] * 3, HIP - 30 * N.crouch + bob + breath * 0.3, N.back - N.lean * 7, P.p); P.q.setFromEuler(E.set(N.lean * 0.35 + j[2] * 0.05, this.yaw + N.twist * 0.3, N.tilt * 0.4 - sway * 0.012, 'YXZ'));
    T.p.set(0, 6 * k, 0).applyQuaternion(P.q).add(P.p); T.q.setFromEuler(E.set(N.lean - breath * 0.014 + j[2] * 0.08, this.yaw + N.twist, N.tilt + sway * 0.012 + j[0] * 0.09, 'YXZ'));
    H.p.set(0, 34.6 * k, 2 * k).applyQuaternion(T.q).add(T.p); H.q.setFromEuler(E.set(N.nod + breath * 0.02, this.yaw + N.twist * 0.6 + N.turn + j[1] * 0.2, N.tilt * 0.5 + j[0] * 0.1, 'YXZ')); this.seg.jaw.mesh.rotation.x = N.jaw * 0.62;
    // ---------- legs
    for (const L of this.legs) { const s = this.side(L.s), F = this.seg['foot' + L.s], hip = V(9.6 * s * k, -3 * k, 0).applyQuaternion(P.q).add(P.p), ankle = V().copy(L.at); ankle.y += 6 * k; const air = L.t < 1 ? Math.sin(L.t * Math.PI) : L.up !== null ? 1 : 0, out = V(Math.sin(L.yaw + s * 0.28), 0.12, Math.cos(L.yaw + s * 0.28)); this.bones('thigh' + L.s, 'shin' + L.s, 'foot' + L.s, hip, ankle, 23 * k, 21.5 * k, out); F.q.setFromEuler(E.set(air * 0.34 * (L.t < 0.5 || L.up !== null ? 1 : -0.6), L.yaw + s * 0.2, 0, 'YXZ')); }
    // ---------- arms
    for (const [s, A] of this.arms.entries()) { const m = this.side(s), root = V(22.5 * m * k, 27 * k, 0).applyQuaternion(T.q).add(T.p); this.goal(s, a); A.last.copy(this.seg['fist' + s].p); const tip = V().copy(A.s.to(a, dt, A.w)); b.copy(tip).sub(root); if (b.length() > 45 * k) A.s.x.copy(root).add(b.setLength(45 * k)); const pole = V(m * 0.75, -0.35, -0.75).applyQuaternion(T.q), down = this.bones('upper' + s, 'fore' + s, 'fist' + s, root, tip, 22 * k, 22 * k, pole, V(-m * 0.25, 0.1, 1).applyQuaternion(T.q)); aim(this.seg['fist' + s].q, A.palm ? c.copy(A.palm) : down, V(-m * 0.2, 0.15, 1).applyQuaternion(T.q)); if (dt > 0.001) A.speed = A.last.distanceTo(this.seg['fist' + s].p) / dt; }
    this.group.updateMatrixWorld(true); for (const n in this.seg) { const f = this.seg[n].mesh.material.uniforms.flash; if (f.value > 0.002) f.value *= Math.exp(-dt * 11); else f.value = 0; }
  }
  flash(name, k = 0.8) { const m = this.seg[name]?.mesh; if (m) m.material.uniforms.flash.value = Math.max(m.material.uniforms.flash.value, k); }
  dispose() { this.group.removeFromParent(); for (const n in this.seg) this.seg[n].mesh.material.dispose(); }
}
