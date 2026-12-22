// EP=3 K=0 PATHWAY=2 KEPT=2 node tests/run.cjs tests/story-sheet.cjs   pictures of every shot of one scene of an episode (EP 1 to 8, or 0 for the opening; K: the step), to look the story through
module.exports=async({p,run,shot})=>{
 const EP=+process.env.EP,K=+(process.env.K||0),W=+(process.env.PATHWAY||0),kept=+(process.env.KEPT||0),N=process.env.N||'';await run(3);
 await p.evaluate(([e,w,k])=>{const G=__g.G,S=G.story;for(let i=0;i<8;i++)S.state.done.add(i);if(w){G.kin.state[w===1?'light':'dark']=9;}if(k)for(const i of [2,4,6])S.state.kept[i]=k;if(e)S.play(e-1);else{S.state.done.clear();S.play(0)}},[EP,W,kept]);
 await p.waitForFunction(()=>__g.G.story.scene,null,{timeout:60000});await p.waitForTimeout(500);
 if(K){await p.evaluate(([k,w])=>{const S=__g.G.story;S.run.k=k-1;S.run.ctx.end=w||1;S.scene.skip()},[K,W]);await p.waitForTimeout(700);}
 const at=()=>p.evaluate(()=>{const s=__g.G.story.scene;return s&&!s.over?{i:s.i,t:s.t,d:s.d,at:(s.shot.at||[]).length||!!s.shot.solid,c:!!s.shot.choice,n:s.shots.length}:null});let n=0;
 for(let q=0;q<120;q++){const s=await at();if(!s)break;const marks=s.at?[0.3,0.62,0.95]:[0.7];
  for(const m of marks){await p.evaluate(([i,t])=>{const s=__g.G.story.scene;let g=0;while(s.i===i&&s.t<t&&g++<900)__g.step(1/30);__g.draw();__g.draw()},[s.i,s.d*m]);await shot(`s${EP}${K}${N}_${String(n++).padStart(3,'0')}`);}
  if(s.c){await p.evaluate(w=>document.querySelector(`#talepick .w${w}`).click(),W||1);}
  else await p.evaluate(i=>{const s=__g.G.story.scene;let g=0;while(__g.G.story.scene===s&&!s.over&&s.i===i&&g++<900)__g.step(1/30)},s.i);}
 console.log('EP',EP,'step',K,n,'pictures');
};
