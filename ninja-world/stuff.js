// What things are made of, worked out dot by dot from where they are, so that no picture has to be loaded and no two houses or rocks look the same.
//   STRATA   strata(p, soft)   layers of rock, folded and tilted: a colour to multiply with. soft: how blurred the edges are, more from far away
//   STUFF    needs vStuff, vIn (kit.js). pattern() gives plaster with bricks showing through, planks, wood grain, stone blocks, three kinds of rock
//   ROOM     room() the room behind a window (interior mapping): the look goes on through the glass until it meets a wall that is not there, so the room moves right when one walks past
//   KINDS    which painted colours count as which stuff; tint carries it: 1 plaster, 2 wood, 3 stone, 4 boulder, 5 layered rock, 6 window
export const KINDS = { '#f3e3c2': 0.02, '#7a4f38': 0.04, '#4a2f24': 0.04, '#8a5c42': 0.04, '#8a5c3c': 0.04, '#a4744e': 0.04, '#8d8478': 0.06, '#7d7468': 0.06, '#9a8f84': 0.06, '#a09788': 0.06, '#9d9386': 0.06, '#a9a7a2': 0.06, '#7d7276': 0.06 }, LAYERED = 0.08, PANE = -0.5;
export const STRATA = `/* steps of the golden ratio give each layer its own tone, never like its neighbour, and cost next to nothing */vec3 strata(vec3 p,float soft){float y=p.y+ns(p.xz*.021)*9.+ns(p.xz*.11+p.y*.02)*1.7+dot(p.xz,vec2(.035,.02)),a=y/5.3,b=y/1.35,i=floor(a),j=floor(b),f=a-i,g=b-j,e=clamp(soft,.05,.9),h=clamp(soft*3.,.10,.95);
      float v0=fract(i*.618034),v1=fract(v0+.618034),w0=fract(j*.754878),w1=fract(w0+.754878),v=mix(v0,v1,smoothstep(1.-e,1.,f)),w=mix(w0,w1,smoothstep(1.-h,1.,g)),fine=1.-smoothstep(.15,.5,soft);
      float gap=smoothstep(1.-e*2.2,1.-e*.6,f)*step(.42,v1)*(1.-soft);return vec3(1.)+(v-.5)*vec3(.62,.46,.32)+(w-.5)*.26*fine-gap*.30;}
    `;
// q: where on the window, in metres from its middle. d: where the look goes, z into the room. s: a number of its own for every window
export const ROOM = `vec3 room(vec2 q,vec3 d,float s,float t){vec3 o=vec3(q,0.),half_=vec3(2.2,1.3,0.);float deep_=2.3+s;vec3 e=1./(abs(d)+1e-4);float kx=(half_.x-o.x*sign(d.x))*e.x,ky=(half_.y-o.y*sign(d.y))*e.y,kz=deep_*e.z,k=min(kx,min(ky,kz));vec3 p=o+d*k,n,c;
      float a=fract(s*7.31),b=fract(s*3.77);vec3 wall=mix(vec3(.62,.42,.24),mix(vec3(.34,.46,.40),vec3(.60,.30,.22),step(.66,a)),step(.33,a));
      if(k==kz){n=vec3(0.,0.,-1.);c=wall*(1.-.14*step(.86,fract(p.x*1.6)));
        // a shelf with jars and books, or a scroll on the wall
        vec2 h=p.xy-vec2((b-.5)*1.6,.1);if(a>.5){if(abs(h.x)<.8&&abs(h.y)<.75){float r=h.y*2.6+2.,i=floor(r),x=h.x*7.,j=floor(x),m=hs(vec2(j+i*17.,s*91.));c=vec3(.16,.08,.05);if(fract(r)<.35+.5*m&&fract(r)>.08&&fract(x)>.12&&m>.18)c=mix(vec3(.75,.24,.16),mix(vec3(.90,.72,.35),vec3(.22,.46,.52),step(.7,m)),step(.42,m));}}
        else if(abs(h.x)<.33&&abs(h.y)<.72){c=vec3(.92,.86,.70);if(abs(h.y)>.62)c=vec3(.40,.12,.10);else if(length(vec2(h.x,h.y-.12))<.17)c=vec3(.75,.12,.08);else if(abs(h.x)<.03&&h.y<-.1)c=vec3(.12);}}
      else if(k==kx){n=vec3(-sign(d.x),0.,0.);c=wall*.88*(1.-.16*step(.88,fract(p.z*1.4)));}
      else if(d.y<0.){n=vec3(0.,1.,0.);c=vec3(.50,.29,.15)*(.82+.25*hs(vec2(floor(p.x*3.),s*31.)))*(1.-.4*step(.94,fract(p.x*3.)));}
      else{n=vec3(0.,-1.,0.);c=vec3(.26,.15,.09)*(1.-.45*step(.72,fract(p.x*1.1)));}
      // one lamp under the ceiling. What it lights gets darker with the square of the distance
      vec3 l=vec3((a-.5)*1.6,.62,1.25);vec3 v=l-p;float r2=dot(v,v),flick=.94+.06*sin(t*5.+s*50.)*sin(t*3.1+s*20.);vec3 lamp=heat(2350.),lit=c*lamp*(.42+2.9*max(dot(n,v)*inversesqrt(r2),0.)/(.35+r2))*flick;
      float u=dot(l-o,d);vec3 m=o+d*u-l;float g=dot(m,m);lit=mix(lit,heat(3100.)*1.7,smoothstep(.030,.022,g));lit+=lamp*.045/(g+.05)*step(0.,u);
      // somebody at home, in front of the lamp
      if(b>.45){float z=1.7,w=z*e.z;vec2 h=(o+d*w).xy-vec2(sin(t*.23+s*40.)*.7,-.62);float man=min(length(h-vec2(0.,.78))-.19,max(abs(h.x)-.27+.10*smoothstep(-.2,.6,h.y),abs(h.y+.10)-.66));if(w<k)lit=mix(lit,vec3(.075,.040,.035)+lit*.12,smoothstep(.02,0.,man));}
      return lit;}
    `;
