"""Every clothing piece in the character creator. `python3 wardrobe.py` builds site/wardrobe.glb; `python3 wardrobe.py top` rebuilds one slot.
Add a piece by adding one line to its slot below. Shapes are signed distance fields, so pieces can be mixed freely."""
import numpy as np, sys, os, json, time, pickle, struct, hashlib
from wardrobe_lib import *
IT=[]                                                       # (slot, name, builder, flags)
def item(slot,name,make,**fl): IT.append((slot,name,make,fl))
X=lambda p:np.abs(p[...,0]); Y=lambda p:p[...,1]; Zc=lambda p:p[...,2]; U=lambda p:arm(p)[...,0]
def above(z): return lambda p:z-p[...,2]
def below(z): return lambda p:p[...,2]-z
def uover(u):
    f=lambda p:u-U(p); f.arm=True; return f
def uunder(u): return lambda p:U(p)-u
front=lambda p:p[...,1]-.01; back=lambda p:.03-p[...,1]
def band(z,c,w): return [(z,above(c-w),below(c+w))]
def uband(z,c,w): return [(z,uover(c-w),uunder(c+w))]
def stripe(z,fn,w,*cl): return [(z,lambda p:fn(p)-w,lambda p:-fn(p)-w,*cl)]
def line(x0,z0,x1,z1):                                       # signed distance to a line seen from the front
    n=np.array([z1-z0,-(x1-x0)],float); n/=np.linalg.norm(n); return lambda p:(p[...,0]-x0)*n[0]+(p[...,2]-z0)*n[1]
NECK=lambda p:cone(ab(p),(0,.012,1.46),(0,0,1.75),.088,.10)
def noise(p,k=60): return np.sin(p[...,0]*k+1.3*np.sin(p[...,2]*k*.7))*np.sin(p[...,1]*k*1.1+p[...,2]*k*.8)

# ============================================================ tops
def top(name,off=.013,neck='v',nw=(.016,.088),nz=1.05,sl=None,loose=0,bell=0,hem=1.02,fl=.24,slit=(.10,.10,0),wr=.0022,armx=.198,collar=0,tris=1500,zones=(),extra=None,lop=0,rag=0,ribs=0,**fl2):
    w=lambda z:nw[0]+nw[1]*sstep(nz,1.50,z)
    def f(p):
        q=ab(p); z=q[...,2]; d=torso(p)-off-wr*np.sin(z*95+q[...,0]*50)*sstep(1.32,1.08,z)
        if ribs: d=d-ribs*np.abs(np.sin(z*90))*sstep(1.42,1.36,z)
        if sl is None: d=smax(d,q[...,0]-armx,.012)
        else:
            a=arm(p); s=arms(p)-off-loose*sstep(0,.12,a[...,0])-.002*np.sin(a[...,0]*70+a[...,1]*30)
            if bell: s=smin(s,cone(a,(UA-.06,0,-.004),(sl-.004,.004,-.55*bell),.054,.040+bell),.03)
            e=a[...,0]-sl
            if rag: e=e+rag*np.sin(np.arctan2(a[...,2],a[...,1])*5)
            s=smax(s,e,.005)
            if lop: s=np.where(p[...,0]*lop>0,s,9.)
            d=smin(d,s,.035)
            if lop: d=np.where(p[...,0]*lop>0,d,smax(d,q[...,0]-armx,.012))
        if hem>=1.: d=smax(d,hem-z,.006)
        else:
            d=smax(d,1.0-z,.006); t=np.maximum(1.0-z,0); ax=.166+fl*t; ay=.128+fl*.85*t; k=np.hypot(q[...,0]/ax,(q[...,1]-.010)/ay); s=np.abs((k-1)*np.minimum(ax,ay)-.004*np.sin(np.arctan2(q[...,1],q[...,0])*14)*np.minimum(t*4,1))-.0068
            h=hem+(rag*np.sin(np.arctan2(p[...,1],p[...,0])*9) if rag else 0)
            s=smax(smax(s,z-1.03,.004),h-z,.004)
            for i,sg in((0,-1),(1,1)):
                if slit[i]: s=smax(s,-np.maximum(q[...,0]-slit[i]*t-.003,-sg*(p[...,1]-.01)),.004)
            if slit[2]: s=smax(s,-np.maximum(np.abs(p[...,1]-.01)-slit[2]*t-.003,.10-q[...,0]),.004)
            d=smin(d,s,.008)
        if neck=='v': d=smax(d,-np.maximum(q[...,1],q[...,0]-w(z)),.006)
        if neck=='square': d=smax(d,-np.maximum(np.maximum(q[...,1],q[...,0]-nw[0]),nz-z),.006)
        d=smax(d,-NECK(p),.008)
        if collar: c=shell(cone(q,(0,.018,1.46),(0,.006,1.62),.094,.074+.01*(collar>.1)),.0065); d=smin(d,smax(smax(c,z-(1.475+collar+.35*q[...,1]*(collar>.05)),.005),1.45-z,.005),.012)
        if extra: d=extra(p,d)
        return d
    zz=list(zones)
    vz=(TRIM,lambda p:X(p)-w(Zc(p))-.016,lambda p:Y(p)-.02)
    nz_=(TRIM,lambda p:NECK(p)-.015); ah=(TRIM,lambda p:arms(p)-.017,above(1.2),lambda p:.17-X(p))
    std={'v':vz,'n':nz_,'a':ah,'c':(TRIM,uover((sl or 9)-.022)),'h':(TRIM,below(hem+.022)),'s':(SECOND,uover(.075)),'k':(TRIM,above(1.455+collar),lambda p:X(p)-.11)}
    Z=[]
    for q in zz: Z+= [std[c] for c in q] if isinstance(q,str) else (q if isinstance(q,list) else [q])
    hi=1.66 if collar else 1.56; xm=.24 if sl is None else min(.27+sl*.80+bell,.80); lo=hem-.015 if hem<1 else hem-.02
    ym=.18 if hem>=1 else .16+fl*(1-hem)*1.02; xm=max(xm,.18+fl*(1-hem) if hem<1 else 0); bz=lo if sl is None else min(lo,1.42-(sl+.05)*.70-bell*1.4)
    def rig(v):
        W=skirt_w(v,TORSO+S2('LowerArm')) if hem<1 else weights(v,TORSO+S2('LowerArm')); k=(sstep(.015,.06,torso(v))*sstep(.04,.12,U(v))*(NEAR(v)<.05))[:,None]      # sleeves follow only the arm
        return W*(1-k)+weights(v,S2('UpperArm','LowerArm'))*k
    sym=not lop and not fl2.pop('asym',0)
    item('top',name,lambda:[solid(f,(-xm,-ym,bz),(xm,ym+.01,hi),rig,tris,Z,.006,sym)],**fl2)
DIA=line(.085,1.50,-.125,1.10)                                # the crossed edge of a kimono
wrap=[(TRIM,lambda p:DIA(p)-.012,lambda p:-DIA(p)-.012,front,above(1.03))]
wrapd=[(SECOND,lambda p:DIA(p),front,above(1.03))]
half=(SECOND,lambda p:p[...,0]); yoke=(SECOND,above(1.375)); panel=(SECOND,lambda p:X(p)-.055,front); sides=(SECOND,lambda p:.115-X(p),below(1.36))
def rows(z0,z1,n,w,z=TRIM,*c): return [(z,above(a-w),below(a+w),*c) for a in np.linspace(z0,z1,n)]
top('Training vest',zones=['nav'])
top('Sleeveless wrap',neck='c',zones=[*wrapd,*wrap,'na'],asym=1)
top('Short sleeve wrap',neck='c',sl=.13,loose=.008,zones=[*wrapd,*wrap,'nc'],asym=1)
top('Kimono top',neck='c',sl=.40,bell=.055,off=.016,zones=[*wrapd,*wrap,'nc'],asym=1)
top('Wide sleeve kimono',neck='c',sl=.50,bell=.095,off=.016,zones=['s',*wrap,'nc'],asym=1)
top('Fitted long sleeve',neck='c',sl=.50,off=.009,wr=.001,collar=.035,zones=['ck'])
top('Mesh undershirt',neck='c',sl=.16,off=.007,wr=0,zones=['cn'],pat='net')
top('Shadow suit',neck='c',sl=.51,off=.009,wr=0,collar=.06,zones=[(SECOND,lambda p:.10-X(p),uunder(.10)),'k'])
top('Two tone tunic',neck='c',sl=.17,loose=.01,hem=.80,slit=(0,0,.35),zones=[half,'cnh'],asym=1)
top('Battle tunic',neck='v',nw=(.02,.05),nz=1.25,hem=.76,slit=(.12,.12,0),zones=['vanh',yoke])
top('Desert tunic',neck='v',nw=(.012,.03),nz=1.34,sl=.24,loose=.016,hem=.72,slit=(0,0,.4),zones=['vch'])
top('Clan jacket',neck='v',nw=(.012,.06),nz=1.02,sl=.49,loose=.012,off=.018,collar=.05,zones=['s','vck'])
top('Rolled sleeve jacket',neck='v',nw=(.010,.05),nz=1.02,sl=.22,loose=.020,off=.019,collar=.04,zones=[(TRIM,uover(.180)),'vk',yoke])
top('Open long coat',neck='v',nw=(.055,.05),nz=1.02,sl=.50,loose=.014,off=.021,hem=.42,slit=(.42,.12,0),collar=.05,zones=['vchk'])
top('Storm coat',neck='v',nw=(.03,.05),nz=1.02,sl=.50,loose=.018,off=.021,hem=.34,fl=.30,slit=(.30,.20,0),collar=.10,zones=[yoke,'vck',(SECOND,below(.44))])
top('Ragged coat',neck='v',nw=(.05,.05),nz=1.02,sl=.36,loose=.018,off=.021,hem=.46,rag=.028,slit=(.40,.22,0),zones=['v'])
top('Sleeveless long coat',neck='v',nw=(.06,.05),nz=1.02,off=.021,hem=.40,slit=(.45,.10,0),armx=.215,zones=['vah',*band(SECOND,.52,.012)])
top('Tail coat',neck='v',nw=(.02,.07),nz=1.02,sl=.47,off=.017,hem=.52,slit=(.95,.06,0),zones=['vc',(TRIM,below(.545))])
top('Half sleeve robe',neck='c',sl=.36,bell=.06,off=.018,hem=.55,slit=(.18,.0,0),zones=[*wrapd,*wrap,'nch'],asym=1)
top('Monk robe',neck='c',sl=.42,bell=.075,off=.018,hem=.36,fl=.22,slit=(.14,.14,0),lop=1,zones=[(SECOND,lambda p:-DIA(p),above(1.03)),*wrap,'ch'])
top('One shoulder wrap',neck='c',off=.014,extra=lambda p,d:smax(d,line(.13,1.40,-.20,1.52)(p)*0+(p[...,2]-1.39-1.0*(p[...,0]+.02)),.008),armx=.21,zones=stripe(TRIM,lambda p:p[...,2]-1.375-1.0*(p[...,0]+.02),.016),asym=1)
top('Tournament gi',neck='v',nw=(.012,.085),nz=1.13,sl=.10,loose=.014,off=.016,zones=['vc',(DARK,lambda p:X(p)-.03,back,above(1.30),below(1.36))])
top('Layered gi',neck='v',nw=(.012,.080),nz=1.16,sl=.18,loose=.012,off=.017,zones=[(SECOND,uover(.105)),'v',*uband(TRIM,.105,.008)])
top('Dojo master gi',neck='v',nw=(.010,.075),nz=1.15,sl=.45,loose=.022,off=.018,hem=.86,slit=(.05,0,.2),zones=['vch'])
top('Quilted vest',off=.024,neck='v',nw=(.010,.03),nz=1.03,ribs=.007,collar=.045,wr=0,zones=['vak'])
top('Scout vest',off=.022,neck='v',nw=(.004,.02),nz=1.03,wr=0,collar=.06,zones=['a','k',*[(SECOND,lambda p,c=c:np.abs(X(p)-.085)-.030,above(c),below(c+.055),front) for c in(1.33,1.12)]],
    extra=lambda p,d:smin(d,np.minimum(*[box(np.stack([X(p)-.085,p[...,1]+.118+y,p[...,2]-c],-1),(.030,.020,.029),.008) for c,y in((1.355,.0),(1.147,-.012))]),.005))
top('Corded vest',off=.018,neck='v',nw=(.012,.02),nz=1.03,wr=0,zones=['va',*rows(1.12,1.42,5,.0065,TRIM,front,lambda p:X(p)-.085)])
top('Crossed strap top',neck='c',off=.012,armx=.18,zones=['n',*stripe(SECOND,lambda p:np.where(1,p[...,0]*.80+(p[...,2]-1.27)*.60,0),.017),*stripe(SECOND,lambda p:-p[...,0]*.80+(p[...,2]-1.27)*.60,.017)])
top('Chest bindings',neck='c',off=.010,armx=.165,wr=0,ribs=.003,base=0,zones=[(CLOTHW,above(0))],extra=lambda p,d:smax(d,p[...,2]-1.415-.02*np.sin(p[...,0]*20),.006))
top('Full body wraps',neck='c',off=.009,sl=.50,wr=0,ribs=.003,zones=[(CLOTHW,above(0))]+rows(1.10,1.45,4,.004,SECOND))
top('Cropped battle top',neck='c',off=.012,hem=1.19,sl=.09,zones=['nch'])
top('Turtleneck tank',neck='c',off=.009,wr=.0008,collar=.085,armx=.175,zones=['ak'])
top('Tiger stripe top',neck='c',off=.012,sl=.12,zones=['nc'],pat='tiger')
top('Ringmaster top',neck='v',nw=(.02,.04),nz=1.20,sl=.14,loose=.028,off=.014,hem=.88,fl=.40,slit=(0,0,0),zones=['vch',half],asym=1)
top('Royal tabard',neck='c',off=.017,armx=.185,hem=.50,slit=(0,0,1.25),zones=[(TRIM,lambda p:-X(p)+.135-.30*np.maximum(1-Zc(p),0),below(1.)),panel,'nah'])
top('Phoenix robe',neck='c',sl=.52,bell=.12,off=.018,hem=.30,fl=.27,slit=(.10,.10,0),collar=.05,zones=[(SECOND,below(.46)),(SECOND,uover(.40)),*wrap,'chk'],asym=1)
top('Leather jerkin',off=.020,neck='square',nw=(.05,.05),nz=1.40,wr=0,hem=.90,fl=.15,slit=(.10,.10,0),zones=[(LEATHER,above(0)),*rows(1.08,1.32,4,.006,TRIM,front,lambda p:X(p)-.045),'ah'])
top('Hooded top',off=.016,neck='c',sl=.48,loose=.014,zones=['c',panel],extra=lambda p,d:smin(d,smax(ell(p,(0,.115,1.475),(.125,.075,.070)),-ell(p,(0,.075,1.545),(.080,.065,.060)),.01),.02))
top('Feathered vest',neck='v',nw=(.03,.06),nz=1.05,off=.016,armx=.23,zones=['v',(SECOND,lambda p:.15-X(p))],extra=lambda p,d:d-.012*np.maximum(0,np.sin(p[...,2]*70+p[...,1]*20))*sstep(.14,.21,X(p)))
top('Ninja lord coat',neck='v',nw=(.012,.03),nz=1.02,sl=.51,bell=.05,off=.021,hem=.28,fl=.28,slit=(.22,.22,.0),collar=.12,zones=[(SECOND,lambda p:X(p)-.05-.25*np.maximum(1-Zc(p),0),front),'vchk',*rows(1.10,1.40,4,.006,TRIM,front,lambda p:X(p)-.05)])

