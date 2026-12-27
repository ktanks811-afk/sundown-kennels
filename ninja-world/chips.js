// Pieces of stone, wood and leaves that fly off when something breaks. Hundreds of them are one single draw, and the graphics chip moves them all by itself (instanced particles):
// JavaScript only says once where each one starts, how it flies and how high the ground is where it will come down.
//   const c = new Chips(parent, cap, { floor, glow })     floor(x, z, y): height of the ground, 0 without it. glow: how much they shine by themselves
//   c.burst(at, colors, { n, size, speed, up, dir, life, kind })      kind: stone, wood, leaf
//   c.step(dt)   c.clear()   c.eye = point or null        pieces close to this point get small, so that they never cover the picture
import * as THREE from 'three';
import { Ring } from './swarm.js';
import { gfx } from './gfx.js';
const G = 17, R = Math.random, C = new THREE.Color(), KIND = { stone: 0, wood: 1, leaf: 2 };
const body = new THREE.IcosahedronGeometry(1, 0), points = [...body.attributes.position.array], order = Array.from({ length: points.length / 3 }, (_, i) => i);
const paint = glow => {
  const m = new THREE.MeshLambertMaterial(), u = m.uniforms = { t: { value: 0 }, lens: { value: new THREE.Vector4() } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    // from: start, birth. go: way and speed, life. ink: colour, size. how: ground, kind, a number of its own, how much longer than wide
    s.vertexShader = `uniform float t;uniform vec4 lens;attribute vec4 from,go,ink,how;varying vec3 vInk;vec3 roll(vec3 v,vec3 a,float w){float c=cos(w),s=sin(w);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
      ` + s.vertexShader.replace('#include <beginnormal_vertex>', `float s=t-from.w,u=s/go.w,alive=step(0.,s)*step(u,1.);bool leaf=how.y>1.5;float fall=leaf?3.2:${G.toFixed(1)};
      vec3 long_=how.y<.5?vec3(1.,.7+.6*how.w,.8):leaf?vec3(.75,1.1,.07):vec3(.30,1.6+1.2*how.w,.34),v0=go.xyz;float rest=ink.w*.4;
      // up, down, one hop, and then it slides to rest. Leaves are held back by the air and sway down
      vec3 p=from.xyz;if(leaf){float e=(1.-exp(-2.6*s))/2.6;p+=v0*e;p.y-=fall*(s-e)*.8;p.xz+=.35*vec2(sin(s*3.+how.z*40.),cos(s*2.6+how.z*70.))*min(s,1.);p.y=max(p.y,how.x+rest*.2);}
      else{float drop=max(p.y-how.x-rest,0.),t1=(v0.y+sqrt(max(v0.y*v0.y+2.*fall*drop,0.)))/fall,a=min(s,t1),b=max(s-t1,0.),vb=(fall*t1-v0.y)*.34;p.y=s<t1?p.y+v0.y*s-.5*fall*s*s:how.x+rest+max(0.,vb*b-.5*fall*b*b);p.xz+=v0.xz*(a+(1.-exp(-3.*b))*.19);}
      vec3 axis=normalize(vec3(sin(how.z*91.),cos(how.z*57.),sin(how.z*33.)+.01));float turn_=(4.+10.*how.z)*(leaf?s*.5:min(s,1.1)+.12*(1.-exp(-4.*max(s-1.1,0.)))),size=ink.w*min(1.,(1.-u)*4.)*alive;if(lens.w>0.)size*=clamp((distance(p,lens.xyz)-3.)/11.,0.,1.);
      vec3 objectNormal=roll(normalize(normal/long_),axis,turn_);vInk=ink.rgb;`).replace('#include <begin_vertex>', 'vec3 transformed=p+roll(position*long_*size,axis,turn_);');
    s.fragmentShader = 'varying vec3 vInk;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=vInk;').replace('#include <opaque_fragment>', `outgoingLight+=vInk*${glow.toFixed(2)};\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'chips' + glow; return m;
};
export class Chips extends Ring {
  constructor(parent, cap = 480, { floor = null, glow = 0 } = {}) { super(parent, cap, { from: 4, go: 4, ink: 4, how: 4 }, points, order, paint(glow), 0); this.mesh.geometry.setAttribute('normal', new THREE.BufferAttribute(body.attributes.normal.array, 3)); this.floor = floor; }
  set eye(p) { const e = this.mesh.material.uniforms.lens.value; if (p) e.set(p.x, p.y, p.z, 1); else e.w = 0; }
  burst(at, colors, { n = 12, size = 0.18, speed = 5, up = 4, dir = null, life = 1.5, kind = 'stone', wide = size * 5, tall = size * 7 } = {}) {
    // the same big pieces at every level, and more and more small ones between them
    const big = Math.min(n, this.cap >> 2), all = Math.min(this.cap >> 1, Math.round(big * gfx.pick(1, 1.6, 2.5, 4))), { from, go, ink, how } = this.a, first = this.i, o = this.mesh.position;
    for (let k = 0; k < all; k++) {
      const grit = k >= big, w = R() * 6.283, v = speed * R() * (grit ? 1.35 : 1), L = life * (0.7 + R() * 0.6), i = this.take(this.time + L), s = size * (grit ? 0.16 + R() * 0.28 : 0.5 + R()); let x = Math.cos(w) * v, y = up * (0.4 + R()), z = Math.sin(w) * v; if (dir) { const f = speed * (0.4 + R() * 0.8); x += dir.x * f; y += dir.y * f; z += dir.z * f; }
      const X = at.x + (R() - 0.5) * wide, Y = at.y + R() * tall, Z = at.z + (R() - 0.5) * wide, air = Math.max(0.1, 2 * y / G); C.set(colors[k % colors.length]).multiplyScalar(0.75 + R() * 0.4);
      from.setXYZW(i, X - o.x, Y - o.y, Z - o.z, this.time); go.setXYZW(i, x, y, z, L); ink.setXYZW(i, C.r, C.g, C.b, s); how.setXYZW(i, (this.floor ? this.floor(X + x * air, Z + z * air, Y) : 0) - o.y, KIND[kind], R(), R());
    }
    this.sent(first, all);
  }
}
