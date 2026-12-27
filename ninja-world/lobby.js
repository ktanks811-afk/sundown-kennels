// What stands behind the ninja on the home screen: Emberleaf Village, seen from a round stone lookout above its wall.
//   const lobby = makeLobby(scene);   lobby.ready: a promise, true once the pictures are in;   lobby.show(on);   lobby.step(dt, { at, dark, tone, calm, tall })
// The village is a picture of the real one, taken in the game's own world by tools/lobby (see there to take it again), so it costs one draw and no lag.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const AHEAD = Math.atan2(-0.42, -0.90) - 0.09, RISE = 0.05, R = 4.2;      // where the great tree stands, how much higher than eye level the picture sits, size of the lookout

// the paving, drawn once: flat stones with lighter edges, a little moss between them
function paving() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#6f7a55'; g.fillRect(0, 0, n, n);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) { const h = n / 4, w = n / 3, x = (i + (row % 2) / 2) * w, y = row * h, l = 72 + rnd() * 9, hue = 34 + rnd() * 8; for (const X of [x, x - n]) { g.fillStyle = `hsl(${hue} 22% ${l - 13}%)`; g.beginPath(); g.roundRect(X + 4, y + 4, w - 8, h - 8, 12); g.fill(); g.fillStyle = `hsl(${hue} 24% ${l}%)`; g.beginPath(); g.roundRect(X + 6, y + 5, w - 13, h - 15, 10); g.fill(); } }
  for (let i = 0; i < 500; i++) { g.fillStyle = rnd() < 0.5 ? '#ffffff12' : '#4a3a2a14'; g.beginPath(); g.arc(rnd() * n, rnd() * n, 1 + rnd() * 5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export function makeLobby(scene) {
  const group = new THREE.Group(); group.visible = false; scene.add(group); let failed = false;
  const U = { ahead: { value: null }, round: { value: null }, p: { value: 0 }, tone: { value: new THREE.Color('#35e0e6') } };
  const load = (key, url) => new THREE.TextureLoader().loadAsync(url).then(t => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; if (key === 'round') t.wrapS = THREE.RepeatWrapping; U[key].value = t; });
  const ready = Promise.all([load('ahead', 'art/lobby.jpg'), load('round', 'art/lobby-round.jpg')]).then(() => true, e => { console.error(e); failed = true; return false; });
  // both pictures are laid out by angle: the sharp one 52 degrees to each side of the tree and from -20 to 24, the other all the way round and from -40 to 40
  const view = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){vec4 w=modelMatrix*vec4(position,1.);d=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D ahead,round;uniform float p;uniform vec3 tone;varying vec3 d;void main(){vec3 n=normalize(d);float a=mod(atan(n.x,n.z)-(${AHEAD.toFixed(4)})+9.42478,6.28319)-3.14159,e=asin(clamp(n.y,-1.,1.))-(${RISE.toFixed(4)});a=-a;
      vec2 q=vec2(a/1.81514+.5,(e+.34907)/.76794),b=smoothstep(vec2(0.),vec2(.07),min(q,1.-q));
      float k=b.x*b.y;vec3 c=k<1.?textureLod(round,vec2(a/6.28319+.5,clamp((e+.69813)/1.39626,.002,.998)),0.).rgb:vec3(0.);if(k>0.)c=mix(c,textureLod(ahead,q,0.).rgb,k);c=mix(c,vec3(.10,.30,.14),smoothstep(-.62,-1.,e));c=mix(c,vec3(.10,.42,.62),smoothstep(.46,.68,e));      // over the picture: open sky, for the free cam
     
      // powering up turns the day into a storm in the colour of the player's element
      float l=dot(c,vec3(.3,.59,.11));gl_FragColor=vec4(mix(c,mix(vec3(l),c,.5)*vec3(.20,.21,.36)+tone*.10*(.3+l),p*.92),1.);}` })); view.renderOrder = 10; group.add(view);      // after everything solid, so that nothing is painted twice

  const map = paving(), deck = new THREE.Group(), mats = []; group.add(deck); const mat = o => { const m = new THREE.MeshLambertMaterial(o); mats.push([m, m.color.clone()]); return m; };
  const top = new THREE.CircleGeometry(R, 56).rotateX(-Math.PI / 2), P = top.attributes.position, uv = top.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 2.6, -P.getZ(i) / 2.6);
  const floor = new THREE.Mesh(top, mat({ map })), curb = new THREE.Mesh(new THREE.LatheGeometry([[R - 0.02, 0], [R + 0.02, 0.10], [R + 0.26, 0.10], [R + 0.30, 0.04], [R + 0.30, -0.32], [R + 0.10, -0.36], [R + 0.10, -5]].map(q => new THREE.Vector2(...q)), 56), mat({ color: '#b4483a' })); floor.receiveShadow = curb.receiveShadow = true; deck.add(floor, curb);
  // lanterns round the edge, like the ones along the village road; one that comes between the camera and the ninja is not drawn
  const LAMPS = 8, wood = mergeGeometries([new THREE.CylinderGeometry(0.035, 0.05, 1.15, 8).translate(0, 0.62, 0), new THREE.ConeGeometry(0.21, 0.13, 6).translate(0, 1.50, 0)]), lamps = Array.from({ length: LAMPS }, (_, i) => { const a = AHEAD + (i + 0.5) / LAMPS * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * (R + 0.12), 0, Math.cos(a) * (R + 0.12)); });
  const posts = [[wood, mat({ color: '#33262e' })], [new THREE.SphereGeometry(0.13, 14, 10).translate(0, 1.32, 0), new THREE.MeshBasicMaterial({ color: '#ffb45a', fog: false })]].map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, LAMPS); o.frustumCulled = false; deck.add(o); return o; }), spot = new THREE.Matrix4();

  // leaves of the great tree on the wind: one draw, moved on the graphics chip
  const N = 46, seeds = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) seeds[i] = Math.random(); const L = { t: { value: 0 }, tall: { value: 700 }, p: U.p }, leaves = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(seeds, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: L,
    vertexShader: 'uniform float t,tall;varying float a,h;varying vec2 r;void main(){vec3 s=position;float u=fract(s.y+t*(.035+.03*s.z)),w=s.z*40.+t*(1.+s.x);vec3 q=vec3((fract(s.x+t*.03+.04*sin(w))-.5)*13.,4.6-u*4.8,(fract(s.z*17.3)-.5)*11.);vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;a=smoothstep(0.,.1,u)*smoothstep(1.,.93,u)*smoothstep(1.6,3.,-v.z);h=s.x;r=vec2(cos(w*1.3),sin(w*1.3));gl_PointSize=(.10+.07*s.y)*tall*projectionMatrix[1][1]*.5/max(.5,-v.z);}',
    fragmentShader: 'uniform float p;varying float a,h;varying vec2 r;void main(){vec2 q=gl_PointCoord*2.-1.;q=vec2(q.x*r.x-q.y*r.y,q.x*r.y+q.y*r.x);float w=.42*(1.-q.x*q.x);if(abs(q.y)>w||abs(q.x)>.98)discard;vec3 c=mix(vec3(.36,.66,.20),vec3(1.,.74,.22),smoothstep(.25,.7,h));c*=q.y>0.?1.:.8;gl_FragColor=vec4(c*(1.-.6*p),a);}' })); leaves.frustumCulled = false; leaves.renderOrder = 4; group.add(leaves);

  const night = new THREE.Color('#4a4f7a');
  return {
    group, ready, textures: () => [U.ahead.value, U.round.value, map].filter(Boolean),
    // without its pictures there is no village: the canyon stays
    show(on) { return group.visible = on && !failed && !!U.ahead.value && !!U.round.value; },
    step(dt, { at, dark, tone, calm, tall, camera }) {
      view.position.copy(at); deck.position.set(at.x, 0, at.z); leaves.position.copy(deck.position); map.offset.set(at.x / 2.6, -at.z / 2.6);      // the lookout goes along with the ninja, its stones stay where they are
      U.p.value = dark; U.tone.value.copy(tone); for (const [m, c] of mats) m.color.copy(c).lerp(night, dark * 0.72); leaves.visible = !calm; L.t.value += dt * (1 + 2.5 * dark); L.tall.value = tall;
      let n = 0; const X = at.x - camera.position.x, Z = at.z - camera.position.z, far = Math.hypot(X, Z); for (const l of lamps) if (Math.hypot(l.x + X, l.z + Z) > far) { spot.setPosition(l); for (const o of posts) o.setMatrixAt(n, spot); n++; } for (const o of posts) { o.count = n; o.instanceMatrix.needsUpdate = true; }
    },
  };
}