# ============================================================ legs
def pants(name,loose=.02,kn=.02,end=.10,cuff=0,flare=0,gather=0,wr=.004,pleat=0,zones=(),extra=None,tris=1200,base=MAIN,**fl):
    ce=legc(end)
    def f(p):
        q=ab(p); z=q[...,2]; d=ell(q,(0,.012,.97),(.156,.114,.115)); r=.062+kn; th=np.arctan2(q[...,1],q[...,0]-.145)
        L=cone(q,(.098,.005,.93),(.142,-.004,.50),.088+loose,r); L=smin(L,ell(q,(.128,-.018,.74),(.074,.072,.18)),.03)
        if end<.48: L=smin(L,smax(cone(q,(.142,-.004,.50),(ce[0],ce[1]+.008,end),r,.043+kn*.6+flare),z-.52,.02),.035); L=smin(L,smax(legs(p)-.010,z-.5,.01),.02)
        if gather: L=smin(L,ell(q,(.150,.006,end+.075),(.066+gather,.066+gather,.075)),.05)
        L=L-wr*(np.sin(z*110+2*np.sin(th*2))*sstep(.62,.40,z)+.6*np.sin(z*46+q[...,0]*40+1.3*np.sin(th*3))*sstep(.95,.8,z))
        if pleat: L=L-pleat*np.sin(th*9)*sstep(.92,.6,z)
        d=smin(d,L,.045); d=smax(smax(d,z-1.05,.01),end-z,.005)
        if cuff: d=smin(d,smax(cone(q,(.146,.0,.46),(.155,.018,.10),.056,.042)-.002,np.abs(z-end)-cuff,.006),.006)
        d=np.where(z<.86,smax(d,.006-q[...,0],.004),d)                  # the two legs never join up, so wide trousers can part
        return extra(p,d) if extra else d
    std={'s':(SECOND,lambda p:np.abs(Y(p)-.003)-.014,lambda p:.125-X(p),below(.95)),'h':(TRIM,below(end+.022)),'k':(SECOND,above(.41),below(.55),front)}
    Z=[]
    for q in zones: Z+=[std[c] for c in q] if isinstance(q,str) else (q if isinstance(q,list) else [q])
    m=.30+max(flare,0)+max(gather-.01,0); item('legs',name,lambda:[solid(f,(-m,-.15-flare-gather,end-.03-cuff),(m,.17+flare+gather,1.06),LEGS,tris,Z,.0065,base=base)],**fl)
pants('Ninja trousers',.016,.030,.34,gather=.03,cuff=.016,zones=['s'])
pants('Slim trousers',.004,.004,.10,wr=.0015,zones=['h'])
pants('Side stripe trousers',.006,.006,.10,wr=.002,zones=['sh'])
pants('Baggy trousers',.030,.055,.13,gather=.035,cuff=.014,zones=[(TRIM,below(.145))])
pants('Balloon trousers',.040,.075,.24,gather=.055,cuff=.018,zones=[(TRIM,below(.262))])
pants('Knee pad trousers',.012,.016,.10,zones=[(TRIM,lambda p:cone(ab(p),(.142,-.06,.52),(.146,-.06,.45),.05,.05),front)],extra=lambda p,d:smin(d,smax(ell(ab(p),(.143,-.030,.485),(.060,.070,.075)),p[...,1]+.02,.01),.008))
pants('Hakama',.045,.065,.09,flare=.075,wr=.001,pleat=.007,tris=1600,zones=[(TRIM,below(.105))],pat='pinstripe')
pants('Short hakama',.045,.065,.30,flare=.060,wr=.001,pleat=.007,tris=1500,zones=['h'])
pants('Split hakama',.045,.060,.12,flare=.070,wr=.001,pleat=.005,tris=1500,zones=[(SECOND,lambda p:-p[...,0]),'h'],asym=1)
pants('Training shorts',.022,.024,.60,wr=.003,zones=['h'])
pants('Fighter shorts',.014,.010,.70,wr=.002,zones=['sh'])
pants('Knee shorts',.026,.034,.46,zones=['h','s'])
pants('Bandaged legs',.004,.004,.10,wr=.0,zones=[(CLOTHW,below(.70)),*rows(.16,.64,7,.004,SECOND)])
pants('Half wrap trousers',.024,.030,.10,wr=.003,zones=[(CLOTHW,below(.40)),*rows(.14,.36,4,.004,SECOND)],extra=lambda p,d:np.where(p[...,2]<.40,legs(p)-.011-.002*np.abs(np.sin(p[...,2]*100)),d))
pants('Bell bottoms',.008,.006,.05,flare=.065,wr=.001,zones=['sh'])
pants('Torn trousers',.018,.022,.22,zones=[],extra=lambda p,d:smax(d,.30+.055*np.sin(np.arctan2(p[...,1],X(p)-.15)*4)-p[...,2],.005))
pants('One leg cut trousers',.014,.016,.10,zones=[(TRIM,above(.575),below(.60))],extra=lambda p,d:np.where(p[...,0]>0,d,smax(d,.58-p[...,2],.005)),asym=1)
pants('Cargo trousers',.020,.024,.10,zones=[(SECOND,lambda p:.170-X(p),above(.60),below(.735)),'h'],extra=lambda p,d:smin(d,box(np.stack([X(p)-.205,p[...,1],p[...,2]-.67],-1),(.026,.048,.062),.012),.008))
pants('Panel trousers',.010,.010,.10,wr=.0015,zones=[(SECOND,lambda p:X(p)-legc(Zc(p))[0]),'h'])
pants('Flame cuff trousers',.018,.020,.10,zones=[(SECOND,lambda p:p[...,2]-.30-.07*np.sin(np.arctan2(p[...,1],X(p)-.15)*3)),(TRIM,lambda p:p[...,2]-.22-.06*np.sin(np.arctan2(p[...,1],X(p)-.15)*3))])
def plates(p,d,z0,z1,n,r):
    q=ab(p); c=legc(Zc(p))
    for z in np.linspace(z0,z1,n): d=smin(d,smax(smax(cone(q,(.100,.004,.93),(.142,-.006,.50),.088+r,.064+r+.01),np.abs(p[...,2]-z)-.040+.02*np.abs(p[...,1]),.006),.115-q[...,0]-.5*np.maximum(-p[...,1]-.03,0),.01),.004)
    return d
pants('Plated trousers',.012,.012,.10,zones=[(STEEL,lambda p:np.abs(Zc(p)-.735)-.115,lambda p:.165-X(p)),'h'],extra=lambda p,d:plates(p,d,.80,.67,3,.028),tris=1700)
pants('Scale trousers',.012,.010,.10,wr=0,zones=['k','h'],pat='scale')
pants('Beast hide trousers',.028,.030,.36,wr=.0,base=FUR,zones=[(MAIN,above(.93))],extra=lambda p,d:d-.012*np.abs(noise(p,70))*sstep(.96,.9,p[...,2]),tris=1800)
def skirt(name,hem,fl,slit,under=.62,zones=(),rag=0,pl=.004,n=14,ax0=.162,**k):
    def f(p):
        q=ab(p); z=q[...,2]; t=np.maximum(1.02-z,0); ax,ay=ax0+fl*t,ax0-.038+fl*.85*t; th=np.arctan2(p[...,1],p[...,0]); s=np.abs((np.hypot(q[...,0]/ax,(q[...,1]-.01)/ay)-1)*np.minimum(ax,ay)-pl*np.sin(th*n)*np.minimum(t*5,1))-.0068
        s=smax(smax(s,z-1.045,.004),hem+rag*np.sin(th*7)-z,.004)
        for i,sg in((0,-1),(1,1)):
            if slit[i]: s=smax(s,-np.maximum(q[...,0]-slit[i]*t-.003,-sg*(p[...,1]-.01)),.004)
        if slit[2]: s=smax(s,-np.maximum(np.abs(p[...,1]-.01)-slit[2]*t-.003,.10-q[...,0]),.004)
        return s
    def u(p):
        d=smin(ell(ab(p),(0,.012,.97),(.150,.108,.11)),smax(legs(p)-.010,under-p[...,2],.005),.02); return smax(d,p[...,2]-1.05,.01)
    m=.20+fl*(1.02-hem)
    Zs=[]; [Zs.extend(z if isinstance(z,list) else [z]) for z in zones]
    item('legs',name,lambda:[solid(f,(-m,-m,hem-.03),(m,m+.02,1.05),lambda v:skirt_w(v,['Hips']),1000,Zs,.006,sym=True),solid(u,(-.24,-.14,under-.02),(.24,.15,1.06),LEGS,600,[],.0065,base=DARK)],**k)
skirt('Battle kilt',.62,.26,(0,0,0),zones=[(TRIM,below(.645))],pl=.006,n=22)
skirt('Split war skirt',.40,.24,(.16,.16,0),under=.45,zones=[(TRIM,below(.425)),*band(SECOND,.50,.012)])
skirt('Front and back tabards',.42,.20,(0,0,1.1),under=.40,zones=[(TRIM,below(.45)),(SECOND,lambda p:X(p)-.05)])
skirt('Ragged war skirt',.50,.24,(.14,.14,.12),under=.45,rag=.045,zones=[(SECOND,below(.60))])
skirt('Armoured skirt',.66,.30,(.10,.10,.18),under=.45,zones=[(STEEL,below(.97)),*rows(.74,.90,3,.007,TRIM)],pl=.002)

# ============================================================ boots and sandals
def ankle(p,o): d,q,z=shin(p); return smin(cone(q,(.147,.0,.46),(.155,.018,.09),.056,.040)-o,smax(d-o*.4,z-.40,.01),.02)
def boot(name,h=.38,o=.008,r=.010,split=False,wr=.0016,zones=(),extra=None,sole=.016,flare=0,tris=1300,base=MAIN,top_=None,**fl):
    def f(p):
        q=ab(p); z=q[...,2]; d=ankle(p,o+flare*sstep(h-.12,h,z))-wr*np.abs(np.sin(z*95+q[...,1]*12)); g=footf(p,r)
        if split: g=smax(g,-cone(q,(.160,-.225,.05),(.160,-.130,.045),.009,.003),.008)
        d=smax(smin(d,g,.045),-z,.006); e=z-h if not top_ else z-top_(p); d=smax(d,e,.006)
        return extra(p,d) if extra else d
    std={'t':(TRIM,above(h-.022)),'o':(DARK,below(sole)),'x':(SECOND,lambda p:p[...,1]+.10,below(.10)),'l':(TRIM,lambda p:np.abs(X(p)-.155)-.009,front,above(.10)),'e':(SECOND,lambda p:.055-p[...,1]+0*p[...,2],below(.12))}
    Z=[]
    for q in zones: Z+=[std[c] for c in q] if isinstance(q,str) else (q if isinstance(q,list) else [q])
    item('feet',name,lambda:[solid(f,(-.27-flare,-.235,-.01),(.27+flare,.13+flare,h+.05),FEET+(S2('UpperLeg') if h>.41 else []),tris,Z,.0055,base=base)],hide='feet',**fl)
boot('Tabi boots',.385,split=True,zones=[*rows(.14,.32,4,.007,SECOND),'o'])
boot('Short tabi',.20,split=True,wr=0,zones=['to'])
boot('Tall tabi',.44,split=True,zones=['tlo'])
boot('Kung fu shoes',.085,o=.010,r=.007,wr=0,zones=[(CLOTHW,below(.018)),'t'])
boot('Fighter boots',.30,o=.012,r=.013,wr=0,zones=['x','t','l','o'])
boot('Pointed boots',.33,o=.012,r=.012,wr=0,zones=['to','l'],extra=lambda p,d:smin(d,cone(ab(p),(.157,-.150,.034),(.160,-.222,.070),.030,.007),.02))
boot('Folded cuff boots',.34,o=.012,r=.012,wr=0,zones=[(SECOND,above(.272)),'o'],extra=lambda p,d:smin(d,smax(ankle(p,.026),np.abs(p[...,2]-.31)-.034,.008),.004))
boot('Buckle boots',.40,o=.012,r=.014,wr=0,base=LEATHER,zones=[*rows(.12,.34,4,.010,DARK),(TRIM,lambda p:np.abs(X(p)-.155)-.012,front,lambda p:np.abs(((p[...,2]-.12)/.0733+.5)%1-.5)-.17,above(.10)),'o'])
boot('Lace up boots',.36,o=.012,r=.013,wr=0,zones=[(SECOND,lambda p:np.abs(X(p)-.155)-.020,front,above(.09)),*rows(.12,.32,7,.0045,TRIM,front,lambda p:np.abs(X(p)-.155)-.022),'to'])
boot('Fur boots',.36,o=.018,r=.015,wr=0,zones=[(FUR,above(.25)),'o'],extra=lambda p,d:d-.014*np.abs(noise(p,80))*sstep(.245,.27,p[...,2]))
boot('Flared boots',.37,o=.010,r=.012,flare=.030,wr=0,zones=['tlo'])
boot('Knee high armour boots',.47,o=.014,r=.014,wr=0,zones=[(STEEL,front,above(.10)),*stripe(TRIM,lambda p:X(p)-.153,.006,front,above(.1)),'t',(STEEL,lambda p:p[...,1]+.085,below(.1)),'o'],top_=lambda p:.44+.06*np.exp(-((X(p)-.148)/.035)**2)*(p[...,1]<.01),extra=lambda p,d:smin(d,smax(smax(ankle(p,.024),p[...,1]+.008,.006),.12-p[...,2],.006),.003))
boot('Banded greaves',.42,o=.014,r=.012,wr=0,zones=[(STEEL,above(.10)),*rows(.15,.39,4,.008,TRIM),'o'],extra=lambda p,d:d-.006*sstep(.012,.008,np.abs(((p[...,2]-.15)/.08+.5)%1-.5)*.08)*(p[...,2]>.12))
boot('Dragon claw boots',.40,o=.013,r=.013,wr=.002,zones=[(TRIM,lambda p:p[...,1]+.165),'to'],pat='scale',extra=lambda p,d:np.minimum(d,np.minimum(*[cone(ab(p),(x,-.158,.030),(x+dx,-.218,.010),.014,.002) for x,dx in((.140,-.004),(.178,.006))])))
boot('Winged boots',.32,o=.011,r=.011,wr=0,zones=['to',(CLOTHW,lambda p:.216-X(p),above(.12))],extra=lambda p,d:np.minimum(d,np.minimum.reduce([smax(np.abs(X(p)-.214-.25*np.maximum(p[...,1]-.02,0))-.0065,ell(p*[0,1,1],(0,y,z),(.05,l,.020),rot('x',a)),.003) for y,z,l,a in((.075,.27,.075,38),(.066,.235,.060,26),(.058,.205,.045,14))])))
boot('Rocket soles',.28,o=.012,r=.016,wr=0,zones=[(GLOWZ,below(.012)),(DARK,below(.034)),'x','t'])
boot('Thigh high boots',.66,o=.0,r=.010,wr=.0,zones=['to'],top_=lambda p:.66,extra=lambda p,d:smin(d,smax(legs(p)-.018,np.maximum(p[...,2]-.655,.2-p[...,2]),.006),.03))
def sandal(name,h=.0,th=.022,straps=(),shinz=(),teeth=0,wraps=0,col=WOOD,sc=TRIM,**fl):
    def s(p):
        q=ab(p); d=np.maximum(footf(p*[1,1,0]+[0,0,.03],.006),np.abs(p[...,2]+h-th/2)-th/2)
        if teeth: d=np.minimum(d,np.minimum(*[box(np.stack([q[...,0]-.158,p[...,1]-y,p[...,2]+h-0+.0],-1)-V(0,0,-.018),(.036,.011,.024),.003) for y in(.02,-.085)]))
        return d
    def st(p):
        d=np.full(p.shape[:-1],9.); g=footf(p,.006)
        for y,sl in straps: d=np.minimum(d,smax(g,np.abs(p[...,1]-y-sl*(p[...,2]-.04))-.009,.003))
        for z in shinz: d=np.minimum(d,smax(ankle(p,.004),np.abs(p[...,2]-z-.015*np.sin(np.arctan2(p[...,1],X(p)-.155)))-.008,.003))
        if wraps: d=np.minimum(d,smax(ankle(p,.004)-.002*np.abs(np.sin(p[...,2]*100)),np.maximum(p[...,2]-wraps,.075-p[...,2]),.004))
        return smax(d,-p[...,2],.004)
    lz=-.055 if teeth else -h-.01; top_z=max([.13,*[z+.04 for z in shinz],wraps+.02])
    def mk():
        a=solid(s,(-.225,-.215,lz),(.225,.085,.035),FEET,360,[],.005,base=col); b=solid(st,(-.24,-.20,-.002),(.24,.11,top_z),FEET,1000,[],.0048,base=CLOTHW if wraps else sc,sym=True); return [a,b]
    item('feet',name,mk,**fl)
sandal('Straw sandals',straps=((-.10,0),(-.03,.9)),shinz=(.10,),sc=LEATHER)
sandal('Shinobi sandals',straps=((-.11,0),(-.05,0),(.02,1)),shinz=(.10,.135),col=DARK,sc=MAIN)
sandal('Laced sandals',straps=((-.10,0),(-.04,.5)),shinz=(.10,.17,.24,.31),col=LEATHER,sc=LEATHER)
sandal('Wrapped sandals',straps=((-.10,0),),wraps=.36,col=LEATHER)
sandal('Wooden geta',straps=((-.10,.4),(-.055,-.9)),teeth=1,h=.0,lift=.042)
sandal('Low wraps',straps=((-.10,0),(-.06,0),(-.02,0)),wraps=.18,col=DARK)
sandal('Gladiator sandals',straps=((-.12,0),(-.075,0),(-.03,0)),shinz=(.10,.15,.20,.25,.30,.35),col=LEATHER,sc=TRIM)

