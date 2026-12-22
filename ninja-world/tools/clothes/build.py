"""Decimate, unwrap, paint, rig. Produces ninja.blend (no animation) for anim.py."""
import bpy, numpy as np, time
from collections import defaultdict
from scipy.ndimage import distance_transform_edt
from PIL import Image
import mesh as M
from parts import *
TEX=2048
PRE='rival_' if M.RIVAL else ''; OUT='rival' if M.RIVAL else 'ninja'
raw=np.load(PRE+'raw.npz')
bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name,v,f):
    me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],f.tolist()); me.update(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def decimate(name,v,f,n):
    o=obj(name,v,f); md=o.modifiers.new('d','DECIMATE'); md.ratio=min(1,n/len(f)); md.use_collapse_triangulate=True
    dg=bpy.context.evaluated_depsgraph_get(); me=o.evaluated_get(dg).to_mesh()
    V_=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',V_); F=np.array([p.vertices[:] for p in me.polygons]); V_=V_.reshape(-1,3).copy()
    bpy.data.objects.remove(o); return V_,F
def fnormals(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def cnorm_angle(v,f,deg):
    fn=fnormals(v,f); ar=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1); adj=defaultdict(list)
    for i,t in enumerate(f):
        for a in t: adj[a].append(i)
    out=np.empty((len(f),3,3)); c=np.cos(np.radians(deg))
    for i,t in enumerate(f):
        for k,a in enumerate(t):
            j=np.array(adj[a]); j=j[fn[j]@fn[i]>c]; n=(fn[j]*ar[j,None]).sum(0)+fn[i]*1e-9; out[i,k]=n/np.linalg.norm(n)
    return out
def cnorm_sdf(fn_,v,f):
    e=.0025; g=np.stack([fn_(v+e*np.eye(3)[k])-fn_(v-e*np.eye(3)[k]) for k in range(3)],-1); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
    fn=fnormals(v,f)[:,None]; out=g[f]; bad=(out*fn).sum(-1)<.45; out[bad]=np.broadcast_to(fn,out.shape)[bad]; return out,g
# ---------- skeleton
B={}  # name: head, tail, parent, radius
def bone(n,h,t,p,r): B[n]=(np.array(h,float),np.array(t,float),p,r)
bone('Hips',(0,.01,.96),(0,.01,1.06),None,.13); bone('Spine',(0,.01,1.06),(0,.012,1.20),'Hips',.115); bone('Chest',(0,.012,1.20),(0,.02,1.47),'Spine',.145)
bone('Neck',(0,.02,1.49),(0,.012,1.585),'Chest',.055); bone('Head',(0,.012,1.585),(0,.012,1.86),'Neck',.10)
for s,x in(('Left',1),('Right',-1)):
    m=V(x,1,1); w=lambda u,y=0,n=0:(SH+D*u+V(0,y,0)+N*n)*m
    bone(s+'Shoulder',V(.045,.015,1.47)*m,SH*m,'Chest',.045); bone(s+'UpperArm',w(0),w(UA),s+'Shoulder',.05); bone(s+'LowerArm',w(UA),w(UA+FA),s+'UpperArm',.042)
    h=UA+FA; bone(s+'Hand',w(h),w(h+.092),s+'LowerArm',.03); bone(s+'Fingers1',w(h+.092),w(h+.134,0,-.005),s+'Hand',.0115); bone(s+'Fingers2',w(h+.134,0,-.005),w(h+.18,0,-.016),s+'Fingers1',.0105)
    bone(s+'Thumb',w(h+.040,-.046,-.010),w(h+.098,-.072,-.021),s+'Hand',.012)
    bone(s+'UpperLeg',V(.100,.008,.93)*m,V(.142,-.004,.50)*m,'Hips',.095); bone(s+'LowerLeg',V(.142,-.004,.50)*m,V(.155,.020,.085)*m,s+'UpperLeg',.065)
    bone(s+'Foot',V(.155,.020,.085)*m,V(.165,-.095,.030)*m,s+'LowerLeg',.045); bone(s+'Toes',V(.165,-.095,.030)*m,V(.170,-.180,.028)*m,s+'Foot',.035)
CH={}
for c,(P_) in M.SC.items():
    nb=5 if 'Scarf' in c else 3; q=M.bez(P_,nb+1); par='Chest' if 'Scarf' in c else 'Hips'
    for i in range(nb): bone(f'{c}{i+1}',q[i],q[i+1],par,.01); par=f'{c}{i+1}'
    CH[c]=[f'{c}{i+1}' for i in range(nb)]
def weights(v,names):
    d=np.stack([np.maximum(cone(v,*B[n][:2],B[n][3],B[n][3]),-.6*B[n][3]) for n in names],1)
    s=np.where(np.array([('Finger' in n or 'Thumb' in n) for n in names]).any(),.005,.016)
    w=np.exp(-(d-d.min(1,keepdims=True))/s)
    side=v[:,0]  # opposite-side limbs never pull
    for i,n in enumerate(names):
        if n.startswith('Left'): w[:,i]*=sstep(-.012,.012,side)
        if n.startswith('Right'): w[:,i]*=sstep(.012,-.012,side)
    k=np.argsort(-w,1)[:,4:]; np.put_along_axis(w,k,0,1); return w/w.sum(1,keepdims=True)
# ---------- gather parts
Vs,Fs,Ns,Pid,Ao,W=[],[],[],[],[],[]; cols=[]; mats=[]; o=0; BN=list(B)
def push(v,f,cn,ao_,names,w,col,rough,metal,em=0):
    global o
    Vs.append(v); Fs.append(f+o); o+=len(v); Ns.append(cn); Pid.append(np.full(len(f),len(cols))); Ao.append(ao_); ww=np.zeros((len(v),len(BN)))
    for i,n in enumerate(names): ww[:,BN.index(n)]+=w[:,i]
    W.append(ww); cols.append(col); mats.append((rough,metal,em))
print('parts'); info={}
for n in M.NAMES:
    fn_,bb,h,tri,col,ro,me_,bs=M.SP[n]; v,f=decimate(n,raw[n+'_v'],raw[n+'_f'],tri); cn,g=cnorm_sdf(fn_,v,f)
    v_=v; push(v,f,cn,M.ao((v,g)),bs,weights(v,bs),col,ro,me_); info[n]=len(f)
for c,P_ in M.SC.items():
    sc='Scarf' in c; m=18 if sc else 11; path=M.bez(P_,m); s=np.linspace(0,1,m)
    if sc: up=(0,.35,1) if not M.CLOTH else M.CLOTH['up']; w=.030+.040*s**.7 if not M.CLOTH else M.CLOTH['w'](s); path=path+np.outer(np.sin(s*9),(0,0,.010))*s[:,None]
    else: up=(0,-1,0); w=.022+.018*s if not M.CLOTH else M.CLOTH['sash'](s)
    v,f=M.ribbon(path,up,w,np.full(m,.0055),.030 if sc else .018) if not M.CLOTH else M.ribbon(path,up,w,np.full(m,.0055),M.CLOTH['rag'] if sc else M.CLOTH['srag'])
    names=CH[c]; nb=len(names); t=np.repeat(s,10)*nb-.5; ww=np.stack([np.clip(1-np.abs(np.clip(t,0,nb-1)-i),0,1) for i in range(nb)],1)
    A=np.repeat(s,10)
    def col(p,P_=P_,sc=sc):
        zz=p[...,2]; t_=sstep(P_[0][2],P_[3][2],zz); c_=M.mix(M.C(M.RED,p),M.RED2,.55*(1-t_)); 
        tip=(p[...,1]>P_[3][1]-.045) if sc else (zz<P_[3][2]+.035)
        if sc and M.CLOTH: tip=np.abs(zz-P_[3][2]-.115)<.010; c_=M.mix(c_,M.INK,.75*sstep(P_[3][2]+.45,P_[3][2]-.05,zz))
        c_[tip]=M.GOLD; return c_
    push(v,f,cnorm_angle(v,f,70),.75+.25*A,names,ww,col,.9,0); info[c]=len(f)
for i,(v,f,c_,em) in enumerate(M.decals()):
    push(v,f,cnorm_sdf(M.DECAL_FIELD or head,v,f)[0],np.ones(len(v)),['Head'],np.ones((len(v),1)),(lambda p,c_=c_:M.C(c_,p)),.35,0,em); info['decals']=info.get('decals',0)+len(f)
Vb,Fb,Nb,Pb,Ab,Wb=[np.concatenate(x) for x in(Vs,Fs,Ns,Pid,Ao,W)]
print(info,'body tris',len(Fb))
# hair
hv,hf,hp1,hu=M.hair(); cv,cf=decimate('scalp',*M.gen_scalp(),700) if hasattr(M,'gen_scalp') else (None,None)
def make(name,v,f,cn,uv,w,mat):
    ob=obj(name,v,f); me=ob.data; me.uv_layers.new(name='UVMap'); 
    if uv is not None: me.uv_layers[0].data.foreach_set('uv',uv.reshape(-1).astype(np.float32))
    me.polygons.foreach_set('use_smooth',np.ones(len(f),bool)); me.normals_split_custom_set(cn.reshape(-1,3).tolist()); me.materials.append(mat)
    for i,n in enumerate(BN):
        idx=np.nonzero(w[:,i]>.004)[0]
        if len(idx):
            g=ob.vertex_groups.new(name=n)
            for a in idx: g.add([int(a)],float(w[a,i]),'REPLACE')
    return ob
def img(name,a,noncolor=False):
    Image.fromarray(a).save(name+'.png'); i=bpy.data.images.load(f'{__import__("os").getcwd()}/{name}.png'); i.name=name
    if noncolor: i.colorspace_settings.name='Non-Color'
    i.pack(); return i
def material(name,base,orm=None,em=None,rough=.7,es=1.):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); L=nt.links
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=base; L.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    if orm: 
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=orm; s=nt.nodes.new('ShaderNodeSeparateColor'); L.new(t.outputs[0],s.inputs[0]); L.new(s.outputs[1],b.inputs['Roughness']); L.new(s.outputs[2],b.inputs['Metallic'])
    if em: t=nt.nodes.new('ShaderNodeTexImage'); t.image=em; L.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=es
    m.use_backface_culling=True; return m
