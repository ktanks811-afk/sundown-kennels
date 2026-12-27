// The clouds: real volumes of vapour, looked through step by step (raymarched), that one can fly through, that hide mountains and throw shadows on the land.
//   const vapor = makeVapor({ renderer, world, small });   vapor.quality = 3 to 0, see gfx.js (0: the old round clouds of world.js)
//   vapor.before(camera)     every frame, before the world is drawn: a small picture of all clouds. A sheet in world.group then lays it over the world
//   CLOUDS                   the shader code that says where a cloud is; light.js uses its cover() for the shadows
// The small picture holds no colours: red is how much sun gets there, green how thick it is, blue how high up in the cloud, alpha how far away. So it can be this small and still look clean.
import * as THREE from 'three';
import { LU, COVER, CLOUD_LOW as LO, CLOUD_TOP as HI } from './light.js';

// 48 x 48 x 48 of noise that repeats on every side: red puffs, green small curls
const N = 48; export function puffs() {
  const seed = n => { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const cells = (g, s) => { const r = seed(s), p = Float32Array.from({ length: g * g * g * 3 }, r), out = new Float32Array(N * N * N), q = g / N;
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { const X = x * q, Y = y * q, Z = z * q, a = X | 0, b = Y | 0, c = Z | 0; let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const n = (((c + k + g) % g) * g * g + ((b + j + g) % g) * g + (a + i + g) % g) * 3, dx = a + i + p[n] - X, dy = b + j + p[n + 1] - Y, dz = c + k + p[n + 2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } out[o] = 1 - Math.min(1, Math.sqrt(m)); } return out; };
  const a = cells(4, 11), b = cells(8, 23), c = cells(16, 37), d = new Uint8Array(N * N * N * 2); for (let i = 0; i < a.length; i++) { d[i * 2] = 255 * Math.min(1, Math.max(0, (a[i] * 0.625 + b[i] * 0.27 + c[i] * 0.105 - 0.18) / 0.62)); d[i * 2 + 1] = 255 * Math.min(1, Math.max(0, (b[i] * 0.55 + c[i] * 0.45 - 0.15) / 0.65)); }
  const t = new THREE.Data3DTexture(d, N, N, N); Object.assign(t, { format: THREE.RGFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true }); return t;
}
const FAR = 15000;

export function makeVapor({ renderer, world, small = false }) {
  const U = world.uniforms, S = world.size; LU.cloudT.value = puffs(); let quality = 2;
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), u = { ...LU, hMap: U.hMap, eyeAt: { value: new THREE.Vector3() }, ax: { value: new THREE.Vector3() }, ay: { value: new THREE.Vector3() }, az: { value: new THREE.Vector3() }, P: { value: new THREE.Vector4() }, Q: { value: new THREE.Vector2() }, steps: { value: 30 }, rich: { value: 1 }, tMap: { value: rt.texture }, px: { value: new THREE.Vector2() }, hor: U.hor, mid: U.mid, amb: U.amb, night: U.night, haze: U.haze };
  const VERT = 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}', RAY = 'uniform vec3 eyeAt,ax,ay,az;uniform vec4 P;varying vec2 v;vec3 ray(){vec2 q=(v+P.zw)/P.xy;return ax*q.x+ay*q.y-az;}';
  const march = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: VERT, fragmentShader: `precision highp float;precision highp sampler2D;precision highp sampler3D;uniform float time;uniform vec3 sunDir;uniform float steps,rich;uniform sampler2D hMap;${COVER}${RAY}
      float dens(vec3 p,bool fine){float h=(p.y-${LO.toFixed(1)})/${(HI - LO).toFixed(1)};if(h<0.||h>1.)return 0.;float c=cover(p.xz);if(c<.02)return 0.;
        float kind=smoothstep(.30,.62,textureLod(cloudT,vec3(p.zx/21000.+.4,.12),0.).r);      // some of the sky has flat fields of cloud, some has towers
        vec3 q=p+vec3(time*6.,-time*1.5,time*2.);float n=texture(cloudT,q/vec3(1750.,1250.,1750.)).r,top=mix(.16,.34,kind)+mix(.42,.86,kind)*c;float d=c*1.25*smoothstep(0.,mix(.10,.035,kind),h)*smoothstep(top,top*.35,h)-(1.-n)*.62;if(d<=0.)return 0.;
        // the edge is eaten away by smaller and smaller puffs: torn wisps below, round heads on top. The finest only close by
        if(fine){float e=texture(cloudT,q/vec3(330.,260.,330.)).g;e=mix(e,1.-e,smoothstep(.30,.05,h)*.7);if(rich>.5)e=e*.72+.28*texture(cloudT,(q.zxy+vec3(time*3.))/118.).g;d-=(1.-e)*.30*(1.-min(1.,d*1.5));}return clamp(d*2.6,0.,1.);}
      void main(){vec3 D=ray();float len=length(D);D/=len;float y=eyeAt.y,a=(${LO.toFixed(1)}-y)/D.y,b=(${HI.toFixed(1)}-y)/D.y;bool in_=y>${LO.toFixed(1)}&&y<${HI.toFixed(1)};if(abs(D.y)<1e-4){a=0.;b=in_?9000.:-1.;}
        float t0=in_?0.:min(a,b),t1=max(a,b);gl_FragColor=vec4(0.,0.,0.,1.);if(t1<=0.||t0>${FAR.toFixed(1)})return;t0=max(t0,0.);t1=min(t1,t0+7500.);
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.,L=0.,W=0.,H=0.,first=${FAR.toFixed(1)},was=0.,span=t1-t0,pw=in_?1.9:1.25;
        for(float i=0.;i<steps;i++){float s=pow((i+j)/steps,pw)*span,dt=s-was;was=s;float t=t0+s;vec3 p=eyeAt+D*t;if(p.y<1450.){vec2 g=p.xz/${S.toFixed(1)}+.5;if(g==clamp(g,0.,1.)&&textureLod(hMap,g,0.).r>p.y)break;}
          float d=dens(p,t<5000.);if(d<=.01)continue;first=min(first,t);float o=dens(p+sunDir*45.,false)*60.+dens(p+sunDir*130.,false)*110.+dens(p+sunDir*300.,false)*190.;
          // light that goes straight through, and light that has been thrown about inside many times and reaches deeper (multiple scattering). Thin edges turned away from the sun give little back (powder)
          float l=max(exp(-o*.0085),.46*exp(-o*.0022))*mix(1.,1.-exp(-d*5.),.35);
          float k=1.-exp(-d*min(dt,260.)*.021);W+=T*k;L+=T*k*l;H+=T*k*clamp((p.y-${LO.toFixed(1)})/${(HI - LO).toFixed(1)},0.,1.);T*=1.-k;if(T<.03)break;}
        if(W<.004)return;gl_FragColor=vec4(L/W,1.-T,H/W,sqrt(first/${FAR.toFixed(1)}));}` });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const flat = new THREE.Camera(), page = new THREE.Scene(), one = new THREE.Mesh(tri, march); one.frustumCulled = false; page.add(one);
  // laid over the world: hidden by whatever is nearer than the front of the cloud
  const sheet = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: VERT, fragmentShader: `precision highp float;uniform sampler2D tMap;uniform vec2 px,Q;uniform vec3 hor,mid,sunCol,sunDir;uniform float amb,night,haze;${RAY}
      void main(){vec3 D=ray();if(eyeAt.y<${LO.toFixed(1)}&&D.y<=0.)discard;      // from below the clouds nothing under the horizon can be one
        vec2 c=v*.5+.5,lw=vec2(0.);vec4 q=vec4(0.);float far=1.;for(int i=0;i<5;i++){vec4 s=texture2D(tMap,c+(i<4?vec2(i%2*2-1,i/2*2-1):vec2(0.))*px);float w=i<4?.17:.32;q.g+=s.g*w;lw+=s.rb*s.g*w;far=min(far,s.a);}
        if(q.g<.012)discard;lw/=q.g;float a=smoothstep(.02,.72,q.g),t=far*far*${FAR.toFixed(1)};gl_FragDepth=clamp((Q.x*-t/length(D)+Q.y)/(t/length(D))*.5+.5,0.,.999999);
        // three flat tones with soft edges between them, the way clouds are painted
        float l=lw.x;l=.40*l+.28*smoothstep(.20,.32,l)+.32*smoothstep(.52,.66,l);vec3 low=mix(mid,vec3(.80,.83,.95)*amb,.62)*mix(.86,1.,lw.y),lit=vec3(.96)*amb*mix(vec3(1.),sunCol,.75);vec3 col=mix(low,lit,l);col*=mix(vec3(1.),vec3(.80,.88,1.2),night);
        // against the sun: a silver edge where the cloud is thin (light is thrown mostly forward), and a red glow from below when it stands low
        float s=max(dot(normalize(D),sunDir),0.),hg=.19/pow(1.36-1.2*s,1.5),thin_=4.*a*(1.-q.g);col+=sunCol*(hg*.20*thin_+pow(s,10.)*(1.-q.g)*.45);col+=sunCol*vec3(1.,.55,.40)*(1.-lw.y)*(1.-l)*smoothstep(.42,.08,sunDir.y)*(1.-night)*.22;float f=t*haze*.62;col=mix(col,hor,1.-exp(-f*f));gl_FragColor=vec4(col,a*(1.-smoothstep(9500.,${FAR.toFixed(1)},t)));
        #include <colorspace_fragment>
        }` })); sheet.frustumCulled = false; sheet.renderOrder = 1.5; sheet.visible = false; world.group.add(sheet); world.vapor = sheet;
  const size = new THREE.Vector2();
  return {
    get quality() { return quality; }, set quality(q) { quality = q; }, rt, sheet,
    before(camera) {
      const on = quality > 0; sheet.visible = on; world.puffy(!on); LU.cloudK.value = on ? 1 : 0; if (!on) return;
      LU.cloudW.value.set(U.time.value * 7 % 1e6, U.time.value * 2.4 % 1e6, 0.37 + 0.42 * world.light.storm + 0.05 * Math.sin(U.time.value * 0.011));
      renderer.getDrawingBufferSize(size); const h = Math.round(Math.min(size.y * 0.42, [0, 150, small ? 210 : 260, small ? 270 : 360][quality])), w = Math.round(h * size.x / size.y); if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); u.px.value.set(0.75 / w, 0.75 / h); } u.steps.value = [0, 16, 27, small ? 36 : 48][quality]; u.rich.value = quality > 1 ? 1 : 0;
      const e = camera.projectionMatrix.elements; u.P.value.set(e[0], e[5], e[8], e[9]); u.Q.value.set(e[10], e[14]); camera.updateMatrixWorld(); camera.matrixWorld.extractBasis(u.ax.value, u.ay.value, u.az.value); u.eyeAt.value.setFromMatrixPosition(camera.matrixWorld);
      const back = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(page, flat); renderer.setRenderTarget(back);
    },
  };
}
