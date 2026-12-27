// Ripples: a square of water round the player that really moves (the wave equation, worked out on the graphics chip). Whatever touches it pushes it down, and the rings run on by themselves,
// cross each other, are thrown back by the shore and die away.
//   const ripple = makeRipple({ renderer, world })
//   ripple.drop(x, z, wide, deep)      something touches the water there. wide: metres, deep: 0.02 a raindrop, 0.1 a foot, 1 a boulder
//   ripple.trail(key, x, y, z, k)      somebody who runs on it, wades or flies low over it: rings under every step, a wake behind. Call it every frame, with an object of theirs as key
//   ripple.step(dt)  ripple.before(at)     every frame; before the world is drawn, with the point the square is to follow
//   RU, RIPPLE                         the uniforms and the shader code the sea uses: rippled(p) gives slope x, slope z, height
// Only while there is water near and the graphics level is 1 or more. Far away the rings of omen.js still run as before.
import * as THREE from 'three';
import { gfx } from './gfx.js';
const blank = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType); blank.needsUpdate = true; const DROPS = 20, R = Math.random;
export const RU = { riT: { value: blank }, ri: { value: new THREE.Vector4(0, 0, 1, 0) } };      // ri: middle x, z, one over the side, dots along a side (0: off)
export const RIPPLE = `uniform sampler2D riT;uniform vec4 ri;vec3 rippled(vec2 p){if(ri.w<1.)return vec3(0.);vec2 u=(p-ri.xy)*ri.z+.5,a=abs(u-.5);float m=max(a.x,a.y);if(m>.5)return vec3(0.);float e=1./ri.w,k=.5*ri.w*ri.z;
    return vec3((texture2D(riT,u+vec2(e,0.)).r-texture2D(riT,u-vec2(e,0.)).r)*k,(texture2D(riT,u+vec2(0.,e)).r-texture2D(riT,u-vec2(0.,e)).r)*k,texture2D(riT,u).r)*smoothstep(.5,.42,m);}`;