# ---------- unwrap
print('unwrap'); u=obj('u',Vb,Fb); bpy.context.view_layer.objects.active=u; u.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=np.radians(62),island_margin=.0018,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT')
uv=np.empty(len(Fb)*6,np.float32); u.data.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,3,2); bpy.data.objects.remove(u)
# ---------- paint: every texel looks up its 3D position and asks the part for a colour
print('paint'); pos=np.zeros((TEX,TEX,3)); pid=np.full((TEX,TEX),-1); aot=np.ones((TEX,TEX))
for i in range(len(Fb)):
    t=uv[i]*TEX-.5; lo=np.maximum(np.floor(t.min(0)).astype(int),0); hi=np.minimum(np.ceil(t.max(0)).astype(int)+1,TEX); 
    X,Y=np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1])); e1,e2=t[1]-t[0],t[2]-t[0]; det=e1[0]*e2[1]-e1[1]*e2[0]
    if abs(det)<1e-9: continue
    dx,dy=X-t[0,0],Y-t[0,1]; a=(dx*e2[1]-dy*e2[0])/det; b=(dy*e1[0]-dx*e1[1])/det; m=(a>=-.02)&(b>=-.02)&(a+b<=1.02)
    if not m.any(): continue
    a,b=a[m],b[m]; w=np.stack([1-a-b,a,b],1); y,x=Y[m],X[m]; pos[y,x]=w@Vb[Fb[i]]; aot[y,x]=w@Ab[Fb[i]]; pid[y,x]=Pb[i]
