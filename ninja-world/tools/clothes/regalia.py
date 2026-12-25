"""The clothes of the exclusive outfits (honors.js says who may wear them). They have their own file, ../../regalia.glb, laid out like wardrobe.glb.
   python3 regalia.py            builds what is new        python3 regalia.py "Boss coat" ...   builds these again
Needs pip bpy scikit-image scipy. Shapes are signed distance fields; see wardrobe.py for the building blocks. g: the colour of what glows."""
import sys; sys.dont_write_bytecode = True
import os, json, struct, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import masters as M
from masters import *
import wardrobe as W
FIRST = len(W.IT)
glow = lambda fn,w,*c: (GLOWZ,lambda p:np.abs(fn(p))-w,*c)
rise = lambda z0,n,step,w,*c: [(TRIM,above(z0+i*step-w),below(z0+i*step+w),*c) for i in range(n)]
an = lambda p: np.arctan2(p[...,1]-.01,p[...,0])
G_=dict(champion='#ffd23f',ten='#8fd8ff',boss='#ffd23f',ascended='#ffe27a',reaper='#ff2a48',titan='#ff7a1f',kings='#d79bff',demon='#ff4a2a',soul='#3ff0d0')

# ---------- World Champion: black and gold, a belt as big as a plate
def leaves(q):
    a=ab(q); d=bandf(q,.0045,.005)
    for i in range(7):
        t=np.radians(-72+i*21); x,y=.104*np.cos(t),.014+.112*np.sin(t); d=np.minimum(d,smax(ell((a-V(x+.004,y,1.772+.004*i)),(0,0,0),(.0075,.017,.027),rot('x',-26-3*i)),-9,.001))
    return np.minimum(d,ell(q,(0,-.108,1.768),(.012,.008,.016)))
hat('Champion laurels',leaves,[(GLOWZ,lambda q:ell(q,(0,-.108,1.768),(.0125,.0085,.0165)))],base=TRIM,h=.0034,ext=(.15,-.15,1.71,.17,1.86),tris=1900,g=G_['champion'])
chev=lambda p:Zc(p)-1.20-.62*X(p)
top('Champion war plate',neck='c',off=.022,wr=0,armx=.20,hem=.88,fl=.20,slit=(.10,.10,.12),collar=.05,tris=2600,
    extra=lambda p,d:np.minimum(d-.006*(chev(p)>0)*(p[...,1]<.03),smax(torso(p)-.034,np.abs(np.hypot(p[...,0],p[...,2]-1.315)-.050)-.008,.004)),
    zones=[(TRIM,lambda p:np.abs(chev(p))-.009,above(1.05)),(TRIM,lambda p:np.abs(chev(p)+.075)-.006,above(1.03)),(SECOND,lambda p:chev(p)-.15,above(1.40)),(TRIM,lambda p:np.abs(np.hypot(p[...,0],Zc(p)-1.315)-.050)-.011,front),(GLOWZ,disc(0,1.315,.030),front),(TRIM,below(.905)),*band(SECOND,.945,.012),'ak'],g=G_['champion'])
def plate(p): return smax(ell(p,(0,-.165,1.005),(.108,.034,.088)),-(p[...,1]+.200),.003)
belt('World title belt',lambda p:np.minimum.reduce([beltf(p,.046,.031,wr=0),plate(p)-.0,smax(np.hypot(X(p)-.150,p[...,2]-1.0)-.038,np.abs(p[...,1]+.125-.55*(X(p)-.13))-.016,.004),smax(np.abs(np.hypot(p[...,0]/1.22,p[...,2]-1.005)-.066)-.007,np.abs(p[...,1]+.196)-.012,.003)]),
    zones=[(TRIM,lambda p:plate(p)-.004),(TRIM,lambda p:np.hypot(X(p)-.150,Zc(p)-1.0)-.040,front),(DARK,lambda p:np.abs(np.hypot(p[...,0]/1.22,Zc(p)-1.005)-.050)-.007,lambda p:Y(p)+.150),(GLOWZ,lambda p:np.hypot(p[...,0]*(1+.35*np.cos(np.arctan2(Zc(p)-1.005,p[...,0])*5-np.pi/2)*-1),(Zc(p)-1.005)*(1-.35*np.cos(np.arctan2(Zc(p)-1.005,p[...,0])*5-np.pi/2)))-.026,lambda p:Y(p)+.150),(GLOWZ,lambda p:np.hypot(X(p)-.150,Zc(p)-1.0)-.014,front)],ext=(.26,-.24,.90,.21,1.11),sym=True,tris=2600,g=G_['champion'])
