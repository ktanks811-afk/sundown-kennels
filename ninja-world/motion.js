// Screen movement: the slash that covers a change of scene, speed lines, and quick pops. All of it stays still when the device asks for less motion.
//   const M = makeMotion(calm);  M.wipe(change)  M.burst('#ffd23f')  M.pop(element)  M.slam(element)  M.jolt(element)
export function makeMotion(calm) {
  const $ = id => document.getElementById(id), flash = $('flash'), lines = $('lines'), bands = [0, 1, 2].map(() => flash.appendChild(document.createElement('i')));
  // speed lines of uneven width, the way they are inked in a comic
  { let a = 0, s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, stops = []; while (a < 352) { const gap = 3 + r() * 7, w = 0.5 + r() * 1.6; stops.push(`#fff0 ${a}deg ${a + gap}deg`, `#fff ${a + gap + 0.15}deg ${a + gap + w}deg`); a += gap + w + 0.15; } lines.style.background = `conic-gradient(${stops.join()},#fff0 ${a}deg 360deg)`; }
  const run = (el, frames, ms, more = {}) => calm ? null : el.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.9,.3,1)', ...more });
  return {
    // covers the screen, makes the change behind it, and clears again
    wipe(change) {
      const move = (from, to, delay) => bands.forEach((b, i) => b.animate([{ transform: `translateX(${from}) skewX(-14deg)` }, { transform: `translateX(${to}) skewX(-14deg)` }], { duration: calm ? 1 : 220, delay: calm ? 0 : i * delay, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }));
      move('-135%', '0%', 40); setTimeout(() => { change(); setTimeout(() => { bands.reverse(); move('0%', '135%', 40); bands.reverse(); }, 150); }, 320);
    },
    burst(color = '#fff', k = 0.75) { flash.style.setProperty('--burst', color); run(lines, [{ opacity: k, transform: 'scale(1.35) rotate(0deg)' }, { opacity: k, transform: 'scale(1.1) rotate(5deg)', offset: 0.5 }, { opacity: 0, transform: 'scale(1) rotate(9deg)' }], 480); },
    pop(el, from = 1.5) { run(el, [{ scale: from }, { scale: 0.95, offset: 0.7 }, { scale: 1 }], 200); },
    slam(el) { run(el, [{ transform: 'scale(2.6) rotate(-9deg)', opacity: 0 }, { transform: 'scale(.92) rotate(-3deg)', opacity: 1, offset: 0.6 }, { transform: 'scale(1) rotate(-3deg)', opacity: 1 }], 280); },
    jolt(el, k = 1) { run(el, [0, 1, -0.8, 0.5, 0].map((x, i) => ({ translate: `${x * 9 * k}px ${i % 2 ? 3 * k : 0}px` })), 220, { easing: 'linear' }); },
    slide(el, by) { run(el, [{ translate: `${by}px`, opacity: 0 }, { translate: '0px', opacity: 1 }], 200); },
  };
}
