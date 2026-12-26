"""Gives the bare skin of the two built-in fighters (ninja.glb, rival.glb) the muscles and hands of flesh.py. Points only move by millimetres; triangles, weights and pictures stay.
   python3 remould.py            running it twice does nothing more"""
import sys; sys.dont_write_bytecode=True
import os, json, struct, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import parts as P, flesh as F
here=os.path.dirname(os.path.abspath(__file__))
def grad(f,v,e=.0012): return np.stack([f(v+e*np.eye(3)[k])-f(v-e*np.eye(3)[k]) for k in range(3)],-1)/(2*e)
unit=lambda g:g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
for name in('ninja.glb','rival.glb'):
    p=os.path.join(here,'../..',name); d=bytearray(open(p,'rb').read()); n=struct.unpack('<I',d[12:16])[0]; js=json.loads(d[20:20+n]); base=28+n
    if js['asset'].get('extras',{}).get('remoulded'): print(name,'is done already'); continue
    m=next(m for m in js['meshes'] if m['name']=='NinjaBody')['primitives'][0]['attributes']
    def view(k):
        a=js['accessors'][m[k]]; b=js['bufferViews'][a['bufferView']]; assert a['componentType']==5126,k; st=b.get('byteStride',12)
        return np.ndarray((a['count'],3),np.float32,d,base+b.get('byteOffset',0)+a.get('byteOffset',0),(st,4))
    pos,nor=view('POSITION'),view('NORMAL'); z=lambda a:np.stack([a[:,0],-a[:,2],a[:,1]],1).astype(float); y=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1).astype(np.float32)
    v,k=z(pos),z(nor); move=np.zeros(len(v)); done=np.zeros(len(v),bool)
    for old,new,lim in((P.body,F.body,.0022),(P.hands,F.hands,.0022)):
        near=(np.abs(old(v))<lim)&~done; i=np.nonzero(near)[0]; i=i[(unit(grad(old,v[i]))*k[i]).sum(1)>.8]; w=v[i].copy()
        for _ in range(6): g=grad(new,w); w-=np.clip(new(w),-.003,.003)[:,None]*g/np.maximum((g*g).sum(1,keepdims=True),.25)
        h=w-v[i]; s=np.linalg.norm(h,axis=1); out=np.maximum((h*k[i]).sum(1),0); h-=out[:,None]*k[i]          # never outwards: straps and trims lie close
        u=P.arm(v[i])[:,0]; keep=(1-P.sstep(P.UA+P.FA-.05,P.UA+P.FA-.02,u)) if old is P.body else P.sstep(P.UA+P.FA+.01,P.UA+P.FA+.04,u)      # the wrist stays: arm and hand meet there
        f=np.minimum(1,.004/np.maximum(s,1e-9))*keep; move[i]=s*f; done[i]=True; q=k[i]; v[i]+=h*f[:,None]; k[i]=unit(q+(unit(grad(new,w))-q)*keep[:,None])
    pos[:],nor[:]=y(v),y(k); a=js['accessors'][m['POSITION']]; a['min'],a['max']=pos.min(0).tolist(),pos.max(0).tolist(); js['asset'].setdefault('extras',{})['remoulded']=1
    j=json.dumps(js,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); body=bytes(d[base:]); L=struct.unpack('<I',d[20+n:24+n])[0]
    open(p,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(body))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',L,b'BIN\0')+body); print(name,done.sum(),'of',len(v),'points, furthest',round(move.max()*1000,1),'mm')
