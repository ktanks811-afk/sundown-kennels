"""The bare fighter in fine detail: head, eyes, face paint, trunk, hands, legs and feet, in a file of their own: ../../flesh.glb, laid out like wardrobe.glb.
   python3 flesh.py              builds everything        python3 flesh.py head hands Kind    builds these again
ninja-wardrobe.js takes a piece from here in place of the plain one of the same name in wardrobe.glb. The plain ones stay as they are for slow phones.
Rules: bones, height and the outer line of the body stay within a few millimetres of the plain shapes in parts.py, because every piece of clothing was fitted to those.
Needs pip bpy scikit-image scipy."""
import sys; sys.dont_write_bytecode = True
import os, json, struct, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wardrobe as W, parts as P
from wardrobe_lib import *
HB=['Head']
sub=lambda d,e,k:smax(d,-e,k)

# ---------- head, at natural size like parts.head_
def head_(q):
    q=ab(q)
    d=ell(q,(0,.020,1.728),(.091,.108,.104))
    d=smin(d,ell(q,(0,-.022,1.684),(.075,.075,.086)),.04)
    d=smin(d,cone(q,(.010,-.056,1.610),(.057,.004,1.646),.023,.022),.026)              # jaw, with a corner under the ear
    d=smin(d,ell(q,(0,-.079,1.6035),(.021,.0165,.0165)),.022)                            # chin
    d=smin(d,ell(q,(0,-.064,1.634),(.033,.0245,.026)),.030)                              # round the teeth
    d=smin(d,ell(q,(.051,-.057,1.673),(.020,.020,.0140),rot('y',16)),.034)               # cheekbone
    d=smin(d,ell(q,(.034,-.0885,1.7145),(.031,.0100,.0072),rot('y',-13)),.016)           # brow
    d=sub(d,ell(q,(.0335,-.1125,1.6945),(.021,.0155,.0100)),.012)                        # eye socket
    d=smin(d,cone(q,(0,-.0930,1.703),(0,-.1125,1.6625),.0042,.0072),.012)                # bridge and tip of the nose
    d=smin(d,ell(q,(.0092,-.1010,1.6590),(.0060,.0095,.0058)),.005)                      # wings
    d=sub(d,ell(q,(.0052,-.1060,1.6530),(.0028,.0050,.0030)),.003)                       # nostrils
    d=smin(d,ell(q,(.0050,-.0868,1.6345),(.0150,.0062,.0036),rot('y',9)),.0050)          # lips
    d=smin(d,ell(q,(0,-.0852,1.6238),(.0150,.0066,.0046)),.0055)
    d=sub(d,ell(q,(0,-.0925,1.6292),(.0225,.0045,.0011)),.0022)
    d=sub(d,ell(q,(0,-.0905,1.6155),(.0130,.0060,.0035)),.006)                           # above the chin
    d=smin(d,cone(q,(0,.012,1.606),(0,.012,1.560),.042,.032),.03)
    e=ell(q,(.093,.018,1.690),(.0135,.026,.036),rot('x',-12)); ear=sub(e,ell(q,(.105,.011,1.693),(.0095,.0165,.0245),rot('x',-12)),.004)
    ear=smin(ear,ell(q,(.0985,.0175,1.690),(.0036,.0058,.0165),rot('x',-20)),.004); ear=sub(ear,ell(q,(.102,.006,1.683),(.0065,.0055,.0080)),.003)
    return smin(d,ear,.010)
def head(p): return head_(hp(p))*HS

