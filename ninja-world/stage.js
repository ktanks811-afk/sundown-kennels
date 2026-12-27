// The stage: the scene both fighters stand in, always close to its own origin.
//   In the dojo it also holds what is around them: the village on the home screen (lobby.js), the canyon in a practice fight. In the open world only the fighters are drawn, on top of the land (see game.js).
import * as THREE from 'three';
import { hangLamps } from './lamps.js';
import { gfx } from './gfx.js';
import { makeLobby } from './lobby.js';
import { mixGrade, newGrade } from './film.js';
// The shadows of the dojo and the duel rings: sharp at the feet, softer the farther away what throws them is (see edge() in light.js, which does the same outdoors). radius is the sharp end, in dots of the shadow map
{ const C = THREE.ShaderChunk, a = C.shadowmap_pars_fragment, i = a.indexOf('float getShadow( sampler2DShadow'), j = a.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', i); if (i > 0 && j > i) C.shadowmap_pars_fragment = a.slice(0, i) + `float getShadow( sampler2DShadow t, vec2 size, float strength, float bias, float radius, vec4 q ) {
    q.xyz /= q.w; q.z += bias; if ( q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1. ) return 1.;
    vec2 m = radius / size, a = vec2(.92, .38) * m * 6., b = vec2(-.38, .92) * m * 6.; float s = texture(t, vec3(q.xy + a, q.z)) + texture(t, vec3(q.xy - a, q.z)) + texture(t, vec3(q.xy + b, q.z)) + texture(t, vec3(q.xy - b, q.z)); if ( s < .01 || s > 3.99 ) return mix(1., s * .25, strength);
    float n1 = texture(t, vec3(q.xy + a * .45, q.z - .0006)) + texture(t, vec3(q.xy - a * .45, q.z - .0006)), n2 = texture(t, vec3(q.xy + b * .6, q.z - .0022)) + texture(t, vec3(q.xy - b * .6, q.z - .0022)), w = max(.75, 6. * (.42 * (1. - n1 * .5) + .50 * (1. - n2 * .5)));
    s = 0.; for ( int i = 0; i < 12; i ++ ) { float k = sqrt((float(i) + .5) / 12.), h = float(i) * 2.39996; s += texture(t, vec3(q.xy + vec2(cos(h), sin(h)) * k * m * w, q.z)); } s /= 12.; return mix(1., s * s * (3. - 2. * s), strength);
  }
  ` + a.slice(j); }
// the colours of the dojo as on a film: gold in the light, violet in the shade; colder and harder while somebody powers up
// DAY is for the fighter before the village of the home screen, which is a picture and has its colours already
const DAY = { ...newGrade(), light: 0.98, contrast: 0.08, rich: 1.04, lively: 0.12, low: [0, 0, 0.016], high: [0.012, 0.006, -0.010] }, EVENING = { ...newGrade(), light: 0.93, contrast: 0.10, rich: 1.04, lively: 0.15, low: [0.012, -0.004, 0.030], mid: [0.006, 0, 0], high: [0.030, 0.012, -0.030] }, DEEP = { ...newGrade(), light: 0.98, contrast: 0.12, rich: 1.10, lively: 0.1, low: [-0.004, 0, 0.028], mid: [-0.006, 0, 0.012], high: [0, 0.006, 0.012] };
export function makeStage() {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#f7a765', 14, 60);
  // sunset sky that darkens during a power-up
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { p: { value: 0 }, t: { value: 0 }, ray: { value: new THREE.Color('#ffd060') }, tone: { value: new THREE.Color('#35e0e6') } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float p,t;uniform vec3 tone,ray;varying vec3 d;void main(){float h=clamp(d.y*1.9+.12,0.,1.);
      vec3 c=mix(vec3(1.,.74,.42),vec3(.94,.42,.30),smoothstep(0.,.35,h));c=mix(c,vec3(.42,.20,.45),smoothstep(.3,1.,h));
      float a=atan(d.x,d.z)*6.;float b=smoothstep(.035,.02,abs(d.y-.17-.03*sin(a+t*.05)-.012*sin(a*2.7-t*.09)))*smoothstep(.1,.8,sin(a*.5+1.+t*.06));c=mix(c,vec3(1.,.80,.58),b*.55);
      // a low sun behind the ninja, throwing slow turning rays in the colour of the player's element
      vec3 s=normalize(vec3(-.42,.10,-.90)),u=normalize(cross(s,vec3(0.,1.,0.))),v=cross(u,s);vec2 q=vec2(dot(d,u),dot(d,v));float r=length(q),f=step(0.,dot(d,s)),an=atan(q.y,q.x);
      float w=smoothstep(-.12,.12,sin(an*11.+t*.22))*.75+smoothstep(.3,.6,sin(an*5.-t*.13))*.25;c=mix(c,mix(ray,vec3(1.,.84,.45),.4),f*w*.7*smoothstep(1.25,.12,r));
      c=mix(c,vec3(1.,.70,.24)+vec3(0.,.16,.22)*smoothstep(-.12,.18,q.y),f*(smoothstep(.186,.182,r)+.3*smoothstep(.36,.18,r)));
      vec3 n=mix(mix(vec3(.10,.11,.20),tone,.16),mix(vec3(.025,.02,.07),tone,.05),h);gl_FragColor=vec4(mix(c,n,p*.88),1.);
      #include <colorspace_fragment>
      }` }));
  const hemi = new THREE.HemisphereLight('#ffe9d2', '#7a4a6a', 1.5), sun = new THREE.DirectionalLight('#fff1dc', 2.5), sunAt = new THREE.Vector3(-2.5, 5, 4);
  sun.position.copy(sunAt); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5; scene.add(hemi, sun, sun.target); hangLamps(scene);
  gfx.follow(l => { const n = [512, 1024, 1024, 2048][l], s = sun.shadow; if (s.mapSize.x === n) return; s.mapSize.set(n, n); s.radius = 2.5 * n / 1024; s.map?.dispose(); s.map = null; });
  const shadowSize = wide => { Object.assign(sun.shadow.camera, wide ? { left: -6, right: 6, top: 6, bottom: -6 } : { left: -2, right: 2, top: 3, bottom: -1.5 }); sun.shadow.camera.updateProjectionMatrix(); }; shadowSize(false);

  // canyon floor and rock towers
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, canyon = new THREE.Group(), towers = new THREE.Group(); scene.add(canyon); canyon.add(sky, towers);
  const groundMat = new THREE.MeshLambertMaterial({ color: '#c9683f' }), floor = new THREE.Mesh(new THREE.CircleGeometry(80, 72).rotateX(-Math.PI / 2), groundMat); floor.receiveShadow = true; towers.add(floor);
  const rockMat = new THREE.MeshLambertMaterial({ color: '#b5502f', flatShading: true }), rock = (r, h) => {
    const g = new THREE.CylinderGeometry(r * 0.72, r, h, 7, 5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.22 * Math.sin(p.getY(i) * 9 / h * 2 + r * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
    g.computeVertexNormals(); return new THREE.Mesh(g, rockMat);
  };
  const spires = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd() * 0.15, d = 20 + rnd() * 22, h = 3 + rnd() * 9, r = rock(1.4 + rnd() * 2.6, h); r.position.set(Math.sin(a) * d, h / 2 - 0.2, Math.cos(a) * d); r.rotation.y = rnd() * 6; towers.add(r); spires.push({ o: r, h }); r.geometry.computeBoundingSphere(); }
  const chips = [];
  for (let i = 0; i < 34; i++) { const a = 1.2 + rnd() * 4.75, d = 0.9 + rnd() * 4.6, z = 0.03 + rnd() * 0.08, m = new THREE.Mesh(new THREE.DodecahedronGeometry(z), rockMat); m.position.set(Math.sin(a) * d, z * 0.4, Math.cos(a) * d); m.rotation.set(rnd() * 6, rnd() * 6, 0); m.castShadow = true; m.userData = { y: z * 0.4, h: 0.5 + rnd() * 1.6, v: 0.6 + rnd(), o: rnd() * 6 }; chips.push(m); canyon.add(m); }
  // sparks of the player's element drifting up through the air: one draw, moved on the graphics chip
  const N = 70, seeds = new Float32Array(N * 3), motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, tall: { value: 700 }, c: { value: new THREE.Color() } },
    vertexShader: 'uniform float t,tall;varying float a;void main(){vec3 s=position;float u=fract(s.y+t*(.05+.09*s.z));vec3 p=vec3((s.x-.5)*9.+sin(t*.7+s.z*40.)*.35+u*1.2,u*4.2,(fract(s.x*37.7)-.5)*7.+cos(t*.6+s.y*30.)*.3);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;a=smoothstep(0.,.12,u)*smoothstep(1.,.55,u)*smoothstep(1.2,2.4,-v.z);gl_PointSize=(.04+.07*s.z*s.z)*tall*projectionMatrix[1][1]*.5/max(.5,-v.z);}',
    fragmentShader: 'uniform vec3 c;uniform float k;varying float a;void main(){vec2 q=abs(gl_PointCoord-.5)*2.;float d=q.x+q.y;if(d>1.)discard;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.62,.3,d)),a*k);\n#include <colorspace_fragment>\n}' })); for (let i = 0; i < N * 3; i++) seeds[i] = rnd(); motes.geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3)); motes.frustumCulled = false; motes.renderOrder = 5; canyon.add(motes); let alive = 0; const ray = new THREE.Color();
  // catches the fighters' shadows on a duel ring
  const catcher = new THREE.Mesh(new THREE.CircleGeometry(9.6, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#1a1238', opacity: 0.38, depthWrite: false })); catcher.position.y = 0.03; catcher.receiveShadow = true; catcher.visible = false; scene.add(catcher);

  const lobby = makeLobby(scene), stone = new THREE.Color('#a89c8a'), haze = new THREE.Color('#bfe6d8');
  // things standing on the ground during a fight; it stays behind when the fight takes off
  const ground = new THREE.Group(); scene.add(ground);
  let dark = 0, clock = 0; const earth = [groundMat, rockMat].map(m => [m, m.color.clone(), m.color.clone().multiplyScalar(0.30)]), c1 = new THREE.Color().setRGB(1, 0.74, 0.42), c2 = new THREE.Color(), c3 = new THREE.Color(), tone = new THREE.Color('#35e0e6');
  return {
    scene, grade: newGrade(), sunset: { dir: new THREE.Vector3(-0.42, 0.10, -0.90).normalize(), color: new THREE.Color('#ffc27a'), k: 0, clouds: null, sky: 62 }, ground, lobby, rocks: spires, broken(r) { if (r.o) r.o.visible = false; }, mend() { for (const r of this.rocks) r.o.visible = true; }, sun, hemi, tone, catcher, shadowSize, get dark() { return dark; },
    // the canyon and its light. at: middle of the action, hero: position the loose rocks stay around, deep: 0 to 1 darkness
    dojo(dt, { at, hero, deep, fighting, camera, glow, life = 0, tall = 700 }) {
      clock += dt; ray.set(glow?.[0] || '#ffd060'); alive += (life - alive) * (1 - Math.exp(-dt * 2)); sky.material.uniforms.t.value = clock; sky.material.uniforms.ray.value.lerp(ray, 1 - Math.exp(-dt * 3)); { const m = motes.material.uniforms; m.t.value = clock; m.tall.value = tall; m.k.value = alive; m.c.value.lerp(ray, 1 - Math.exp(-dt * 3)); motes.position.copy(at); } canyon.visible = true; const home = lobby.show(!fighting); sky.visible = towers.visible = !home; catcher.visible = false; dark += (deep - dark) * (1 - Math.exp(-dt * 4)); mixGrade(this.grade, home ? DAY : EVENING, DEEP, dark); const u = sky.material.uniforms; u.p.value = dark; u.tone.value.lerp(tone, 1 - Math.exp(-dt * 3)); c2.setRGB(0.10, 0.11, 0.20).lerp(u.tone.value, 0.16);
      scene.fog.near = 14; scene.fog.far = 60; scene.fog.color.lerpColors(home ? haze : c1, c2, dark); for (const [m, day, night] of earth) if (home) m.color.copy(stone).lerp(c3.copy(stone).multiplyScalar(0.35), dark); else m.color.lerpColors(day, night, dark);
      hemi.color.set(home ? '#f2f3e6' : '#ffe9d2'); hemi.groundColor.set(home ? '#6b6a5a' : '#7a4a6a'); sun.color.set('#fff1dc'); hemi.intensity = 1.5 - 0.6 * dark; sun.intensity = 2.5 - 0.9 * dark;
      for (const [i, c] of chips.entries()) { const k = c.userData, p = c.position, up = Math.max(dark, i % 3 || fighting ? 0 : alive * 0.55); p.y = k.y + up * k.h * (0.7 + 0.3 * Math.sin(clock * k.v * 1.4 + k.o)); c.rotation.x += dt * up * k.v; c.visible = !fighting || p.distanceToSquared(camera.position) > 14; if (!fighting) { if (p.x - hero.x > 6) p.x -= 12; if (p.x - hero.x < -6) p.x += 12; if (p.z - hero.z > 6) p.z -= 12; if (p.z - hero.z < -6) p.z += 12; } }
      if (fighting) towers.position.copy(ground.position); else towers.position.copy(at); sky.position.copy(at); if (home) lobby.step(dt, { at, dark, tone: u.tone.value, calm: !life, tall, camera }); sun.position.copy(at).add(sunAt); sun.target.position.copy(at);
    },
    // light for the open world, matched to the region
    outdoors(world, at, shade = 1) {
      // the land and everything built on it take the fighters' shadow themselves (light.js); shade: how much sun gets to where they stand
      canyon.visible = false; lobby.show(false); catcher.visible = false; scene.fog.near = 1e6; scene.fog.far = 2e6; hemi.color.copy(world.hemi.color); hemi.groundColor.copy(world.hemi.groundColor); hemi.intensity = Math.max(0.85, world.hemi.intensity); sun.color.copy(world.sun.color); sun.intensity = Math.max(0.55, world.sun.intensity * (0.30 + 0.70 * shade));
      sun.position.copy(at).addScaledVector(world.sunDir, 7); sun.target.position.copy(at);
    },
  };
}
