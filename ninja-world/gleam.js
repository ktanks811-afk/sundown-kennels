// What things are made of: how rough they are, how much metal is in them and how wet, lit the way real materials are (GGX for the sun, the sky as a mirror), with the hard steps of the anime look laid over it.
//   GU, GLEAM                 the sky and the sun as every material sees them, and the shader code. A material adds GU to its uniforms and GLEAM to its fragment shader
//   shineOf(N, V, base, metal, rough, lit)      in a shader: the light that bounces off. N and V in world directions, lit: 0 in shadow
//   relief3(p)                                small bumps from the place in the world, for rock, bark, roofs and leaves
//   skyFrom(world), skyHome()                 takes the light of the open world, or that of the dojo
import * as THREE from 'three';
const C = c => ({ value: new THREE.Color(c) }), HOME = { hi: '#8fa6d8', hor: '#ffd9b4', low: '#5a3a44', sun: '#fff0da', dir: new THREE.Vector3(-0.45, 0.80, 0.42).normalize() };
export const GU = { gHi: C(HOME.hi), gHor: C(HOME.hor), gLow: C(HOME.low), gSun: C(HOME.sun), gDir: { value: HOME.dir.clone() }, gWet: { value: 0 } };
export const GLEAM = `uniform vec3 gHi,gHor,gLow,gSun,gDir;uniform float gWet;
    vec3 gEnv(vec3 r,float ro){vec3 c=mix(gLow,gHor,smoothstep(-.10-ro*.6,.05+ro*.25,r.y));return mix(c,gHi,smoothstep(.03,.45+ro*.5,r.y));}
    vec3 shineOf(vec3 N,vec3 V,vec3 base,float metal,float ro,float lit){float nv=max(dot(N,V),.001);vec3 H=normalize(V+gDir);float nl=max(dot(N,gDir),0.),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=ro*ro,a2=a*a,d=nh*nh*(a2-1.)+1.,k=(ro+1.)*(ro+1.)*.125;
      vec3 f0=mix(vec3(.04),base,metal),F=f0+(1.-f0)*pow(1.-vh,5.);vec3 s=F*min(a2/(3.1416*d*d)/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)),7.)*nl*gSun*lit;
      vec4 q=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float e=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*e+q.zw;return s+gEnv(reflect(-V,N),ro)*(f0*ab.x+ab.y)*mix(.45,1.,lit);}
    `;
// h: height of the bump at this pixel. Bends the normal (view space, like vViewPosition) without any texture
export const BUMP = `vec3 bumped(vec3 n,vec3 at,float h,float k){vec3 sx=dFdx(at),sy=dFdy(at),r1=cross(sy,n),r2=cross(n,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(dt)*n-k*g);}`;
export const WORLDLY = 'vec3 worldly(vec3 v){return normalize((vec4(v,0.)*viewMatrix).xyz);}';
export function skyFrom(world) { const U = world.uniforms, k = 0.55 + 0.45 * U.amb.value; GU.gHi.value.copy(U.mid.value).multiplyScalar(k); GU.gHor.value.copy(U.hor.value); GU.gLow.value.copy(U.hor.value).multiplyScalar(0.22); GU.gSun.value.copy(U.sunCol.value); GU.gDir.value.copy(world.sunDir); GU.gWet.value = world.light.storm; }
export function skyHome() { GU.gHi.value.set(HOME.hi); GU.gHor.value.set(HOME.hor); GU.gLow.value.set(HOME.low); GU.gSun.value.set(HOME.sun); GU.gDir.value.copy(HOME.dir); GU.gWet.value = 0; }
