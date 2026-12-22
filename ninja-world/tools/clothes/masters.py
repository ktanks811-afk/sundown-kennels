"""The master pieces: layered, showy clothes on top of the first 268 in wardrobe.py. It adds them to ../../wardrobe.glb and leaves every older piece as it is.
   python3 masters.py            builds what is new        python3 masters.py "Storm king cape" ...   builds these again
Needs pip bpy scikit-image scipy. Shapes are signed distance fields; see wardrobe.py for the building blocks."""
import sys; sys.dont_write_bytecode = True
import os, json, struct, pickle, hashlib, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wardrobe as W
from wardrobe import *
OLD = len(W.IT)

def flap(p, hem, fl, ax0=.180, slit=(0, 0, 0), th=.0066, pl=.004, n=14, up=1.03, rag=0):
    """one more layer of hanging cloth round the hips"""
    q=ab(p); z=q[...,2]; t=np.maximum(1.02-z,0); ax,ay=ax0+fl*t,ax0-.036+fl*.85*t; an=np.arctan2(p[...,1],p[...,0])
    s=np.abs((np.hypot(q[...,0]/ax,(q[...,1]-.01)/ay)-1)*np.minimum(ax,ay)-pl*np.sin(an*n)*np.minimum(t*5,1))-th; s=smax(smax(s,z-up,.004),hem+rag*np.sin(an*7)-z,.004)
    for i,sg in((0,-1),(1,1)):
        if slit[i]: s=smax(s,-np.maximum(q[...,0]-slit[i]*t-.003,-sg*(p[...,1]-.01)),.004)
    if slit[2]: s=smax(s,-np.maximum(np.abs(p[...,1]-.01)-slit[2]*t-.003,.10-q[...,0]),.004)
    return s
def studs(xs,zs,y,r=.0095): return lambda p:np.minimum.reduce([ell(ab(p),(x,y(x,z) if callable(y) else y,z),(r,r*.8,r)) for x in xs for z in zs])
def on_chest(p,o): return torso(p)-o
disc=lambda cx,cz,r:(lambda p:np.hypot(p[...,0]-cx,Zc(p)-cz)-r)
def scales(p,k=62,r=26): z=p[...,2]*k; return np.abs(np.sin(np.arctan2(p[...,1]-.01,p[...,0])*r/2+np.floor(z/np.pi)*np.pi/2))*np.abs(np.sin(z))

# ---------- tops
top('Dragon scale mail',off=.019,wr=0,neck='c',sl=.14,loose=.010,hem=.80,fl=.20,slit=(.14,.14,.20),collar=.05,tris=2600,
    extra=lambda p,d:d-.006*scales(p)*sstep(.12,.02,np.abs(p[...,0])-.10),pat='scale',zones=['ck',(TRIM,below(.825)),*band(TRIM,1.335,.008),*band(TRIM,1.07,.008)])
plas=lambda p:X(p)-.040-.075*sstep(1.10,1.44,Zc(p))
top('Storm captain coat',neck='c',sl=.51,loose=.016,off=.021,hem=.36,fl=.30,slit=(.30,.16,0),collar=.075,tris=2200,
    extra=lambda p,d:np.minimum(d,np.minimum.reduce([ell(ab(p),(x,y,z),(.0115,.012,.0115)) for x,y,z in((.036,-.116,1.09),(.050,-.120,1.17),(.066,-.128,1.255),(.080,-.132,1.34))])),
    zones=[(SECOND,plas,front,above(1.04),below(1.45)),(TRIM,lambda p:np.abs(plas(p))-.006,front,above(1.04),below(1.45)),(TRIM,lambda p:np.minimum.reduce([ell(ab(p),(x,y,z),(.0125,.014,.0125)) for x,y,z in((.036,-.116,1.09),(.050,-.120,1.17),(.066,-.128,1.255),(.080,-.132,1.34))])),'ck',(SECOND,uover(.40)),*uband(TRIM,.40,.007),(TRIM,below(.38)),*band(TRIM,.42,.007)])
