// Skin, hair and faces of the fighters. ninja-fighter.js and ninja-wardrobe.js put the shader parts below into their materials; the shapes come from flesh.glb (tools/clothes/flesh.py).
//   SKIN_LIGHT     last step of skin: warm light where shadow begins, a soft sheen, deeper folds. The colour part of the shader sets skinK
//   FACE, FACE_IN  the mouth, the lips, warm cheeks and the rays of the iris, drawn from the place on the head at rest, so they are sharp at any distance and need no picture
//   ACT            the same face moving, in the vertex shader: jaw, eyelids and brows
//   STRANDS, GLINT single hairs, darker roots and the jagged band of light across anime hair
//   new Visage()   decides what the face does from the move that is playing. `u` goes into every material that draws the head; hush(true) when somebody else draws the face
import * as THREE from 'three';

// face: 1 the skin of the head, 2 eyes and lashes, 3 brows, 0 everything else. act: jaw open, eyes shut, brows down, smile. grin: teeth together, face drawn at all
export const ACT = `attribute float face;uniform vec4 act;uniform vec2 grin;
vec3 acted(vec3 p){if(face<.5||grin.y<.5)return p;float X=abs(p.x);
  if(face<1.5){float k=smoothstep(1.638,1.628,p.y)*smoothstep(.015,.075,p.z);p.y-=.0105*act.x*k;p.z-=.0030*act.x*k;p.y+=.0022*act.w*exp(-pow((X-.030)/.012,2.)-pow((p.y-1.640)/.012,2.))*step(.04,p.z);}
  else if(face<2.5){float lid=1.7005+(X-.0386)*.16;p.y=mix(p.y,lid+(p.y-lid)*.07,act.y);}
  else{float in_=1.-smoothstep(.012,.050,X);p.y-=.0052*act.z*in_-.0016*act.z*(1.-in_);p.x-=sign(p.x)*.0020*max(act.z,0.)*in_;}
  return p;}
`;
export const FACE = `uniform vec4 act;uniform vec2 grin;varying float vFace;float skinK=0.,irisK=1.;
vec3 visage(vec3 c,vec3 p){if(vFace<.5||vFace>1.5||p.z<.03)return c;float X=abs(p.x),px=length(fwidth(p.xy));
  float warm=.55*exp(-pow((X-.050)/.017,2.)-pow((p.y-1.679)/.013,2.))+.5*exp(-pow(X/.010,2.)-pow((p.y-1.669)/.009,2.));c*=mix(vec3(1.),vec3(1.03,.84,.80),warm);
  if(grin.y<.5||X>.034||p.y<1.598||p.y>1.664)return c;
  float w=.0250+.0025*act.w-.0040*act.x*(1.-grin.x),x=p.x/w,a=max(0.,1.-x*x),mid=1.6345+.0042*act.w*(x*x-.45)-.0014*grin.x*x*x,y=p.y-mid,o=act.x;
  c*=mix(vec3(1.),vec3(.93,.76,.76),smoothstep(-.0095,-.0065,y)*(1.-smoothstep(.0035,.0062,y))*smoothstep(0.,.35,a)*.75);
  vec3 ink=c*.16+vec3(.012,.004,.012);float up=(.0012+.0042*o)*sqrt(a),lo=(.0008+.0105*o)*sqrt(a);
  if(o>.04&&X<w){float d=y>0.?y/max(up,1e-5):-y/max(lo,1e-5),e=max(px/max(y>0.?up:lo,1e-5),.05);
    vec3 m=mix(vec3(.17,.014,.035),vec3(.045,.004,.015),smoothstep(0.,-.006,y));m=mix(m,vec3(.60,.15,.17),smoothstep(1.02,.94,length(vec2(x*1.25,(y+lo)/max(lo*.55,1e-5))))*step(.3,o));
    float t=step(up*.95-.0040,y)+step(y,-lo+.0016)*step(abs(x),.7);t=mix(min(t,1.),1.,grin.x);vec3 white=vec3(.90,.88,.84)*(.80+.20*smoothstep(-.006,.004,y));
    float gap=min(abs(fract(p.x/.0052)-.5)*.0052,mix(1.,abs(y+.0014),grin.x));white*=1.-.45*(1.-smoothstep(.0002,.0004+px,gap))*(1.-smoothstep(.0012,.003,px));m=mix(m,white,t);
    c=mix(c,mix(m,ink,smoothstep(.80,.94,d)),1.-smoothstep(1.,1.+e,d));}
  else{float t=.00055+.00045*x*x;c=mix(c,ink,(1.-smoothstep(t,t+max(px,.0002),abs(y)))*smoothstep(1.08,.98,abs(x))*.9);}
  return c;}
float iris(vec3 p){vec2 q=vec2(abs(p.x)-.03864,p.y-1.7060)/vec2(.0104,.0135);float r=length(q),a=atan(q.y,q.x);return (.86+.20*sin(a*17.+sin(a*5.)*2.)*smoothstep(.35,.6,r))*(1.+.55*smoothstep(.25,.85,r)*smoothstep(-.1,-.7,q.y));}
`;
// the light on skin. Runs where the finished colour is known
export const SKIN_LIGHT = `if(skinK>.01){vec3 V=normalize(vViewPosition);
#if NUM_DIR_LIGHTS > 0
  float nl=dot(normal,directionalLights[0].direction),w=fwidth(nl)+.012;float band=smoothstep(-.10-w,-.10+w,nl)*(1.-smoothstep(.03-w,.03+w,nl));outgoingLight+=skinK*band*diffuseColor.rgb*vec3(.17,.01,-.02);
  float hs=dot(normal,normalize(V+directionalLights[0].direction));outgoingLight+=skinK*smoothstep(.945,.965,hs)*(diffuseColor.rgb*.16+.018);
#endif
  float rim=1.-max(0.,dot(normal,V));outgoingLight*=1.-skinK*.16*smoothstep(.55,.62,rim);}`;

