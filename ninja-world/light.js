// Shadows, light in the water and the mirror of the sea in the open world.
//   LU, LIGHT                 the numbers and the shader code every prop, the land and the sea share. All of it is off (lK = 0) until there is a world
//   const light = makeLight({ renderer, scene, world, stage, base, hide });   light.quality = 3 to 0, as in gfx.js
//   light.before(camera, near)          every frame, before the world is drawn: brings the pictures below up to date
//   light.shadeAt(x, y, z)              0 to 1: how much sun somebody there gets (mountains, towers and trees; for fighters, who are lit as a whole)
//   light.cap(giant, on)                a rock tower or a great tree has fallen, or stands again
// Four pictures are kept, each drawn only when it has to be:
//   lMap    the whole land from above: sun behind the mountains, light in hollows, height, water. A few rows a frame, as the sun travels
//   cMap    trees, houses and towers near the camera as the sun sees them, drawn anew when the camera has moved on
//   aMap    the fighters as the sun sees them: the shadow map of the stage, laid over the land
//   mirror  the world upside down below the sea, small. Only while water is in sight
import * as THREE from 'three';
import { skyFrom, skyHome } from './gleam.js';
const V = () => new THREE.Vector3(), clamp = THREE.MathUtils.clamp, none = new THREE.DataTexture(new Uint8Array([255, 255, 0, 0]), 1, 1); none.needsUpdate = true;
const lone = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); Object.assign(lone, { compareFunction: THREE.LessEqualCompare, needsUpdate: true });      // a shader that asks for a shadow must always have one to look at
const thin = new THREE.Data3DTexture(new Uint8Array(2), 1, 1, 1); Object.assign(thin, { format: THREE.RGFormat, unpackAlignment: 1, needsUpdate: true });
export const LU = { cloudT: { value: thin }, cloudW: { value: new THREE.Vector3(0, 0, 0.44) }, cloudK: { value: 0 }, deepC: { value: new THREE.Color(0.010, 0.155, 0.30) }, time: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color('#fff') }, lMap: { value: none }, cMap: { value: lone }, aMap: { value: lone }, cMat: { value: new THREE.Matrix4() }, nMat: { value: new THREE.Matrix4() }, cS: { value: new THREE.Vector4() }, aS: { value: new THREE.Vector3() }, aMat: { value: new THREE.Matrix4() }, origin: { value: V() }, actor: { value: V() },
  // the two brightest lamps of the stage (lamps.js), where they are in the world: xyz and how far they reach
  lampP: { value: [0, 1].map(() => new THREE.Vector4()) }, lampC: { value: [0, 1].map(() => new THREE.Color(0)) },
  lK: { value: new THREE.Vector4() } };      // how much of cMap, aMap, lMap and the light in the water