cape('Champion cape',.98,collar='fur',wide=(1.08,1.75),puff=.05,n=44,m=49,zones=[(SECOND,lambda x,t:t>.70+.10*np.abs(np.sin(x*7.8))),(TRIM,lambda x,t:np.abs(t-.70-.10*np.abs(np.sin(x*7.8)))<.014),(TRIM,lambda x,t:np.abs(x)>.93),(TRIM,lambda x,t:np.abs(np.hypot(x,(t-.40)*2.4)-.42)<.05),(TRIM,lambda x,t:(np.hypot(x,(t-.40)*2.4)<.28)&(np.cos(np.arctan2((t-.40)*2.4,x)*5+np.pi/2)>.1))])

# ---------- World Ten: white and navy, one shoulder cape
top('World Ten coat',neck='c',sl=.51,loose=.012,off=.020,hem=.34,fl=.27,slit=(.30,.20,0),collar=.085,tris=2400,
    zones=[(SECOND,lambda p:plas(p)+.012,front,above(1.04),below(1.45)),(TRIM,lambda p:np.abs(plas(p)+.012)-.006,front,above(1.04),below(1.45)),(SECOND,uover(.39)),*uband(TRIM,.39,.007),(GLOWZ,uover(.436),uunder(.448)),(SECOND,below(.44)),*band(GLOWZ,.462,.006),(TRIM,below(.362)),'k'],g=G_['ten'])
shoulder('World Ten mantle',lambda p:np.minimum(smax(mantle(.21,1.10,.036)(p),-(p[...,0]-.02+.5*(p[...,2]-1.40)),.006),smax(mantle(.10,1.37,.048)(p),-(p[...,0]+.05),.006)),
    [(GLOWZ,below(1.128)),*band(GLOWZ,1.20,.006),(TRIM,above(1.44)),(TRIM,lambda p:-(p[...,0]-.02+.5*(Zc(p)-1.40))+.016,below(1.36)),(GLOWZ,lambda p:np.hypot(p[...,0]+.012,Zc(p)-1.415)-.013,front)],base=SECOND,rig=MB,tris=2600,ext=(.48,-.25,1.06,.25,1.63),side=0,h=.0055,g=G_['ten'])
_i=W.IT[-1]; W.IT[-1]=(_i[0],_i[1],lambda:[solid(lambda p:np.minimum(smax(mantle(.21,1.10,.036)(p),-(p[...,0]-.02+.5*(p[...,2]-1.40)),.006),smax(mantle(.10,1.37,.048)(p),-(p[...,0]+.05),.006)),(-.14,-.25,1.06),(.48,.25,1.63),MB,2600,[(GLOWZ,below(1.128)),*band(GLOWZ,1.20,.006),(TRIM,above(1.44)),(TRIM,lambda p:-(p[...,0]-.02+.5*(Zc(p)-1.40))+.016,below(1.36))],.0055,sym=False,base=SECOND)],{**_i[3],'asym':1})

