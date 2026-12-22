// Opens desktop/src/overlay.html in a headless Edge or Chrome, with no extra packages.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function browserPath() {
  const places = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  const found = [process.env.BROWSER_PATH, ...places.flatMap(p => [join(p, 'Microsoft/Edge/Application/msedge.exe'), join(p, 'Google/Chrome/Application/chrome.exe')])].find(p => p && existsSync(p));
  if (!found) throw new Error('No Edge or Chrome found. Set BROWSER_PATH to one.');
  return found;
}

export async function openPage(width = 1920, height = 1040) {
  mkdirSync(join(root, 'tests/out'), { recursive: true });
  const profile = mkdtempSync(join(root, 'tests/out/profile-'));
  const tidy = () => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* left for next time; git ignores it */ } };
  const browser = spawn(browserPath(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', pathToFileURL(join(root, 'desktop/src/overlay.html')).href], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(250);
    // The browser picks a free port and writes it here, so several can run at once.
    try { const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page' && t.url.includes('overlay')); } catch { /* still starting */ }
  }
  if (!target) { browser.kill(); throw new Error('The browser did not start.'); }
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => (socket.onopen = r));
  const waiting = new Map();
  let id = 0;
  socket.onmessage = m => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d); waiting.delete(d.id); };
  const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); socket.send(JSON.stringify({ id, method, params })); });
  const run = async expression => {
    const { result } = await send('Runtime.evaluate', { expression: `{ ${expression}\n}`, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'page error');
    return result.result.value;
  };
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  // A busy computer can take a while to load the page.
  for (let i = 0; i < 100 && !(await run(`document.readyState === 'complete' && typeof kick === 'function'`)); i++) await sleep(100);
  await sleep(300);
  return { run, send, sleep, close: async () => { const gone = new Promise(r => browser.once('exit', r)); send('Browser.close'); /* it may be gone before it answers */ await Promise.race([gone, sleep(3000)]); browser.kill(); tidy(); } };
}

/** The sound effects, the way build.rs hands them to the page. */
export function soundPack() {
  const dir = join(root, 'desktop/sounds'), pack = {};
  for (const f of readdirSync(dir).filter(f => f.endsWith('.wav'))) {
    const wav = readFileSync(join(dir, f));
    pack[f.slice(0, -4)] = wav.subarray(wav.indexOf('data') + 8).toString('base64');
  }
  return pack;
}
