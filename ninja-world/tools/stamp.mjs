// node tools/stamp.mjs   writes the list of game files and their fingerprints into sw.js, so phones fetch only what changed.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const skip = /^(tools|tests|api|server|node_modules|out)\/|^package(-lock)?\.json$|^sw\.js$|^README|^vercel\.json$|^\.|LICENSE/;
const ignored = execSync('git ls-files -oi --exclude-standard -- . ":!node_modules" ":!tests"', { cwd: root, encoding: 'utf8' }).trim();
if (ignored) throw new Error(`Git ignores these files, so they would be missing from the live game:\n${ignored}`);
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(join(dir, d.name)) : [relative(root, join(dir, d.name)).replaceAll('\\', '/')]));
const files = Object.fromEntries(walk(root).filter(f => !skip.test(f)).sort().map(f => [f, createHash('sha256').update(readFileSync(join(root, f))).digest('hex').slice(0, 12)]));
const path = join(root, 'sw.js');
writeFileSync(path, readFileSync(path, 'utf8').replace(/^const FILES = .*$/m, () => `const FILES = ${JSON.stringify(files)};`));
console.log(`${Object.keys(files).length} files stamped`);