# ---------- trunk and arms
def torso_(p):
    q=ab(p)
    d=ell(q,(0,.012,1.315),(.156,.110,.185))
    d=smin(d,ell(q,(.105,.035,1.315),(.082,.078,.155),rot('y',10)),.045)                 # lats
    d=smin(d,ell(q,(0,.008,1.10),(.120,.084,.17)),.05); d=smin(d,ell(q,(0,.012,.97),(.148,.105,.11)),.05)
    d=smin(d,ell(q,(.078,-.070,1.374),(.084,.050,.060),rot('y',16)),.010)                # chest
    d=sub(d,cone(q,(0,-.125,1.425),(0,-.120,1.330),.0035,.0045),.012)                    # breastbone
    for z,r,x in((1.252,.0255,.033),(1.197,.0255,.032),(1.142,.0265,.031),(1.075,.036,.029)): d=smin(d,ell(q,(x,-.078,z),(.0295,.0250,r)),.006)
    d=sub(d,cone(q,(0,-.112,1.27),(0,-.103,1.03),.0025,.0025),.007)                      # line down the belly
    for z,x in((1.255,.112),(1.222,.110),(1.190,.105)): d=smin(d,ell(q,(x,-.052,z),(.012,.030,.0125),rot('y',-28)),.009)   # ribs' teeth
    d=smin(d,ell(q,(.095,-.046,1.105),(.028,.044,.060),rot('y',-10)),.014)               # obliques
    d=sub(d,cone(q,(.112,-.070,1.035),(.045,-.106,.965),.003,.004),.010)
    d=smin(d,cone(q,(.012,-.058,1.468),(.150,-.018,1.482),.0085,.0085),.012)             # collar bones
    d=smin(d,cone(q,(.03,.03,1.535),(.175,.015,1.468),.040,.038),.045)                   # traps
    d=smin(d,ell(q,(.090,.095,1.395),(.066,.034,.075),rot('y',-18)),.022)                # shoulder blades
    d=smin(d,cone(q,(.030,.098,1.24),(.030,.090,1.02),.022,.024),.018); d=sub(d,cone(q,(0,.128,1.44),(0,.122,1.02),.004,.005),.016)   # along the spine
    d=smin(d,cone(q,(0,.022,1.45),(0,.008,1.60),.058,.043),.045)
    d=smin(d,cone(q,(.014,-.047,1.470),(.046,.002,1.572),.0125,.0105),.010)              # the cords of the neck
    d=smin(d,ell(q,(0,-.043,1.540),(.0085,.0080,.0120)),.008)
    return d
def arms_(p):
    a=arm(p)
    d=cone(a,(0,0,0),(UA,0,0),.045,.038)
    d=smin(d,ell(a,(.008,-.030,.004),(.078,.036,.060),rot('z',-6)),.012); d=smin(d,ell(a,(.018,.002,.022),(.082,.044,.054)),.007); d=smin(d,ell(a,(.008,.034,.002),(.074,.036,.056),rot('z',6)),.010)   # three heads of the shoulder
    d=smin(d,ell(a,(.158,-.0240,.006),(.070,.0335,.0385)),.009)                          # biceps
    d=smin(d,ell(a,(.128,.0230,.012),(.080,.0330,.0370)),.009); d=smin(d,ell(a,(.150,.0230,-.016),(.078,.0310,.0330)),.007)   # triceps
    d=smin(d,cone(a,(UA,0,0),(UA+FA-.004,0,0),.037,.0282),.024)
    d=smin(d,ell(a,(UA+.060,-.016,.012),(.088,.0270,.0330),rot('z',5)),.010); d=smin(d,ell(a,(UA+.075,.014,.012),(.092,.0250,.0320)),.007); d=smin(d,ell(a,(UA+.070,.002,-.016),(.085,.0300,.0260)),.010)   # forearm
    d=smin(d,ell(a,(UA-.002,.034,-.004),(.017,.013,.015)),.012)                          # elbow
    d=smin(d,ell(a,(UA+FA-.018,.016,.014),(.012,.011,.013)),.010)                        # wrist bone
    return d
