// node tools/trial.mjs <new folder>   makes a copy of the game for a private Claude page, to try updates before they go live.
// Such a page cannot reach the servers, so online play is left out there. It gets a button that unlocks everything, and leads back to earning it, instead.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = process.argv[2];
if (!out) throw new Error('Say which folder to write to');
const FILES = JSON.parse(readFileSync(join(root, 'sw.js'), 'utf8').match(/^const FILES = (.*);$/m)[1]);
const put = (from, to = from) => { mkdirSync(dirname(join(out, to)), { recursive: true }); cpSync(join(root, from), join(out, to)); };
for (const f of Object.keys(FILES)) if (!/webmanifest$|^song\.m4a$|^songs\/|^voice\/|^icons\/(icon|maskable|apple)/.test(f)) put(f);
for (const f of ['fonts/LICENSE-bangers', 'fonts/LICENSE-barlow-condensed', 'vendor/three/LICENSE']) put(f, `${f}.txt`);

const swap = (file, ...pairs) => {
  let s = readFileSync(join(out, file), 'utf8');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(`${file}: expected exactly one "${a}"`); s = s.replace(a, () => b); }
  writeFileSync(join(out, file), s);
};
swap('index.html',
  ['<title>Trap Alchemy</title>', '<title>Trap Alchemy test</title>\n<meta name="claude:search" content="A 3D anime-style ninja fighting game to play on a phone or computer, as a test copy with its newest updates. Pick a power, fuse two elements into one, fight rivals and fly over an open island. Single player; the online duels are left out.">'],
  ['<link rel="manifest" href="manifest.webmanifest">', ''], ['<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v=2">', ''],
  ['</style>', '#online,#wnet{display:none!important}#game #hwaves{--x:47!important;--w:40.700!important}#unlock{pointer-events:auto}body.nopower #unlock,#unlock[hidden]{display:none}\n</style>'],
  ['<button id="online"', '<button id="unlock" class="go">Unlock everything</button><button id="online"'],
  ['use its "Bring my save" and "Copy this game\'s save".', 'use its "Bring my save" and "Copy this game\'s save". The live game has the same button.']);
swap('game.js', ['  // ---------- sound, sleep and touch', `  // ---------- only on the test page: everything open at one press, and back to a level 1 ninja who has to earn it. Each of the two keeps its own progress
  { const { ELS } = await import('./fusion.js'), { RACES } = await import('./races.js'), { FORMS } = await import('./ninja-forms.js'), KEY2 = 'ninja-trial', B = $('unlock'), store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
    const free = () => { G.grind.all = true; for (const e of ELS) G.fusion.grant(e); for (const r of RACES) G.kin.state.points[r.id] = 1e6; G.kin.final.gift(); G.grind.paint(); }; let had = !!store.get(KEY2); if (had) free();
    const name = () => { B.textContent = had ? store.get(KEY2 + '-zero') ? 'Back to the grind' : 'Start from level 1' : 'Unlock everything'; }; name();
    const change = (away, to, d) => { if (!store.set(KEY2 + away, G.keep()) || !store.set(KEY, d)) return; store.set(KEY2, to); G.save = () => {}; location.reload(); };
    const zero = () => { const k = G.keep(), kin = k.kin; return { ...k, level: FORMS.findIndex(f => f.element === G.power) + 1, xp: 0, beaten: [], skills: {}, techs: undefined, fusion: undefined, grind: { v: 1 }, hunt: undefined, kin: { race: kin.race, bare: kin.bare, gave: true, points: {}, use: {}, souls: [], soul: '', grown: {}, finals: {} } }; };
    B.onclick = () => {
      if (had) return change('-full', null, store.get(KEY2 + '-zero') || zero()); const full = store.get(KEY2 + '-full'); if (full) return change('-zero', 1, full);
      if (!G.grind.keep().grind.kept.includes('ult')) store.set(KEY2 + '-zero', G.keep()); store.set(KEY2, 1); had = true; free(); G.training.add(1e5); G.armory.earn(30000); $('next').disabled = false; $('next').click(); name(); }; }

  // ---------- sound, sleep and touch`]);
// Claude pages take mp3, not m4a
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(root, 'song.m4a'), '-map', '0:a', '-map_metadata', '-1', '-b:a', '160k', join(out, 'song.mp3')]);
swap('account.js', ['self.__accounts ?? true', 'false']); // no servers there, so accounts stay on the device
swap('song.js', ["'song.m4a'", "'song.mp3'"], ['.m4a`', '.mp3`']);
mkdirSync(join(out, 'songs'), { recursive: true });
for (const f of readdirSync(join(root, 'songs')).filter(f => f.endsWith('.m4a'))) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(root, 'songs', f), '-map', '0:a', '-map_metadata', '-1', '-b:a', '128k', join(out, 'songs', f.replace('.m4a', '.mp3'))]);
swap('tunes.js', ['.m4a`', '.mp3`']);
mkdirSync(join(out, 'voice'), { recursive: true });
for (const f of readdirSync(join(root, 'voice')).filter(f => f.endsWith('.m4a'))) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(root, 'voice', f), '-map', '0:a', '-map_metadata', '-1', '-b:a', '128k', join(out, 'voice', f.replace('.m4a', '.mp3'))]);
swap('book-trap.js', ["'voice/first.m4a'", "'voice/first.mp3'"]);
swap('book-trap3.js', ["'voice/third.m4a'", "'voice/third.mp3'"]);
swap('book-trap2.js', ["'voice/second.m4a'", "'voice/second.mp3'"]);
console.log('written to', out);
