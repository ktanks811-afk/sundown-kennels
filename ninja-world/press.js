// One press is enough, on every button.
//   A phone's own taps get lost when the finger slides a little, when a list is redrawn under it, or while the page is busy.
//   So a touch that starts and ends on a button presses it as the finger lifts. The fight and move buttons act on touch by themselves.
//   A button with the class "later" is still loading: its press is kept, and carried out by arrived() when the thing is there.
const OWN = '#acts button, #keys button, #moves button, #air button, #team button, #eat, #beast, #lockon, #auto, #manual', SLIP = 24, SCROLL = 10;
let wanted = null, last = -1e9, stillFree = () => true;
const drop = () => { wanted?.classList.remove('wanted'); wanted = null; };
const scroller = el => { for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1 || /auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return p; } return null; };

// how long ago the screen was last touched, in ms
export const idle = () => performance.now() - last;

// these buttons work from now on. If one of them was pressed while loading, that happens now, unless the player has gone somewhere else
export function arrived(...buttons) {
  for (const b of buttons) b.classList.remove('later');
  if (buttons.includes(wanted)) { const b = wanted; drop(); if (stillFree()) b.click(); }
}

export function listen(free) {
  stillFree = free; const touches = new Map();
  addEventListener('pointerdown', () => { last = performance.now(); }, true);
  document.addEventListener('touchstart', e => { for (const t of e.changedTouches) { const b = t.target.closest?.('button'); if (!b || b.matches(OWN)) continue; b.classList.add('down'); touches.set(t.identifier, { b, x: t.clientX, y: t.clientY, rolls: !!scroller(b), far: 0 }); } }, { passive: true, capture: true });
  document.addEventListener('touchmove', e => { for (const t of e.changedTouches) { const p = touches.get(t.identifier); if (p) p.far = Math.max(p.far, Math.hypot(t.clientX - p.x, t.clientY - p.y)); } }, { passive: true, capture: true });
  const end = (e, press) => { for (const t of e.changedTouches) {
    const p = touches.get(t.identifier); if (!p) continue; touches.delete(t.identifier); let { b } = p; b.classList.remove('down'); if (!press) continue;
    if (e.cancelable) e.preventDefault(); else continue; // the browser is scrolling
    if (p.rolls && p.far > SCROLL) continue;
    if (!b.isConnected) { const now = document.elementFromPoint(t.clientX, t.clientY)?.closest('button'); if (now?.textContent !== b.textContent) continue; b = now; }
    const r = b.getBoundingClientRect(); if (t.clientX < r.left - SLIP || t.clientX > r.right + SLIP || t.clientY < r.top - SLIP || t.clientY > r.bottom + SLIP) continue;
    b.click();
  } };
  document.addEventListener('touchend', e => end(e, true), { passive: false, capture: true }); document.addEventListener('touchcancel', e => end(e, false), true);
  document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b) return; drop(); if (b.classList.contains('later')) { e.stopPropagation(); e.preventDefault(); wanted = b; b.classList.add('wanted'); } }, true);
}
