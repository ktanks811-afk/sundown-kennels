// The film the picture is taken on: how light becomes colour (ACES filmic tone mapping) and how that colour is graded.
//   const film = makeFilm(renderer);   film.look(grade)      once a frame. Works out a table of 32 x 32 x 32 colours, and only when the grade has changed
//   FILM                               shader code: filmed(c), the finished colour of a picture colour c. Needs the uniform filmT = film.table
//   newGrade()                         a grade that changes nothing: see below. mixGrade(out, a, b, k) lies between two
// Light brighter than white used to be cut off, so a sunlit wall or a bright cloud became one flat patch. Now every material bends it over just below white (KNEE, the same place in all of them),
// the table straightens it again, up to four times white, and the film rolls it off softly. The picture between the two stays the small 8 bit one, so this costs no memory and next to no time.
import * as THREE from 'three';
const KNEE = 0.8;
THREE.ShaderChunk.colorspace_fragment = `gl_FragColor.rgb = mix(gl_FragColor.rgb, ${KNEE} + ${(1 - KNEE).toFixed(2)} * (1. - 1. / (1. + max(gl_FragColor.rgb - ${KNEE}, 0.) / ${(1 - KNEE).toFixed(2)})), step(${KNEE}, gl_FragColor.rgb));\n` + THREE.ShaderChunk.colorspace_fragment;

// light: how long the film is exposed. contrast: round the middle. rich: how colourful everything is; lively: only the dull colours, the strong ones stay. low, mid, high: the three wheels of a colour table, for dark parts, middle and bright parts, each red, green, blue; 0 leaves them alone
export const newGrade = () => ({ light: 1, contrast: 0, rich: 1, lively: 0, low: [0, 0, 0], mid: [0, 0, 0], high: [0, 0, 0] });
const ONE = ['light', 'contrast', 'rich', 'lively'], THREE_ = ['low', 'mid', 'high'];
export const mixGrade = (o, a, b, k) => { for (const n of ONE) o[n] = a[n] + (b[n] - a[n]) * k; for (const n of THREE_) for (let i = 0; i < 3; i++) o[n][i] = a[n][i] + (b[n][i] - a[n][i]) * k; return o; };
// how a colour of the picture is looked up: two neighbouring slices of blue, the rest is done by the graphics chip
export const FILM = `uniform sampler2D filmT;vec3 filmed(vec3 c){c=clamp(c,0.,1.)*31.;float b=min(floor(c.b),30.);vec2 u=(c.rg+.5)/vec2(1024.,32.);return mix(textureLod(filmT,vec2(u.x+b/32.,u.y),0.).rgb,textureLod(filmT,vec2(u.x+(b+1.)/32.,u.y),0.).rgb,c.b-b);}`;

export function makeFilm(renderer) {
  const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), rt = new THREE.WebGLRenderTarget(1024, 32, { depthBuffer: false, type: half ? THREE.HalfFloatType : THREE.UnsignedByteType }), v3 = () => ({ value: new THREE.Vector3() });
  const u = { k: { value: new THREE.Vector4() }, low: v3(), mid: v3(), high: v3() }, tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const sheet = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;uniform vec4 k;uniform vec3 low,mid,high;
      vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}vec3 scr(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
      // the reference curves of the film academy, as fitted by Stephen Hill
      const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
      vec3 aces(vec3 c){c=A*(c/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
      void main(){vec2 p=floor(gl_FragCoord.xy);vec3 c=vec3(mod(p.x,32.),p.y,floor(p.x/32.))/31.;c=lin(c);vec3 q=min((c-${KNEE})/${(1 - KNEE).toFixed(2)},.94);c=mix(c,${KNEE}+${(1 - KNEE).toFixed(2)}*q/(1.-q),step(${KNEE},c));
        c*=k.x;vec3 f=aces(c);
        // the pure film turns strong colours pale; the colours of an anime are kept: some of the film's own hue, more of the one that was painted. White comes out white, and the last step up to it is soft
        float m=max(c.r,max(c.g,c.b)),t=max(aces(vec3(m)).g,1e-4);vec3 own=c/max(m,1e-4)*t;f=mix(f,mix(own,vec3(t),smoothstep(1.2,4.5,m)*.75),.6)*1.1;f=mix(f,1.-.12*exp(-(f-.88)/.12),step(.88,f));c=scr(clamp(f,0.,1.));
        float l=dot(c,vec3(.30,.59,.11)),a=(1.-l)*(1.-l)*smoothstep(0.,.10,l),z=l*l,b=max(0.,1.-a-z);c+=low*a+mid*b*l*2.+high*z;
        c=mix(c,c*c*(3.-2.*c),k.y);l=dot(c,vec3(.30,.59,.11));float hi=max(c.r,max(c.g,c.b)),s=(hi-min(c.r,min(c.g,c.b)))/max(hi,1e-3);c=mix(vec3(l),c,k.z+k.w*(1.-s)*(1.-s)*smoothstep(0.,.12,s));gl_FragColor=vec4(clamp(c,0.,1.),1.);}` })), page = new THREE.Scene(), flat = new THREE.Camera(); sheet.frustumCulled = false; page.add(sheet);
  let was = null, made = 0; const now = new Float32Array(13), plain = newGrade(); renderer.domElement.addEventListener('webglcontextrestored', () => { was = null; });
  return {
    table: rt.texture, target: rt, get made() { return made; },
    look(g) {
      g ||= plain; let i = 0; for (const n of ONE) now[i++] = g[n]; for (const n of THREE_) for (const v of g[n]) now[i++] = v; if (was && now.every((v, j) => Math.abs(v - was[j]) < 0.0015)) return; was = now.slice(); made++;
      u.k.value.set(g.light, g.contrast, g.rich, g.lively); for (const n of THREE_) u[n].value.set(...g[n]); renderer.setRenderTarget(rt); renderer.render(page, flat);
    },
  };
}
