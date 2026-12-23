// TOUCH=1 node tests/run.cjs tests/roam.cjs 844 390   fights all over the map: locking on, flying, rushing, slams, an AI who runs, and back to the world
module.exports=async({p,run,shot})=>{let bad=0;const ok=(n,v,m='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,m)},ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{__g.setMode(__g.explore);const e=__g.explore;__g.G.training.add(3000);__g.G.level=40;e.sky.hold(.3);e.crowd.calm(1e9);window.F=__g.G.duel.fight;window.C=e.crowd;window.ab=f=>({x:f.pos.x+e.base.x,y:f.pos.y+e.base.y,z:f.pos.z+e.base.z});window.goTo=(s,d=20,h=2)=>{e.flying=h>4;e.pos.set(s.x,0,s.z-d);e.pos.y=Math.max(0,e.world.floorAt(s.x,s.z-d))+h;e.vel.set(0,0,0);e.setLook(0,-.12)};goTo(C.spots.find(s=>!s.horde&&!s.crew&&s.n>6),60,14)});
for(let i=0;i<8;i++){await run(10);await p.waitForTimeout(30)}
ok('somebody can be locked',await p.locator('#lockon').isVisible()&&await ev(()=>!!C.target),await ev(()=>C.target&&C.target.name+' '+Math.round(C.target.far)));await shot('ro-world');
await p.tap('#lockon');await run(1);ok('the first press starts it at once',await ev(()=>F.free&&F.state==='fight'&&F.sky.on),await ev(()=>JSON.stringify([F.rival.pos.toArray().map(Math.round),F.sky.free.head(F.rival).kind])));await shot('ro-start');
const still=()=>ev(()=>{const R=F.sky.free;R.pilot0??=R.pilot;R.pilot=function(f,dt){if(!window.calm)return R.pilot0.call(R,f,dt);f.aim3?.set(0,0,0);f.boost=false;return{x:0,z:0}};window.calm=true;const h=F.sky.free.head(F.rival);h.kind='hunter';h.plan='x';h.left=1e9;F.hero.energy=1;F.hero.hp=F.hero.full||1000});await still();
// boost towards them, rush in, slam
const box=await p.locator('#air [data-k=fly]').innerText();ok('Boost is there',box==='Boost');const g0=await ev(()=>F.sky.free.gap);
await ev(()=>{__g.G.duel.held.add('boost')});await run(8);await shot('ro-boost');await ev(()=>{__g.G.duel.held.delete('boost')});ok('it closes in',await ev(()=>F.sky.free.gap)<g0,await ev(()=>F.sky.free.gap.toFixed(1)));
await ev(()=>{F.rival.pos.copy(F.hero.pos);F.rival.pos.z+=34;F.rival.pos.y+=40;F.hero.pos.y+=30;for(const f of[F.hero,F.rival])f.lift=f.pos.y});await run(2);await p.tap('#acts [data-k=attack]');await run(4);ok('rushes over',await ev(()=>!!F.hero.sprint||F.hero.combo>0));await shot('ro-rush');
let hit=false;for(let i=0;i<12&&!hit;i++){await still();await run(3);hit=await ev(()=>F.hero.combo>0)}ok('and hits',hit);await run(3);await shot('ro-melee');
await ev(()=>{F.rival.safe=0;F.hero.rest=0;F.hero.want=null;F.hero.n.play('Idle');F.rival.pos.copy(F.hero.pos);F.rival.pos.x+=1.2;F.rival.lift=F.rival.pos.y;F.hero.press('heavy')});let fl=null;for(let i=0;i<20&&!fl;i++){await run(1);fl=await ev(()=>F.sky.flight&&F.sky.flight.kind)}ok('Heavy sends them away',!!fl,fl);await ev(()=>{if(F.sky.flight)F.sky.flight.aiSave=99});await run(5);await shot('ro-slam');for(let i=0;i<40&&await ev(()=>!!F.sky.flight);i++)await run(2);await run(2);await shot('ro-crater');ok('down on the ground',await ev(()=>F.sky.free.height(F.rival)<1),await ev(()=>F.rival.n.current));
await run(70);ok("up again",await ev(()=>!F.rival.down),await ev(()=>[F.rival.n.current,F.rival.down,F.sky.free.height(F.rival).toFixed(1),F.rival.hover].join()));
// a special from far away
await ev(()=>{F.rival.pos.z+=50;F.hero.energy=1;F.hero.press('special')});await still();await run(26);await shot('ro-special');await run(60);
// it runs
await ev(()=>{window.calm=false;const f=F.sky.free,P=f.head(F.rival);f.go(P,'flee',5);P.low=false;P.fled=1;F.rival.hp=500});const g1=await ev(()=>F.sky.free.gap);await run(70);ok('the AI runs',await ev(()=>F.sky.free.gap)>g1+30,await ev(()=>F.sky.free.gap.toFixed(0)));await shot('ro-run');
// an ultimate needs level ground
await ev(()=>F.sky.grounding());ok('a rock comes up',await ev(()=>!F.sky.on&&Math.abs(F.hero.pos.y)<.1));await run(2);ok('and the flight goes on',await ev(()=>F.sky.on));
// let go, and in the world again
await ev(()=>{F.sky.free.head(F.rival).plan='x'});const was=await ev(()=>ab(F.hero));await p.tap('#lockon');await run(2);ok('let go',await ev(()=>!F.free&&!__g.G.duel.on&&!__g.explore.dueling));ok('in the same place',await ev(w=>Math.hypot(__g.explore.pos.x-w.x,__g.explore.pos.y-w.y,__g.explore.pos.z-w.z)<15,was));await run(10);await shot('ro-back');
// and won
await ev(()=>{C.calm(1e9);const e=__g.explore,f=C.folk.filter(f=>f.size===1&&!f.dead&&f.far<600).sort((a,b)=>a.far-b.far)[0];window.one=f;e.pos.set(f.at.x,f.at.y+6,f.at.z-18);e.setLook(0,0);e.vel.set(0,0,0)});await run(3);await ev(()=>C.duel1(one));await run(3);const xp=await ev(()=>__g.G.xp);await ev(()=>{const f=F.rival;f.safe=0;f.away=0;f.hp=1;f.take(F.hero,{dmg:90,react:'HurtA',freeze:0,heavy:true})});await run(20);await shot('ro-ko');for(let i=0;i<30&&await ev(()=>__g.G.duel.on);i++)await run(10);
ok('won without a menu',await ev(()=>!__g.G.duel.on&&!document.getElementById('menu').open),await p.locator('#wcard').innerText());ok('it counts',await ev(()=>__g.G.xp)>xp);await run(8);await shot('ro-won');ok('gone',await ev(()=>!C.folk.includes(one)));
console.log(bad?`${bad} failed`:'all ok')};