# ============================================================ arms
def lower(p,o,a,b,flare=0):
    q=arm(p); u=q[...,0]; d=smin(cone(q,(UA-.06,0,0),(UA+FA,0,0),.044,.032),ell(q,(UA+.075,-.005,.010),(.095,.045,.047)),.03)-o-flare*sstep(a+.06,a,u); return smax(smax(d,a-u,.005),u-b,.005)
def armw(name,a=.33,b=.52,o=.006,flare=0,wr=0,zones=(),extra=None,glove=0,side=0,tris=900,base=MAIN,up=0,h=.0048,**fl):
    def f(p):
        d=lower(p,o,a,b,flare); u=U(p)
        if up: d=smin(d,smax(smax(arms(p)-o,up-u,.005),u-a-.03,.01),.01)
        if wr: d=d-wr*np.abs(np.sin(u*170+arm(p)[...,1]*25))
        if glove:
            g=hands(p)-.0042; ar=arm(p)[...,0]-UA-FA
            if glove==1: g=smax(g,ar-.080,.003); th=arm(p)-V(UA+FA,0,0); g=smax(g,-np.maximum(np.maximum(.045-ar,.0-ar),th[...,1]+.052),.003)
            d=smin(d,g,.008)
        if extra: d=extra(p,d)
        return np.where(p[...,0]*side>=0,d,9.) if side else d
    std={'e':(TRIM,uunder(a+.018)),'w':(TRIM,uover(b-.016),uunder(b+.002)),'k':(SECOND,uover(UA+FA+.055),uunder(UA+FA+.085)),'t':(TRIM,lambda p:-arm(p)[...,2]+.012,lambda p:np.abs(arm(p)[...,1])-.010)}
    Z=[]
    for q in zones: Z+=[std[c] for c in q] if isinstance(q,str) else (q if isinstance(q,list) else [q])
    e=(.74 if glove==2 else .63) if glove else b; xm=.205+e*.767+.09; lo=1.44-e*.643-.08; st=min(a,up or a); hi=1.44-st*.643+.11
    item('arms',name,lambda:[solid(f,((.18+st*.7) if side>0 else -xm,-.10,lo),(xm,.10,hi),S2('UpperArm')+HANDS if glove else S2('UpperArm','LowerArm','Hand'),tris,Z,h if not glove else .0038,sym=not side)],**({'hide':'hands',**fl} if glove==2 else fl))
armw('Gold ring bracers',zones=['ew'],o=.010,wr=.001)
armw('Arm wraps',.30,.54,o=.004,wr=.002,zones=[(CLOTHW,above(0))])
armw('Full arm wraps',.30,.54,o=.004,wr=.002,up=.12,zones=[(CLOTHW,above(0)),*uband(SECOND,.20,.006),*uband(SECOND,.42,.006)])
armw('Wrist wraps',.45,.54,o=.006,wr=.002,zones=[(CLOTHW,above(0))])
armw('Sweatbands',.47,.525,o=.010,zones=[*uband(TRIM,.4975,.006)])
armw('Fingerless gloves',.44,.53,o=.006,glove=1,zones=['ek'])
armw('Long fingerless gloves',.31,.53,o=.005,glove=1,zones=['ek',*uband(SECOND,.42,.012)],tris=1100)
armw('Ninja gloves',.38,.53,o=.006,glove=2,zones=['e'],tris=1500)
armw('Opera gloves',.31,.53,o=.004,up=.15,glove=2,zones=[(TRIM,uunder(.166))],tris=1700)
armw('Iron knuckle gloves',.40,.53,o=.008,glove=1,zones=['e',(STEEL,uover(UA+FA+.060))],extra=lambda p,d:np.minimum(d,np.minimum.reduce([ell(arm(p),(UA+FA+.088,y,.012),(.015,.011,.014)) for y in(-.034,-.0115,.0115,.034)])),tris=1300)
armw('Plate bracers',o=.012,zones=[(STEEL,lambda p:-arm(p)[...,2]+.004),'ewt'],extra=lambda p,d:smin(d,smax(lower(p,.018,.32,.52),-arm(p)[...,2]+.006,.004),.003))
armw('Spiked bracers',o=.010,zones=['ew',(STEEL,lambda p:.052-arm(p)[...,2])],extra=lambda p,d:np.minimum(d,np.minimum.reduce([cone(arm(p),(u,0,.03),(u,0,.095),.013,.001) for u in(.365,.415,.465)])))
armw('Blade bracers',o=.010,zones=['ew',(STEEL,lambda p:.050-np.abs(arm(p)[...,1]))],extra=lambda p,d:np.minimum(d,np.minimum.reduce([cone(arm(p),(u,.030,0),(u-.050,.088,0),.013,.001) for u in(.39,.435,.48)])))
armw('Big gauntlets',.31,.52,o=.016,flare=.024,glove=2,zones=[(STEEL,uunder(.505)),'e',*uband(TRIM,.44,.008),*uband(TRIM,.38,.008),(STEEL,uover(UA+FA+.05),lambda p:-arm(p)[...,2]+.008)],tris=1900)
armw('Dragon claw gauntlets',.33,.53,o=.012,flare=.012,glove=2,zones=['e',(TRIM,uover(.695))],pat='scale',tris=1800,extra=lambda p,d:np.minimum(d,np.minimum.reduce([cone(arm(p),(.66,y,-.006),(.735,y*1.1,-.030),.0125,.001) for y in(-.0365,-.012,.012,.0365)])))
armw('Leather bracers',.34,.51,o=.009,base=LEATHER,zones=[*[(DARK,uover(u-.006),uunder(u+.006)) for u in(.365,.425,.485)]])
armw('Feather bracers',.35,.51,o=.009,zones=['ew',(SECOND,lambda p:.034-arm(p)[...,1])],extra=lambda p,d:np.minimum(d,np.minimum.reduce([smax(np.abs(arm(p)[...,2]-.004*i)-.004,ell(arm(p)*[1,1,0],(u-.03,.065,0),(.060,.022,.05),rot('z',-34)),.002) for i,u in enumerate((.38,.42,.46,.50))])),tris=1300)
armw('Crystal bracers',o=.010,zones=['ew',(GLOWZ,lambda p:.043-arm(p)[...,2])],extra=lambda p,d:np.minimum(d,ell(arm(p),(.425,0,.043),(.042,.019,.022))))
armw('Bell cuffs',.40,.53,o=.006,zones=['e',(SECOND,uover(.515))],extra=lambda p,d:smin(d,smax(shell(cone(arm(p),(.40,0,0),(.54,0,0),.036,.066),.005),np.maximum(.40-U(p),U(p)-.54),.004),.006))
armw('Chain wraps',.33,.52,o=.004,zones=[(STEEL,above(0))],extra=lambda p,d:np.maximum(d-.008*np.abs(np.sin(U(p)*95+arm(p)[...,1]*30)),-1),tris=1400)
armw('Elbow guards',.215,.335,o=.016,zones=['e',(TRIM,uover(.318)),(STEEL,lambda p:.0-arm(p)[...,1])],extra=lambda p,d:smin(d,ell(arm(p),(UA,.030,0),(.042,.034,.036)),.01))
armw('Single long gauntlet',.32,.53,o=.014,flare=.016,glove=2,side=1,zones=[(STEEL,uunder(.50)),'e'],asym=1,hide='handL',tris=1300)
armw('Single arm wrap',.30,.54,o=.004,wr=.002,up=.05,side=-1,zones=[(CLOTHW,above(0)),*uband(SECOND,.16,.006)],asym=1)
armw('Armbands',.115,.150,o=.008,zones=[*uband(TRIM,.1325,.006)],extra=lambda p,d:smax(smax(arms(p)-.006,.115-U(p),.004),U(p)-.150,.004))
armw('Ribbon armbands',.12,.145,o=.008,base=SECOND,extra=lambda p,d:np.minimum(smax(smax(arms(p)-.006,.120-U(p),.004),U(p)-.145,.004),np.minimum(box((arm(p)-V(.16,.085,-.03))@rot('z',25),(.045,.045,.004),.003),box((arm(p)-V(.13,.09,-.05))@rot('z',60),(.035,.04,.004),.003))))

# ============================================================ belts (they sit on the hips, over the top)
def beltf(p,w=.043,o=.030,tilt=.03,wr=.0035,zc=1.005):
    z=p[...,2]; c=zc-tilt*p[...,1]; d=torso(p)-o-wr*np.sin((z-c)*170+4*p[...,0]); return smax(d,np.abs(z-c)-w,.010)
def knotf(p,x=.062,k=1.):
    q=(p-V(x,-.142,1.002))/k+V(.062,-.142,1.0); return P.knot(q)*k
BT=['Hips','Spine']
def belt(name,parts,tails=(),base=MAIN,zones=(),tris=700,ext=(.25,-.21,.86,.21,1.09),rig=BT,sym=False,**fl):
    def f(p): return parts(p)
    def mk():
        a=[solid(f,(-ext[0],ext[1],ext[2]),(ext[0],ext[3],ext[4]),rig,tris,list(zones),.0055,sym=sym,base=base)]
        for t in tails: a.append(tail(*t[:2],**(t[2] if len(t)>2 else {})))
        return a
    item('belt',name,mk,**fl)
tw=lambda a,b:(lambda s:a+(b-a)*s)
belt('Long sash',lambda p:np.minimum(beltf(p),knotf(p)),[('SashL',tw(.022,.040)),('SashR',tw(.022,.040))])
belt('Fighter belt',lambda p:np.minimum(beltf(p,.024,.027,wr=0),knotf(p,.004,.72)),[('SashL',tw(.014,.016),dict(L=.75,shift=(-.045,0,0),rag=0,tipw=.03)),('SashR',tw(.014,.016),dict(L=.9,shift=(-.065,0,0),rag=0,tipw=.03))])
belt('Wide obi',lambda p:beltf(p,.070,.029,wr=0,zc=1.03),[],zones=[(TRIM,lambda p:np.abs(Zc(p)-1.03+.03*Y(p))-.009),*band(SECOND,1.085,.010)],sym=True)
belt('Obi with bow',lambda p:np.minimum(beltf(p,.062,.028,wr=0,zc=1.025),np.minimum(ell(ab(p),(.072,.165,1.03),(.080,.026,.050),rot('y',-12)),ell(p,(0,.165,1.03),(.024,.032,.030)))),zones=[(TRIM,lambda p:.142-Y(p))],ext=(.25,-.2,.93,.22,1.12),sym=True)
belt('Rope belt',lambda p:smin(smax(torso(p)-.030-.004*np.sin(p[...,2]*260+np.arctan2(p[...,1],p[...,0])*26),np.abs(p[...,2]-1.0+.03*p[...,1])-.020,.014),knotf(p,.05,.8),.006),[('SashL',.011,dict(shift=(-.01,0,0),zone=CLOTHW,rag=0)),('SashR',.011,dict(shift=(-.01,0,0),zone=CLOTHW,rag=0))],base=CLOTHW,tris=1100)
belt('Leather belt',lambda p:np.minimum(beltf(p,.022,.026,wr=0),box(p-V(0,-.146,1.009),(.030,.012,.028),.006)),base=LEATHER,zones=[(TRIM,lambda p:X(p)-.031,lambda p:Y(p)+.139)],sym=True)
belt('Pouch belt',lambda p:np.minimum(beltf(p,.018,.026,wr=0),np.minimum.reduce([box((p-V(x,y,.975))@rot('z',a),(.030,.022,.036),.010) for x,y,a in((.115,-.105,48),(-.115,-.105,-48),(.180,.01,90),(-.180,.01,90))])),base=LEATHER,zones=[(MAIN,below(.985)),(TRIM,lambda p:X(p)-.024,lambda p:Y(p)+.10,above(.98))])
belt('Scroll belt',lambda p:np.minimum(beltf(p,.020,.026,wr=0),smin(cone(p,(-.085,.158,1.0),(.085,.158,1.0),.036,.036),cone(p,(-.118,.158,1.0),(.118,.158,1.0),.014,.014),.002)),base=LEATHER,zones=[(CLOTHW,lambda p:.125-Y(p)),(TRIM,lambda p:.125-Y(p),lambda p:.076-X(p)),(TRIM,lambda p:.125-Y(p),lambda p:X(p)-.014)],sym=True)
belt('Double belt',lambda p:np.minimum(beltf(p,.016,.027,tilt=.35,wr=0,zc=1.012),np.minimum(beltf(p,.016,.030,tilt=-.12,wr=0,zc=.985),box(p-V(.0,-.152,.99),(.022,.010,.026),.005))),base=LEATHER,zones=[(TRIM,lambda p:X(p)-.024,lambda p:Y(p)+.146)])
belt('Champion belt',lambda p:np.minimum(beltf(p,.030,.026,wr=0),np.minimum(ell(p,(0,-.135,1.01),(.068,.026,.052)),ell(ab(p),(.105,-.105,1.007),(.032,.030,.036)))),zones=[(TRIM,lambda p:np.minimum(ell(p,(0,-.135,1.01),(.069,.027,.053)),ell(ab(p),(.105,-.105,1.007),(.033,.031,.037)))-.001),(GLOWZ,lambda p:np.hypot(X(p),Zc(p)-1.01)-.020,front)],sym=True)
belt('Dragon buckle',lambda p:np.minimum(beltf(p,.026,.027,wr=0),np.minimum.reduce([ell(p,(0,-.143,1.005),(.034,.018,.034)),cone(ab(p),(.018,-.150,1.022),(.062,-.148,1.062),.012,.002),cone(ab(p),(.020,-.150,.990),(.050,-.146,.960),.010,.002)])),zones=[(TRIM,lambda p:X(p)-.066,lambda p:Y(p)+.137),(GLOWZ,lambda p:np.abs(X(p)-.013)-.005,lambda p:np.abs(Zc(p)-1.012)-.005,front)],sym=True)
belt('Bead belt',lambda p:np.minimum(beltf(p,.012,.022,wr=0),smax(torso(p)-.040+.020*np.abs(np.sin(np.arctan2(p[...,1]-.01,p[...,0]*.8)*13)),np.abs(p[...,2]-1.0+.03*p[...,1])-.017,.010)),base=WOOD,zones=[(TRIM,lambda p:X(p)-.018,front)],tris=1300)
def tab(w,z0,z1,y,sg,fl,th=.0065,pt=0.):
    return lambda p:smax(smax(np.abs(p[...,1]-(y+sg*fl*(z1-p[...,2])))-th,np.maximum(z0+pt*np.abs(p[...,0])/w-p[...,2],p[...,2]-z1),.004),np.abs(p[...,0])-w-.06*(z1-p[...,2]),.004)
