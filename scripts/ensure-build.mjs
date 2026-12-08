// Runs `npm run build` only when the editor UI in dist/ is missing or older than its sources.
// `npm start` runs this first, so a fresh clone or an edited UI needs no separate build step.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILT = path.join(ROOT, 'dist', 'index.html');
// Everything the Vite build reads (see vite.config.ts). Changes elsewhere do not affect dist/.
const INPUTS = ['src', 'shared', 'public', 'index.html', 'render.html', 'vite.config.ts', 'package.json', 'tsconfig.json'];

/** Newest modification time under a file or folder (0 when it does not exist). */
function newestMtime(p) {
  let stat;
  try {
    stat = fs.statSync(p);
  } catch {
    return 0;
  }
  if (!stat.isDirectory()) return stat.mtimeMs;
  let newest = stat.mtimeMs;
  for (const entry of fs.readdirSync(p)) newest = Math.max(newest, newestMtime(path.join(p, entry)));
  return newest;
}

const built = newestMtime(BUILT);
const sources = Math.max(...INPUTS.map((p) => newestMtime(path.join(ROOT, p))));

if (built && built >= sources) {
  console.log('UI build is up to date, skipping build.');
  process.exit(0);
}

console.log(built ? 'UI sources changed since the last build, rebuilding...' : 'No UI build found, building...');
const result = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
if (result.status !== 0) {
  console.error('UI build failed; the studio was not started.');
  process.exit(result.status ?? 1);
}
