// The manga look: pictures on the buttons, the faces beside the health bars, the versus page before a fight and the ink flash of a knockout.
//   const ui = makeUi(G);  ui.versus(me, other)  ui.impact()  ui.draw(renderer) before the picture of the game is drawn
//   Colours and shapes are in ui.css; the panels of the home screen are pictures made by tools/panels.py.
import * as THREE from 'three';
import { infoOf } from './skills.js';
const $ = id => document.getElementById(id), el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };

const P = {
  up: 'M12 2 22 13h-6v9H8v-9H2Z', down: 'M12 22 2 11h6V2h8v9h6Z', fly: 'M1 6c6 0 9 2 11 6 2-4 5-6 11-6-1 6-4 9-8 9l-3 6-3-6C5 15 2 12 1 6Z', boost: 'M3 3l9 9-9 9v-6l3-3-3-3Zm9 0 9 9-9 9v-6l3-3-3-3Z',
  person: 'M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM3 22c0-6 4-8 9-8s9 2 9 8Z', people: 'M8 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm9 2a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7ZM1 21c0-6 3-8 7-8s7 2 7 8Zm16 0c0-3-.7-5-2-7 5-1 8 1 8 7Z',
  gate: 'M1 3c7 2 15 2 22 0v4h-3v3h1v3h-1v9h-4v-9H8v9H4v-9H3v-3h1V7H1Zm7 4v3h3V7Zm5 0v3h3V7Z', blade: 'M22 2 9 15l-2-2L18 2ZM5 13l6 6-2 2-2-2-4 4-2-2 4-4-2-2Z', clash: 'M2 2h4l16 16-3 4L2 6Zm20 0h-4l-5 5 3 3 6-5ZM8 12l-6 6 4 4 6-6Z',
  loud: 'M2 8h5l7-6v20l-7-6H2Zm15-1c3 2 3 8 0 10Zm2-4c6 4 6 14 0 18l-1-2c4-4 4-10 0-14Z', mute: 'M2 8h5l7-6v20l-7-6H2Zm14 1 2-2 2 2 2-2 2 2-2 3 2 3-2 2-2-2-2 2-2-2 2-3Z', star: 'M12 0l3 8 9-1-7 6 4 9-9-5-9 5 4-9-7-6 9 1Z',
};
const skill = k => infoOf(k)?.icon || P.star;
const ICONS = { '#make': P.person, '#drills': P.gate, '#toshop': P.blade, '#fight': P.clash, '#hfriends': P.people, '#up': P.up, '#down': P.down, '#boost': P.boost, '#form': skill('power'), '#cast': P.star, '#strike': skill('attack'), '#air [data-k=up]': P.up, '#air [data-k=down]': P.down, '#air [data-k=fly]': P.fly, '#acts [data-k=special]': P.star,
  ...Object.fromEntries(['power', 'vanish', 'shot', 'heavy', 'dodge', 'attack'].map(k => [`#acts [data-k=${k}]`, skill(k)])), ...Object.fromEntries(['charge', 'guard'].map(k => [`#acts [data-h=${k}]`, skill(k)])) };
const mask = d => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='${d}'/></svg>`)}")`;

