// TOUCH=1 node tests/run.cjs tests/story-song.cjs   real time: the opening starts at its place in the song, stays with it, can be seen again later, and the controller works in the story
module.exports=async({p,run})=>{const ok=(n,v)=>console.log(v?'ok':'FAIL',n);await run(2);
 const loop=ms=>p.evaluate(ms=>new Promise(r=>{const t0=performance.now();let l=t0;const f=()=>{const t=performance.now();__g.step(Math.min(.05,(t-l)/1000));l=t;t-t0<ms?setTimeout(f,12):r()};f()}),ms);
 const at=()=>p.evaluate(async()=>{const {song}=await import('./song.js'),{OPENING}=await import('./story-script.js'),s=__g.G.story.scene;if(!s)return null;let q=0;for(let i=0;i<s.i;i++)q+=s.shots[i].d;return [song.time,OPENING.from+q+s.t,s.i]});
 await p.evaluate(()=>{const S=__g.G.story;S.book='starless';S.play(0)});await p.waitForFunction(()=>__g.G.story.scene,null,{timeout:60000});
 for(const ms of [3000,5000]){await loop(ms);const a=await at();ok(`with the song: ${a.map(v=>v?.toFixed?.(2))}`,a[0]!=null&&Math.abs(a[0]-a[1])<.25);}
 // a controller
 await p.evaluate(()=>{const b=Array.from({length:17},()=>({pressed:false,value:0}));window.__p={connected:true,index:0,id:'pad',axes:[0,0,0,0],buttons:b};navigator.getGamepads=()=>[__p]});
 const tap=async i=>{await p.evaluate(i=>{__p.buttons[i]={pressed:true,value:1};__g.step(1/30);__g.step(1/30);__p.buttons[i]={pressed:false,value:0};__g.step(1/30)},i);};
 await tap(1);await p.waitForTimeout(500);await p.waitForFunction(()=>__g.G.story.run?.i===0&&!__g.G.story.run.op&&__g.G.story.scene,null,{timeout:20000});ok('B skips the opening, then episode 1',true);ok('the song has ended',(await p.evaluate(async()=>(await import('./song.js')).song.time))===null);
 await run(30);const i=await p.evaluate(()=>__g.G.story.scene.i);await tap(0);await tap(0);ok('A goes on',await p.evaluate(i=>__g.G.story.scene.i>i,i));await tap(9);await p.waitForFunction(()=>__g.G.duel.on,null,{timeout:8000});ok('Start skips to the fight',true);
 await run(60);await tap(9);ok('Start pauses',await p.evaluate(()=>document.getElementById('menu').open));await p.evaluate(()=>document.getElementById('leave').click());await p.waitForFunction(()=>__g.G.story.where==='saga',null,{timeout:8000});ok('back at the episodes',true);
 await p.evaluate(()=>__g.G.story.state.done.add(0));await p.click('#sagaop');await p.waitForFunction(()=>__g.G.story.scene,null,{timeout:20000});await loop(2500);const b=await at();ok(`the opening again, with the song: ${b.map(v=>v?.toFixed?.(2))}`,b[0]!=null&&Math.abs(b[0]-b[1])<.3);
 await p.evaluate(()=>__g.G.story.skip());await p.waitForTimeout(1500);await p.waitForFunction(()=>__g.G.story.where==='saga');ok('and back',await p.evaluate(()=>__g.mode===__g.dojo));
 await run(2);await tap(13);await tap(1);await p.waitForTimeout(100);await run(2);await tap(1); // after a touch the first press only shows the marker
 ok('B closes the episodes',await p.evaluate(()=>!__g.G.story.where));
};