top('Twin layer war robe',neck='c',sl=.46,bell=.075,off=.018,hem=.34,fl=.24,slit=(.16,.12,0),collar=.035,tris=2600,
    extra=lambda p,d:np.minimum(d,flap(p,.62,.34,.186,(.22,.10,0))),zones=[(SECOND,below(.60)),(TRIM,below(.365)),(TRIM,above(.615),below(.645)),*wrap,'c',*uband(SECOND,.40,.020)],asym=1)
top('War harness',neck='c',off=.011,armx=.172,wr=0,tris=2200,extra=lambda p,d:np.minimum.reduce([d,smax(torso(p)-.026,np.maximum(np.abs(np.abs(p[...,0])*.80-(p[...,2]-1.27)*.60-.01)-.017,1.10-p[...,2]),.005),smax(torso(p)-.034,np.hypot(p[...,0],(p[...,2]-1.27))-.044,.006)*np.where(p[...,1]<0,1,1),smax(torso(p)-.024,np.abs(p[...,2]-1.115)-.020,.005)]),
    zones=[(LEATHER,lambda p:.016-torso(p)),(STEEL,lambda p:.028-torso(p)),(GLOWZ,disc(0,1.27,.016),front),'na'])
top('Lamellar cuirass',neck='square',nw=(.052,.05),nz=1.42,off=.023,wr=0,armx=.20,hem=.86,fl=.20,slit=(.05,.05,.16),tris=2800,
    extra=lambda p,d:d+.0055*(np.abs(np.sin(p[...,2]*np.pi/.042))<.22)-.0025*np.sign(np.sin(np.arctan2(p[...,1]-.01,p[...,0])*28)),zones=[*rows(1.07,1.364,8,.0065,SECOND),(TRIM,above(1.43)),(TRIM,below(.882)),'a',*band(LEATHER,1.02,.018)])
top('Sunburst haori',neck='v',nw=(.050,.05),nz=1.02,sl=.48,bell=.100,off=.021,hem=.66,fl=.26,slit=(.40,.08,0),tris=2400,
    zones=['v',(TRIM,disc(0,1.28,.050),back),(TRIM,lambda p:np.hypot(p[...,0],Zc(p)-1.28)-.115,lambda p:.068-np.hypot(p[...,0],Zc(p)-1.28),lambda p:.35-np.cos(np.arctan2(Zc(p)-1.28,p[...,0])*12),lambda p:.03-p[...,1]),(SECOND,uover(.38)),*uband(TRIM,.38,.007),(SECOND,below(.75)),*band(TRIM,.75,.008)])
top('Shredded war coat',neck='v',nw=(.05,.05),nz=1.02,sl=.40,loose=.020,off=.022,hem=.40,fl=.28,rag=.055,slit=(.34,.24,.10),collar=.09,tris=2600,zones=['vk',(DARK,lambda p:Zc(p)-.50-.03*np.sin(np.arctan2(p[...,1],p[...,0])*9)),*[(SECOND,lambda p,c=c:np.abs(Zc(p)-c-.8*np.abs(p[...,0]))-.006,back) for c in(1.12,1.18)]])
top('Champion jacket',neck='v',nw=(.018,.07),nz=1.06,sl=.42,loose=.026,off=.019,hem=1.04,collar=.04,ribs=0,tris=2000,zones=[(SECOND,uover(.05)),*uband(TRIM,.05,.007),(TRIM,uover(.385)),(SECOND,uover(.398),uunder(.408)),'vk',(TRIM,below(1.075)),(SECOND,above(1.052),below(1.062)),(TRIM,disc(0,1.30,.075),back),(SECOND,disc(0,1.30,.055),back),(TRIM,disc(0,1.30,.026),back)])

