// Starts the game and switches between its two parts: the dojo (home screen, creator, forms, practice) and the open world.
import { makePacer } from './pace.js';
import { prepare, ready, installButton, stayFresh } from './app.js';
import { song } from './song.js';
import { makeVolume } from './volume.js';
import { listen, arrived, idle } from './press.js';
import { makeUi } from './ui.js';
import { arrive, makeAccount } from './account.js';
const $ = id => document.getElementById(id), KEY = 'ninja-game-v1';
const start = async saved => { try {
  await prepare(); await arrive();
  const game = $('game'), touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // This is a landscape game. On a phone held upright, everything is drawn a quarter turn round, so it always fills the screen sideways.
  // view.left and view.right are the strips beside the camera cutout: the picture covers them, the buttons stay out.
  const view = { turned: false, w: 1, h: 1, left: 0, right: 0, x: e => view.turned ? e.clientY : e.clientX, y: e => view.turned ? innerWidth - e.clientX : e.clientY };
  const measure = () => { view.turned = touch && innerHeight > innerWidth && innerWidth < 600; view.w = view.turned ? innerHeight : innerWidth; view.h = view.turned ? innerWidth : innerHeight; game.classList.toggle('turned', view.turned); game.style.width = view.w + 'px'; game.style.height = view.h + 'px';
    const s = getComputedStyle($('edges')); view.left = parseFloat(view.turned ? s.paddingTop : s.paddingLeft) || 0; view.right = parseFloat(view.turned ? s.paddingBottom : s.paddingRight) || 0; game.style.setProperty('--l', view.left + 'px'); game.style.setProperty('--r', view.right + 'px'); }; measure();
  // how far each part of the game has come, and its share of the loading bar
  const SHARE = { hero: 30, rival: 16, clothes: 32, world: 16, warm: 6 }, come = {}, loaded = (part, k) => { come[part] = Math.max(come[part] || 0, Math.min(1, k)); $('bar').firstElementChild.style.width = Object.entries(come).reduce((s, [p, k]) => s + SHARE[p] * k, 4) + '%'; };
  const breathe = () => new Promise(r => setTimeout(r, 20));
  const THREE = await import('three'), { loadNinja, RIVAL } = await import('./ninja-fighter.js'), { CombatFX, SIGNATURES } = await import('./ninja-specials.js'), { Sound } = await import('./ninja-sound.js'), { makeStage } = await import('./stage.js'), { makeDuel, open, shut } = await import('./duel.js'), { makeGrowth } = await import('./demon.js'), { makeScars } = await import('./horror.js'), { makeDojo } = await import('./dojo.js'), { makeExplore } = await import('./explore.js'), { makeFirst } = await import('./first.js'), { makeTraining, mend } = await import('./train.js'), { makePad } = await import('./pad.js'), { makeArmory } = await import('./armory.js'), { makeBond } = await import('./bond.js'), { makeBrands } = await import('./brands.js'), { makeCodex } = await import('./codex.js'), { GRADES } = await import('./rivals.js'), { makeMotion } = await import('./motion.js'), { makeOnline } = await import('./online.js'), { makeSkills } = await import('./skills.js'), { pack, unpack } = await import('./saves.js'), { makePoses, teach } = await import('./poses.js'), { makeLineage } = await import('./lineage.js'), { makeTechs } = await import('./techs.js'), { makeFusion } = await import('./fusion.js'), { makeUltimate } = await import('./ultimate.js'), { makeMemory, teachCounters } = await import('./memory.js'), { makeCutin } = await import('./cutin.js'), { makeStory } = await import('./story.js'), { makeGrind, carry } = await import('./grind.js'), { makeHunt } = await import('./bounty.js'), { makeOrigins } = await import('./origins.js'), { makeLayout } = await import('./layout.js'), { makeBuild } = await import('./build.js'), { makeRadio } = await import('./radio.js'), { makePupils } = await import('./pupils.js');

  const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); const pacer = makePacer(Math.min(devicePixelRatio, 2), r => { renderer.setPixelRatio(r); renderer.setSize(view.w, view.h, false); }); renderer.setPixelRatio(pacer.ratio); renderer.shadowMap.enabled = true; renderer.setSize(view.w, view.h, false);
  // A new player has nothing saved on this device yet, or closed the game before opening the scroll.
  let fresh = !saved?.game; try { fresh &&= !['ninja-outfit-v1', 'ninja-world-v1', KEY].some(k => localStorage.getItem(k)); } catch {}
  let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} if (saved?.game) kept = saved.game; kept = mend(carry(kept));
  const G = {
    game, touch, calm, view, renderer, breathe, loaded, camera: new THREE.PerspectiveCamera(30, 1, 0.1, 200), stage: makeStage(), sound: new Sound(), rival: null, duel: null, maker: null,
    level: Math.min(300, Math.max(1, Math.round(+kept.level) || 1)), difficulty: [0, 1, 2].includes(kept.difficulty) ? kept.difficulty : 1, beaten: new Set(Array.isArray(kept.beaten) ? kept.beaten : []), power: SIGNATURES[kept.power] ? kept.power : null, xp: Math.max(0, +kept.xp || 0), fresh: fresh || kept.fresh === true, framing: 0,
    keep: () => ({ level: G.level, difficulty: G.difficulty, beaten: [...G.beaten], muted: G.sound.muted, power: G.power, xp: G.xp, fresh: G.fresh, ...G.grind.keep(), ...(G.hunt ? G.hunt.keep() : { hunt: kept.hunt }), ...G.armory.keep(), ...G.brands.keep(), ...G.bond.keep(), ...G.skills.keep(), ...G.poses.keep(), ...G.kin.keep(), ...G.demon.keep(), ...G.horror.keep(), ...G.build.keep(), ...G.techs.keep(), ...G.fusion.keep(), ...G.ultimate.keep(), ...G.memory.keep(), ...G.layout.keep(), ...(G.radio ? G.radio.keep() : { radio: kept.radio }), ...(G.story ? G.story.keep() : { story: kept.story }), ...(G.tag ? G.tag.keep() : { mate: G.mateKept }), ...(G.gore ? G.gore.keep() : { gore: G.goreKept }), ...(G.pupils ? G.pupils.keep() : { pupils: kept.pupils }), waves: G.online?.waves.best || G.wavesKept, charms: [...G.charms], events: G.eventsKept, ...(G.explore ? G.explore.camps.keep() : { camps: G.campsKept }), ...(G.explore ? G.explore.titans.keep() : { titans: G.titansKept }) }), goreKept: kept.gore !== false, campsKept: kept.camps || [], wavesKept: kept.waves, titansKept: kept.titans || [], mateKept: kept.mate, eventsKept: kept.events && typeof kept.events === 'object' ? kept.events : {}, save() { try { localStorage.setItem(KEY, JSON.stringify(G.keep())); } catch {} },
    signature: el => SIGNATURES[el], busy(t, s = 0) { $('msg').textContent = t; if (s) setTimeout(() => { if ($('msg').textContent === t) $('msg').textContent = ''; }, s * 1000); },
    stageSound(s, f) { const S = G.sound; if (s === 'gather') S.play('gather', { level: f.level }); const n = G.dojo?.ninja === G.rival && G.rival || G.hero; if (S.takes) S.yell(n, s, f, n === G.hero); else if (s === 'strain') S.play('roar', { depth: G.dojo?.ninja === G.rival && G.rival ? 0.95 : 0.25, level: f.level }); if (s === 'burst') S.play('burst', { level: f.level }); if (s === 'down') S.play('down'); },
    fullscreen() { if (touch && !document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); },
  };
  G.motion = makeMotion(calm); const { stage, sound, camera } = G; G.fx = new CombatFX(stage.scene); sound.muted = !!kept.muted;
  G.hero = await loadNinja('ninja.glb', { onProgress: e => loaded('hero', e.loaded / 7061832) }); loaded('hero', 1); stage.scene.add(G.hero.object); G.training = makeTraining(G); G.grind = makeGrind(G, kept.grind); G.armory = makeArmory(G, kept, GRADES); G.brands = makeBrands(G, kept.brands); G.bond = makeBond(G, kept.bond); G.skills = makeSkills(G, kept.skills); G.poses = makePoses(G, kept.pose); G.kin = makeLineage(G, kept); G.demon = makeGrowth(G, kept.demon); G.horror = makeScars(G, kept.horror); G.build = makeBuild(G, kept.build); G.techs = makeTechs(G, kept.techs); G.fusion = makeFusion(G, kept.fusion); G.ultimate = makeUltimate(G, kept.ult); G.layout = makeLayout(G, kept.layout); G.hunt = makeHunt(G, kept.hunt); G.charms = new Set(Array.isArray(kept.charms) ? kept.charms : []); G.memory = makeMemory(G, kept.memory); G.cutin = makeCutin(G); G.radio = makeRadio(G, kept.radio); G.pupils = makePupils(G, kept.pupils); const dojo = G.dojo = makeDojo(G), first = makeFirst(G);

  let mode = dojo, explore = null; const setMode = m => { if (m === mode) return; mode.exit(); mode = m; if (m !== dojo && !G.story?.singing) song.leave(); m.enter(); pacer.reset(); };
  dojo.enter(); G.kin.settle(); G.grind.paint(); G.hunt.paint(); if (G.fresh) first.start(); const clothesIn = G.maker.restore().then(() => G.maker.load()).catch(e => { console.error(e); G.busy('Your outfit did not load. Check your connection and reload.', 5); });

  // ---------- sound, sleep and touch
  for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, () => sound.unlock(), true);
  // music asked for while the sound was off
  G.soundOn = () => { sound.muted = false; showMute(); G.save(); };
  const saveAll = () => { G.save(); explore?.save(); }; addEventListener('pagehide', saveAll); document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.sleep(); G.duel?.drop(); saveAll(); } else if (sound.ctx) sound.unlock(); });
  const mutes = document.querySelectorAll('.mute'), showMute = () => mutes.forEach(b => { b.textContent = sound.muted && !song.on ? 'Sound off' : 'Sound on'; }); showMute(); song.watch(showMute); mutes.forEach(b => { b.onclick = () => { sound.muted = song.on || !sound.muted; song.hush(); if (sound.muted) sound.charge(false); showMute(); G.save(); }; }); makeVolume($('side'));
  addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('#scroll,#maker,#racepage,#orpage,nav,dialog,.rack,#sagarow,#songs .list,#tracks,#pupils,.pickers')) e.preventDefault(); }, { passive: false });
  const closeTop = () => { if (G.layout.on) { G.layout.close(); return true; } const d = ['codex', 'pupils', 'asked', 'spot', 'waves', 'titan', 'bounties', 'trader', 'net', 'skills', 'poses', 'fusion', 'ultimate', 'all', 'bring', 'getapp', 'account', 'radio'].map($).find(d => d.open); if (d) shut(d); else if (G.story?.back()) return true; else if (G.kin.on && !first.on) { G.kin.close(); return true; } else if (G.origins?.on && mode === dojo) { G.origins.close(); return true; } return !!d; };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !closeTop()) { if ($('menu').open) G.duel.back(); else explore?.market.close(); } }); $('shade').onclick = closeTop;
  const fit = () => { measure(); renderer.setSize(view.w, view.h, false); if (mode === dojo) dojo.place(); explore?.size(); };
  // An iPhone can report the old size for a moment after it is turned or the app opens.
  const refit = () => { fit(); for (const t of [250, 1000]) setTimeout(() => { if (view.w !== (view.turned ? innerHeight : innerWidth) || view.h !== (view.turned ? innerWidth : innerHeight)) fit(); }, t); }; addEventListener('resize', refit); addEventListener('orientationchange', refit); addEventListener('pageshow', refit);

  // ---------- moving between the two parts
  const fade = f => { sound.play('bigswing'); G.motion.wipe(f); };
  // nobody goes out without a power: the scroll comes first
  let going = false; const enter = then => { if (!explore || going) return; if (!G.power) return $('gift').click(); going = true; G.fullscreen(); fade(() => { going = false; setMode(explore); then?.(); }); };
  const atHome = () => { const c = document.body.classList; return c.contains('dojo') && !document.querySelector('dialog[open]') && !['world', 'making', 'racing', 'first', 'fighting', 'shopping', 'saga', 'taling', 'origins'].some(k => c.contains(k)) && !G.duel?.on && !explore?.market.on; }; listen(atHome);
  $('enter').onclick = () => enter(); $('drills').onclick = () => enter(() => explore.visit(explore.hall)); $('toshop').onclick = () => enter(() => { explore.visit(explore.shop); explore.trade(); }); $('home').onclick = () => fade(() => setMode(dojo)); 
  // Origins from the world: the ninja stands in the dojo meanwhile, and goes back to the same spot
  $('worigins').onclick = () => { if (going) return; going = true; fade(() => { going = false; setMode(dojo); G.origins.show(undefined, 'world'); }); };
  G.formPicked = n => { if (G.hero.form && !G.hero.transforming) { G.hero.transform(n); } };

  installButton({ open, shut }); G.codex = makeCodex(G, { open, shut });

  // ---------- bring in what was saved on the older pages, or on another device
  $('import').onclick = () => { $('code').value = ''; $('brought').textContent = ''; open($('bring')); }; $('nobring').onclick = () => shut($('bring'));
  const joinGame = g => { g = mend(carry(g)); G.grind.join(g); G.hunt.join(g); if (Array.isArray(g.beaten)) for (const i of g.beaten) if (explore?.rings.some(r => r.i === i)) G.beaten.add(i); if (SIGNATURES[g.power] && !G.power) { G.power = g.power; G.xp = 0; } if (g.power === G.power) G.xp = Math.max(G.xp, +g.xp || 0); G.grind.paint(); G.armory.join(g); G.brands.join(g); G.bond.join(g); G.skills.join(g); explore?.camps.read(g.camps); explore?.titans.read(g.titans); G.poses.join(g); G.kin.join(g); G.demon.join(g); G.horror.join(g); G.build.join(g); G.techs.join(g); G.fusion.join(g); G.ultimate.join(g); G.memory.join(g); G.layout.join(g); G.story.join(g); G.radio.join(g); G.pupils.join(g); if (G.tag) G.tag.join(g); else G.mateKept = g.mate; if (G.online) G.online.waves.read(g.waves); else G.wavesKept = g.waves || G.wavesKept; if (Array.isArray(g.charms)) for (const c of g.charms) G.charms.add(c); for (const k in g.events || {}) if (Number.isFinite(g.events[k])) G.eventsKept[k] = Math.max(G.eventsKept[k] || 0, g.events[k]); dojo.show(Math.round(+g.level) || 1); };
  $('dobring').onclick = async () => {
    const say = t => { $('brought').textContent = t; }; let d; try { d = unpack($('code').value); } catch { return say('That is not a ninja code. Copy it again from the old page and paste all of it.'); }
    if (d.world && !explore) return say('The world is still loading. Try again in a moment.'); const done = []; $('dobring').disabled = true;
    try { if (d.outfit) { say('Getting the clothes ready'); await G.maker.adopt(d.outfit); done.push(`your ninja, ${G.maker.name}`); } if (d.world) { explore.adopt(d.world); done.push(`${d.world.found.length} places and ${d.world.scrolls.length} scrolls`); } if (d.game) { joinGame(d.game); } G.fresh = false; if (first.on) first.finish(); first.refresh(); G.save(); explore?.refresh(); say(done.length ? `Brought in ${done.join(', and ')}.` : 'Brought in.'); }
    catch (e) { console.error(e); say('That code could not be used. Copy it again from the old page.'); } $('dobring').disabled = false;
  };
  const everything = () => { let world = null; try { world = explore ? explore.state() : JSON.parse(localStorage.getItem('ninja-world-v1')); } catch {} return { ...(G.maker.saved ? { outfit: G.maker.saved } : {}), ...(world ? { world } : {}), game: G.keep() }; };
  const copy = async () => { const t = pack(everything()); $('code').value = t; try { await navigator.clipboard.writeText(t); $('brought').textContent = 'Copied. Paste it here on another phone or computer to carry on there.'; } catch { $('code').select(); $('brought').textContent = 'This is your code. Copy it from the box.'; } }; $('copy').onclick = copy;

  // What another phone did for the same account: nothing earned on either is lost, and choices stay as they are on this phone. The bounties come from whichever has done more of them.
  const absorb = async d => {
    const own = everything(), mine = own.game; if (d.world?.found && d.world.scrolls) explore.adopt({ ...explore.state(), found: d.world.found, scrolls: d.world.scrolls, scars: undefined }); if (!own.outfit && d.outfit) await G.maker.adopt(d.outfit);
    joinGame(d.game); joinGame({ ...mine, power: G.power, hunt: (d.game.hunt?.done || 0) > (mine.hunt?.done || 0) ? d.game.hunt : mine.hunt }); first.refresh(); G.save(); explore.save(); explore.refresh();
  };
  const account = G.account = makeAccount(G, { bundle: everything, absorb, calm: () => !!explore && atHome() });

  const ui = G.ui = makeUi(G);

  // ---------- every frame
  let last = performance.now(); const pad = makePad(G, { dojo, first, world: () => explore }), step = dt => { pad.step(dt); mode.step(dt); if (mode === explore) G.pupils.step(dt); G.story?.step(dt); G.radio.step(dt); G.origins?.step(dt); G.kin.step(dt, mode === dojo ? dojo.alone() : !G.duel?.on && explore.calm()); }, draw = () => { ui.draw(renderer); mode.draw(); G.cutin.draw(renderer); };
  let shown = false; const loop = t => { if (!shown) return; if (explore && !document.hidden) pacer.frame(t - last); step(Math.min(0.05, Math.max(0, (t - last) / 1000))); last = t; if (!$('atlas').classList.contains('on')) draw(); }; if (!window.__manual) renderer.setAnimationLoop(loop); else { window.__g = { G, step, draw, dojo, setMode, get mode() { return mode; }, get explore() { return explore; } }; }

  // ---------- the loading picture stays up until the rival, the clothes and the world are in, and everything has been drawn once: the first drawing of a thing is what makes a phone stutter
  const warm = (scene, cam) => { const back = []; scene.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; back.push(o); } }); renderer.render(scene, cam); for (const o of back) o.frustumCulled = true; };
  const reveal = async () => { loaded('warm', 1); try { sessionStorage.removeItem('retries'); } catch {} await song.begin(); shown = true; last = performance.now(); pacer.reset(); $('load').hidden = true; };
  self.claude?.hot?.snapshot?.(() => ({ game: G.keep(), world: explore ? explore.state() : saved?.world }));
  const rivalIn = loadNinja('rival.glb', { moves: G.hero, ...RIVAL, onProgress: e => loaded('rival', e.loaded / 4097136) }).then(async r => { r.show(false); stage.scene.add(r.object); G.rival = r; G.armory.rivalReady(r); teach(r); teachCounters(r); G.duel = makeDuel(G); dojo.rivalReady(); });
  rivalIn.catch(e => { console.error(e); $('fight').textContent = 'Rival did not load'; });
  try { const x = await makeExplore(G, saved?.world); loaded('world', 1); await Promise.all([rivalIn.catch(() => {}), clothesIn]); await x.crowd.load().catch(console.error); if (!window.__manual) { await Promise.all([renderer.compileAsync(x.scene, x.camera), renderer.compileAsync(stage.scene, camera)]).catch(() => {}); loaded('warm', 0.5); await breathe(); warm(x.scene, x.camera); await breathe(); G.rival?.show(true); warm(stage.scene, camera); G.rival?.show(false); } explore = G.explore = x; G.pupils.land(x); G.online = makeOnline(G, () => enter()); G.story = makeStory(G, { enter, home: () => setMode(dojo) }, kept.story); $('enter').textContent = 'Enter the world'; G.origins = makeOrigins(G, { toWorld: enter, press: (id, then) => id === 'enter' ? enter(then) : $(id).click() }); arrived($('enter'), $('drills'), $('toshop'), $('online'), $('hwaves'), $('hfriends'), $('hstory')); } catch (e) { console.error(e); $('enter').textContent = 'Try again'; $('enter').onclick = () => location.reload(); arrived($('enter')); }
  await reveal(); account.greet(); if (explore) account.start(); ready(); stayFresh(() => idle() > 20000 && atHome());
} catch (e) { console.error(e); if (/fetch|import|network/i.test(e?.message)) return self.retryLoad(); $('load').hidden = false; $('load').className = 'said'; $('lmsg').textContent = 'The game could not start here. Try reloading, or open it in another browser.'; } };
const hot = self.claude?.hot; hot?.ready ? hot.ready(start) : start(hot?.data);
