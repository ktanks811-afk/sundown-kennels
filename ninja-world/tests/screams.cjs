// TOUCH=1 node tests/run.cjs tests/screams.cjs 844 390   the yell while powering up: builds with every stage, differs by fighter, race and form, always ends. WAV=folder writes them out
const fs=require('fs');
module.exports=async({p,run})=>{let bad=0;const ok=(n,v,m='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,m)},ev=(f,a)=>p.evaluate(f,a);
await run(3);await ev(async()=>{const G=__g.G,S=G.sound;S.unlock();await S.loaded;window.G=G;window.calls=[];window.Sound=(await import('./ninja-sound.js')).Sound;window.VO=await import('./scream.js');window.RF=await import('./races.js');window.NF=await import('./ninja-forms.js');
// a whole power up without a clock: every stage at its time
window.film=async(form,name,player,list=[['gather',0],['strain',.8],['burst',1.9],['finish',2.3],['done',3.0]])=>{const c=new OfflineAudioContext(1,48000*5,48000),s=new Sound(c);await s.loaded;const who={voice:name};for(const [st,t] of list){const go=()=>s.yell(who,st,form,player);t?c.suspend(t).then(()=>{go();c.resume()}):go()}const d=(await c.startRendering()).getChannelData(0);clearTimeout([...s.yells.values()][0]?.end);
const lv=(a,b)=>{let e=0;for(let i=a*48000|0;i<b*48000;i++)e+=d[i]**2;return +(10*Math.log10(e/((b-a)*48000)+1e-12)).toFixed(1)};let top=0,z=0;for(const x of d)top=Math.max(top,Math.abs(x));for(let i=96001;i<110000;i++)if(d[i]*d[i-1]<0)z++;return{d,lv:[lv(.4,.8),lv(1.4,1.9),lv(1.95,2.3),lv(4.4,5)],top:+top.toFixed(2),z}}});
ok('the voices are there',await ev(()=>!!G.sound.takes));
const race=await ev(()=>RF.RACES.map(r=>r.id)),forms=[['plain',null,1],['Ember 1','e1'],['top form','e300'],...race.map(r=>[r,r])];const S0={};
for(const [n,k] of forms){const r=await ev(async k=>{const form=!k?null:k==='e1'?NF.FORMS[0]:k==='e300'?NF.FORMS[299]:{race:k,rank:20,name:k};const x=await film(form,'',true);const s=[];for(let i=0;i<x.d.length;i+=1)s.push(Math.round(x.d[i]*32767));return{...x,d:s,v:VO.voiceOf({},form,true)}},k);S0[n]=r;
if(process.env.WAV){const b=Buffer.from(Int16Array.from(r.d).buffer);fs.writeFileSync(`${process.env.WAV}/y-${n.replace(' ','')}.s16`,b)}
ok(n,r.lv[0]<r.lv[1]&&r.lv[1]<r.lv[2]+1&&r.lv[2]>-22&&r.lv[2]<-12&&r.lv[3]<-45&&r.top<1,JSON.stringify([r.lv,r.top,r.z,r.v.take,+r.v.pitch.toFixed(2)]))}
ok('ten races, ten voices',await ev(()=>new Set(RF.RACES.map(r=>JSON.stringify(VO.voiceOf({},{race:r.id,rank:20,name:'x'},true)))).size===10));
ok('rivals have voices of their own',await ev(()=>new Set(['Kaji','Mizuo','Raiden','Yuki','Goro','Sora'].map(voice=>JSON.stringify(VO.voiceOf({voice},null,false)))).size>=4));
ok('every voice has its take',await ev(()=>VO.PLAYER.take in VO.VOICES));
// in the real game: a fight, holding energy, a form, leaving in the middle
await ev(()=>{const Q=G.sound,y=Q.yell.bind(Q);Q.yell=(w,s,f,p)=>{calls.push([s,!!p]);return y(w,s,f,p)};const D=G.duel;document.querySelectorAll('dialog[open]').forEach(d=>d.close());D.versus({name:'Kaji',difficulty:0,worth:[0,0,0],purse:[0,0,0],weapon:'katana',look:'canyon',onLeave(){}});D.fight.think=()=>({move:G.hero.object.position.clone().set(0,0,0),guard:false,charge:false})});await run(75);
await ev(()=>{const f=G.duel.fight;f.hero.energy=1;f.press('power')});await run(150);const c=await ev(()=>calls.map(x=>x.join()));ok('powering up in a fight',['gather,true','strain,true','burst,true'].every(x=>c.includes(x)),[...new Set(c)].join(' '));ok('it is over afterwards',await ev(()=>G.sound.yells.size===0));
await ev(()=>{calls.length=0;const f=G.duel.fight;f.rival.n.play('Idle');f.rival.energy=1;f.rival.press('power')});await run(20);ok('a rival yells too',await ev(()=>calls.some(x=>x[0]==='gather'&&!x[1])&&G.sound.yells.size===1));
await ev(()=>G.duel.leave());ok('leaving in the middle ends it',await ev(()=>G.sound.yells.size===0));
ok('no voices, no trouble',await ev(()=>{const S=G.sound,t=S.takes;S.takes=null;const r=S.yell({},'gather');S.takes=t;return r===false}));
console.log(bad?`${bad} failed`:'all ok')};
