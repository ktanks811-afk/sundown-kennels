// A race of a story through the open world: glowing gates to fly through, with somebody close behind.
//   const race = makeRace(G, { path: [[x, z, height over the ground], ...], pace, lead, who, name, hue, word, quit })     race.step(dt) every frame   race.end()
// path: the corners of the way, the gates are put along it. pace: metres per second of the one behind, lead: seconds before they set off, who: castId of theirs, played by the rival.
// Flying is the player's own, as always out there. Caught is caught: the one behind goes through the same gates, and reaching the player ends it.
import * as THREE from 'three';
import { goalBox } from './story-tasks.js';
import { dress } from './story-cast.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), WIDE = 27, STEP = 250, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), $ = id => document.getElementById(id);

export function makeRace(G, o) {
  const X = G.explore, { world, scene, pos } = X, { sound, motion, rival } = G, hud = goalBox(G.game), hue = o.hue || ['#4dffd2', '#ff4f8a'], high = (x, z) => Math.max(0, world.floorAt(x, z));
  // ---------- the gates: a smooth line through the corners, never lower than the land in between
  const line = new THREE.CatmullRomCurve3(o.path.map(([x, z, h = 40]) => V(x, high(x, z) + h, z)), false, 'centripetal'), long = line.getLength(), n = Math.max(3, Math.round(long / STEP)), at = Array.from({ length: n + 1 }, (_, i) => line.getPointAt(i / n)), way = V(), P = V(), Q = new THREE.Quaternion(), Z = V(0, 0, 1);
  at.forEach((p, i) => { p.y = Math.max(p.y, high(p.x, p.z) + 24); if (i) for (let k = 0.25; k < 1; k += 0.25) { const q = P.copy(at[i - 1]).lerp(p, k), h = high(q.x, q.z) + 14; if (q.y < h) { at[i - 1].y += i > 1 ? h - q.y : 0; p.y += h - q.y; } } });
  const root = new THREE.Group(), ring = new THREE.TorusGeometry(WIDE, 1.5, 8, 40), thin = new THREE.TorusGeometry(WIDE * 1.14, 0.35, 5, 40), veil = new THREE.CircleGeometry(WIDE, 32), mats = []; scene.add(root);
  const gates = at.slice(1).map((p, i) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: hue[0], transparent: true, fog: false }), s = new THREE.MeshBasicMaterial({ color: hue[0], transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); mats.push(m, s); g.add(new THREE.Mesh(ring, m), new THREE.Mesh(thin, m), new THREE.Mesh(veil, s)); g.position.copy(p); way.copy(at[Math.min(n, i + 2)]).sub(at[i]).normalize(); g.quaternion.setFromUnitVectors(Z, way); root.add(g); return { g, m, s, p, dir: way.clone(), t: 0 }; });
  // ---------- an arrow to the next gate when it is out of the picture
  const arrow = Object.assign(document.createElement('div'), { id: 'racearrow' }); document.head.querySelector('#racecss') || document.head.append(Object.assign(document.createElement('style'), { id: 'racecss', textContent: '#racearrow{position:fixed;left:50%;top:50%;width:46px;height:46px;margin:-23px;pointer-events:none;z-index:2;background:var(--a);clip-path:polygon(0 12%,100% 50%,0 88%,26% 50%);filter:drop-shadow(0 0 0 #1a1238);opacity:0;transition:opacity .15s}#racearrow.on{opacity:1}#raceword{position:fixed;left:0;right:0;top:26%;text-align:center;pointer-events:none;z-index:2;font:400 clamp(60px,26cqh,130px)/1 Bangers,Impact,sans-serif;color:#fff;-webkit-text-stroke:12px #1a1238;paint-order:stroke fill;visibility:hidden}#raceword.on{visibility:visible}body.storyrun :is(#swap,#swapt,#moves,#wboard,#worigins,#beast,#home,#wnet,#wskills,#mini,#where,#gps,#danger,#drill,#heal,#wcard){display:none!important}body.taling #racequit{display:none}#racequit{position:fixed;right:12px;top:10px;z-index:2;min-height:46px}' }));
  const quit = Object.assign(document.createElement('button'), { id: 'racequit', textContent: 'Leave' }); quit.onclick = () => o.quit(); G.game.insertBefore(arrow, $('load')); G.game.insertBefore(quit, $('load')); arrow.style.setProperty('--a', hue[0]); document.body.classList.add('storyrun');
  const warm = new THREE.Color(hue[1]), word = Object.assign(document.createElement('div'), { id: 'raceword' }); G.game.insertBefore(word, $('load')); let wordT = 0; const slam = s => { word.textContent = s; word.className = 'on'; motion.slam(word); wordT = 0.8; };
  let next = 0, t = -2.2, far = -o.lead * o.pace, over = '', clock = 0, body = V(), last = pos.clone(), near = 9e9, trail = 0, warned = 0, count = 3; const whole = long;
  // ---------- the one behind
  dress(rival, o.who, G.training.level); rival.show(false); rival.rest = 'Fly'; rival.play('Fly');
  const start = () => { const a = at[0], b = at[1]; pos.copy(a); X.flying = true; X.vel.set(0, 0, 0); X.setLook(Math.atan2(b.x - a.x, b.z - a.z), clamp(Math.asin((b.y - a.y) / a.distanceTo(b)) * 0.8, -0.4, 0.4)); last.copy(pos); }; start(); hud.show(...hue);
  // how far along the way the player is, in metres
  const gone = () => { const a = at[next], b = at[next + 1]; if (!b) return whole; way.copy(b).sub(a); const l = way.length(); return (next + clamp(P.copy(pos).sub(a).dot(way) / (l * l), 0, 1)) / n * whole; };
  const api = {
    get over() { return over; }, get next() { return next; }, get gap() { return gone() - far; }, at, gates, get t() { return t; },
    step(dt, camera, view) {
      clock += dt; if (wordT > 0 && (wordT -= dt) <= 0) word.className = ''; if (over) return; t += dt;
      if (t < 0) { const c = Math.ceil(-t / 0.74); if (c !== count) { count = c; slam(String(c)); sound.play('ready'); } pos.copy(at[0]); X.vel.set(0, 0, 0); last.copy(pos); hud.set(o.word); hud.dots(0, 0); paint(dt, camera, view); return; }
      if (count) { count = 0; slam('Run!'); sound.play('gong'); motion.burst(hue[0], 1); }
      // through a gate: the way flown in this frame crosses it. Whoever goes past without touching it only has to turn round
      const G1 = gates[next]; { const a = P.copy(last).sub(G1.p).dot(G1.dir), b = way.copy(pos).sub(G1.p).dot(G1.dir); if (a <= 0 && b > 0 || Math.abs(b) < 6) { const k = a <= 0 && b > 0 ? a / (a - b) : 1; way.copy(last).lerp(pos, k).sub(G1.p); if (way.length() < WIDE + 5) pass(G1); } } last.copy(pos); if (over) return;
      far += o.pace * dt * (gone() - far > 700 ? 1.35 : 1); const gap = gone() - far;                     // falls behind only so far
      if (gap < 260 && t > warned) { warned = t + 7; sound.play('curse'); motion.burst(hue[1], 0.7); } if (gap <= 2 && far > 0) { over = 'lost'; return; }
      hud.set(`${o.name} ${Math.max(0, Math.round(gap / 10) * 10)} m`, next / n, gap < 260); paint(dt, camera, view, gap);
    },
    end() { root.removeFromParent(); for (const x of [ring, thin, veil, ...mats]) x.dispose(); arrow.remove(); quit.remove(); word.remove(); hud.hide(); document.body.classList.remove('storyrun'); rival.show(false); rival.rest = 'Idle'; },
  };
  const pass = g => { g.done = true; next++; sound.play('appear'); motion.burst(hue[0], 0.6); X.puff(g.p.x, g.p.y, g.p.z, 1, 20, hue[0]); if (next >= n) { over = 'won'; sound.play('win'); } };
  const place = (d, out) => { const u = clamp(d / whole, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)); return out.copy(at[i]).lerp(at[i + 1], u - i); };
  const paint = (dt, camera, view, gap = 999) => {
    gates.forEach((g, i) => { const k = i - next; if (g.done) { g.t += dt * 2.4; g.g.scale.setScalar(1 + g.t * 0.9); g.m.opacity = Math.max(0, 1 - g.t); g.s.opacity = 0.2 * g.m.opacity; g.g.visible = g.t < 1; return; } g.g.visible = k < 5; g.m.color.set(k ? hue[0] : '#ffffff'); if (!k) g.m.color.lerp(warm, 0.35 + 0.35 * Math.sin(clock * 7)); g.m.opacity = [1, 0.75, 0.5, 0.32, 0.2][k] || 0; g.s.opacity = k ? 0.05 : 0.16; g.g.scale.setScalar(k ? 1 : 1 + 0.03 * Math.sin(clock * 7)); });
    // where the next gate is on the screen
    const g = gates[next]; if (g && camera) { P.copy(g.p).applyMatrix4(camera.matrixWorldInverse); const behind = P.z > 0, w = view.w, h = view.h; way.copy(g.p).project(camera); let x = way.x * (behind ? -1 : 1), y = way.y * (behind ? -1 : 1); const out = behind || Math.abs(x) > 0.92 || Math.abs(y) > 0.88; arrow.classList.toggle('on', out); if (out) { const a = Math.atan2(y * h, x * w); arrow.style.transform = `translate(${Math.cos(a) * w * 0.3}px,${-Math.sin(a) * h * 0.3}px) rotate(${-a}rad)`; } }
    // the one behind is drawn where the way was flown a moment ago, and leaves a dark trail
    const seen = gap < 620 && far > 0; rival.show(seen); if (seen) { place(far, body); place(far + 12, P); const o3 = rival.object; way.copy(P).sub(body).normalize(); rival.travel = false; rival.update(dt); o3.position.copy(body).sub(X.base); o3.rotation.set(-Math.asin(clamp(way.y, -1, 1)) * 0.8, Math.atan2(way.x, way.z), 0, 'YXZ'); if ((trail -= dt) < 0) { trail = 0.03; X.puff(body.x, body.y + 1, body.z, 1.5, 3, clock % 0.1 < 0.05 ? '#1a1226' : hue[1]); } }
  };
  return api;
}
