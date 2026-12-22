"""Turns wardrobe shapes into small rigged meshes with crisp colour zones. Used by wardrobe.py."""
import numpy as np, re, os, sys, hashlib, inspect
from skimage.measure import marching_cubes
from parts import *
import parts as P
# colour zones a piece can use. The first three can be dyed by the player.
MAIN,SECOND,TRIM,DARK,STEEL,LEATHER,CLOTHW,GLOWZ,SKINZ,WOOD,FUR,EYEW,IRIS,HAIRZ,PAINT=range(15)
# ---------- bones (the same numbers as build.py)
B={}
def bone(n,h,t,p,r): B[n]=(np.array(h,float),np.array(t,float),p,r)
_s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'build.py')).read()
exec(_s[_s.index("bone('Hips'"):_s.index('CH={}')])
SC={'ScarfL':[(.055,.115,1.525),(.10,.22,1.50),(.15,.36,1.40),(.20,.62,1.30)],'ScarfR':[(-.005,.120,1.515),(.02,.24,1.46),(.03,.40,1.30),(.06,.60,1.10)],
 'SashL':[(.070,-.150,.985),(.080,-.168,.90),(.092,-.172,.80),(.100,-.165,.66)],'SashR':[(.048,-.150,.985),(.040,-.165,.92),(.030,-.170,.84),(.026,-.166,.74)],
 # extra chains for capes, straight down the back; made at run time by ninja-wardrobe.js with the same numbers
 'CapeL':[(.115,.150,1.470),(.140,.200,1.22),(.165,.235,.92),(.185,.285,.52)],'CapeR':[(-.115,.150,1.470),(-.140,.200,1.22),(-.165,.235,.92),(-.185,.285,.52)]}
def bez(P_,n):
    s=np.linspace(0,1,n)[:,None]; P_=np.asarray(P_,float); return (1-s)**3*P_[0]+3*s*(1-s)**2*P_[1]+3*s*s*(1-s)*P_[2]+s**3*P_[3]
for c,Q in SC.items():
    nb=3 if 'Sash' in c else 5; q=bez(Q,nb+1); par='Hips' if 'Sash' in c else 'Chest'
    for i in range(nb): bone(f'{c}{i+1}',q[i],q[i+1],par,.01); par=f'{c}{i+1}'
BN=list(B); BI={n:i for i,n in enumerate(BN)}
def weights(v,names):
    d=np.stack([np.maximum(cone(v,*B[n][:2],B[n][3],B[n][3]),-.6*B[n][3]) for n in names],1)
    s=np.where(np.array([('Finger' in n or 'Thumb' in n) for n in names]).any(),.005,.016)
    w=np.exp(-(d-d.min(1,keepdims=True))/s)
    for i,n in enumerate(names):
        if n.startswith('Left'): w[:,i]*=sstep(-.012,.012,v[:,0])
        if n.startswith('Right'): w[:,i]*=sstep(.012,-.012,v[:,0])
    W=np.zeros((len(v),len(BN)))
    for i,n in enumerate(names): W[:,BI[n]]=w[:,i]
    return W/np.maximum(W.sum(1,keepdims=True),1e-9)
S2=lambda *n:[s+b for s in('Left','Right') for b in n]
TORSO=['Hips','Spine','Chest','Neck']+S2('Shoulder','UpperArm'); ARMS=S2('Shoulder','UpperArm','LowerArm')+['Chest']
LEGS=['Hips']+S2('UpperLeg','LowerLeg'); FEET=S2('LowerLeg','Foot','Toes'); HANDS=S2('LowerArm','Hand','Fingers1','Fingers2','Thumb')
def skirt_w(v,base=TORSO):
    """coat tails and skirts: follow the hips at the top and each thigh lower down"""
    W=weights(v,base); z=v[:,2]; k=sstep(1.02,.80,z)*.86*(np.abs(v[:,0])<.30+.3*np.maximum(1-z,0)); l=sstep(-.07,.07,v[:,0]); U=np.zeros_like(W)
    kn=sstep(.56,.40,z)*.22; U[:,BI['LeftUpperLeg']]=l*(1-kn); U[:,BI['RightUpperLeg']]=(1-l)*(1-kn); U[:,BI['LeftLowerLeg']]=l*kn; U[:,BI['RightLowerLeg']]=(1-l)*kn
    H=np.zeros_like(W); H[:,BI['Hips']]=1; body=sstep(.98,1.04,z)[:,None]
    return np.where((z<1.04)[:,None],(W*body+H*(1-body))*(1-k[:,None])+U*k[:,None],W)
