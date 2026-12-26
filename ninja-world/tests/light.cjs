// TOUCH=1 node tests/run.cjs tests/light.cjs 844 390   light, shadows, water and glow (light.js, lens.js). PART=1 checks, PART=2 pictures of the same spots (SITE=<older copy> TAG=old- for a before), ONLY=name,name for some of them
module.exports=async({p,run,shot})=>{let bad=0;const ok=(n,v,m='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,m)},ev=(f,a)=>p.evaluate(f,a),PART=+process.env.PART||0,only=process.env.ONLY?.split(',');
const bare=()=>ev(()=>{const c=__g.G.renderer.domElement;c.id||='land';const s=document.createElement('style');s.id='bare';s.textContent=`body *{visibility:hidden!important}#${c.id}{visibility:visible!important}`;document.head.append(s)});
if(PART!==1){await bare();
 const want=n=>!only||only.includes(n);
 if(want('dojo')){await run(90);await shot('light-dojo')}
 await ev(()=>{__g.setMode(__g.explore);window.X=__g.explore;window.W=X.world});await run(2);
 // name, x, z, height over ground or water, yaw, pitch, time of day, flying
 for(const[n,x,z,up,yaw,pitch,t,fly]of[['harbor',-4400,520,9,-2.4,-.12,.3,1],['shore',-4300,420,0,-2.0,-.1,.22,0],['forest',-3000,2000,0,.8,-.12,.3,0],['village',-2090,1250,0,-1.57,-.05,.45,0],['valley',-1500,-3000,160,.6,-.3,.12,1],['mesas',2600,650,60,1.2,-.25,.5,1],['night',-2180,1250,3,-1.57,-.05,.8,1],['bay',-350,4150,25,3.1,-.15,.4,1],['low',-4480,300,1.5,-2.2,-.06,.3,1],['shallow',-4395,460,1,-2.0,-.55,.3,1],['tower',-3900,-200,3,.4,-.1,.3,0],['plains',900,750,0,2.2,-.12,.3,0]]){if(!want(n))continue;
  await ev(([x,z,up,yaw,pitch,t,fly])=>{X.sky.hold(t);X.flying=!!fly;X.pos.set(x,Math.max(0,W.floorAt(x,z))+up,z);X.vel.set(0,0,0);X.setLook(yaw,pitch)},[x,z,up,yaw,pitch,t,fly]);await run(25);await ev(([x,z,up,fly])=>{if(fly){X.pos.set(x,Math.max(0,W.floorAt(x,z))+up,z);X.vel.set(0,0,0)}},[x,z,up,fly]);for(let i=0;i<3;i++)await run(1);await shot('light-'+n)}
 if(want('power')){await ev(()=>{X.sky.hold(.4);X.flying=false;X.pos.set(900,W.floorAt(900,750),750);X.setLook(2.2,-.05);const G=__g.G;G.hero.transform(120)});await run(75);await shot('light-power')}
}
if(PART!==2){
 const gl=[];p.on('console',m=>/GL_|WebGL|Shader/i.test(m.text())&&!/Performance/.test(m.text())&&gl.push(m.text().slice(0,200)));
 await ev(()=>{const G=__g.G;window.R=G.renderer;window.Lk=G.lens;window.mean=()=>{const g=R.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,b=new Uint8Array(w*h*4);__g.draw();g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);let s=0,n=0;for(let i=0;i<b.length;i+=404){s+=b[i]+b[i+1]+b[i+2];n+=3}return s/n}});
 const at=async(x,z,up,yaw,pitch,t=.3)=>{await ev(([x,z,up,yaw,pitch,t])=>{window.X=__g.explore;window.W=X.world;if(__g.mode!==X)__g.setMode(X);X.sky.hold(t);X.flying=up>0;X.pos.set(x,Math.max(0,W.floorAt(x,z))+up,z);X.vel.set(0,0,0);X.setLook(yaw,pitch);for(let i=0;i<8;i++)__g.step(1/30);__g.draw();__g.draw()},[x,z,up,yaw,pitch,t])};
 const three=await ev(()=>[2,1,0].map(q=>{Lk.quality=q;return mean()}));ok('the dojo is drawn with and without the lens',three.every(v=>v>40&&v<235)&&Math.abs(three[1]-three[2])<14,three.map(v=>v.toFixed(0)).join());
 await at(-4480,300,1.5,-2.2,-.06);const sea=await ev(()=>{const m=[2,1,0].map(q=>{Lk.quality=q;return mean()});Lk.quality=2;__g.draw();return{m,wet:W.wet,k:X.light.debug(),w:X.light.targets.mRT.width}});ok('the sea has its mirror',sea.wet&&sea.w>16,JSON.stringify(sea.k));ok('the world is drawn with and without the lens',sea.m.every(v=>v>40&&v<235)&&Math.max(...sea.m)-Math.min(...sea.m)<22,sea.m.map(v=>v.toFixed(0)).join());
 await at(-2090,1250,0,-1.57,-.05);ok('no mirror where there is no water',await ev(()=>!W.wet));ok('houses throw shadows',await ev(()=>X.light.debug().casters>20));
 // the sun side of the highest rock tower is bright, its far side dark until it falls
 const tw=await ev(()=>{const g=W.land.giants.filter(g=>/mesa/.test(g.n)).sort((a,b)=>b.tall-a.tall).find(g=>{const d=W.sunDir,l=Math.hypot(d.x,d.z),x=g.x-d.x/l*(g.r+30),z=g.z-d.z/l*(g.r+30);window.dark=[x,W.heightAt(x,z),z];X.light.cap(g,true);const free=X.light.shadeAt(...dark);X.light.cap(g,false);return free>.9}),a=X.light.shadeAt(...dark);X.light.cap(g,true);const b=X.light.shadeAt(...dark);X.light.cap(g,false);return[a,b,X.light.shadeAt(...dark)]});ok('a tower takes the sun away, a fallen one does not',tw[0]<.1&&tw[1]>.9&&tw[2]<.1,tw.join());
 const out=await ev(()=>{__g.setMode(__g.dojo);__g.step(1/30);__g.draw();const k=W.uniforms.lK.value;return[k.x,k.y,k.z,k.w,W.uniforms.origin.value.length()]});ok('nothing of the world is left in the dojo',out.every(v=>v===0),out.join());
 const lost=await ev(()=>{__g.setMode(X);__g.step(1/30);__g.draw();return R.getContext().getError()});ok('no errors from the graphics',!lost&&!gl.length,gl[0]||'');
}
console.log(bad?`${bad} failed`:'all ok')};
