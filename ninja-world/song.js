// The loading song. It starts as soon as the game is opened and plays on through the home screen, until the player goes into the world.
//   A plain audio element, because a phone's silent switch mutes the game's other sounds but not this one.
//   Phones refuse sound until the first touch, so every touch tries again until it plays.
//   song.m4a itself is made quiet (about -23 LUFS, Kimari 2026-12-24: "it shouldn't be loud"): an iPhone does not let a page change the volume, so the file has to be.
//   For the same reason every step of its volume on the home screen (volume.js) is a file of its own: songs/intro-1, -2, -4 and -5, about -35, -29, -19 and -16 LUFS, made from the first song.m4a (commit bca7101). Step 0 is off, step 3 is song.m4a. The step is kept on this device.
const TOUCH = ['touchend', 'pointerup', 'click', 'keydown'], $ = id => document.getElementById(id), audio = new Audio();
const FILE = 'song.m4a', LOUD = 0.8, KEY = 'ninja-song', USUAL = 3, TOP = 5; let fading = 0, blocked = false, gone = false, over = false, place = null, saving = 0, waiting = false, tell = () => {}, now = null;
let level = USUAL; try { const k = JSON.parse(localStorage.getItem(KEY)); if (Number.isInteger(k) && k >= 0 && k <= TOP) level = k; } catch {}
const file = () => level === USUAL || !level ? FILE : `songs/intro-${level}.m4a`;
// phones play sound in pieces, which are not kept: this brings the whole file in once, so that the song also plays offline
const store = wait => { clearTimeout(saving); if (file() !== FILE) saving = setTimeout(() => fetch(file()).catch(() => {}), wait); };
const say = () => { if (!waiting && !$('load').classList.contains('said')) $('lmsg').textContent = blocked ? 'Tap for sound' : ''; };
const play = () => { if (over || gone || !audio.paused || document.hidden || now?.loop === null && audio.ended) return; audio.play().then(() => { if (over) audio.pause(); blocked = false; say(); tell(); }, e => { if (e.name === 'NotAllowedError' && !over) { blocked = true; say(); } }); };
const listen = () => { for (const n of TOUCH) addEventListener(n, play, true); };
const stop = () => { over = true; for (const n of TOUCH) removeEventListener(n, play, true); tell(); };

export const song = {
  get on() { return !over && !gone; },
  // called when the song starts or ends
  watch(f) { tell = f; },
  // how loud the opening song is, 0 (off) to 5. Changing it also brings the song back after it was turned off or has ended; it goes on where it was
  get top() { return TOP; }, get level() { return level; },
  set level(n) {
    level = Math.max(0, Math.min(TOP, n)); try { localStorage.setItem(KEY, level); } catch {} if (now && !over) return;
    if (!level) { audio.pause(); return stop(); }
    const at = now || !audio.getAttribute('src') ? 0 : place ?? audio.currentTime; clearInterval(fading); over = gone = false; now = null; listen(); audio.loop = true; audio.volume = LOUD;
    if (audio.getAttribute('src') !== file()) { place = at; audio.src = file(); } play(); store(1500); tell();
  },
  // the player turned the sound off
  hush() { audio.pause(); stop(); },
  // the opening of the story (story.js) is cut to the song: it plays from there, also when it has ended before. time is where it is now, or null when it does not play
  scene(at, quiet) { if (quiet) return; clearInterval(fading); place = null; over = gone = false; audio.volume = LOUD; audio.loop = true; if (now || !audio.getAttribute('src')) audio.src = file(); now = null; const go = () => { try { audio.currentTime = at; } catch {} }; audio.readyState ? go() : audio.addEventListener('loadedmetadata', go, { once: true }); audio.play().catch(() => {}); tell(); },
  get time() { return over || audio.paused || audio.seeking || audio.readyState < 3 ? null : audio.currentTime; },
  // one of the player's songs under the story (tunes.js): from: seconds to start at, loop: where it goes on after its end, or null to play once, loud: 0 to 1. The same element plays them all, because an iPhone only lets one that was touched make a sound
  track(file, { from = 0, loop = 0, loud = 1 } = {}) {
    clearInterval(fading); place = null; over = gone = false; listen(); const same = now?.file === file && audio.getAttribute('src') === file; now = { file, loop }; audio.loop = false; audio.volume = LOUD * loud;
    if (!same) { audio.src = file; audio.load(); } const go = () => { if (now?.file === file) try { audio.currentTime = from; } catch {} }; audio.readyState ? go() : audio.addEventListener('loadedmetadata', go, { once: true }); audio.play().catch(() => {}); tell();
  },
  seek(t) { try { audio.currentTime = t; } catch {} },
  loudness(k) { audio.volume = LOUD * k; }, get playing() { return over ? '' : now?.file || ''; },
  // for the radio (radio.js): a song played once has come to its end, or could not be loaded
  get ended() { return !!now && audio.ended; }, get failed() { return gone; },
  // quiet for a moment and on again, without losing the place
  rest(on) { if (on) audio.pause(); else if (!over) audio.play().catch(() => {}); },
  // the player went into the world: fade out. An iPhone does not let a page change the volume, there it just ends
  leave() { if (over) return; stop(); const from = audio.volume, t0 = performance.now(), t = fading = setInterval(() => { const k = (performance.now() - t0) / 600; audio.volume = from * Math.max(0, 1 - k); if (k < 1) return; clearInterval(t); audio.pause(); audio.removeAttribute('src'); audio.load(); now = null; }, 50); },
  // Once everything is loaded. Goes straight on when the song is playing; otherwise one press starts both the song and the game.
  begin() {
    if (!blocked || !this.on) return Promise.resolve(); const load = $('load'); waiting = true; load.classList.add('ready'); $('lmsg').textContent = 'Tap to start';
    return new Promise(done => {
      // the touch ends here, so it cannot also press a button of the home screen behind
      const go = e => { if (e?.cancelable) e.preventDefault(); clearInterval(pads); load.removeEventListener('touchend', go); load.removeEventListener('click', go); removeEventListener('keydown', go); done(); };
      const pads = setInterval(() => { if ([...navigator.getGamepads?.() || []].some(p => p?.buttons.some(b => b.pressed))) go(); }, 60);
      load.addEventListener('touchend', go, { passive: false }); load.addEventListener('click', go); addEventListener('keydown', go);
    });
  },
};

over = !level; audio.src = file(); audio.loop = true; audio.preload = 'auto'; audio.volume = LOUD;
audio.addEventListener('ended', () => { if (now && !over && now.loop !== null) { audio.currentTime = now.loop; audio.play().catch(() => {}); } });
audio.addEventListener('loadedmetadata', () => { if (place !== null) { audio.currentTime = place; place = null; } });
audio.addEventListener('error', () => { if (over) return; if (!now && audio.getAttribute('src') !== FILE) { audio.src = FILE; return play(); } gone = true; blocked = false; say(); tell(); });
if (level) listen();
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); else play(); }); addEventListener('pagehide', () => audio.pause());
play(); store(15000);