export function makeRipple({ renderer, world }) {
  const able = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const rt = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), S = world.uniforms, D = Array.from({ length: DROPS }, () => new THREE.Vector4());
  let a = rt(), b = rt(), bank = 0, cx = 0, cz = 0, still = 9, fresh = true, on = false, clock = 0; const queue = [], keys = new WeakMap(), page = new THREE.Scene(), flat = new THREE.Camera();
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { was: { value: null }, nMap: S.nMap, mid: { value: new THREE.Vector4() }, move_: { value: new THREE.Vector2() }, n: { value: 128 }, D: { value: D }, dn: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    // red: height now, green: height one step ago. mid: middle and side of the square, and the size of the whole map
    fragmentShader: `precision highp float;precision highp sampler2D;uniform sampler2D was,nMap;uniform vec4 mid,D[${DROPS}];uniform vec2 move_;uniform float n;uniform int dn;
      vec2 at(ivec2 p){if(p!=clamp(p,ivec2(0),ivec2(int(n)-1)))return vec2(0.);return texelFetch(was,p,0).rg;}
      float dep(vec2 w){return 40.-textureLod(nMap,w/mid.w+.5,0.).a*50.;}
      void main(){ivec2 p=ivec2(gl_FragCoord.xy),q=p+ivec2(move_);float g=mid.z/n;vec2 w=mid.xy+(gl_FragCoord.xy/n-.5)*mid.z;vec2 c=at(q);
        // on the shore the wave has nowhere to go, and comes back
        float l=dep(w-vec2(g,0.))>.05?at(q-ivec2(1,0)).r:c.r,r=dep(w+vec2(g,0.))>.05?at(q+ivec2(1,0)).r:c.r,d=dep(w-vec2(0.,g))>.05?at(q-ivec2(0,1)).r:c.r,u=dep(w+vec2(0.,g))>.05?at(q+ivec2(0,1)).r:c.r;
        float h=2.*c.r-c.g+.075*(l+r+d+u-4.*c.r);h=mix(c.r+(h-c.r)*.994,(l+r+d+u)*.25,.004)*.998;
        for(int i=0;i<dn;i++){vec4 o=D[i];vec2 e=(w-o.xy)/o.z;float k=dot(e,e);if(k<9.)h-=o.w*(1.-k*.5)*exp(-k*.5);}
        vec2 e=abs(gl_FragCoord.xy/n-.5);h*=smoothstep(.5,.44,max(e.x,e.y));if(dep(w)<=.05)h=0.;gl_FragColor=vec4(clamp(h,-1.6,1.6),c.r,0.,1.);}` });
  const sheet = new THREE.Mesh(tri, mat); sheet.frustumCulled = false; page.add(sheet);
  const api = {
    get on() { return on; }, get target() { return a; }, get waiting() { return queue.length; }, get awake() { return still < 5; },
    drop(x, z, wide = 0.5, deep = 0.1) { if (!on || Math.abs(x - cx) > RU.side * 0.5 || Math.abs(z - cz) > RU.side * 0.5 || queue.length > 90) return; queue.push(x, z, Math.max(wide, RU.side / RU.ri.value.w * 1.3), deep); },
    trail(key, x, y, z, k = 1) {
      if (!on) return; let o = keys.get(key); if (!o) { keys.set(key, o = { x, z, gone: 0, side: 1 }); return; } const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); o.x = x; o.z = z; if (y > 9 || l > 30 || world.heightAt(x, z) > -0.05) { o.gone = 0; return; } o.gone += l;
      // feet, or hanging just over the water (0.9 m): one ring a step, left and right. Fast or higher up: the wind presses a furrow into the water, less the higher up
      if (y < 1.2 && l < 0.6) { if (o.gone > 1.1) { o.gone = 0; o.side *= -1; const q = 0.22 * o.side / (l || 1); api.drop(x - dz * q, z + dx * q, 0.75, 0.34 * k); } else if (l < 0.02 && R() < 0.012) api.drop(x, z, 0.4, 0.03 * k); }
      else if (l > 0.05) { const n = Math.min(4, Math.ceil(l / 1.4)), p = Math.min(1, l * 1.2) * (1 - y / 9) ** 2; for (let i = 0; i < n; i++) { const u = i / n; api.drop(x - dx * u, z - dz * u, 0.9 + y * 0.14, 0.5 * p * k); } }
    },
    step(dt) { bank = Math.min(bank + dt, 0.05); clock += dt; },
    before(at, rain = 0) {
      const level = gfx.level, want = able && level > 0 && world.wet && at.y < 60; if (!want) { on = false; RU.ri.value.w = 0; queue.length = 0; fresh = true; return; }
      const n = gfx.pick(0, 96, 128, 176), side = gfx.pick(0, 38, 46, 56), g = side / n; if (a.width !== n) { for (const t of [a, b]) t.setSize(n, n); fresh = true; } RU.side = side; RU.ri.value.w = n; on = true;
      const x = Math.round(at.x / g) * g, z = Math.round(at.z / g) * g; let mx = Math.round((x - cx) / g), mz = Math.round((z - cz) / g); cx = x; cz = z; if (Math.abs(mx) > n || Math.abs(mz) > n) fresh = true;
      if (rain > 0.05) { const k = Math.min(9, rain * 7); for (let i = 0; i < k; i++) if (R() < k - i) api.drop(cx + (R() - 0.5) * side, cz + (R() - 0.5) * side, 0.2, 0.06 + 0.06 * R()); }
      const back = renderer.getRenderTarget(); if (fresh) { fresh = false; still = 9; mx = mz = 0; for (const t of [a, b]) { renderer.setRenderTarget(t); renderer.clear(); } }
      RU.ri.value.set(cx, cz, 1 / side, n); if (queue.length) still = 0; const u = mat.uniforms; u.n.value = n; u.mid.value.set(cx, cz, side, world.info.size); let steps = Math.floor(bank * 60 + 1e-6); bank -= steps / 60; if (still > 5 && !queue.length) { steps = 0; } if (!steps && (mx || mz) && still <= 5) steps = 1;
      // each step looks at the picture before it, moved along by as many dots as the square has moved
      if (steps) for (let i = 0; i < Math.min(steps, level > 1 ? 3 : 1); i++) { u.move_.value.set(mx, mz); mx = mz = 0; const k = Math.min(DROPS, queue.length / 4); for (let j = 0; j < k; j++) D[j].set(queue[j * 4], queue[j * 4 + 1], queue[j * 4 + 2], queue[j * 4 + 3]); queue.splice(0, k * 4); u.dn.value = k; u.was.value = a.texture; renderer.setRenderTarget(b); renderer.render(page, flat); [a, b] = [b, a]; still += 1 / 60; }
      RU.riT.value = a.texture; renderer.setRenderTarget(back);
    },
  };
  renderer.domElement.addEventListener('webglcontextrestored', () => { fresh = true; }); return api;
}
