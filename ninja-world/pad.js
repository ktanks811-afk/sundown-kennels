// Game controllers (Xbox, PlayStation, Switch and others that report the standard layout). Polled once a frame, before the game steps.
//   In a fight:    left stick move, X attack, Y heavy, A dodge, B shot, LB guard, RB vanish, LT charge, RT special, d-pad up power, d-pad left or right next weapon, down next item, View the ultimate, Start pause, right stick press the other weapon, in a tag team fight d-pad left swaps and right stick press attacks together, left stick press takes off or lands, right stick up and down in the air, and with LB held X, Y and B use the three powers and A lets the fight run by itself (auto.js)
//   In the world:  left stick move, right stick look, A jump and up, B down, RT or RB boost, X attack, Y special, LB held the soul move, d-pad up power, d-pad left or right next weapon, d-pad down next song, View map, Start top buttons and the radio
//   Free fights:   left stick press in the world locks on. In the fight hold it for full speed; LB and left stick press lets go
//   Everywhere else: stick or d-pad picks a button, A presses it, B goes back, right stick scrolls or turns the ninja
import { shut } from './duel.js';
const $ = id => document.getElementById(id), A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, LT = 6, RT = 7, VIEW = 8, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15, R3 = 11, L3 = 10;
const FIGHT = { [X]: 'attack', [Y]: 'heavy', [A]: 'dodge', [B]: 'shot', [RB]: 'vanish', [RT]: 'special', [UP]: 'power', [L3]: 'fly', 8: 'ult' };
const TEAM = { [LEFT]: 'tag', [R3]: 'team' };      // only in a tag team fight
const TECH = { [X]: 't:0', [Y]: 't:1', [B]: 't:2', [A]: 'auto', [RB]: 'demon', [LEFT]: 'human', [RIGHT]: 'feed', [DOWN]: 'bone' };
// which buttons can be picked on each screen, and the one to begin on
const SCREENS = {
  saga: ['#saga:not(:has(#songs)) button, #songs button', '#songs [aria-pressed=true], #sagaplay:not(:disabled), #sagarow [aria-pressed=true], #shelf button'], tale: ['#talepick:not([hidden]) button, #talewon.on button', '#talewon.on .go, #talepick button'],
  radio: ['#radio button', '#radioplay'],
  titan: ['#titan button', '#titango:not([hidden]), #titanno'],
  layout: ['#laybar button', '#laydone'],
  codex: ['#codex button', '#cxtabs [aria-pressed=true]'],
  darkroom: ['#darkroom button, #darkroom input, #darkroom .pslide', '#dktabs [aria-pressed=true]'],
  origins: ['#origins button', '#ortabs [aria-selected=true]'],
  race: ['#race button', '#racetabs [aria-selected=true]'],
  all: ['#all button', '#list [aria-current=true]'], bring: ['#bring button', '#nobring'], getapp: ['#getapp button', '#gotapp'], account: ['#account button, #account input', '#account:not([data-view=me]) #acrow button, #acgo, #acback'], net: ['#net button, #net input', '#netlist .go, #nettabs [aria-pressed=true]'], ultimate: ['#ultimate button', '#ultgrid [aria-pressed=true]'], fusion: ['#fusion button', '#fuseit, #elements [aria-pressed=true]'], poses: ['#poses button', '#poselist [aria-pressed=true]'], bounties: ['#bounties button', '#chest.full, #boardout'], skills: ['#skills button', '#skillgrid [aria-pressed=true]'], asked: ['#asked button', '#askyes'], spot: ['#spot button', '#spothere'], trader: ['#trader button', '#stock button'], menu: ['#menu button', '#begin'],
  map: ['.pin', null], maker: ['#maker .body button, #maker .body input:not([type=color]), #maker .foot button, #makebar button', '#maker .body [aria-pressed=true]'], first: ['#first button, #first input', '#first .go'],
  shop: ['#shop button', '#wares [aria-pressed=true], #goods [aria-pressed=true]'], top: ['#wtop button, #says:not([hidden]) button, #wboard, #event, #meet, #gpsoff, #radiogo', '#meet, #home'], home: ['#home0 button, #side button, #dock button', '#gift, #enter'],
};
const CSS = `body.pad :focus-visible:not(.picked){outline:none}body.pad .picked{outline:4px solid #fff!important;outline-offset:2px;box-shadow:0 0 0 9px #0d0b14!important;position:relative;z-index:1}body.pad .pin.picked{position:absolute;z-index:3;border-radius:8px;background:#0d0b14}body.pad #maker .picked,body.pad #list .picked{outline-offset:-4px;box-shadow:inset 0 0 0 7px #0d0b14!important}
body.pad :is(#pad,#wpad,#keys,#moves,#swap,#swapt),body.pad :is(#pad,#wpad,#keys,#moves,#swap,#swapt) *{visibility:hidden}`;