# ---------- Gang Boss: open coat, gold chains, shades
face('Boss shades',lambda q:np.minimum(np.minimum(smax(smax(np.abs(q[...,1]+.110-.55*np.maximum(X(q)-.02,0)-.9*np.maximum(X(q)-.055,0))-.0045,np.maximum(X(q)-.071,np.maximum(q[...,2]-1.713,1.672+.20*X(q)-q[...,2])),.003),-np.maximum(X(q)-.007,1.700-q[...,2]),.001),9*0+q[...,1]*0+9),cone(ab(q),(.068,-.076,1.704),(.099,.014,1.703),.0038,.0038)),[(TRIM,above(1.7065)),(TRIM,lambda q:-q[...,1]-.066)],base=DARK,ext=(.12,-.135,1.65,.04,1.73),h=.0028,tris=1700)
link=lambda p,n=22:.0055*np.abs(np.sin(np.arctan2(p[...,1]+.012,p[...,0])*n))
def chain(r,z,w,drop,n): return lambda p:ring(r,z,w,drop,wob=0)(p)+link(p,n)
def medal(p): return smax(np.hypot(p[...,0],p[...,2]-1.292)-.046,np.abs(p[...,1]+.150)-.010,.003)
neck('Boss gold chains',lambda p:np.minimum.reduce([chain(.100,-.034,.0125,.050,20)(p),chain(.122,-.060,.0135,.098,20)(p),smax(chain(.138,-.092,.0120,.150,22)(p),-(p[...,2]-1.30),.004),medal(p)]),base=TRIM,zones=[(GLOWZ,lambda p:np.hypot(p[...,0]*(1+.45*(np.abs(p[...,0])>9)),(Zc(p)-1.292))*(1+.33*np.cos(np.arctan2(Zc(p)-1.292,p[...,0])*4))-.026,lambda p:Y(p)+.155),(DARK,lambda p:np.abs(np.hypot(p[...,0],Zc(p)-1.292)-.036)-.003,lambda p:Y(p)+.155)],ext=(.20,-.20,1.22,.20,1.62),h=.0040,sym=True,tris=3600,g=G_['boss'])
top('Boss coat',neck='v',nw=(.060,.06),nz=1.02,sl=.50,loose=.016,off=.022,hem=.24,fl=.27,slit=(.46,.12,0),collar=.06,tris=2600,
    zones=[(SECOND,lambda p:X(p)-.060-.060*sstep(1.05,1.45,Zc(p))-.052,front,above(1.10)),(SECOND,uover(.41)),*uband(TRIM,.41,.008),'vk',(TRIM,below(.262)),*band(TRIM,.30,.005),(TRIM,lambda p:X(p)+np.abs(Zc(p)-1.27)*.8-.050,back)])

# ---------- Ascended: white and gold, blades that rise from the shoulders
hat('Ascended diadem',lambda q:np.minimum(bandf(q,.007,.006),np.minimum.reduce([smax(ell(ab(q),(x,y,z),(.0085,.006,l),rot('y',a)),1.757-q[...,2],.003) for x,y,z,l,a in((0,-.112,1.822,.080,0),(.026,-.108,1.802,.056,20),(.052,-.097,1.790,.044,36),(.076,-.076,1.782,.034,48))])),[(GLOWZ,lambda q:np.hypot(X(q),(q[...,2]-1.778)*.55)-.0085,front)],base=TRIM,h=.0034,ext=(.14,-.15,1.72,.16,1.92),tris=1800,g=G_['ascended'])
ray=lambda p:.35-np.cos(np.arctan2(Zc(p)-1.27,p[...,0])*14)
top('Ascended coat',neck='c',off=.020,wr=.001,armx=.205,hem=.26,fl=.30,slit=(.34,.18,0),collar=.10,tris=2600,
    zones=[(TRIM,lambda p:X(p)-.018,front,above(1.0)),(GLOWZ,lambda p:X(p)-.006,front,above(1.02),below(1.47)),(SECOND,lambda p:X(p)-.055-.10*np.maximum(1.2-Zc(p),0),front),(TRIM,lambda p:np.abs(X(p)-.055-.10*np.maximum(1.2-Zc(p),0))-.006,front),(GLOWZ,disc(0,1.27,.040),back),(TRIM,lambda p:np.hypot(p[...,0],Zc(p)-1.27)-.115,lambda p:.055-np.hypot(p[...,0],Zc(p)-1.27),ray,back),(SECOND,below(.35)),*band(TRIM,.35,.008),*band(GLOWZ,.315,.005),'ak'],g=G_['ascended'])
