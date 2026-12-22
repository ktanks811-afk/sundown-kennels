module.exports=async({p,run,shot})=>{
await run(20);await shot('a1');
console.log(await p.evaluate(()=>__g.explore.rings.map(r=>{const w=__g.explore.world,q=w.info.places.find(x=>x.id==r.id);return [r.name,r.id,r.level,Math.round(r.x),Math.round(r.y),Math.round(r.z),'d'+Math.round(Math.hypot(r.x-q.x,r.z-q.z)),'floor'+(w.floorAt(r.x,r.z)-r.y).toFixed(1)].join(' ')}).join('\n')));
await p.evaluate(()=>__g.setMode(__g.explore));await run(20);await shot('a2');
await p.evaluate(()=>__g.explore.visit(__g.explore.rings[0]));await run(8);await shot('a3');
await p.evaluate(()=>{const e=__g.explore,r=e.rings[0];e.pos.set(r.x,r.y+4,r.z+14);e.setLook(Math.PI,-.1)});await run(4);await shot('a4');
await p.evaluate(()=>{const e=__g.explore,r=e.rings[0];e.pos.set(r.x,r.y+1,r.z+7);});await run(3);await shot('a5');
await p.click('#begin');await run(30);await shot('a6');await run(40);
for(let i=0;i<5;i++){await p.evaluate(()=>{const f=__g.G.duel.fight;f.rival.pos.copy(f.hero.pos);f.rival.pos.z+=1.1;f.press('attack')});await run(8)}await shot('a7');
await p.evaluate(()=>{const f=__g.G.duel.fight;f.hero.energy=1;f.press('power')});await run(60);await p.evaluate(()=>{const f=__g.G.duel.fight;f.hero.energy=1;f.press('special')});await run(26);await shot('a8');
await p.evaluate(()=>{const f=__g.G.duel.fight;f.rival.hp=1;f.rival.energy=0;f.rival.safe=0});for(let i=0;i<40&&await p.evaluate(()=>__g.G.duel.fight.state=='fight');i++){await p.evaluate(()=>{const f=__g.G.duel.fight;f.hero.hp=1000;if(!f.rival.down){f.rival.pos.copy(f.hero.pos);f.rival.pos.z+=1.05;f.press('attack')}});await run(8)}
await run(200);await shot('a9');console.log(await p.evaluate(()=>[__g.G.duel.fight.state,document.getElementById('mt').textContent,document.getElementById('mp').textContent,[...__g.G.beaten]].join('|')));
if(await p.isVisible('#mercy'))await p.click('#mercy');await run(3);await p.click('#leave');await run(12);await shot('b1');console.log(await p.evaluate(()=>JSON.stringify({pos:__g.explore.pos.toArray(),cur:__g.G.hero.current,w:document.getElementById('where').innerText,calls:__g.G.renderer.info.render.calls})));
};
