// The stage: the scene both fighters stand in, always close to its own origin.
//   In the dojo it also holds the canyon. In the open world only the fighters are drawn, on top of the land (see game.js).
import * as THREE from 'three';
export function makeStage() {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#f7a765', 14, 60);
  // sunset sky that darkens during a power-up
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { p: { value: 0 }, tone: { value: new THREE.Color('#35e0e6') } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float p;uniform vec3 tone;varying vec3 d;void main(){float h=clamp(d.y*1.9+.12,0.,1.);
      vec3 c=mix(vec3(1.,.74,.42),vec3(.94,.42,.30),smoothstep(0.,.35,h));c=mix(c,vec3(.42,.20,.45),smoothstep(.3,1.,h));
      float a=atan(d.x,d.z)*6.;float b=smoothstep(.035,.02,abs(d.y-.17-.03*sin(a)-.012*sin(a*2.7)))*smoothstep(.1,.8,sin(a*.5+1.));c=mix(c,vec3(1.,.80,.58),b*.55);
      vec3 n=mix(mix(vec3(.10,.11,.20),tone,.16),mix(vec3(.025,.02,.07),tone,.05),h);gl_FragColor=vec4(mix(c,n,p*.88),1.);
      #include <colorspace_fragment>
      }` }));
  const hemi = new THREE.HemisphereLight('#ffe9d2', '#7a4a6a', 1.5), sun = new THREE.DirectionalLight('#fff1dc', 2.5), sunAt = new THREE.Vector3(-2.5, 5, 4);
  sun.position.copy(sunAt); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03; scene.add(hemi, sun, sun.target);
  const shadowSize = wide => { Object.assign(sun.shadow.camera, wide ? { left: -6, right: 6, top: 6, bottom: -6 } : { left: -2, right: 2, top: 3, bottom: -1.5 }); sun.shadow.camera.updateProjectionMatrix(); }; shadowSize(false);

  // canyon floor and rock towers
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, canyon = new THREE.Group(), towers = new THREE.Group(); scene.add(canyon); canyon.add(sky, towers);
  const groundMat = new THREE.MeshLambertMaterial({ color: '#c9683f' }), floor = new THREE.Mesh(new THREE.CircleGeometry(80, 72).rotateX(-Math.PI / 2), groundMat); floor.receiveShadow = true; towers.add(floor);
  const rockMat = new THREE.MeshLambertMaterial({ color: '#b5502f', flatShading: true }), rock = (r, h) => {
    const g = new THREE.CylinderGeometry(r * 0.72, r, h, 7, 5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.22 * Math.sin(p.getY(i) * 9 / h * 2 + r * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
    g.computeVertexNormals(); return new THREE.Mesh(g, rockMat);
  };
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd() * 0.15, d = 20 + rnd() * 22, h = 3 + rnd() * 9, r = rock(1.4 + rnd() * 2.6, h); r.position.set(Math.sin(a) * d, h / 2 - 0.2, Math.cos(a) * d); r.rotation.y = rnd() * 6; towers.add(r); }
  const chips = [];
  for (let i = 0; i < 34; i++) { const a = 1.2 + rnd() * 4.75, d = 0.9 + rnd() * 4.6, z = 0.03 + rnd() * 0.08, m = new THREE.Mesh(new THREE.DodecahedronGeometry(z), rockMat); m.position.set(Math.sin(a) * d, z * 0.4, Math.cos(a) * d); m.rotation.set(rnd() * 6, rnd() * 6, 0); m.castShadow = true; m.userData = { y: z * 0.4, h: 0.5 + rnd() * 1.6, v: 0.6 + rnd(), o: rnd() * 6 }; chips.push(m); canyon.add(m); }
  // catches the fighters' shadows on a duel ring
  const catcher = new THREE.Mesh(new THREE.CircleGeometry(9.6, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#1a1238', opacity: 0.38, depthWrite: false })); catcher.position.y = 0.03; catcher.receiveShadow = true; catcher.visible = false; scene.add(catcher);

  let dark = 0, clock = 0; const earth = [groundMat, rockMat].map(m => [m, m.color.clone(), m.color.clone().multiplyScalar(0.30)]), c1 = new THREE.Color().setRGB(1, 0.74, 0.42), c2 = new THREE.Color(), tone = new THREE.Color('#35e0e6');
  return {
    scene, sun, hemi, tone, catcher, shadowSize, get dark() { return dark; },
    // the canyon and its light. at: middle of the action, hero: position the loose rocks stay around, deep: 0 to 1 darkness
    dojo(dt, { at, hero, deep, fighting, camera }) {
      clock += dt; canyon.visible = true; catcher.visible = false; dark += (deep - dark) * (1 - Math.exp(-dt * 4)); const u = sky.material.uniforms; u.p.value = dark; u.tone.value.lerp(tone, 1 - Math.exp(-dt * 3)); c2.setRGB(0.10, 0.11, 0.20).lerp(u.tone.value, 0.16);
      scene.fog.near = 14; scene.fog.far = 60; scene.fog.color.lerpColors(c1, c2, dark); for (const [m, day, night] of earth) m.color.lerpColors(day, night, dark);
      hemi.color.set('#ffe9d2'); hemi.groundColor.set('#7a4a6a'); sun.color.set('#fff1dc'); hemi.intensity = 1.5 - 0.6 * dark; sun.intensity = 2.5 - 0.9 * dark;
      for (const c of chips) { const k = c.userData, p = c.position; p.y = k.y + dark * k.h * (0.8 + 0.2 * Math.sin(clock * k.v + k.o)); c.rotation.x += dt * dark * k.v; c.visible = !fighting || p.distanceToSquared(camera.position) > 14; if (!fighting) { if (p.x - hero.x > 6) p.x -= 12; if (p.x - hero.x < -6) p.x += 12; if (p.z - hero.z > 6) p.z -= 12; if (p.z - hero.z < -6) p.z += 12; } }
      if (fighting) towers.position.set(0, 0, 0); else towers.position.copy(at); sky.position.copy(at); sun.position.copy(at).add(sunAt); sun.target.position.copy(at);
    },
    // light for the open world, matched to the region
    outdoors(world, at, duel) {
      canyon.visible = false; catcher.visible = duel; scene.fog.near = 1e6; scene.fog.far = 2e6; hemi.color.copy(world.hemi.color); hemi.groundColor.copy(world.hemi.groundColor); hemi.intensity = 1.7; sun.color.copy(world.sun.color); sun.intensity = 2.6;
      sun.position.copy(at).addScaledVector(world.sunDir, 7); sun.target.position.copy(at);
    },
  };
}
