// TOUCH=1 node tests/run.cjs tests/story.cjs   plays the whole story from the first button to an ending, skipping the scenes and winning every fight by force.
//   WAY=1 or 2: which way every choice goes. FROM=4: starts at episode 4. SHOTS=1: pictures of every fight and result
module.exports=async({p,run,shot,boot})=>{
 const WAY=+(process.env.WAY||1),FROM=+(process.env.FROM||1),TO=+(process.env.TO||8),P=!!process.env.SHOTS,ok=(n,v)=>{console.log(v?'ok':'FAIL',n);};
 const until=(f,a,t=60000)=>p.waitForFunction(f,a,{timeout:t,polling:60}),rest=ms=>p.waitForTimeout(ms),S=()=>p.evaluate(()=>{const S=__g.G.story,d=G=>__g.G.duel;return{where:S.where,run:S.run&&[S.run.i,S.run.k],scene:!!S.scene,duel:__g.G.duel.on,mode:__g.mode===__g.dojo?'dojo':'world',done:[...S.state.done],ends:[...S.state.ends],kept:S.state.kept,path:__g.G.kin.path,light:__g.G.kin.state.light,dark:__g.G.kin.state.dark,titan:__g.explore.titans.on}});
 await run(3);await p.evaluate(f=>{const S=__g.G.story;S.book='starless';for(let i=0;i<f-1;i++)S.state.done.add(i)},FROM);
 const tap=async s=>{const b=await p.locator(s).boundingBox();if(!b)throw Error('no '+s);await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await rest(60);};
 await tap('#hstory');await rest(500);await p.evaluate(()=>{const S=__g.G.story;S.book='starless';S.open()});ok('episode screen',(await S()).where==='saga');await rest(450);await tap('#sagaplay');
 const before=await p.evaluate(()=>__g.explore.state().pos);
 for(let e=FROM-1;e<TO;e++){
  let steps=0;for(;;){
   await until(e=>{const S=__g.G.story;return document.getElementById('talewon').classList.contains('on')||S.scene&&!S.scene.over||__g.G.duel.on&&__g.G.duel.fight.state==='ready'||__g.explore.titans.on},e);const s=await S();
   if(await p.evaluate(()=>document.getElementById('talewon').classList.contains('on')))break;if(++steps>14)throw Error('stuck '+JSON.stringify(s));
   if(s.titan){await run(20);if(P){await rest(600);await shot('fight'+(e+1)+'t');};await p.evaluate(()=>{const T=__g.explore.titans;for(let i=0;i<200&&T.raw.state==='wake';i++)__g.step(1/30);T.pay?.(0);const q=T.raw;q.phase=2;q.hp=0.001});await p.evaluate(()=>{const T=__g.explore.titans,q=T.raw;window.__die?.();return Object.keys(q)});
    ok('titan awake '+(await p.evaluate(()=>__g.explore.titans.raw.state)),true);await p.evaluate(()=>{const T=__g.explore.titans,h=T.raw.h;h.done++;h.when=Date.now();T.over();for(let i=0;i<30;i++)__g.step(1/30)});await rest(500);continue;}
   if(s.duel){await run(60);if(P){await rest(600);await shot('fight'+(e+1)+'_'+s.run[1]);};
    if(e===1&&!global.lost){global.lost=1;await p.evaluate(()=>{const f=__g.G.duel.fight,h=f.hero;h.hp=0;h.dead=true;h.n.play('KnockOut');f.knockout(h);for(let i=0;i<400&&!document.getElementById('menu').open;i++)__g.step(1/30)});ok('losing asks to fight again',await p.evaluate(()=>document.getElementById('menu').open&&document.getElementById('begin').textContent==='Fight again'));await rest(500);await tap('#begin');await run(60);ok('the fight begins again '+(await p.evaluate(()=>{const f=__g.G.duel.fight;return [f.state,f.hero.hp,f.hero.dead,f.gang.left]})),(await S()).duel);}
    if(e===2&&!global.left){global.left=1;await tap('#quit');await until(()=>__g.G.story.where==='saga');await run(2);const q=await S();ok('leaving goes back to the episodes',q.mode==='dojo'&&!q.run&&!q.duel);await rest(400);await tap('#sagaplay');continue;}
    const broke=await p.evaluate(()=>{const D=__g.G.duel,f=D.fight;for(let i=0;i<60&&f.state!=='fight';i++)__g.step(1/30);if(D.foe.breakAt){f.rival.hp=300;__g.step(1/30);return true;}for(let k=0;k<12&&f.state==='fight';k++){const r=f.gang?.living[0]||f.rival;f.hero.hp=f.hero.full||1000;r.hp=0;r.dead=true;r.n.play('KnockOut');if(!f.gang||!f.gang.fell(r))f.knockout(r);for(let i=0;i<70;i++)__g.step(1/30);}for(let i=0;i<500&&f.state==='over'&&!f.told;i++)__g.step(1/30);return false;});if(!broke&&!(await p.evaluate(()=>__g.G.duel.fight.told)))ok('won '+(await p.evaluate(()=>{const f=__g.G.duel.fight;return f.state+f.clock+' '+f.gang?.left})),false);
    if(P)await shot('won'+(e+1)+'_'+s.run[1]);
    if((await S()).where==='tale'){ok('the last choice is asked',true);if(P)await shot('decide');await rest(450);await tap('#talepick .w'+WAY);}
    if(await p.evaluate(()=>!!__g.G.duel.fight.feast)){ok('he is devoured',true);await p.evaluate(()=>{for(let i=0;i<500&&__g.G.duel.fight.feast;i++)__g.step(1/30)});}
    await until(()=>!__g.G.duel.on,null,8000).catch(async e=>{console.log(await p.evaluate(()=>{const D=__g.G.duel,f=D.fight;return JSON.stringify({st:f.state,told:f.told,win:f.winner===f.hero,menu:document.getElementById('menu').open,mt:document.getElementById('mt').textContent,clock:f.clock})}));throw e});continue;}
   await run(4);await tap('#taleskip');if((await S()).where==='tale'&&!(await p.evaluate(()=>document.getElementById('talepick').hidden))){if(P){await rest(600);await shot('pick'+(e+1));};await rest(450);await tap('#talepick .w'+WAY);await run(2);if((await S()).scene)await tap('#taleskip');}
   await until(k=>{const S=__g.G.story;return !S.run||S.run.k!==k||document.getElementById('talewon').classList.contains('on')},s.run[1],8000);
  }
  await rest(700);await run(3);if(P)await shot('result'+(e+1));const q=await S();ok(`episode ${e+1} done, light ${q.light} dark ${q.dark}`,q.done.includes(e));await tap('#talewon .go');
 }
 if(TO<8)return;await until(()=>__g.G.story.where==='saga');await run(3);await rest(400);const q=await S();ok('home again with ending '+q.ends,q.mode==='dojo'&&!q.run&&q.ends.includes(WAY));if(P)await shot('sagaend');
 const now=await p.evaluate(()=>[__g.explore.state().pos,__g.explore.world.uniforms.stars.value,__g.G.rival.object.scale.x,!!__g.explore.playing]);ok('the world is as it was',JSON.stringify(now[0])===JSON.stringify(before)&&now[1]===1&&!now[3]);
 const code=await p.evaluate(()=>{__g.G.save();return JSON.parse(localStorage.getItem('ninja-game-v1')).story});ok('saved '+JSON.stringify(code),code.done.length===8);await boot();ok('still there after a restart',await p.evaluate(()=>{const S=__g.G.story;S.book='starless';return S.state.done.size===8}));
};