def chain_w(v,names,t):
    W=np.zeros((len(v),len(BN))); nb=len(names); x=np.clip(t*nb-.5,0,nb-1)
    for i,n in enumerate(names): W[:,BI[n]]=np.clip(1-np.abs(x-i),0,1)
    return W
# ---------- legs and feet of the bare body
def legc(z): return np.interp(z,[.085,.50,.93],[.155,.142,.100]),np.interp(z,[.085,.50,.93],[.020,-.004,.008])
def legs(p):
    q=ab(p); d=cone(q,(.098,.008,.93),(.140,-.002,.53),.090,.062); d=smin(d,ell(q,(.128,-.018,.74),(.066,.062,.17)),.03)
    d=smin(d,ell(q,(.145,-.012,.485),(.050,.052,.060)),.03); k=cone(q,(.146,.0,.46),(.155,.018,.10),.050,.032)
    d=smin(d,smin(k,ell(q,(.153,.030,.315),(.050,.050,.105)),.03),.03); return smin(d,ell(q,(0,.012,.97),(.148,.105,.10)),.05)
def footf(p,r=0.):
    q=ab(p); f=cone(q,(.155,.036,.040),(.163,-.090,.036),.036+r,.036+r); f=smin(f,cone(q,(.158,-.08,.030),(.163,-.150,.022),.036+r,.024+r),.02); f=smin(f,cone(q,(.155,.018,.12),(.155,.024,.05),.034+r,.036+r),.03)
    f=smin(f,cone(q,(.146,-.12,.026),(.148,-.172,.022),.019+r,.015+r),.008); return smax(f,-p[...,2],.006)
def shell(d,t): return np.abs(d)-t
# ---------- meshing
def field_mesh(f,lo,hi,h,snap=True):
    lo,hi=np.array(lo,float),np.array(hi,float); ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)]; sh=tuple(map(len,ax))
    # coarse pass first: only the cells near the surface are worked out in full
    st=4; ca=[np.append(a[::st],a[-1]+h) for a in ax]; g=np.stack(np.meshgrid(*ca,indexing='ij'),-1); cd=f(g.reshape(-1,3)).reshape(g.shape[:3])
    vol=np.repeat(np.repeat(np.repeat(cd,st,0),st,1),st,2)[:sh[0],:sh[1],:sh[2]].astype(np.float32); near=np.abs(vol)<h*st*2.6
    ix=np.argwhere(near); pts=np.stack([ax[k][ix[:,k]] for k in range(3)],-1); out=np.empty(len(pts),np.float32)
    for a in range(0,len(pts),200000): out[a:a+200000]=f(pts[a:a+200000])
    vol[near]=out
    vol=np.pad(vol,1,constant_values=h)                     # always closed, also where the box cuts it
    v,t,_,_=marching_cubes(vol,0,spacing=(h,)*3); v=v+lo-h
    if snap:
        e=.002
        for _ in range(2):
            g=np.stack([f(v+e*np.eye(3)[k])-f(v-e*np.eye(3)[k]) for k in range(3)],-1)/(2*e); s=-np.clip(f(v),-h,h)[:,None]*g/np.maximum((g*g).sum(-1,keepdims=True),.25); v=v+s*np.minimum(1,.8*h/np.maximum(np.linalg.norm(s,axis=1,keepdims=True),1e-9))
    return v,t
def decimate(v,f,n):
    import bpy
    if len(f)<=n: return v,f
    me=bpy.data.meshes.new('x'); me.from_pydata(v.tolist(),[],f.tolist()); me.update(); o=bpy.data.objects.new('x',me); bpy.context.scene.collection.objects.link(o)
    md=o.modifiers.new('d','DECIMATE'); md.ratio=n/len(f); md.use_collapse_triangulate=True
    m2=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V_=np.empty(len(m2.vertices)*3); m2.vertices.foreach_get('co',V_); F=np.array([p.vertices[:] for p in m2.polygons]); V_=V_.reshape(-1,3).copy()
    bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return V_,F
