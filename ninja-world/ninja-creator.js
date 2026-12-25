// The character creator screen. It edits one outfit (see ninja-wardrobe.js), keeps it on this device and dresses the fighter live.
import { holds } from './saves.js';
import * as THREE from 'three';
import { HONORS, TAKES, honor } from './honors.js';
import { SLOTS, NEEDED, PATTERNS, SKINS, DYES, SHAPES, HAIRS, LOOKS, wearLook, buildHair, defaultOutfit, randomOutfit, loadWardrobe } from './ninja-wardrobe.js';
const KEY = 'ninja-outfit-v1', FOCUS = { rare: [1.22, 5.6], body: [1.02, 5.2], hair: [1.72, 2.7], look: [1.70, 1.9], head: [1.74, 2.9], face: [1.70, 2.0], neck: [1.45, 2.8], top: [1.20, 3.7], shoulder: [1.42, 2.7], arms: [1.20, 3.2], belt: [1.0, 3.0], legs: [.62, 3.7], feet: [.30, 2.4], back: [1.15, 4.6] };
const CSS = `#maker{display:none}body.making #maker{display:grid}body.making header,body.making #dock,body.making #side,body.making #card{display:none}
#maker{position:fixed;right:calc(-1*var(--r));padding-right:var(--r);top:0;bottom:0;width:calc(58% + var(--r));grid-template-rows:auto 1fr auto;background:#0d0b14;z-index:1}
#maker .tabs{display:flex;gap:4px;overflow-x:auto;padding:8px 8px 6px;scrollbar-width:none;overscroll-behavior:contain}#maker .tabs::-webkit-scrollbar{display:none}#maker .tabs button{min-height:42px;padding:0 12px;background:none;border-color:transparent;font-size:17px}#maker .tabs button[aria-selected=true]{background:#fff;color:#0d0b14}
#maker .body{overflow-y:auto;padding:4px 10px 12px;overscroll-behavior:contain;min-height:0}#maker .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
#maker .item{display:grid;justify-items:center;align-content:start;gap:2px;padding:4px 4px 7px;background:#24212c;border-color:transparent;min-height:112px;font-size:14px;line-height:1.1;text-align:center;overflow:hidden;white-space:normal}#maker .item canvas{position:static;width:76px;height:76px;cursor:inherit;pointer-events:none;touch-action:auto}#maker .item i{width:76px;height:76px;display:grid;place-items:center;font-style:normal;font-size:30px;color:#a99bdc}#maker .item[aria-pressed=true]{background:#2b2735;color:#fff;border-color:#ffd23f}
#maker h3{margin:12px 0 7px;font-size:17px;font-weight:600}#maker h3:first-child{margin-top:4px}#maker .sw{display:flex;flex-wrap:wrap;gap:7px}#maker .sw button,#maker .sw label{width:42px;height:42px;min-height:0;padding:0;border-radius:50%;border:2px solid #7b7488;flex:none;position:relative;overflow:hidden;display:grid;place-items:center;font-size:22px;cursor:pointer}#maker .sw button[aria-pressed=true]{border:3px solid #fff;box-shadow:0 0 0 2px #ffd23f}#maker .sw input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}#maker .sw label:focus-within{outline:3px solid #ffd23f;outline-offset:2px}
#maker .item{position:relative}#maker .item.master::after{content:'\\2605';position:absolute;right:6px;top:3px;color:#ffd23f;font-size:16px;line-height:1}#maker .full{display:flex;align-items:center;gap:8px;min-height:44px}#maker .full b{width:22px;height:22px;border-radius:50%;border:2px solid #fff}
#maker .tabs .rare{color:#ffd23f}#maker .tabs button.rare[aria-selected=true]{background:#ffd23f}#maker .sets{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:9px}#maker .set{--g:#ffd23f;position:relative;display:grid;justify-items:start;gap:3px;padding:0 0 8px;background:#1a1722;border:3px solid #2b2735;border-radius:4px;overflow:hidden;text-align:left;white-space:normal;color:#fff;line-height:1.1}
#maker .set i{width:100%;aspect-ratio:1.28;background:url(art/regalia.jpg) 0 0/300% 300%;clip-path:polygon(0 0,100% 0,100% 92%,0 100%)}#maker .set.locked i{filter:saturate(.55) brightness(.8)}#maker .set b{font:400 21px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;padding:0 9px;color:var(--g)}#maker .set span{font-size:14px;padding:0 9px}#maker .set u{display:block;width:calc(100% - 18px);height:7px;margin:3px 9px 0;background:#3a3546;transform:skewX(-20deg);overflow:hidden}#maker .set s{display:block;height:100%;background:var(--g)}#maker .set em{font-style:normal;font-size:13px;padding:0 9px;color:#cfc8dc}#maker .set[aria-pressed=true]{border-color:var(--g);background:#262130}#maker .set:not(.locked) em{color:var(--g)}
#maker .foot{border-top:2px solid #2b2735;padding:8px 10px 10px;display:grid;gap:8px}#maker .foot:empty{display:none}#maker .line{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;align-items:center;padding:2px}#maker .foot .sw{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:3px}#maker .line button{min-height:42px;padding:0 11px;display:flex;align-items:center;gap:7px;background:#2b2735;font-size:16px}#maker .line button[aria-pressed=true]{background:#fff}#maker .line button b{width:20px;height:20px;border-radius:50%;border:2px solid #fff}#maker .line button[aria-pressed=true] b{border-color:#0d0b14}
#maker .row{display:flex;flex-wrap:wrap;gap:7px}#maker .row button{background:#2b2735}#maker .row button[aria-pressed=true]{background:#fff}#maker input[type=text]{font:inherit;font-size:18px;height:44px;border-radius:6px;border:2px solid #8f889f;background:#07060b;color:#fff;padding:0 10px;width:min(260px,100%);box-sizing:border-box}#maker input[type=range]{width:min(320px,100%);height:36px;accent-color:#ffd23f}
#makebar{display:none;position:fixed;left:10px;bottom:10px;gap:6px;max-width:calc(42% - 16px);z-index:1}body.making #makebar{display:flex}#makebar button{min-height:44px;padding:0 11px}
#makename{display:none;position:fixed;left:16px;top:12px;max-width:38%;font:400 clamp(24px,4.4cqw,44px)/1 Bangers,Impact,sans-serif;-webkit-text-stroke:5px #0d0b14;paint-order:stroke fill;overflow-wrap:anywhere;pointer-events:none}body.making #makename{display:block}
@container (orientation:portrait){#maker{width:100%;top:46%}#makebar{bottom:calc(54% + 8px);max-width:none}#makename{max-width:80%}}`;

