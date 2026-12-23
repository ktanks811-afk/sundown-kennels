// TOUCH=1 node tests/run.cjs tests/beast-lock.cjs 844 390   the Beast button for a ninja whose race is not strong enough yet, the moment it opens, and a press in the middle of a throw
module.exports=async({p,run,shot,boot})=>{let bad=0;const ok=(n,v,m='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,m)},ev=(f,a)=>p.evaluate(f,a);
// a ninja of the grind: level 6, race level 6
await ev(()=>{__g.G.save=()=>{};localStorage.setItem('ninja-game-v1',JSON.stringify({level:101,power:'Storm',xp:2600,kin:{race:'volfen',points:{volfen:1900}},grind:{v:1}}))});await boot();
await ev(async()=>{const G=window.G=__g.G;window.X=G.explore;window.B=X.beast;__g.setMode(X);X.sky.hold(.3,0);X.pos.set(-900,X.world.heightAt(-900,900)+2,900);X.flying=false;X.vel.set(0,0,0)});await run(10);
console.log('level',await ev(()=>[G.training.level,G.kin.level,G.grind.open('awaken'),G.grind.open('beast')].join()));
for(let i=0;i<2;i++){await p.tap('#form');await run(150)}
const st=()=>ev(()=>({race:G.hero.form?.race,shown:!document.getElementById('beast').hidden,cls:document.getElementById('beast').className,at:document.getElementById('beast').dataset.at,on:B.on,card:document.getElementById('wcard').classList.contains('on')&&document.getElementById('wcard').innerText}));
let s=await st();ok('race form awake by its button',s.race==='volfen'&&s.shown,JSON.stringify(s));await run(120);
ok('it does not look ready',!/full/.test(s.cls)&&/closed/.test(s.cls)&&s.at==='15');await p.tap('#beast');await run(6);s=await st();ok('a press says why',!s.on&&/race level 15/i.test(s.card||''),JSON.stringify(s));await run(12);await shot('beast-locked');
await run(150);await ev(()=>{const k=G.kin.state;k.points.volfen=11000});await ev(async()=>{await (await import('./beasts.js')).loadBeast('volfen')});await run(3);s=await st();ok('open at race level 15',/full/.test(s.cls)&&!/closed/.test(s.cls),JSON.stringify(s)+await ev(()=>G.kin.level));
await ev(()=>X.ACT.cast());await run(2);await p.tap('#beast');await run(75);ok('a press in the middle of a throw still counts',(await st()).on);await shot('beast-opened');
console.log(bad?`${bad} failed`:'all ok')};
