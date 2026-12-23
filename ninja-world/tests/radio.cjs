// TOUCH=1 node tests/run.cjs tests/radio.cjs 844 390   the radio of the open world: starts there, one tap for everything, goes on through fights, waits for the story and the home screen
module.exports=async({p,run,shot,boot})=>{let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'BAD ',n,x)},ev=(f,a)=>p.evaluate(f,a),touch=!!process.env.TOUCH,tap=s=>touch?p.tap(s):p.click(s);
// real time, so that the songs really play
const live=ms=>ev(ms=>new Promise(r=>{const t0=performance.now();let l=t0;const f=()=>{const t=performance.now();__g.step(Math.min(.05,(t-l)/1000));l=t;t-t0<ms?setTimeout(f,15):r()};f()}),ms);
const now=()=>ev(async()=>{const {song}=await import('./song.js'),R=__g.G.radio;return{on:R.on,play:R.playing,song:R.song,st:R.station,t:song.time,file:song.playing,muted:__g.G.sound.muted}});
await live(300);let a=await now();ok('silent at home, the loading song goes on',!a.play&&!a.file);
await ev(()=>{const e=__g.explore;__g.setMode(e);e.visit(e.hall)});await live(2500);a=await now();ok('starts in the world',a.play&&a.t>.3,JSON.stringify(a));await run(1);await shot('radio-world');
await tap('#radionext');await live(1500);let b=await now();ok('next',b.play&&b.song!==a.song&&b.t>.2,b.song);
await tap('#radiogo');await run(2);ok('opens',await ev(()=>document.getElementById('radio').open));await p.waitForTimeout(400);await shot('radio-open');
ok('fits',await ev(()=>{const r=document.getElementById('radio').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}));
await tap('#stations [data-id=love]');await live(1200);b=await now();ok('another station',b.st==='love'&&b.play&&['kobe','runnin','love','heart','wrongs','perfect','exotic'].includes(b.song),b.song);await shot('radio-love');
const first=b.song;await tap('#tracks [data-id=perfect]');await live(1200);b=await now();ok('a song from the list',b.song==='perfect'&&b.play);
await tap('#radioplay');await live(900);b=await now();ok('pause',!b.play&&!b.on);await live(900);ok('stays paused after a touch',!(await now()).file);
await tap('#radioplay');await live(1800);b=await now();ok('goes on where it was',b.play&&b.song==='perfect'&&b.t>1,b.t);
await tap('#radioout');ok('closes',await ev(()=>!document.getElementById('radio').open&&document.getElementById('shade').hidden));
// the end of a song
const seen=first==='perfect'?['perfect']:[first,'perfect'];while(seen.length<8){await ev(async()=>{(await import('./song.js')).song.seek(1e4)});await live(1100);seen.push((await now()).song)}ok('every song of the station before one comes back',new Set(seen.slice(0,7)).size===7&&seen[7]!==seen[6],seen.join(' '));
// a fight in the world
const c0=await now();await ev(()=>{document.body.classList.add('fighting')});await live(1200);b=await now();ok('goes on in a fight',b.play&&b.song===c0.song&&b.t>c0.t);await ev(()=>document.body.classList.remove('fighting'));
// the sound button
await tap('#wtop .mute');await live(1000);b=await now();ok('sound off',b.muted&&!b.play&&!b.file,JSON.stringify(b));ok('and the dial shows it',await ev(()=>!document.getElementById('dial').classList.contains('on')));
await tap('#wtop .mute');await live(1800);b=await now();ok('sound on: the radio is back',!b.muted&&b.play);
// home and back
await ev(()=>__g.setMode(__g.dojo));await live(900);ok('off at home',!(await now()).file);const c=await now();await ev(()=>__g.setMode(__g.explore));await live(1800);b=await now();ok('and on again',b.play&&b.song===c.song&&b.t>1);
// the story borrows the element
await ev(()=>__g.G.story.play(0));await p.waitForFunction(()=>{__g.step(1/30);return __g.G.story.scene},null,{timeout:60000});await live(1500);b=await now();ok('waits for the story',!b.play&&!/^songs/.test(b.file),b.file);await ev(()=>__g.G.story.stop());await live(3000);b=await now();ok('no radio on the home screen after it',!b.play);await ev(()=>__g.G.story.shut());
await ev(()=>__g.setMode(__g.explore));await live(1800);ok('back in the world, back on',(await now()).play);
// a controller
await ev(()=>{const e=__g.explore;e.visit(e.hall);const b=Array.from({length:17},()=>({pressed:false,value:0}));window.__p={connected:true,index:0,id:'pad',axes:[0,0,0,0],buttons:b};navigator.getGamepads=()=>[__p]});const btn=async i=>ev(i=>{__p.buttons[i]={pressed:true,value:1};__g.step(1/30);__g.step(1/30);__p.buttons[i]={pressed:false,value:0};__g.step(1/30)},i);
const s0=(await now()).song;await btn(13);await btn(13);ok('d-pad down: next song',(await now()).song!==s0);await ev(()=>{navigator.getGamepads=()=>[]});
// no connection
await ev(()=>{window.__f=HTMLMediaElement.prototype.load});await p.route('**/songs/**',r=>r.abort());await ev(()=>__g.G.radio.next());await live(12000);b=await now();ok('no connection: keeps trying quietly',b.on);await p.unroute('**/songs/**');await ev(()=>__g.G.radio.next());await live(1800);ok('and plays once it is back',(await now()).play);
// kept
await ev(()=>{__g.G.radio.toggle();__g.G.save()});const k=await now();await boot();await ev(()=>__g.setMode(__g.explore));await live(2000);b=await now();ok('stays off after a restart, same station',!b.on&&!b.play&&b.st===k.st,JSON.stringify(b));
console.log(bad?bad+' BAD':'all ok')};
