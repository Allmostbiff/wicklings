// Behaviour tests for the goblins. Time is stepped by hand, so minutes pass in moments.
// Run with: node tests/behaviour.mjs
import { openPage } from './page.mjs';

const page = await openPage();
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : `  (${detail})`}`); };

// Stop the live loop and add two helpers: a tidy starting point, and "step until".
await page.run(`awake = false;
window.stage = (skrutt, pyssla, setup) => {
  cmd('calm', false); cmd('tricks', true); cmd('pal', true);
  tag = null; things = []; fly = null; ptr = null; mouse = { x: -99, y: -99 }; mv = { x: 0, y: 0, px: -99, py: -99, still: 0 };
  wins = [{ id: 1, x: 700, y: 560, w: 620, s: [[700, 1320]], flips: [], dir: 0 }];
  each(() => { Object.assign(g, { goal: null, sulk: 0, mood: '', carry: null, lug: null, fake: 0, hops: 0, pounce: null, vx: 0, vy: 0, ang: 0, spin: 0, pet: 0, on: 0, y: floor, think: 999, digT: 1e9, palT: 1e9, trickT: 1e9, bringT: 1e9, peek: 1e9, trust: 60 }); set('idle', .1); });
  SK.x = skrutt; PY.x = pyssla; setup?.();
};
window.until = (test, seconds) => { for (let i = 0; i < seconds * 50; i++) { step(.02); if (test()) return true; } return false; }; 0`);
await page.sleep(300);
const scene = (skrutt, pyssla, setup, test, seconds) => page.run(`stage(${skrutt}, ${pyssla}, () => { ${setup} }); until(() => ${test}, ${seconds})`);

check('Skrutt climbs a window', await scene(300, 1700, `SK.goal = { id: 1, x: 1000, act: 'rest' }`, `SK.on === 1`, 20));
check('rides along when it moves', await page.run(`(() => { const x = SK.x; windows([{ id: 1, x: 640, y: 540, w: 620, s: [[640, 1260]] }]); step(.02); return Math.round(SK.x - x) === -60 && SK.y === 540; })()`));
check('falls when it closes', await page.run(`windows([]); until(() => SK.on === 0, 5)`));
check('falls off a shaken window and sulks', await page.run(`stage(1000, 1700); SK.on = 1; SK.y = 560; for (let i = 0; i < 9; i++) windows([{ id: 1, x: 700 + (i % 2) * 40, y: 560, w: 620, s: [[700 + (i % 2) * 40, 1320 + (i % 2) * 40]] }]); SK.st === 'air' && SK.sulk > 0`));
check('a mushroom ends the sulk', await scene(600, 1700, `SK.sulk = 60; things.push(thing('snack', 700, floor - 5)); SK.think = .1`, `SK.sulk === 0`, 20));
check('Pyssla shares her mushroom', await scene(900, 980, `things.push(thing('snack', 1050, floor - 5)); PY.think = .1`, `PY.st === 'eat' && SK.st === 'eat'`, 15));
check('Skrutt does not', await scene(980, 900, `things.push(thing('snack', 1060, floor - 5)); SK.think = .1`, `SK.st === 'eat' && PY.st === 'want'`, 15));
check('digs up a treasure', await scene(300, 1700, `SK.goal = { id: 1, x: 900, act: 'dig' }`, `SK.carry != null`, 25));
check('and puts it in the tin', await page.run(`(() => { const n = have.reduce((a, b) => a + b); SK.keep = true; SK.think = .1; return until(() => have.reduce((a, b) => a + b) === n + 1, 40); })()`));
check('Pyssla puts the teapot back up', await scene(200, 900, `things.push(thing('teapot', 1000, floor - 5)); step(.02); PY.goal = { o: things[0], act: 'lift' }; until(() => PY.lug, 15); PY.think = .1`, `things[0]?.on === 1`, 40));
check('they play tag to the end', await scene(600, 1200, `tag = { it: SK, left: 3, until: T + 60 }; each(() => g.think = 0)`, `tag === null && SK.mood === 'grin'`, 60));
check('they dance together', await scene(600, 900, `SK.goal = as(SK, () => invite(PY))`, `SK.st === 'dance' && PY.st === 'dance'`, 12));
check('they nap in a pile', await scene(1000, 700, `as(SK, () => set('sleep', 60)); PY.goal = { who: SK, act: 'snuggle', gap: 38 }`, `PY.st === 'sleep' && Math.abs(PY.x - SK.x) < 80`, 15));
check('Pyssla hides when startled', await scene(700, 1000, `SK.goal = { who: PY, act: 'boo', gap: 40 }`, `PY.mood === 'hide'`, 15));
for (const ball of ['foot', 'tennis']) check(`they play with the ${ball === 'foot' ? 'football' : 'tennis ball'}, then rest`, await scene(700, 1100, `cmd('ball', '${ball}'); each(() => { g.think = .1; g.peek = 0; })`, `things[0]?.rest > T`, 240));
check('Skrutt hangs from the cursor', await scene(800, 1700, `mouse = { x: 900, y: 650 }; SK.goal = { cur: 'hang', until: T + 20 }`, `SK.st === 'hang'`, 20));
check('and lets go when you click', await page.run(`press(); SK.st === 'air'`));
check('calm mode leaves the cursor alone', await page.run(`stage(800, 1200); cmd('calm', true); each(() => { g.trickT = 0; g.palT = 0; g.think = 1; }); mouse = { x: 900, y: 650 }; !until(() => SK.st === 'hang' || SK.fake || tag || SK.st === 'dance', 900)`));
const soak = JSON.parse(await page.run(`(() => {
  stage(600, 1200, () => { cmd('crockery'); cmd('ball', 'foot'); each(() => { g.digT = 20; g.palT = g.trickT = g.bringT = g.peek = 0; g.think = 1; }); });
  let bad = 0, still = [0, 0], longest = 0; const last = [0, 0];
  for (let i = 0; i < 180000; i++) {
    if (i % 400 === 0) mouse = { x: 100 + R() * (W - 200), y: 100 + R() * (H - 200) };
    if (i % 9000 === 0) wins = [0, 1].map(k => { const x = 80 + k * 900 + R() * 200, w = 600; return { id: k + 1, x, y: 200 + R() * 600, w, s: [[x, x + w]], flips: [], dir: 0 }; });
    if (i % 15000 === 0) cmd('snack');
    step(.02);
    for (const q of all()) { const k = q.who; still[k] = Math.abs(q.x - last[k]) < .5 ? still[k] + 1 : 0; last[k] = q.x; longest = Math.max(longest, still[k]); if (!isFinite(q.x + q.y + q.trust) || q.x < 0 || q.x > W || q.y > H + 150) bad++; }
  }
  return JSON.stringify({ bad, longest: Math.round(longest / 50) });
})()`));
check('an hour passes without trouble', soak.bad === 0 && soak.longest < 150, `longest standstill ${soak.longest} s`);

await page.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