sk=lambda v:skirt_w(v,['Hips'])
belt('Front cloth',lambda p:np.minimum(beltf(p,.024,.027,wr=0),tab(.075,.60,1.0,-.140,-1,.18,pt=.05)(p)),zones=[(TRIM,lambda p:.066+.06*(1-Zc(p))-X(p),below(.985),front),(TRIM,lambda p:Zc(p)-.625-.05*X(p)/.075)],ext=(.25,-.24,.57,.21,1.06),rig=sk,sym=True)
belt('Long war sash',lambda p:np.minimum(beltf(p,.036,.029),tab(.062,.42,1.0,-.140,-1,.16)(p)),zones=[*band(TRIM,.47,.012),*band(TRIM,.51,.006),(SECOND,below(.45))],ext=(.25,-.25,.39,.21,1.06),rig=sk,sym=True)
belt('Hip scarf',lambda p:np.minimum(beltf(p,.040,.031,tilt=.03),smax(smax(torso(p*[1,1,0]+[0,0,.97])-.045-.10*np.maximum(.98-p[...,2],0),-(torso(p*[1,1,0]+[0,0,.97])-.032-.10*np.maximum(.98-p[...,2],0)),.004),np.maximum(.80+.5*np.maximum(-p[...,0]+.02,0)-p[...,2],p[...,2]-1.0),.004)),zones=[(TRIM,lambda p:Zc(p)-.825-.5*np.maximum(-p[...,0]+.02,0),below(.93))],ext=(.27,-.23,.77,.24,1.06),rig=sk,tris=1100)
belt('Tasset belt',lambda p:np.minimum(beltf(p,.024,.028,wr=0),np.minimum.reduce([smax(box((ab(p)-V(x,y,.905))@rot('z',a)@rot('x',-8 if y<0 else 8),(.042,.010,.082),.008),0*p[...,0]-9,.001) for x,y,a in((.060,-.150,12),(.150,-.115,52),(.198,.0,90))])),zones=[(STEEL,below(.97)),*[(TRIM,above(z-.005),below(z+.005)) for z in(.835,.88,.925)]],ext=(.27,-.21,.80,.17,1.06),rig=sk,sym=True,tris=1000)
belt('Kunai belt',lambda p:np.minimum(beltf(p,.020,.027,wr=0),np.minimum.reduce([np.minimum(ell((p-V(x,y,.945))@rot('z',a),(0,0,0),(.013,.006,.050)),np.minimum(cone(p,(x,y,.99),(x,y,1.035),.006,.006),np.abs(np.hypot(np.hypot((p[...,0]-x)*np.cos(np.radians(a))+(p[...,1]-y)*np.sin(np.radians(a)),p[...,2]-1.047)-.012,(p[...,1]-y)*np.cos(np.radians(a))-(p[...,0]-x)*np.sin(np.radians(a))))-.004)) for x,y,a in((.10,-.138,40),(.140,-.115,50),(-.10,-.138,-40),(-.140,-.115,-50))])),base=LEATHER,zones=[(STEEL,below(.984)),(STEEL,above(1.03))],ext=(.25,-.2,.88,.21,1.08),tris=1400,h_=0)
belt('Gourd belt',lambda p:np.minimum(beltf(p,.018,.026,wr=0),smin(smin(ell(p,(.195,-.03,.905),(.050,.050,.052)),ell(p,(.195,-.03,.975),(.032,.032,.034)),.015),cone(p,(.195,-.03,1.0),(.195,-.03,1.022),.010,.011),.004)),base=LEATHER,zones=[(WOOD,lambda p:.137-p[...,0],below(1.012)),(TRIM,lambda p:.137-p[...,0],above(1.012))])
belt('Chain belt',lambda p:smax(torso(p)-.034+.012*np.abs(np.sin(np.arctan2(p[...,1]-.01,p[...,0]*.8)*16)),np.abs(p[...,2]-.995+.10*p[...,0])-.013,.006),base=STEEL,tris=1300)
belt('Tail belt',lambda p:np.minimum(beltf(p,.024,.029,wr=0),d_tail(p)),zones=[(FUR,lambda p:.146-Y(p),below(1.03))],ext=(.25,-.21,.60,.42,1.12),rig=['Hips'],tris=1100)
TAILC=bez([(0,.13,1.0),(0,.30,.98),(.06,.42,.80),(.10,.30,.68)],9)
def d_tail(p):
    d=np.full(p.shape[:-1],9.)
    for i in range(8): d=smin(d,cone(p,TAILC[i],TAILC[i+1],.018+.004*i,.022+.004*i if i<7 else .012),.012)
    return d-.003*noise(p,110)

# ============================================================ shoulders
AP=lambda p:arm(p)
SHB=['Chest']+S2('Shoulder','UpperArm')
def shoulder(name,f,zones=(),base=STEEL,tris=1000,side=0,ext=(.46,-.17,1.16,.17,1.66),rig=None,h=.005,**fl):
    g=(lambda p:np.where(p[...,0]*side>=0,f(p),9.)) if side else f
    lo=-ext[0] if side<=0 else .02; hi=ext[0] if side>=0 else -.02
    item('shoulder',name,lambda:[solid(g,(lo,ext[1],ext[2]),(hi,ext[3],ext[4]),rig or S2('UpperArm'),tris,list(zones),h,sym=not side,base=base)],**({'asym':1} if side else {}),**fl)
def dome(u,r,cut,ry=1.,th=0):
    def f(p):
        a=AP(p); d=ell(a,(u,0,.004),(r*1.15,r*ry,r)); d=smax(d,a[...,0]-cut-.014*np.cos(np.clip(a[...,1]/.09,-1.3,1.3)*1.5),.004); return smax(smax(d,-(a[...,2]+.016),.006),-(ab(p)[...,0]-.135),.006)
    return f
def many(*fs): return lambda p:np.minimum.reduce([f(p) for f in fs])
edge=lambda e,w=.012:(TRIM,lambda p:e+.014*np.cos(np.clip(arm(p)[...,1]/.09,-1.3,1.3)*1.5)-w-U(p),lambda p:U(p)-e-.02)
tiers=many(*[P.plate(i) for i in range(3)])
shoulder('Three tier plates',tiers,[edge(.050),edge(.098),edge(.142)],tris=1400)
shoulder('Single guard',dome(.045,.102,.085),[edge(.085),*stripe(TRIM,lambda p:arm(p)[...,1],.006)])
shoulder('Left guard',dome(.045,.108,.10),[edge(.10),(SECOND,lambda p:np.hypot(U(p)-.055,arm(p)[...,1])-.030)],side=1)
shoulder('Round domes',lambda p:ell(AP(p),(.030,0,.030),(.105,.100,.085)),[(TRIM,uover(.092)),(GLOWZ,lambda p:np.hypot(U(p)-.03,arm(p)[...,1])-.022,lambda p:.09-arm(p)[...,2])],base=MAIN)
shoulder('Spiked guards',many(dome(.045,.102,.095),lambda p:np.minimum.reduce([cone(AP(p),(u,y,.08),(u-.01,y*1.5,.175),.021,.001) for u,y in((.03,0),(.065,.045),(.065,-.045))])),[edge(.095),(TRIM,lambda p:.112-arm(p)[...,2])],tris=1300)
def flick(p):
    a=AP(p); d=dome(.040,.100,.085)(p)
    for k in(-1,0,1): d=smin(d,ell(a,(-.005+.02*abs(k),k*.045,.095-.012*abs(k)),(.075,.020,.022),rot('y',28)),.015)
    return d
shoulder('Flared wings',lambda p:smin(dome(.045,.102,.090)(p),smax(ell(AP(p),(.125,0,.075),(.105,.080,.018),rot('y',-26)),AP(p)[...,0]-.21,.004),.012),[(TRIM,uover(.165)),edge(.09)],base=MAIN,ext=(.50,-.17,1.16,.17,1.68))
shoulder('Dragon pauldrons',flick,[edge(.085),(TRIM,lambda p:.098-arm(p)[...,2])],base=MAIN,pat='scale',tris=1300)
def sode(n,w,L,gap=.004):
    def f(p):
        a=AP(p); q=ab(p); d=np.full(p.shape[:-1],9.)
        for i in range(n):
            c=.02+L*(i+.5)/n; d=np.minimum(d,box(np.stack([a[...,0]-c,a[...,1],a[...,2]-.092-.006*(i%2)+.9*a[...,1]**2/.12],-1),(L/n/2-gap*0+.001,w,.0065),.004))
        return d
    return f
shoulder('Samurai panels',sode(5,.090,.20),[*[(TRIM,uover(.02+.04*i-.004),uunder(.02+.04*i+.004)) for i in(1,2,3,4)]],base=MAIN,tris=1300,ext=(.50,-.14,1.16,.14,1.66))
shoulder('Short lacquer panels',sode(3,.080,.13),[(TRIM,uover(.138)),*[(SECOND,uover(.02+.043*i-.004),uunder(.02+.043*i+.004)) for i in(1,2)]],base=DARK,ext=(.46,-.14,1.2,.14,1.66))
shoulder('Great panels',sode(7,.105,.26),[*[(TRIM,uover(.02+.0371*i-.0035),uunder(.02+.0371*i+.0035)) for i in range(1,7)]],base=SECOND,tris=1700,ext=(.54,-.15,1.10,.15,1.66))
def mantle(r,z0,o=.030,rough=0,k=70):
    def f(p):
        q=ab(p); b=smin(torso(p),arms(p),.05); d=np.abs(b-o)-.010; d=smax(d,(z0-p[...,2])+0,.008); d=smax(d,U(p)-r,.008); d=smax(d,-cone(q,(0,.0,1.46),(0,-.01,1.75),.080,.115),.008); return d-rough*np.abs(noise(p,k))
    return f
MB=['Chest','Neck']+S2('Shoulder','UpperArm')
shoulder('Fur mantle',mantle(.10,1.40,.030,.020),base=FUR,rig=MB,tris=2000,ext=(.40,-.22,1.36,.22,1.62))
shoulder('Short cape collar',mantle(.12,1.34,.026),[(TRIM,uover(.10)),(TRIM,below(1.36),lambda p:U(p)-.1),*stripe(TRIM,lambda p:p[...,0]*0+X(p),.012,front)],base=MAIN,rig=MB,tris=1300,ext=(.42,-.22,1.30,.22,1.62))
shoulder('Feather mantle',lambda p:mantle(.13,1.33,.030)(p)-.013*np.maximum(0,np.sin(p[...,2]*75+5*np.sin(np.arctan2(p[...,1],p[...,0])*7))),[(SECOND,lambda p:np.sin(p[...,2]*37))],base=MAIN,rig=MB,tris=2000,ext=(.44,-.23,1.29,.23,1.62))
shoulder('Poncho',mantle(.19,1.20,.034),[(TRIM,below(1.222),lambda p:U(p)-.16),(TRIM,uover(.170)),*band(SECOND,1.30,.012)],base=MAIN,rig=MB,tris=1500,ext=(.46,-.23,1.16,.23,1.62))
shoulder('Skull guards',lambda p:smax(smin(smin(ell(AP(p),(.045,-.01,.052),(.078,.072,.062)),ell(AP(p),(.105,-.045,.040),(.040,.036,.034)),.02),9*0+ell(AP(p),(.10,-.025,.058),(.040,.030,.045)),.02),-np.minimum(ell(AP(p),(.105,-.052,.080),(.018,.019,.02)),ell(AP(p),(.112,-.004,.082),(.018,.019,.02))),.004),base=CLOTHW,tris=1400)
shoulder('Right horn guard',many(dome(.045,.106,.10),lambda p:smin(cone(AP(p),(.03,0,.08),(.045,0,.16),.032,.020),cone(AP(p),(.045,0,.16),(-.01,0,.225),.020,.001),.01)),[edge(.10),(CLOTHW,lambda p:.112-arm(p)[...,2])],side=-1,ext=(.48,-.17,1.16,.17,1.74))
shoulder('Epaulettes',lambda p:np.minimum(box(np.stack([AP(p)[...,0]-.020,AP(p)[...,1],AP(p)[...,2]-.088+.9*AP(p)[...,1]**2/.12],-1),(.062,.052,.008),.006),smax(np.abs(ell(AP(p),(.040,0,.0),(.090,.080,.092)))-.006,np.maximum(.070-AP(p)[...,0],AP(p)[...,0]-.110-.005*np.sin(AP(p)[...,1]*320)),.003)),[(TRIM,uover(.066))],base=MAIN,tris=1300)
shoulder('Rope wraps',lambda p:smax(arms(p)-.018-.006*np.sin(U(p)*230),np.maximum(-U(p)-.02,U(p)-.075),.006),base=CLOTHW,tris=1200)
shoulder('Shuriken guards',many(dome(.040,.100,.080),lambda p:smax(np.hypot(U(p)-.035,arm(p)[...,1])-.036-.030*np.cos(2*np.arctan2(arm(p)[...,1],U(p)-.035))**4,np.abs(arm(p)[...,2]-.106)-.006,.002)),[(TRIM,lambda p:.0995-arm(p)[...,2]),edge(.08)],tris=1400)
shoulder('Crystal shards',many(dome(.040,.098,.075),lambda p:np.minimum.reduce([smax(cone(AP(p),(u,y,.05),(u+du,y*1.6,h),.026,.001),-9,.001) for u,y,du,h in((.02,0,-.02,.20),(.055,.04,.02,.16),(.050,-.045,.02,.155))])),[edge(.075),(GLOWZ,lambda p:.103-arm(p)[...,2])],base=DARK,ext=(.46,-.17,1.16,.17,1.72))

# ============================================================ neck
NB=['Chest','Neck']
def neck(name,f,tails=(),zones=(),base=MAIN,tris=1100,ext=(.17,-.17,1.36,.19,1.63),h=.0052,sym=False,**fl):
    def mk():
        a=[solid(f,(-ext[0],ext[1],ext[2]),(ext[0],ext[3],ext[4]),NB,tris,list(zones),h,sym=sym,base=base)] if f else []
        return a+[tail(t[0],t[1],**(t[2] if len(t)>2 else {})) for t in tails]
    item('neck',name,mk,**fl)
def ring(r,z,w,tilt=.03,rx=1.05,wob=0):
    def f(p):
        q=p-V(0,.012,1.525); th=np.arctan2(q[...,1],q[...,0]); return np.hypot(np.hypot(q[...,0]/rx,q[...,1])-r-wob*np.sin(3*th),q[...,2]-z-tilt*np.sin(th))-w
    return f
neck('Long hero scarf',P.scarf,[('ScarfL',tw(.030,.070)),('ScarfR',tw(.030,.070))],tris=1700)
neck('Short scarf',P.scarf,[('ScarfL',tw(.030,.050),dict(L=.5))],tris=1700)
neck('Neck wrap',P.scarf,tris=1700)
neck('Thin twin tails',lambda p:smin(ring(.086,-.008,.017)(p),ell(p,(.03,.115,1.545),(.026,.020,.022)),.01),[('ScarfL',tw(.013,.026)),('ScarfR',tw(.013,.026))])
neck('Wide war scarf',lambda p:np.minimum(P.scarf(p),ring(.112,-.028,.030)(p)),[('ScarfL',tw(.045,.105),dict(rag=.05)),('ScarfR',tw(.045,.090),dict(rag=.05))],tris=1900)
neck('Ragged scarf',lambda p:P.scarf(p)-.004*noise(p,90),[('ScarfL',lambda s:.034+.026*s+.008*np.sin(s*17),dict(rag=.06,tip=MAIN))],tris=1900)
neck('Bandana',lambda p:np.minimum(ring(.084,-.006,.016)(p),smax(np.abs(torso(p)-.030)-.006,np.maximum(1.40+1.1*X(p)-p[...,2],np.maximum(p[...,2]-1.52,p[...,1])),.006)),zones=[(TRIM,lambda p:Zc(p)-1.425-1.1*X(p),front)],sym=True)
neck('Fur collar',lambda p:ring(.108,-.012,.038,wob=0)(p)-.016*np.abs(noise(p,85)),base=FUR,tris=2000,ext=(.20,-.2,1.42,.22,1.63))
neck('Bead necklace',lambda p:smax(np.hypot(np.hypot(p[...,0]/1.05,(p[...,1]+.012))-.105-0*p[...,0],p[...,2]-1.475-.55*(p[...,1]+.012))-.018+.010*np.abs(np.sin(np.arctan2(p[...,1]+.012,p[...,0])*11)),-9,.01),base=WOOD,tris=1900,ext=(.16,-.17,1.38,.15,1.57),h=.0045)
neck('Fang necklace',lambda p:np.minimum(ring(.092,-.030,.006,.045)(p),np.minimum.reduce([cone(p,(x,-.108+.25*abs(x),1.462+.35*abs(x)),(x*1.1,-.128+.2*abs(x),1.415+.45*abs(x)),.0095,.001) for x in(-.056,-.028,0,.028,.056)])),base=LEATHER,zones=[(CLOTHW,lambda p:Y(p)+.074,lambda p:Zc(p)-1.466-.35*X(p))],h=.0036,tris=1400)
neck('Gem pendant',lambda p:np.minimum(ring(.098,-.040,.0055,.055)(p),smax(ell(p,(0,-.118,1.408),(.024,.014,.030)),-9,.001)),base=TRIM,zones=[(GLOWZ,lambda p:np.hypot(p[...,0],(Zc(p)-1.408)*.8)-.015,front)],h=.0036,tris=1100)
neck('Medallion',lambda p:np.minimum(ring(.098,-.040,.0065,.055)(p),smax(np.hypot(p[...,0],p[...,2]-1.400)-.036,np.abs(p[...,1]+.118)-.007,.003)),base=TRIM,zones=[(DARK,lambda p:np.abs(np.hypot(p[...,0],Zc(p)-1.4)-.022)-.004,lambda p:Y(p)+.122)],h=.0036,tris=1200)
neck('Steel gorget',lambda p:np.minimum(smax(np.abs(torso(p)-.026)-.007,np.maximum(1.435+.25*X(p)-p[...,2],p[...,2]-1.555),.006),ring(.088,.018,.011)(p)),base=STEEL,zones=[(TRIM,lambda p:Zc(p)-1.452-.25*X(p)),(TRIM,above(1.535),lambda p:1.40-Zc(p))],sym=True)
neck('Rope collar',lambda p:ring(.096,-.012,.021)(p)-.004*np.sin(np.arctan2(p[...,1],p[...,0])*22+np.arctan2(p[...,2]-1.51,np.hypot(p[...,0],p[...,1])-.096)*2),base=CLOTHW,tris=1900)
neck('Choker',lambda p:smax(cone(ab(p),(0,.022,1.45),(0,.008,1.60),.070,.052),np.abs(p[...,2]-1.555-.25*(p[...,1]))-.011,.004),zones=[(GLOWZ,lambda p:X(p)-.010,front)],sym=True)
neck('High war collar',lambda p:smax(smax(shell(cone(p,(0,.03,1.44),(0,.045,1.66),.105,.150),.0065),np.maximum(1.45-p[...,2],p[...,2]-1.56-.45*p[...,1]),.005),-np.maximum(p[...,1]+.02,X(p)-.055),.005),zones=[(TRIM,lambda p:1.542+.45*Y(p)-Zc(p))],sym=True,ext=(.18,-.12,1.42,.20,1.70))

