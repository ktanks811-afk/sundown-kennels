// Smoke with a body: every puff is a ball of thin and thick places that the eye looks through step by step (volumetric smoke), lit by the sun and darker where the light has to pass through more of it.
//   Nothing has to be called for it: every material made by smoke() in cutout.js ends up here while the lens is on. The puffs leave themselves out of the picture and are kept in a list,
//   and once everything solid is drawn, lens.js calls   plume.draw(camera, steps)   which paints them into a small picture of their own. That small picture is why it costs so little.
//   PLUME, blend in lens.js     lays the small picture over the large one, along the edges of what stands in front
//   AIR                         the light smoke stands in: explore.js sets it every frame, home() puts back that of the dojo
// Because it knows how far away everything is, smoke no longer cuts a hard line where it meets the ground, a wall or a fighter: it closes round them.
import * as THREE from 'three';
export const AIR = { sun: { value: new THREE.Vector3(-0.35, 0.8, 0.45).normalize() }, sunC: { value: new THREE.Color('#ffffff') }, amb: { value: 1 }, hor: { value: new THREE.Color('#ffffff') }, haze: { value: 0 }, time: { value: 0 }, wind: { value: new THREE.Vector2(0.05, 0.02) } };
const DAY = AIR.sun.value.clone(); export const home = () => { AIR.sun.value.copy(DAY); AIR.sunC.value.set('#ffffff'); AIR.amb.value = 1; AIR.haze.value = 0; };
export const catcher = { on: false, list: [], target: null };

// a block of billows that repeats in all three directions. Red: round heaps, large ones with smaller ones on them. Green: fine wisps
let block = null; const billow = () => block ||= (() => {
  const N = 32, d = new Uint8Array(N * N * N * 2), cell = (n, seed) => { const P = new Float32Array(n * n * n * 3); let a = seed; for (let i = 0; i < P.length; i++) { a = (a * 1664525 + 1013904223) >>> 0; P[i] = a / 4294967296; }
    return (x, y, z) => { x *= n; y *= n; z *= n; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let q = -1; q < 2; q++) { const o = (((k + c + n) % n * n + (j + b + n) % n) * n + (i + q + n) % n) * 3, X = i + q + P[o] - x, Y = j + b + P[o + 1] - y, Z = k + c + P[o + 2] - z, l = X * X + Y * Y + Z * Z; if (l < m) m = l; } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const A = cell(3, 7), B = cell(6, 19), C = cell(11, 41); let o = 0; for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, z = k / N, b = B(x, y, z), c = C(x, y, z); d[o++] = Math.min(255, (A(x, y, z) * 0.62 + b * 0.38) * 300); d[o++] = Math.min(255, (b * 0.45 + c * 0.55) * 300); }
  const t = new THREE.Data3DTexture(d, N, N, N); Object.assign(t, { format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, unpackAlignment: 1, needsUpdate: true }); return t;
})();

const SHARED = { bT: { get value() { return billow(); }, set value(v) {} }, dMap: { value: null }, Q: { value: new THREE.Vector2() }, turn: { value: new THREE.Matrix3() }, px: { value: new THREE.Vector2() }, steps: { value: 6 }, ...AIR };
const VERT = `uniform float size;varying vec3 vP,vC,vInk;varying float vR,vH,vNear;void main(){mat4 pm=modelMatrix;vInk=vec3(1.);
  #ifdef USE_INSTANCING
  pm=modelMatrix*instanceMatrix;vH=fract(sin(float(gl_InstanceID)*12.9898+4.1)*43758.5453);
  #else
  vH=fract(sin(dot(modelMatrix[3].xyz,vec3(.013,.017,.011)))*437.5);
  #endif
  #ifdef USE_INSTANCING_COLOR
  vInk=instanceColor;
  #endif
  vR=length(pm[0].xyz)*size;vC=(viewMatrix*vec4(pm[3].xyz,1.)).xyz;float l=length(vC);vNear=.94*smoothstep(1.7,7.,l/max(vR,1e-4));if(vR<1e-3||vC.z>-.05){gl_Position=vec4(2.,2.,2.,1.);return;}
  vP=vC+vec3(position.xy*2./size0(),0.)*vR*1.38;gl_Position=projectionMatrix*vec4(vP,1.);}`;