# clothes were fitted to the plain body: nothing stands further out than this
def within(d,old,m): return smax(d,old-m,.003)
def body(p): return smin(within(torso_(p),P.torso(p),.0010),within(arms_(p),P.arms(p),.0020),.026)
def hands(p):
    a=arm(p)-V(UA+FA,0,0)
    d=cone(a,(-.03,0,0),(.02,0,0),.0235,.0268)
    d=smin(d,box(a-V(.053,.002,0),(.046,.0435,.0165),.014),.022)
    d=smin(d,ell(a,(.040,-.026,-.013),(.034,.018,.014),rot('z',-22)),.012); d=smin(d,ell(a,(.040,.030,-.011),(.036,.014,.013)),.010)     # pads of the palm
    d=sub(d,ell(a,(.060,.002,-.027),(.028,.020,.011)),.010)
    for i,y in enumerate((-.0345,-.0115,.0115,.0345)):
        L=(.040,.045,.042,.034)[i]; s=.098-(.004 if i in(0,3) else 0)-(.006 if i==3 else 0); k=.93 if i==3 else 1.; y1,y2=y*1.06,y*1.08
        A,B_,C_,E_=(s-.02,y,0),(s+L,y1,-.005),(s+L*1.45,(y1+y2)/2,-.0115),(s+L*1.85,y2,-.017)
        f=smin(cone(a,A,B_,.0112*k,.0100*k),cone(a,B_,C_,.0100*k,.0092*k),.002); f=smin(f,cone(a,C_,E_,.0092*k,.0084*k),.002)
        f=smin(f,ell(a,V(*B_)+V(0,0,.0030),(.0095,.0098*k,.0092*k)),.004); f=smin(f,ell(a,V(*C_)+V(0,0,.0016),(.0070,.0088*k,.0082*k)),.003)   # joints
        n=ell(a,V(*E_)+V(.0010,0,.0078*k),(.0085,.0062*k,.0030)); f=np.minimum(sub(f,ell(a,V(*E_)+V(.0010,0,.0090*k),(.0095,.0072*k,.0032)),.0012),n)     # nails
        d=smin(d,f,.0030); d=smin(d,ell(a,(s-.004,y,.0085),(.0125,.0098,.0090)),.006)                                                        # knuckles
        d=smin(d,cone(a,(.020,y*.45,.0150),(s-.008,y,.0140),.0030,.0034),.006)                                                                # cords on the back
    t=smin(cone(a,(.022,-.030,-.006),(.060,-.060,-.014),.0165,.0125),cone(a,(.060,-.060,-.014),(.096,-.070,-.021),.0118,.0098),.004)
    t=smin(t,ell(a,(.060,-.0610,-.0125),(.0110,.0118,.0122)),.004); e=V(.094,-.0705,-.0205); u=V(.10,-.35,.93)*.0092
    t=np.minimum(sub(t,ell(a,e+u,(.0105,.0074,.0050)),.0012),ell(a,e+u*.86,(.0092,.0060,.0036)))
    return smin(d,t,.009)

# ---------- legs and feet
globals_legs=legs                                            # the plain ones of wardrobe_lib.py
def legs(p):
    q=ab(p); d=cone(q,(.098,.008,.93),(.140,-.002,.53),.086,.056)
    d=smin(d,ell(q,(.118,-.040,.72),(.040,.040,.165),rot('y',5)),.016); d=smin(d,ell(q,(.158,-.012,.70),(.034,.048,.165),rot('y',4)),.012); d=smin(d,ell(q,(.108,-.022,.610),(.027,.034,.070),rot('y',8)),.010)   # thigh
    d=smin(d,ell(q,(.128,.040,.70),(.050,.036,.160),rot('y',5)),.018)
    d=smin(d,ell(q,(.1445,-.040,.492),(.026,.020,.030)),.012); d=smin(d,ell(q,(.145,-.008,.485),(.047,.046,.058)),.022)                 # knee
    k=cone(q,(.146,.0,.46),(.155,.018,.10),.046,.031); k=smin(k,ell(q,(.132,.034,.325),(.034,.044,.095),rot('y',2)),.014); k=smin(k,ell(q,(.174,.032,.340),(.031,.042,.090),rot('y',2)),.010)
    k=smin(k,cone(q,(.146,-.034,.43),(.152,-.006,.13),.012,.012),.016); k=smin(k,cone(q,(.155,.052,.20),(.155,.046,.09),.0100,.0110),.016)
    return smin(smin(d,k,.026),ell(q,(0,.012,.97),(.148,.105,.10)),.05)
def foot(p):
    q=ab(p); f=cone(q,(.155,.036,.040),(.160,-.080,.036),.035,.031); f=smin(f,cone(q,(.140,-.030,.040),(.146,-.110,.028),.026,.024),.02); f=smin(f,cone(q,(.172,-.040,.030),(.184,-.110,.024),.022,.019),.02)
    f=smin(f,cone(q,(.155,.018,.12),(.155,.024,.05),.033,.035),.028); f=smin(f,ell(q,(.122,.012,.088),(.012,.014,.014)),.012); f=smin(f,ell(q,(.189,.018,.080),(.012,.014,.014)),.012)      # ankles
    for x,y,l,r in((.143,-.122,.050,.0150),(.1605,-.126,.045,.0108),(.1735,-.122,.040,.0102),(.1850,-.115,.034,.0098),(.1955,-.106,.028,.0094)):
        t=smin(cone(q,(x,y,.022),(x+.002,y-l*.55,.0185),r*.92,r*.86),ell(q,(x+.002,y-l*.75,.0155),(r,r*1.25,r*.98)),.004); f=smin(f,np.maximum(t,-9),.005)
        f=sub(f,ell(q,(x+.002,y-l*.75-r*.35,.0155+r*1.02),(r*.66,r*.75,r*.22)),.001)
    return smax(f,-p[...,2],.006)

