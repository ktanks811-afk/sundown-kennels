// PART=1, 2 or 3: TOUCH=1 node tests/run.cjs tests/bout.cjs 844 390   strangers already in a fight: finding them, jumping in and taking on both, waiting for the winner, and the same on a server
module.exports=async({p,run,shot})=>{let bad=0;const ok=(n,v,m='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,m)},ev=(f,a)=>p.evaluate(f,a),slow=async n=>{for(let i=0;i<n;i+=6){await run(6);await p.waitForTimeout(25)}};
// the clock of the world goes by steps here, however slow the machine is
await ev(()=>{let t=Date.now();const go=__g.step;Date.now=()=>t;__g.step=dt=>{t+=dt*1000;go(dt)}});
await ev(()=>{__g.setMode(__g.explore);const e=__g.explore;e.sky.hold(.3);e.crowd.calm(1e9);window.C=e.crowd;window.X=e;window.F=__g.G.duel.fight;__g.G.training.add(3000);
 // a place whose fight has just begun, on dry open land
 window.find=async(from,to,T0=Date.now()/1000)=>{const {boutAt}=await import('./routine.js');for(let j=0;j<60;j++){const T=T0+(window.skipped||0);for(const s of C.spots){const b=boutAt(s.i,T);if(!s.horde&&!s.used&&b&&b.t>from&&b.t<to&&!X.camps.list.some(c=>Math.hypot(c.x-s.x,c.z-s.z)<120)){s.used=1;window.S=s;return s.i}}C.skip(3);window.skipped=(window.skipped||0)+3}};
 window.goTo=(s,d=18,h=3)=>{e.flying=h>4;e.pos.set(s.x,0,s.z-d);e.pos.y=Math.max(0,e.world.floorAt(s.x,s.z-d))+h;e.vel.set(0,0,0);e.setLook(0,-.12)}});
const win=async()=>{await ev(()=>{const f=F.rival;F.hero.hp=F.hero.full||1000;f.safe=0;f.away=0;f.hp=1;f.take(F.hero,{dmg:90,react:'HurtA',freeze:0,heavy:true})});await run(30);for(let i=0;i<40&&await ev(()=>__g.G.duel.on);i++)await run(8)};
const part=process.env.PART||'1';if(part==='1'){
await ev(()=>find(2,6));await ev(()=>goTo(S,17,2));await slow(60);
ok('two of them fight',await ev(()=>S.pair?.length===2&&S.pair.every(f=>f.here)&&C.bouts[0]===S),await ev(()=>S.pair.map(f=>f.name+' '+C.lifeOf(f).toFixed(2)+' '+f.clip).join()));
ok('the button says Jump in',await p.locator('#callout').innerText()==='Jump in');
let beam=0,sky=0;for(let i=0;i<26;i++){await slow(18);const [b,k]=await ev(()=>[!!S.pair[0].beam,S.pair[0].sky]);if(b&&!beam++){await run(20);await shot('bo-beam')}if(k&&!sky++)await shot('bo-sky');if(i===2)await shot('bo-trade')}ok('in the air and with beams',beam&&sky);
const life=await ev(()=>S.pair.map(f=>C.lifeOf(f)));ok('health goes down',life.every(v=>v<.95&&v>0),life.map(v=>v.toFixed(2)).join());
if(!await ev(()=>!!C.nearest?.bout)){await shot('bo-none');console.log('nobody near',await ev(()=>JSON.stringify([C.nearest?.name,__g.G.duel.on,[...document.querySelectorAll('dialog[open]')].map(d=>d.id),X.pos.toArray(),S.x,S.z,S.bout,S.broken,S.pair.map(f=>[f.name,f.role,f.here,f.far,f.sky])])))}
// jump in
await ev(()=>{window.one=C.nearest;window.two=one.bout.foe});await p.tap('#callout');await run(3);ok('in at once, against somebody already hurt',await ev(()=>__g.G.duel.on&&F.free&&F.rival.hp/(F.rival.full||1000)<.97),await ev(()=>(F.rival.hp/(F.rival.full||1000)).toFixed(2)));await run(20);await shot('bo-joined');
await win();ok('the first one is down, the second one wants a turn',await ev(()=>!C.folk.includes(one)&&two.role==='stalk'),await ev(()=>two.role));for(let i=0;i<50&&!await ev(()=>__g.G.duel.on);i++)await slow(6);ok('and comes',await ev(()=>C.fight?.L[0]===two&&__g.G.duel.on));await run(30);const coins=await ev(()=>__g.G.armory.coins);await win();console.log(await ev(()=>JSON.stringify([__g.G.duel.on,F.state,two.dead,two.bout.second,__g.G.armory.coins])),coins);ok('both beaten pays extra',await ev(()=>__g.G.armory.coins)>coins,await p.locator('#wcard').innerText());
}else if(part==='2'){
// wait for the winner
await ev(()=>{C.calm(1e9);return find(46,52)});await ev(()=>goTo(S,15,2));await slow(30);for(let i=0;i<60&&!await ev(()=>S.bout.t>S.bout.end+1);i++)await slow(15);const T=()=>ev(()=>S.bout.t-S.bout.end);await shot('bo-ko');
ok('one is down',await ev(()=>S.pair[1-S.bout.win].clip==='KnockOut'&&S.pair[S.bout.win].champ),await T());for(let i=0;i<20&&await T()<8;i++){await ev(()=>C.skip(1));await slow(6)}await shot('bo-winner');ok('only the winner is left',await ev(()=>S.folk.filter(f=>f.bout).length===1&&C.lifeOf(S.pair[S.bout.win])<.6),await ev(()=>C.lifeOf(S.pair[S.bout.win]).toFixed(2)));
ok('Fight the winner',await p.locator('#callout').innerText()==='Fight the winner',await ev(()=>JSON.stringify([C.nearest?.name,C.nearest?.role,!!C.nearest?.bout,C.nearest?.champ,C.nearest?.far,S.pair.map(f=>[f.name,f.role,f.far,f.champ,f.drop])])));await p.tap('#callout');await run(3);ok('hurt as they are',await ev(()=>F.rival.hp/(F.rival.full||1000)<.6));await win();ok('gone',await ev(()=>!S.folk.some(f=>f.bout)));
// the winner leaves, and the place is quiet
await ev(()=>{C.calm(1e9);return find(112,115)});await ev(()=>goTo(S,20,2));await slow(12);await ev(()=>C.skip(12));await slow(30);ok('over',await ev(()=>!S.pair||S.bout?.k!==undefined));
}else{
// on a server
await ev(()=>{window.sent=[];__g.G.online.shows.taken??=()=>false;C.server({now:()=>Date.now(),gone:[],send:m=>sent.push(m)});window.skipped=0;for(const s of C.spots)s.used=0;return find(0,30)});await ev(()=>goTo(S,17,2));await slow(40);
ok('the same on a server',await ev(()=>S.pair?.every(f=>f.here&&Number.isFinite(f.at.x+f.at.y)&&f.id<20000)),await ev(()=>S.pair?.map(f=>f.id).join()));await ev(()=>{window.one=S.pair[0];C.duel1(one)});await run(5);await win();ok('told to the others',await ev(()=>sent.some(m=>m.k==='out'&&m.ids[0]===one.id)),await ev(()=>JSON.stringify(sent)));
await ev(()=>C.server(null));await ev(()=>__g.explore.atlas());await run(2);await shot('bo-map')}
console.log(bad?`${bad} failed`:'all ok')};