def blades(p):
    a=AP(p); d=dome(.040,.106,.085)(p)
    for i,(u,h,b) in enumerate(((.020,.225,-.06),(.055,.175,-.045),(.088,.125,-.03))): d=np.minimum(d,smax(ell((a-V(u,.012,.085+h*.42))@rot('y',-16-9*i),(0,0,0),(.017,.040-.005*i,h*.62)),-(a[...,2]-.05),.004))
    return d
shoulder('Ascended blades',blades,[edge(.085,.009),(GLOWZ,lambda p:np.abs(arm(p)[...,1]-.012)-.007,lambda p:.120-arm(p)[...,2]),(CLOTHW,lambda p:.112-arm(p)[...,2])],base=TRIM,tris=2200,ext=(.50,-.17,1.18,.17,1.90),g=G_['ascended'])

# ---------- Night Reaper: a hood, a skull with burning eyes, a cape in rags
hat('Reaper hood',lambda q:smin(hoodf(q,.028,.072,.16),smax(ell(q,(0,-.050,1.835),(.075,.095,.030),rot('x',16)),q[...,2]-1.90,.004),.02),[(TRIM,lambda q:ell(ab(q),(0,-.12,1.695),(.072,.10,.092))-.012),(SECOND,lambda q:np.abs(X(q)-.018)-.005,lambda q:-q[...,1]+.02,above(1.74))],hair='none',ext=(.16,-.18,1.50,.34,1.95),h=.0056,tris=2000)
def skull(q,d):
    a=ab(q); d=smin(d,ell(a,(.050,-.078,1.660),(.024,.020,.014)),.012); d=smax(d,-ell(a,(.037,-.112,1.696),(.024,.030,.021),rot('y',-10)),.004); d=smax(d,-cone(a,(0,-.120,1.672),(.007,-.120,1.655),.005,.008),.003)
    return smax(d,-smax(np.abs(q[...,2]-1.622-3*q[...,0]**2)-.0022,X(q)-.044,.001),.001)
face('Reaper skull',lambda q:np.minimum(skull(q,full(q,.011)),ell(ab(q),(.037,-.104,1.696),(.0135,.011,.0125))),[(DARK,lambda q:ell(ab(q),(.037,-.112,1.696),(.0255,.031,.0225),rot('y',-10))),(DARK,lambda q:cone(ab(q),(0,-.120,1.672),(.007,-.120,1.655),.006,.009)),*[(DARK,lambda q,x=x:np.abs(X(q)-x)-.0014,lambda q:np.abs(q[...,2]-1.624)-.0135) for x in(.0,.011,.022,.033)],(GLOWZ,lambda q:ell(ab(q),(.037,-.104,1.696),(.0155,.013,.0145)))],base=CLOTHW,hideface=1,**{**FF,'tris':2400},g=G_['reaper'])
cape('Reaper cape',1.,split_=1,collar='high',wide=(1.05,1.85),rag=.20,puff=.07,n=22,m=17,zones=[(SECOND,lambda x,t:t>.80+.10*np.sin(x*11)),(TRIM,lambda x,t:np.abs(x)>.95)])