export const STUFF = STRATA + `float stuffH=0.;vec3 pattern(float kind,float own,float near_,vec3 col){vec3 l=normalize(cross(dFdx(vIn),dFdy(vIn))+1e-9);bool side=abs(l.y)<.7;float u=abs(l.x)>abs(l.z)?vIn.z:vIn.x,y=vIn.y;vec3 c=vec3(1.);
      if(kind<1.5){if(side){if(own>.80){float x=u*2.4,i=floor(x),f=fract(x);c*=.90+.18*hs(vec2(i,own*37.))+.10*(ns(vec2(u*14.,y*.9))-.5);c*=1.-.42*step(.93,f);stuffH=-.8*step(.93,f);}
          else{float m=ns(vec2(u,y)*.62+own*41.)+.28*ns(vec2(u,y)*2.6),k=smoothstep(.93,.97,m+.10*step(y,1.3));if(k>0.){vec2 q=vec2(u/.52,y/.24);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 f=fract(q),g=min(f,1.-f)*vec2(.52,.24);float j=smoothstep(.012,.035,min(g.x,g.y));vec3 br=mix(vec3(.66,.52,.42),vec3(.78,.40,.30)*(.80+.40*hs(vec2(floor(q.x),r))),j);c=mix(c,br,k);stuffH=k*(j-1.2)*.55;}c*=1.-.12*smoothstep(.62,.40,ns(vec2(u*.8,y*.35)+own*9.));}}}
      else if(kind<2.5){float g=ns(vec2(dot(vIn.xz,vec2(9.,7.)),y*1.3)+own*20.);c*=.84+.32*g;stuffH=g*.5;}
      else if(kind<3.5){vec2 q=side?vec2(u/.95,y/.46):vIn.xz/vec2(.95,.6);float r=floor(q.y);q.x+=.37*r;vec2 f=fract(q),g=min(f,1.-f)*vec2(.95,.46);float j=smoothstep(.015,.05,min(g.x,g.y));c*=(.86+.26*hs(vec2(floor(q.x),r+own*50.)))*mix(.66,1.,j);stuffH=j*.5;float m=smoothstep(.55,.70,ns((side?vec2(u,y):vIn.xz)*1.1+own*30.)+(side?-.12:.02));c=mix(c,vec3(.62,.90,.42),m*.55);}
      else if(kind<4.5){if(own<.38){float g=hs(floor(vIn.xz*9.+vIn.y*7.));c*=1.+.20*step(.86,g)-.20*step(g,.14);}else if(own<.72){vec3 s=strata(vIn*3.2+own*70.,.10);c*=mix(vec3(1.),s,.9);}else c*=.86+.30*ns(vIn.xz*1.7+vIn.y*2.3);float grey=max(col.r,max(col.g,col.b))-min(col.r,min(col.g,col.b)),m=smoothstep(.50,.66,ns(vIn.xz*1.4+own*30.)+l.y*.0)*smoothstep(.25,.75,abs(l.y))*step(vIn.y,9.)*(1.-smoothstep(.45,.62,dot(col,vec3(.33))))*(1.-smoothstep(.16,.30,grey))*step(.3,own);c=mix(c,vec3(.50,.86,.30),m*.8);}
      return mix(vec3(1.),c,near_);}
    `;
