// The alchemist's trap: a circle of silver, salt and soulfire on the ground that no demon can break. Used by the cutscenes (book-trap.js) and by the fight with it (story-tasks.js).
//   const snare = new Snare(scene, { r, dark })     r: its radius, dark: with a shadow under it, to be seen on bright ground     snare.at(position)
//   snare.set(k, n)      k: how much of the circle is drawn, 0 to 1; n: how many of the three signs on it burn
//   snare.catch(f)       walls of light go up and chains fly to the point f(vector) gives, every frame; catch(null) lets go
//   snare.step(dt)       snare.off()     parts: its meshes, for SkyShow.add
import * as THREE from 'three';
import { shade } from './ninja-techfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, Y = V(0, 1, 0), a = V(), b = V(), d = V();
export const STUFFS = [{ name: 'Silver', color: '#bcd8ff' }, { name: 'Salt', color: '#fff0d0' }, { name: 'Soulfire', color: '#4dffb0' }];
const DISC = `vec2 q=u*2.-1.;float r=length(q),g=atan(q.x,q.y),turn=fract(g/6.28318+.5);if(r>1.)discard;float w=.011;
  float line=smoothstep(w,0.,abs(r-.965))+smoothstep(w,0.,abs(r-.80))+.8*smoothstep(w*.7,0.,abs(r-.775))+smoothstep(w,0.,abs(r-.30));
  float g2=g+t*.10;float tri=9.;for(int i=0;i<3;i++){float A=float(i)*2.0944+1.0472;tri=min(tri,.40-dot(q,vec2(sin(A),cos(A))));}line+=smoothstep(w,0.,abs(tri))*step(r,.80);
  float tr2=9.;for(int i=0;i<3;i++){float A=float(i)*2.0944;tr2=min(tr2,.40-dot(q,vec2(sin(A),cos(A))));}line+=.45*smoothstep(w*.8,0.,abs(tr2))*step(r,.80);
  float cell=floor(fract(g2/6.28318)*30.),fx=fract(fract(g2/6.28318)*30.),fy=(r-.815)/.135;if(fy>0.&&fy<1.&&fx>.18&&fx<.82){vec2 m=floor(vec2((fx-.18)/.64*3.,fy*4.));line+=.9*step(.46,hh(m+cell*7.3));}
  vec3 c=a*line;for(int i=0;i<3;i++){float A=float(i)*2.0944;vec2 s=q-vec2(sin(A),cos(A))*.80;float R=length(s);vec3 C=i==0?c0:i==1?c1:c2;float on=clamp(n3-float(i),0.,1.);c=mix(c,vec3(0.),step(R,.115)*.85);c+=C*(smoothstep(.014,0.,abs(R-.115))+on*(smoothstep(.10,.0,R)*1.5+smoothstep(.26,.10,R)*.35));}
  float show=smoothstep(k*1.06,k*1.06-.05,turn);c*=show;c+=b*show*(.10+.05*sin(t*3.))*smoothstep(1.,.2,r)*fire*.6;c+=mix(a,vec3(1.),.6)*smoothstep(.05,0.,abs(turn-k*1.03))*step(.01,k)*step(k,.995)*smoothstep(.10,0.,abs(r-.88))*1.6;gl_FragColor=vec4(c*(1.+.9*fire),1.);`;
const WALL = `float x=u.x*40.;float n=fb(vec2(x,u.y*3.-t*2.2),40.);float f=pow(1.-u.y,1.7)*smoothstep(.2,.75,n+.35*(1.-u.y));gl_FragColor=vec4(mix(a,b,f)*f*k*.62,1.);`, LINK = `float s=abs(fract(u.y*16.-t*3.)-.5)*2.;float c=smoothstep(.25,.55,s)+.35;gl_FragColor=vec4(mix(a,b,.4)*c*k,1.);`;
const N = 6;
export class Snare {
  constructor(scene, { r = 2.4, dark = false } = {}) {
    this.r = r; this.t = 0; this.k = this.want = 0; this.n = this.wantN = 0; this.fire = 0; this.hold = null; this.reach = 0; const [s, l, f] = STUFFS.map(x => x.color);
    this.disc = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), shade(DISC, { a: f, b: '#1fae78', c0: s, c1: l, c2: f, n3: 0, fire: 0, k: 0 })); this.wall = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.97, r * 0.97, 3.4, 48, 1, true).translate(0, 1.7, 0), shade(WALL, { a: f, b: '#d8ffec', k: 0 }, { side: THREE.BackSide }));
    this.links = Array.from({ length: N }, (_, i) => new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6, 1, true).translate(0, 0.5, 0), shade(LINK, { a: STUFFS[i % 3].color, b: '#ffffff', k: 1 }))); this.parts = [this.disc, this.wall, ...this.links]; if (dark) this.parts.push(this.dark = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.3, r * 2.3).rotateX(-Math.PI / 2), shade('float r=length(u*2.-1.);gl_FragColor=vec4(.02,.05,.09,smoothstep(1.,.82,r)*.8*k);', { k: 0 }, { add: false }))); for (const m of this.parts) { m.frustumCulled = false; m.renderOrder = m === this.dark ? 5 : 6; scene.add(m); } this.home = V(); this.at(V()); this.step(0);
  }
  at(p) { this.home.copy(p); this.disc.position.set(p.x, p.y + 0.035, p.z); this.wall.position.copy(p); this.dark?.position.set(p.x, p.y + 0.028, p.z); return this; }
  set(k, n = this.wantN, now = false) { this.want = k; this.wantN = n; if (now) { this.k = k; this.n = n; } return this; }
  catch(f) { this.hold = f; if (!f) this.reach = 0; return this; }
  step(dt) {
    this.t += dt; const f = r => 1 - Math.exp(-dt * r); this.k += Math.sign(this.want - this.k) * Math.min(Math.abs(this.want - this.k), dt * 1.15); this.n += (this.wantN - this.n) * f(6); this.fire += ((this.hold ? 1 : 0) - this.fire) * f(9); this.reach = this.hold ? Math.min(1, this.reach + dt * 4.5) : 0;
    const D = this.disc.material.uniforms, W = this.wall.material.uniforms; D.t.value = W.t.value = this.t; D.k.value = this.k; if (this.dark) this.dark.material.uniforms.k.value = Math.min(1, this.k * 2.5); D.n3.value = this.n; D.fire.value = this.fire; W.k.value = this.fire; this.wall.visible = this.fire > 0.02; const to = this.hold?.(a);
    this.links.forEach((m, i) => { m.visible = !!to && this.reach > 0.02; if (!m.visible) return; const w = i / N * TAU + 0.3; b.set(this.home.x + Math.sin(w) * this.r * 0.8, this.home.y + 0.05, this.home.z + Math.cos(w) * this.r * 0.8); d.copy(a).sub(b); d.y += 0.12 * Math.sin(this.t * 31 + i * 2) * (1 - 0.5 * this.reach); const l = d.length() * this.reach; m.position.copy(b); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(1, l, 1); m.material.uniforms.t.value = this.t; });
  }
  off() { for (const m of this.parts) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
}