// ---------- hair. vLock: which lock (whole part, from 1 on) and how far round it; .5 for the old models, which have no strands
export const STRANDS = `varying float vLock;float hairN(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(fract(sin(i*12.9898)*43758.5453),fract(sin((i+1.)*12.9898)*43758.5453),f);}
float glintK=0.;
vec3 strands(vec3 c,float tip){c*=mix(.58,1.,smoothstep(.0,.30,tip));float id=floor(vLock),s=fract(vLock),zig=0.,mid=.44;
  if(vLock>=1.){float r=fract(sin(id*78.233)*43758.5453);c*=.88+.24*r;float x=s*19.+id*7.,f=1.-smoothstep(.25,.9,fwidth(x));float n=hairN(x+sin(tip*5.+id)*.6);c*=1.+f*(.34*(n-.5)-.26*(1.-smoothstep(.05,.22,abs(hairN(x*.5+3.)-.5))));zig=(hairN(s*13.+id*5.)-.5)*.20;mid=.40+.14*r;}
  float w=fwidth(tip)+.012,d=abs(tip-mid-zig);glintK=1.-smoothstep(.045-w,.045+w,d);return c;}
`;
export const GLINT = `{vec3 V=normalize(vViewPosition);float hi=dot(normal,normalize(V+vec3(-.35,.75,.2)));outgoingLight+=glintK*smoothstep(.62,.70,hi)*(diffuseColor.rgb*1.15+.022);}`;

