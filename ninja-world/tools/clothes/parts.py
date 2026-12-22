"""Shape definitions for the ninja fighter. Units are metres, Z up, facing -Y, character's left is +X."""
import numpy as np
V=lambda *a: np.array(a,float)
def ell(p,c,r,R=None):
    q=p-np.asarray(c,float)
    if R is not None: q=q@R
    r=np.asarray(r,float); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/r**2,axis=-1)+1e-9
    return k0*(k0-1)/k1
def cone(p,a,b,ra,rb):
    a=np.asarray(a,float); ba=np.asarray(b,float)-a; pa=p-a
    h=np.clip(pa@ba/(ba@ba),0,1)
    return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def box(q,h,r):
    d=np.abs(q)-(np.asarray(h,float)-r)
    return np.linalg.norm(np.maximum(d,0),axis=-1)+np.minimum(d.max(-1),0)-r
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k
    return np.minimum(a,b)-h*h*k/4
def smax(a,b,k): return -smin(-a,-b,k)
def rot(axis,deg):
    t=np.radians(deg);c,s=np.cos(t),np.sin(t)
    return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[axis])
def sstep(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ab(p): q=p.copy(); q[...,0]=np.abs(q[...,0]); return q

D=V(np.cos(np.radians(40)),0,-np.sin(np.radians(40))); N=V(-D[2],0,D[0])
SH=V(.205,.005,1.44); UA,FA=.275,.255
ELB=SH+D*UA; WR=ELB+D*FA
def arm(p):  # u along the arm, y, n up
    q=ab(p)-SH; return np.stack([q@D,q[...,1],q@N],-1)

# ---------- body
def torso(p):
    q=ab(p)
    d=ell(q,(0,.012,1.315),(.158,.112,.185))
    d=smin(d,ell(q,(.105,.035,1.315),(.082,.078,.155),rot('y',10)),.05)
    d=smin(d,ell(q,(0,.008,1.10),(.122,.088,.17)),.06)
    d=smin(d,ell(q,(0,.012,.97),(.148,.105,.11)),.06)
    d=smin(d,ell(q,(.076,-.068,1.372),(.088,.05,.064),rot('y',14)),.018)      # pecs
    for z,r in((1.248,.027),(1.193,.027),(1.138,.027),(1.08,.034)):              # abs
        d=smin(d,ell(q,(.031,-.079,z),(.032,.024,r)),.010)
    d=smin(d,ell(q,(.098,-.045,1.17),(.03,.045,.085),rot('y',-8)),.03)
    d=smin(d,cone(q,(.03,.03,1.535),(.175,.015,1.468),.042,.040),.05)           # traps
    d=smin(d,ell(q,(.09,.095,1.40),(.075,.035,.09)),.04)                        # shoulder blades
    d=smin(d,cone(q,(0,.022,1.45),(0,.008,1.60),.060,.043),.045)                # neck
    d=smin(d,cone(q,(.022,-.045,1.475),(.040,-.002,1.56),.012,.010),.02)
    return d
def arms(p):
    a=arm(p)
    d=ell(a,(.012,0,.006),(.080,.072,.074))                                      # deltoid
    d=smin(d,cone(a,(0,0,0),(UA,0,0),.048,.040),.03)
    d=smin(d,ell(a,(.150,-.022,.004),(.078,.036,.042)),.018)                    # biceps
    d=smin(d,ell(a,(.135,.024,-.004),(.088,.036,.044)),.018)                    # triceps
    d=smin(d,cone(a,(UA,0,0),(UA+FA,0,0),.040,.029),.03)
    d=smin(d,ell(a,(UA+.075,-.005,.010),(.090,.041,.043)),.03)
    return d
def body(p): return smin(torso(p),arms(p),.04)
def hands(p):
    a=arm(p)-V(UA+FA,0,0)
    d=cone(a,(-.03,0,0),(.02,0,0),.029,.027)
    d=smin(d,box(a-V(.055,.002,0),(.047,.045,.019),.016),.025)
    for i,y in enumerate((-.0345,-.0115,.0115,.0345)):
        L=(.040,.045,.042,.034)[i]; s=.098-(.004 if i in(0,3) else 0)-(.006 if i==3 else 0)
        f=cone(a,(s-.02,y,0),(s+L,y*1.06,-.005),.0118,.0108)
        f=np.minimum(f,cone(a,(s+L,y*1.06,-.005),(s+L*1.85,y*1.08,-.017),.0108,.0092))
        d=smin(d,f,.004)
    t=smin(cone(a,(.022,-.030,-.006),(.060,-.060,-.014),.0165,.0135),cone(a,(.060,-.060,-.014),(.096,-.070,-.021),.0130,.0105),.006)
    return smin(d,t,.012)

# ---------- head (authored at natural size, then scaled up a little for a heroic anime look)
HS=1.12; HO=V(0,.01,1.585)
def hp(p): return (p-HO)/HS+HO
def head_(q):
    q=ab(q)
    d=ell(q,(0,.020,1.728),(.091,.108,.104))
    d=smin(d,ell(q,(0,-.022,1.682),(.076,.076,.088)),.04)
    d=smin(d,cone(q,(0,-.052,1.612),(.056,.0,1.648),.026,.026),.035)
    d=smin(d,ell(q,(0,-.078,1.604),(.022,.018,.017)),.025)
    d=smin(d,ell(q,(.050,-.060,1.668),(.022,.022,.016)),.03)
    d=smin(d,cone(q,(0,-.094,1.692),(0,-.111,1.660),.005,.0095),.018)
    d=smin(d,cone(q,(0,.01,1.60),(0,.012,1.55),.05,.048),.03)
    ear=smax(ell(q,(.093,.018,1.690),(.013,.026,.036),rot('x',-12)),-ell(q,(.104,.012,1.692),(.009,.015,.022)),.006)
    return smin(d,ear,.012)
def head(p): return head_(hp(p))*HS
def maskline(q): return 1.668+.10*np.abs(q[...,0])+.05*np.maximum(q[...,1]+.02,0)+ -.006*np.exp(-(q[...,0]/.02)**2)*-1
def mask(p):
    q=hp(p); d=head_(q)
    d=d-.0055-.0012*np.sin(q[...,2]*260+np.abs(q[...,0])*90)*sstep(.0,.05,np.abs(q[...,0]))
    d=smax(d,q[...,2]-maskline(q),.004)
    return smax(d,q[...,1]-.045,.01)*HS
def bandz(q): return 1.752+.18*(q[...,1]+.09)
def band(p):
    q=hp(p); d=smax(head_(q)-.007,np.abs(q[...,2]-bandz(q))-.0135,.004); return d*HS
def crest(p):  # forehead plate with two dragon horns
    q=ab(hp(p)); d=smax(head_(q)-.0125,ell(q,(0,-.09,1.757),(.040,.06,.021)),.004)
    d=smin(d,cone(q,(.012,-.103,1.768),(.030,-.118,1.800),.0065,.0045),.006)
    d=smin(d,cone(q,(.030,-.118,1.800),(.036,-.113,1.835),.0045,.0008),.004)
    return d*HS
def gem(p): return ell(hp(p),(0,-.1035,1.757),(.0085,.010,.0115))*HS
def scalp(p):
    q=hp(p); a=ab(q)
    line=1.765-.62*(q[...,1]+.055)
    line=np.where(q[...,1]>.03,np.maximum(line,1.63),np.maximum(line,1.70))
    return smax(head_(np.stack([a[...,0]*.985,q[...,1],q[...,2]],-1))-.012,line-q[...,2],.012)*HS

# ---------- clothing
def vest(p):
    q=ab(p); z=q[...,2]
    d=torso(p)-.013
    d-=.0022*np.sin(z*95+q[...,0]*50)*sstep(1.30,1.10,z)
    d=smax(d,q[...,0]-(.198-.05*sstep(1.40,1.25,z)*0),.012)
    d=smax(d,1.02-z,.006)
    w=.016+.088*sstep(1.05,1.50,z)
    front=np.maximum(q[...,1]+.0,q[...,0]-w)            # inside the opening when negative
    d=smax(d,-front,.006)
    return smax(d,-cone(q,(0,.012,1.46),(0,.0,1.75),.088,.10),.008)
def strap(p):
    m=V(.80,0,.60); s=np.abs((p-V(0,0,1.27))@m)-.017
    return smax(smax(torso(p)-.0205,s,.005),.98-p[...,2],.01)
def pants(p):
    q=ab(p); z=q[...,2]
    d=ell(q,(0,.012,.97),(.158,.116,.115))
    leg=cone(q,(.098,.005,.93),(.140,-.004,.53),.104,.092)
    leg=smin(leg,ell(q,(.148,.004,.455),(.102,.102,.095)),.05)
    leg=smin(leg,cone(q,(.148,0,.46),(.153,.006,.36),.080,.060),.03)
    th=np.arctan2(q[...,1],q[...,0]-.145)
    leg=leg-.0055*np.sin(z*120+2.2*np.sin(th*2)+1.5*np.cos(th))*sstep(.60,.44,z)-.0045*np.sin(z*46+q[...,0]*40+1.3*np.sin(th*3))*sstep(.40,.60,z)*sstep(.95,.80,z)
    d=smin(d,leg,.045)
    return smax(d,z-1.05,.01)
def belt(p):
    z=p[...,2]; c=1.005+.03*(-p[...,1])
    d=torso(p)-.030-.0035*np.sin((z-c)*170+4*p[...,0])
    return smax(d,np.abs(z-c)-.043,.012)
def knot(p):
    d=ell(p,(.062,-.142,1.000),(.030,.022,.030))
    d=smin(d,ell(p,(.098,-.132,1.022),(.036,.016,.022),rot('y',-28)),.008)
    return smin(d,ell(p,(.028,-.145,1.022),(.034,.014,.020),rot('y',28)),.008)
def shin(p):
    q=ab(p); z=q[...,2]
    d=cone(q,(.150,.004,.42),(.155,.018,.09),.064,.044)
    d=smin(d,ell(q,(.153,.030,.29),(.052,.050,.105)),.03)
    return d,q,z
def boots(p):
    d,q,z=shin(p)
    d=d-.0016*np.abs(np.sin(z*95+q[...,1]*12))
    f=cone(q,(.155,.036,.046),(.163,-.095,.046),.044,.047)
    f=smin(f,cone(q,(.150,-.09,.036),(.148,-.170,.032),.034,.029),.02)
    f=smin(f,cone(q,(.180,-.09,.034),(.190,-.150,.029),.032,.027),.016)
    f=smax(f,-cone(q,(.169,-.215,.06),(.169,-.125,.05),.008,.003),.008)           # split toe
    d=smin(d,f,.05)
    d=smax(d,.0-z,.008)
    return smax(d,z-.385,.006)
def greave(p):
    d,q,z=shin(p)
    top=.385+.030*np.exp(-((q[...,0]-.152)/.03)**2)
    d=smax(d-.015,q[...,1]+.012,.008)
    return smax(smax(d,z-top,.005),.125-.5*np.abs(q[...,0]-.154)-z+.02,.005)
def cuff(p):
    d,q,z=shin(p); return smax(d-.014,np.abs(z-.365)-.012,.007)
def bracer(p):
    a=arm(p); u=a[...,0]
    d=np.minimum(cone(a,(UA,0,0),(UA+FA,0,0),.050,.037),ell(a,(UA+.075,-.005,.010),(.098,.049,.051)))
    d=smin(cone(a,(UA,0,0),(UA+FA,0,0),.046,.036),ell(a,(UA+.075,-.005,.010),(.098,.049,.051)),.03)
    d=d-.003*(sstep(.012,.004,np.abs(u-.342))+sstep(.012,.004,np.abs(u-.507)))
    return smax(d,np.abs(u-.4245)-.092,.006)
def pedge(i,y): return (.050,.098,.142)[i]+.014*np.cos(np.clip(y/.09,-1.3,1.3)*1.5)
def plate(i):
    r=(.102,.090,.078)[i]; c=(.050,.092,.132)[i]
    def f(p):
        q=p-SH; a=np.stack([q@D,q[...,1],q@N],-1)
        d=ell(a,(c,0,.004),(.118,r*1.02,r*1.02))
        d=smax(d,a[...,0]-pedge(i,a[...,1]),.004)
        d=smax(d,-(a[...,2]+.016),.006)
        return smax(d,-(q[...,0]+.070),.006)
    return f
def scarf(p):
    q=p-V(0,.012,1.525); th=np.arctan2(q[...,1],q[...,0]); R=np.hypot(q[...,0]/1.05,q[...,1])
    zc=.030*np.sin(th)-.004
    z=q[...,2]-zc
    out=None
    for k,(r0,z0,rr) in enumerate(((.097,-.024,.030),(.088,.018,.028),(.104,.000,.022))):
        t=np.hypot(R-r0-.004*np.sin(3*th+k*2),(z-z0-.007*np.sin(2*th+k*1.7))*.92)-rr-.003*np.sin(5*th+z*60+k)
        out=t if out is None else smin(out,t,.012)
    return out
K0=V(-.250,.172,1.645); K1=V(.262,.158,.900); KD=(K1-K0)/np.linalg.norm(K1-K0); KY=V(0,1,0); KX=np.cross(KY,KD); KX/=np.linalg.norm(KX); KY=np.cross(KD,KX)
def kf(p):
    q=p-K0; u=q@KD; b=.035*((u-.45)/.45)**2
    return u,q@KX-b+.02,q@KY
def sheath(p):
    u,x,y=kf(p); return box(np.stack([u-.565,x,y],-1),(.335,.0205,.0135),.011)
def handle(p):
    u,x,y=kf(p); d=box(np.stack([u-.105,x,y],-1),(.112,.0155,.0115),.010)
    return d-.0016*np.abs(np.sin(u*130))
def guard(p):
    u,x,y=kf(p); d=smax(np.hypot(x,y)-.040-.003*np.cos(4*np.arctan2(y,x)),np.abs(u-.222)-.005,.003)
    d=np.minimum(d,box(np.stack([u+.006,x,y],-1),(.012,.018,.014),.006))
    d=np.minimum(d,box(np.stack([u-.89,x,y],-1),(.022,.023,.016),.008))
    return np.minimum(d,box(np.stack([u-.40,x,y],-1),(.009,.024,.017),.006))
