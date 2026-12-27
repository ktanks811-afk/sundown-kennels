// Grass that covers the ground round the camera, blade by blade. The graphics chip does everything by itself (GPU instancing): where a tuft stands, how high the land is there, its colour, the wind, its shadow and how it gives way under a foot.
//   const meadow = makeMeadow({ world, small, shape });     shape: the shader code of the land, so that blades stand exactly on it
//   meadow.update(camera, on)     every frame;   meadow.mow(x, z, r)   the ground there has changed: a ring, a dojo, a scar
import * as THREE from 'three';
import { LIGHT } from './light.js';
import { gfx } from './gfx.js';
const RICH = { 1: 1, 2: 0.85, 7: 0.9, 8: 1, 10: 0.95, 5: 0.06, 4: 0.05, 3: 0.06 };

export function makeMeadow({ world, common, shape, small, cleared }) {
  const { N, CELL, HALF, B, nd } = world, S = N * CELL, U = world.uniforms, M = small ? 98 : 140, GAP = small ? 0.72 : 0.68, R = M * GAP / 2, soil = new Uint8Array(N * N);
  const tex = new THREE.DataTexture(soil, N, N, THREE.RedFormat); Object.assign(tex, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, unpackAlignment: 1 });
  const at = (i, j) => { const k = j * N + i, b = B[k]; if (b >= 16 || !RICH[b & 15]) return 0; const x = (i + 0.5) * CELL - HALF, z = (j + 0.5) * CELL - HALF; return cleared(x, z, 2) || nd[k * 4 + 2] > 50 ? 0 : RICH[b & 15] * 255; }, cell = v => Math.min(N - 1, Math.max(0, Math.floor((v + HALF) / CELL)));
  let stale = true; const mow = (x, z, r) => { if (stale) return; for (let j = cell(z - r); j <= cell(z + r); j++) for (let i = cell(x - r); i <= cell(x + r); i++) soil[j * N + i] = at(i, j); tex.needsUpdate = true; };
  // four grids inside each other, one after the other, so that a weaker phone can leave the last ones out
  // three blades to a tuft, each bent in two places
  const pos = [], idx = []; for (let b = 0; b < 3; b++) { const o = pos.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [-0.72, 0.5], [0.72, 0.5], [0, 1]]) pos.push(x, y, b); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const g = new THREE.InstancedBufferGeometry(), n = new Float32Array(M * M * 2); for (let q = 0, k = 0; q < 4; q++) for (let y = [0, 1, 0, 1][q]; y < M; y += 2) for (let x = [0, 1, 1, 0][q]; x < M; x += 2) { n[k++] = x; n[k++] = y; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('no', new THREE.InstancedBufferAttribute(n, 2)); g.setIndex(idx); g.instanceCount = M * M;
  const u = { ...U, soil: { value: tex }, mid2: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: common + LIGHT + `precision highp sampler2D;uniform sampler2D hMap,rMap,fMap,soil;uniform vec2 mid2;attribute vec2 no;varying vec3 col,at_,bud;varying float d;${shape}
      void main(){vec2 c=floor(mid2/${GAP}),ij=no+${M.toFixed(1)}*floor((c-no)/${M.toFixed(1)}+.5),id=mod(ij,997.);float r1=hs(id+.31),r2=hs(id*1.7+4.1),r3=0.;vec2 p=(ij+vec2(r1,r2))*${GAP};
        vec2 uv=p/S+.5;float much=textureLod(soil,uv,0.).r;vec4 q=textureLod(nMap,uv,0.);vec2 nn=q.rg*2.-1.;float rim=1.-smoothstep(.72,1.,length(p-mid2)/${R.toFixed(1)}),patch_=ns(p*.11)*.6+ns(p*.43)*.4;
        float high=(.30+.42*r2+.45*patch_)*rim*smoothstep(.03,.14,much-r1*.72*step(r1,.98)+.02)*smoothstep(.62,.40,length(nn));vec3 w=vec3(p.x,0.,p.y);if(high<.06){gl_Position=vec4(2.,2.,2.,1.);return;}w.y=land(p)+bump(p);if(w.y<2.1){gl_Position=vec4(2.,2.,2.,1.);return;}
        // here and there flowers, in drifts of one colour: of the three blades one becomes a thin stem and one the cup on top of it
        float drift_=ns(p*.043+31.),bl=step(.56,drift_)*step(1.-.30*smoothstep(.56,.75,drift_),hs(id+3.7))*step(.5,much)*step(position.z,1.5),cup=bl*step(position.z,.5),z3=position.z*(1.-bl);r3=hs(id+17.7+z3*3.);high*=1.+.12*bl+.45*smoothstep(.62,.85,ns(p*.021+9.));float turn=r3*6.283+z3*2.09,y=position.y;y=mix(y*(1.-.18*bl),.82,cup);vec2 f=vec2(cos(turn),sin(turn));vec2 root=f*(.10+.14*r3);
        // gusts run over the meadow; a foot, a landing or a flier just above presses the blades down and outwards
        float gust=ns(p*.045-vec2(time*.9,time*.55)),wave=sin(time*2.6+p.x*.35+p.y*.22+r1*2.);vec2 lean=vec2(.8,.6)*(gust*gust*1.05+.13*wave*(.4+gust))+f*(.28+.30*r3);vec2 off=p-shade.xy;float l=length(off),press=(1.-smoothstep(.25,1.25+shade.z*.35,l))*smoothstep(.02,.35,shade.w);lean=mix(lean,off/max(l,.05)*1.5,press);
        float h=high*(1.-.55*press);w.xz+=root+lean*h*y*y*.62;w.y+=h*y*(1.-.24*dot(lean,lean)*y)-.04;vec3 v=normalize(cameraPosition-w);vec2 side=vec2(-v.z,v.x)/max(length(v.xz),.01);w.xz+=mix(vec2(-f.y,f.x),side,.55)*position.x*(.030+.018*r1)*(1.-.65*bl)*(1.-cup)*(1.+.02*distance(w,cameraPosition));
        // the cup is a five-sided disc that looks at the camera and a little up; its petals are painted on it below
        bud=vec3(0.);if(cup>.5){vec2 e=position.y<.25?vec2(position.x*.73,-1.):position.y<.75?vec2(sign(position.x)*1.18,.38):vec2(0.,1.24);bud=vec3(e,1.);float a=r2*6.283;e=mat2(cos(a),sin(a),-sin(a),cos(a))*e;vec3 sd=normalize(vec3(side.x,0.,side.y)),up=normalize(cross(sd,normalize(v+vec3(0.,.5,0.))));w+=(sd*e.x+up*e.y)*(.042+.022*r1)*(1.+.035*distance(w,cameraPosition));}
        vec3 ground=textureLod(gMap,uv,2.).rgb;float hot=max(ground.r,max(ground.g,ground.b));col=ground*mix(.62,1.42+.35*r2,y*y*.75+y*.25);col=mix(col,col*vec3(1.25,1.12,.62),.55*smoothstep(.55,.8,patch_)*y);
        float pick=fract(floor(ns(p*.017+70.)*9.)*.381966);vec3 petal=pick<.25?vec3(1.,.80,.16):pick<.5?vec3(.95,.34,.50):pick<.75?vec3(.58,.42,1.):vec3(.96,.95,1.);col=mix(col,petal*petal,cup);
        vec3 n=normalize(vec3(nn.x,1.,nn.y)+vec3(f.x,0.,f.y)*.35);float s=sunOn(w,landAt(w),false),lt=.40+.60*smoothstep(-.05,.45,dot(n,sunDir)),thru=pow(max(dot(-v,sunDir),0.),4.)*y;
        col*=mix(vec3(.50,.50,.62),mix(vec3(1.),hor,.25),.35)*.66*amb*mix(vec3(1.),vec3(.72,.86,1.35),night)+sunCol*(lt*.76+thru*.9)*s;d=distance(w,cameraPosition);at_=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: common + `varying vec3 col,at_,bud;varying float d;void main(){vec3 c=col;if(bud.z>.5){float q=length(bud.xy),k=abs(cos(atan(bud.x,bud.y)*2.5));c=mix(c*mix(.45,1.,smoothstep(.10,.45,k+.35*(1.-q))),vec3(.95,.52,.06)*max(col.r,max(col.g,col.b))*1.1,smoothstep(.40,.30,q));}gl_FragColor=vec4(fogged(c,d,at_),1.);
      #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; const look = new THREE.Vector3();
  return { mesh, mow, tufts: M * M, soil, update(camera, on) { mesh.visible = on; if (!on) return; g.instanceCount = M * M / 4 * gfx.pick(0, 2, 3, 4); if (stale) { stale = false; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) soil[j * N + i] = at(i, j); tex.needsUpdate = true; } camera.getWorldDirection(look).setY(0).normalize(); u.mid2.value.set(camera.position.x + look.x * R * 0.72, camera.position.z + look.z * R * 0.72); } };
}
