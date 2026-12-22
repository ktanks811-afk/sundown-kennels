// Many ninjas at once, cheaply: the clothes of the character creator with fewer triangles, drawn in one go for each cut of clothes.
// How the bones stand in every frame of the moves below is worked out once and kept in a texture, so the graphics chip does all the moving.
//   const F = makeFigures(ninja, looks, world, max)     ninja: a spare fighter to take the poses from; looks: what wardrobe.build() returned
//   F.length('Run')                                     seconds
//   F.begin(); F.put(style, position, quaternion, 'Run', seconds, colours, far); F.end();   every frame. colours: a Uint8Array(20) from inks(); far: with fewer triangles still
import * as THREE from 'three';
// name and number of frames; true: goes round and round
const CLIPS = { Idle: [8, true], Run: [12, true], Fly: [6, true], Guard: [5, true], PowerUp: [8, true], Jab: [6], Cross: [6], Hook: [6], Uppercut: [6], Roundhouse: [8], SpinKick: [10], Kick: [7], HurtA: [4], HurtB: [4], KnockDown: [8], KnockOut: [10], Backflip: [10], Shot: [5], Win_arms: [12], Win_laugh: [12], Win_kneel: [8] };
const SKIN = 8, HAIR = 13;

// the five colours of one figure: three of cloth, skin and hair, as bytes in linear light
const C = new THREE.Color();
export const inks = list => { const a = new Uint8Array(20); list.forEach((c, i) => { C.set(c); a[i * 4] = Math.round(C.r * 255); a[i * 4 + 1] = Math.round(C.g * 255); a[i * 4 + 2] = Math.round(C.b * 255); a[i * 4 + 3] = 255; }); return a; };

// Points close together become one. Different colours stay apart, so the edges of the clothes survive.
function thin(look, cell) {
  const at = new Map(), pos = [], nor = [], ji = [], jw = [], ink = [], tone = [], index = [];
  const take = (g, hair) => {
    const P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, Z = g.attributes.zone, K = g.attributes.color, S = g.attributes.shade, U = g.attributes.uv, to = new Uint32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const z = hair ? HAIR : Z.getX(i), size = hair || P.getY(i) > 1.5 ? cell * 0.7 : cell, key = `${Math.round(P.getX(i) / size)},${Math.round(P.getY(i) / size)},${Math.round(P.getZ(i) / size)},${z}`; let n = at.get(key);
      if (n === undefined) {
        n = pos.length / 3; at.set(key, n); pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); for (let k = 0; k < 4; k++) { ji.push(I.getComponent(i, k)); jw.push(W.getComponent(i, k)); }
        // which of the five colours, or -1 for one of its own
        ink.push(z < 3 ? z : z === SKIN ? 3 : z === HAIR ? 4 : -1); const s = hair ? 0.55 + 0.9 * (1 - U.getY(i)) : S.getX(i); if (z < 3 || z === SKIN || z === HAIR) tone.push(s, s, s); else tone.push(K.getX(i), K.getY(i), K.getZ(i));
      }
      to[i] = n;
    }
    const X = g.index; for (let i = 0; i < X.count; i += 3) { const a = to[X.getX(i)], b = to[X.getX(i + 1)], c = to[X.getX(i + 2)]; if (a !== b && b !== c && a !== c) index.push(a, b, c); }
  };
  take(look.suit, false); take(look.hair, true);
  const g = new THREE.InstancedBufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); f('position', pos, 3); f('normal', nor, 3); f('joint', ji, 4); f('hold', jw, 4); f('ink', ink, 1); f('tone', tone, 3); g.setIndex(index); return g;
}