def split(v,f,fn,inside=()):
    """cut triangles along fn=0, so a colour edge is a clean line however coarse the mesh is. Only where every fn in `inside` is negative."""
    s=fn(v); s=np.where(np.abs(s)<2e-4,2e-4,s); neg=s<0; k=neg[f].sum(1); cross=(k==1)|(k==2)
    for g in inside: cross&=(g(v)[f]<1e-3).any(1)
    if not cross.any(): return v,f
    e=np.sort(np.stack([f,np.roll(f,-1,1)],-1),-1); ek=e[...,0]*len(v)+e[...,1]; cuts=np.unique(ek[cross][neg[e[cross][...,0]]!=neg[e[cross][...,1]]]); hit=np.isin(ek,cuts); n=len(v)
    a,b=cuts//len(v),cuts%len(v); lo,hi,sa=v[a].copy(),v[b].copy(),neg[a]
    for _ in range(9): m=(lo+hi)/2; same=(fn(m)<0)==sa; lo=np.where(same[:,None],m,lo); hi=np.where(same[:,None],hi,m)
    new=n+np.searchsorted(cuts,ek); out=[f[~hit.any(1)]]; extra=[]
    for t in np.nonzero(hit.any(1))[0]:
        h,w,x=hit[t],f[t],new[t]
        if h.sum()==1: i=int(np.argmax(h)); extra+=[(w[i],x[i],w[(i+2)%3]),(x[i],w[(i+1)%3],w[(i+2)%3])]
        else: i=(int(np.argmin(h))+2)%3; p,q=x[i],x[(i+2)%3]; A,B_,C_=w[i],w[(i+1)%3],w[(i+2)%3]; extra+=[(A,p,q),(p,B_,C_),(p,C_,q)]
    return np.concatenate([v,(lo+hi)/2]),np.concatenate(out+[np.array(extra)])
def corner_normals(fn,v,f):
    e=.0025; g=np.stack([fn(v+e*np.eye(3)[k])-fn(v-e*np.eye(3)[k]) for k in range(3)],-1); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); fn_=n[:,None]
    out=g[f]; bad=(out*fn_).sum(-1)<.45; out[bad]=np.broadcast_to(fn_,out.shape)[bad]; return out,g
def angle_normals(v,f,deg=60):
    from collections import defaultdict
    x=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); ar=np.linalg.norm(x,axis=1); fn=x/np.maximum(ar,1e-12)[:,None]; adj=defaultdict(list); out=np.empty((len(f),3,3)); c=np.cos(np.radians(deg))
    for i,t in enumerate(f):
        for a in t: adj[a].append(i)
    for i,t in enumerate(f):
        for k,a in enumerate(t): j=np.array(adj[a]); j=j[fn[j]@fn[i]>c]; n=(fn[j]*ar[j,None]).sum(0)+fn[i]*1e-9; out[i,k]=n/np.linalg.norm(n)
    return out
NEAR=lambda p:np.hypot(arm(p)[...,1],arm(p)[...,2])-.17
def colour(v,t,base,zones):
    zones=[(z,*c,NEAR) if any(getattr(k,'arm',0) for k in c) else (z,*c) for z,*c in zones]        # sleeve colours stay on the sleeve
    for _,*cuts in zones:
        for i,c in enumerate(cuts): v,t=split(v,t,c,cuts[:i])
    c=v[t].mean(1); zone=np.full(len(t),base)
    for z,*cuts in zones: zone[np.all([k(c)<0 for k in cuts],0)]=z
    return v,t,zone
AOF=[torso,arms,legs]
def bake(parts):
    """parts: list of dicts from piece(). Joins them into packed arrays."""
    P_,N,Z,A,J,Wt,F=[],[],[],[],[],[],[]; o=0
    for q in parts:
        v,f,cn,zone,ao,w=q; v=v[f].reshape(-1,3); n=cn.reshape(-1,3); z=np.repeat(zone,3); a=ao[f].reshape(-1); w=w[f].reshape(-1,w.shape[1])
        k=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,k,1); ww/=np.maximum(ww.sum(1,keepdims=True),1e-9); W8=np.round(ww*255).astype(int); W8[:,0]+=255-W8.sum(1)
        rec=np.concatenate([np.round(v*25000).astype(np.int32),np.round(n*24).astype(np.int32)*5,z[:,None],np.round(a*12).astype(np.int32)[:,None]*21,np.where(W8>0,k,0),W8],1)
        u,i=np.unique(rec,axis=0,return_inverse=True); i=i.reshape(-1,3); i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]; P_.append(u); F.append(i+o); o+=len(u)
    R=np.concatenate(P_); F=np.concatenate(F); buf=np.zeros((len(R),20),np.uint8)
    buf[:,:6]=(R[:,:3]&65535).astype('<u2').view(np.uint8).reshape(-1,6); buf[:,6]=R[:,6]; buf[:,7]=np.clip(R[:,7],0,255); buf[:,8:11]=np.clip(R[:,3:6],-127,127).astype(np.int8).view(np.uint8); buf[:,12:16]=R[:,8:12]; buf[:,16:20]=R[:,12:16]
    return buf,F.astype('<u2')