// The two built-in fighters have hair without strands. Every lock is a shell of its own, so what hangs together is found once, and each point is told its lock and how far round it stands.
export function comb(g) {
  if (g.userData.combed) return; g.userData.combed = true; const P = g.attributes.position, U = g.attributes.uv, n = P.count, X = g.index.array, at = new Map(), own = new Uint32Array(n), up = Uint32Array.from({ length: n }, (_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`; if (!at.has(k)) at.set(k, i); own[i] = at.get(k); }
  for (let i = 0; i < X.length; i += 3) { const a = root(own[X[i]]); up[root(own[X[i + 1]])] = a; up[root(own[X[i + 2]])] = a; }
  const locks = new Map(); for (let i = 0; i < n; i++) { const r = root(own[i]); if (!locks.has(r)) locks.set(r, []); locks.get(r).push(i); }
  const v = i => new THREE.Vector3().fromBufferAttribute(P, i), mean = L => L.reduce((s, i) => s.add(v(i)), new THREE.Vector3()).divideScalar(L.length), uv = new Float32Array(n * 2); let id = 0;
  for (const L of locks.values()) {
    const rows = new Map(); for (const i of L) { const k = Math.round(U.getY(i) * 60); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(i); uv[i * 2] = .5; uv[i * 2 + 1] = U.getY(i); } if (rows.size < 5) continue; id++;
    const keys = [...rows.keys()].sort((a, b) => a - b), axis = mean(rows.get(keys[0])).sub(mean(rows.get(keys.at(-1)))).normalize(), side = new THREE.Vector3(axis.z, 0, -axis.x); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); const top = side.clone().cross(axis);
    for (const R of rows.values()) { const c = mean(R); for (const i of R) { const d = v(i).sub(c); uv[i * 2] = id + .485 + .485 * Math.cos(Math.atan2(d.dot(top), d.dot(side))); } }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const SHOUT = /^(Sig|Ult|PowerUp|Blast|SpinKick|Uppercut)|Roar|Burst|Finish/, HURT = /^(Hurt|Stagger|Knock|Launch|Juggle|GuardHit)/;
export class Visage {
  constructor() { this.u = { act: { value: new THREE.Vector4() }, grin: { value: new THREE.Vector2(0, 1) } }; this.t = 0; this.next = 1 + Math.random() * 3; this.shut = 0; this.now = [0, 0, 0, 0, 0]; this.masked = false; this.quiet = 0; }
  hush(on) { this.quiet = Math.max(0, this.quiet + (on ? 1 : -1)); this.u.grin.value.y = this.quiet ? 0 : 1; }
  // move: the clip that plays, at: its second, m: what is known about it, stage: how far a transformation is (-1 none)
  update(dt, move, at, m, stage) {
    if (dt <= 0) return; this.t += dt; let open = 0, shut = 0, brow = 0.12, smile = 0.1, teeth = 0;
    if (stage >= 0) { open = [0.42, 0.62, 1, 0.5][stage]; teeth = stage < 2 ? 1 : 0; brow = 1; smile = -0.2; }
    else if (/^KnockOut/.test(move)) { shut = at > 0.5 ? 1 : 0.6; open = 0.3; smile = -0.4; brow = 0; }
    else if (HURT.test(move)) { shut = 0.72; open = 0.5; teeth = 1; brow = 1; smile = -0.6; }
    else if (/^Win_laugh/.test(move)) { open = 0.55 + 0.35 * Math.sin(this.t * 16); smile = 1; shut = 0.55; brow = -0.4; }
    else if (/^Win/.test(move)) { smile = 0.9; brow = 0.1; open = 0.2; teeth = 1; }
    else if (SHOUT.test(move)) { open = 0.95 + 0.05 * Math.sin(this.t * 40); brow = 1; smile = -0.1; }
    else if (!m.loop && (m.trail || m.hits || m.hit !== undefined)) { open = 0.42; teeth = 1; brow = 0.9; smile = 0; }
    else if (/^(Guard|Dash|Run|Fly)/.test(move)) { brow = 0.7; smile = -0.1; }
    if ((this.next -= dt) < 0) { this.next = 1.6 + Math.random() * 3.6; this.shut = 0.15; } if (this.shut > 0) { this.shut -= dt; shut = 1; }
    if (this.masked) open = 0;
    const want = [open, shut, brow, smile, teeth], N = this.now; for (let i = 0; i < 5; i++) N[i] += (want[i] - N[i]) * (1 - Math.exp(-dt * (i === 1 ? 38 : i === 4 ? 30 : 20)));
    this.u.act.value.set(N[0], N[1], N[2], N[3]); this.u.grin.value.x = N[4];
  }
}
