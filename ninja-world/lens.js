// What happens between the drawn picture and the screen: soft dark corners where things meet (ambient occlusion) and a glow round everything that gives light (bloom),
// rays of sun through whatever stands before it (god rays), and what a wide film lens does with strong light: long level streaks and a row of pale ovals (anamorphic flare).
//   const lens = makeLens(renderer);   lens.begin();  ...draw as always...  lens.end(camera, { glow, sun })    lens.quality = 2 all of it, 1 without the dark corners and the streaks, 0 straight to the screen
//   grade: how the finished picture is graded, see newGrade() in film.js. Tone mapping (ACES) and grade happen together, at the very end
//   plate: what stands behind everything is a finished picture (the village of the home screen): the film leaves it alone
//   sun: { dir, color, k, clouds, sky }    where it stands, its colour, how strong, the small picture of vapor.js or null, and from how far away on (metres) something counts as sky
// What gives light says so in the alpha of the picture: 1 is ordinary, 0 is pure light, and 0.85 is something see-through in front, like smoke or water: no light, but no dark corners on it either. Additive effects do it by themselves while the lens is on, solid things write it in their shaders.
// The picture is kept in screen colours, so everything blends exactly as it does without the lens.
import * as THREE from 'three';
import { FILM, makeFilm } from './film.js';
const VERT = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';

