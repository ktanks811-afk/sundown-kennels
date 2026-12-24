// EPS=1,2,lions3,houseend TOUCH=1 node tests/run.cjs tests/story-stills.cjs 1120 520   takes the pictures of the story screens (story/1.jpg, story/lions3.jpg ...) out of the scenes themselves
//   [episode, step, words of the shot, or its number, how far into the shot, which ending]
const PICK={trap1:[1,0,22,0.85],trapcover:[1,0,19,0.7],trap2:[2,0,20,0.75],trap3:[3,0,22,0.7],trapend:[3,2,4,0.62],
 1:[1,2,'So small',0.55],2:[2,0,'Quiet',0.5],3:[3,0,'So I froze it',0.6],4:[4,0,'You break my stars',0.9],5:[5,0,'A thousand. Every',0.4],6:[6,2,'Everybody\u2019s a lot',0.5],7:[7,0,'No more morning',0.6],8:[8,0,'I was you',0.6],end1:[8,4,'Hey. My star',0.7,1],end2:[8,4,7,0.6,2],
 lions1:[1,2,0,0.9],lions2:[2,0,'Then you\u2019re locked',0.35],lions3:[3,0,'Fourteen years',0.3],lions4:[4,0,'Do you know why',0.5],lionsend:[4,2,'You all paid',0.6],lionscover:[4,0,'I\u2019m here for the belt',0.35],
 runnin1:[1,0,'That parcel was',0.7],runnin2:[2,0,3,0.8],runnin3:[3,0,'A letter nobody',0.6],runnin4:[4,1,'If you open it',0.6],runninend:[4,3,'The address was',0.6],runnincover:[3,2,'It\u2019s got my',0.5],
 house1:[1,0,'I\u2019ve got a house',0.6],house2:[2,0,'You had a commander',0.6],house3:[3,2,5,0.8],house4:[4,0,0,0.7],houseend:[4,4,'Set the table',0.7],housecover:[4,2,'You should have',0.3]},path=require('path');
module.exports=async({p,run,boot})=>{for(const e of process.env.EPS.split(',')){await run(2);const [ep,k,what,m,end]=PICK[e],book=/^[a-z]+(?=\d|end$|cover$)/.exec(e)?.[0].replace(/^end$/,'')||'starless';
 await p.evaluate(([ep,k,end,b])=>{const S=__g.G.story;__g.G.sound.muted=true;S.book=b;for(let i=0;i<S.book.eps.length;i++)S.state.done.add(i);S.play(ep-1)},[ep,k,end,book]);await p.waitForFunction(()=>__g.G.story.scene||__g.G.story.racing,null,{timeout:60000});await p.waitForTimeout(600);
 if(k){await p.evaluate(([k,end])=>{const S=__g.G.story;S.run.ctx.end=end||1;S.jump(k)},[k,end]);await p.waitForTimeout(700);}
 const got=await p.evaluate(([what,m])=>{const s=__g.G.story.scene,is=()=>typeof what==='number'?s.i===what:String(s.shot?.say?.[1]).startsWith(what);let g=0;while(!is()&&!s.over&&g++<4000)__g.step(1/30);while(is()&&s.t<s.d*m)__g.step(1/30);__g.draw();__g.draw();document.getElementById('tale').style.visibility='hidden';document.getElementById('tune').style.visibility='hidden';return is()},[what,m]);
 await p.screenshot({path:path.join(__dirname,'..','story',e+'.jpg'),type:'jpeg',quality:80});console.log(e,got);await boot();}
};