# ============================================================ headwear. hair: how much hair stays (all, sides, none)
HB=['Head']
def hv(f): return lambda p:f(hp(p))*HS
def head_item(slot,name,f,zones=(),base=MAIN,tris=1000,ext=(.15,-.19,1.56,.20,1.95),h=.0048,sym=True,tails=(),big=False,**fl):
    g=hv(f); Z=[(z,*[(lambda p,c=c:c(hp(p))) for c in cs]) for z,*cs in zones]
    lo=(-ext[0]*HS,ext[1]*HS,(ext[2]-1.585)*HS+1.585); hi=(ext[0]*HS,ext[3]*HS,(ext[4]-1.585)*HS+1.585)
    def mk():
        a=[solid(g,lo,hi,HB,tris,Z,h,sym=sym,base=base)]
        for t in tails: a.append(raw(*t[0],HB,zone=t[1]))
        return a
    item(slot,name,mk,**fl)
bz=lambda q:P.bandz(q); bandf=lambda q,w=.0135,o=.007,dz=0:smax(head_(q)-o,np.abs(q[...,2]-bz(q)-dz)-w,.004)
platef=lambda q,rx=.044,rz=.019,o=.0125:smax(head_(q)-o,ell(ab(q),(0,-.09,1.757),(rx,.06,rz)),.004)
def strips(L=.20,w=.013,sp=.35,dz=0):                          # knot tails at the back of the head
    out=[]
    for s in(1,-1): 
        a=(V(s*.010,.135,1.795)-HO)*HS+HO+V(0,0,dz); pa=bez([a,a+V(s*.03,.05,0),a+V(s*(.04+sp*.12),L*.6,-L*.35),a+V(s*(.05+sp*.2),L*.75,-L*(.8+.2*s*.5))],9); v,f=loft(pa,(0,0,1),np.linspace(w,w*1.5,9),.0035,RIB); out.append(((v,f),MAIN))
    return out
hat=lambda *a,**k:head_item('head',*a,**k)
hat('Dragon crest band',lambda q:np.minimum(bandf(q),np.minimum(P.crest((q-HO)*HS+HO)/HS,P.gem((q-HO)*HS+HO)/HS)),[(GLOWZ,lambda q:ell(q,(0,-.1045,1.757),(.0092,.012,.0122))),(TRIM,lambda q:-head_(q)+.0088,front,lambda q:X(q)-.047)],h=.0036,tris=1300,ext=(.12,-.14,1.70,.15,1.86))
hat('Shinobi headband',lambda q:np.minimum(bandf(q,.016),platef(q)),[(STEEL,lambda q:-head_(q)+.0088,front,lambda q:X(q)-.050),(DARK,lambda q:-head_(q)+.0118,lambda q:np.abs(X(q)-.030)-.0035,lambda q:np.abs(q[...,2]-1.757)-.0035)],h=.0038,ext=(.12,-.14,1.70,.15,1.86),tails=strips())
hat('Plain headband',lambda q:bandf(q,.012),h=.004,ext=(.12,-.14,1.70,.15,1.86),tails=strips(.26,.011),tris=600)
hat('Rising sun band',lambda q:bandf(q,.017),[(TRIM,lambda q:np.hypot(q[...,0],q[...,2]-1.757)-.012,front)],h=.004,ext=(.12,-.14,1.70,.15,1.86),tails=strips(.18,.016),tris=700)
hat('Wide forehead wrap',lambda q:bandf(q,.026,.008,.012)-.0012*np.sin(q[...,2]*300),base=CLOTHW,h=.0042,ext=(.12,-.14,1.68,.15,1.88),tris=900)
hat('Jewel circlet',lambda q:np.minimum(bandf(q,.0055,.006),np.minimum.reduce([ell(ab(q),(x,y,1.757+dz),(r,.009,r*1.4)) for x,y,dz,r in((0,-.103,.002,.013),(.030,-.099,0,.008),(.054,-.086,0,.007))])),[(GLOWZ,lambda q:-head_(q)+.0085,front,lambda q:X(q)-.066)],base=TRIM,h=.0034,ext=(.12,-.14,1.70,.15,1.86))
hat('Winged circlet',lambda q:np.minimum(bandf(q,.007,.006),np.minimum.reduce([smax(ell(ab(q),(.106+.02*i,.02+.04*i,1.79+.012*i),(.010,.018,.062),rot('x',-28-9*i)),-9,.001) for i in range(3)])),[(CLOTHW,lambda q:.098-X(q),above(1.762))],base=TRIM,h=.004,ext=(.17,-.14,1.70,.24,1.90))
def crown(q):
    d=smax(np.abs(np.hypot(q[...,0],(q[...,1]-.02)*.92)-.108-.06*(q[...,2]-1.78))-.006,np.maximum(1.775-q[...,2],q[...,2]-1.815-.045*np.maximum(np.cos(np.arctan2(q[...,1]-.02,q[...,0])*8+np.pi),0)),.003); return d
hat('King crown',crown,[(GLOWZ,lambda q:np.hypot(X(q),(q[...,2]-1.800)*.7)-.010,front),(GLOWZ,lambda q:np.hypot(X(q)-.062,(q[...,2]-1.797)*.7)-.007,front)],base=TRIM,h=.0042,ext=(.14,-.13,1.76,.17,1.88),tris=1100)
def horns(P0,P1,P2,P3,r0,n=7):
    pts=bez([P0,P1,P2,P3],n+1)
    def f(q):
        a=ab(q); d=np.full(q.shape[:-1],9.)
        for i in range(n): d=smin(d,cone(a,pts[i],pts[i+1],r0*(1-i/n)+.003,r0*(1-(i+1)/n)+.003),.004)
        return d
    return f
def hornhat(name,ho,base=CLOTHW,b=True,**k):
    hat(name,(lambda q:np.minimum(bandf(q,.010),ho(q))) if b else ho,[(base,lambda q:-head_(q)+.0095)],**k)
hornhat('Demon horns',horns((.045,-.080,1.785),(.075,-.12,1.83),(.115,-.10,1.88),(.100,-.06,1.96),.017),ext=(.16,-.17,1.70,.15,1.98))
hornhat('Ram horns',horns((.075,-.030,1.80),(.16,.0,1.86),(.18,.09,1.74),(.120,-.02,1.70),.026,9),base=WOOD,ext=(.20,-.15,1.66,.16,1.88))
hornhat('Bull horns',horns((.080,-.020,1.80),(.16,-.02,1.79),(.20,-.05,1.85),(.170,-.06,1.95),.024),base=CLOTHW,ext=(.22,-.15,1.70,.15,1.98))
hornhat('Antlers',lambda q:np.minimum(horns((.050,-.02,1.815),(.09,.0,1.90),(.15,.03,1.94),(.140,.0,2.04),.013)(q),np.minimum(horns((.085,.0,1.880),(.12,-.05,1.90),(.13,-.08,1.93),(.12,-.09,1.97),.009,5)(q),horns((.120,.015,1.945),(.17,.02,1.96),(.19,.02,1.98),(.200,.0,2.02),.008,5)(q))),base=WOOD,ext=(.23,-.15,1.70,.15,2.06),tris=1200)
hornhat('Unicorn spike',lambda q:cone(q,(0,-.100,1.765),(0,-.17,1.93),.018,.001)-.0015*np.sin(q[...,2]*220),base=TRIM,ext=(.12,-.21,1.70,.15,1.95))
def ears(shape):
    def f(q): a=ab(q); return shape(a)
    return f
def catear(a): return smax(cone(a,(.066,-.045,1.80),(.112,-.062,1.955),.046,.004),-cone(a,(.069,-.082,1.815),(.111,-.092,1.935),.034,.003),.004)
hat('Cat ears',lambda q:np.minimum(bandf(q,.006,.006,.02),catear(ab(q))),[(SECOND,lambda q:q[...,1]+.062,above(1.80))],h=.0044,ext=(.17,-.14,1.74,.15,1.98))
hat('Fox ears',lambda q:np.minimum(bandf(q,.006,.006,.02),smax(cone(ab(q),(.066,-.045,1.80),(.135,-.070,2.02),.046,.004),-cone(ab(q),(.069,-.084,1.82),(.133,-.100,1.99),.034,.003),.004)),[(CLOTHW,lambda q:q[...,1]+.066,above(1.80)),(TRIM,above(1.955))],h=.0046,ext=(.19,-.15,1.74,.15,2.05))
hat('Rabbit ears',lambda q:np.minimum(bandf(q,.006,.006,.02),smax(ell(ab(q),(.050,.012,1.925),(.026,.016,.115),rot('y',10)),-ell(ab(q),(.050,-.004,1.93),(.016,.012,.09),rot('y',10)),.003)),[(SECOND,lambda q:q[...,1]-.0035,above(1.83))],h=.0045,ext=(.13,-.14,1.74,.15,2.06))
def kasa(r,hh,z0,wob=0): return lambda q:smax(np.abs((q[...,2]-z0-hh*(1-np.hypot(q[...,0],q[...,1]-.02)/r))*np.cos(np.arctan2(hh,r)))-.007+wob*np.sin(np.hypot(q[...,0],q[...,1]-.02)*180),np.hypot(q[...,0],q[...,1]-.02)-r,.004)
rad=lambda q:np.hypot(q[...,0],q[...,1]-.02)
hat('Straw hat',kasa(.235,.115,1.772,.0012),[(TRIM,lambda q:.222-rad(q)),(TRIM,lambda q:rad(q)-.03)],base=WOOD,hair='sides',ext=(.25,-.24,1.74,.27,1.91),h=.0062,tris=1300)
hat('Wide wanderer hat',kasa(.30,.100,1.770,.0012),[(DARK,lambda q:.284-rad(q)),(SECOND,lambda q:rad(q)-.10)],base=WOOD,hair='sides',ext=(.32,-.30,1.74,.34,1.90),h=.0070,tris=1400)
hat('Paper charm hat',lambda q:np.minimum(kasa(.215,.13,1.775)(q),np.minimum.reduce([box(np.stack([q[...,0]-.165*np.sin(a),q[...,1]-.02+.165*np.cos(a)*1.12,q[...,2]-1.735],-1)@rot('z',np.degrees(a)),(.016,.0045,.062),.002) for a in(1.15,2.2,-1.15,-2.2)])),[(CLOTHW,below(1.785),lambda q:.21-0*rad(q)-rad(q)+0*1e3 if 0 else q[...,2]-1.785),(TRIM,lambda q:.2-rad(q),above(1.785))],base=DARK,hair='sides',ext=(.24,-.22,1.66,.25,1.93),h=.0055,tris=1500)
hat('Witch hat',lambda q:smin(smax(np.abs(q[...,2]-1.795-.02*np.sin(np.arctan2(q[...,1],q[...,0])*2))-.007,rad(q)-.215,.004),smin(cone(q,(0,.02,1.79),(0,.05,1.95),.112,.050),cone(q,(0,.05,1.95),(.01,.115,2.03),.050,.008),.02),.02),[(TRIM,above(1.808),below(1.838))],hair='sides',sym=False,ext=(.23,-.22,1.76,.25,2.05),h=.0062,tris=1300)
hat('Newsboy cap',lambda q:smin(ell(q,(0,.02,1.805),(.128,.140,.052)),smax(ell(q,(0,-.105,1.778),(.078,.065,.012),rot('x',10)),-9,.001),.010),[(SECOND,lambda q:q[...,1]+.115,below(1.80)),(TRIM,above(1.850))],hair='sides',ext=(.15,-.19,1.74,.18,1.87))
hat('Fighter cap',lambda q:np.minimum(smax(scalpf(q)-.010,1.765-q[...,2],.005),smax(ell(q,(0,-.115,1.772),(.070,.085,.012),rot('x',12)),q[...,1]+.06,.004)),[(SECOND,lambda q:q[...,1]+.098,below(1.79)),(TRIM,lambda q:np.hypot(q[...,0],q[...,2]-1.80)-.017,front)],hair='sides',ext=(.13,-.21,1.74,.16,1.87))
def scalpf(q): a=ab(q); return head_(np.stack([a[...,0]*.97,q[...,1],q[...,2]],-1))-.012
def hoodf(q,o=.022,face=.066,peak=.0):
    a=ab(q); d=smin(head_(q)-o,ell(q,(0,.055,1.73),(.110,.108,.115)),.03); d=smin(d,cone(q,(0,.05,1.80),(0,.13+peak,1.80+peak*.3),.075,.020),.05); d=smin(d,cone(q,(0,.025,1.56),(0,.03,1.65),.105,.090),.03)
    return smax(smax(d,-ell(a,(0,-.12,1.695),(face,.10,.092)),.01),1.535-q[...,2],.005)
hat('Deep hood',lambda q:hoodf(q,.022,.070,.05),[(TRIM,lambda q:ell(ab(q),(0,-.12,1.695),(.070,.10,.092))-.012)],hair='none',ext=(.15,-.16,1.50,.24,1.89),h=.0056,tris=1500)
hat('Ninja cowl',lambda q:smax(smax(head_(q)-.012,-smax(ell(ab(q),(0,-.10,1.700),(.075,.06,.026)),9*0-1,.001),.005),1.56-q[...,2],.005),[(SECOND,lambda q:np.abs(q[...,2]-1.752-.18*(q[...,1]+.09))-.012)],hair='none',ext=(.13,-.15,1.53,.16,1.87),tris=1600)
hat('Head wrap',lambda q:smax(scalpf(q)-.004-.004*np.sin(q[...,2]*150+q[...,0]*60),1.755-.35*(q[...,1]+.09)-q[...,2],.006),[(TRIM,lambda q:q[...,2]-1.772+.35*(q[...,1]+.09))],hair='none',ext=(.13,-.14,1.66,.17,1.88),sym=False,tris=1300,tails=strips(.18,.016))
hat('Turban',lambda q:smin(ell(q,(0,.025,1.80),(.135,.142,.070)),ell(q,(0,.02,1.855),(.085,.09,.05)),.03)-.007*np.sin(q[...,0]*70+np.abs(q[...,2]-1.8)*110*np.sign(q[...,0]+1e-6)),[(TRIM,lambda q:np.hypot(q[...,0],q[...,2]-1.812)-.019,lambda q:q[...,1]+.10)],hair='none',ext=(.16,-.15,1.73,.20,1.93),sym=False,tris=1500)
def kabuto(q,crest):
    d=smax(scalpf(q)-.016,1.768-.05*(q[...,1])-q[...,2],.005); n=smax(np.abs(np.hypot(q[...,0],(q[...,1]-.02)*.95)-.112-.75*np.maximum(1.79-q[...,2],0))-.006,np.maximum(1.665-q[...,2],np.maximum(q[...,2]-1.79,-q[...,1]-.045)),.004); br=smax(ell(q,(0,-.095,1.775),(.095,.060,.012),rot('x',14)),q[...,1]+.05,.004)
    return np.minimum(np.minimum(d,n),np.minimum(br,crest(ab(q))))