export function makeLens(renderer) {
  const gl = renderer.getContext(), size = new THREE.Vector2(), flat = new THREE.Camera(), page = new THREE.Scene(), empty = new THREE.Scene(), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const sheet = new THREE.Mesh(tri, null); sheet.frustumCulled = false; page.add(sheet);
  let quality = 2, on = false, hold = false, broken = false, checked = false;
  // while the picture is being drawn, additive light lowers alpha, and the picture is only put together once, at the end, although several scenes are drawn into it
  const func = gl.blendFuncSeparate.bind(gl), blit = gl.blitFramebuffer.bind(gl); gl.blendFuncSeparate = (a, b, c, d) => on && a === gl.SRC_ALPHA && b === gl.ONE && c === gl.ONE && d === gl.ONE ? func(a, b, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA) : on && a === gl.SRC_ALPHA && b === gl.ONE_MINUS_SRC_ALPHA && c === gl.ONE ? func(a, b, gl.CONSTANT_ALPHA, b) : func(a, b, c, d); gl.blitFramebuffer = (...a) => { if (!hold) blit(...a); };
  const fresh = () => { renderer.state.setBlending(THREE.AdditiveBlending); renderer.state.setBlending(THREE.NormalBlending); };      // three.js remembers the last blending: make it say it again

  const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, small = (type = THREE.UnsignedByteType, filter = THREE.LinearFilter) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type, minFilter: filter, magFilter: filter });
  const shot = new THREE.WebGLRenderTarget(4, 4, { samples: 4, internalFormat: 'RGBA8', colorSpace: THREE.SRGBColorSpace, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); shot.isXRRenderTarget = true;
  const ao = small(undefined, THREE.NearestFilter), ao2 = small(undefined, THREE.NearestFilter), veil = [0, 1, 2].map(() => small(half)), line = [0, 1, 2].map(() => small(half)), glow = [0, 1, 2, 3].map(() => small(half)), rise = [0, 1, 2].map(() => small(half));
  const film = makeFilm(renderer), mat = (uniforms, fragmentShader, vertexShader = VERT) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), vertexShader, fragmentShader: 'precision highp float;precision highp sampler2D;varying vec2 v;' + fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const PACK = 'vec2 pk(float z){float a=clamp(log2(z+1.)/15.,0.,.9999)*255.;return vec2(floor(a)/255.,fract(a));}float un(vec2 p){return p.x*255.+p.y;}';
  const DEPTH = 'uniform sampler2D dMap;uniform vec4 P;uniform vec2 Q;float far(vec2 u){return Q.y/(texture2D(dMap,u).r*2.-1.+Q.x);}vec3 pos(vec2 u,float z){return vec3((u*2.-1.+P.zw)/P.xy*z,z);}';
  // half size: around every point, how much of what is near stands in front of its surface
  const mAO = mat({ dMap: shot.depthTexture, P: new THREE.Vector4(), Q: new THREE.Vector2(), px: new THREE.Vector2() }, DEPTH + PACK + `uniform vec2 px;void main(){vec2 v=(floor(gl_FragCoord.xy)*2.+.5)*px;float z=far(v);if(z>700.){gl_FragColor=vec4(1.,pk(z),1.);return;}vec3 p=pos(v,z);
      vec2 a=vec2(px.x,0.),b=vec2(0.,px.y);float r=far(v+a),l=far(v-a),t=far(v+b),d=far(v-b);vec3 dx=abs(r-z)<abs(z-l)?pos(v+a,r)-p:p-pos(v-a,l),dy=abs(t-z)<abs(z-d)?pos(v+b,t)-p:p-pos(v-b,d),n=normalize(cross(dy,dx));
      float R=clamp(z*.055,.34,11.),s=min(R*P.y/z*.5,.16);vec2 sc=vec2(s*P.y/P.y*px.x/px.y,s);ivec2 c=ivec2(gl_FragCoord.xy)&3;float turn=float((c.x*5+c.y*7+c.x*c.y*3)%16)*.3927,o=0.;
      for(int i=0;i<10;i++){float k=(float(i)+.5+fract(turn*1.7)*.5)/10.,w=turn+float(i)*2.399;vec2 u=v+vec2(cos(w),sin(w))*sc*sqrt(k);float q=far(u);vec3 e=pos(u,q)-p;float L=dot(e,e);o+=max(0.,dot(e,n)/sqrt(L+1e-5)-.16)*smoothstep(R*R*2.2,R*R*.3,L);}
      o=1.-clamp(o/10.*3.3,0.,1.);gl_FragColor=vec4(mix(o,1.,smoothstep(260.,700.,z)),pk(z),1.);}`);
  const mSoft = mat({ tMap: ao.texture }, PACK + `uniform sampler2D tMap;void main(){ivec2 c=ivec2(gl_FragCoord.xy),m=textureSize(tMap,0)-1;vec4 q=texelFetch(tMap,c,0);float z=un(q.gb),s=0.,w=0.;for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){vec4 t=texelFetch(tMap,clamp(c+ivec2(i,j),ivec2(0),m),0);float k=max(0.,1.-abs(un(t.gb)-z)*1.5);s+=t.r*k;w+=k;}gl_FragColor=vec4(w>0.?s/w:q.r,q.gb,1.);}`);
  // quarter size: only what gives light, then smaller and smaller, then added up again
  const mPick = mat({ tMap: shot.texture, px: new THREE.Vector2() }, 'uniform sampler2D tMap;uniform vec2 px;vec3 g(vec2 o){vec4 c=texture2D(tMap,v+o*px);return c.rgb*c.rgb*max(0.,1.-c.a/.85);}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.25,1.);}');
  const mDown = mat({ tMap: null, px: new THREE.Vector2() }, 'uniform sampler2D tMap;uniform vec2 px;void main(){vec3 c=texture2D(tMap,v).rgb*4.;c+=texture2D(tMap,v+px).rgb+texture2D(tMap,v-px).rgb+texture2D(tMap,v+vec2(px.x,-px.y)).rgb+texture2D(tMap,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}');
  const mUp = mat({ tMap: null, own: null, px: new THREE.Vector2(), k: 1 }, 'uniform sampler2D tMap,own;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++)c+=texture2D(tMap,v+vec2(i,j)*px).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(c/16.*k+texture2D(own,v).rgb,1.);}');
  // quarter size: the open sky round the sun, without what stands or floats in front of it. Then everything is smeared away from the sun, twice, so that eight looks count as sixty-four
  const mVeil = mat({ dMap: shot.depthTexture, cMap: null, P: new THREE.Vector4(), Q: new THREE.Vector2(), sun: new THREE.Vector4(), far_: 1, cK: 0 }, DEPTH + `uniform sampler2D cMap;uniform vec4 sun;uniform float far_,cK;void main(){vec2 q=(v-sun.xy)*vec2(sun.z,1.);float r=dot(q,q),o=exp(-r*9.)*.8+exp(-r*90.);if(o<.004){gl_FragColor=vec4(0.);return;}o*=smoothstep(far_*.7,far_,abs(far(v)));if(cK>0.)o*=1.-.94*smoothstep(.05,.75,texture2D(cMap,v).g);gl_FragColor=vec4(o,0.,0.,1.);}`);
  const mRay = mat({ tMap: null, sun: new THREE.Vector4(), len: 1, fall: 1 }, `uniform sampler2D tMap;uniform vec4 sun;uniform float len,fall;void main(){vec2 dt=(sun.xy-v)*len/8.,u=v+dt*.5;float s=0.,k=1.,w=0.;for(int i=0;i<8;i++){s+=texture2D(tMap,clamp(u,.001,.999)).r*k;w+=k;k*=fall;u+=dt;}gl_FragColor=vec4(s/w,0.,0.,1.);}`);
  // how far away everything in the last picture is, written into colours, for the free cam (freecam.js)
  const mFar = mat({ dMap: shot.depthTexture, P: new THREE.Vector4(), Q: new THREE.Vector2() }, DEPTH + PACK + 'void main(){gl_FragColor=vec4(pk(abs(far(v))),0.,1.);}');
  // eighth size: lights that are small from top to bottom, drawn out to both sides
  const mEdge = mat({ tMap: glow[0].texture, px: new THREE.Vector2() }, 'uniform sampler2D tMap;uniform vec2 px;void main(){vec3 c=texture2D(tMap,v).rgb,o=max(texture2D(tMap,v+vec2(0.,px.y*7.)).rgb,texture2D(tMap,v-vec2(0.,px.y*7.)).rgb);c=max(c-o*.8-.10,0.);gl_FragColor=vec4(min(c,2.),1.);}');
  const mLine = mat({ tMap: null, step_: 1 }, 'uniform sampler2D tMap;uniform float step_;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-4;i<5;i++){float k=exp(-abs(float(i))*.42);c+=texture2D(tMap,v+vec2(float(i)*step_,0.)).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}');
  const mEnd = mat({ rMap: veil[2].texture, vMap: veil[0].texture, lMap: line[2].texture, sun: new THREE.Vector4(), sunC: new THREE.Color(), fx: new THREE.Vector3(), tMap: shot.texture, dMap: shot.depthTexture, aMap: ao2.texture, bMap: rise[0].texture, filmT: film.table, plate: 0, P: new THREE.Vector4(), Q: new THREE.Vector2(), k: new THREE.Vector2() }, DEPTH + PACK + FILM + `uniform sampler2D tMap,aMap,bMap,rMap,lMap,vMap;uniform vec4 sun;uniform vec3 sunC,fx;uniform float plate;varying float seen;uniform vec2 k;void main(){vec4 q=texture2D(tMap,v);vec3 c=q.rgb;
      if(k.x>0.){float z=log2(far(v)+1.)/15.*255.;vec2 s=vec2(textureSize(aMap,0)),u=v*s-.5,f=fract(u);ivec2 i=ivec2(floor(u)),m=ivec2(s)-1;float o=0.,w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec4 t=texelFetch(aMap,clamp(i+ivec2(x,y),ivec2(0),m),0);float b=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)*(1./(.04+abs(un(t.gb)-z)*4.))+1e-5;o+=t.r*b;w+=b;}
        o=mix(1.,o/w,k.x*clamp((q.a-.85)/.14,0.,1.));c*=mix(vec3(.30,.25,.40),vec3(1.),o);}
      // the light itself keeps its colour, what lies round it gets the glow
      vec3 b=texture2D(bMap,v).rgb*k.y*mix(.35,1.,q.a);float hi=max(b.r,max(b.g,b.b));b*=(1.-exp(-hi))/max(hi,1e-4);c+=sqrt(b)*b/(b+.02)*(1.-c);
      // fx: how strong the rays, the streaks and the flare are
      if(fx.x>0.){float a=texture2D(rMap,v).r;a*=mix(1.,.45,smoothstep(.5,1.,texture2D(vMap,v).r*1.4+step(.9999,texture2D(dMap,v).r)*.6));c+=sunC*a*fx.x*(1.-c*.85);}
      if(fx.y>0.){vec3 s=texture2D(lMap,v).rgb;float l=max(s.r,max(s.g,s.b));s=mix(s,vec3(.30,.62,1.)*l,.55)*fx.y;c+=(1.-exp(-s*2.2))*(1.-c);}
      if(fx.z*seen>.002){float z=fx.z*seen;vec2 q=(v-sun.xy)*vec2(sun.z,1.);float x=abs(q.x),y=abs(q.y);vec3 o=vec3(.34,.62,1.)*(exp(-y*130.)*exp(-x*2.1)*.34+exp(-y*420.)*exp(-x*1.1)*.42);o+=sunC*exp(-dot(q,q)*30.)*.20;
        for(int i=0;i<5;i++){float f=float(i),t=i==0?.55:i==1?1.25:i==2?1.55:i==3?1.9:2.35,r=i==0?.035:i==1?.075:i==2?.028:i==3?.115:.055;vec2 g=(v-mix(sun.xy,vec2(.5),t))*vec2(sun.z*1.55,1.);float e=length(g)/r;o+=mix(vec3(.35,.70,1.),i==2?vec3(1.,.72,.42):vec3(.55,.45,1.),fract(f*.5)*2.)*(1.-smoothstep(.86,1.,e))*(.35+.65*smoothstep(.3,1.,e))*.11;}
        c+=o*z*(1.-c*.7);}
      // the film: tone mapping and grade in one look into a table (film.js), and a breath of noise, so that no sky shows steps
      if(plate<.5||texture2D(dMap,v).r<.99999)c=filmed(c);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`,
    // is the sun itself to be seen? Asked once for the whole picture, not at every dot
    'uniform sampler2D vMap;uniform vec4 sun;uniform vec3 fx;varying vec2 v;varying float seen;void main(){v=position.xy*.5+.5;seen=0.;if(fx.z>0.){for(int i=0;i<9;i++){float a=float(i)*.785;vec2 u=sun.xy+(i<8?vec2(cos(a)/sun.z,sin(a))*.016:vec2(0.));seen+=u==clamp(u,0.,1.)?textureLod(vMap,u,0.).r/1.8:0.;}seen/=9.;}gl_Position=vec4(position.xy,0.,1.);}');

  const at = new THREE.Vector4(), to = new THREE.Vector3(), pass = (m, to) => { sheet.material = m; renderer.setRenderTarget(to); renderer.render(page, flat); };
  const fit = () => { renderer.getDrawingBufferSize(size); const { x: w, y: h } = size; if (shot.width === w && shot.height === h) return; const d = n => [Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n))]; shot.setSize(w, h); ao.setSize(...d(2)); ao2.setSize(...d(2)); glow.forEach((g, i) => g.setSize(...d(4 << i))); veil.forEach(g => g.setSize(...d(4))); line.forEach(g => g.setSize(...d(8))); rise.forEach((g, i) => g.setSize(...d(4 << i))); };
  const api = {
    get quality() { return broken ? 0 : quality; }, set quality(q) { quality = q; }, get on() { return on; }, 
    // the logarithm of the distance, log2(metres + 1), for w x h dots from the top left, right after a picture was drawn. null where the lens does not work
    depth(w, h) { if (!api.quality) return null; const to = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), b = new Uint8Array(w * h * 4), d = new Float32Array(w * h), clear = renderer.autoClear; renderer.autoClear = false; pass(mFar, to); renderer.readRenderTargetPixels(to, 0, 0, w, h, b); renderer.setRenderTarget(null); renderer.autoClear = clear; to.dispose(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4; d[y * w + x] = (b[i] + b[i + 1] / 255) / 255 * 15; } return { w, h, d }; }, still: false,
    targets: { shot, ao, ao2, glow, rise, veil, line, film: film.target }, film,
    begin() {
      if (!api.quality) return; fit(); renderer.setRenderTarget(shot);
      // a phone whose graphics cannot do this gets the picture as it was before
      if (!checked) { checked = true; renderer.clear(); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { broken = true; renderer.setRenderTarget(null); return; } }
      on = hold = true; gl.blendColor(0, 0, 0, 0.85); fresh();
    },
    end(camera, { glow: g = 1, grade = null, sun = null, plate = false } = {}) {
      if (!on) return; hold = false; const clear = renderer.autoClear, shade = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(shot); renderer.render(empty, flat); on = false; fresh();
      const e = camera.projectionMatrix.elements, dark = quality > 1; for (const m of [mAO, mVeil, mEnd, mFar]) { m.uniforms.P.value.set(e[0], e[5], e[8], e[9]); m.uniforms.Q.value.set(e[10], e[14]); }
      if (dark) { mAO.uniforms.px.value.set(1 / size.x, 1 / size.y); pass(mAO, ao); pass(mSoft, ao2); }
      mPick.uniforms.px.value.set(1 / size.x, 1 / size.y); pass(mPick, glow[0]); for (let i = 1; i < 4; i++) { mDown.uniforms.tMap.value = glow[i - 1].texture; mDown.uniforms.px.value.set(1 / glow[i - 1].width, 1 / glow[i - 1].height); pass(mDown, glow[i]); }
      let from = glow[3]; for (let i = 2; i >= 0; i--) { const u = mUp.uniforms; u.tMap.value = from.texture; u.own.value = glow[i].texture; u.px.value.set(1 / from.width, 1 / from.height); u.k.value = 0.9; pass(mUp, rise[i]); from = rise[i]; }
      // the sun in the picture: x and y from 0 to 1, how wide the picture is against its height, and how far it is to be reckoned with. A little outside the picture its rays still come in
      const fx = mEnd.uniforms.fx.value.set(0, 0, 0); if (sun && sun.k > 0.01) {
        to.copy(sun.dir).transformDirection(camera.matrixWorldInverse); const front = -to.z; if (front > 0.12) {
          const x = (to.x * e[0] / front - e[8]) * 0.5 + 0.5, y = (to.y * e[5] / front - e[9]) * 0.5 + 0.5, wide = size.x / size.y, off = Math.hypot(Math.max(0, -x, x - 1) * wide, Math.max(0, -y, y - 1)), k = sun.k * Math.max(0, 1 - off / 0.45) * Math.min(1, (front - 0.12) / 0.25);
          if (k > 0.01) {
            at.set(x, y, wide, 1); for (const m of [mVeil, mRay, mEnd]) m.uniforms.sun.value.copy(at); mVeil.uniforms.far_.value = sun.sky; mVeil.uniforms.cMap.value = sun.clouds; mVeil.uniforms.cK.value = sun.clouds ? 1 : 0; pass(mVeil, veil[0]);
            const R = mRay.uniforms; let last = veil[0]; if (dark) { R.tMap.value = last.texture; R.len.value = 0.11; R.fall.value = 1; pass(mRay, veil[1]); last = veil[1]; } R.tMap.value = last.texture; R.len.value = 0.88; R.fall.value = 0.88; pass(mRay, veil[2]);
            const c = mEnd.uniforms.sunC.value.copy(sun.color), m = Math.max(c.r, c.g, c.b, 0.01); c.multiplyScalar(1 / m); fx.set(1.15 * k, 0, dark ? k : 0);
          }
        }
      }
      if (dark) { mEdge.uniforms.px.value.set(1 / glow[0].width, 1 / glow[0].height); pass(mEdge, line[0]); const L = mLine.uniforms; L.tMap.value = line[0].texture; L.step_.value = 1.3 / line[0].width; pass(mLine, line[1]); L.tMap.value = line[1].texture; L.step_.value = 8.5 / line[0].width; pass(mLine, line[2]); fx.y = 0.8; }
      mEnd.uniforms.k.value.set(dark ? 1 : 0, g); mEnd.uniforms.plate.value = plate ? 1 : 0; film.look(grade); pass(mEnd, null); renderer.autoClear = clear; renderer.shadowMap.autoUpdate = shade;
    },
  };
  return api;
}
