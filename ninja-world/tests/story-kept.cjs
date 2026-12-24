// node tests/run.cjs tests/story-kept.cjs   what players did in the stories that are no longer shown stays in their saves
module.exports=async({p,run,boot})=>{const ok=(n,v,m='')=>console.log(v?'ok  ':'FAIL',n,m);
 const old={done:[0,1,2,3,4,5,6,7],kept:{2:1,4:2},ends:[1],more:{lions:[0,1],runnin:[0],house:[]},songs:{'lions.0.scene':'uh'},shelf:true};
 await p.evaluate(s=>{__g.G.save=()=>{};const k='ninja-game-v1',d=JSON.parse(localStorage.getItem(k));d.story=s;localStorage.setItem(k,JSON.stringify(d))},old);await boot();await run(3);
 const r=await p.evaluate(()=>{const G=__g.G,b=G.story.told,n=document.getElementById('hstory').classList.contains('new');G.story.shelf();const one=document.getElementById('saga').textContent;G.story.shut();G.save();return{told:b,badge:n,one,kept:JSON.parse(localStorage.getItem('ninja-game-v1')).story}});
 ok('only the new episodes are counted',r.told.join()==='0,3',r.told.join());ok('the Story button says there is something new',r.badge);ok('the screen',/Trap Alchemy.*Half human.*Play/.test(r.one),r.one);
 for(const k of ['done','kept','ends','songs'])ok(`${k} is kept`,JSON.stringify(r.kept[k])===JSON.stringify(old[k]),JSON.stringify(r.kept[k]));for(const b of ['lions','runnin'])ok(`${b} is kept`,JSON.stringify(r.kept.more[b])===JSON.stringify(old.more[b]));
};