export function creator({ game, renderer, hero, honors, onOpen, onClose, onBusy, onLoad, onWear, sound }) {
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const k in props) k.startsWith('aria') || k === 'role' ? e.setAttribute(k, props[k]) : k === 'css' ? e.style.cssText = props[k] : e[k] = props[k]; e.append(...kids); return e; };
  document.head.append(el('style', { textContent: CSS }));
  const tabs = el('div', { className: 'tabs', role: 'tablist' }), body = el('div', { className: 'body' }), foot = el('div', { className: 'foot' }), root = el('div', { id: 'maker' }, tabs, body, foot), title = el('div', { id: 'makename' }), bar = el('div', { id: 'makebar' }); game.append(root, title, bar);
  let W = null, loading = null, o = null, alias = '', tab = 'body', chip = -1, past = [], job = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.slots) o = { ...defaultOutfit(), ...s }; else if (typeof s?.name === 'string') alias = s.name.slice(0, 16); } catch {}
  // the original ninja wears no outfit, but can have a name
  const saved = () => o || (alias ? { v: 1, name: alias } : null);
  const save = () => { if (holds()) try { saved() ? localStorage.setItem(KEY, JSON.stringify(saved())) : localStorage.removeItem(KEY); } catch {} };
  const ready = () => loading ||= loadWardrobe('wardrobe.glb', { onProgress: e => { onLoad?.(e.loaded); onBusy?.(`Loading the clothes, ${(e.loaded / 1048576).toFixed(1)} MB`); } }).then(w => { W = w; onBusy?.(''); return w; }).catch(e => { loading = null; onBusy?.(''); throw e; });
  // `o` is what the player chose. What is worn leaves out exclusive pieces they do not hold (any more). `trying` is a set they only try on: never saved, never sent
  let trying = null; const worn = () => honors && o ? honors.fit(o) : o, asSet = h => { const q = JSON.parse(JSON.stringify(o)); q.colors = [...h.colors]; q.slots = Object.fromEntries(Object.entries(h.slots).map(([s, n]) => [s, { n }])); q.regal = { id: h.id }; return q; };
  const wear = () => { hero.dress(W.build(trying ? honors.fit(asSet(trying), () => true) : worn())); title.textContent = o.name || 'Ninja'; last = trying ? '' : JSON.stringify(worn()); }; let last = '';
  // every change goes through here, so it can be undone
  const change = (fn, redraw = true) => { trying = null; past.push(JSON.stringify(o)); if (past.length > 60) past.shift(); fn(); wear(); onWear?.(); save(); if (redraw) paint(); bar.children[1].disabled = false; };

  // ---------- little pictures of each piece, drawn a few per frame
  const S = 152, rt = new THREE.WebGLRenderTarget(S, S, { samples: 4 }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .05, 20), px = new Uint8Array(S * S * 4), lut = Uint8Array.from({ length: 256 }, (_, i) => { const x = i / 255; return Math.round(255 * (x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055)); }), shots = new Map();
  const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 195, 255, 255, 255]), 6, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), plain = new THREE.MeshToonMaterial({ gradientMap: ramp }), sun = new THREE.DirectionalLight('#fff', 2.4); sun.position.set(-2, 3, 4); scene.add(sun, new THREE.HemisphereLight('#ffffff', '#98919f', 1.7));
  function shoot(slot, name, target) {
    const cs = o.slots[slot]?.n === name && o.slots[slot]?.c || o.colors, key = [slot, name, ...(slot === 'hair' ? [o.hairTip, o.skin] : slot === 'eyes' || slot === 'mark' ? [o.skin, o.iris] : cs)].join(); let img = shots.get(key);
    if (!img) {
      const add = [], put = (g, m) => { const q = new THREE.Mesh(g, m); scene.add(q); add.push(q); return g; }; let box;
      if (slot === 'hair' || slot === 'eyes' || slot === 'mark') { const h = W.preview('base', 'head', o.colors), c = h.attributes.color, k = new THREE.Color(o.skin); for (let i = 0; i < c.count; i++) c.setXYZ(i, k.r, k.g, k.b); put(h, mat); if (slot !== 'hair') { put(W.preview('eyes', slot === 'eyes' ? name : o.eyes, ['#17141f', '#000', '#000']), mat); if (slot === 'mark' && name) put(W.preview('mark', name, o.colors), mat); } else { put(W.preview('eyes', o.eyes, ['#17141f', '#000', '#000']), mat); plain.color.set(o.hairTip); put(buildHair(name, 'all', W.get('base', 'scalp'), W.bones), plain); } box = slot === 'hair' ? new THREE.Box3(new THREE.Vector3(-.26, 1.52, -.26), new THREE.Vector3(.26, 2.10, .26)) : new THREE.Box3(new THREE.Vector3(-.12, 1.58, 0), new THREE.Vector3(.12, 1.82, .14)); }
      else { const g = put(W.preview(slot, name, cs), mat); box = g.boundingBox; }
      const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() * .5 / Math.sin(12 * Math.PI / 180) * .86, a = slot === 'back' ? Math.PI - .45 : slot === 'eyes' || slot === 'mark' ? 0 : slot === 'hair' ? .75 : .42; cam.position.set(c.x + Math.sin(a) * r, c.y + r * .12, c.z + Math.cos(a) * r); cam.lookAt(c); sun.position.set(cam.position.x - 2, 4, cam.position.z * 2);
      const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, S, S, px); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); renderer.shadowMap.autoUpdate = sh;
      for (const m of add) { scene.remove(m); m.geometry.dispose(); }
      img = new ImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, j = ((S - 1 - y) * S + x) * 4, A = px[j + 3]; for (let k = 0; k < 3; k++) img.data[i + k] = lut[A ? Math.min(255, px[j + k] * 255 / A) : 0]; img.data[i + 3] = A; }
      if (shots.size > 700) shots.clear(); shots.set(key, img);
    }
    target.getContext('2d').putImageData(img, 0, 0);
  }
  let queue = []; const pump = () => { const id = ++job, tick = () => { if (id !== job) return; const t = performance.now(); while (queue.length && performance.now() - t < 9) { const q = queue.shift(); if (q[2].isConnected) shoot(...q); } if (queue.length) requestAnimationFrame(tick); }; tick(); };

  // ---------- controls
  const swatches = (list, now, set, any = true) => { const d = el('div', { className: 'sw' }); for (const c of list) d.append(el('button', { css: `background:${c}`, 'aria-label': `Colour ${c}`, 'aria-pressed': now?.toLowerCase() === c, onclick: () => set(c) })); if (any) { let t = 0; const i = el('input', { type: 'color', value: now || '#ffffff', 'aria-label': 'Pick any colour', onchange: e => set(e.target.value) }); d.append(el('label', { css: 'background:conic-gradient(#f33,#fd3,#3d6,#3cf,#63f,#f3a,#f33)' }, i)); } return d; };
  const item = (slot, name, label, on, pick) => { const c = name === null ? el('i', { textContent: '\u2715' }) : el('canvas', { width: S, height: S }); const b = el('button', { className: 'item', 'aria-pressed': on, onclick: pick }, c, label); if (W.get(slot, name)?.it.m) b.classList.add('master'); if (name !== null) queue.push([slot, name, c]); return b; };
  const grid = (...a) => el('div', { className: 'grid' }, ...a), head = t => el('h3', { textContent: t });
  function paint(fresh = false) {
    const y = body.scrollTop, x = tabs.scrollLeft, fx = [...foot.children].map(c => c.scrollLeft); queue = []; body.replaceChildren(); foot.replaceChildren();
    if (!tabs.children.length) for (const [k, t] of [['rare', 'Exclusive'], ['body', 'Body'], ['hair', 'Hair'], ['look', 'Face'], ...SLOTS]) tabs.append(el('button', { textContent: t, role: 'tab', className: k === 'rare' ? 'rare' : '', onclick: () => { tab = k; chip = -1; if (trying) { trying = null; wear(); } if (k === 'rare') honors?.refresh().then(() => { if (isOpen && tab === 'rare') paint(); }); paint(true); } }));
    [...tabs.children].forEach((b, i) => { const k = ['rare', 'body', 'hair', 'look', ...SLOTS.map(s => s[0])][i]; b.setAttribute('aria-selected', k === tab); if (fresh && k === tab) tabs.scrollTo({ left: b.offsetLeft - tabs.clientWidth / 2 + b.offsetWidth / 2 }); });
    if (tab === 'rare') exclusive();
    else if (tab === 'body') {
      const n = el('input', { type: 'text', maxLength: 16, value: o.name, 'aria-label': 'Name', onchange: e => change(() => { o.name = e.target.value.trim() || 'Ninja'; }, false) });
      body.append(head('Name'), n, head('Full outfits'), el('div', { className: 'row' }, ...LOOKS.map(L => el('button', { className: 'full', 'aria-pressed': L.colors.every((c, i) => c === o.colors[i]) && o.slots.top?.n === L.slots.top.n, onclick: () => change(() => { wearLook(o, L); delete o.regal; }) }, el('b', { css: `background:linear-gradient(135deg,${L.colors[0]} 0 40%,${L.colors[1]} 40% 70%,${L.colors[2]} 70%)` }), L.name))), head('Build'), el('div', { className: 'row' }, ...Object.keys(SHAPES).map(s => el('button', { textContent: s, 'aria-pressed': o.shape === s, onclick: () => change(() => { o.shape = s; }) }))),
        head('Height'), el('input', { type: 'range', min: .88, max: 1.12, step: .01, value: o.height, 'aria-label': 'Height', onchange: e => change(() => { o.height = +e.target.value; }, false) }), head('Skin'), swatches(SKINS, o.skin, c => change(() => { o.skin = c; })),
        ...['Main colour of the outfit', 'Second colour', 'Trim'].flatMap((t, i) => [head(t), swatches(DYES, o.colors[i], c => change(() => { o.colors[i] = c; }))]),
        head('Start over'), el('div', { className: 'row' }, el('button', { textContent: 'Default outfit', onclick: () => change(() => { o = { ...defaultOutfit(), name: o.name }; }) }), ...(after ? [] : [el('button', { textContent: 'Play as the original ninja', onclick: () => { api.reset(); close(); } })])));
    } else if (tab === 'hair') body.append(grid(...Object.keys(HAIRS).map(h => item('hair', h, h, o.hair === h, () => change(() => { o.hair = h; })))), head('Hair colour'), swatches(DYES, o.hairTip, c => change(() => { o.hairTip = c; const k = new THREE.Color(c).multiplyScalar(.35); o.hairRoot = '#' + k.getHexString(); })), head('Root colour'), swatches(DYES, o.hairRoot, c => change(() => { o.hairRoot = c; })));
    else if (tab === 'look') body.append(head('Eyes'), grid(...W.items('eyes').map(i => item('eyes', i.n, i.n, o.eyes === i.n, () => change(() => { o.eyes = i.n; })))), head('Eye colour'), swatches(['#35e0e6', '#2f7fe0', '#3f9a4a', '#a9cc3b', '#f0b440', '#f0633a', '#d22b3c', '#9a5be0', '#8c5a33', '#5a2d1c', '#aeb4c2', '#1b1c26'], o.iris, c => change(() => { o.iris = c; })), head('Scars and face paint'), grid(item('mark', null, 'None', !o.mark, () => change(() => { o.mark = ''; })), ...W.items('mark').map(i => item('mark', i.n, i.n, o.mark === i.n, () => change(() => { o.mark = i.n; })))));
    else {
      const now = o.slots[tab], put = n => change(() => { if (n === null) delete o.slots[tab]; else o.slots[tab] = { ...(now || {}), n }; });
      body.append(grid(...(NEEDED[tab] ? [] : [item(tab, null, 'None', !now, () => put(null))]), ...[...HONORS.filter(h => h.own[tab] && honors?.has(h.id)).map(h => ({ n: h.own[tab] })), ...W.items(tab)].map(i => item(tab, i.n, i.n, now?.n === i.n, () => put(i.n)))));
      if (now && worn().slots[tab]?.n === now.n) {
        const cs = now.c || o.colors, line = el('div', { className: 'line' }, ...['Main', 'Second', 'Trim'].map((t, i) => el('button', { 'aria-pressed': chip === i, onclick: () => { chip = chip === i ? -1 : i; paint(); } }, el('b', { css: `background:${cs[i]}` }), t)), el('button', { textContent: 'Pattern', 'aria-pressed': chip === 3, onclick: () => { chip = chip === 3 ? -1 : 3; paint(); } }));
        if (now.c) line.append(el('button', { textContent: 'Match outfit', onclick: () => change(() => { delete now.c; }) })); foot.append(line);
        if (chip === 3) foot.append(el('div', { className: 'line' }, ...PATTERNS.map(p => el('button', { textContent: p[0].toUpperCase() + p.slice(1), 'aria-pressed': (now.p || W.get(tab, now.n)?.it.pat || 'plain') === p, onclick: () => change(() => { now.p = p; }) }))));
        else if (chip >= 0) foot.append(swatches(DYES, cs[chip], c => change(() => { now.c = [...cs]; now.c[chip] = c; })));
      }
    }
    body.scrollTop = fresh ? 0 : y; tabs.scrollLeft = fresh ? tabs.scrollLeft : x; [...foot.children].forEach((c, i) => { c.scrollLeft = fx[i] || 0; }); if (fresh) { const s = body.querySelector('.item[aria-pressed=true]'); if (s) body.scrollTop = Math.max(0, s.offsetTop - body.offsetTop - body.clientHeight / 2 + 60); }
    pump();
  }
  // the exclusive outfits: a card each. An earned one goes on with one press and can then be mixed piece by piece, the others can be tried on
  function exclusive() {
    const on = trying || HONORS.find(h => honors.has(h.id) && o.slots.top?.n === h.slots.top && (o.regal?.id === h.id || Object.entries(h.own).some(([s, n]) => o.slots[s]?.n === n))) || honor(o.regal?.id), mine = on && honors.has(on.id);
    body.append(el('div', { className: 'sets' }, ...HONORS.map((h, i) => {
      const got = honors.has(h.id), [n, need] = honors.progress(h.id), k = h.kind === 'place' ? n ? Math.min(1, need / n) : 0 : Math.min(1, n / need), b = el('button', { className: `set${got ? '' : ' locked'}`, 'aria-pressed': on === h, onclick: () => { if (got) return change(() => { o = asSet(h); }); trying = trying === h ? null : h; wear(); onWear?.(); sound?.play('guard'); paint(); } },
        el('i', { css: `background-position:${i % 3 * 50}% ${(i / 3 | 0) * 50}%` }), el('b', { textContent: h.name }), el('span', { textContent: TAKES[h.kind](h.need) }), el('u', { ariaHidden: 'true' }, el('s', { css: `width:${(got ? 1 : k) * 100}%` })), el('em', { textContent: got ? 'Yours' : h.kind === 'place' ? n ? `You are number ${n}` : 'No place yet' : `${n}/${need}` })); b.style.setProperty('--g', h.glow); b.dataset.set = h.id; return b;
    })));
    if (on && mine) foot.append(el('div', { className: 'line' }, el('button', { textContent: on.living, 'aria-pressed': o.regal?.id === on.id, onclick: () => change(() => { if (o.regal?.id === on.id) delete o.regal; else o.regal = { id: on.id }; }) }), ...Object.entries(on.own).map(([s, n]) => el('button', { textContent: n, 'aria-pressed': o.slots[s]?.n === n, onclick: () => change(() => { if (o.slots[s]?.n !== n) o.slots[s] = { n }; else if (NEEDED[s]) o.slots[s] = { n: NEEDED[s] }; else delete o.slots[s]; }) }))));
  }
  let tries = 0; bar.append(
    el('button', { textContent: 'Random', onclick: () => change(() => { o = randomOutfit(W, { name: o.name }); }) }),
    el('button', { textContent: 'Undo', disabled: true, onclick: () => { trying = null; if (!past.length) return; o = JSON.parse(past.pop()); wear(); save(); paint(); bar.children[1].disabled = !past.length; } }),
    el('button', { textContent: 'Moves', onclick: () => { const m = ['Combo', 'Kick', 'Backflip', 'Run', 'Special'][tries++ % 5]; hero.rest = 'Idle'; m === 'Combo' ? hero.combo() : m === 'Special' ? hero.special() : hero.play(m); if (m === 'Run') setTimeout(() => { if (hero.current === 'Run') hero.play('Idle'); }, 2500); } }),
    el('button', { textContent: 'Done', className: 'go', onclick: () => close() }));
  let isOpen = false, after = null; const close = () => { if (!isOpen) return; isOpen = false; job++; if (trying) { trying = null; wear(); } document.body.classList.remove('making'); hero.travel = true; hero.rest = 'Idle'; hero.play('Idle'); save(); onClose?.(); const f = after; after = null; f?.(); };
  const api = {
    get open() { return isOpen; }, get outfit() { return worn(); }, get saved() { return saved(); }, get name() { return o?.name || alias || 'Ninja'; }, rename(s) { s = String(s).trim().slice(0, 16) || 'Ninja'; if (o) o.name = s; else alias = s; save(); }, get focus() { return FOCUS[tab]; }, close, wardrobe: () => W,
    load: ready,
    // name: a new name to start with. done: what the last button says. onDone: called once when the creator closes
    async show({ name = '', done = 'Done', onDone = null, tab: t = '' } = {}) { await ready(); if (t) { tab = t; chip = -1; } if (!o) o = { ...defaultOutfit(), ...(alias ? { name: alias } : {}) }; if (name) o.name = name; after = onDone; bar.lastChild.textContent = done; isOpen = true; document.body.classList.add('making'); hero.travel = false; onOpen?.(); wear(); save(); paint(true); },
    // a place was won or lost: what is worn follows it
    refit() { if (!W || !o || trying) return; const k = JSON.stringify(worn()); if (k === last) return; wear(); if (isOpen) paint(); },
    // put the saved character back on when the game starts
    async restore() { if (!o) return; await ready(); wear(); },
    // put on an outfit brought over from somewhere else
    async adopt(s) { if (s?.v === 1 && !s.slots && s.name) return api.rename(s.name); if (!s || s.v !== 1 || !s.slots) throw new Error('Not an outfit'); o = { ...defaultOutfit(), ...s }; past = []; await ready(); wear(); save(); },
    // back to the original ninja
    reset() { alias = o?.name || alias; o = null; past = []; save(); hero.dress(null); },
  };
  return api;
}