# ---------- meshes: like solid(), with finer shade in the folds and normals that keep every step
def fine(f,lo,hi,rig,tris,zones=(),h=.004,sym=True,base=SKINZ,also=()):
    lo,hi=list(lo),list(hi)
    if sym: lo[0]=-.0001
    v,t=field_mesh(f,lo,hi,h)
    if sym:
        v,t=decimate(v,t,tris//2); wall=(v[t][:,:,0]<.0026).all(1); t=t[~wall]; near=v[:,0]<.0026; v[near,0]=0; n=len(v); m=v*[-1,1,1]; ix=np.arange(n); ix2=np.where(near,ix,ix+n); v=np.concatenate([v,m]); t=np.concatenate([t,ix2[t][:,::-1]])
    else: v,t=decimate(v,t,tris)
    v,t,zone=colour(v,t,base,zones); cn,g=corner_normals(f,v,t); a=np.zeros(len(v))
    for s,k in((.0045,.34),(.012,.34),(.032,.26)):
        q=v+g*s; d=f(q)
        for F in also: d=np.minimum(d,F(q))
        a+=np.clip(s-d,0,s)/s*k
    return v,t,cn,zone,1-np.clip(a,0,.85),(rig(v) if callable(rig) else weights(v,rig))
def bake(parts):
    R_,F_,o=[],[],0
    for v,f,cn,zone,ao,w in parts:
        v=v[f].reshape(-1,3); n=cn.reshape(-1,3); z=np.repeat(zone,3); a=ao[f].reshape(-1); w=w[f].reshape(-1,w.shape[1]); k=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,k,1); ww/=np.maximum(ww.sum(1,keepdims=True),1e-9); W8=np.round(ww*255).astype(int); W8[:,0]+=255-W8.sum(1)
        rec=np.concatenate([np.round(v*25000).astype(np.int32),np.round(n*60).astype(np.int32)*2,z[:,None],np.round(a*63).astype(np.int32)[:,None]*4,np.where(W8>0,k,0),W8],1)
        u,i=np.unique(rec,axis=0,return_inverse=True); i=i.reshape(-1,3); i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]; R_.append(u); F_.append(i+o); o+=len(u)
    R=np.concatenate(R_); F=np.concatenate(F_); assert len(R)<65536; b=np.zeros((len(R),20),np.uint8)
    b[:,:6]=(R[:,:3]&65535).astype('<u2').view(np.uint8).reshape(-1,6); b[:,6]=R[:,6]; b[:,7]=np.clip(R[:,7],0,255); b[:,8:11]=np.clip(R[:,3:6],-127,127).astype(np.int8).view(np.uint8); b[:,12:16]=R[:,8:12]; b[:,16:20]=R[:,12:16]; return b,F.astype('<u2')