col=np.zeros((TEX,TEX,3)); orm=np.zeros((TEX,TEX,3)); em=np.zeros((TEX,TEX,3))
for k,c in enumerate(cols):
    m=pid==k
    if not m.any(): continue
    p=pos[m]; cc=c(p); a=np.clip(aot[m],0,1)[:,None]; skin=(cc[:,:1]>.7)&(cc[:,2:]<.6)
    shade=.50+.50*a; tint=np.array([.55,.45,.85]); cc=cc*(shade+(1-shade)*tint*.35); col[m]=cc; r,me_,e_=mats[k]; orm[m]=(1,r,me_)
    if me_: 
        gold=(np.abs(c(p)-M.GOLD).sum(1)<.05); q=orm[m]; q[gold]=(1,.32,.75); orm[m]=q
    if e_: em[m]=.9 if M.RIVAL else cc*.9
    if k==M.NAMES.index('gem'): em[m]=.8 if M.RIVAL else cc*.8
ix=distance_transform_edt(pid<0,return_distances=False,return_indices=True); fill=lambda a:(np.clip(a[ix[0],ix[1]],0,1)*255).astype(np.uint8)[::-1]
print('fill',(pid>=0).mean())
mb=material('NinjaBody',img(OUT+'_basecolor',fill(col)),img(OUT+'_orm',fill(orm),True),img(OUT+'_emissive',fill(em)))
g=np.linspace(0,1,256)[:,None,None]; H=M.HAIR2*(1-g)**1.5+M.HAIR*(1-(1-g)**1.5); H=H+(M.CY*.95-H)*np.clip((g-.72)/.28,0,1)**1.3*.75
H=np.broadcast_to(H,(256,32,3))[::-1]; mh=material('NinjaHair',img(OUT+'_hair',(np.clip(H,0,1)*255).astype(np.uint8)),rough=.55)
body=make('NinjaBody',Vb,Fb,Nb,uv,Wb,mb)
sn,sv,sf=M.gen('scalp'); cv,cf=decimate('scalp',sv,sf,700); cn=cnorm_sdf(scalp,cv,cf)[0]
hn=np.concatenate([cnorm_angle(hv,hf,48),cn]); hw=np.zeros((len(hv)+len(cv),len(BN))); hw[:,BN.index('Head')]=1
uu=np.concatenate([hu,np.zeros(len(cv))+.02]); F2=np.concatenate([hf,cf+len(hv)]); huv=np.stack([np.full(F2.shape,.5),np.clip(uu[F2],.01,.99)],-1)
hair=make('NinjaHair',np.concatenate([hv,cv]),F2,hn,huv,hw,mh); print('hair tris',len(F2))
hair.shape_key_add(name='Basis'); 
for k,hv2 in hp1.items(): sk=hair.shape_key_add(name=k); sk.data.foreach_set('co',np.concatenate([hv2,cv]).astype(np.float32).reshape(-1)); sk.value=0
ad=bpy.data.armatures.new('Ninja'); arm=bpy.data.objects.new('Ninja',ad); bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active=arm
bpy.ops.object.mode_set(mode='EDIT')
for n,(h,t,p,r) in B.items():
    e=ad.edit_bones.new(n); e.head=h; e.tail=t; 
    if p: e.parent=ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
for ob in(body,hair): ob.parent=arm; md=ob.modifiers.new('Armature','ARMATURE'); md.object=arm
bpy.ops.wm.save_as_mainfile(filepath='/home/user/work/'+OUT+'.blend')
bpy.ops.export_scene.gltf(filepath='/home/user/work/'+('static' if OUT=='ninja' else OUT)+'.glb',export_format='GLB',export_animations=False,export_yup=True)
