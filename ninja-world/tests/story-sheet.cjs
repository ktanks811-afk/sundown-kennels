// BOOK=lions EP=3 K=0 PATHWAY=2 KEPT=2 node tests/run.cjs tests/story-sheet.cjs   pictures of every shot of one scene of an episode, to look the story through
//   FROM and TO: only these shots
//   BOOK: which story, trap when left out. EP: from 1, or 0 for the opening. K: the step, or "all" for every scene of the episode
module.exports=async({p,run,shot})=>{
 const BOOK=process.env.BOOK||'trap',EP=+process.env.EP,ALL=process.env.K==='all',W=+(process.env.PATHWAY||0),kept=+(process.env.KEPT||0),N=process.env.N||'',FROM=+(process.env.FROM||0),TO=+(process.env.TO||999);await run(3);
 await p.evaluate(([e,w,k,b])=>{const G=__g.G,S=G.story;G.sound.muted=true;S.book=b;for(let i=0;i<S.book.eps.length;i++)S.state.done.add(i);if(w){G.kin.state[w===1?'light':'dark']=9;}if(k)for(const i of [2,4,6])S.state.kept[i]=k;if(e)S.play(e-1);else{S.state.done.clear();S.play(0)}},[EP,W,kept,BOOK]);
 await p.waitForFunction(()=>__g.G.story.scene||__g.G.story.racing,null,{timeout:60000});await p.waitForTimeout(500);
 const steps=ALL?await p.evaluate(()=>__g.G.story.run.E.steps.map((s,i)=>s.scene||s.fork?i:-1).filter(i=>i>=0)):[+(process.env.K||0)];
 const at=()=>p.evaluate(()=>{const s=__g.G.story.scene;return s&&!s.over?{i:s.i,t:s.t,d:s.d,at:(s.shot.at||[]).length||!!s.shot.solid,c:!!s.shot.choice,n:s.shots.length}:null});
 for(const K of steps){let n=0;
  if(K||ALL){await p.evaluate(([k,w])=>{const S=__g.G.story;S.run.ctx.end=w||1;if(S.run.k!==k||!S.scene)S.jump(k)},[K,W]);await p.waitForTimeout(700);}
  for(let q=0;q<120;q++){const s=await at();if(!s||s.i>TO)break;const marks=s.i<FROM?[]:s.at?[0.3,0.62,0.95]:[0.7];
   for(const m of marks){await p.evaluate(([i,t])=>{const s=__g.G.story.scene;let g=0;while(s.i===i&&s.t<t&&g++<900)__g.step(1/30);__g.draw();__g.draw()},[s.i,s.d*m]);await shot(`s${BOOK==='starless'?'':BOOK}${EP}${K}${N}_${String(n++).padStart(3,'0')}`);}
   if(s.i===s.n-1&&ALL)break;
   if(await p.evaluate(()=>!!__g.G.story.scene.shot.trace&&(__g.G.story.scene.bag.rune.finish(),true)))await shot(`s${BOOK==='starless'?'':BOOK}${EP}${K}${N}_${String(n++).padStart(3,'0')}`);
   if(s.c){await p.evaluate(w=>document.querySelector(`#talepick .w${w}`).click(),W||1);}
   else await p.evaluate(i=>{const s=__g.G.story.scene;let g=0;while(__g.G.story.scene===s&&!s.over&&s.i===i&&g++<900)__g.step(1/30)},s.i);}
  console.log(BOOK,'EP',EP,'step',K,n,'pictures');}
};