# ---------- eyes: an eye white in the shade of its lid, a ringed iris that is darker on top, lashes, the fold of the lid and a brow with loose hairs
def eyeset(name,wide=1.,tall=1.,slant=0.,lid=0.,brow=0.,bw=1.,iris=1.,dot=False):
    def proj(x,z,off):
        y=np.full(x.shape,-.20)
        for _ in range(40): y=y+head_(np.stack([x,y,z],-1))*.8
        return np.stack([x,y-off,z],-1)
    def mk():
        R=[]
        def strip(s,xs,lo,hi,off,zone,rows=4,ao=(1.,1.)):                                # ao: at the lower and the upper edge
            t=np.linspace(0,1,rows)[:,None]; v=proj(np.broadcast_to(xs,(rows,len(xs)))*1.,lo+(hi-lo)*t,off).reshape(-1,3); v[:,0]*=s; n=len(xs); f=[]
            for r in range(rows-1):
                for i in range(n-1): a=r*n+i; q=[(a,a+1,a+n+1),(a,a+n+1,a+n)]; f+=q if s>0 else [x[::-1] for x in q]
            v=(v-HO)*HS+HO; f=np.array(f); R.append((v,f,corner_normals(head,v,f)[0],np.full(len(f),zone),np.repeat(np.interp(t[:,0],[0,1],ao),n),weights(v,HB)))
        for s in(1,-1):
            x0,x1=.0367-.0222*wide,.0367+.0223*wide; x=np.linspace(x0,x1,19); k=(x-x0)/(x1-x0); mid=1.6935
            top=mid+(-.003+.0128*k+.0055*np.sin(np.pi*np.clip(k*.92+.06,0,1)))*tall+slant*(k-.5); bot=mid+(-.0053-.0062*np.sin(np.pi*np.clip(k*.92+.04,0,1))**.8+.0075*k)*tall+slant*(k-.5); top=np.minimum(top,mid+.012-lid) if lid else top; top=np.maximum(top,bot+.0004)
            strip(s,x,bot,top,.0012,EYEW,5,(1.,.10))
            def disc(cx,cz,rx,rz,off,zone,n=17,ao=(1.,1.),lo_=-1.,hi_=1.):
                xs=cx+rx*np.cos(np.linspace(np.pi,0,n)); h=rz*np.sqrt(np.maximum(1-((xs-cx)/rx)**2,0)); T_=np.interp(xs,x,top); B_=np.interp(xs,x,bot); lo=np.clip(cz+np.maximum(-h,lo_*rz),B_,T_); hi=np.clip(cz+np.minimum(h,hi_*rz),B_,T_); strip(s,xs,lo,np.maximum(hi,lo+1e-5),off,zone,4,ao)
            i=iris; disc(.0345,mid,.0108*i,.0138*i,.0018,DARK); disc(.0345,mid-.0007,.0093*i,.0121*i,.0022,IRIS,ao=(1.,.0))
            if not dot:
                disc(.0345,mid,.0040*i,.0062*i,.0026,DARK); disc(.0345+.0040*s,mid+.0052,.0030,.0033,.0031,EYEW,9); disc(.0345-.0042*s,mid-.0062*i,.0015,.0017,.0031,EYEW,7)
            lx=np.linspace(x0-.0025,x1+.0040,23); kk=(lx-lx[0])/(lx[-1]-lx[0]); lt=np.interp(lx,x,top)+np.maximum(lx-x1,0)*.95; th=np.sin(np.pi*np.clip(kk*.72+.10,0,1)); end=np.clip((lx[-1]-lx)/.004,0,1)
            strip(s,lx,lt-.0013*end,lt+.0004+(.0010+.0032*th)*end,.0036,DARK,3)
            for u,l in((.80,.0042),(.92,.0050)):                                          # two loose lashes
                c=x0+(x1-x0)*u; fx=np.linspace(c-.0016,c+l,6); g=np.linspace(0,1,6); fz=np.interp(c,x,top)+.0020+g*l*.80; strip(s,fx,fz-.0011*(1-g),fz+.0011*(1-g)+1e-5,.0037,DARK,2)
            lb=np.interp(lx[4:20],x,bot); w=np.sin(np.pi*np.linspace(.12,.98,16)); strip(s,lx[4:20],lb-.0004-.0011*w,lb+.0004,.0030,DARK,2)
            cx=np.linspace(x0+.004,x1+.001,15); ck=np.linspace(0,1,15); cz=np.interp(cx,x,top)+.0052+.0012*np.sin(np.pi*ck); strip(s,cx,cz-.00055*np.sin(np.pi*ck),cz+.00055*np.sin(np.pi*ck)+1e-5,.0016,LEATHER,2)     # fold of the lid
            bx=np.linspace(.0100,.0680,22); bk=(bx-.010)/.058; zb=lambda b:1.7015+.0290*b-.014*np.maximum(b-.68,0)*3+brow*(.5-b)*.03+max(0,(tall-1)*.008); wb=(.0056*(1-bk**2.4)*np.minimum(1,.45+bk*4))*bw+.0004
            strip(s,bx,zb(bk)-wb,zb(bk)+wb,.0040,HAIRZ,3,(.35,1.))
            for b,l in((.10,.0090),(.28,.0085)):                                          # hairs that leave the line
                fx=np.linspace(.010+.058*b,.010+.058*b+l,6); g=np.linspace(0,1,6); w0=.0056*(1-b**2.4)*bw; fz=zb(np.full(6,b))+w0*.55+g*(.0290/.058*l+.0024); strip(s,fx,fz-.0017*(1-g),fz+.0010*(1-g)+1e-5,.0043,HAIRZ,2,(1.,1.))
        return R
    return ('eyes',name,mk)

