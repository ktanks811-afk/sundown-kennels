// What happens between the drawn picture and the screen: soft dark corners where things meet (ambient occlusion) and a glow round everything that gives light (bloom).
//   const lens = makeLens(renderer);   lens.begin();  ...draw as always...  lens.end(camera, { glow })    lens.quality = 2 all of it, 1 without the dark corners, 0 straight to the screen
// What gives light says so in the alpha of the picture: 1 is ordinary, 0 is pure light, and 0.85 is something see-through in front, like smoke or water: no light, but no dark corners on it either. Additive effects do it by themselves while the lens is on, solid things write it in their shaders.
// The picture is kept in screen colours, so everything blends exactly as it does without the lens.
import * as THREE from 'three';
const VERT = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';

export function makeLens(renderer) {
  const gl = renderer.getContext(), size = new THREE.Vector2(), flat = new THREE.Camera(), page = new THREE.Scene(), empty = new THREE.Scene(), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const sheet = new THREE.Mesh(tri, null); sheet.frustumCulled = false; page.add(sheet);
  let quality = 2, on = false, hold = false, broken = false, checked = false;
  // while the picture is being drawn, additive light lowers alpha, and the picture is only put together once, at the end, although several scenes are drawn into it
  const func = gl.blendFuncSeparate.bind(gl), blit = gl.blitFramebuffer.bind(gl); gl.blendFuncSeparate = (a, b, c, d) => on && a === gl.SRC_ALPHA && b === gl.ONE && c === gl.ONE && d === gl.ONE ? func(a, b, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA) : on && a === gl.SRC_ALPHA && b === gl.ONE_MINUS_SRC_ALPHA && c === gl.ONE ? func(a, b, gl.CONSTANT_ALPHA, b) : func(a, b, c, d); gl.blitFramebuffer = (...a) => { if (!hold) blit(...a); };
  const fresh = () => { renderer.state.setBlending(THREE.AdditiveBlending); renderer.state.setBlending(THREE.NormalBlending); };      // three.js remembers the last blending: make it say it again

  const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, small = (type = THREE.UnsignedByteType, filter = THREE.LinearFilter) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type, minFilter: filter, magFilter: filter });
  const shot = new THREE.WebGLRenderTarget(4, 4, { samples: 4, internalFormat: 'RGBA8', colorSpace: THREE.SRGBColorSpace, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); shot.isXRRenderTarget = true;
  const ao = small(undefined, THREE.NearestFilter), ao2 = small(undefined, THREE.NearestFilter), glow = [0, 1, 2, 3].map(() => small(half)), rise = [0, 1, 2].map(() => small(half));
  const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), vertexShader: VERT, fragmentShader: 'precision highp float;precision highp sampler2D;varying vec2 v;' + fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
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
  const mEnd = mat({ tMap: shot.texture, dMap: shot.depthTexture, aMap: ao2.texture, bMap: rise[0].texture, gA: new THREE.Vector4(1, 1, 1, 1), gB: new THREE.Vector4(), P: new THREE.Vector4(), Q: new THREE.Vector2(), k: new THREE.Vector2() }, DEPTH + PACK + `uniform sampler2D tMap,aMap,bMap;uniform vec2 k;uniform vec4 gA,gB;void main(){vec4 q=texture2D(tMap,v);vec3 c=q.rgb;
      if(k.x>0.){float z=log2(far(v)+1.)/15.*255.;vec2 s=vec2(textureSize(aMap,0)),u=v*s-.5,f=fract(u);ivec2 i=ivec2(floor(u)),m=ivec2(s)-1;float o=0.,w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec4 t=texelFetch(aMap,clamp(i+ivec2(x,y),ivec2(0),m),0);float b=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)*(1./(.04+abs(un(t.gb)-z)*4.))+1e-5;o+=t.r*b;w+=b;}
        o=mix(1.,o/w,k.x*clamp((q.a-.85)/.14,0.,1.));c*=mix(vec3(.30,.25,.40),vec3(1.),o);}
      // the light itself keeps its colour, what lies round it gets the glow
      vec3 b=texture2D(bMap,v).rgb*k.y*mix(.35,1.,q.a);float hi=max(b.r,max(b.g,b.b));b*=(1.-exp(-hi))/max(hi,1e-4);c+=sqrt(b)*b/(b+.02)*(1.-c);
      // the colours of the region, like the grading of a film (region.js): contrast, tint, what the dark parts lean to, and how colourful
      c=mix(c,c*c*(3.-2.*c),gB.w);float lum=dot(c,vec3(.30,.59,.11));c=max(vec3(0.),mix(vec3(lum),c,gA.w)*gA.rgb+gB.rgb*(1.-lum)*(1.-lum)*smoothstep(0.,.12,lum));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*step(.004,b.r+b.g+b.b);gl_FragColor=vec4(c,1.);}`);

  const pass = (m, to) => { sheet.material = m; renderer.setRenderTarget(to); renderer.render(page, flat); };
  const fit = () => { renderer.getDrawingBufferSize(size); const { x: w, y: h } = size; if (shot.width === w && shot.height === h) return; const d = n => [Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n))]; shot.setSize(w, h); ao.setSize(...d(2)); ao2.setSize(...d(2)); glow.forEach((g, i) => g.setSize(...d(4 << i))); rise.forEach((g, i) => g.setSize(...d(4 << i))); };
  const api = {
    get quality() { return broken ? 0 : quality; }, set quality(q) { quality = q; }, get on() { return on; }, targets: { shot, ao, ao2, glow, rise },
    begin() {
      if (!api.quality) return; fit(); renderer.setRenderTarget(shot);
      // a phone whose graphics cannot do this gets the picture as it was before
      if (!checked) { checked = true; renderer.clear(); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { broken = true; renderer.setRenderTarget(null); return; } }
      on = hold = true; gl.blendColor(0, 0, 0, 0.85); fresh();
    },
    end(camera, { glow: g = 1, grade = null } = {}) {
      if (!on) return; hold = false; const clear = renderer.autoClear, shade = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(shot); renderer.render(empty, flat); on = false; fresh();
      const e = camera.projectionMatrix.elements, dark = quality > 1; for (const m of [mAO, mEnd]) { m.uniforms.P.value.set(e[0], e[5], e[8], e[9]); m.uniforms.Q.value.set(e[10], e[14]); }
      if (dark) { mAO.uniforms.px.value.set(1 / size.x, 1 / size.y); pass(mAO, ao); pass(mSoft, ao2); }
      mPick.uniforms.px.value.set(1 / size.x, 1 / size.y); pass(mPick, glow[0]); for (let i = 1; i < 4; i++) { mDown.uniforms.tMap.value = glow[i - 1].texture; mDown.uniforms.px.value.set(1 / glow[i - 1].width, 1 / glow[i - 1].height); pass(mDown, glow[i]); }
      let from = glow[3]; for (let i = 2; i >= 0; i--) { const u = mUp.uniforms; u.tMap.value = from.texture; u.own.value = glow[i].texture; u.px.value.set(1 / from.width, 1 / from.height); u.k.value = 0.9; pass(mUp, rise[i]); from = rise[i]; }
      mEnd.uniforms.k.value.set(dark ? 1 : 0, g); if (grade) { mEnd.uniforms.gA.value.copy(grade.a); mEnd.uniforms.gB.value.copy(grade.b); } else { mEnd.uniforms.gA.value.set(1, 1, 1, 1); mEnd.uniforms.gB.value.set(0, 0, 0, 0); } pass(mEnd, null); renderer.autoClear = clear; renderer.shadowMap.autoUpdate = shade;
    },
  };
  return api;
}
