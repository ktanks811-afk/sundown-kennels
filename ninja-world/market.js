// The shop screen: the ninja stands at the counter holding whatever is picked, with its strengths and its price.
//   const market = makeMarket(G);   market.open(onClose);   market.step(dt, camera);   market.close();
// Everything happens near the stage's origin; explore.js puts the origin at the counter.
import * as THREE from 'three';
import { PRICE } from './armory.js';
import { GAIN, MATS } from './forge.js';
import { GIFTS } from './bond.js';
import { WEAPONS, TOOLS } from './ninja-weapons.js';
const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NOTE = { kunai: 'Straight and fast', star: 'Three at once', bomb: 'Blows up', smoke: 'Blinds the rival', wind: 'Comes back and hits twice', food: 'Gives health back' };

export function makeMarket(G) {
  const { hero, sound, fx, view, motion, calm } = G, A = G.armory; let on = false, item = null, done = null, queue = [], idle = 0, spin = 0, spinV = 0, grab = null, wide = 0, shake = 0, clock = 0, last = '', built = false; const at = V(), f1 = V(), f2 = V();
  const isTool = x => TOOLS.includes(x), full = v => Math.min(100, Math.max(4, v * 100)) + '%';
  const label = () => {
    const w = item, tool = isTool(w), has = A.owned.has(w.id), now = has && (tool ? A.tool : A.weapon) === w, b = $('buy'); const step = A.step(w.id), cost = A.needs(w.id); $('shopname').textContent = A.nameOf(w); $('shopart').textContent = tool ? NOTE[w.id] : w.id === 'living' && has ? `${w.art}, level ${A.life.level}` : w.art; $('shopgift').textContent = GIFTS[w.id]?.text || ''; $('shopstats').classList.toggle('alive', w.id === 'living' && has); $('shopstats').style.setProperty('--fed', A.life.part); $('shop').style.setProperty('--glow', A.colorOf(w) || '#ffd23f'); $('pips').hidden = tool || w.id === 'fists'; [...$('pips').children].forEach((p, i) => p.classList.toggle('on', i < step));
    const f = $('forge'); f.hidden = !cost; if (cost) { const m = A.mats; f.disabled = !A.canForge(w.id); f.replaceChildren(step === 2 ? 'Make legendary' : 'Upgrade', Object.assign(document.createElement('span'), { className: 'cost' })); const c = f.lastChild; for (const k of ['coins', ...MATS]) if (cost[k]) { const e = document.createElement('em'); e.append(Object.assign(document.createElement('i'), { className: k === 'coins' ? 'coin' : k }), String(cost[k])); e.classList.toggle('short', (k === 'coins' ? A.coins : m[k]) < cost[k]); c.append(e); } } $('shopstats').hidden = tool;
    const I = tool ? w : A.infoOf(w); if (!tool) [I.power * GAIN[step] / 2.35, (I.speed - 0.4) / 0.95, (I.reach + 0.12) / 1.1].forEach((v, i) => { $('shopstats').querySelectorAll('u')[i].style.width = full(v); });
    b.textContent = now ? 'In use' : has ? 'Use' : `Buy for ${PRICE[w.id]}`; b.disabled = now || !has && A.coins < PRICE[w.id];
    for (const t of $('shop').querySelectorAll('.tile')) { const id = t.dataset.id, own = A.owned.has(id); t.setAttribute('aria-pressed', id === w.id); t.classList.toggle('used', id === A.weapon.id || id === A.tool?.id); t.lastChild.textContent = own ? '' : PRICE[id]; t.dataset.step = A.step(id); t.classList.toggle('dear', !own && A.coins < PRICE[id]); }
  };
  const look = (x, loud = true) => {
    item = x; queue = []; idle = 0; if (!isTool(x)) { A.hold(x.id, false); if (x.id === 'fists') hero.play('Finish5'); if (loud) A.drawn(x); } else if (loud) { sound.play('throw'); if (hero.free) hero.play(x.id === 'food' ? 'Eat' : 'Shot'); } label(); motion.slam($('shopname'));
    const t = $('shop').querySelector(`[data-id=${x.id}]`), s = t.parentNode; s.scrollTo({ left: t.offsetLeft - (s.clientWidth - t.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  };
  const build = () => { built = true; for (const [box, L] of [['wares', WEAPONS], ['goods', TOOLS]]) for (const x of L) { const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'); b.className = 'tile'; b.dataset.id = x.id; b.setAttribute('aria-label', x.name); c.width = 148; c.height = 156; A.paint(c, x.id); b.append(c, s); b.onclick = () => look(x); $(box).append(b); } };
  const demo = () => { idle = 0; if (isTool(item)) { queue = [item.id === 'food' ? 'Eat' : 'Shot']; return; } A.arms.tricks.ready(); queue = ['Jab', 'Cross', 'Hook', 'Uppercut', 'Roundhouse', 'SpinKick', 'Kick', item.id === 'fists' ? 'Blast' : 'Art']; };
  $('trymoves').onclick = demo; $('shopout').onclick = () => close();
  $('buy').onclick = () => { if (A.owned.has(item.id)) { A.use(item.id); A.drawn(isTool(item) ? undefined : item); } else { if (!A.buy(item.id)) return; sound.play('win'); motion.burst(item.color); fx.ring(hero.object.position.clone().setY(0.05), item.color || '#ffd23f', { size: 2.4, life: 0.6 }); queue = [isTool(item) ? item.id === 'food' ? 'Eat' : 'Shot' : item.id === 'fists' ? 'Finish5' : 'Flourish']; } motion.pop($('shopcoins')); label(); };
  // three blows on the anvil, then the weapon shows what it has become
  $('forge').onclick = () => {
    const id = item.id, now = A.canForge(id) && A.step(id) + 1; if (!now) return; const legend = now === 3; $('forge').disabled = true; A.hold(id); queue = []; hero.rest = 'Idle'; if (hero.free) hero.play('Guard'); const at = () => hero.bone('RightHand', V());
    [0, 0.22, 0.44].forEach(t => fx.later(t, () => { sound.play('clang'); fx.spray(at(), ['#fff3b0', '#ff9a3c'], { n: 26, speed: 6, size: 0.045 }); fx.flash(at(), '#ffcf6b', 0.5); shake = calm ? 0 : 0.8; }));
    fx.later(0.72, () => { if (!on) return; const c = A.colorOf(item); sound.play('burst', { level: legend ? 200 : 40 }); if (legend) { sound.play('win'); fx.boom(at(), [c, '#ffffff'], 1.9); } fx.ring(hero.object.position.clone().setY(0.05), c, { size: legend ? 4 : 2.4, life: 0.7 }); motion.burst(c); shake = calm ? 0 : legend ? 2 : 1; hero.play('Flourish'); if (legend) queue = ['SpinKick']; label(); motion.slam($('shopname')); });
    A.forge(id); $('forge').disabled = true;
  };
  const canvas = G.renderer.domElement; canvas.addEventListener('pointerdown', e => { if (on) { grab = view.x(e); spinV = 0; } }); canvas.addEventListener('pointermove', e => { if (!on || grab === null) return; const x = view.x(e); spinV = (x - grab) * 0.012; spin += spinV; grab = x; }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null; });
  // turned sideways, a swipe along a strip is an upright swipe for the browser, so it is moved by hand
  for (const s of document.querySelectorAll('.rack')) { let y = null, far = 0; s.addEventListener('touchstart', e => { y = e.touches[0].clientY; far = 0; }, { passive: true }); s.addEventListener('touchmove', e => { if (!view.turned) return; e.preventDefault(); const n = e.touches[0].clientY; far += Math.abs(n - y); s.scrollLeft -= n - y; y = n; }, { passive: false }); s.addEventListener('click', e => { if (view.turned && far > 12) { e.stopPropagation(); e.preventDefault(); far = 0; } }, true); }
  const hit = h => { if (h.move === 'Art' || h.move === 'Shot' || h.move === 'Eat') { if (h.move !== 'Art') A.solo.aim(f1.set(0, 0, 4.5).applyQuaternion(hero.object.quaternion).add(hero.object.position)); A.solo.hit(h, isTool(item) ? item : TOOLS[0]); if (h.move === 'Art') shake = calm ? 0 : 0.6; } else if (hero.moves[h.move].special) sound.special('None', 'cast'); };
  const close = () => { if (!on) return; on = false; queue = []; A.solo.end(); A.holdOwn(); document.body.classList.remove('shopping'); hero.speed = 1; hero.travel = false; hero.rest = 'Idle'; hero.play('Idle'); const f = done; done = null; f?.(); };
  return {
    close, demo, look, get on() { return on; }, get item() { return item; },
    open(onClose) { if (!built) build(); done = onClose; on = true; spin = spinV = idle = wide = 0; at.set(0, 0, 0); hero.object.position.set(0, 0, 0); hero.object.rotation.set(0, -0.42, 0); hero.onHit = hit; hero.onStage = null; if (hero.form) hero.powerDown(); hero.rest = 'Idle'; document.body.classList.add('shopping'); A.refresh(); look(A.weapon, false); hero.play(A.weapon.id === 'fists' ? 'Finish5' : 'Flourish'); },
    step(dt, camera) {
      clock += dt; idle += dt; const T = A.arms.tricks, o = hero.object, p = o.position, resting = hero.current === 'Idle'; if (resting || !T.act) { const y = -0.42 + spin; A.solo.aim(f1.set(Math.sin(y), 0, Math.cos(y)).multiplyScalar(1.7).add(p)); if (resting) T.turned = false; }
      if (queue.length && (hero.free || hero.moves[hero.current].cancel !== undefined && hero.time >= hero.moves[hero.current].cancel)) { const k = queue.shift(); hero.play(k); if (/^(Art|Blast)$/.test(k)) { motion.burst(A.colorOf(item)); sound.play('gather', { level: 60 }); } } if (queue.length) idle = 0;
      if (idle > 7 && resting) { idle = 0; hero.play(A.arms.id === 'fists' ? 'Finish5' : ['Flourish', 'SpinKick', 'Kick'][Math.floor(Math.random() * 3)]); }
      const m = hero.moves[hero.current]; if (hero.current !== last) { last = hero.current; if (m.edge?.length) A.whoosh(); } hero.travel = true; hero.speed = m.edge?.length ? A.arms.info.speed ** 0.5 : 1;
      if (grab === null) { spinV *= Math.exp(-dt * 3); spin += spinV * dt * 30; if (resting) spin *= Math.exp(-dt * 0.5); } if (!T.turned) { let d = -0.42 + spin - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += Math.abs(d) < 0.4 ? d : d * (1 - Math.exp(-dt * 10)); }
      hero.update(dt); if (hero.current === 'Idle') p.multiplyScalar(Math.exp(-dt * 3)); p.x = Math.min(6, Math.max(-6, p.x)); p.z = Math.min(5, Math.max(-6, p.z)); fx.update(dt);
      const far = A.arms.info.reach > 0.7 ? 8.4 : 7.6; wide += ((hero.current === 'Idle' && p.lengthSq() < 1 ? 0 : 1) - wide) * (1 - Math.exp(-dt * 7)); at.lerp(p, 1 - Math.exp(-dt * 10)); f1.set(at.x * (0.7 + 0.3 * wide) - 0.1, 1.0 + 0.15 * wide, at.z * (0.4 + 0.6 * wide)); f2.set(calm ? 0 : Math.sin(clock * 0.25) * 0.35, 1.45, far + 3.2 * wide); camera.position.copy(f1).add(f2); f1.y = 0.86 + 0.25 * wide; camera.lookAt(f1); if (camera.fov !== 24) { camera.fov = 24; camera.updateProjectionMatrix(); }
      shake *= Math.exp(-dt * 7); camera.position.x += shake * 0.03 * Math.sin(clock * 61); camera.position.y += shake * 0.03 * Math.sin(clock * 73 + 1);
    },
  };
}
