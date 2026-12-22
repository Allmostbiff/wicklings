// Runs every test of the page, side by side. Each has a browser of its own.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const runs = ['behaviour', 'firstday', 'seasons', 'dressed', 'house', 'visitors', 'wishes', 'games', 'breaks', 'soak'].map(name => new Promise(done => {
  const p = spawn(process.execPath, [fileURLToPath(new URL(`${name}.mjs`, import.meta.url))]);
  let text = '';
  p.stdout.on('data', d => (text += d)); p.stderr.on('data', d => (text += d));
  p.on('close', code => { console.log(`-- ${name}\n${text}`); done(code); });
}));
process.exit((await Promise.all(runs)).some(Boolean) ? 1 : 0);