export function makeUi(G) {
  const { view, stage, calm, renderer } = G;
  for (const [q, d] of Object.entries(ICONS)) { const b = document.querySelector(q); if (b) { b.classList.add('ic'); b.style.setProperty('--ic', mask(d)); } }
  // the sound button on the home screen is only its picture
  const mute = document.querySelector('#side .mute'), heard = () => { mute.style.setProperty('--ic', mask(/off/.test(mute.textContent) ? P.mute : P.loud)); mute.setAttribute('aria-label', mute.textContent); }; mute.classList.add('ic'); heard(); new MutationObserver(heard).observe(mute, { childList: true, characterData: true, subtree: true });

  // ---------- faces, drawn once from the fighters themselves
  const cam = new THREE.PerspectiveCamera(20, 1.5, 0.1, 6), head = new THREE.Vector3(), ahead = new THREE.Vector3(), side = new THREE.Vector3(), was = new THREE.Color(), bg = new THREE.Color();
  const small = ['h0', 'h1'].map(id => { const c = el('canvas', { className: 'mug', width: 120, height: 120 }); $(id).prepend(c); return c; });
  const half = i => el('div', { className: 'side s' + i }, el('canvas', { width: 640, height: 420 }), el('b')), halves = [half(0), half(1)], page = el('div', { id: 'versus', hidden: true }, ...halves, el('em', { textContent: 'VS' })); page.setAttribute('aria-hidden', 'true'); $('cutin').after(page);
  let due = null, timer = 0, seen = null, big = false;
  const take = (n, i, color) => {
    const c = halves[i].firstChild, w = Math.min(view.w, 480), h = Math.round(w * c.height / c.width), o = n.object; if (h > view.h) return;
    n.bone('Head', head); ahead.set(0, 0, 1).applyQuaternion(o.quaternion).setY(0).normalize(); side.set(ahead.z, 0, -ahead.x).multiplyScalar(i ? 1 : -1);
    head.y += 0.06; cam.aspect = w / h; cam.position.copy(head).addScaledVector(ahead, 2.1).addScaledVector(side, 0.55); cam.position.y -= 0.12; cam.updateProjectionMatrix(); cam.lookAt(head);
    const alpha = renderer.getClearAlpha(), fog = stage.scene.fog, back = stage.scene.background; renderer.getClearColor(was); stage.scene.fog = null; stage.scene.background = null; const hid = stage.scene.children.filter(k => k.visible && !k.isLight && k !== o); for (const k of hid) k.visible = false;
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true); renderer.setClearColor(bg.set(color).multiplyScalar(0.55), 1); renderer.clear(); renderer.render(stage.scene, cam);
    const k = renderer.getPixelRatio(), cv = renderer.domElement, sx = w * k, sy = h * k, top = cv.height - sy; c.getContext('2d').drawImage(cv, 0, top, sx, sy, 0, 0, c.width, c.height);
    const s = sy * 0.62, m = small[i]; m.getContext('2d').drawImage(cv, (sx - s) / 2, top + sy * 0.12, s, s, 0, 0, m.width, m.height);
    for (const x of hid) x.visible = true; stage.scene.fog = fog; stage.scene.background = back; renderer.setScissorTest(false); renderer.setViewport(0, 0, view.w, view.h); renderer.setScissor(0, 0, view.w, view.h); renderer.setClearColor(was, alpha);
  };
  const end = () => { clearTimeout(timer); page.hidden = true; };
  return {
    versus(a, b) { due = [a, b]; big = true; },
    // a knockout turns the picture to black ink on white for an instant
    impact() { if (calm) return; const v = $('view'); v.classList.remove('inked'); void v.offsetWidth; v.classList.add('inked'); setTimeout(() => v.classList.remove('inked'), 260); },
    draw() {
      // a partner who steps in brings their own face
      const f = G.duel?.fight; if (seen && !G.duel.on) seen = null; else if (seen && !due && (f.hero !== seen[0] || f.rival !== seen[1])) due = [f.hero, f.rival];
      if (!due) return; const F = seen = due, wide = big; due = null; big = false; const ok = F.every((f, i) => { if (!f?.n?.object) return false; const c = f.colors?.[0] || '#ff2b3d'; try { take(f.n, i, c); } catch (e) { console.error(e); return false; } halves[i].style.setProperty('--c', c); $('h' + i).style.setProperty('--c', c); halves[i].lastChild.textContent = $('h' + i).querySelector('b').textContent; return true; });
      for (const m of small) m.classList.toggle('on', ok); if (!ok || !wide || calm || document.body.classList.contains('cinema')) return; end(); page.hidden = false; timer = setTimeout(end, 1500);
    },
  };
}