cr1=lambda a:horns((.018,-.125,1.785),(.05,-.14,1.80),(.105,-.13,1.86),(.115,-.11,1.975),.012)(a)
cr2=lambda a:smax(np.abs(np.hypot(a[...,0],a[...,2]-1.90)-.078)-.016*np.clip((1.93-a[...,2])/.09,.05,1),np.maximum(np.abs(a[...,1]+.128)-.005,a[...,2]-1.955),.003)
cr3=lambda a:smax(np.abs(a[...,0])-.006,np.maximum(np.abs(np.hypot(a[...,1]-.02,a[...,2]-1.745)-.150)-.026,1.79-a[...,2]),.004)
kz=[*[(TRIM,above(z-.004),below(z+.004),lambda q:-q[...,1]-.03,lambda q:.108-rad(q)) for z in(1.70,1.735,1.77)],(SECOND,below(1.775),lambda q:.110-rad(q),lambda q:-q[...,1]-.04)]
hat('Samurai helmet',lambda q:kabuto(q,cr1),[*kz,(TRIM,lambda q:q[...,1]+.108,above(1.788))],base=STEEL,hair='none',ext=(.22,-.18,1.64,.24,1.99),tris=1900)
hat('Moon crest helmet',lambda q:kabuto(q,cr2),[*kz,(TRIM,lambda q:q[...,1]+.115,above(1.800))],base=DARK,hair='none',ext=(.22,-.18,1.64,.24,1.99),tris=1900)
hat('Plumed helmet',lambda q:kabuto(q,cr3)-0,[*kz,(MAIN,lambda q:X(q)-.012,lambda q:.142-np.hypot(q[...,1]-.02,q[...,2]-1.745))],base=STEEL,hair='none',ext=(.22,-.18,1.64,.24,1.94),tris=1900)
hat('Scouter band',lambda q:np.minimum(bandf(q,.006,.006,-.01),np.minimum(box(q-V(.108,.01,1.725),(.014,.026,.030),.008),smax(np.abs(np.hypot(q[...,0]-.0,q[...,1]+.0)-.118)-.003,np.maximum(np.abs(q[...,0]-.045)-.030,np.maximum(q[...,1],np.abs(q[...,2]-1.695)-.019)),.002))),[(GLOWZ,lambda q:q[...,1]+.08,lambda q:-head_(q)+.010,lambda q:-q[...,0]+.01)],base=STEEL,sym=False,h=.0036,ext=(.14,-.14,1.65,.15,1.80),asym=1)
hat('Headphones',lambda q:np.minimum(smax(np.abs(np.hypot(q[...,0]*.98,q[...,2]-1.72)-.122)-.007,np.maximum(np.abs(q[...,1]-.015)-.012,1.70-q[...,2]),.004),smax(np.hypot(q[...,1]-.015,q[...,2]-1.695)-.036,np.abs(X(q)-.110)-.017,.008)),[(TRIM,lambda q:np.hypot(q[...,1]-.015,q[...,2]-1.695)-.022,lambda q:.12-X(q))],ext=(.14,-.05,1.64,.08,1.87))
hat('Goggles up',lambda q:np.minimum(bandf(q,.010,.008,.022),smax(np.hypot(X(q)-.036,q[...,2]-1.783)-.030,np.abs(q[...,1]+.100+.6*X(q)*0)-.020,.006)),[(TRIM,lambda q:np.hypot(X(q)-.036,q[...,2]-1.783)-.034,lambda q:q[...,1]+.085),(GLOWZ,lambda q:np.hypot(X(q)-.036,q[...,2]-1.783)-.021,lambda q:q[...,1]+.108)],base=LEATHER,ext=(.12,-.15,1.72,.15,1.88),h=.0042)
hat('Halo',lambda q:np.hypot(np.hypot(q[...,0],q[...,1]-.03)-.085,q[...,2]-1.965)-.0085,base=GLOWZ,ext=(.11,-.08,1.94,.14,1.99),h=.0045,tris=700)
hat('Hair sticks',lambda q:np.minimum(cone(ab(q)*[1,1,1],(-.05,.125,1.76),(.13,.115,1.90),.0045,.0045),ell(ab(q),(.13,.115,1.90),(.011,.011,.011))),[(SECOND,lambda q:.120-X(q))],base=TRIM,ext=(.16,.09,1.74,.15,1.93),h=.0036,tris=600)
hat('Wolf pelt',lambda q:smin(smax(scalpf(q)-.018,1.76-.45*(q[...,1]+.09)-q[...,2],.01),smin(ell(q,(0,-.115,1.815),(.040,.062,.026)),smax(cone(ab(q),(.062,.0,1.83),(.082,.012,1.905),.030,.004),-9,.001),.012),.02)-.005*noise(q,95),[(DARK,lambda q:q[...,1]+.165),(GLOWZ,lambda q:np.hypot(X(q)-.034,q[...,1]+.085)-.007)],base=FUR,hair='sides',ext=(.15,-.19,1.60,.18,1.93),tris=1800)

# ============================================================ face
face=lambda *a,**k:head_item('face',*a,**k)
ml=P.maskline; F1=dict(ext=(.12,-.17,1.54,.13,1.76),h=.0044)
eyes=lambda q:ell(ab(q),(.037,-.112,1.6945),(.030,.030,.0155),rot('y',-14))
def half(o=.006,wr=.0012,top=None,extra=None):
    def f(q):
        d=head_(q)-o-wr*np.sin(q[...,2]*260+X(q)*90)*sstep(0,.05,X(q)); d=smax(d,q[...,2]-(top or ml)(q),.004); d=smax(d,q[...,1]-.045,.01); return extra(q,d) if extra else d
    return f
face('Cloth half mask',half(),**F1)
face('Low mask',half(top=lambda q:1.640+.05*X(q)),**F1)
face('Striped mask',half(wr=0),[*rows(1.60,1.66,3,.0045,TRIM)],**F1)
face('Split mask',half(wr=0),[(SECOND,lambda q:q[...,0])],sym=False,asym=1,**F1)
muz=lambda q,d:smin(d,smin(ell(q,(0,-.105,1.640),(.034,.036,.030)),ell(ab(q),(.055,-.070,1.632),(.026,.022,.022)),.01),.01)
face('Respirator',half(.007,0,extra=muz),[(STEEL,lambda q:np.hypot(X(q)-.055,q[...,2]-1.632)-.019,lambda q:q[...,1]+.065),(GLOWZ,lambda q:np.hypot(q[...,0],q[...,2]-1.640)-.012,lambda q:q[...,1]+.12)],base=DARK,**F1)
def onih(q,d):
    a=ab(q); d=smin(d,ell(a,(0,-.110,1.632),(.040,.022,.026)),.012); d=smin(d,cone(a,(0,-.108,1.60),(0,-.122,1.565),.013,.003),.01); d=smax(d,-ell(a,(0,-.134,1.632),(.034,.016,.008)),.003); return np.minimum(d,cone(a,(.024,-.122,1.622),(.028,-.130,1.657),.0062,.0008))
OZ=[(CLOTHW,lambda q:cone(ab(q),(.024,-.122,1.622),(.028,-.130,1.657),.0066,.001)),(DARK,lambda q:ell(ab(q),(0,-.134,1.632),(.036,.022,.010)))]
face('Demon half mask',half(.008,0,extra=onih),OZ,**F1)
face('Mempo war mask',half(.010,0,extra=lambda q,d:onih(q,d)-.002*np.abs(np.sin(X(q)*180))*(X(q)>.045)),[*OZ,(TRIM,lambda q:ml(q)-.010-q[...,2])],base=STEEL,**F1)
face('Skull jaw',half(.007,0,extra=lambda q,d:smax(d,-smax(np.abs(q[...,2]-1.634)-.017,np.maximum(np.abs(np.abs(((q[...,0]/.013+.5)%1)-.5)-.5)*.013-.0012,X(q)-.042),.001)*1.,.001)),[(DARK,lambda q:np.abs(q[...,2]-1.634)-.0016,lambda q:X(q)-.046),*[(DARK,lambda q,x=x:np.abs(X(q)-x)-.0013,lambda q:np.abs(q[...,2]-1.634)-.014) for x in(.0,.012,.024,.036)]],base=CLOTHW,**F1)
def full(q,o=.0095):
    a=ab(q); d=smin(head_(q)-o-.007*sstep(1.722,1.742,q[...,2]),ell(q,(0,-.03,1.68),(.092,.085,.105)),.02); d=smax(d,q[...,1]+.015,.006); d=smax(d,1.585-q[...,2],.006); return smax(d,q[...,2]-1.79,.006)
FF=dict(ext=(.13,-.21,1.54,.03,1.86),h=.0042,tris=1300)
def fullm(add): return lambda q:smax(add(q,full(q)),-eyes(q),.003)
face('Fox mask',fullm(lambda q,d:smin(smin(d,cone(q,(0,-.095,1.66),(0,-.160,1.638),.030,.009),.02),smax(cone(ab(q),(.055,-.075,1.775),(.078,-.070,1.855),.026,.002),-9,.001),.008)),[(TRIM,lambda q:np.abs(q[...,2]-1.650+.45*(X(q)-.05))-.0045,lambda q:.042-X(q),lambda q:X(q)-.082),(TRIM,lambda q:np.hypot(q[...,0],(q[...,2]-1.752)*.6)-.010),(TRIM,above(1.82)),(DARK,lambda q:q[...,1]+.157)],base=CLOTHW,hideface=1,**FF)
face('Cat mask',fullm(lambda q,d:np.minimum(smin(d,ell(q,(0,-.108,1.648),(.026,.020,.018)),.015),smax(cone(ab(q),(.058,-.070,1.77),(.072,-.070,1.835),.028,.003),-9,.001))),[(SECOND,lambda q:np.abs(X(q)-.020)-.005,above(1.738)),(SECOND,lambda q:np.abs(q[...,2]-1.640)-.0035,lambda q:.045-X(q)),(SECOND,lambda q:np.abs(q[...,2]-1.622)-.0035,lambda q:.045-X(q)),(SECOND,lambda q:q[...,1]+.125)],base=CLOTHW,hideface=1,**FF)
onif=lambda q,d:np.minimum(onih(q,smin(smin(d,cone(ab(q),(.010,-.108,1.712),(.066,-.076,1.745),.0095,.0075),.014),cone(q,(0,-.106,1.70),(0,-.126,1.665),.0065,.0115),.012)),horns((.040,-.085,1.765),(.05,-.12,1.80),(.07,-.13,1.83),(.065,-.12,1.875),.013)(q))
face('Oni mask',fullm(onif),[*OZ,(CLOTHW,above(1.783))],base=SECOND,hideface=1,ext=(.13,-.21,1.54,.03,1.90),h=.0042,tris=1600)
face('Blank mask',fullm(lambda q,d:d),[(TRIM,lambda q:q[...,0]-.0 if 0 else np.abs(q[...,0]-.040)-.0045,lambda q:np.abs(q[...,2]-1.72)-.055)],base=CLOTHW,sym=False,hideface=1,**FF)
face('Swirl mask',lambda q:smax(full(q),-ell(q,(-.037,-.112,1.694),(.017,.03,.017)),.003),[(DARK,lambda q:np.abs(((np.hypot(q[...,0]+.037,q[...,2]-1.694)/.034-np.arctan2(q[...,2]-1.694,q[...,0]+.037)/(2*np.pi))%1)-.5)-.13)],base=TRIM,sym=False,hideface=1,asym=1,**{**FF,'tris':2200}) if 0 else None
face('Crow beak mask',fullm(lambda q,d:smin(d,smin(cone(q,(0,-.095,1.672),(0,-.150,1.655),.030,.017),cone(q,(0,-.150,1.655),(0,-.198,1.615),.017,.003),.008),.015)),[(TRIM,lambda q:q[...,1]+.128),(SECOND,above(1.742))],base=DARK,hideface=1,**FF)
face('Knight visor',lambda q:smax(full(q,.012),-smax(np.abs(q[...,2]-1.694)-.006,X(q)-.066,.002),.002),[*[(DARK,lambda q,x=x:np.abs(X(q)-x)-.0022,lambda q:np.abs(q[...,2]-1.640)-.020,front) for x in(.008,.022,.036)],(TRIM,lambda q:X(q)-.0055,above(1.70))],base=STEEL,hideface=1,**FF)
face('Theatre mask',fullm(lambda q,d:smax(smin(d,ell(ab(q),(.045,-.082,1.660),(.022,.018,.016)),.01),-smax(np.abs(q[...,2]-1.625-7*q[...,0]**2)-.0055,X(q)-.036,.002),.002)),[(SECOND,lambda q:q[...,0]),(TRIM,lambda q:np.abs(q[...,2]-1.735-.1*X(q))-.004,lambda q:np.abs(X(q)-.038)-.022)],base=CLOTHW,sym=False,hideface=1,asym=1,**FF)
FE=dict(ext=(.13,-.16,1.64,.15,1.79),h=.0036)
strap_=lambda q,z=1.70,w=.0045,s=0.:smax(head_(q)-.005,np.abs(q[...,2]-z-s*q[...,0])-w,.002)
face('Eyepatch',lambda q:np.minimum(strap_(q,1.715,.0045,.55),smax(head_(q)-.0095,ell(q,(.036,-.10,1.693),(.027,.05,.023)),.003)),sym=False,asym=1,base=DARK,**FE)
face('Blindfold',lambda q:smax(head_(q)-.0075-.001*np.sin(q[...,2]*300),np.abs(q[...,2]-1.694)-.020,.004),hideface=1,tails=strips(.22,.014,.35,-.09),**FE)
face('Eye bandage',lambda q:smax(head_(q)-.0075-.0012*np.sin((q[...,2]-.3*q[...,0])*280),np.abs(q[...,2]-1.704-.32*q[...,0])-.019,.004),base=CLOTHW,sym=False,asym=1,**FE)
gl=lambda q,r,o:smax(np.hypot(X(q)-.036,q[...,2]-1.692)-r,np.abs(q[...,1]+.106-.35*np.maximum(X(q)-.03,0))-o,.003)
face('Round glasses',lambda q:np.minimum(np.minimum(smax(np.abs(np.hypot(X(q)-.036,q[...,2]-1.692)-.0235)-.0028,np.abs(q[...,1]+.112-.3*np.maximum(X(q)-.03,0))-.003,.001),box(np.stack([X(q),q[...,1]+.114,q[...,2]-1.697],-1),(.013,.0028,.0024),.002)),cone(ab(q),(.059,-.103,1.697),(.099,.010,1.699),.0028,.0028)),base=TRIM,ext=(.12,-.13,1.65,.04,1.73),h=.0028,tris=1500)
face('Dark shades',lambda q:np.minimum(smax(np.hypot((X(q)-.036)*.85,(q[...,2]-1.692)*1.25)-.024,np.abs(q[...,1]+.110-.35*np.maximum(X(q)-.025,0))-.0045,.002),np.minimum(box(np.stack([X(q),q[...,1]+.113,q[...,2]-1.700],-1),(.016,.003,.003),.002),cone(ab(q),(.060,-.100,1.699),(.099,.010,1.699),.0030,.0030))),[(TRIM,above(1.7065))],base=DARK,ext=(.12,-.13,1.65,.04,1.73),h=.0032)
face('Battle goggles',lambda q:np.minimum(strap_(q,1.694,.009),smin(gl(q,.029,.016),box(np.stack([X(q),q[...,1]+.108,q[...,2]-1.692],-1),(.012,.008,.007),.004),.004)),[(GLOWZ,lambda q:np.hypot(X(q)-.036,q[...,2]-1.692)-.0205,lambda q:q[...,1]+.112-.35*np.maximum(X(q)-.03,0))],base=LEATHER,hideface=1,ext=(.13,-.15,1.64,.15,1.75),h=.0038)
face('Energy visor',lambda q:smax(np.abs(np.hypot(q[...,0]*1.02,q[...,1]+.006)-.114)-.004,np.maximum(np.abs(q[...,2]-1.694)-.017+.05*np.maximum(X(q)-.05,0)*3,q[...,1]-.01),.002),[(DARK,lambda q:.095-X(q))],base=GLOWZ,hideface=1,**FE)
face('Paper talisman',lambda q:np.minimum(smax(np.abs(q[...,1]+.122+.02*np.sin((q[...,2]-1.6)*22))-.0022,np.maximum(X(q)-.034,np.maximum(1.592-q[...,2],q[...,2]-1.765)),.001),strap_(q,1.758,.004)),[(TRIM,lambda q:np.abs(np.hypot(q[...,0],q[...,2]-1.715)-.015)-.003,front),(TRIM,lambda q:X(q)-.0028,front,lambda q:np.abs(q[...,2]-1.650)-.038),(TRIM,lambda q:np.abs(q[...,2]-1.668)-.0028,front,lambda q:X(q)-.018),(TRIM,lambda q:np.abs(q[...,2]-1.640)-.0028,front,lambda q:X(q)-.014)],base=CLOTHW,ext=(.12,-.16,1.57,.15,1.78),h=.0032,tris=1300)
face('Nose bandage',lambda q:smax(head_(q)-.0028,np.maximum(np.abs(q[...,2]-1.672)-.0065,X(q)-.026),.0015),base=CLOTHW,ext=(.05,-.14,1.65,-.05,1.70),h=.0025,tris=260)

# ============================================================ back
CB=['Chest']
def gear(name,f,zones=(),base=STEEL,tris=1200,ext=(.35,.10,.80,.34,1.75),h=.0055,sym=False,**fl):
    item('back',name,lambda:[solid(f,(-ext[0],ext[1],ext[2]),(ext[0],ext[3],ext[4]),CB,tris,list(zones),h,sym=sym,base=base)],**fl)
def sword(p,m=1,dy=0.):
    q=p*[m,1,1]-[0,dy,0]; return q
