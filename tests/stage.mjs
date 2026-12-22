// The page with time stepped by hand, so minutes pass in moments, and what the tests share.
import { openPage } from './page.mjs';

export const two = `[{ n: 0, x: 1920, y: 0, w: 1920, h: 1040 }, { n: 1, x: 0, y: 0, w: 1920, h: 1040 }]`;
export const uneven = `[{ n: 0, x: 1920, y: 0, w: 1920, h: 1040 }, { n: 1, x: 0, y: 0, w: 1920, h: 1088 }]`;
export const roofed = `built = 900; have = FINDS.map(() => 1); placeTin()`;

export async function openStage() {
  const page = await openPage();
  let failed = 0;
  const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : `  (${detail})`}`); };
  // Stop the live loop and add two helpers: a tidy starting point, and "step until".
  await page.run(`awake = false;
clock = () => new Date(2026, 5, 15, 12); look(); seeds = 0; /* a summer day at noon, whenever the tests run */
window.sent = []; window.ipc = { postMessage: m => sent.push(m) };
window.one = [{ n: 0, x: 0, y: 0, w: 1920, h: 1040 }];
window.stage = (skrutt, pyssla, setup, list = one) => {
  if (scr !== list) screens(0, 0, list);
  cmd('net', false); quiet = away = false; basket = []; sproutT = 1e9; cmd('season', 1); eggT = 1e9; diary = []; endGame(); best = [0, 0]; hi = null; met = MET; timer = null; $('bell').hidden = true; tick = () => T * 1000; $('bag').style.display = 'none'; wish = null; wishT = 1e9; lastWish = -1; lent = 0; leave(); snailT = mothT = 1e9; wares = 0; on = WARES.map(() => 0); owned = FIRST; laid = want = polish = 0; worn = [0, 0, 0, 0]; cmd('mode', 2); cmd('tricks', true); cmd('pal', true); cmd('house', true);
  have = FINDS.map(() => 0); built = 0; buildT = 1e9; tinAt = { n: 0, x: 80 }; placeTin(); btn = false; moveT = T; fun = -99;
  window.floor = tinY;
  tag = null; things = []; fly = null; ptr = null; mouse = { x: -99, y: -99 }; mv = { x: 0, y: 0, px: -99, py: -99, still: 0 };
  wins = [{ id: 1, x: 700, y: 560, w: 620, s: [[700, 1320]], flips: [], dir: 0 }];
  each(() => { Object.assign(g, { goal: null, sulk: 0, mood: '', carry: null, lug: null, fake: 0, hops: 0, pounce: null, vx: 0, vy: 0, ang: 0, spin: 0, pet: 0, on: 0, y: floor, think: 999, digT: 1e9, palT: 1e9, trickT: 1e9, bringT: 1e9, bathT: 1e9, supT: 1e9, pickT: 1e9, pull: null, bed: false, glow: 0, ride: false, spot: null, show: 0, brick: null, duck: 0, peek: 1e9, trust: 60 }); set('idle', .1); });
  SK.x = skrutt; PY.x = pyssla; setup?.();
};
window.until = (test, seconds) => { for (let i = 0; i < seconds * 50; i++) { step(.02); if (test()) return true; } return false; }; 0`);
  await page.sleep(300);
  const scene = (skrutt, pyssla, setup, test, seconds) => page.run(`stage(${skrutt}, ${pyssla}, () => { ${setup} }); until(() => ${test}, ${seconds})`);
  const done = async () => { await page.close(); console.log(failed ? `${failed} failed` : 'All passed'); process.exit(failed ? 1 : 0); };
  return { page, check, scene, done };
}