export function makeFigures(ninja, looks, world, max = 48) {
  // ---------- every pose once
  const rows = {}; let n = 0; for (const k in CLIPS) { rows[k] = { row: n, n: CLIPS[k][0], loop: !!CLIPS[k][1], time: ninja.actions[k].getClip().duration }; n += CLIPS[k][0]; }
  ninja.dress(looks[0]); ninja.object.position.set(0, 0, 0); ninja.object.rotation.set(0, 0, 0); let skin = null; ninja.model.traverse(o => { if (o.isSkinnedMesh && o.visible) skin ||= o; });
  const B = skin.skeleton.bones, inv = skin.skeleton.boneInverses, w = B.length * 3, data = new Float32Array(w * n * 4), mixer = new THREE.AnimationMixer(ninja.model), M = new THREE.Matrix4(), rest = B.map(b => [b.position.clone(), b.quaternion.clone()]); ninja.mixer.stopAllAction();
  for (const k in rows) {
    const r = rows[k], act = mixer.clipAction(ninja.actions[k].getClip()); B.forEach((b, i) => { b.position.copy(rest[i][0]); b.quaternion.copy(rest[i][1]); }); act.setLoop(THREE.LoopRepeat).play();
    for (let f = 0; f < r.n; f++) { act.time = r.time * (r.loop ? f / r.n : Math.min(0.999, f / (r.n - 1))); mixer.update(0); ninja.object.updateMatrixWorld(true); B.forEach((b, i) => { const e = M.multiplyMatrices(b.matrixWorld, inv[i]).elements, o = ((r.row + f) * w + i * 3) * 4; for (let q = 0; q < 3; q++) for (let c = 0; c < 4; c++) data[o + q * 4 + c] = e[c * 4 + q]; }); }
    act.stop();
  }
  const bones = new THREE.DataTexture(data, w, n, THREE.RGBAFormat, THREE.FloatType); bones.needsUpdate = true;

  // ---------- one drawing for each cut of clothes
  const U = world.uniforms, mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { bones: { value: bones }, sunDir: U.sunDir, sunCol: U.sunCol, hor: U.hor, amb: U.amb, haze: U.haze },
    vertexShader: `precision highp sampler2D;uniform sampler2D bones;attribute vec4 joint,hold,turn;attribute vec3 spot,pose,tone;attribute float ink;attribute vec3 ink0,ink1,ink2,ink3,ink4;varying vec3 c,n,v;varying float d;
      mat4 bone(float j,float row){int x=int(j)*3,y=int(row);vec4 a=texelFetch(bones,ivec2(x,y),0),b=texelFetch(bones,ivec2(x+1,y),0),e=texelFetch(bones,ivec2(x+2,y),0);return mat4(a.x,b.x,e.x,0.,a.y,b.y,e.y,0.,a.z,b.z,e.z,0.,a.w,b.w,e.w,1.);}
      mat4 held(float row){return bone(joint.x,row)*hold.x+bone(joint.y,row)*hold.y+bone(joint.z,row)*hold.z+bone(joint.w,row)*hold.w;}
      vec3 spin(vec3 p){return p+2.*cross(turn.xyz,cross(turn.xyz,p)+turn.w*p);}
      void main(){mat4 m=held(pose.x)*(1.-pose.z)+held(pose.y)*pose.z;vec3 p=spin((m*vec4(position,1.)).xyz)+spot;n=spin(mat3(m)*normal);
        c=ink<-.5?tone:tone*(ink<.5?ink0:ink<1.5?ink1:ink<2.5?ink2:ink<3.5?ink3:ink4);v=cameraPosition-p;vec4 q=viewMatrix*vec4(p,1.);d=-q.z;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `uniform vec3 sunDir,sunCol,hor;uniform float amb,haze;varying vec3 c,n,v;varying float d;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float e=dot(N,normalize(v));
      vec3 k=c*(mix(vec3(.50,.47,.66),vec3(1.12)*sunCol,smoothstep(.02,.10,dot(N,sunDir)))*mix(.55,1.,amb));k=mix(vec3(.012,.010,.03),k,smoothstep(.10,.24,e));
      float f=d*haze;gl_FragColor=vec4(mix(k,hor,1.-exp(-f*f)),1.);
      #include <colorspace_fragment>
      }` });
  const group = new THREE.Group(), parts = [0.042, 0.085].flatMap(cell => looks.map(look => {
    const g = thin(look, cell), add = (name, k, bytes) => { const a = new THREE.InstancedBufferAttribute(bytes ? new Uint8Array(max * k) : new Float32Array(max * k), k, !!bytes); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    const p = { spot: add('spot', 3), turn: add('turn', 4), pose: add('pose', 3), ink: [0, 1, 2, 3, 4].map(i => add('ink' + i, 3, true)), n: 0, g }; g.instanceCount = 0; p.mesh = new THREE.Mesh(g, mat); p.mesh.frustumCulled = false; p.mesh.visible = false; group.add(p.mesh); return p;
  }));
  return {
    group, tris: parts.map(p => p.g.index.count / 3), length: k => rows[k]?.time || 1, has: k => !!rows[k], loops: k => rows[k]?.loop,
    begin() { for (const p of parts) p.n = 0; },
    put(style, at, q, clip, t, colours, far = false) {
      const p = parts[style + (far ? looks.length : 0)], i = p.n; if (i >= max) return; p.n++; const r = rows[clip] || rows.Idle; let f = t / r.time, a, b, m; if (r.loop) { f = (f - Math.floor(f)) * r.n; a = Math.floor(f) % r.n; m = f - Math.floor(f); b = (a + 1) % r.n; } else { f = Math.min(1, Math.max(0, f)) * (r.n - 1); a = Math.floor(f); m = f - a; b = Math.min(r.n - 1, a + 1); }
      p.spot.setXYZ(i, at.x, at.y, at.z); p.turn.setXYZW(i, q.x, q.y, q.z, q.w); p.pose.setXYZ(i, r.row + a, r.row + b, m); p.ink.forEach((k, j) => { k.array[i * 3] = colours[j * 4]; k.array[i * 3 + 1] = colours[j * 4 + 1]; k.array[i * 3 + 2] = colours[j * 4 + 2]; });
    },
    end() { for (const p of parts) { p.g.instanceCount = p.n; p.mesh.visible = p.n > 0; if (p.n) for (const a of [p.spot, p.turn, p.pose, ...p.ink]) a.needsUpdate = true; } },
  };
}