sheathz=lambda m=1,dy=0,c=DARK:[(c,lambda p:-P.sheath(sword(p,m,dy))*-1-.0015),(SECOND,lambda p:P.handle(sword(p,m,dy))-.0015)]
katana=lambda m=1,dy=0:(lambda p:np.minimum(np.minimum(P.sheath(sword(p,m,dy)),P.handle(sword(p,m,dy))),P.guard(sword(p,m,dy))))
gear('Back sword',katana(),sheathz(),base=TRIM,h=.0045,asym=1,ext=(.36,.11,.82,.26,1.72))
gear('Crossed swords',lambda p:np.minimum(katana()(p),katana(-1,.040)(p)),[*sheathz(),*sheathz(-1,.040)],base=TRIM,h=.0048,tris=2000,ext=(.36,.11,.82,.30,1.72))
def straight(p,x,L=.40,w=.024,t=.012,y=.185,z0=1.05,a=0):
    q=(p-V(x,y,z0))@rot('y',a); return q
gear('Twin short swords',lambda p:np.minimum.reduce([np.minimum(box((q:=straight(p,s*.07,a=s*-8))-V(0,0,.17),(.020,.012,.17),.008),np.minimum(box(q-V(0,0,.345),(.034,.018,.007),.003),box(q-V(0,0,.42),(.012,.010,.07),.006))) for s in(1,-1)]),[(DARK,below(1.385)),(SECOND,above(1.408))],base=TRIM,h=.0048,ext=(.20,.14,1.0,.23,1.58))
def great(p):
    q=(p-V(0,.205,1.20))@rot('y',-38); u=q[...,2]; w=.055+.012*sstep(0,-.5,u); bl=box(np.stack([q[...,0],q[...,1],u+.12],-1),(.062,.009,.40),.004); bl=smax(bl,-(u+.52)+.9*np.abs(q[...,0]+.02)-.0,.004); return np.minimum(bl,np.minimum(box(q-V(0,0,.29),(.085,.016,.014),.006),cone(q,(0,0,.29),(0,0,.52),.013,.012)))
gear('Great sword',great,[(TRIM,lambda p:.275-((p-V(0,.205,1.20))@rot('y',-38))[...,2],lambda p:((p-V(0,.205,1.20))@rot('y',-38))[...,2]-.306),(LEATHER,lambda p:.306-((p-V(0,.205,1.20))@rot('y',-38))[...,2])],asym=1,h=.0052,ext=(.46,.17,.68,.24,1.66))
def disc4(p,r,n=4): q=p-V(0,.200,1.30); th=np.arctan2(q[...,2],q[...,0]); R=np.hypot(q[...,0],q[...,2]); s=np.abs(np.cos(th*n/2)); return smax(smax(R-r*(.30+.70*s**5),np.abs(q[...,1])-.012*(1-R/r*.7),.003),-(R-.035),.003)
gear('Giant shuriken',lambda p:disc4(p,.30),[(DARK,lambda p:np.hypot(p[...,0],p[...,2]-1.30)-.062)],ext=(.32,.17,.98,.23,1.62),h=.0050,tris=1500)
gear('Six point star',lambda p:disc4(p,.23,6),[(TRIM,lambda p:np.hypot(p[...,0],p[...,2]-1.30)-.062)],ext=(.25,.17,1.05,.23,1.55),h=.0048,tris=1500)
def ring2(p): q=p-V(0,.195,1.30); R=np.hypot(q[...,0],q[...,2]); return np.minimum(smax(np.abs(R-.17)-.030,np.abs(q[...,1])-.008,.004),smax(box(q,(.17,.012,.014),.004),-9,.001))
gear('War ring',ring2,[(TRIM,lambda p:np.abs(np.hypot(p[...,0],p[...,2]-1.30)-.17)-.017),(LEATHER,lambda p:np.hypot(p[...,0],p[...,2]-1.30)-.135)],ext=(.22,.17,1.08,.22,1.52))
def scroll(r,L,a,z=1.28,y=None):
    y=y or .150+r; D_=V(np.cos(np.radians(a)),0,np.sin(np.radians(a))); c=V(0,y,z); return lambda p:np.minimum(smax(np.linalg.norm(np.cross(p-c,D_),axis=-1)-r,np.abs((p-c)@D_)-L,.006),smax(np.linalg.norm(np.cross(p-c,D_),axis=-1)-r*.42,np.abs((p-c)@D_)-L-.035,.006)),(lambda p:np.abs((p-c)@D_))
for nm,r,L,a,z in(('Giant scroll',.075,.30,90,1.22),('Tilted scroll',.055,.26,38,1.28),('Hip scroll',.045,.17,0,1.12)):
    f_,ax_=scroll(r,L,a,z); gear(nm,f_,[(TRIM,lambda p,ax_=ax_,L=L:L-.028-ax_(p),lambda p,ax_=ax_,L=L:ax_(p)-L-.004),(SECOND,lambda p,ax_=ax_:ax_(p)-.035),(WOOD,lambda p,ax_=ax_,L=L:L+.003-ax_(p))],base=CLOTHW,ext=(.36,.11,.80,.32,1.62),tris=1000)
gear('Gourd',lambda p:smin(smin(ell(p,(0,.250,1.13),(.125,.110,.130)),ell(p,(.02,.235,1.33),(.080,.075,.080)),.05),cone(p,(.03,.23,1.39),(.045,.225,1.47),.024,.028),.02),[(TRIM,above(1.445)),*band(SECOND,1.245,.018)],base=WOOD,ext=(.17,.10,.97,.39,1.52))
gear('Quiver',lambda p:np.minimum(cone(p,(-.09,.195,1.02),(.10,.195,1.42),.042,.050),np.minimum.reduce([np.minimum(cone(p,(.09+dx,.195+dy,1.40),(.150+dx*1.3,.195+dy,1.54),.0055,.0055),box((p-V(.150+dx*1.3,.195+dy,1.545))@rot('y',25),(.014,.004,.030),.003)) for dx,dy in((0,0),(-.025,.018),(.022,.014),(.0,-.020))])),[(CLOTHW,above(1.508)),(WOOD,above(1.452))],base=LEATHER,ext=(.24,.13,.96,.27,1.61),asym=1,h=.0045,tris=1500)
gear('Travel pack',lambda p:np.minimum(box(p-V(0,.205,1.25),(.115,.065,.135),.030),np.minimum(cone(p,(-.15,.205,1.425),(.15,.205,1.425),.046,.046),box(p-V(0,.275,1.21),(.070,.022,.060),.014))),[(SECOND,above(1.392)),(TRIM,lambda p:np.abs(X(p)-.065)-.010),(DARK,lambda p:np.abs(p[...,2]-1.255)-.005,lambda p:.262-Y(p))],base=LEATHER,ext=(.21,.12,1.09,.31,1.49),sym=True)
gear('Turtle shell',lambda p:smax(ell(p,(0,.130,1.27),(.185,.125,.225)),.125-p[...,1],.01)-0,[(TRIM,lambda p:.150-Y(p)*1-.0,lambda p:Y(p)-.158) if 0 else (TRIM,lambda p:Y(p)-.152),*[(DARK,lambda p,a=a:np.abs(np.abs(p[...,0]*np.cos(a)+(p[...,2]-1.27)*np.sin(a))-.070)-.004,lambda p:.152-Y(p)) for a in(0,1.047,2.094)]],base=SECOND,ext=(.21,.11,1.02,.28,1.52),sym=False)
gear('War fan',lambda p:smax(smax(np.abs(p[...,1]-.185-.007*np.abs(np.sin(np.arctan2(p[...,0],p[...,2]-1.0)*18)))-.007,np.hypot(p[...,0],p[...,2]-1.0)-.52,.004),np.maximum(.10-np.hypot(p[...,0],p[...,2]-1.0),np.abs(np.arctan2(p[...,0],p[...,2]-1.0))*.35-.27),.004),[(TRIM,lambda p:.485-np.hypot(p[...,0],p[...,2]-1.0)),(SECOND,lambda p:np.hypot(p[...,0],p[...,2]-1.32)-.075),(DARK,lambda p:np.hypot(p[...,0],p[...,2]-1.0)-.20)],base=MAIN,ext=(.42,.165,1.02,.21,1.54),sym=True,tris=1500)
gear('Bo staff',lambda p:cone(p,(-.36,.185,.78),(.36,.185,1.78),.014,.014),[(TRIM,lambda p:-np.abs(p[...,2]-1.28)+.40),(SECOND,lambda p:np.abs(p[...,2]-1.28)-.08)],base=WOOD,ext=(.40,.16,.74,.21,1.82),asym=1,h=.005,tris=500)
gear('Spear',lambda p:np.minimum(cone(p,(-.34,.185,.80),(.34,.185,1.74),.012,.012),smax(ell((p-V(.395,.185,1.816))@rot('y',35.9),(0,0,0),(.026,.010,.105)),-9,.001)),[(STEEL,above(1.745)),(TRIM,above(1.665),below(1.745))],base=WOOD,ext=(.48,.16,.76,.21,1.94),asym=1,h=.005,tris=700)
gear('Trident',lambda p:np.minimum(cone(p,(-.34,.185,.80),(.34,.185,1.74),.012,.012),np.minimum.reduce([smin(cone(p,(.34,.185,1.74),(.34+a,.185,1.74+b),.010,.009),cone(p,(.34+a,.185,1.74+b),(.34+a+.088,.185,1.74+b+.121),.010,.001),.006) for a,b in((.012,.016),(-.050,.058),(.074,-.032))])),[(STEEL,lambda p:1.72-(p[...,2]*.81+p[...,0]*.586)*1.0+.0 if 0 else 1.73-p[...,2]-.0*p[...,0])],base=WOOD,ext=(.50,.16,.76,.21,1.96),asym=1,h=.0048,tris=900)
gear('Folded umbrella',lambda p:np.minimum(cone(p,(-.22,.190,.92),(.20,.190,1.52),.012,.046)-.004*np.abs(np.sin(np.arctan2(p[...,1]-.19,(p[...,0]+.01)*.82-(p[...,2]-1.22)*.573)*4)),cone(p,(.20,.19,1.52),(.29,.19,1.65),.010,.012)),[(WOOD,lambda p:1.560-p[...,2]),*band(TRIM,1.30,.012)],base=MAIN,ext=(.33,.12,.88,.26,1.70),asym=1)
gear('Twin axes',lambda p:np.minimum.reduce([np.minimum(cone(q:=p*[s,1,1]-[0,.012*s,0],(-.20,.19,.98),(.17,.19,1.52),.011,.011),smax(smax(np.hypot((q[...,0]-.135)*.82-(q[...,2]-1.47)*-.0,q[...,2]-1.47)-.10,np.abs(q[...,1]-.19)-.010+.06*np.maximum(np.hypot(q[...,0]-.135,q[...,2]-1.47)-.04,0),.002),-(np.hypot(q[...,0]-.02,q[...,2]-1.56)-.085),.004)) for s in(1,-1)]),[(STEEL,above(1.36))],base=WOOD,ext=(.27,.16,.95,.225,1.60),h=.0048,tris=1400)
gear('Kama blades',lambda p:np.minimum.reduce([np.minimum(cone(q:=p*[s,1,1]-[0,.012*s,0],(-.17,.19,1.02),(.13,.19,1.46),.012,.011),smax(smax(np.abs(np.hypot(q[...,0]-.16,q[...,2]-1.32)-.155)-.022*np.clip((q[...,0]-.10)/.03+.0,.1,1)*np.clip((.36-q[...,0])/.2,.05,1),np.abs(q[...,1]-.19)-.006,.002),np.maximum(1.38-q[...,2],.11-q[...,0]),.002)) for s in(1,-1)]),[(STEEL,lambda p:1.379-p[...,2],lambda p:.132-X(p)),(SECOND,below(1.16))],base=WOOD,ext=(.35,.165,.99,.22,1.52),h=.0046,tris=1400)
gear('Thunder drums',lambda p:np.minimum(smax(np.abs(np.hypot(p[...,0],p[...,2]-1.42)-.34)-.009,np.abs(p[...,1]-.20)-.009,.004),np.minimum.reduce([smax(np.hypot(p[...,0]-.34*np.sin(a),p[...,2]-1.42-.34*np.cos(a))-.052,np.abs(p[...,1]-.20)-.030,.008) for a in np.linspace(0,2*np.pi,8,endpoint=False)[[0,1,2,3,5,6,7]]])),[(CLOTHW,lambda p:np.minimum.reduce([np.hypot(p[...,0]-.34*np.sin(a),p[...,2]-1.42-.34*np.cos(a)) for a in np.linspace(0,2*np.pi,8,endpoint=False)])-.036)],base=TRIM,ext=(.42,.15,1.05,.25,1.84),h=.0062,sym=True,tris=2000)
gear('Festival banner',lambda p:np.minimum(cone(p,(.0,.19,1.10),(.0,.19,2.24),.010,.009),np.minimum(cone(p,(-.005,.19,2.22),(.19,.19,2.22),.007,.007),smax(np.abs(p[...,1]-.19-.012*np.sin(p[...,2]*9))-.0055,np.maximum(np.abs(p[...,0]-.10)-.085,np.maximum(1.56-p[...,2],p[...,2]-2.215)),.002))),[(MAIN,lambda p:.014-p[...,0],below(2.21)),(TRIM,lambda p:np.abs(np.hypot(p[...,0]-.10,p[...,2]-1.98)-.045)-.010,lambda p:.018-p[...,0]),(TRIM,lambda p:.018-p[...,0],below(1.60)),],base=WOOD,ext=(.22,.165,1.07,.215,2.26),asym=1,h=.0052,tris=1300)
def wing(p,n,L,a0,da,w,y0=.17,curve=.3):
    q=ab(p); d=np.full(p.shape[:-1],9.)
    for i in range(n):
        a=np.radians(a0+da*i); l=L*(1-.10*i); D_=V(np.cos(a),0,np.sin(a)); o=V(.05,y0,1.40-.012*i); r=q-o; u=r@D_; v=r[...,0]*-D_[2]+r[...,2]*D_[0]; t=np.clip(u/l,0,1); c=v+.10*l*np.sin(t*np.pi)*.6
        d=np.minimum(d,smax(smax(np.abs(c)-w*np.sin(np.pi*np.clip(t*.86+.10,0,1))**.7,np.abs(r[...,1]-curve*u*.35-.007*(i%2))-.0065,.002),np.maximum(-u,u-l),.002))
    return d
W0=dict(ext=(.62,.13,1.02,.34,1.95),h=.0062,sym=True,tris=1900)
gear('Angel wings',lambda p:wing(p,7,.52,62,-17,.040),[(SECOND,lambda p:.36-np.hypot(X(p)-.05,p[...,2]-1.40))],base=CLOTHW,**W0)
gear('Crow wings',lambda p:wing(p,6,.56,48,-17,.034),[(SECOND,lambda p:.40-np.hypot(X(p)-.05,p[...,2]-1.40))],base=DARK,**W0)
gear('Blade wings',lambda p:wing(p,4,.50,58,-26,.024,curve=.15),[(TRIM,lambda p:np.hypot(X(p)-.05,p[...,2]-1.38)-.13)],base=STEEL,**W0)
def bat(p):
    q=ab(p); x,z=q[...,0]-.05,q[...,2]-1.40; R=np.hypot(x,z); th=np.arctan2(z,x); e=.50-.12*np.abs(np.sin((th-.95)*2.6)); d=smax(smax(np.abs(p[...,1]-.175-.10*x)-.006,R-e,.004),np.maximum(th-.95,-1.05-th)*np.maximum(R,.05),.004)
    for a in(.95,.35,-.26,-.86): d=np.minimum(d,cone(q,(.05,.175,1.40),(.05+.49*np.cos(a),.175+.049*np.cos(a),1.40+.49*np.sin(a)),.012,.005))
    return d