export function makePad(G, { dojo, first, world }) {
  const { view, sound } = G; document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  let index = -1, was = [], stale = new Set(), screen = '', step = '', picked = null, at = null, chosen = false, top = false, wait = 0, going = '', lock = null, lbHeld = false;
  const using = on => { if (document.body.classList.contains('pad') === on) return; document.body.classList.toggle('pad', on); if (on) awake(); else { lock?.release().catch(() => {}); lock = null; } };
  // a phone goes to sleep when nobody touches it, and a controller does not count as touching
  const awake = () => { if (document.hidden || lock && !lock.released) return; navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.classList.contains('pad')) awake(); });
  addEventListener('pointerdown', () => { using(false); still(); }, true);
  const still = () => { const e = world(), d = G.duel; if (lbHeld) { lbHeld = false; e?.stride.release(); } if (e) Object.assign(e.pad, { x: 0, y: 0, lx: 0, ly: 0, up: false, down: false, boost: false }); if (d) Object.assign(d.pad, { x: 0, y: 0, rise: 0, guard: false, charge: false }); };
  addEventListener('gamepaddisconnected', e => { if (e.gamepad.index !== index) return; index = -1; was = []; still(); using(false); G.duel?.pause(); });

  const pressed = b => !!b && (b.pressed || b.value > 0.5), tilt = (p, i) => { let x = p.axes[i] || 0, y = p.axes[i + 1] || 0; const l = Math.hypot(x, y); if (l < 0.2) return [0, 0]; const k = Math.min(1, (l - 0.2) / 0.75) / l; return [x * k, y * k]; };
  // the controller being used: whichever last had something pressed. The press that wakes it in a menu only shows the marker
  const find = () => { let list = []; try { list = [...navigator.getGamepads()].filter(p => p?.connected && p.buttons.length > 3); } catch {} const busy = list.find(p => p.buttons.some(pressed) || Math.hypot(...tilt(p, 0)) > 0.4 || Math.hypot(...tilt(p, 2)) > 0.4); if (busy) { const awake = document.body.classList.contains('pad'); if (busy.index !== index || !awake && !/fight|world/.test(screen)) { index = busy.index; was = where() === 'scene' ? [] : busy.buttons.map(pressed); } using(true); } return list.find(p => p.index === index); };

  // ---------- picking buttons. Places are measured in the game's own directions, which differ from the page's on a phone held upright
  const box = el => { const r = el.getBoundingClientRect(), [l, t, r2, b] = view.turned ? [r.top, innerWidth - r.right, r.bottom, innerWidth - r.left] : [r.left, r.top, r.right, r.bottom]; return { l, t, r: r2, b, x: (l + r2) / 2, y: (t + b) / 2 }; };
  const where = () => { if (G.freecam?.hides) return 'darkroom'; for (const d of ['asked', 'spot', 'titan', 'bounties', 'trader', 'net', 'skills', 'codex', 'poses', 'fusion', 'ultimate', 'all', 'bring', 'getapp', 'account', 'radio', 'menu']) if ($(d).open) return d; if ($('atlas').classList.contains('on')) return 'map'; if (document.body.classList.contains('shopping')) return 'shop'; if (document.body.classList.contains('making')) return 'maker'; if (document.body.classList.contains('racing')) return 'race'; if (G.layout.on) return 'layout'; if (first.on) return 'first'; if (G.story?.where) return G.story.where; if (G.duel?.on) return 'fight'; if (G.origins?.on && document.body.classList.contains('dojo')) return 'origins'; if (document.body.classList.contains('world')) return top ? 'top' : 'world'; return 'home'; };
  const choices = () => [...document.querySelectorAll(SCREENS[screen][0])].filter(e => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const holder = el => { for (let p = el.parentElement; p && p !== G.game; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflow)) return p; return null; };
  const show = el => { for (let p = holder(el); p; p = holder(p)) { const a = box(el), h = box(p), m = screen === 'map' ? 70 : 10, need = (lo, hi, L, H) => lo < L + m ? lo - L - m : hi > H - m ? hi - H + m : 0; p.scrollTop += need(a.t, a.b, h.t, h.b); p.scrollLeft += need(a.l, a.r, h.l, h.r); } };
  const pick = el => { if (picked !== el) { picked?.classList.remove('picked'); picked = el; } if (el) { el.classList.add('picked'); show(el); const b = box(el); at = [b.x, b.y]; } };
  const closest = (list, x, y) => { let best = null, d = 1e9; for (const e of list) { const b = box(e), q = Math.hypot(b.x - x, b.y - y); if (q < d) { d = q; best = e; } } return best; };
  // some screens redraw their buttons after every press: carry on from the same spot
  const settle = fresh => {
    const list = choices(); if (!fresh && picked && list.includes(picked) && (chosen || screen !== 'home')) return picked.classList.add('picked');
    if (!list.length) return pick(null); if (!fresh && chosen && at) return pick(closest(list, ...at));
    if (screen === 'map') { const m = box($('me')); return pick(closest(list, m.l, m.t)); }
    pick(list.find(e => e.matches(SCREENS[screen][1])) || list[0]);
  };
  const go = way => {
    chosen = true; if (!picked) return; if (picked.type === 'range' && /left|right/.test(way)) { way === 'left' ? picked.stepDown(3) : picked.stepUp(3); picked.dispatchEvent(new Event('change')); return; }
    const a = box(picked), home = holder(picked), flat = way === 'left' || way === 'right', sign = way === 'left' || way === 'up' ? -1 : 1; let best = null, low = 1e9;
    for (const e of choices()) { if (e === picked) continue; const b = box(e), ahead = (flat ? b.x - a.x : b.y - a.y) * sign, off = flat ? Math.max(0, b.t - a.b, a.t - b.b) : Math.max(0, b.l - a.r, a.l - b.r), drift = Math.abs(flat ? b.y - a.y : b.x - a.x); if (ahead < 6 || flat && screen !== 'map' && off > 40 && holder(e) === home) continue; if (screen === 'map' && drift > ahead * 1.6) continue; const score = ahead + off * 3 + (flat && off > 0 && screen !== 'map' ? 400 : 0) + drift * 0.3 + (holder(e) === home || screen === 'origins' ? 0 : 1500); if (score < low) { low = score; best = e; } }
    if (best) pick(best);
  };
  const press = () => { if (!picked || picked.disabled) return; chosen = true; if (screen === 'map') return picked.classList.contains('sel') ? $('go').click() : picked.click(); if (/^(text|password)$/.test(picked.type)) return picked.focus(); picked.click(); };
  const back = () => { if (screen === 'layout') return G.layout.close(); if (screen === 'darkroom') return G.freecam.room.back(); if (screen === 'saga' || screen === 'tale') G.story.back(); else if (screen === 'menu') G.duel.back(); else if (screen === 'map') $('shut').click(); else if (screen === 'origins') G.origins.close(); else if (screen === 'race') { if ($('raceout').className !== 'hide') G.kin.close(); } else if (screen === 'maker') { if (!first.on) G.maker.close(); } else if (screen === 'top') top = false; else if (screen === 'shop') $('shopout').click(); else if ($(screen)?.tagName === 'DIALOG') shut($(screen)); };
  const tab = d => { const t = [...document.querySelectorAll('#maker .tabs button')], i = t.findIndex(b => b.getAttribute('aria-selected') === 'true'); t[(i + d + t.length) % t.length].click(); chosen = false; settle(true); };

  return {
    step(dt) {
      const p = find(); if (!p) return; if (!document.body.classList.contains('pad')) { was = p.buttons.map(pressed); return; }
      const now = p.buttons.map(pressed), e = world(), d = G.duel; if (!document.body.classList.contains('world')) top = false;
      const scene = where(), part = scene === 'first' ? $('first').dataset.step : '', fresh = scene !== screen || part !== step; if (fresh) { if (screen === 'top' && scene !== 'world') top = false; screen = scene; step = part; chosen = false; picked?.classList.remove('picked'); picked = null; still(); now.forEach((v, i) => { if (v && was[i]) stale.add(i); }); going = 'held'; }
      // a button still down from the last screen does nothing until it is let go
      now.forEach((v, i) => { if (!v) stale.delete(i); }); const hit = i => now[i] && !was[i] && !stale.has(i), down = i => now[i] && !stale.has(i), [x, y] = tilt(p, 0), [lx, ly] = tilt(p, 2); if (now.some((v, i) => v && !was[i])) sound.unlock();
      if (screen === 'scene') { G.story.steer(...(x || y ? [x, y] : [(down(RIGHT) ? 1 : 0) - (down(LEFT) ? 1 : 0), (down(DOWN) ? 1 : 0) - (down(UP) ? 1 : 0)])); if (hit(A) || hit(X)) G.story.press(); if (hit(B) || hit(START)) G.story.skip(); }
      else if (screen === 'fight') { for (const i in FIGHT) if (hit(+i)) d.fight.press(down(LB) && (+i === RT && d.fight.soulmind?.ready ? 'bite' : TECH[i]) || FIGHT[i]); const pair = !!d.fight.team; if (pair) for (const i in TEAM) if (hit(+i)) d.fight.press(TEAM[i]); if (hit(R3) && !pair) d.fight.press('t:swap'); if (d.foe?.free && hit(L3) && down(LB)) return void (e.crowd.lock(), was = now); d.pad.boost = !!d.foe?.free && down(L3); Object.assign(d.pad, { x, y: -y, rise: -ly, guard: down(LB), charge: down(LT) }); if (!down(LB)) { if (hit(LEFT) && !pair || hit(RIGHT)) d.swap(); if (hit(DOWN)) d.swapTool(); } if (hit(START)) d.pause(); }
      else if (screen === 'world') {
        Object.assign(e.pad, { x, y, lx, ly, up: down(A), down: down(B) || down(LT), boost: down(RT) || down(RB) }); if (hit(A)) e.tap(); if (hit(R3)) e.ACT.beast(); if (hit(L3)) e.crowd.lock(); if (hit(X)) e.ACT.strike(); if (hit(Y)) e.ACT.cast(); if (hit(LB)) { if (e.stride.natures().length) { e.stride.press(); lbHeld = true; } else e.ACT.form(); } if (lbHeld && !down(LB)) { lbHeld = false; e.stride.release(); } if (hit(UP)) e.ACT.form(); if (hit(LEFT) || hit(RIGHT)) e.ACT.swap(); if (hit(DOWN)) G.radio.next(); if (hit(VIEW)) e.atlas(); if (hit(START)) top = true;
      } else {
        settle(fresh); const way = down(UP) ? 'up' : down(DOWN) ? 'down' : down(LEFT) ? 'left' : down(RIGHT) ? 'right' : Math.hypot(x, y) < 0.45 ? '' : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down';
        if (!way) going = ''; else if (going !== 'held') { if (way !== going) { going = way; wait = 0.36; go(way); } else if ((wait -= dt) <= 0) { wait = 0.12; go(way); } }
        const s = picked && (screen === 'map' ? $('scroll') : holder(picked)); if (s && screen !== 'maker') { s.scrollLeft += lx * 900 * dt; s.scrollTop += ly * 900 * dt; } else if (!e || document.body.classList.contains('dojo')) { dojo.controls.spin.x -= lx * dt * 0.45; dojo.controls.spin.y -= ly * dt * 0.3; }
        if (hit(A)) press(); else if (hit(B)) back(); else if (screen === 'map') { if (hit(RB) || hit(RT)) $('more').click(); if (hit(LB) || hit(LT)) $('less').click(); if (hit(X) && picked) { if (!picked.classList.contains('sel')) picked.click(); $('guide').click(); } if (hit(VIEW)) $('shut').click(); }
        else if (screen === 'shop') { if (hit(X)) $('trymoves').click(); if (hit(START)) $('shopout').click(); }
        else if (screen === 'maker') { if (hit(RB)) tab(1); if (hit(LB)) tab(-1); if (hit(X)) { const list = choices(), low = picked?.closest('.foot'), to = list.find(b => low ? b.matches('.body [aria-pressed=true]') : b.closest('.foot')); if (to) { chosen = true; pick(to); } } if (hit(START)) $('makebar').lastChild.click(); }
        else if (screen === 'home' && hit(X)) { G.hero.rest = 'Idle'; G.hero.attack(); } else if (screen === 'menu' && hit(START)) $('begin').click(); else if (screen === 'top' && hit(START)) top = false;
      }
      was = now;
    },
  };
}
