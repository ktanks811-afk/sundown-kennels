// TOUCH=1 node tests/run.cjs tools/lobby/shoot.cjs 1200 1200   takes the pictures that tools/lobby/wrap.py turns into what is seen around the lobby: Emberleaf Village from a lookout over its wall
// PART=0 to 3 takes a quarter of them, to run side by side; AT="distance,angle,height,time" moves the lookout; LOOK=1 takes one single view, to choose it
const fs = require('fs'), path = require('path');
module.exports = async ({ p }) => {
  const out = path.join(__dirname, '../../tests/out/lobby'); fs.mkdirSync(out, { recursive: true }); p.setDefaultTimeout(120000);
  await p.addStyleTag({ content: 'body *{visibility:hidden!important}#view{visibility:visible!important}' });
  await p.evaluate(async ([d, a, up, t]) => {
    const { gfx } = await import('./gfx.js'); gfx.choose(3); __g.setMode(__g.explore); const X = __g.explore, W = X.world, P = W.info.places.find(q => q.id === 'emberleaf'), c = X.camera, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, y = W.heightAt(P.x, P.z) + up;
    X.sky.hold(t); X.flying = true; X.pos.set(x, y, z); X.vel.set(0, 0, 0); for (let i = 0; i < 20; i++) X.step(1 / 30);
    // only the land and what is built on it
    for (const o of X.scene.children) if (o !== W.group && !o.isLight && o !== W.vapor) o.traverse(q => q.layers.set(9)); __g.G.stage.scene.traverse(q => { if (q.isMesh || q.isPoints || q.isSprite || q.isLine) q.layers.set(9); });
    for (const r of X.rings) r.beam?.layers.set(9); for (const s of X.places.scrolls) s.o.traverse(q => q.layers.set(9)); for (const q of X.camps.list) { q.smoke?.layers.set(9); }
    // seen from there, turned by yaw and pitch, 0 being the great tree
    const g = c.position.clone(); window.aim = (yaw, pitch, fov) => { const h = Math.atan2(P.x - x, P.z - z) - yaw; c.up.set(0, 1, 0); c.position.set(x, y, z); c.fov = fov; c.near = 1; c.lookAt(g.set(x + Math.sin(h) * Math.cos(pitch), y + Math.sin(pitch), z + Math.cos(h) * Math.cos(pitch))); c.updateProjectionMatrix(); c.updateMatrixWorld(); for (let i = 0; i < 3; i++) W.update(i ? 0 : 0.1, c); __g.draw(); __g.draw(); };
  }, (process.env.AT || '640,2.2,104,0.3').split(',').map(Number));
  const rad = Math.PI / 180; if (process.env.LOOK) { await p.evaluate(a => aim(...a), [0, 8 * rad, 60]); return p.screenshot({ path: path.join(out, 'look.png') }); }
  const from = await p.evaluate(() => __g.explore.camera.position.toArray()); console.log('from', from.map(v => Math.round(v)).join());
  for (let j = 0; j < 4; j++) for (let i = +(process.env.PART || 0); i < 12; i += process.env.PART ? 4 : 1) { await p.evaluate(a => aim(...a), [i * 30 * rad, (j * 29 - 44) * rad, 42]); await p.screenshot({ path: path.join(out, `${i}-${j}.png`) }); }
};
