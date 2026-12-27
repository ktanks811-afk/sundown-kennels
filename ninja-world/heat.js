// Heat that makes the air shimmer: what lies behind hot air is seen through it as through moving water (heat haze).
//   HEAT.puff(at, r, k, life)     a ball of hot air that rises and cools: explosions. at in the stage's own coordinates, or in the world's with world = true as the last argument
//   HEAT.keep(at, r, k, tall)     a fire or a burning body: has to be called every frame. tall: how much higher than wide
//   HEAT.air                      0 to 1: how hot the whole country is (desert, volcano), so that the distance shimmers over the ground
//   HEAT.base                     where the stage stands in the world; explore.js sets it
// lens.js draws all of it into a small picture (which way and how far every dot is bent) and reads the finished picture through that.
import * as THREE from 'three';
const MOST = 24, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const HEAT = {
  air: 0, base: V(), list: [], now: [], clock: 0, off: false,
  puff(at, r = 1, k = 1, life = 0.9, world = false) { if (this.list.length > 40) this.list.shift(); this.list.push({ x: at.x, y: at.y, z: at.z, r, k, life, t: 0, world }); },
  keep(at, r = 1, k = 1, tall = 1.6, world = false) { if (k > 0.02) this.now.push({ x: at.x, y: at.y, z: at.z, r, k, tall, world }); },
  step(dt) { this.clock += dt; this.now.length = 0; let n = 0; for (const q of this.list) if ((q.t += dt) < q.life) this.list[n++] = q; this.list.length = n; }, clear() { this.list.length = this.now.length = 0; this.air = 0; },
};
export const BENT = 'uniform sampler2D hMap;uniform float hK;vec2 bent(vec2 v){return hK>0.?clamp(v+texture2D(hMap,v).rg,.0005,.9995):v;}';
const WOBBLE = `float h3(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h3(i),h3(i+vec2(1,0)),f.x),mix(h3(i+vec2(0,1)),h3(i+vec2(1,1)),f.x),f.y);}
  // tongues of hot air: higher than wide, climbing, and never the same twice
  vec2 wobble(vec2 p,float t){vec2 a=vec2(p.x,p.y*.45-t),b=a*2.3+vec2(4.,-t*.9);return vec2(n2(a)+.5*n2(b)-.75,n2(a+17.)+.5*n2(b+9.)-.75);}`;
export function makeHeat() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); const at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); g.setAttribute('at', at); g.setAttribute('how', how);
  const u = { t: { value: 0 }, dMap: { value: null }, Q: { value: new THREE.Vector2() }, wide: { value: 1 }, air: { value: 0 }, V: { value: new THREE.Matrix4() }, Pm: { value: new THREE.Matrix4() }, level_: { value: 0 }, px: { value: new THREE.Vector2() } }, more = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, FAR = 'uniform sampler2D dMap;uniform vec2 Q,px;float far(vec2 u){return Q.y/(texture2D(dMap,u).r*2.-1.+Q.x);}';
  const balls = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...more, uniforms: u, vertexShader: 'uniform mat4 V,Pm;attribute vec4 at,how;varying vec2 v;varying vec3 c;varying float z;void main(){v=position.xy;vec4 p=V*vec4(at.xyz,1.);z=-p.z;p.xy+=position.xy*vec2(at.w,at.w*how.y)+vec2(0.,at.w*(how.y-1.)*.6);c=vec3(how.x,at.w,how.z);gl_Position=z<.3?vec4(2.,2.,2.,1.):Pm*p;}',
    // nothing that stands in front of the hot air is bent
    fragmentShader: `uniform float t;${FAR}${WOBBLE}varying vec2 v;varying vec3 c;varying float z;void main(){float r=dot(v,v);if(r>1.)discard;float k=(1.-r)*(1.-r)*c.x*smoothstep(-.1,.5,(far(gl_FragCoord.xy*px)-z)/c.y);gl_FragColor=vec4(wobble(v*vec2(3.2)+c.z,t*2.1)*k*min(.020,.030*c.y/z),0.,0.);}` }));
  const land = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new THREE.ShaderMaterial({ ...more, uniforms: u, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    // level_: how high in the picture the horizon lies. The air is hottest just over the ground, so the shimmer sits in a band round it
    fragmentShader: `uniform float t,air,wide,level_;${FAR}${WOBBLE}varying vec2 v;void main(){float d=far(v),y=v.y-level_,k=air*smoothstep(20.,260.,d)*exp(-max(y,0.)*max(y,0.)*260.)*exp(-max(-y,0.)*5.);if(k<.01)discard;gl_FragColor=vec4(wobble(v*vec2(wide*34.,52.),t*1.3)*vec2(.0085,.0120)*k,0.,0.);}` }));
  balls.frustumCulled = land.frustumCulled = false; const page = new THREE.Scene(); page.add(land, balls); page.matrixWorldAutoUpdate = false; const flat = new THREE.Camera(), a = V(), clear = new THREE.Color(0), was = new THREE.Color();
  return {
    warm(renderer, into) { renderer.setRenderTarget(into); renderer.compile(page, flat); },
    draw(renderer, into, depth, Q, camera) {
      let n = 0; const put = (q, r, k, tall, up) => { if (n >= MOST) return; a.set(q.x, q.y + up, q.z); if (!q.world) a.add(HEAT.base); if (a.distanceTo(camera.position) > r * 60) return; at.setXYZW(n, a.x, a.y, a.z, r); how.setXYZW(n, k, tall, (q.x * 7.1 + q.z * 3.3) % 50, 0); n++; };
      if (!HEAT.off) { for (const q of HEAT.now) put(q, q.r, q.k, q.tall, 0); for (const q of HEAT.list) { const w = q.t / q.life; put(q, q.r * (0.5 + 0.9 * Math.sqrt(w)), q.k * (1 - w) ** 1.3, 1.25, q.r * w * 0.8); } } const air = HEAT.off ? 0 : HEAT.air; if (!n && air < 0.02) return false;
      g.instanceCount = n; balls.visible = n > 0; land.visible = air >= 0.02; at.needsUpdate = how.needsUpdate = true; const e = camera.matrixWorld.elements, P = camera.projectionMatrix.elements; u.t.value = HEAT.clock % 500; u.dMap.value = depth; u.Q.value.copy(Q); u.px.value.set(1 / into.width, 1 / into.height); u.wide.value = into.width / into.height; u.air.value = air; u.V.value.copy(camera.matrixWorldInverse); u.Pm.value.copy(camera.projectionMatrix);
      const down = Math.asin(Math.max(-1, Math.min(1, -e[9]))); u.level_.value = 0.5 + 0.5 * Math.tan(Math.max(-1.4, Math.min(1.4, -down))) * P[5]; renderer.getClearColor(was); const wa = renderer.getClearAlpha(); renderer.setRenderTarget(into); renderer.setClearColor(clear, 0); renderer.clear(); renderer.render(page, flat); renderer.setClearColor(was, wa); return true;
    },
  };
}