export const NOISE = `float hs(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}
    float ns(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;
// where the clouds of vapor.js are, seen from above: 0 clear sky, 1 the middle of a big one. cloudW: how far the wind has carried them, and how much of the sky they cover
export const CLOUD_LOW = 900, CLOUD_TOP = 1620, COVER = `uniform highp sampler3D cloudT;uniform vec3 cloudW;
    float cover(vec2 p){p+=cloudW.xy;float a=textureLod(cloudT,vec3(p/11500.,.31),0.).r*.62+textureLod(cloudT,vec3(p.yx/4300.,.77),0.).r*.38;return smoothstep(1.-cloudW.z,1.22-cloudW.z,a+.12);}
    `;
export const LIGHT = COVER + `uniform float cloudK;uniform vec3 deepC;
    uniform sampler2D lMap;uniform highp sampler2DShadow cMap,aMap;uniform highp mat4 cMat,nMat,aMat;uniform vec4 cS;uniform vec3 aS;uniform vec4 lK;uniform vec3 origin,actor;uniform vec4 lampP[2];uniform vec3 lampC[2];
    // light of a lamp on the land and what stands on it: a quarter at twice the distance, and nothing at all where its reach ends. On the stage real lamps do it
    vec3 lampOn(vec3 w,vec3 n){vec3 s=vec3(0.);if(lK.z>0.&&origin.x==0.)for(int i=0;i<2;i++)if(lampP[i].w>0.){vec3 l=lampP[i].xyz-w;float d=dot(l,l),k=d/(lampP[i].w*lampP[i].w);if(k<1.){k=1.-k*k;s+=lampC[i]*k*k/(d+.6)*(.25+.75*max(dot(n,l)*inversesqrt(d+1e-4),0.));}}return s;}
    // water swallows light on its way down to a thing and up again to the eye: red first, then green, blue last (Beer-Lambert). The way is bent at the surface, as in real water
    vec3 deep(vec3 c,vec3 w,vec3 eye){if(w.y>-.02||lK.w<=0.)return c;float dep=-w.y;vec3 v=eye-w;float l=length(v),s=v.y/l,way=eye.y>0.?dep/sqrt(1.-(1.-s*s)*.565):l,down=dep/sqrt(1.-(1.-sunDir.y*sunDir.y)*.565);vec3 T=exp(-vec3(.235,.052,.034)*(way+.45*down));return c*T+deepC*(1.-T);}
    // a shadow is sharp where it touches the thing that throws it, and softer the farther away that thing is, as under a real sun.
    // q: the point as the sun sees it, m: how much of the picture one metre is (x, y) and one metre of depth (z). far: how wide the softest edge may get, dot_: one dot of the picture
    // first four wide looks: all light or all dark, and most of the ground is, needs no more. Then two that ask only for what stands farther off than 1.2 m and 5 m, which says how wide the edge is here
    float edge(highp sampler2DShadow t,vec3 q,vec3 m,float far,float dot_){vec2 a=vec2(.92,.38)*far*m.xy,b=vec2(-.38,.92)*far*m.xy;float s=texture(t,vec3(q.xy+a,q.z))+texture(t,vec3(q.xy-a,q.z))+texture(t,vec3(q.xy+b,q.z))+texture(t,vec3(q.xy-b,q.z));if(s<.01||s>3.99)return s*.25;
      float w=dot_*1.3,z1=q.z-1.2*m.z*far*2.5,z2=q.z-5.*m.z*far*2.5;float n1=texture(t,vec3(q.xy+a*.45,z1))+texture(t,vec3(q.xy-a*.45,z1)),n2=texture(t,vec3(q.xy+b*.6,z2))+texture(t,vec3(q.xy-b*.6,z2));w=max(w,far*m.x*(.42*(1.-n1*.5)+.50*(1.-n2*.5)));vec2 r=vec2(w,w*m.y/m.x);
      s=0.;for(int i=0;i<9;i++){float k=sqrt((float(i)+.5)/9.),h=float(i)*2.39996;s+=texture(t,vec3(q.xy+vec2(cos(h),sin(h))*k*r,q.z));}s/=9.;return s*s*(3.-2.*s);}
    // the two pictures of what stands near: the sharp one of the closest ground lies left, the wide one right
    float nearSun(vec3 w){vec3 q=(nMat*vec4(w+sunDir*.10,1.)).xyz;vec2 e=min(q.xy,1.-q.xy);float k=smoothstep(.02,.10,min(e.x,e.y))*step(q.z,1.),s=1.;if(k>0.)s=edge(cMap,vec3(q.x*.5,q.yz),vec3(cS.x*.5,cS.x,cS.z),.34,cS.w*.5);if(k>=1.)return s;
      q=(cMat*vec4(w+sunDir*.25,1.)).xyz;e=min(q.xy,1.-q.xy);float f=smoothstep(.01,.08,min(e.x,e.y));if(f<=0.||q.z>=1.)return k>0.?s:1.;return mix(mix(1.,edge(cMap,vec3(q.x*.5+.5,q.yz),vec3(cS.y*.5,cS.y,cS.z),.42,cS.w*.5),f),s,k);}
    vec4 landAt(vec3 w){return texture2D(lMap,w.xz/12288.+.5);}
    // how much sun reaches a point: 1 all of it. l: landAt, tall: for things that carry their own shadow in lMap
    float sunOn(vec3 w,vec4 l,bool tall){float s=1.;if(lK.z>0.&&!tall)s=mix(1.,l.r,lK.z*(1.-smoothstep(30.,90.,w.y-l.b*1480.+80.)));
      if(lK.x>0.)s=min(s,mix(1.,nearSun(w),lK.x));
      if(lK.y>0.){vec3 q=(aMat*vec4(w-actor+sunDir*.03,1.)).xyz;vec2 e=min(q.xy,1.-q.xy);if(min(e.x,e.y)>0.&&q.z>0.&&q.z<1.)s=min(s,mix(1.,edge(aMap,q,aS,.085,.0011),lK.y));}
      if(cloudK>0.&&w.y<900.){vec2 q=w.xz+sunDir.xz/max(sunDir.y,.22)*(1000.-w.y);s*=1.-.46*cloudK*smoothstep(.10,.55,cover(q));}
      return .10+.90*s;}
    // face: how much the surface looks at the sun. One that looks away is dark anyway, and needs no look at the shadows
    float sunOn(vec3 w,vec4 l,bool tall,float face){return face<-.03?.10+.90*mix(1.,l.r,lK.z):sunOn(w,l,tall);}
    // the net of light that waves throw on what lies under them
    float net(vec2 p){p*=.42;vec2 q=p+vec2(ns(p*.8+time*.30),ns(p.yx*.8-time*.26))*1.5;float a=abs(ns(q*1.15+time*.18)-.5),b=abs(ns(q*1.9-time*.22+7.)-.5);return smoothstep(.13,.0,a)*.75+smoothstep(.11,.0,b)*.55;}
    // w a point, up: how much its surface looks up. Under water the net lies on the ground, just over it the light comes back up and dances on walls
    float dance(vec3 w,float up,float wet,float d){if(lK.w<=0.||w.y>7.||d>420.)return 0.;float k=w.y<.2?exp(w.y*.16)*smoothstep(.4,-.8,w.y):(1.-up)*smoothstep(.0,.6,w.y)*smoothstep(7.,1.,w.y)*wet*.55;return k<.01?0.:k*lK.w*(1.-smoothstep(160.,420.,d))*mix(.35,net(w.xz+w.y*vec2(.8,.6)),1.-smoothstep(70.,240.,d));}`;

export function makeLight({ renderer, scene, world, stage, base, hide = [], small = false }) {
  const L = world.land, { N, HALF, CELL } = L, S = world.size, U = world.uniforms, tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const flat = new THREE.Camera(), page = new THREE.Scene(), sheet = new THREE.Mesh(tri, null); sheet.frustumCulled = false; page.add(sheet); let quality = 2, frame = 0;

  // ---------- the whole land from above. Towers and great trees stand in it as columns, so they throw long shadows as well
  const col = new Uint8Array(N * N), colTex = new THREE.DataTexture(col, N, N, THREE.RedFormat); colTex.unpackAlignment = 1; const wide = g => g.n === 'ancient' ? g.tall * 0.24 : g.r * 0.95, tops = new Map();
  const cap = (g, on) => { on ? tops.set(g.id, 0.16) : tops.delete(g.id); stamp(g); row = 0; }, stamp = g => {
    const r = wide(g), c = v => clamp(Math.floor((v + HALF) / CELL), 0, N - 1), h = clamp(g.tall * (tops.get(g.id) ?? 0.92) / 400 * 255, 1, 255), x0 = c(g.x - r), x1 = c(g.x + r), z0 = c(g.z - r), z1 = c(g.z + r);
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) if (Math.hypot((i + 0.5) * CELL - HALF - g.x, (j + 0.5) * CELL - HALF - g.z) < r + CELL * 0.3) col[j * N + i] = h; colTex.needsUpdate = true; };
  for (const g of L.giants) stamp(g);
  const lRT = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false }), ROWS = 16; let row = 0, wait = 0; const lSun = new THREE.Vector3(), bake = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { hMap: U.hMap, colMap: { value: colTex }, sun: { value: lSun } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;precision highp sampler2D;uniform sampler2D hMap,colMap;uniform vec3 sun;const float C=${CELL.toFixed(3)};
      float hg(ivec2 p){return texelFetch(hMap,clamp(p,ivec2(0),ivec2(${N - 1})),0).r;}float tw(ivec2 p){return texelFetch(colMap,clamp(p,ivec2(0),ivec2(${N - 1})),0).r*400.;}
      float hb(vec2 p,bool t){vec2 u=p-.5,i=floor(u),f=u-i;ivec2 c=ivec2(i);ivec2 x=ivec2(1,0),y=ivec2(0,1),z=ivec2(1);vec4 h=vec4(hg(c),hg(c+x),hg(c+y),hg(c+z));if(t)h+=vec4(tw(c),tw(c+x),tw(c+y),tw(c+z));return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
      void main(){vec2 p=gl_FragCoord.xy;float h=hb(p,false),l=length(sun.xz),t=sun.y/max(l,.001);vec2 dir=sun.xz/max(l,.001);
        // towards the sun in growing steps: how far does the ray clear everything, measured against how wide the sun's edge has spread by then
        float s=1.,d=14.;for(int i=0;i<30;i++){float top=h+3.+d*t;if(top>1500.)break;float o=hb(p+dir*d/C,true);s=min(s,(top-o)/(4.+d*.10)+.5);if(s<=0.)break;d*=1.19;}
        // hollows get less light from the sky than ridges, and so does the foot of a tower
        float o=0.;for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 e=vec2(cos(a),sin(a));for(int k=0;k<3;k++){float r=k==0?26.:k==1?70.:170.;vec2 q=p+e*r/C;float up=hb(q,false)+min(k==0?45.:0.,tw(ivec2(q)));vec2 q2=p-e*r/C;o+=clamp((up+hb(q2,false)-2.*h)/r-.03,0.,1.);}}
        gl_FragColor=vec4(smoothstep(0.,1.,s),exp(-o*.085),(h+80.)/1480.,smoothstep(3.,-3.,h));}` });
  const shine = all => {      // all: the whole map at once, else a few rows
    if (all) row = 0; if (row >= N) { if ((wait -= 1) > 0 && lSun.dot(world.sunDir) > 0.99999) return; row = 0; } if (!row) { lSun.copy(world.sunDir); lSun.y = Math.max(0.09, lSun.y); wait = 240; }
    const n = all ? N : N / ROWS; lRT.scissorTest = true; lRT.scissor.set(0, row, N, n); sheet.material = bake; renderer.setRenderTarget(lRT); renderer.render(page, flat); row += n;
  };
  lRT.texture.minFilter = THREE.LinearFilter;

  // ---------- what stands near the camera, as the sun sees it. Copies that share everything with the real things
  const SIZE = small ? 1536 : 2048, cRT = new THREE.WebGLRenderTarget(SIZE * 2, SIZE, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(SIZE * 2, SIZE, THREE.UnsignedIntType) }); Object.assign(cRT.depthTexture, { compareFunction: THREE.LessEqualCompare, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const box = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2400), cast = new THREE.Scene(), twins = new WeakMap(), at = V(), look = V(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); cast.matrixWorldAutoUpdate = false;
  const dark = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, vertexShader: `attribute float tint;varying float leaf;varying vec2 at;void main(){leaf=step(.9985,tint);vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif
      p=modelMatrix*p;at=(mat3(viewMatrix)*p.xyz).xy;gl_Position=projectionMatrix*viewMatrix*p;}`,
    // between leaves the sun comes through. The gaps are laid out across the light, not across the tree, so that front and back of a crown have them in the same places and real spots of light reach the ground
    fragmentShader: `varying float leaf;varying vec2 at;${NOISE}void main(){if(leaf>.99&&ns(at*1.05)*.62+ns(at*2.3+7.)*.38>.70)discard;gl_FragColor=vec4(1.);}` });
  // the plants near the camera on their own: all 700 m of them would be too much for the shadows and the mirror. They are only shown in the mirror
  const CAP = 700, few = new THREE.Group(), lite = {}; few.visible = false; scene.add(few); for (const n of L.plants.names) { const m = lite[n] = new THREE.InstancedMesh(L.thin[n] || L.small[n], L.plantMat, CAP); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3); m.frustumCulled = false; m.count = 0; few.add(m); }
  const gather = (x, z, r) => {
    const P = L.plants, c = P.cell; for (const n of P.names) lite[n].count = lite[n].userData.close = 0; if (P.at !== 'off') { const n = Math.ceil(r / c), a = Math.floor(x / c), b = Math.floor(z / c), sq = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= (n + 0.5) ** 2) sq.push([i * i + j * j, P.cache.get((a + i) * 4096 + b + j)]);
      sq.sort((p, q) => p[0] - q[0]); for (const [d, s] of sq) for (const k in s) { const m = lite[k], q = s[k].m.length / 16; if (m.count + q > CAP) continue; m.instanceMatrix.array.set(s[k].m, m.count * 16); m.instanceColor.array.set(s[k].c, m.count * 3); m.count += q; if (d < 8) m.userData.close = m.count; } }      // close: as many as can throw a shadow into the sharp picture, about 110 m round the middle
    for (const n of P.names) { const m = lite[n]; for (const [t, q] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { t.clearUpdateRanges(); t.addUpdateRange(0, m.count * q); t.needsUpdate = true; } }
  };
  const twin = o => { let t = twins.get(o); if (!t || t.geometry !== o.geometry) { if (o.isInstancedMesh) { t = new THREE.InstancedMesh(o.geometry, dark, 0); t.instanceMatrix = o.instanceMatrix; t.boundingSphere = o.boundingSphere; } else t = new THREE.Mesh(o.geometry, dark); t.matrixAutoUpdate = false; t.frustumCulled = o.frustumCulled; twins.set(o, t); } if (o.isInstancedMesh) t.count = o.count; t.matrixWorld.copy(o.matrixWorld); return t; };
  // of many copies only those whose shadow can fall into the picture are drawn: a list of their own for each of the two
  const lists = [new WeakMap(), new WeakMap()], inv = new THREE.Matrix4(), size1 = new WeakMap(), reachOf = g => { let r = size1.get(g); if (r === undefined) { g.computeBoundingSphere(); const s = g.boundingSphere; size1.set(g, r = s.center.length() + s.radius); } return r; }, sieve = (o, count, k, want) => {
    let t = lists[k].get(o); if (!t || t.geometry !== o.geometry || t.instanceMatrix.count < count) { t?.dispose(); t = new THREE.InstancedMesh(o.geometry, dark, o.instanceMatrix.count); t.matrixAutoUpdate = false; t.frustumCulled = false; lists[k].set(o, t); } t.matrixWorld.copy(o.matrixWorld);
    const r = reachOf(o.geometry);
    const A = o.instanceMatrix.array, B = t.instanceMatrix.array, e = inv.multiplyMatrices(box.matrixWorldInverse, o.matrixWorld).elements; let n = 0;
    for (let i = 0; i < count * 16; i += 16) { const x = A[i + 12], y = A[i + 13], z = A[i + 14], q = want + r * Math.hypot(A[i + 4], A[i + 5], A[i + 6]); if (!A[i + 5] || Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) > q || Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) > q) continue; for (let c = 0; c < 16; c++) B[n * 16 + c] = A[i + c]; n++; }
    if (n) { t.instanceMatrix.clearUpdateRanges(); t.instanceMatrix.addUpdateRange(0, n * 16); t.instanceMatrix.needsUpdate = true; } t.count = n; return n ? t : null;
  };
  const skip = new Set([...L.plants.all, ...L.far.all, ...L.grass.all, few]);
  // two pictures side by side: 0 the closest 32 m, four times as sharp, 1 as far as 120 m, or 240 m from high up
  const views = [0, 1].map(k => ({ half: 0, last: 0, was: V(), lit: V(), high: 0, seen: null, print: 0, look: 0, k })); let drawn = 0;
  // Shadow caching. What can throw a shadow is looked up once a second, not for every picture. And a picture is only drawn again when the camera has gone on, the sun has turned, or something in it has changed: `print` is a sum over all that could
  let known = [], asked = -1e9; const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, throwers = now => { if (now - asked < 1000) return known; asked = now; known = []; scene.traverse(o => { if (o.isMesh && o.material.userData?.prop && !o.userData.far && !skip.has(o)) known.push(o); }); return known; };
  // only what is near enough to throw a shadow into the picture counts: far away there is always something that turns or floats. Of many copies it is where they are that counts, not in which order they are listed
  const mark = (now, v, want) => { let h = 7; for (const o of throwers(now)) { if (!shown(o)) continue; const e = o.matrixWorld.elements; if (!o.isInstancedMesh) { if (Math.hypot(e[12] - v.was.x, e[14] - v.was.z) > want * 1.6 + reachOf(o.geometry)) continue; h += (Math.round((e[12] + e[13] * 3 + e[14] * 7 + e[0] * 11 + e[2] * 13 + e[5] * 17) * 8) % 1e6) * (1 + o.id % 89); }
    else if (o.count > 60) h += (o.count * 97 + o.instanceMatrix.version) * (1 + o.id % 89); else for (let A = o.instanceMatrix.array, r = want * 1.6 + reachOf(o.geometry), i = 0; i < o.count * 16; i += 16) if (A[i + 5] && Math.hypot(A[i + 12] + e[12] - v.was.x, A[i + 14] + e[14] - v.was.z) < r + 20 * A[i + 5]) h += Math.round(A[i + 12] * 8 + A[i + 14] * 56 + A[i + 5] * 1000) % 1e6; } return h; };
  const fill = (k, want, now) => { cast.clear(); for (const o of throwers(now)) { if (!shown(o)) continue; const t = o.isInstancedMesh && o.count > 6 ? sieve(o, o.count, k, want) : twin(o); if (t) cast.add(t); } for (const n in lite) { const m = lite[n], c = k ? m.count : m.userData.close, t = c && sieve(m, c, k, want); if (t) cast.add(t); } };
  const take = (v, camera, now, want, ahead) => {
    const p = camera.position; camera.getWorldDirection(look); look.y = 0; look.normalize(); at.copy(p).addScaledVector(look, want * ahead); const moved = Math.hypot(at.x - v.was.x, at.z - v.was.z) > want * 0.22 || Math.abs(p.y - v.high) > want * 0.5, turned = v.lit.dot(world.sunDir) < 0.99996, grown = v.seen !== L.plants.at || L.plants.dirty;
    if (want === v.half && now - v.last < (v.k ? 90 : 140)) return false; if (want === v.half && !moved && !turned && !grown) { if (now - v.look < (quality > 1 ? 350 : 1200)) return false; v.look = now; if (mark(now, v, want) === v.print) return false; } v.last = v.look = now; drawn++; v.half = want; v.was.copy(at); v.print = mark(now, v, want); v.high = p.y; v.lit.copy(world.sunDir); v.seen = L.plants.at;
    at.y = Math.max(0, world.heightAt(at.x, at.z)); box.left = box.bottom = -want; box.right = box.top = want; box.updateProjectionMatrix(); look.copy(v.lit); look.y = Math.max(0.14, look.y); look.normalize(); box.position.set(0, 0, 0); box.lookAt(-look.x, -look.y, -look.z); box.updateMatrixWorld();
    // steps of whole dots, so that edges do not crawl while one walks
    const t = want * 2 / SIZE; at.applyQuaternion(box.quaternion.clone().invert()); at.x = Math.round(at.x / t) * t; at.y = Math.round(at.y / t) * t; at.z += 1200; at.applyQuaternion(box.quaternion); box.position.copy(at); box.updateMatrixWorld();
    if (v.k) gather(v.was.x, v.was.z, want * 1.5); fill(v.k, want, now); cRT.scissorTest = true; cRT.scissor.set(v.k * SIZE, 0, SIZE, SIZE); cRT.viewport.set(v.k * SIZE, 0, SIZE, SIZE); renderer.setRenderTarget(cRT); renderer.render(cast, box);
    (v.k ? U.cMat : U.nMat).value.copy(BIAS).multiply(box.projectionMatrix).multiply(box.matrixWorldInverse); U.cS.value[v.k ? 'y' : 'x'] = 1 / (want * 2); return true;
  };
  const casters = (camera, now) => {
    const p = camera.position, up = Math.max(0, p.y - Math.max(0, world.heightAt(p.x, p.z))); if (up > 900) { U.lK.value.x = 0; return; }
    const wide = take(views[1], camera, now, 120 * 2 ** clamp(Math.round(Math.log2(1 + up / 110)), 0, 1), 0.55); U.cS.value.z = 1 / (box.far - box.near); U.cS.value.w = 1 / SIZE; U.cMap.value = cRT.depthTexture; U.lK.value.x = 1;
    // the sharp one not in the same frame as the wide one, and not at all where nobody could tell
    if (quality < 2 || up > 45) { if (views[0].half) { views[0].half = 0; U.nMat.value.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); } } else if (!wide) take(views[0], camera, now, 32, 0.25);
  };

  // ---------- the mirror: seen from below the sea, cut off at its surface
  const mRT = new THREE.WebGLRenderTarget(16, 16, { internalFormat: 'RGBA8', colorSpace: THREE.SRGBColorSpace }); mRT.isXRRenderTarget = true;      // colours as on the screen, not as light
  const eye = new THREE.PerspectiveCamera(), eye2 = new THREE.PerspectiveCamera(), size = new THREE.Vector2(), plane = new THREE.Plane(), cut = new THREE.Vector4(), Q = new THREE.Vector4(), FLIP = new THREE.Matrix4().makeScale(1, -1, 1), X2 = new THREE.Matrix4().makeScale(1, -1, 1);
  const reflect = (camera, near) => {
    const on = quality > 0 && world.wet && camera.position.y > 0.05 && camera.position.y < 1200; U.mirK.value = on ? 1 : 0; if (!on) return; if (quality < 2 && frame % 3 || small && quality < 3 && frame % 2) { if (mRT.used) return; } mRT.used = true;
    renderer.getDrawingBufferSize(size); const h = Math.min([0, 260, 420, 560][quality], Math.round(size.y * 0.5)), w = Math.round(h * size.x / size.y); if (mRT.width !== w || mRT.height !== h) mRT.setSize(w, h);
    // turned over twice, by the sea and by the picture itself, so that every face still turns the same way round
    camera.updateMatrixWorld(); eye.matrixWorld.copy(FLIP).multiply(camera.matrixWorld).multiply(X2); eye.matrixWorld.decompose(eye.position, eye.quaternion, eye.scale); eye.updateMatrixWorld(); eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrix.elements[9] *= -1;
    U.mirM.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    // the near side of the picture is laid along the sea (Lengyel, oblique near plane)
    plane.setComponents(0, 1, 0, 0.25).applyMatrix4(eye.matrixWorldInverse); cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = eye.projectionMatrix.elements; Q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cut.multiplyScalar(2 / cut.dot(Q)); e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const gone = [...hide, world.sea, ...skip].filter(o => o !== few && o.visible); for (const o of gone) o.visible = false; few.visible = true; world.mirrored(eye, true); renderer.setRenderTarget(mRT); renderer.render(scene, eye);
    if (camera.position.y < 90 && stage.sun.shadow.map) { eye2.projectionMatrix.copy(eye.projectionMatrix); eye2.projectionMatrixInverse.copy(eye.projectionMatrixInverse); eye2.position.copy(eye.position).sub(base); eye2.quaternion.copy(eye.quaternion); eye2.updateMatrixWorld(); renderer.autoClear = false; LU.origin.value.copy(base); renderer.render(stage.scene, eye2); LU.origin.value.set(0, 0, 0); renderer.autoClear = true; }
    world.mirrored(eye, false); few.visible = false; for (const o of gone) o.visible = true;
  };
  U.mirror.value = mRT.texture;
  // a phone can take the graphics away and give them back empty
  renderer.domElement.addEventListener('webglcontextrestored', () => { done = false; for (const v of views) v.half = 0; mRT.used = false; });

  const a = V(), b = V(); let done = false;
  return {
    get quality() { return quality; }, set quality(q) { quality = q; }, indoors: false, cap, targets: { lRT, cRT, mRT }, debug: () => ({ half: views[1].half, near: views[0].half, few: Object.fromEntries(Object.entries(lite).map(([n, m]) => [n, m.count])), casters: cast.children.length, drawn, wet: world.wet, row }),
    before(camera) {
      skyFrom(world); const wa = U.amb.value, wn = U.night.value; LU.deepC.value.setRGB(0.010, 0.155 - 0.06 * wn, 0.30 - 0.06 * wn).multiplyScalar(wa);
      const back = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; frame++; const k = U.lK.value; shine(!done); done = true; U.lMap.value = lRT.texture; k.set(U.cMap.value === lone ? 0 : 1, 0, 1, quality ? 1 : 0); if (quality) casters(camera, performance.now()); else { k.x = 0; for (const v of views) v.half = 0; }      // smooth: no shadows of trees and houses, no light net in the water
      if (this.indoors) k.x = 0;      // under a roof the lamps do what the sun did
      // the fighters' shadow is the one of the frame before: it hangs on the stage, so it does not trail behind
      const s = stage.sun.shadow; if (s.map?.depthTexture) { U.aMap.value = s.map.depthTexture; U.aMat.value.copy(s.matrix); const c = s.camera; U.aS.value.set(1 / (c.right - c.left), 1 / (c.top - c.bottom), 1 / (c.far - c.near)); k.y = 1; } LU.origin.value.set(0, 0, 0); U.actor.value.copy(base); reflect(camera); renderer.shadowMap.autoUpdate = auto; renderer.setRenderTarget(back);
    },
    // the stage stands at its own origin: tell the shaders where that is in the world. off: the world is done, and nothing of it reaches the dojo
    onStage() { LU.origin.value.copy(base); }, off() { LU.origin.value.set(0, 0, 0); U.lK.value.set(0, 0, 0, 0); LU.cloudK.value = 0; skyHome(); },
    shadeAt(x, y, z) {
      const d = world.sunDir, l = Math.hypot(d.x, d.z) || 1e-3, t = Math.max(0.09, d.y) / l; let s = 1; for (let r = 16; r < 2200 && s > 0; r *= 1.3) { const X = x + d.x / l * r, Z = z + d.z / l * r, top = y + 1.5 + r * t; if (top > 1450) break; const i = clamp(Math.floor((X + HALF) / CELL), 0, N - 1), j = clamp(Math.floor((Z + HALF) / CELL), 0, N - 1); s = Math.min(s, (top - L.H[j * N + i] - (r > 40 ? col[j * N + i] / 255 * 400 : 0)) / (4 + r * 0.1) + 0.5); }
      if (s > 0.1 && L.plants.at !== 'off') { a.set(d.x, Math.max(0.14, d.y), d.z).normalize(); const c = 48, i0 = Math.floor(x / c), j0 = Math.floor(z / c); for (let i = i0 - 1; i < i0 + 2; i++) for (let j = j0 - 1; j < j0 + 2; j++) for (const [n, h, r] of [['round', 8.2, 3.6], ['pine', 7, 2.4], ['firn', 7, 2.4], ['palm', 9.6, 2.6]]) { const m = L.plants.cache.get(i * 4096 + j)?.[n]?.m; if (!m) continue; for (let q = 0; q < m.length; q += 16) { const k = m[q + 5]; if (!k) continue; b.set(m[q + 12] - x, m[q + 13] + h * k - y - 1.2, m[q + 14] - z); const u = b.dot(a); if (u < 0) continue; const f = Math.sqrt(Math.max(0, b.lengthSq() - u * u)) / (r * k); if (f < 1.15) s = Math.min(s, clamp((f - 0.8) / 0.35, 0, 1)); } } }
      return clamp(s, 0, 1);
    },
  };
}