def solid(f,lo,hi,rig,tris=700,zones=(),h=.0055,sym=True,base=MAIN,ao=True):
    """one closed shape. zones: (colour, cut, cut, ...), painted in order where every cut is negative"""
    lo,hi=list(lo),list(hi)
    if sym: lo[0]=-.0001 if lo[0]<0 else lo[0]
    v,t=field_mesh(f,lo,hi,h)
    if sym:                                                 # drop the wall on the mirror plane
        v,t=decimate(v,t,max(60,tris//2))
        wall=(v[t][:,:,0]<.0032).all(1); t=t[~wall]; near=v[:,0]<.0032; v[near,0]=0; n=len(v); m=v*[-1,1,1]; ix=np.arange(n); ix2=np.where(near,ix,ix+n); v=np.concatenate([v,m]); t=np.concatenate([t,ix2[t][:,::-1]])
    else: v,t=decimate(v,t,tris)
    v,t,zone=colour(v,t,base,zones)
    cn,g=corner_normals(f,v,t); a=np.ones(len(v))
    if ao:
        a=np.zeros(len(v))
        for k,s in enumerate((.014,.04)):
            q=v+g*s; d=f(q)
            for F in AOF: d=np.minimum(d,F(q))
            a+=np.clip(s-d,0,s)/s*(.40,.34)[k]
        a=1-np.clip(a,0,.75)
    return v,t,cn,zone,a,(rig(v) if callable(rig) else weights(v,rig))
def raw(v,f,rig,zone=MAIN,deg=60,ao=1.,zones=()):
    v=np.asarray(v,float); f=np.asarray(f)
    v,f,z=colour(v,f,zone,zones)
    return v,f,angle_normals(v,f,deg),z,np.full(len(v),ao) if np.isscalar(ao) else ao(v),(rig(v) if callable(rig) else weights(v,rig))
def loft(path,up,w,th,sec):
    path=np.asarray(path,float); m=len(path); t=np.gradient(path,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); up=np.asarray(up,float); s=np.cross(t,up); s/=np.linalg.norm(s,axis=1,keepdims=True); u=np.cross(s,t); k=len(sec)
    w,th=np.broadcast_to(w,m),np.broadcast_to(th,m); v=(path[:,None]+s[:,None]*(sec[None,:,0:1]*w[:,None,None])+u[:,None]*(sec[None,:,1:2]*th[:,None,None])).reshape(-1,3); f=[]
    for i in range(m-1):
        for j in range(k): a,b=i*k+j,i*k+(j+1)%k; f+=[(a,b,b+k),(a,b+k,a+k)]
    for e,o in((0,1),(m-1,0)):
        for j in range(1,k-1): f.append((e*k,e*k+j+1,e*k+j) if o else (e*k,e*k+j,e*k+j+1))
    f=np.array(f); c=v[f]; vol=np.einsum('ij,ij->i',c[:,0],np.cross(c[:,1],c[:,2])).sum(); return v,(f if vol>0 else f[:,::-1])
RIB=np.array([(-1,-.6),(0,-.8),(1,-.6),(1,.6),(0,.8),(-1,.6)])
def tail(chain,w,L=1.,shift=(0,0,0),zone=MAIN,tip=TRIM,rag=.02,tipw=.05,n=14):
    """a hanging strip that uses one of the simulated cloth chains"""
    Q=bez(SC[chain],n); nb=3 if 'Sash' in chain else 5; s=np.linspace(0,1,n); path=Q+np.asarray(shift)
    if L<1: keep=np.linspace(0,L,n); path=np.stack([np.interp(keep,s,path[:,k]) for k in range(3)],1); s=keep
    up=(0,-1,0) if 'Sash' in chain else ((0,1,0) if 'Cape' in chain else (0,.35,1)); W_=w(np.linspace(0,1,n)) if callable(w) else np.full(n,w)
    v,f=loft(path,up,W_,.0055,RIB); d=path[-1]-path[-2]; d/=np.linalg.norm(d); v[-6:]+=np.array([1,-.6,.7,.7,-.6,1])[:,None]*rag*d
    t=np.repeat(s,6); names=[f'{chain}{i+1}' for i in range(nb)]; end=path[-1]
    W=chain_w(v,names,t); q=angle_normals(v,f,70); dist=lambda p:(end-p)@d-tipw; vv,ff=v,f
    z=np.full(len(f),zone); z[dist(v[f].mean(1))<0]=tip; return v,f,q,z,.72+.28*t,W