# ---------- legs: skirts with a second layer, so both swing
def skirt2(name,a,b,under=.45,zones=(),rag=0,tris=2400):
    """a and b: (hem, flare, width, slits) of the lower and the upper layer"""
    low=lambda p:flap(p,a[0],a[1],a[2],a[3],up=.99,rag=rag); high=lambda p:flap(p,b[0],b[1],b[2],b[3],up=1.045,rag=rag*.7)
    u=lambda p:smax(smin(ell(ab(p),(0,.012,.97),(.150,.108,.11)),smax(legs(p)-.010,under-p[...,2],.005),.02),p[...,2]-1.05,.01)
    m=.21+max(a[1]*(1.02-a[0]),b[1]*(1.02-b[0])); lo=min(a[0],b[0])-.04-rag
    item('legs',name,lambda:[*[solid(f,(-m,-m,lo),(m,m+.02,1.06),lambda v:skirt_w(v,['Hips']),tris//2,list(zones),.0058) for f in(low,high)],solid(u,(-.24,-.14,under-.02),(.24,.15,1.06),LEGS,600,[],.0065,base=DARK)])
outer=lambda fl,ax:(lambda p:-(np.hypot(X(p)/(ax+fl*np.maximum(1.02-Zc(p),0)),(Y(p)-.01)/(ax-.036+fl*.85*np.maximum(1.02-Zc(p),0)))-1))
skirt2('Layered war skirt',(.36,.24,.156,(.14,.14,0)),(.62,.36,.164,(.22,.22,.10)),zones=[(SECOND,below(.60)),(TRIM,below(.385)),(TRIM,above(.612),below(.645))],tris=3000)
skirt2('Ragged layer skirt',(.42,.26,.156,(.12,.12,.10)),(.64,.38,.164,(.18,.18,.12)),rag=.035,zones=[(SECOND,below(.585)),(DARK,below(.47))])
skirt2('Phoenix tail skirt',(.24,.22,.156,(1.6,.05,0)),(.66,.38,.164,(.16,.10,.10)),zones=[(SECOND,below(.63)),(TRIM,lambda p:Zc(p)-.33-.05*np.abs(np.sin(np.arctan2(Y(p),p[...,0])*8))),(TRIM,above(.648),below(.675))])
pants('Dragon hakama',.045,.060,.10,flare=.085,wr=.001,pleat=.008,tris=2600,zones=[(SECOND,lambda p:Zc(p)-.24-.05*np.sin(np.arctan2(Y(p),X(p)-.15)*3)),(TRIM,lambda p:np.abs(Zc(p)-.255-.05*np.sin(np.arctan2(Y(p),X(p)-.15)*3))-.008),(TRIM,below(.118))])
pants('Strapped war trousers',.016,.020,.10,tris=2000,zones=[(LEATHER,lambda p:np.abs(Zc(p)-.70)-.013),(LEATHER,lambda p:np.abs(Zc(p)-.62)-.013),(TRIM,lambda p:np.abs(np.abs(Zc(p)-.66)-.04)-.010,front,lambda p:np.abs(X(p)-.13)-.012),(CLOTHW,below(.40)),*rows(.14,.36,5,.004,SECOND)],
    extra=lambda p,d:np.minimum(np.where(p[...,2]<.40,legs(p)-.012-.002*np.abs(np.sin(p[...,2]*100)),d),smax(legs(p)-.026,np.abs(np.abs(p[...,2]-.66)-.04)-.011,.004)))

# ---------- shoulders
def pauldron(n=4,r0=.114,spike=0):
    """domes that step down the arm like roof tiles"""
    def f(p):
        a=AP(p); d=np.minimum.reduce([dome(.045+.030*i,r0-.006*i,.064+.038*i)(p) for i in range(n)])
        if spike: d=np.minimum(d,np.minimum.reduce([cone(a,(u,0,.095),(u-.030,0,.095+h),.020,.001) for u,h in((.02,.095),(.062,.075))]))
        return d
    return f
lip=lambda n:[edge(.064+.038*i,.009) for i in range(n)]
shoulder('Warlord pauldrons',pauldron(4),lip(4),base=STEEL,tris=2000,ext=(.50,-.17,1.12,.17,1.66))
shoulder('Dragon horn pauldrons',pauldron(3,.108,1),[*lip(3),(CLOTHW,lambda p:.120-arm(p)[...,2])],base=MAIN,tris=2000,ext=(.50,-.17,1.12,.17,1.74),pat='scale')
shoulder('War shawl',lambda p:np.minimum(mantle(.16,1.27,.030)(p),mantle(.10,1.36,.044)(p)),[(TRIM,below(1.292),lambda p:U(p)-.13),(TRIM,uover(.142)),(SECOND,above(1.375),uunder(.09)),(TRIM,above(1.362),below(1.378),uunder(.10)),(GLOWZ,disc(0,1.425,.015),front)],base=MAIN,rig=MB,tris=2200,ext=(.45,-.24,1.22,.24,1.62))

# ---------- belts
def panels(p,L,y0=.150,w=.048):
    q=ab(p); d=np.full(p.shape[:-1],9.)
    for x,y,a,z0 in((.100,-.128,32,L),(.176,-.045,72,L+.03)):
        c=(q-V(x,y,1.0))@rot('z',a); t=1.0-p[...,2]; d=np.minimum(d,smax(smax(np.abs(c[...,1]+.20*t+.004)-.0062,np.abs(c[...,0])-w-.05*t,.004),np.maximum(z0+.6*np.abs(c[...,0])-p[...,2],p[...,2]-1.0),.004))
    return d
belt('Four panel war belt',lambda p:np.minimum.reduce([beltf(p,.034,.030),panels(p,.60),box(p-V(0,-.150,1.008),(.034,.012,.030),.008)]),zones=[(TRIM,lambda p:X(p)-.036,lambda p:Y(p)+.146,above(.975)),(GLOWZ,disc(0,1.008,.012),lambda p:Y(p)+.155),(TRIM,lambda p:Zc(p)-.655-.0*X(p)),*band(SECOND,.70,.010)],ext=(.33,-.27,.57,.22,1.07),rig=sk,sym=True,tris=1800)
belt('Oni mask belt',lambda p:np.minimum.reduce([beltf(p,.028,.028,wr=0),smax(ell(p,(0,-.150,1.0),(.052,.026,.050)),-np.minimum(ell(ab(p),(.021,-.178,1.012),(.013,.02,.007),rot('y',-18)),ell(p,(0,-.178,.974),(.024,.02,.006))),.003),cone(ab(p),(.030,-.158,1.035),(.060,-.170,1.092),.011,.001),tab(.058,.52,.97,-.142,-1,.18,pt=.06)(p)]),
    zones=[(TRIM,lambda p:Y(p)+.146,above(.955)),(SECOND,below(.955)),(TRIM,below(.60),front)],ext=(.25,-.27,.49,.21,1.11),rig=sk,sym=True,tris=1900)

# ---------- arms
armw('Layered plate gauntlets',.30,.53,o=.012,flare=.018,glove=2,tris=2400,zones=[(TRIM,lambda p:np.abs(((U(p)-.32)/.05+.5)%1-.5)*.05-.006,uunder(.53),lambda p:.0-arm(p)[...,2]),(STEEL,uunder(.535)),(STEEL,uover(UA+FA+.05),lambda p:-arm(p)[...,2]+.008)],extra=lambda p,d:d-.007*(((U(p)-.32)/.05)%1)*sstep(.545,.53,U(p)))
armw('Flowing half sleeves',.18,.53,o=.007,tris=1700,zones=[(TRIM,uunder(.200)),(TRIM,lambda p:.497-U(p)),(SECOND,uover(.44))],extra=lambda p,d:smin(smax(arms(p)-.008,np.maximum(.18-U(p),U(p)-.22),.005),smax(shell(cone(arm(p),(.18,0,0),(.52,.004,-.050),.050,.112),.0055),np.maximum(.185-U(p),U(p)-.52),.004),.010))

# ---------- feet
boot('Dragon plate boots',.42,o=.014,r=.015,wr=0,tris=2300,zones=[(TRIM,lambda p:np.abs(((Zc(p)-.12)/.075+.5)%1-.5)*.075-.0065,above(.10),front),(STEEL,front,above(.09)),(STEEL,lambda p:p[...,1]+.08,below(.09)),'to'],top_=lambda p:.41+.05*np.exp(-((X(p)-.148)/.040)**2)*(p[...,1]<.01),extra=lambda p,d:d-.008*(((p[...,2]-.12)/.075)%1)*sstep(.01,-.02,p[...,1])*sstep(.10,.13,p[...,2]))
boot('Cloud walkers',.30,o=.013,r=.017,wr=0,tris=1900,zones=[(CLOTHW,below(.034)),(SECOND,lambda p:np.abs(Zc(p)-.060-.020*np.sin(p[...,1]*48))-.010),(TRIM,above(.262)),*band(SECOND,.20,.010),(TRIM,lambda p:np.abs(X(p)-.155)-.009,front,above(.10),below(.26))],extra=lambda p,d:smin(d,smax(ankle(p,.024),np.abs(p[...,2]-.282)-.022,.008),.004))

# ---------- capes
scal=lambda t,x,n=5:t+.10*np.abs(np.sin(x*n*np.pi/2))
cape('Storm king cape',.98,collar='fur',wide=(1.08,1.75),puff=.055,rag=.05,n=26,m=25,zones=[(SECOND,lambda x,t:t>.80),(TRIM,lambda x,t:(t>.77)&(t<.80)),(TRIM,lambda x,t:np.abs(x)>.90),(SECOND,lambda x,t:(np.abs(np.abs(x)-.62)<.07)&(t<.78))])
cape('Flame hem cape',.95,collar='high',wide=(1.05,1.55),puff=.045,n=30,m=33,zones=[(SECOND,lambda x,t:t>.62+.13*np.abs(np.sin(x*7.8))),(TRIM,lambda x,t:t>.78+.12*np.abs(np.sin(x*7.8+.6)))])
cape('Four tail cape',.98,split_=1,collar='rope',wide=(1.0,1.7),rag=.12,puff=.06,n=20,m=13,zones=[(TRIM,lambda x,t:t>.90),(SECOND,lambda x,t:np.abs(np.abs(x)-.52)<.05)])

# ---------- headwear
hat('Phoenix crown',lambda q:np.minimum(bandf(q,.009,.007),np.minimum.reduce([smax(ell(ab(q),(x,y,z),(.013,.007,l),rot('y',a)),1.757-q[...,2],.003) for x,y,z,l,a in((0,-.112,1.800,.055,0),(.030,-.106,1.792,.044,14),(.058,-.092,1.784,.034,24),(.080,-.070,1.778,.026,32))])),[(GLOWZ,lambda q:np.hypot(X(q),(q[...,2]-1.772)*.7)-.0085,front),(SECOND,lambda q:np.abs(X(q)-.030-.25*(q[...,2]-1.757))-.0045,above(1.768),front)],base=TRIM,h=.0036,ext=(.13,-.15,1.72,.16,1.88),tris=1700)

# ============================================================ add them to the file
IT = W.IT[OLD:]
def one(i):
    try: buf,F=bake(IT[i][2]()); return i,buf.tobytes(),F.tobytes(),len(buf),len(F),None
    except Exception: return i,b'',b'',0,0,traceback.format_exc()[-1200:]
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../wardrobe.glb'); d=open(f,'rb').read(); jl=struct.unpack('<I',d[12:16])[0]; js=json.loads(d[20:20+jl]); items=js['extras']['items']; blob=d[28+jl:]; assert js['extras']['bones']==BN
    have={(x['s'],x['n']) for x in items}; want=sys.argv[1:]; todo=[i for i,x in enumerate(IT) if (x[1] in want if want else (x[0],x[1]) not in have)]; done={}
    with ProcessPoolExecutor(4) as ex:
        for i,b,t,nv,nt,err in ex.map(one,todo):
            if err: print('FAILED',IT[i][:2],err)
            else: done[IT[i][:2]]=(b,t,nv,nt,IT[i][3]); print(f'{IT[i][0]:9s}{IT[i][1]:26s}{nv:6d}v{nt:6d}t',flush=True)
    out=bytearray(); new=[]
    def put(meta,b): meta['o']=len(out); out.extend(b); out.extend(b'\0'*(-len(out)%4)); new.append(meta)
    for x in items:
        if (x['s'],x['n']) not in done: put(x,blob[x['o']:x['o']+x['v']*20+x['t']*6])
    for (s,n),(b,t,nv,nt,fl) in done.items(): put(dict(s=s,n=n,o=0,v=nv,t=nt,m=1,**{k:v for k,v in fl.items() if k!='h_'}),b+t)
    js['extras']['items']=new; js['buffers'][0]['byteLength']=len(out); j=json.dumps(js,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
    open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(out))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(out),b'BIN\0')+out); print(len(new),'pieces',round(len(out)/1e6,2),'MB')