const FRAG = `precision highp float;precision highp sampler3D;uniform sampler3D bT;uniform sampler2D dMap;uniform vec2 Q,px,wind;uniform mat3 turn;uniform vec3 ink,sun,sunC,hor,fogC;uniform vec2 fogR;uniform float opacity,amb,haze,time;uniform int steps;varying vec3 vP,vC,vInk;varying float vR,vH,vNear;
  float gone;vec3 move_;
  float thick(vec3 q){float r=dot(q,q);if(r>1.56)return 0.;vec2 a=textureLod(bT,q*.33+move_,0.).rg,b=textureLod(bT,q*.92+move_.zxy*1.7+a.r*.07,0.).rg;
    // round billows eat their way in from the rim, so no two puffs have the same outline and none is a ball
    float s=1.-r*.64,n=a.r*.62+b.r*.24+b.g*.14;return smoothstep(0.,.20,s-.98+n*1.02-gone)*smoothstep(1.56,1.25,r);}
  void main(){vec3 rd=normalize(vP);float b=dot(rd,vC),c=dot(vC,vC)-vR*vR*1.56,h=b*b-c;if(h<=0.)discard;h=sqrt(h);float far_=Q.y/(textureLod(dMap,gl_FragCoord.xy*px,0.).r*2.-1.+Q.x)/-rd.z,t0=max(b-h,.0),t1=min(b+h,far_);if(t1<=t0)discard;
    gone=(1.-clamp(opacity*1.5,0.,1.))*.42;move_=vec3(vH*7.13,vH*3.7,vH*5.3)+vec3(wind.x,-.045,wind.y)*(time+vH*40.);
    float n=float(steps),dt=(t1-t0)/n,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.;vec3 S=vec3(0.),base=ink*vInk,L=sun;float k=5.2/vR;
    for(int i=0;i<steps;i++){vec3 q=turn*(rd*(t0+(float(i)+j)*dt)-vC)/vR;float d=thick(q);if(d<.01)continue;
      // how much smoke lies between here and the sun: one look a little way towards it, and the round shape of the puff
      float s=thick(q+L*.30),lit=exp(-s*1.5)*(.62+.38*smoothstep(-.8,.7,dot(q,L)));lit=mix(lit,smoothstep(.34,.52,lit),.55);
      vec3 col=base*(mix(vec3(.60,.58,.70),vec3(.74,.75,.82),q.y*.5+.5)+sunC*lit*.44);float a=1.-exp(-d*dt*k);S+=T*a*col;T*=1.-a;if(T<.03)break;}
    float A=1.-T;if(A<.004)discard;S/=A;S*=mix(.42,1.,amb);float D=length(vC),f=D*haze;S=mix(S,hor,1.-exp(-f*f));S=mix(S,fogC,smoothstep(fogR.x,fogR.y,-vC.z));A*=min(1.,opacity*1.35)*vNear;
    S=mix(S,.8+.2*(1.-1./(1.+max(S-.8,0.)/.2)),step(.8,S));gl_FragColor=vec4(sRGBTransferOETF(vec4(S,1.)).rgb,A);}`;
const NO = new THREE.Color(), twins = new WeakMap(), twin = m => { let t = twins.get(m); if (!t) twins.set(m, t = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { ...SHARED, size: { value: 1 }, half_: { value: 1 }, ink: { value: m.color }, opacity: { value: 1 }, fogC: { value: NO }, fogR: { value: new THREE.Vector2(1e8, 2e8) } }, vertexShader: 'uniform float half_;float size0(){return half_*2.;}\n' + VERT, fragmentShader: FRAG })); return t; };