gear('Bat wings',bat,[(SECOND,lambda p:np.minimum.reduce([-np.abs(np.arctan2(p[...,2]-1.40,X(p)-.05)-a)*np.maximum(np.hypot(X(p)-.05,p[...,2]-1.4),.05) for a in(.95,.35,-.26,-.86)])*-1*-1+.014)],base=DARK,**W0)
CAPEQ={k:bez(SC[k],16) for k in('CapeL','CapeR')}
def cape(name,L=1.,wide=(1.,1.35),rag=0,zones=(),collar=None,side=0,split_=0,n=14,m=15,puff=.03,**fl):
    """a sheet hung between the two cape chains"""
    def mk():
        s=np.linspace(0,1,16); t=np.linspace(0,1,n); Lp=np.stack([np.interp(t*L,s,CAPEQ['CapeL'][:,k]) for k in range(3)],1); Rp=np.stack([np.interp(t*L,s,CAPEQ['CapeR'][:,k]) for k in range(3)],1)
        def sheet(a,b):
            X_=np.linspace(a,b,m); v=[];W=[]
            for i in range(n):
                k=wide[0]+(wide[1]-wide[0])*t[i]; mid=(Lp[i]+Rp[i])/2; h=(Lp[i]-Rp[i])/2
                e=t[i]*L-(rag*np.abs(np.sin(X_*9+1))*(i==n-1) if rag else 0)
                x=X_*k; w=mid+np.outer(x,h); top_=np.exp(-t[i]*7); w[:,1]+=puff*np.sin(X_*7)*t[i]-.055*top_*X_**2+.012*(1-X_**2); w[:,2]+=.035*top_*(1-X_**2)*0+.020*top_*np.abs(X_)*1-(0 if not rag or i<n-1 else 0)
                if rag and i==n-1: w[:,2]+=rag*np.abs(np.sin(X_*9+1))
                v.append(w); l=np.clip(.5+X_/2,0,1); Wl=chain_w(w,[f'CapeL{j}' for j in range(1,6)],np.full(m,t[i]*L)); Wr=chain_w(w,[f'CapeR{j}' for j in range(1,6)],np.full(m,t[i]*L)); wt=Wl*l[:,None]+Wr*(1-l[:,None])
                c=np.zeros(len(BN)); c[BI['Chest']]=1; W.append(wt*(1-top_)+c*top_)
            v=np.array(v); W=np.concatenate(W); g=np.stack(np.gradient(v,axis=1),0),np.gradient(v,axis=0); nn=np.cross(np.gradient(v,axis=1),np.gradient(v,axis=0)); nn/=np.linalg.norm(nn,axis=2,keepdims=True); o=(v+nn*.004).reshape(-1,3); q_=(v-nn*.004).reshape(-1,3); V_=np.concatenate([o,q_]); N_=n*m; F=[]
            for i in range(n-1):
                for j in range(m-1):
                    a_=i*m+j; F+=[(a_,a_+1,a_+m+1),(a_,a_+m+1,a_+m)]; b_=a_+N_; F+=[(b_,b_+m+1,b_+1),(b_,b_+m,b_+m+1)]
            E=[i for i in range(m)]+[i*m+m-1 for i in range(1,n)]+[(n-1)*m+j for j in range(m-2,-1,-1)]+[i*m for i in range(n-2,0,-1)]
            for a_,b_ in zip(E,E[1:]+E[:1]): F+=[(a_,a_+N_,b_+N_),(a_,b_+N_,b_)]
            F=np.array(F); u=np.stack([np.tile(np.linspace(a,b,m),n*2),np.tile(np.repeat(t,m),2)],1); c=V_[F]; vol=np.einsum('ij,ij->i',c[:,0],np.cross(c[:,1],c[:,2])).sum(); F=F if vol>0 else F[:,::-1]
            cu=u[F].mean(1); inside=np.all(F>=N_,1); ax=a if a>-1 else -1
            z=np.full(len(F),MAIN); nrm=angle_normals(V_,F,50); lining=(nrm[:,:,1].mean(1)<0); z[lining]=SECOND
            for zc,fn in zones: z[fn(cu[:,0],cu[:,1])&(~lining|(zc==TRIM))]=zc
            return V_,F,nrm,z,np.full(len(V_),.95),np.concatenate([W,W])
        a=[sheet(-1,1)] if not(side or split_) else ([sheet(-1,-.04),sheet(.04,1)] if split_ else ([sheet(-.15,1.1)] if side>0 else [sheet(-1.1,.15)]))
        if collar=='clasp': a.append(solid(lambda p:np.minimum(ell(ab(p),(.125,-.020,1.498),(.026,.028,.024)),smax(np.abs(torso(p)-.036)-.007,np.maximum(np.abs(p[...,1]-.05)-.085,np.abs(X(p)-.125)-.016),.005)),(-.17,-.07,1.40),(.17,.17,1.56),['Chest'],420,[],.005,base=TRIM))
        if collar=='high': a.append(solid(lambda p:smax(smax(shell(cone(p,(0,.03,1.45),(0,.06,1.66),.120,.165),.006),np.maximum(1.46-p[...,2],p[...,2]-1.60-.35*p[...,1]),.004),.005-p[...,1],.005),(-.20,-.02,1.43),(.20,.24,1.70),['Chest','Neck'],600,[(SECOND,lambda p:cone(p,(0,.03,1.45),(0,.06,1.66),.120,.165))],.0055))
        if collar=='fur': a.append(solid(lambda p:ring(.125,-.020,.040)(p)-.016*np.abs(noise(p,85)),(-.21,-.2,1.42),(.21,.23,1.63),['Chest','Neck'],1300,[],.0058,base=FUR))
        if collar=='rope': a.append(solid(lambda p:ring(.110,-.022,.014)(p)-.003*np.sin(np.arctan2(p[...,1],p[...,0])*24),(-.17,-.16,1.43),(.17,.17,1.58),['Chest','Neck'],900,[],.005,base=TRIM))
        return a
    item('back',name,mk,cape=1,**fl)
hemz=(TRIM,lambda x,t:t>.93); edgez=(TRIM,lambda x,t:(np.abs(x)>.93))
cape('Long cape',zones=[hemz],collar='clasp')
cape('Short cape',.55,zones=[hemz],collar='rope',puff=.02)
cape('Royal cape',zones=[hemz,edgez],collar='fur',wide=(1.05,1.6))
cape('High collar cape',.92,collar='high',wide=(1.05,1.5))
cape('Tattered cape',.95,rag=.10,collar='rope',puff=.045)
cape('Split tail cape',.90,split_=1,collar='clasp',zones=[hemz])
cape('Left half cape',.72,side=1,collar='clasp',zones=[edgez,hemz],asym=1)
cape('Crest cape',.95,collar='clasp',zones=[(TRIM,lambda x,t:(np.hypot(x*.14*1.15,(t-.38)*.90)<.085)&(np.hypot(x*.14*1.15,(t-.38)*.90)>.050)),(TRIM,lambda x,t:np.hypot(x*.14*1.15,(t-.38)*.90)<.022)],n=26,m=27)
cape('Striped cape',.85,collar='rope',zones=[(TRIM,lambda x,t:(t*8%2)<1)],n=17)

# ============================================================ the body itself
def body_item(slot,name,mk,**fl): item(slot,name,mk,**fl)
body_item('base','trunk',lambda:[solid(P.body,(-.68,-.18,.93),(.68,.18,1.66),TORSO+S2('LowerArm','Hand'),3400,[],.0062,base=SKINZ)])
body_item('base','legs',lambda:[solid(lambda p:smax(legs(p),p[...,2]-1.0,.01),(-.24,-.14,.07),(.24,.15,1.02),LEGS+S2('Foot'),1700,[(DARK,above(.72))],.006,base=SKINZ)])
body_item('base','feet',lambda:[solid(lambda p:smax(footf(p),p[...,2]-.125,.004),(-.25,-.215,-.01),(.25,.10,.14),FEET,900,[],.0048,base=SKINZ)])
body_item('base','hands',lambda:[solid(P.hands,(-.80,-.10,.90),(.80,.10,1.16),HANDS,2600,[],.0036,base=SKINZ)])
body_item('base','head',lambda:[solid(P.head,(-.13,-.15,1.55),(.13,.17,1.88),HB,2300,[],.0046,base=SKINZ)])
body_item('base','scalp',lambda:[solid(P.scalp,(-.14,-.14,1.60),(.14,.18,1.88),HB,600,[],.005,base=HAIRZ,sym=False)])
def eyeset(name,wide=1.,tall=1.,slant=0.,lid=0.,brow=0.,bw=1.,iris=1.,dot=False):
    """eyes and brows, laid on the face. Written from the same drawing as mesh.decals()"""
    def proj(x,z,off):
        y=np.full(x.shape,-.20)
        for _ in range(40): y=y+head_(np.stack([x,y,z],-1))*.8
        return np.stack([x,y-off,z],-1)
    def mk():
        R=[]
        def strip(s,xs,lo,hi,off,zone,rows_=4):
            t=np.linspace(0,1,rows_)[:,None]; X_=np.broadcast_to(xs,(rows_,len(xs))); Z=lo+(hi-lo)*t; v=proj(X_*1.,Z,off).reshape(-1,3); v[:,0]*=s; n=len(xs); f=[]
            for r in range(rows_-1):
                for i in range(n-1): a=r*n+i; q=[(a,a+1,a+n+1),(a,a+n+1,a+n)]; f+=q if s>0 else [x[::-1] for x in q]
            v=(v-HO)*HS+HO; f=np.array(f); R.append((v,f,corner_normals(P.head,v,f)[0],np.full(len(f),zone),np.ones(len(v)),weights(v,HB)))
        for s in(1,-1):
            x0,x1=.0367-.0222*wide,.0367+.0223*wide; x=np.linspace(x0,x1,15); k=(x-x0)/(x1-x0); mid=1.6935
            top=mid+(-.003+.0128*k+.0055*np.sin(np.pi*np.clip(k*.92+.06,0,1)))*tall+slant*(k-.5); bot=mid+(-.0053-.0062*np.sin(np.pi*np.clip(k*.92+.04,0,1))**.8+.0075*k)*tall+slant*(k-.5); top=np.minimum(top,mid+.012-lid) if lid else top; top=np.maximum(top,bot+.0004)
            strip(s,x,bot,top,.0012,EYEW)
            def disc(cx,cz,rx,rz,off,zone,n=13):
                xs=cx+rx*np.cos(np.linspace(np.pi,0,n)); h=rz*np.sqrt(np.maximum(1-((xs-cx)/rx)**2,0)); T_=np.interp(xs,x,top); B_=np.interp(xs,x,bot); lo=np.clip(cz-h,B_,T_); hi=np.clip(cz+h,B_,T_); strip(s,xs,lo,np.maximum(hi,lo+1e-5),off,zone)
            i=iris; disc(.0345,mid,.0105*i,.0135*i,.0019,DARK); disc(.0345,mid-.001,.0088*i,.0115*i,.0024,IRIS)
            if not dot: disc(.0345,mid,.0042*i,.0060*i,.0029,DARK); disc(.0345+.0040*s,mid+.005,.0028,.0030,.0034,EYEW,7)
            lx=np.linspace(x0-.0025,x1+.0036,17); kk=(lx-lx[0])/(lx[-1]-lx[0]); lt=np.interp(lx,x,top)+np.maximum(lx-x1,0)*.75; strip(s,lx,lt-.0014,lt+.0012+.0030*np.sin(np.pi*np.clip(kk*.80+.10,0,1)),.0034,DARK,3)
            lb=np.interp(lx[5:15],x,bot); strip(s,lx[5:15],lb-.0013,lb+.0004,.0030,DARK,2)
            bx=np.linspace(.0100,.0680,16); bk=(bx-.010)/.058; z_=1.7015+.0290*bk-.014*np.maximum(bk-.68,0)*3+brow*(.5-bk)*.03+max(0,(tall-1)*.008); w=(.0060*(1-bk**2.4)*np.minimum(1,.6+bk*3))*bw+.0005; strip(s,bx,z_-w,z_+w,.0040,HAIRZ,3)
        return R
    item('eyes',name,mk)
eyeset('Fierce'); eyeset('Sharp',1.05,.78,.002,0,-.25); eyeset('Calm',1.,.85,-.002,.003,.75,.8); eyeset('Round',.96,1.35,-.002,0,.8,.8,1.12); eyeset('Narrow',1.08,.55,.003,0,-.1); eyeset('Sleepy',1.,1.05,-.003,.0085,.9,.8); eyeset('Heavy brow',1.,.85,0,0,-.4,1.6); eyeset('Blank',1.,1.,0,0,0,1.,.45,True); eyeset('Big hero',1.02,1.55,0,0,.4,1.1,1.2); eyeset('Kind',.98,1.15,-.005,0,1.1,.7,1.05)
def marks(name,lines,w=.0022,zone=PAINT):
    """face paint: lines drawn on the skin, given as (x, z) points on the front of the face"""
    def mk():
        R=[]
        for L in lines:
            pts=np.array(L,float); t=np.linspace(0,len(pts)-1,max(8,6*(len(pts)-1)+1)); c=np.stack([np.interp(t,np.arange(len(pts)),pts[:,k]) for k in(0,1)],1); d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); n=np.stack([-d[:,1],d[:,0]],1); W=w*np.minimum(1,np.minimum(t,t[-1]-t)*1.6+.15)[:,None]
            a=np.stack([c-n*W,c,c+n*W],0); v=np.empty((3,len(t),3)); v[...,0],v[...,2]=a[...,0],a[...,1]; y=np.full(v.shape[:2],-.20)
            for _ in range(40): y=y+head_(np.stack([v[...,0],y,v[...,2]],-1))*.7
            v[...,1]=y-.0010; v=((v-HO)*HS+HO).reshape(-1,3); m=len(t); f=[]
            for r in range(2):
                for i in range(m-1): q=r*m+i; f+=[(q,q+1,q+m+1),(q,q+m+1,q+m)]
            f=np.array(f); nr=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); 
            if nr[:,1].mean()>0: f=f[:,::-1]
            R.append((v,f,corner_normals(P.head,v,f)[0],np.full(len(f),zone),np.ones(len(v)),weights(v,HB)))
        return R
    item('mark',name,mk)
both=lambda *L:[l for l in L]+[[(-x,z) for x,z in l] for l in L]
marks('Eye scar',[[(.048,1.735),(.042,1.700),(.040,1.655)]],.0022)
marks('Cross scar',[[(.036,1.672),(.062,1.644)],[(.062,1.668),(.040,1.646)]],.0020)
marks('War stripes',both([(.030,1.668),(.066,1.676)],[(.032,1.657),(.066,1.661)]),.0030)
marks('Fang marks',both([(.050,1.676),(.046,1.640)]),.0045)
marks('Tear lines',both([(.036,1.680),(.036,1.625)]),.0022)
marks('Brow gem lines',[[(0,1.765),(0,1.725)],[(.010,1.758),(.006,1.730)],[(-.010,1.758),(-.006,1.730)]],.0022)
marks('Nose stripe',[[(-.052,1.672),(-.025,1.674),(0,1.676),(.025,1.674),(.052,1.672)]],.0048)
marks('Chin line',[[(0,1.628),(0,1.598)]],.0035)
marks('Flame brow',[[(0,1.732),(-.007,1.748),(.003,1.758),(0,1.778)],[(.009,1.734),(.013,1.748),(.008,1.762)],[(-.009,1.734),(-.014,1.746),(-.009,1.760)]],.0026)
marks('Oni paint',both([(.058,1.722),(.070,1.700),(.062,1.672),(.046,1.660)],[(.012,1.735),(.030,1.752)]),.0030)

# ============================================================ build
SRC=open(__file__).read().split('# ============================================================ build')[0]
def one(i):
    slot,name,mk,fl=IT[i]; t=time.time()
    try: buf,F=bake(mk()); return i,buf.tobytes(),F.tobytes(),len(buf),len(F),time.time()-t,None
    except Exception as e: import traceback; return i,b'',b'',0,0,0,traceback.format_exc()[-900:]
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    want=sys.argv[1:]; os.makedirs('wcache',exist_ok=True); todo=[i for i,x in enumerate(IT) if x[0] in want or x[1] in want or not want or (want==['new'] and not os.path.exists(f'wcache/{x[0]}_{x[1]}.pkl'))]
    names=[(x[0],x[1]) for x in IT]; assert len(set(names))==len(names)
    t0=time.time(); bad=0
    with ProcessPoolExecutor(4) as ex:
        for i,b,f,nv,nt,dt,err in ex.map(one,todo):
            if err: bad+=1; print('FAILED',IT[i][:2],err); continue
            pickle.dump((b,f,nv,nt),open(f'wcache/{IT[i][0]}_{IT[i][1]}.pkl','wb'))
            if '-v' in os.environ.get('WV',''): print(f'{IT[i][0]:9s}{IT[i][1]:26s}{nv:6d}v{nt:6d}t {dt:5.1f}s',flush=True)
    # one GLB: raw vertex records (20 bytes: position, zone, shade, normal, 4 bones, 4 weights) plus 16-bit triangles
    items=[]; blob=bytearray()
    for slot,name,_,fl in IT:
        p=f'wcache/{slot}_{name}.pkl'
        if not os.path.exists(p): continue
        b,f,nv,nt=pickle.load(open(p,'rb')); items.append(dict(s=slot,n=name,o=len(blob),v=nv,t=nt,**{k:v for k,v in fl.items() if k!='h_'})); blob+=b; blob+=f; blob+=b'\0'*(-len(blob)%4)
    js=json.dumps(dict(asset=dict(version='2.0',generator='wardrobe.py'),buffers=[dict(byteLength=len(blob))],extras=dict(bones=BN,capes={k:[list(map(float,x)) for x in bez(SC[k],6)] for k in('CapeL','CapeR')},items=items)),separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
    open('site/wardrobe.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
    from collections import Counter; print(Counter(x['s'] for x in items),len(items),'tris',sum(x['t'] for x in items),'MB',round((len(blob)+len(js))/1e6,2),'failed',bad,round(time.time()-t0),'s')
