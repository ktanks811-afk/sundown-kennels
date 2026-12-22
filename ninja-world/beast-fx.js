// Light and force on the scale of a giant: shockwaves, claw marks, the breath beam, the pillar and the shell of energy a beast comes out of.
//   const fx = new BeastFX(scene, calm)     fx.step(dt) every frame, fx.clear() takes everything away
//   sizes are in the units of the scene, so the same effects serve the open world (beasts 75 tall) and the duel ring (7 tall)
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Z = V(0, 0, 1), clamp = THREE.MathUtils.clamp, out = u => 1 - (1 - clamp(u, 0, 1)) ** 3, col = c => ({ value: new THREE.Color(c) });
const NOISE = 'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
const VERT = 'varying vec2 v;varying vec3 N,E;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);N=normalize(normalMatrix*normal);E=normalize(-p.xyz);gl_Position=projectionMatrix*p;}';
const shade = (body, a, b, more = {}, add = true) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, uniforms: { t: { value: 0 }, k: { value: 1 }, u: { value: 0 }, a: col(a), b: col(b), ...more }, vertexShader: VERT, fragmentShader: `uniform float t,k,u;uniform vec3 a,b;varying vec2 v;varying vec3 N,E;${NOISE}void main(){float f=0.;vec3 c=a;${body}gl_FragColor=vec4(c,clamp(f,0.,1.)*k);\n#include <colorspace_fragment>\n}` });
const PIPE = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), WALL = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0), BALL = new THREE.SphereGeometry(1, 32, 20), DISC = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), CHIP = new THREE.OctahedronGeometry(1, 0);

