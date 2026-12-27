// The dojo: the home screen. Look at your ninja, try your forms, open the character creator, or practise against the rival.
import { Shake } from './shake.js';
import * as THREE from 'three';
import { SIGNATURES } from './ninja-specials.js';
import { creator } from './ninja-creator.js';
import { open, shut } from './duel.js';
import { arrived } from './press.js';
import { makeForms } from './forms-screen.js';
import { WORTH } from './train.js';
import { erupt } from './race-arts.js';
import { PURSE } from './armory.js';
const $ = id => document.getElementById(id);

export function makeDojo(G) {
  const { hero, sound, fx, stage, view, camera, renderer, calm, motion } = G, canvas = renderer.domElement; const ninja = hero; let active = false, focusT = 0, focusAt = null, hands = 0, sway = 0, swing = 0, intro = 1, rest = 0, turnNo = 0, power = 0, spark = 0, auto = false, was0 = 0;
  const fighting = () => active && !!G.duel?.on, making = () => !!G.maker?.open, card = $('card');

  // ---------- drag to turn, pinch or scroll to zoom; also works while the screen is turned sideways
  const controls = { target: new THREE.Vector3(0, 1.02, 0), spin: new THREE.Vector2(), zoom: 1, off: new THREE.Spherical(), v: new THREE.Vector3(), update() { const s = this.off.setFromVector3(this.v.copy(camera.position).sub(this.target)); s.theta += this.spin.x; s.phi = Math.min(1.66, Math.max(0.5, s.phi + this.spin.y)); s.radius = Math.min(9, Math.max(1.8, s.radius * this.zoom)); this.spin.multiplyScalar(0.86); this.zoom = 1; camera.position.setFromSpherical(s).add(this.target); camera.lookAt(this.target); } };
  { const P = new Map(), usable = () => active && !fighting(); let gap = 0; const span = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    canvas.addEventListener('pointerdown', e => { if (!usable()) return; focusT = 0; hands = 4; try { canvas.setPointerCapture(e.pointerId); } catch {} P.set(e.pointerId, [view.x(e), view.y(e)]); if (P.size === 2) gap = span(); });
    canvas.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p || !usable()) return; const x = view.x(e), y = view.y(e); if (P.size === 1) { controls.spin.x -= (x - p[0]) * 0.0011; controls.spin.y -= (y - p[1]) * 0.0011; } p[0] = x; p[1] = y; if (P.size === 2) { const g = span(); if (gap > 0 && g > 0) controls.zoom *= gap / g; gap = g; } });
    const up = e => { P.delete(e.pointerId); gap = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', e => { if (usable()) { e.preventDefault(); controls.zoom *= Math.exp(e.deltaY * 0.001); } }, { passive: false }); }
  // frame the ninja in the space between the title and the buttons
  const place = () => {
    const { w, h } = view; camera.near = 0.1; camera.far = 200; camera.aspect = w / h;
    if (making()) { const side = w > h; camera.setViewOffset(w, h, side ? w * .29 : 0, side ? h * .06 : h * .27, w, h); return 5; }
    if (G.framing) { camera.setViewOffset(w, h, w > h ? w * G.framing : 0, w > h ? 0 : -h * .2, w, h); return 5; }
    const f = fighting(), page = !f && w > h, below = f ? (w > h ? 0 : Math.min(h * 0.3, 230)) : page ? 34 : $('dock').offsetHeight, above = f && w > h ? 64 : Math.min(90, h * 0.1); // the manga page fills the right half of the home screen, so the ninja stands in the left one
    camera.setViewOffset(w, h, page ? w * .255 : 0, (below - above) / 2, w, h);
    return Math.max(2.45 * h / Math.max(200, h - below - above), 1.75 * h / w) / (2 * Math.tan(Math.PI / 12));
  };
  const home = () => { camera.fov = 30; const d = Math.min(8.8, place() * 0.93), p = hero.object.position; camera.position.copy(p).add(controls.v.set(0.42 * d, 1.35, 0.90 * d)); controls.target.copy(p).setY(1.02); controls.spin.set(0, 0); controls.update(); };

  // ---------- the home screen never stands still: the camera arrives in a sweep and then drifts, and the ninja trains while nobody is pressing anything
  const alone = () => active && !fighting() && !making() && !document.body.classList.contains('first') && !G.kin?.on && !G.origins?.on && !document.querySelector('dialog[open]');
  const arrive = () => { home(); if (calm || making()) return; intro = 0; was0 = 1; const s = controls.off.setFromVector3(controls.v.copy(camera.position).sub(controls.target)); s.theta += 0.7; s.radius *= 0.6; camera.position.setFromSpherical(s).add(controls.target); camera.lookAt(controls.target); };
  const drift = dt => {
    if (calm || making()) return; const s = controls.off.setFromVector3(controls.v.copy(camera.position).sub(controls.target)); hands -= dt; if (Math.abs(controls.spin.x) > 0.003) hands = 3;
    if (intro < 1) { intro = Math.min(1, intro + dt / 1.5); const left = (1 - intro) ** 3; s.theta -= 0.7 * (was0 - left); s.radius *= (1 - 0.4 * left) / (1 - 0.4 * was0); was0 = left; }
    sway += ((hands < 0 && intro >= 1 ? 1 : 0) - sway) * (1 - Math.exp(-dt * 1.5)); swing += dt; s.theta += sway * 0.17 * 0.42 * Math.cos(swing * 0.42) * dt; s.radius *= 1 + sway * 0.05 * 0.3 * Math.cos(swing * 0.3) * dt; camera.position.setFromSpherical(s).add(controls.target);
  };
  const train = dt => {
    if (power > 0) { power -= dt; if (hero.current !== 'PowerUp') power = 0; else { if ((spark -= dt) < 0) { spark = 0.09; fx.charge(hero.object.position.clone(), G.glow[0]); } if (power <= 0) { hero.play('Idle'); fx.ring(hero.object.position.clone().setY(0.05), G.glow[0], { size: 2.6, life: 0.6 }); fx.spray(hero.object.position.clone().setY(1), G.glow, { n: 22, speed: 5 }); pushTo = 0; } } return; }
    if (!alone() || hero.transforming || hero.current !== 'Idle') { rest = 0; return; } if (auto) auto = false; if ((rest += dt) < 3.6) return; rest = 0; auto = true; hero.rest = 'Idle';
    const n = turnNo++ % (G.armory.armed ? 5 : 4); if (n === 4) return hero.play('Flourish'); if (n === 0) hero.combo(); else if (n === 1) { hero.play('PowerUp'); power = 1.7; } else hero.play(n === 2 ? 'Backflip' : 'Kick');
  };

  // ---------- moves
  const lh = new THREE.Vector3(), rh = new THREE.Vector3(), palms = out => { ninja.bone('LeftFingers1', lh); ninja.bone('RightFingers1', rh); out.copy(lh).add(rh).multiplyScalar(0.5); }, glowOf = () => ninja.form ? ninja.form.glow : ['#35e0e6', '#d8ffff'];
  const special = () => { ninja.rest = 'Idle'; ninja.special(); sound.play('gather', { level: G.level }); if (ninja.form) fx.windup(palms, glowOf(), ninja.moves[ninja.current].hit); };
  addEventListener('keydown', e => { if (active && !fighting() && !making() && !document.querySelector('dialog[open]') && e.code === 'Space' && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); ninja.rest = 'Idle'; ninja.attack(); } });

  // ---------- the player's form: their own power with their blood in it, at the level they have trained to
  const T = G.training, show = () => {
    G.level = T.allow(); const f = T.form; const label = $('pick').querySelector('span'), text = `Level ${f.rank}. ${f.name}`; if (label.textContent !== text) { label.textContent = text; motion.slide(label, 26); } G.glow = G.power ? f.glow : ['#35e0e6', '#d8ffff']; G.game.style.setProperty('--glow', G.glow[0]); $('pick').querySelector('i').style.background = `linear-gradient(135deg,${f.hair[0]},${f.glow[0]})`; $('power').textContent = ninja.transforming ? 'Power up' : G.kin?.label(ninja.form?.race || ninja.form?.level === G.level ? ninja.form : null) || 'Power up';
    document.body.classList.toggle('nopower', !G.power);
  };
  const go = () => { show(); ninja.transform(G.level); $('power').textContent = 'Power up'; };
  $('power').onclick = () => { const f = ninja.form, next = f && (f.race || f.level === G.level) && !ninja.transforming && G.kin.after(f); if (next) ninja.transform(next); else if (f && (f.race || f.level === G.level) && !ninja.transforming) ninja.powerDown(); else go(); };
  // cb: choose a form without playing its transformation here
  makeForms(G, () => go()); $('pick').onclick = () => G.pickForm();
  // a round against a rival who cannot win, already in the form, whether it is earned yet or not
  // the self-made ultimate against somebody who only stands there
  G.tryUlt = done => { G.trying = true; card.classList.remove('on'); motion.wipe(() => { G.duel.versus({ name: 'Rival', trial: G.level, ult: true, difficulty: 0, worth: [0, 0, 0], purse: [0, 0, 0], onLeave: () => { reset(); arrive(); show(); done(); } }); G.trying = false; place(); }); };
  // a fused attack the same way, with its cut scene (mix.js)
  G.tryMix = (id, done) => { G.trying = true; card.classList.remove('on'); motion.wipe(() => { G.duel.versus({ name: 'Rival', trial: G.level, mix: id, difficulty: 0, worth: [0, 0, 0], purse: [0, 0, 0], onLeave: () => { reset(); arrive(); show(); done(); } }); G.trying = false; place(); }); };
  // any other fight from here, and what comes after it (final-page.js)
  G.toRing = (spec, done) => { G.trying = true; card.classList.remove('on'); motion.wipe(() => { G.duel.versus({ ...spec, onLeave: () => { reset(); arrive(); show(); done(); } }); G.trying = false; place(); }); };
  G.tryForm = n => { G.trying = true; card.classList.remove('on'); motion.wipe(() => { G.duel.versus({ name: 'Rival', trial: n, difficulty: 0, worth: [0, 0, 0], purse: [0, 0, 0], onLeave: () => { reset(); arrive(); show(); G.pickForm(n); } }); G.trying = false; place(); }); };

  // ---------- creator
  G.maker = creator({ game: G.game, renderer, hero, sound, honors: G.honors, onBusy: G.busy, onLoad: n => G.loaded('clothes', n / 5125716), onWear: () => { const p = hero.object.position; fx.ring(p.clone().setY(0.05), G.glow[0], { size: 1.7, life: 0.4 }); fx.spray(p.clone().setY(1.1), G.glow, { n: 14, speed: 3.4, shape: 'dot' }); shake = calm ? 0 : 0.35; }, onOpen: () => { G.armory.hold('fists'); if (hero.form) hero.powerDown(); show(); place(); focusT = 1; }, onClose: () => { G.armory.holdOwn(); home(); } });
  $('make').onclick = () => { $('make').disabled = true; G.maker.show().catch(e => { console.error(e); G.busy('The clothes did not load. Check your connection and try again.', 4); }).finally(() => { $('make').disabled = false; }); };

  // ---------- what happens on screen when a move lands or a form changes
  const star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, r = i % 2 ? 0.32 : (i % 4 ? 0.65 : 1); star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const flashes = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({ color: '#fffbe0', transparent: true, depthWrite: false, fog: false })); m.visible = false; m.userData = { t: 9, r: 0 }; m.renderOrder = 6; stage.scene.add(m); return m; });
  const shaker = new Shake(), still = new THREE.Vector3(), turned = new THREE.Quaternion(); let nf = 0, cardT = 0, push = 0, pushTo = 0, shake = 0, was = 1, clock = 0; const title = (a, b, s) => { card.querySelector('b').textContent = a; card.querySelector('span').textContent = b; card.classList.add('on'); cardT = s; };
  // the signature attack with nobody to hit; also used in the open world
  G.castSpecial = (who, onHit) => { const el = who.form?.sig || who.form?.element || 'Ember', from = new THREE.Vector3(), dir = new THREE.Vector3(0, 0, 1).applyQuaternion(who.object.quaternion).setY(0).normalize(); palms(from); const floor = who.object.position.clone().addScaledVector(dir, 3.6); sound.special(el, 'cast'); fx.special(el, { from, to: floor.clone().setY(floor.y + 1.2), floor, colors: glowOf(), hit: (k, last) => { if (last || k > 0.35) { sound.special(el, 'land'); onHit?.(last); } } }); return el; };
  const showHit = ({ move, position }) => {
    if (move === 'Shot') return; if (move === 'Blast') { sound.special('None', 'cast'); return; }
    if (move === 'Art') return; if (ninja.moves[move].special) { const el = G.castSpecial(ninja, last => { shake = calm ? 0 : last ? 1 : 0.5; }); title(SIGNATURES[el], '', 1.7); return; }
    if (!auto) G.armory.whoosh(/Kick|house/.test(move)); if (G.armory.armed) return; const f = flashes[nf++ % 3]; f.position.copy(position); f.userData = { t: 0, r: nf * 0.7 };
  };
  G.flash = showHit;
  // the camera leans in while power gathers, kicks back at the burst, and the sky takes on the form's colour
  // the biggest forms need room above the head
  const lean = f => { pushTo = typeof f === 'number' ? f : f?.gear?.giant ? -0.22 - 0.16 * f.gear.giant : f?.race ? -0.06 : 0; };
  const showStage = (s, f) => {
    G.stageSound(s, f);
    if (s === 'gather') { pushTo = 0.16; card.classList.remove('on'); } if (s === 'strain') { pushTo = 0.24; stage.tone.set(f.glow[0]); }
    if (s === 'burst') { pushTo = -0.10; shake = calm ? 0 : f.race ? 1.6 : 1; motion.burst(f.race ? f.glow[0] : '#fff'); title(f.name, '', 1.9); if (f.race) erupt(fx, hero.object.position.clone(), f); }
    if (s === 'finish' || s === 'down') lean(s === 'finish' ? f : null); show();
  };
  const hook = () => { for (const n of [hero, G.rival]) if (n) { n.onHit = h => { if (n === ninja) showHit(h); }; n.onStage = (s, f) => { if (n === ninja) showStage(s, f); }; } };

  // the canyon as sky.js sees it: its rock towers can be flown through, and stand again in the next fight
  const canyon = { high: 7.5, top: 34, room: 34, reach: 62, near: 26, rocks: 3, tones: ['#b5502f', '#e0a070', '#c9683f'], floor: () => 0, mend: () => stage.mend(), inside(p) { for (const r of stage.rocks) { const q = r.o.position; if (r.o.visible && p.y < r.h - 0.4 && Math.hypot(p.x - q.x, p.z - q.z) < r.o.geometry.boundingSphere.radius * 0.5 + 0.8) return r; } return null; }, broke(r) { stage.broken(r); return true; } };
  const follow = new THREE.Vector3(), move = new THREE.Vector3(), f1 = new THREE.Vector3();
  const reset = () => { hero.show(true); G.rival?.show(false); hero.object.position.set(0, 0, 0); hero.object.rotation.set(0, 0, 0); hero.travel = true; hero.speed = 1; hero.rest = 'Idle'; hero.play('Idle'); follow.set(0, 0, 0); push = pushTo = shake = 0; hook(); };
  $('fight').onclick = () => { if (!G.power) return $('gift').click(); G.duel.offer({ title: 'Fight the rival', text: '', worth: WORTH.practice, purse: PURSE.practice, onStart: () => { card.classList.remove('on'); }, onLeave: () => { reset(); arrive(); show(); } }); place(); };
  show();
  return {
    place, home, show, go, lean, jolt(k) { shake = calm ? 0 : k; }, alone, title: (t, s) => title(t, '', s), get ninja() { return ninja; }, controls, special,
    enter() { active = true; document.body.classList.add('dojo'); reset(); arrive(); show(); },
    exit() { if (making()) G.maker.close(); active = false; card.classList.remove('on'); document.body.classList.remove('dojo'); camera.clearViewOffset(); for (const f of flashes) f.visible = false; },
    rivalReady() { G.duel.fight.sky.home = canyon; if (active) hook(); arrived($('fight'), ...document.querySelectorAll('#ftry')); },
    step(dt) {
      clock += dt; if (cardT > 0 && (cardT -= dt) <= 0) card.classList.remove('on');
      const f = fighting(); if (f) { if (camera.fov === 30) place(); G.duel.update(dt, camera); } else { train(dt); ninja.update(dt); fx.update(dt); }
      const deep = ninja.transforming ? (ninja.powered && !ninja.current.startsWith('Burst') ? 0.9 : 1) : ninja.powered ? 0.72 : G.fusion.deep;
      this.flash(dt, camera);
      // the camera glides after the fighter; the canyon comes along, the loose rocks do not
      const o = ninja.object.position; if (f) { const D = G.duel.fight, A = D.hero.n.object.position; follow.copy(A).lerp(D.rival.n.object.position, 0.5); follow.y = 0; const K = G.duel.fight.sky; if (K.on) { follow.copy(A); if (K.flight) follow.copy(camera.position); follow.y = Math.min(0, follow.y); } } else { move.copy(o).sub(follow); const far = move.length(); move.multiplyScalar(Math.max(1 - Math.exp(-dt * 7), far > 0.45 ? 1 - 0.45 / far : 0)); follow.add(move); camera.position.add(move); controls.target.add(move); }
      stage.dojo(dt, { at: follow, hero: o, deep, fighting: f, camera, glow: G.glow, life: calm ? 0 : making() ? 0.4 : 1, tall: canvas.height }); if (f) return;
      if (making() && focusAt !== G.maker.focus) { focusAt = G.maker.focus; focusT = 1.1; }
      if (making() && focusT > 0) {                              // glide to the part being dressed, and round to the back for capes and gear
        const [y, d] = G.maker.focus, k = 1 - Math.exp(-dt * 7), sp = controls.off.setFromVector3(f1.copy(camera.position).sub(controls.target)), want = d === 4.6 ? Math.PI - .45 : .38; focusT -= dt; let turn = want - sp.theta; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        sp.theta += turn * k; sp.phi += (1.47 - sp.phi) * k; sp.radius += (d * (view.w > view.h ? 1 : 1.5) - sp.radius) * k; controls.target.y += (y - controls.target.y) * k; camera.position.setFromSpherical(sp).add(controls.target);
      }
      G.fusion.step(dt); drift(dt); controls.update(); push += (pushTo - push) * (1 - Math.exp(-dt * (pushTo < 0 ? 12 : 2.2))); shake *= Math.exp(-dt * 7);
      const zoom = 1 / (1 - push * (calm ? 0.4 : 1)); if (Math.abs(zoom - was) > 1e-4) { camera.zoom = zoom; camera.updateProjectionMatrix(); was = zoom; }
      this.dt = dt;
    },
    // small star where a strike lands
    flash(dt, cam) { for (const f of flashes) { f.userData.t += dt; const u = f.userData.t / 0.16; f.visible = u < 1; f.scale.setScalar(0.08 + 0.30 * Math.sqrt(u)); f.material.opacity = Math.max(0, 1 - u); f.quaternion.copy(cam.quaternion); f.rotateZ(f.userData.r); } },
    // the low sun of the canyon, for the rays between the rocks (lens.js)
    get sun() { stage.sunset.k = (stage.lobby.group.visible ? 0.15 : 0.62) * (1 - 0.9 * stage.dark); return stage.sunset; },
    draw() { const f = fighting(); if (!f) { still.copy(camera.position); turned.copy(camera.quaternion); shaker.move(camera, shake, this.dt || 0, { metres: 0.045 }); this.dt = 0; } renderer.render(stage.scene, camera); if (!f) { camera.position.copy(still); camera.quaternion.copy(turned); } },
  };
}
