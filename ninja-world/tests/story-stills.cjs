// EPS=1,2,3 TOUCH=1 node tests/run.cjs tests/story-stills.cjs 1120 520   takes the pictures of the episode screen (story/1.jpg ...) out of the scenes themselves
const PICK=[[2,'So small',0.55],[0,'Quiet',0.5],[0,'So I froze it',0.6],[0,'You break my stars',0.9],[0,'A thousand. Every',0.4],[2,'Everybody\u2019s a lot',0.5],[0,'No more morning',0.6],[0,'I was you',0.6],[4,'Hey. My star',0.7,1,8],[4,'',0,2,8]],path=require('path');
module.exports=async({p,run,boot})=>{for(const e of process.env.EPS.split(',').map(Number)){await run(2);const [k,text,m,end,ep=e]=PICK[e-1];
 await p.evaluate(e=>{const S=__g.G.story;for(let i=0;i<8;i++)S.state.done.add(i);S.play(e-1)},ep);await p.waitForFunction(()=>__g.G.story.scene,null,{timeout:60000});await p.waitForTimeout(600);
 if(k){await p.evaluate(([k,end])=>{const S=__g.G.story;S.run.k=k-1;S.run.ctx.end=end;S.scene.skip()},[k,end]);await p.waitForTimeout(700);}
 const got=await p.evaluate(([text,m])=>{const s=__g.G.story.scene;const is=()=>text?String(s.shot?.say?.[1]).startsWith(text):s.i>=7&&s.t>1.6;let g=0;while(!is()&&!s.over&&g++<4000)__g.step(1/30);while(text&&is()&&s.t<s.d*m)__g.step(1/30);__g.draw();__g.draw();document.getElementById('tale').style.visibility='hidden';return is()},[text,m]);
 await p.screenshot({path:path.join(__dirname,'..','story',(end?'end'+end:e)+'.jpg'),type:'jpeg',quality:80});console.log(e,got);await boot();}
};