// called by a smoke material right before it would be drawn: while the lens looks, remember it and draw nothing
export const caught = (renderer, scene, camera, geometry, object) => {
  const hold = catcher.on && renderer.getRenderTarget() === catcher.target; geometry.drawRange.count = hold ? 0 : Infinity; if (hold) catcher.list.push(object, camera, scene.fog);
};
// most of the time a set of puffs waits with all of them shrunk to nothing: then there is no smoke to pay for
const seen = o => { if (o.material.opacity < 0.004) return false; if (!o.isInstancedMesh) return true; const a = o.instanceMatrix.array; for (let i = 0, n = o.count * 16; i < n; i += 16) if (a[i] || a[i + 1] || a[i + 2]) return true; return false; };
export function makePlume(renderer) {
  const page = new THREE.Scene(); page.matrixWorldAutoUpdate = false; const clear = new THREE.Color(0), was = new THREE.Color();
  return {
    get waiting() { return catcher.list.length > 0; },
    // depth: how far everything is. into: the small picture. Gives back whether there was any smoke
    draw(into, depth, Q, steps) {
      const L = catcher.list; { let n = 0; for (let i = 0; i < L.length; i += 3) if (seen(L[i])) { L[n++] = L[i]; L[n++] = L[i + 1]; L[n++] = L[i + 2]; } else L[i].geometry.drawRange.count = Infinity; L.length = n; } if (!L.length) return false; SHARED.dMap.value = depth; SHARED.Q.value.copy(Q); SHARED.steps.value = steps; SHARED.px.value.set(1 / into.width, 1 / into.height); renderer.getClearColor(was); const wa = renderer.getClearAlpha(); renderer.setRenderTarget(into); renderer.setClearColor(clear, 0); renderer.clear();
      for (let i = 0; i < L.length;) {
        const cam = L[i + 1], own = [], mats = []; for (; i < L.length && L[i + 1] === cam; i += 3) { const o = L[i], m = o.material, t = twin(m), u = t.uniforms, g = o.geometry, w = g.parameters?.width || 2.5; g.drawRange.count = Infinity; u.opacity.value = m.opacity; u.half_.value = w / 2; u.size.value = w / 2.5; const f = m.fog && L[i + 2]; if (f && f.isFog) { u.fogC.value = f.color; u.fogR.value.set(f.near, f.far); } else u.fogR.value.set(1e8, 2e8); own.push(o); mats.push(m); o.material = t; }
        SHARED.turn.value.setFromMatrix4(cam.matrixWorld); page.children = own; renderer.render(page, cam); page.children = []; own.forEach((o, k) => { o.material = mats[k]; });
      }
      L.length = 0; renderer.setClearColor(was, wa); return true;
    },
    // the first puff in the middle of a fight must not wait for its shader
    warm(into, depth) { const geo = new THREE.PlaneGeometry(2.5, 2.5), M = new THREE.Matrix4(), cam = new THREE.PerspectiveCamera(), m = new THREE.MeshBasicMaterial({ fog: false }), A = new THREE.Mesh(geo, m), B = new THREE.InstancedMesh(geo, m, 1), C = new THREE.InstancedMesh(geo, m, 1); C.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); for (const o of [A, B, C]) { o.position.set(0, 0, -9); o.updateMatrixWorld(); o.setMatrixAt?.(0, M); o.frustumCulled = false; catcher.list.push(o, cam, null); } cam.updateMatrixWorld(); this.draw(into, depth, new THREE.Vector2(-1, -0.2), 1); },
  };
}
// in the last step of lens.js: the four nearest dots of the small picture, those at the same distance count most
export const PLUME = `uniform sampler2D sMap;uniform float sK;
  vec4 smokeAt(vec2 v,float z){if(texture2D(sMap,v).a<=0.)return vec4(0.);vec2 s=vec2(textureSize(sMap,0)),u=v*s-.5,f=fract(u),i=floor(u);vec4 o=vec4(0.);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 c=clamp(i+vec2(x,y),vec2(0.),s-1.);float b=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y),q=far((c+.5)/s);b*=1./(.02+abs(q-z)/z);b+=1e-4;o+=texelFetch(sMap,ivec2(c),0)*b;w+=b;}return o/w;}`;
