// TOUCH=1 node tests/run.cjs tests/story-voice.cjs   real time: the recorded scene of episode 1 keeps up with its recording, the right mouth moves on every line, sound off and on again works, presses do not skip words
module.exports=async({p,run})=>{const ok=(n,v)=>console.log(v?'ok  ':'FAIL',n);await run(2);
 const loop=ms=>p.evaluate(ms=>new Promise(r=>{const t0=performance.now();let l=t0;const f=()=>{const t=performance.now();__g.step(Math.min(.05,(t-l)/1000));l=t;t-t0<ms?setTimeout(f,12):r()};f()}),ms);
 const at=()=>p.evaluate(async()=>{const {song}=await import('./song.js'),s=__g.G.story.scene;return s&&s.o.voice?{song:song.time,here:s.shot.from+s.t,i:s.i,say:document.querySelector('#talesay b').textContent,on:!document.getElementById('talesay').hidden}:null}),near=(a,d=.2)=>a?.song!=null&&Math.abs(a.song-a.here)<d;
 await p.evaluate(()=>{const S=__g.G.story;S.shelf();S.play(0)});await p.waitForFunction(()=>__g.G.story.scene,null,{timeout:60000});
 await loop(2600);let a=await at();ok(`with the recording: ${JSON.stringify(a)}`,near(a));
 const i=a.i;await p.evaluate(()=>{__g.G.story.press();__g.G.story.press();__g.G.story.press()});ok('presses do not skip words',(await at()).i===i);
 await loop(3000);a=await at();ok(`still with it: ${JSON.stringify(a)}`,near(a));
 await p.evaluate(()=>{__g.G.sound.muted=true});await loop(2500);a=await at();ok(`goes on without sound: ${JSON.stringify(a)}`,a.song===null&&a.here>7.4);
 await p.evaluate(()=>{__g.G.sound.muted=false});await loop(1500);a=await at();ok(`and finds its place again: ${JSON.stringify(a)}`,near(a,.3));
 // the rest without waiting for it: who speaks, and whose mouth is open
 await p.evaluate(()=>{__g.G.sound.muted=true;__g.step(1/30)});
 const bad=await p.evaluate(async()=>{const {pieces,faceOf}=await import('./story-cast.js'),{LINES}=await import('./book-trap.js'),s=__g.G.story.scene,most={},wrong=[];let n=0;while(!s.over&&n++<2400){__g.step(1/60);const L=s.line;for(const id in s.a){const N=s.a[id].n,F=faceOf(N),who=pieces(N).id;if(!F||who.startsWith('hybrid'))continue;if(L&&who===L[2]){if(!s.a[id].hidden)most[L[0]]=Math.max(most[L[0]]||0,F.k)}else if(F.k>.25&&s.t>.3)wrong.push(who+' '+(s.shot.from+s.t).toFixed(1))}}
  return{n,quiet:LINES.filter(l=>l[0]>12&&most[l[0]]!==undefined&&most[l[0]]<.35).map(l=>l[3]),wrong:wrong.length,first:wrong.slice(0,5),most:Object.keys(most).length}});
 ok(`mouths: ${JSON.stringify(bad)}`,!bad.quiet.length&&bad.wrong<40);
 await p.waitForFunction(()=>__g.G.duel.on,null,{timeout:8000});ok('then the fight',await p.evaluate(()=>__g.G.duel.foe?.task?.kind==='trap'||!!__g.G.duel.task));
};
