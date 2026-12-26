// Faces that act: a mouth that speaks, eyes that blink, a head that turns to whoever is talking, and the half of a face a demon has taken.
//   const face = new Face(ninja, wardrobe, { skin, half })     half: the right side of the head and the right arm belong to a demon
//   face.open(0 to 1, 0 round to 1 wide)     face.smile(-1 to 1)     face.look(yaw, nod)  in radians, on top of what the body does     face.step(dt)     face.off()
//   face.ease()     before ninja.update(): the head goes back to where its own movement had it
// The heads of the wardrobe have no mouth of their own. All of them are the same shape, so what is drawn on one lies close on every one.
import * as THREE from 'three';
import { shade } from './ninja-techfx.js';
import { horn, inked, toon, lit } from './race-gear.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), CLAW = V(-0.77, -0.64, 0);

// how far forward the head reaches at a place of the face, measured once from its own points
let skull = null;
const front = (W, x, y) => {
  skull ||= ['head', 'eyes'].map(s => { const pc = s === 'head' ? W.get('base', 'head') : W.get('eyes', 'Kind'), T = [], p = pc.p, at = i => [p[i * 3], p[i * 3 + 2], -p[i * 3 + 1]]; for (let i = 0; i < pc.idx.length; i += 3) { const t = [at(pc.idx[i]), at(pc.idx[i + 1]), at(pc.idx[i + 2])]; if (t.some(q => q[2] > 0)) T.push(t); } return T; });
  let z = -1; for (const T of skull) for (const [a, b, c] of T) { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue; const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u < -0.02 || v < -0.02 || u + v > 1.02) continue; z = Math.max(z, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])); } return z;
};
// a patch that lies on the face
const moulds = new Map();
const patch = (W, key, x, y, w, h, up, nx = 14, ny = 12) => {
  if (!moulds.has(key)) { const g = new THREE.PlaneGeometry(1, 1, nx, ny), P = g.attributes.position; let last = 0.1; for (let i = 0; i < P.count; i++) { const X = x + P.getX(i) * w, Y = y + P.getY(i) * h, z = front(W, X, Y); if (z > -1) last = z; P.setXYZ(i, X, Y, last + up); } g.computeVertexNormals(); moulds.set(key, g); } return moulds.get(key);
};
export const spots = W => { const q = W.get('eyes', 'Kind').p; let x0 = 9, x1 = 0, y0 = 9, y1 = 0; for (let i = 0; i < q.length; i += 3) { const x = q[i], y = q[i + 2]; if (x > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x: (x0 + x1) / 2, w: x1 - x0, y: (y0 + y1) / 2, h: y1 - y0 }; };

// closed it is one line of ink; open it shows teeth above and a tongue below
const MOUTH = `vec2 q=(u*2.-1.);float W=mix(.44,.80,wide)*(1.-.10*open);float x=q.x/W;float arch=1.-x*x;float mid=.18+smile*.30*(x*x-.35);float up=(.05+.30*open)*sqrt(max(0.,arch)),lo=(.05+(.95-.40*wide)*open)*sqrt(max(0.,arch));
  float d=q.y>mid?(q.y-mid)/max(up,.001):(mid-q.y)/max(lo,.001);float in_=step(abs(x),1.)*step(d,1.);if(open<.06){float e=abs(q.y-mid);in_=0.;float s=smoothstep(.105,.065,e+.05*x*x)*step(abs(x),1.);if(s<.05)discard;gl_FragColor=vec4(a,s*k);}else{
  float ink=1.18+.05/max(lo,.05);float D=length(vec2(x*.96,(q.y-mid)/(q.y>mid?up:lo)));if(D>ink)discard;vec3 c=mix(vec3(.16,.012,.03),vec3(.30,.03,.05),smoothstep(.0,-.6,q.y));float tg=length(vec2(x*.95,(q.y-mid+lo*1.02)/(lo*.62)));c=mix(c,vec3(.72,.20,.22),step(tg,.98)*step(.16,open));
  float teeth=step(mid+up*.10-.05*open,q.y)*step(.12,open);c=mix(c,fang>.5?vec3(.88,.80,.62):vec3(.93,.92,.88),teeth);if(fang>.5){float f=abs(fract(x*3.+.5)-.5)*2.;c=mix(c,vec3(.88,.80,.62),step(mid-.55*open*(1.-f)+.04,q.y)*step(q.y,mid+.12)*step(abs(x),.86));}
  c=mix(c,a,smoothstep(.93,1.02,D));gl_FragColor=vec4(c,smoothstep(ink,ink-.08,D)*k);}`;
// black flesh that has eaten its way over half a face, with an eye of its own burning in it
const HALF = `vec2 q=vec2(p.x,p.y-ey);float n=fb(p.xy*46.,90.)-.5;float edge=-.004+n*.034+.010*sin(p.y*70.);float d=edge-p.x;if(d<0.)discard;
  float fib=fb(vec2(p.x*160.,p.y*42.),200.);vec3 c=mix(vec3(.016,.010,.026),vec3(.075,.035,.075),fib);float vein=smoothstep(.055,.0,abs(fb(p.xy*30.+4.,70.)-.5));c=mix(c,a,vein*(.45+.4*sin(t*4.-p.y*60.)));c=mix(a*1.2,c,smoothstep(.0,.0045,d));
  vec2 e=(vec2(p.x+ex,p.y-ey)+vec2(0.,-.15*(p.x+ex)))/vec2(.019,.0085*lid+.0001);float r=length(e);c=mix(c,a*.7,smoothstep(2.3,1.,r)*.7);if(r<1.)c=mix(mix(a,b,smoothstep(.9,.3,r)),vec3(.02,.0,.01),smoothstep(.20,.12,abs(e.x))*step(abs(e.y),.85));gl_FragColor=vec4(c,1.);`;

export class Face {
  constructor(n, W, { skin = '#d9a178', half = false } = {}) {
    n.visage?.hush(true); this.n = n; this.t = Math.random() * 9; this.k = this.want = 0; this.w = this.wide = 0.5; this.sm = this.grin = 0; this.yaw = this.nod = this.toYaw = this.toNod = 0; this.nextBlink = 1 + Math.random() * 3; this.parts = [];
    const sk = n.model.getObjectByProperty('isSkinnedMesh', true).skeleton, hang = name => { const i = sk.bones.findIndex(b => b.name === name), g = new THREE.Group(); sk.boneInverses[i].decompose(g.position, g.quaternion, g.scale); sk.bones[i].add(g); this.parts.push(g); return g; };
    this.head = sk.bones.find(b => b.name === 'Head'); const g = this.g = hang('Head'), E = spots(W), my = E.y - 0.0735, put = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.frustumCulled = false; m.userData.layer = true; g.add(m); return m; };
    this.mouth = put(patch(W, 'mouth', 0, my, 0.074, 0.052, 0.0022), shade(MOUTH, { a: '#1a0d18', open: 0, wide: 0.5, smile: 0, fang: half ? 1 : 0 }, { add: false, side: THREE.FrontSide }), 3);
    // eyelids: only there for the tenth of a second a blink takes
    this.lids = new THREE.Group(); this.lids.visible = false; g.add(this.lids); for (const s of [1, -1]) { const m = new THREE.Mesh(patch(W, 'lid' + s, s * E.x, E.y, E.w * 1.02, E.h * 0.80, 0.0035, 8, 6), toon(skin)), l = new THREE.Mesh(patch(W, 'lash' + s, s * E.x, E.y - E.h * 0.30, E.w * 0.98, 0.0042, 0.0045, 8, 1), lit('#1a0d18')); this.lids.add(m, l); }
    if (half) {
      this.flesh = put(patch(W, 'half', -0.034, E.y - 0.012, 0.088, 0.205, 0.0050, 22, 40), shade(HALF, { a: '#ff2a2a', b: '#ffe9a0', ex: E.x, ey: E.y, lid: 1 }, { add: false, side: THREE.FrontSide, depthWrite: true }), 2);
      const top = E.y + 0.075, H = [[[-0.052, top, 0.066], [-0.090, top + 0.055, 0.092], [-0.118, top + 0.135, 0.070], [-0.096, top + 0.225, 0.020]], [[-0.078, top - 0.010, 0.030], [-0.120, top + 0.030, 0.034], [-0.146, top + 0.085, 0.008]], [[-0.030, top + 0.020, 0.070], [-0.036, top + 0.055, 0.094], [-0.034, top + 0.095, 0.098]]]; H.forEach((h, i) => g.add(inked(horn(h, [0.026, 0.017, 0.012][i], 14, 8), i ? '#3a1c22' : '#4a2026', 0.004)));
      // claws and spikes down the arm on the same side
      const claw = new THREE.Group(), arm = new THREE.Group(), at = (name, o) => { const h = hang(name), i = sk.bones.findIndex(b => b.name === name), p = V(); sk.boneInverses[i].clone().invert().decompose(p, new THREE.Quaternion(), V()); o.position.copy(p); h.add(o); };
      for (let i = 0; i < 4; i++) { const c = inked(horn([[0, 0, 0], [0.006, 0.045, 0.020], [-0.004, 0.105, 0.012 + (i - 1.5) * 0.016]], 0.014, 8, 6), '#2a1218', 0.003); c.quaternion.setFromUnitVectors(V(0, 1, 0), CLAW.clone().setZ((i - 1.5) * 0.22).normalize()); c.position.copy(CLAW).multiplyScalar(0.12).add(V(0, 0, (i - 1.5) * 0.027)); claw.add(c); } at('RightHand', claw);
      for (let i = 0; i < 3; i++) { const c = inked(horn([[0, 0, 0], [-0.02, 0.055, -0.03], [-0.03, 0.10, -0.075]], 0.020, 8, 6), '#3a1c22', 0.004); c.position.copy(CLAW).multiplyScalar(0.02 + i * 0.075).add(V(-0.01, 0.025, -0.015)); c.scale.setScalar(1.15 - 0.2 * i); arm.add(c); } at('RightLowerArm', arm);
    }
  }
  open(k, wide = this.wide) { this.want = clamp(k); this.wide = clamp(wide); return this; }
  smile(k) { this.grin = k; return this; }
  look(yaw = 0, nod = 0) { this.toYaw = clamp(yaw, -0.95, 0.95); this.toNod = clamp(nod, -0.6, 0.6); return this; }
  ease() { if (this.was) { this.head.quaternion.copy(this.was); this.was = null; } }
  step(dt) {
    this.t += dt; const f = (r) => 1 - Math.exp(-dt * r), U = this.mouth.material.uniforms; this.k += (this.want - this.k) * f(this.want > this.k ? 34 : 22); this.w += (this.wide - this.w) * f(16); this.sm += (this.grin - this.sm) * f(7); this.yaw += (this.toYaw - this.yaw) * f(5.5); this.nod += (this.toNod - this.nod) * f(12);
    U.open.value = this.k; U.wide.value = this.w; U.smile.value = this.sm; if ((this.nextBlink -= dt) < 0) { if (this.nextBlink < -0.11) this.nextBlink = Math.random() < 0.2 ? 0.14 : 1.6 + Math.random() * 3.2; } const shut = this.nextBlink < 0; this.lids.visible = shut; if (this.flesh) { const F = this.flesh.material.uniforms; F.t.value = this.t; F.lid.value = shut ? 0.08 : 1; }
    if (Math.abs(this.yaw) + Math.abs(this.nod) > 0.002) { const h = this.head; this.was = h.quaternion.clone(); h.parent.getWorldQuaternion(q1); this.n.object.getWorldQuaternion(q2); e1.set(this.nod, this.yaw, 0, 'YXZ'); q3.setFromEuler(e1).premultiply(q2).multiply(q2.invert()); h.quaternion.premultiply(q1).premultiply(q3).premultiply(h.parent.getWorldQuaternion(q1).invert()); }
  }
  off() { this.ease(); if (this.parts.length) this.n.visage?.hush(false); for (const g of this.parts) { g.removeFromParent(); g.traverse(o => { if (![...moulds.values()].includes(o.geometry)) o.geometry?.dispose(); o.material?.dispose?.(); }); } this.parts = []; }
}
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), e1 = new THREE.Euler();
