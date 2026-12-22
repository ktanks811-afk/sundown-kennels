// node tools/trial.mjs <new folder>   makes a copy of the game for a private Claude page, to try updates before they go live.
// Such a page cannot reach the servers, so online play is left out there. It gets a button that unlocks everything instead.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = process.argv[2];
if (!out) throw new Error('Say which folder to write to');
const FILES = JSON.parse(readFileSync(join(root, 'sw.js'), 'utf8').match(/^const FILES = (.*);$/m)[1]);
const put = (from, to = from) => { mkdirSync(dirname(join(out, to)), { recursive: true }); cpSync(join(root, from), join(out, to)); };
for (const f of Object.keys(FILES)) if (!/webmanifest$|^song\.m4a$|^icons\/(icon|maskable|apple)/.test(f)) put(f);
for (const f of ['fonts/LICENSE-bangers', 'fonts/LICENSE-barlow-condensed', 'vendor/three/LICENSE']) put(f, `${f}.txt`);

const swap = (file, ...pairs) => {
  let s = readFileSync(join(out, file), 'utf8');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(`${file}: expected exactly one "${a}"`); s = s.replace(a, () => b); }
  writeFileSync(join(out, file), s);
};
swap('index.html',
  ['<title>Ninja world</title>', '<title>Ninja world test</title>\n<meta name="claude:search" content="A 3D anime-style ninja fighting game to play on a phone or computer, as a test copy with its newest updates. Pick a power, fuse two elements into one, fight rivals and fly over an open island. Single player; the online duels are left out.">'],
  ['<link rel="manifest" href="manifest.webmanifest">', ''], ['<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v=2">', ''],
  ['</style>', '#online,#wnet{display:none!important}#unlock{pointer-events:auto}body.nopower #unlock,#unlock[hidden]{display:none}\n</style>'],
  ['<button id="online"', '<button id="unlock" class="go">Unlock everything</button><button id="online"'],
  ['use its "Bring my save" and "Copy this game\'s save".', 'use its "Bring my save" and "Copy this game\'s save". The live game has the same button.']);
swap('game.js', ['  // ---------- sound, sleep and touch', `  // ---------- only on the test page: every level, element, race form and weapon at one press
  { const { ELS } = await import('./fusion.js'), { RACES } = await import('./races.js'), KEY = 'ninja-trial', free = () => { for (const e of ELS) G.fusion.grant(e); for (const r of RACES) G.kin.state.points[r.id] = 1e6; $('unlock').hidden = true; }; let had = false; try { had = !!localStorage.getItem(KEY); } catch {} if (had) free();
    $('unlock').onclick = () => { try { localStorage.setItem(KEY, '1'); } catch {} free(); G.training.add(1e5); G.armory.earn(30000); $('next').disabled = false; $('next').click(); }; }

  // ---------- sound, sleep and touch`]);
// Claude pages take mp3, not m4a
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(root, 'song.m4a'), '-map', '0:a', '-map_metadata', '-1', '-b:a', '160k', join(out, 'song.mp3')]);
swap('song.js', ["'song.m4a'", "'song.mp3'"]);
console.log('written to', out);