I=[('base','head',lambda:[fine(head,(0,-.15,1.55),(.13,.17,1.88),HB,5200,h=.0030)]),
   ('base','trunk',lambda:[fine(body,(0,-.18,.93),(.68,.18,1.66),W.TORSO+S2('LowerArm','Hand'),6400,h=.0048)]),
   ('base','hands',lambda:[fine(hands,(0,-.10,.90),(.80,.10,1.16),HANDS,5600,h=.0026)]),
   ('base','legs',lambda:[fine(lambda p:smax(within(legs(p),globals_legs(p),.0010),p[...,2]-1.0,.01),(0,-.14,.07),(.24,.15,1.02),LEGS+S2('Foot'),2600,[(DARK,W.above(.72))],h=.005)]),
   ('base','feet',lambda:[fine(lambda p:smax(within(foot(p),footf(p),.0015),p[...,2]-.125,.004),(0,-.215,-.01),(.25,.10,.14),FEET,2400,h=.0032)]),
   eyeset('Fierce'),eyeset('Sharp',1.05,.78,.002,0,-.25),eyeset('Calm',1.,.85,-.002,.003,.75,.8),eyeset('Round',.96,1.35,-.002,0,.8,.8,1.12),eyeset('Narrow',1.08,.55,.003,0,-.1),eyeset('Sleepy',1.,1.05,-.003,.0085,.9,.8),eyeset('Heavy brow',1.,.85,0,0,-.4,1.6),eyeset('Blank',1.,1.,0,0,0,1.,.45,True),eyeset('Big hero',1.02,1.55,0,0,.4,1.1,1.2),eyeset('Kind',.98,1.15,-.005,0,1.1,.7,1.05)]
def raised(mk): return lambda:[(v-V(0,.0017,0),*r) for v,*r in mk()]
I+=[(x[0],x[1],raised(x[2])) for x in W.IT if x[0]=='mark']                    # the same drawings, laid on the new face, clear of its flat triangles
def one(i):
    W.head_=head_; P.head=head
    try: b,F=bake(I[i][2]()); return i,b.tobytes(),F.tobytes(),len(b),len(F),None
    except Exception: return i,b'',b'',0,0,traceback.format_exc()[-1500:]
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    here=os.path.dirname(os.path.abspath(__file__)); f=os.path.join(here,'../../flesh.glb'); old={}
    if os.path.exists(f):
        d=open(f,'rb').read(); n=struct.unpack('<I',d[12:16])[0]
        for x in json.loads(d[20:20+n])['extras']['items']: o=28+n+x['o']; old[x['s'],x['n']]=(d[o:o+x['v']*20],d[o+x['v']*20:o+x['v']*20+x['t']*6],x['v'],x['t'])
    want=sys.argv[1:]; todo=[i for i,x in enumerate(I) if not want or x[1] in want or x[0] in want]
    with ProcessPoolExecutor(4) as ex:
        for i,b,t,nv,nt,err in ex.map(one,todo):
            if err: print('FAILED',I[i][:2],err)
            else: old[I[i][:2]]=(b,t,nv,nt); print(f'{I[i][0]:6s}{I[i][1]:16s}{nv:6d}v{nt:6d}t',flush=True)
    out=bytearray(); new=[]
    for s,n,_ in I:
        if (s,n) not in old: continue
        b,t,nv,nt=old[s,n]; new.append(dict(s=s,n=n,o=len(out),v=nv,t=nt)); out.extend(b+t); out.extend(b'\0'*(-len(out)%4))
    j=json.dumps(dict(asset=dict(version='2.0',generator='flesh.py'),buffers=[dict(byteLength=len(out))],extras=dict(items=new)),separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
    open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(out))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(out),b'BIN\0')+out); print(len(new),'pieces',round(len(out)/1e6,2),'MB')