export class BeastFX {
  constructor(scene, calm = false) { this.root = new THREE.Group(); this.calm = calm; this.list = []; scene.add(this.root); }
  add(life, build, tick) { const g = new THREE.Group(); this.root.add(g); const e = { g, life, t: 0, tick, parts: null }; e.parts = build(g, (geo, mat, order = 7) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; g.add(m); return m; }); this.list.push(e); tick(e.parts, 0, 0); return e; }
  end(e) { if (!this.list.includes(e)) return; e.g.removeFromParent(); e.g.traverse(o => { if (o.isMesh) { o.material.dispose(); if (o.geometry.own) o.geometry.dispose(); } if (o.isInstancedMesh) o.dispose(); }); this.list = this.list.filter(q => q !== e); }
  step(dt) { for (const e of [...this.list]) { if (!this.list.includes(e)) continue; e.t += dt; if (e.t >= e.life) this.end(e); else e.tick(e.parts, e.t / e.life, e.t); } }
  // the origin moved: what hangs in the air stays where it was
  shift(v) { for (const e of this.list) if (!e.led) e.g.position.add(v); }
  clear() { for (const e of [...this.list]) this.end(e); }

  // a wave running over the ground, and the low wall of dust and light it pushes ahead
  wave(at, size, c, life = 0.8) {
    return this.add(life, (g, put) => { g.position.copy(at); return [put(DISC, shade('float r=length(v*2.-1.),w=.05+.10*(1.-u);f=1.3*smoothstep(w,0.,abs(r-u*.94))+.35*smoothstep(u,u-.30,r)*step(r,u)*n(v*22.);c=mix(b,a,smoothstep(0.,.10,abs(r-u*.94)));', c[0], c[1], {}, false)), put(WALL, shade('f=pow(1.-v.y,2.2)*(.35+.65*n(vec2(v.x*38.,v.y*3.-t*3.)));c=mix(a,b,1.-v.y);', c[0], c[1], {}, false))]; },
      ([d, w], u, t) => { const s = out(u); d.scale.set(size, 1, size); d.material.uniforms.u.value = s; d.material.uniforms.k.value = (1 - u) ** 0.8; w.scale.set(size * s * 0.94 + 0.01, size * 0.26 * (1 - u) + 0.01, size * s * 0.94 + 0.01); w.material.uniforms.t.value = t; w.material.uniforms.k.value = (1 - u) * 0.9; });
  }
  // three claws tear the air. at: middle of the cut, face: the way the beast looks, dir: 1 or -1 which side it comes from
  claws(at, face, size, dir, c, n = 3) {
    const geo = new THREE.RingGeometry(0.80, 1, 40, 1, -1.35, 2.7); geo.own = true; const A = geo.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), r = Math.hypot(x, y), w = Math.abs(Math.atan2(y, x)) / 1.35; if (r < 0.9) { const k = 1 - 0.20 * (1 - w ** 2); A.setXY(i, x / r * k, y / r * k); } }
    return this.add(0.34, (g, put) => { g.position.copy(at); g.rotation.set(0, face, 0.5 * dir); g.scale.x = dir; return Array.from({ length: n }, (_, i) => { const m = put(geo, shade('f=1.;c=mix(a,b,.72);', c[0], '#ffffff', {}, false)), h = put(geo, shade('f=.9;c=a;', c[0], c[1], {}, false), 6); m.rotation.set(0, -Math.PI / 2, 0); h.rotation.copy(m.rotation); for (const q of [m, h]) q.position.set((i - (n - 1) / 2) * size * 0.26, (i - (n - 1) / 2) * size * 0.05, -size * 0.55); return [m, h]; }); },
      (L, u) => L.forEach(([m, h], i) => { const s = size * (0.75 + 0.35 * out(u * 2.2)), k = Math.sin(clamp(u * 1.15 + 0.12, 0, 1) * Math.PI); m.scale.set(s, s, s); h.scale.set(s * 1.05, s * 1.07, s); m.rotation.x = h.rotation.x = -0.95 + 1.5 * out(u * 1.6); m.material.uniforms.k.value = k; h.material.uniforms.k.value = k * 0.8; }));
  }
  burst(at, size, c, life = 0.5) {
    return this.add(life, (g, put) => { g.position.copy(at); return [put(BALL, shade('float e=1.-abs(dot(N,E));f=(.25+smoothstep(.35,.9,e))*(1.-u)*(.7+.5*n(v*vec2(18.,10.)+t));c=mix(b,a,e);', c[0], c[1])), put(BALL, shade('f=1.-u*1.6;c=vec3(1.);', c[0], c[1]), 8)]; },
      ([a, b], u, t) => { a.scale.setScalar(size * (0.25 + 0.75 * out(u * 1.4))); b.scale.setScalar(size * 0.55 * (1 - u) + 0.001); for (const m of [a, b]) { m.material.uniforms.u.value = u; m.material.uniforms.t.value = t; } });
  }
  // chips of light thrown out, falling or rising
  chips(at, size, c, { n = 26, speed = 1, rise = 0.5, fall = 1.2, life = 0.9 } = {}) {
    if (this.calm) n = Math.ceil(n / 3); const P = Array.from({ length: n }, () => { const a = Math.random() * 6.283, q = Math.random(); return { d: V(Math.cos(a) * (0.3 + q), rise * (0.4 + Math.random() * 1.4), Math.sin(a) * (0.3 + q)), s: 0.4 + Math.random(), w: Math.random() * 6 }; }), M = new THREE.Object3D();
    return this.add(life, g => { const m = new THREE.InstancedMesh(CHIP, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, fog: false }), n), k = new THREE.Color(); P.forEach((p, i) => m.setColorAt(i, k.set(c[i % 3 ? 0 : 1]))); m.frustumCulled = false; m.renderOrder = 8; g.add(m); return m; },
      (m, u, t) => { P.forEach((p, i) => { M.position.copy(p.d).multiplyScalar(size * speed * out(u)); M.position.y -= fall * size * u * u; M.position.add(at); M.rotation.set(p.w + t * 7, p.w * 2 + t * 5, 0); M.scale.setScalar(size * 0.045 * p.s * (1 - u) + 1e-4); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }); m.instanceMatrix.needsUpdate = true; });
  }
  // the pillar of light a beast rises in
  pillar(at, r, tall, c, life = 2.2) {
    const wild = 'float w=n(vec2(v.x*16.,v.y*7.-t*5.)),q=n(vec2(v.x*40.+t,v.y*16.-t*11.));f=(.20+.9*smoothstep(.45,.8,w)+.5*smoothstep(.6,.9,q))*pow(1.-v.y,.8)*smoothstep(0.,.03,v.y);c=mix(a,b,smoothstep(.55,.9,w));';
    return this.add(life, (g, put) => { g.position.copy(at); return [put(WALL, shade(wild, c[0], c[1])), put(WALL, shade(wild, c[1], '#ffffff'), 8)]; }, (L, u, t) => { const grow = out(u * 3.2), go = clamp((1 - u) * 4, 0, 1); L.forEach((m, i) => { const s = r * (i ? 0.55 : 1) * (0.25 + 0.75 * out(u * 2)) * (0.6 + 0.4 * go); m.scale.set(s, tall * grow, s); m.rotation.y = t * (i ? -2.4 : 1.5); m.material.uniforms.t.value = t; m.material.uniforms.k.value = go; }); });
  }
  // the shell of energy round something that is changing. follow(out) gives its middle; size(u) its radius
  shell(follow, size, c, life) {
    return this.add(life, (g, put) => [put(BALL, shade('float e=1.-abs(dot(N,E)),w=n(v*vec2(26.,14.)+vec2(t*2.,-t*3.));f=.25+.75*smoothstep(.25,.95,e)+.6*smoothstep(.62,.78,w);c=mix(a,b,smoothstep(.55,.8,w)+e*.3);', c[0], c[1])), g], ([m, g], u, t) => { follow(g.position); m.scale.setScalar(Math.max(0.001, size(u))); m.rotation.y = t; m.material.uniforms.t.value = t; m.material.uniforms.k.value = clamp((1 - u) * 6, 0, 1); });
  }
  // light drawn in toward a point before the breath
  gather(...q) { const e = this.drawn(...q); e.led = true; return e; }
  drawn(follow, size, c, life) {
    const P = Array.from({ length: this.calm ? 8 : 22 }, () => ({ d: V().randomDirection(), o: Math.random() })), M = new THREE.Object3D(), at = V();
    return this.add(life, (g, put) => { const m = new THREE.InstancedMesh(CHIP, new THREE.MeshBasicMaterial({ color: c[1], transparent: true, fog: false }), P.length); m.frustumCulled = false; m.renderOrder = 8; g.add(m); return [m, put(BALL, shade('float e=abs(dot(N,E));f=e;c=mix(a,vec3(1.),smoothstep(.55,.8,e));', c[0], c[1]), 8)]; },
      ([m, ball], u, t) => { follow(at); P.forEach((p, i) => { const q = (p.o + t * 1.7) % 1; M.position.copy(p.d).multiplyScalar(size * 1.5 * (1 - q) ** 1.5).add(at); M.lookAt(at); M.scale.set(size * 0.022, size * 0.022, size * 0.16 * (1 - q)); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }); m.instanceMatrix.needsUpdate = true; ball.position.copy(at); ball.scale.setScalar(size * 0.24 * out(u) * (1 + 0.12 * Math.sin(t * 40)) + 0.001); });
  }
  // the breath: from(out) and to(out) give its ends every frame
  beam(...q) { const e = this.ray(...q); e.led = true; return e; }
  ray(from, to, r, c, life) {
    const run = 'float w=n(vec2(v.x*9.+t*2.,v.y*len-t*16.)),q=n(vec2(v.x*22.-t*3.,v.y*len*2.4-t*26.));', len = { value: 8 }, U = () => ({ len }), pre = m => { m.fragmentShader = 'uniform float len;' + m.fragmentShader; return m; }, A = V(), B = V(), D = V();
    return this.add(life, (g, put) => [put(PIPE, pre(shade(run + 'float e=abs(dot(N,E));f=.55+.6*e;c=mix(vec3(1.),b,smoothstep(.75,.2,e)*.8);', c[0], c[1], U(), false)), 8), put(PIPE, pre(shade(run + 'float e=abs(dot(N,E));f=(.55+.6*smoothstep(.45,.75,w))*smoothstep(0.,.45,e);c=mix(a,b,q*.6);', c[0], c[1], U(), false)), 7), put(PIPE, pre(shade(run + 'float e=abs(dot(N,E));float s=smoothstep(.10,.0,abs(fract(v.x*2.+v.y*len*.30-t*3.)-.5)-.04);f=(s*.9+.18*w)*smoothstep(0.,.35,e);c=mix(a,b,s);', c[0], c[1], U())), 6), put(BALL, shade('float e=abs(dot(N,E));f=e*1.1;c=mix(a,vec3(1.),smoothstep(.4,.75,e));', c[0], c[1]), 9), put(BALL, shade('float e=1.-abs(dot(N,E)),w=n(v*vec2(20.,12.)-t*4.);f=.5+.6*w+e*.4;c=mix(vec3(1.),a,clamp(e*1.6+w*.5,0.,1.));', c[0], c[1], {}, false), 9)],
      (L, u, t) => { from(A); to(B); D.copy(B).sub(A); const l = Math.max(0.01, D.length()), shot = out(t / 0.16), w = r * shot * clamp((1 - u) * life / 0.25, 0, 1) * (1 + 0.07 * Math.sin(t * 53)); D.divideScalar(l); len.value = l / r * 0.35;
        L.slice(0, 3).forEach((m, i) => { m.position.copy(A); m.quaternion.setFromUnitVectors(Z, D); const s = w * [0.50, 0.85, 1.35][i]; m.scale.set(s + 1e-4, s + 1e-4, l * shot); m.material.uniforms.t.value = t; }); L[3].position.copy(A); L[3].scale.setScalar(w * 1.15 + 1e-4); L[4].position.copy(A).addScaledVector(D, l * shot); L[4].scale.setScalar(w * (2.3 + 0.4 * Math.sin(t * 31)) + 1e-4); L[4].material.uniforms.t.value = t; });
  }
}
