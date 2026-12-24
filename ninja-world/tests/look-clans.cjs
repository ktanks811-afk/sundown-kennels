// node tests/run.cjs tests/look-clans.cjs 844 390    one picture of every new body in a form: tests/out/clans.jpg (STEP=1 to 10, 0 for outside a form; BREED=0 to 4)
const fs = require('fs'), path = require('path');
module.exports = async ({ p, run }) => {
  await run(5); const step = +(process.env.STEP ?? 8), breed = +(process.env.BREED || 0);
  const pics = await p.evaluate(async ([step, breed]) => {
    const { G } = __g, h = G.hero, C = await import('./clans.js'), R = await import('./races.js'), L = await import('./lineage.js'), T = (await import('three')), cam = new T.PerspectiveCamera(34, 0.82, 0.1, 60), cv = document.createElement('canvas'), W = 300, H = 366; cv.width = W * 8; cv.height = H * 3; const x = cv.getContext('2d'), r = G.renderer;
    document.querySelectorAll('.none'); const size = r.getSize(new T.Vector2()), pr = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(W, H, false);
    for (let b = 0; b < 24; b++) { const c = C.CLANS[b * 5 + breed]; h.powerDown?.(); h.object.position.set(0, 0, 0); h.object.rotation.set(0, 0.45, 0); if (step) h.transform(R.raceId({ race: R.RACES.findIndex(q => q.id === c.race), rank: step * 3, el: b % 15, line: c.line }), { instant: true }); else { h.evolve(L.bodyLook({ race: c.race, line: c.line, stage: 3 })); } h.rest = 'Idle'; h.play('Idle'); for (let i = 0; i < 45; i++) h.update(1 / 30); cam.position.set(0, 1.35, 5.2); cam.lookAt(0, 1.2, 0); cam.updateMatrixWorld(); r.render(G.stage.scene, cam); x.drawImage(r.domElement, (b % 8) * W, Math.floor(b / 8) * H); x.font = 'bold 22px sans-serif'; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 5; const t = `${c.name} (${c.body})`; x.strokeText(t, (b % 8) * W + 8, Math.floor(b / 8) * H + 26); x.fillText(t, (b % 8) * W + 8, Math.floor(b / 8) * H + 26); }
    r.setPixelRatio(pr); r.setSize(size.x, size.y, false); return cv.toDataURL('image/jpeg', 0.88);
  }, [step, breed]); fs.writeFileSync(path.join(__dirname, 'out', `clans${step}-${breed}.jpg`), Buffer.from(pics.split(',')[1], 'base64'));
};