# ---------- Titan Slayer: a chest of stone with fire in the cracks, fists of rock
crack=lambda p:np.minimum(np.abs(np.sin(p[...,0]*31+2.2*np.sin(p[...,2]*23)+1.1*np.sin(p[...,1]*40))),np.abs(np.sin(p[...,2]*29+2.0*np.sin(p[...,0]*27+1)+.8*np.sin(p[...,1]*33))))
top('Titan core plate',neck='c',off=.030,wr=0,armx=.21,hem=.98,tris=3400,
    extra=lambda p,d:np.minimum(d+.007*sstep(.22,.05,crack(p)),smax(np.abs(np.hypot(p[...,0],p[...,2]-1.28)-.062)-.012,np.maximum(torso(p)-.048,p[...,1]),.004)),
    zones=[(TRIM,lambda p:np.abs(np.hypot(p[...,0],Zc(p)-1.28)-.062)-.014,front),(GLOWZ,lambda p:crack(p)-.05,lambda p:.085-np.hypot(p[...,0],Zc(p)-1.28)),(GLOWZ,disc(0,1.28,.047),front),(TRIM,below(1.02))],g=G_['titan'])
rocky=lambda p,a=.010:a*(np.abs(noise(p,46))-.4)
shoulder('Titan crags',lambda p:np.minimum(dome(.045,.128,.105)(p)-rocky(p),np.minimum.reduce([cone(AP(p),(u,y,.085),(u-.035,y*1.6,.085+h),.036,.006)-rocky(p,.005) for u,y,h in((.02,.0,.150),(.066,.034,.105),(.066,-.036,.110))])),[(GLOWZ,lambda p:crack(p)-.07,lambda p:arm(p)[...,2]-.125),edge(.105,.010)],base=MAIN,tris=2600,ext=(.52,-.20,1.12,.20,1.82),g=G_['titan'])
armw('Titan fists',.27,.535,o=.021,flare=.026,glove=2,tris=3200,zones=[(TRIM,uunder(.292)),(TRIM,uover(.488),uunder(.512)),(GLOWZ,lambda p:crack(p)-.06,uunder(.485)),(GLOWZ,uover(UA+FA+.062),uunder(UA+FA+.074))],extra=lambda p,d:np.minimum(d-rocky(p,.007)*(U(p)<.53),np.minimum.reduce([ell(arm(p),(UA+FA+.088,y,.014),(.019,.013,.018)) for y in(-.034,-.0115,.0115,.034)])),g=G_['titan'])

# ---------- King of Kings: ten points, fur and a long robe
def ten(q):
    t=np.arctan2(q[...,1]-.02,q[...,0]); k=np.maximum(np.cos(t*10+np.pi/2*0+np.pi),0)
    d=smax(np.abs(np.hypot(q[...,0],(q[...,1]-.02)*.92)-.110-.16*(q[...,2]-1.78))-.0062,np.maximum(1.768-q[...,2],q[...,2]-1.822-.088*k**1.4),.003); r=.110+.16*.115
    return np.minimum(np.minimum(d,np.minimum.reduce([ell(q,(r*np.cos(a),.02+r/.92*np.sin(a),1.915),(.0105,.0105,.0125)) for a in np.radians(np.arange(18,360,36))])),smax(np.abs(np.hypot(q[...,0],(q[...,1]-.02)*.92)-.112)-.0105,np.abs(q[...,2]-1.777)-.010,.003))
