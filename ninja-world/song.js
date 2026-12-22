// The loading song. It starts as soon as the game is opened and plays on through the home screen, until the player goes into the world.
//   A plain audio element, because a phone's silent switch mutes the game's other sounds but not this one.
//   Phones refuse sound until the first touch, so every touch tries again until it plays.
const TOUCH = ['touchend', 'pointerup', 'click', 'keydown'], $ = id => document.getElementById(id), audio = new Audio();
const FILE = 'song.m4a', LOUD = 0.8; let fading = 0, blocked = false, gone = false, over = false, waiting = false, tell = () => {};
const say = () => { if (!waiting && !$('load').classList.contains('said')) $('lmsg').textContent = blocked ? 'Tap for sound' : ''; };
const play = () => { if (over || gone || !audio.paused || document.hidden) return; audio.play().then(() => { if (over) audio.pause(); blocked = false; say(); tell(); }, e => { if (e.name === 'NotAllowedError' && !over) { blocked = true; say(); } }); };
const stop = () => { over = true; for (const n of TOUCH) removeEventListener(n, play, true); tell(); };

export const song = {
  get on() { return !over && !gone; },
  // called when the song starts or ends
  watch(f) { tell = f; },
  // the player turned the sound off
  hush() { audio.pause(); stop(); },
  // the opening of the story (story.js) is cut to the song: it plays from there, also when it has ended before. time is where it is now, or null when it does not play
  scene(at, quiet) { if (quiet) return; clearInterval(fading); over = gone = false; audio.volume = LOUD; if (!audio.getAttribute('src')) audio.src = FILE; const go = () => { try { audio.currentTime = at; } catch {} }; audio.readyState ? go() : audio.addEventListener('loadedmetadata', go, { once: true }); audio.play().catch(() => {}); tell(); },
  get time() { return over || audio.paused || audio.seeking || audio.readyState < 3 ? null : audio.currentTime; },
  // the player went into the world: fade out. An iPhone does not let a page change the volume, there it just ends
  leave() { if (over) return; stop(); const from = audio.volume, t0 = performance.now(), t = fading = setInterval(() => { const k = (performance.now() - t0) / 600; audio.volume = from * Math.max(0, 1 - k); if (k < 1) return; clearInterval(t); audio.pause(); audio.removeAttribute('src'); audio.load(); }, 50); },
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

audio.src = FILE; audio.loop = true; audio.preload = 'auto'; audio.volume = LOUD;
audio.addEventListener('error', () => { if (over) return; gone = true; blocked = false; say(); tell(); });
for (const n of TOUCH) addEventListener(n, play, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); else play(); }); addEventListener('pagehide', () => audio.pause());
play();
