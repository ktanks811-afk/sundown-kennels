// What things are made of: how rough they are, how much metal is in them and how wet, lit the way real materials are (GGX for the sun, the sky as a mirror), with the hard steps of the anime look laid over it.
//   GU, GLEAM                 the sky and the sun as every material sees them, and the shader code. A material adds GU to its uniforms and GLEAM to its fragment shader
//   shineOf(N, V, base, metal, rough, lit)      in a shader: the light that bounces off. N and V in world directions, lit: 0 in shadow
//   skyFrom(world), skyHome()                 takes the light of the open world, or that of the dojo
//   rim(aura)                 shader code: light that wraps round the edge of a fighter (fresnel). aura: a colour of its own, or nothing; much: hair takes less
import * as THREE from 'three';
import { gfx } from './gfx.js';
const C = c => ({ value: new THREE.Color(c) }), HOME = { hi: '#8fa6d8', hor: '#ffd9b4', low: '#5a3a44', sun: '#fff0da', dir: new THREE.Vector3(-0.45, 0.80, 0.42).normalize() };
export const GU = { gHi: C(HOME.hi), gHor: C(HOME.hor), gLow: C(HOME.low), gSun: C(HOME.sun), gDir: { value: HOME.dir.clone() }, gWet: { value: 0 }, gRim: { value: 1 }, gBackD: { value: new THREE.Vector3(-0.42, 0.10, -0.90).normalize() }, gBackC: C('#ffa650') }; gfx.follow(() => { GU.gRim.value = gfx.pick(0, 0.7, 1, 1); });
export const GLEAM = `uniform vec3 gHi,gHor,gLow,gSun,gDir,gBackD,gBackC;uniform float gWet,gRim;
    vec3 gEnv(vec3 r,float ro){vec3 c=mix(gLow,gHor,smoothstep(-.10-ro*.6,.05+ro*.25,r.y));return mix(c,gHi,smoothstep(.03,.45+ro*.5,r.y));}
    vec3 shineOf(vec3 N,vec3 V,vec3 base,float metal,float ro,float lit){float nv=max(dot(N,V),.001);vec3 H=normalize(V+gDir);float nl=max(dot(N,gDir),0.),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=ro*ro,a2=a*a,d=nh*nh*(a2-1.)+1.,k=(ro+1.)*(ro+1.)*.125;
      vec3 f0=mix(vec3(.04),base,metal),F=f0+(1.-f0)*pow(1.-vh,5.);vec3 s=F*min(a2/(3.1416*d*d)/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)),7.)*nl*gSun*lit;
      vec4 q=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float e=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*e+q.zw;return s+gEnv(reflect(-V,N),ro)*(f0*ab.x+ab.y)*mix(.45,1.,lit);}
    `;
// h: height of the bump at this pixel. Bends the normal (view space, like vViewPosition) without any texture
export const BUMP = `vec3 bumped(vec3 n,vec3 at,float h,float k){vec3 sx=dFdx(at),sy=dFdy(at),r1=cross(sy,n),r2=cross(n,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(dt)*n-k*g);}`;
// Three edges in one: a hard bright line where the sun comes from, much stronger when it stands behind the fighter, a soft one from the sky above, and one in the colour of the aura. Runs where the finished colour is known, in materials lit by the sun of the stage
// gBackD, gBackC: in the dojo the lamp stands in front, and the big low sun of the picture behind
export const RIM_U = 'uniform vec3 gHi,gBackD,gBackC;uniform float gRim;';
export const rim = (aura, much = 1) => `if(gRim>0.){float rK=gRim*${much.toFixed(2)};vec3 rV=normalize(vViewPosition),rN=normalize(vNormal)*(gl_FrontFacing?1.:-1.);float rF=1.-max(dot(rN,rV),0.),rS=rF*rF*rF,rW=fwidth(rF)+.025;
#if NUM_DIR_LIGHTS > 0
  vec3 rL=directionalLights[0].direction;float back=smoothstep(.45,-.65,dot(rL,rV)),side=smoothstep(-.30,.50,dot(rN,rL)+back*.45);
  outgoingLight+=rK*directionalLights[0].color*side*(smoothstep(.56-rW,.56+rW,rF)*(.14+.62*back)+rS*(.10+.45*back))*(diffuseColor.rgb*.7+.22);
#endif
  outgoingLight+=rK*gBackC*smoothstep(-.05,.55,dot(rN,(viewMatrix*vec4(gBackD,0.)).xyz)+.25)*(smoothstep(.56-rW,.56+rW,rF)*.95+rS*.55)*(diffuseColor.rgb*.7+.20);
  outgoingLight+=rK*gHi*rS*.60*smoothstep(-.2,.8,rN.y)*(diffuseColor.rgb*.7+.12);${aura ? `outgoingLight+=rK*${aura}*(rS*.75+.45*smoothstep(.70-rW,.70+rW,rF));` : ''}}
`;
export const WORLDLY = 'vec3 worldly(vec3 v){return normalize((vec4(v,0.)*viewMatrix).xyz);}';
export function skyFrom(world) { const U = world.uniforms, k = 0.55 + 0.45 * U.amb.value; GU.gHi.value.copy(U.mid.value).multiplyScalar(k); GU.gHor.value.copy(U.hor.value); GU.gLow.value.copy(U.hor.value).multiplyScalar(0.22); GU.gSun.value.copy(U.sunCol.value); GU.gDir.value.copy(world.sunDir); GU.gWet.value = world.light.storm; GU.gBackC.value.set(0, 0, 0); }
export function skyHome() { GU.gHi.value.set(HOME.hi); GU.gHor.value.set(HOME.hor); GU.gLow.value.set(HOME.low); GU.gSun.value.set(HOME.sun); GU.gDir.value.copy(HOME.dir); GU.gWet.value = 0; GU.gBackC.value.set('#ffa650'); }