hat('Crown of ten kings',ten,[(GLOWZ,above(1.9035)),(GLOWZ,lambda q:np.hypot(((np.arctan2(q[...,1]-.02,q[...,0])*10/(2*np.pi))%1-.5)*.068,(q[...,2]-1.803)*.8)-.0095,above(1.79)),(SECOND,lambda q:q[...,2]-1.7885)],base=TRIM,h=.0036,sym=False,ext=(.155,-.145,1.75,.185,1.94),tris=3000,g=G_['kings'])
neck('Royal chain',lambda p:np.minimum.reduce([smax(np.abs(torso(p)-.030)-.0085,np.abs(np.hypot(p[...,0]*.92,p[...,2]-1.555)-.150)-.017+.007*np.abs(np.sin(np.arctan2(p[...,2]-1.555,p[...,0])*14)),.003),smax(np.hypot(p[...,0],p[...,2]-1.372)-.036,np.abs(torso(p)-.036)-.010,.003)]),base=TRIM,zones=[(GLOWZ,disc(0,1.372,.022),front),(SECOND,lambda p:np.abs(np.sin(np.arctan2(Zc(p)-1.555,p[...,0])*7))-.30,lambda p:np.abs(np.hypot(p[...,0]*.92,Zc(p)-1.555)-.150)-.007)],ext=(.20,-.20,1.32,.22,1.60),h=.0042,sym=True,tris=2600,g=G_['kings'])
cape('Robe of ten kings',1.,pat='star',collar='fur',wide=(1.12,2.0),puff=.06,n=30,m=33,zones=[(FUR,lambda x,t:(t>.90)|(np.abs(x)>.88)),(DARK,lambda x,t:((t>.90)|(np.abs(x)>.88))&(np.hypot((x*8)%1-.5,(t*13)%1-.5)<.24)),(TRIM,lambda x,t:((t>.875)&(t<=.90)&(np.abs(x)<.90))|((np.abs(x)>.855)&(np.abs(x)<=.88)&(t<.89)))])

# ---------- Demon Breaker: red lacquer, horns as wide as the shoulders
oh=horns((.055,-.075,1.800),(.150,-.105,1.800),(.215,-.110,1.900),(.150,-.090,2.075),.027,10)
hat('Oni lord helmet',lambda q:np.minimum(kabuto(q,lambda a:np.full(a.shape[:-1],9.)),np.minimum(oh(q),smax(ell(q,(0,-.128,1.822),(.028,.008,.046)),-9,.001))),[(CLOTHW,lambda q:oh(q)-.001,above(1.80)),(GLOWZ,lambda q:np.hypot(X(q)*1.0,(q[...,2]-1.818)*.6)-.013,lambda q:q[...,1]+.12),(TRIM,lambda q:ell(q,(0,-.128,1.822),(.030,.010,.048))),*kz,(TRIM,lambda q:q[...,1]+.108,above(1.788))],base=MAIN,hair='none',ext=(.25,-.19,1.64,.24,2.10),tris=2800,g=G_['demon'])
bigf=lambda q,d:np.minimum(onih(q,smin(smin(d,cone(ab(q),(.008,-.112,1.712),(.070,-.078,1.752),.0115,.0085),.012),cone(q,(0,-.106,1.70),(0,-.134,1.662),.0070,.0140),.012)),np.minimum(cone(ab(q),(.030,-.120,1.612),(.036,-.140,1.676),.0088,.0010),ell(ab(q),(.037,-.106,1.6945),(.0170,.010,.0095),rot('y',-14))))
face('Oni lord mask',lambda q:np.minimum(smax(bigf(q,full(q,.012)),-smax(eyes(q),-ell(ab(q),(.037,-.106,1.6945),(.0170,.010,.0095),rot('y',-14)),.001),.002),9),[(CLOTHW,lambda q:cone(ab(q),(.030,-.120,1.612),(.036,-.140,1.676),.0092,.0014)),*OZ,(TRIM,lambda q:cone(ab(q),(.008,-.112,1.712),(.070,-.078,1.752),.0125,.0095)),(GLOWZ,lambda q:ell(ab(q),(.037,-.106,1.6945),(.0185,.0120,.0110),rot('y',-14)))],base=MAIN,hideface=1,ext=(.13,-.21,1.54,.03,1.86),h=.0040,tris=2600,g=G_['demon'])
shoulder('Oni lord guards',lambda p:np.minimum(pauldron(4,.120)(p),np.minimum.reduce([cone(AP(p),(u,y,.098),(u-.018,y*1.5,.098+h),.021,.001) for u,y,h in((.012,.0,.105),(.048,.040,.080),(.048,-.040,.080))])),[*lip(4),(CLOTHW,lambda p:.126-arm(p)[...,2]),*[(DARK,lambda p,i=i:np.abs(U(p)-.052-.038*i)-.003) for i in range(3)]],base=MAIN,tris=2600,ext=(.51,-.19,1.12,.19,1.76))

