// The cut-in: for half a second a slanted strip across the picture shows a fighter's eyes, drawn live from the fight, with speed lines behind.
//   const cutin = makeCutin(G);   cutin.show(ninja, '#ff3355');   cutin.words('I remember you.', 2);   cutin.draw(renderer) after everything else is drawn
import * as THREE from 'three';
export function makeCutin(G) {
  const el = document.getElementById('cutin'), talk = document.getElementById('taunt'), { view, stage, calm } = G, cam = new THREE.PerspectiveCamera(12, 6, 0.45, 2.1), face = new THREE.Vector3(), ahead = new THREE.Vector3(), side = new THREE.Vector3(), was = new THREE.Color(), dark = new THREE.Color(), LIFE = 0.62; let start = -1e9, who = null, until = 0;
  const now = () => performance.now() / 1000, off = () => { if (!who) return; who = null; el.classList.remove('on'); };
  return {
    get on() { return !!who; },
    show(ninja, color) { if (calm) return; who = ninja; start = now(); dark.set(color).multiplyScalar(0.42); el.style.setProperty('--c', color); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); },
    words(t, s = 1.8) { talk.textContent = `\u201c${t}\u201d`; talk.classList.remove('on'); void talk.offsetWidth; talk.classList.add('on'); until = now() + s; },
    clear() { off(); talk.classList.remove('on'); },
    draw(renderer) {
      if (until && now() > until) { until = 0; talk.classList.remove('on'); } if (!who) return; const u = (now() - start) / LIFE; if (u >= 1 || !who.model.visible) return u >= 1 ? off() : undefined;
      // the strip opens and closes; the same numbers are in the styles of #cutin
      const h = Math.round(view.h * 0.27), y = Math.round(view.h * 0.60), open = Math.min(1, u * 7, (1 - u) * 7), H = Math.max(2, Math.round(h * open)), Y = y + Math.round((h - H) / 2), o = who.object;
      who.bone('Head', face); face.y += 0.125; ahead.set(0, 0, 1).applyQuaternion(o.quaternion).setY(0).normalize(); who.model.getObjectByName('Head').getWorldQuaternion(cam.quaternion); side.set(ahead.z, 0, -ahead.x);
      cam.position.copy(face).addScaledVector(ahead, 1.28 - 0.10 * u).addScaledVector(side, 0.20 - 0.16 * u); cam.position.y += 0.02; cam.aspect = view.w / H; cam.fov = 13.5 * open + 0.1; cam.updateProjectionMatrix(); cam.lookAt(face.addScaledVector(side, 0.05 - 0.10 * u));
      const alpha = renderer.getClearAlpha(), clear = renderer.autoClear, shade = renderer.shadowMap.autoUpdate; renderer.getClearColor(was); renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(0, Y, view.w, H); renderer.setViewport(0, Y, view.w, H); renderer.setClearColor(dark, 1); renderer.clear(); renderer.render(stage.scene, cam);
      renderer.setScissorTest(false); renderer.setViewport(0, 0, view.w, view.h); renderer.setScissor(0, 0, view.w, view.h); renderer.setClearColor(was, alpha); renderer.autoClear = clear; renderer.shadowMap.autoUpdate = shade;
    },
  };
}