# ---------- Soul Emperor: a robe whose hem burns
def flames(q):
    d=bandf(q,.008,.006)
    for x,y,h,b in((0,-.112,.120,0),(.034,-.106,.090,.012),(.064,-.090,.070,.020),(.090,-.058,.055,.024)): d=np.minimum(d,smin(cone(ab(q),(x,y,1.760),(x+b*.3,y+.004,1.760+h*.55),.0145,.0125),cone(ab(q),(x+b*.3,y+.004,1.760+h*.55),(x+b*1.6,y+.020,1.760+h),.0125,.0012),.006))
    return d
hat('Soul flame crown',flames,[(GLOWZ,above(1.776))],base=TRIM,h=.0038,ext=(.16,-.15,1.72,.16,1.92),tris=2000,g=G_['soul'])
lick=lambda p,z,h,n:Zc(p)-z-h*np.abs(np.sin(an(p)*n/2+.6*np.sin(an(p)*3)))
top('Soul emperor robe',neck='c',sl=.52,bell=.13,off=.019,hem=.20,fl=.27,slit=(.16,.12,0),collar=.09,tris=3000,
    zones=[(SECOND,lambda p:lick(p,.40,.14,14)),(GLOWZ,lambda p:np.abs(lick(p,.40,.14,14))-.007),(GLOWZ,lambda p:lick(p,.225,.07,18)),(SECOND,uover(.37)),*uband(GLOWZ,.37,.006),(TRIM,uover(.498)),*wrap,'k',(GLOWZ,disc(0,1.27,.042),back)],asym=1,g=G_['soul'])

IT=W.IT[FIRST:]
def one(i):
    try: buf,F=bake(IT[i][2]()); return i,buf.tobytes(),F.tobytes(),len(buf),len(F),None
    except Exception: return i,b'',b'',0,0,traceback.format_exc()[-1500:]
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    here=os.path.dirname(os.path.abspath(__file__)); f=os.path.join(here,'../../regalia.glb'); base=open(os.path.join(here,'../../wardrobe.glb'),'rb').read(); jl=struct.unpack('<I',base[12:16])[0]; js=json.loads(base[20:20+jl]); assert js['extras']['bones']==BN
    old={}
    if os.path.exists(f):
        d=open(f,'rb').read(); n=struct.unpack('<I',d[12:16])[0]
        for x in json.loads(d[20:20+n])['extras']['items']: o=28+n+x['o']; old[x['n']]=(d[o:o+x['v']*20],d[o+x['v']*20:o+x['v']*20+x['t']*6],x['v'],x['t'])
    want=sys.argv[1:]; todo=[i for i,x in enumerate(IT) if (x[1] in want if want else x[1] not in old)]
    with ProcessPoolExecutor(4) as ex:
        for i,b,t,nv,nt,err in ex.map(one,todo):
            if err: print('FAILED',IT[i][:2],err)
            else: old[IT[i][1]]=(b,t,nv,nt); print(f'{IT[i][0]:9s}{IT[i][1]:22s}{nv:6d}v{nt:6d}t',flush=True)
    out=bytearray(); new=[]
    for s,n,_,fl in IT:
        if n not in old: continue
        b,t,nv,nt=old[n]; new.append(dict(s=s,n=n,o=len(out),v=nv,t=nt,m=1,**fl)); out.extend(b+t); out.extend(b'\0'*(-len(out)%4))
    js['extras']={'items':new}; js['buffers'][0]['byteLength']=len(out); j=json.dumps(js,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
    open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(out))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(out),b'BIN\0')+out); print(len(new),'pieces',round(len(out)/1e6,2),'MB')
