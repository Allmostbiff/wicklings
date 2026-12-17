// Behaviour tests for the goblins. Time is stepped by hand, so minutes pass in moments.
// Run with: node tests/behaviour.mjs
import { openPage, soundPack } from './page.mjs';

const page = await openPage();
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : `  (${detail})`}`); };

// Stop the live loop and add two helpers: a tidy starting point, and "step until".
await page.run(`awake = false;
window.sent = []; window.ipc = { postMessage: m => sent.push(m) };
window.one = [{ n: 0, x: 0, y: 0, w: 1920, h: 1040 }];
window.stage = (skrutt, pyssla, setup, list = one) => {
  if (scr !== list) screens(0, 0, list);
  cmd('net', false); quiet = away = false; cmd('mode', 2); cmd('tricks', true); cmd('pal', true); cmd('house', true);
  have = FINDS.map(() => 0); built = 0; buildT = 1e9; tinAt = { n: 0, x: 80 }; placeTin(); btn = false; moveT = T; fun = -99;
  window.floor = tinY;
  tag = null; things = []; fly = null; ptr = null; mouse = { x: -99, y: -99 }; mv = { x: 0, y: 0, px: -99, py: -99, still: 0 };
  wins = [{ id: 1, x: 700, y: 560, w: 620, s: [[700, 1320]], flips: [], dir: 0 }];
  each(() => { Object.assign(g, { goal: null, sulk: 0, mood: '', carry: null, lug: null, fake: 0, hops: 0, pounce: null, vx: 0, vy: 0, ang: 0, spin: 0, pet: 0, on: 0, y: floor, think: 999, digT: 1e9, palT: 1e9, trickT: 1e9, bringT: 1e9, bathT: 1e9, brick: null, duck: 0, peek: 1e9, trust: 60 }); set('idle', .1); });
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
check('Skrutt stops pushing at the edge of the screen', await scene(1700, 300, `wins = [{ id: 1, x: 1400, y: 560, w: 900, s: [[1400, 2300]], flips: [], dir: 0 }]; SK.y = 560; SK.on = 1; things.push(thing('teapot', 1800, 559)); step(.02); SK.goal = { o: things[0], act: 'shove' }`, `SK.shove`, 10) && await page.run(`until(() => !SK.shove, 10)`));
check('they play tag to the end', await scene(600, 1200, `tag = { it: SK, left: 3, until: T + 60 }; each(() => g.think = 0)`, `tag === null && SK.mood === 'grin'`, 60));
check('they dance together', await scene(600, 900, `SK.goal = as(SK, () => invite(PY))`, `SK.st === 'dance' && PY.st === 'dance'`, 12));
check('they nap in a pile', await scene(1000, 700, `as(SK, () => set('sleep', 60)); PY.goal = { who: SK, act: 'snuggle', gap: 38 }`, `PY.st === 'sleep' && Math.abs(PY.x - SK.x) < 80`, 15));
check('Pyssla hides when startled', await scene(700, 1000, `SK.goal = { who: PY, act: 'boo', gap: 40 }`, `PY.mood === 'hide'`, 15));
for (const ball of ['foot', 'tennis']) check(`they play with the ${ball === 'foot' ? 'football' : 'tennis ball'}, then rest`, await scene(700, 1100, `cmd('ball', '${ball}'); each(() => { g.think = .1; g.peek = 0; })`, `things[0]?.rest > T`, 240));
check('Skrutt hangs from the cursor', await scene(800, 1700, `mouse = { x: 900, y: 650 }; SK.goal = { cur: 'hang', until: T + 20 }`, `SK.st === 'hang'`, 20));
check('and lets go when you click', await page.run(`(() => { press(); const ok = SK.st === 'air'; press(false); return ok; })()`));
check('calm mode leaves the cursor alone', await page.run(`stage(800, 1200); cmd('mode', 1); each(() => { g.trickT = 0; g.palT = 0; g.think = 1; }); mouse = { x: 900, y: 650 }; !until(() => SK.st === 'hang' || SK.fake || tag || SK.st === 'dance', 900)`));
// The house
check('spare treasures become building material', await scene(400, 1700, `have[3] = 4; buildT = 0; each(() => g.think = .1)`, `built === 3 && have[3] === 1`, 240));
check('never the last one of a kind', await page.run(`!until(() => built > 3 || have[3] < 1, 120)`));
check('a special find waits for its turn', await page.run(`stage(900, 1200); built = 20; const before = part(DOOR); stash(0); !before && part(DOOR)`));
const roofed = `built = 900; have = FINDS.map(() => 1); placeTin()`;
check('they go home when sent, and come back out', await scene(900, 1300, `${roofed}; cmd('quiet', true)`, `SK.st === 'in' && PY.st === 'in'`, 40) && await page.run(`!until(() => SK.st !== 'in' || PY.st !== 'in', 600) && (cmd('quiet', false), until(() => SK.st !== 'in' && PY.st !== 'in', 5))`));
check('without a house they nap by the tin', await scene(900, 1300, `cmd('quiet', true)`, `SK.st === 'sleep' && PY.st === 'sleep' && Math.abs(SK.x - tinX) < 200`, 40));
check('Pyssla takes a bath', await scene(900, 1300, `${roofed}; PY.goal = { id: 0, x: bathX(), act: 'bath' }`, `PY.st === 'bath'`, 40));
check('they can climb to the lookout', await scene(900, 1300, `wins = []; ${roofed}; SK.goal = { id: -2, x: bathX(), act: 'rest' }`, `SK.on === -2`, 40));
check('taking the house away brings them out', await scene(900, 1300, `${roofed}; cmd('quiet', true)`, `SK.st === 'in'`, 40) && await page.run(`cmd('house', false); SK.st !== 'in'`));
check('the hoard and the house are saved and read back', await page.run(`stage(900, 1200); have[2] = 5; built = 33; sent = []; save(); const line = sent.find(m => m.startsWith('save ')).slice(5).split(' ').map(Number); have[2] = built = 0; cmd('state', line); have[2] === 5 && built === 33`));
check('an older save still loads', await page.run(`cmd('state', [42, 80, 2, 1, 1, 1, 0, 1, 1, 1, 0, 2, 1, 0, 1, 0, 0, 0, 28]); built === 0 && have[0] === 2 && SK.trust === 42 && PY.trust === 28`));

// Several screens
const two = `[{ n: 0, x: 1920, y: 0, w: 1920, h: 1040 }, { n: 1, x: 0, y: 0, w: 1920, h: 1040 }]`, uneven = `[{ n: 0, x: 1920, y: 0, w: 1920, h: 1040 }, { n: 1, x: 0, y: 0, w: 1920, h: 1088 }]`;
for (const [name, list] of [['level', two], ['uneven', uneven]]) {
  check(`walks across two ${name} screens`, await page.run(`stage(3000, 3500, () => { wins = []; const f = plats().find(p => p.f && p.a <= 300 && p.b > 300); SK.goal = { id: f.id, x: 300, act: 'rest' }; }, ${list}); until(() => SK.on != null && Math.abs(SK.x - 300) < 10, 60)`));
  check(`a ball flies between two ${name} screens`, await page.run(`stage(3000, 3500, () => { things.push(thing('foot', 2300, 600, { vx: -1600, vy: -500 })); }, ${list}); until(() => things[0].x < 1500, 5) && until(() => things[0].on != null, 20) && Math.abs(things[0].y - ground(things[0].x, things[0].y)) < 1`));
}
check('unplugging a screen brings everyone back', await page.run(`stage(300, 600, () => things.push(thing('teapot', 400, 1000)), ${two}); screens(1920, 0, one); step(.02); until(() => SK.on != null && PY.on != null, 5) && all().every(q => q.x > 0 && q.x < 1920) && things[0].x > 0 && tinX === 80`));
check('a screen added on the left moves nothing on the first', await page.run(`stage(800, 1200); screens(0, 0, one); SK.x = 800; screens(-1920, 0, ${two}); Math.round(SK.x) === 2720 && tinX === 2000`));

// Stepping aside
check('steps aside when the cursor rests on them', await scene(900, 1600, `wins = []; mouse = { x: 900, y: 1000 }; moveT = T`, `Math.abs(SK.x - 900) > 60`, 5));
check('and lets the click through at once', await page.run(`stage(900, 1600); as(SK, () => set('sleep', 60)); cursor(890, 1000); cursor(900, 1000); heat(); const first = hot; until(() => false, .8); heat(); first && !hot`));
check('but not while being stroked', await page.run(`stage(900, 1600); cursor(900, 1000); for (let i = 0; i < 100; i++) { cursor(900 + (i % 2) * 20, 1000); step(.02); } heat(); hot && SK.pet > .5 && Math.abs(SK.x - 900) < 5`));
check('something dragged past is not caught', await page.run(`stage(900, 1600); cursor(700, 800); heat(); press(); cursor(900, 1000); const caught = hot; press(false); cursor(902, 1000); !caught && hot`));

// The goal
const match = JSON.parse(await page.run(`(() => {
  stage(900, 700, () => { wins = []; cmd('net', true); things = [thing('foot', 700, 900)]; });
  const there = until(() => Math.abs(SK.x - net.kx) < 12 && PY.on === -3, 30); let goals = 0, saves = 0, most = 0, stuck = 0;
  for (let i = 0; i < 120; i++) {
    const o = things[0]; net.n = [0, 0]; net.over = 0; net.play = T + 60; until(() => Math.abs(SK.x - net.kx) < 12 && SK.st === 'idle', 12);
    Object.assign(o, { x: 700, y: 820, on: null, vx: 900 + (i % 12) * 110, vy: -200 - (i % 7) * 60, mine: true, judged: false, save: false, net: 0, rest: 0, kicks: 0 });
    until(() => net.n[0] + net.n[1] > 0 || !o.mine, 4); goals += net.n[0]; saves += net.n[1]; most = Math.max(most, net.peb.length);
    until(() => !o.net, 3); if (o.x * net.d > net.x * net.d + 5 && o.on !== -3) stuck++;
    if (net.peb.length > 8) { net.peb = []; net.q = []; }
  }
  return JSON.stringify({ there, goals, saves, most, stuck });
})()`));
check('Skrutt keeps goal and Pyssla scores', match.there && match.goals > 20 && match.saves > 20 && match.most > 1 && match.stuck === 0, JSON.stringify(match));
check('they leave the goal when nobody plays', await page.run(`until(() => !playing() && SK.goal && SK.goal.act !== 'keep', 200)`));

// Automatic mode: idle(seconds) arrives every two seconds
const idle = (seconds, at) => `for (let i = 0; i < ${seconds} / 2; i++) { idle(${at}); for (let k = 0; k < 100; k++) step(.02); }`;
check('calm once you have worked for a bit', await page.run(`stage(900, 1200); ${roofed}; cmd('mode', 0); ${idle(10, 1)} const early = calmly; ${idle(14, 1)} !early && calmly`));
check('lively when you pause', await page.run(`${idle(4, 30)} !calmly`));
check('home when you are away', await page.run(`${idle(70, 400)} SK.st === 'in' && PY.st === 'in'`));
check('and out to greet you', await page.run(`mouse = { x: 1000, y: 700 }; idle(0); until(() => Math.abs(SK.x - 1000) < 260 && Math.abs(PY.x - 1000) < 260, 20)`));
check('playing with them does not count as work', await page.run(`stage(900, 1200); cmd('mode', 0); for (let i = 0; i < 30; i++) { fun = T; idle(0); for (let k = 0; k < 100; k++) step(.02); } !calmly`));
check('calm stays calm when chosen', await page.run(`cmd('mode', 1); ${idle(40, 60)} calmly`));

// Sound: every effect exists, has a level, and plays; the two-hour run below then has the sound on
const pack = soundPack();
check('every sound effect has a file and a level', await page.run(`JSON.stringify(Object.keys(GAIN).sort())`) === JSON.stringify(Object.keys(pack).sort()));
await page.run(`window.PACK = ${JSON.stringify(pack)}; window.played = new Set(); window.wakeAudio = () => {};
const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (t) { played.add(Object.keys(loaded).find(k => loaded[k] === this.buffer) ?? 'unknown'); return start.call(this, t); };
audio(new OfflineAudioContext(2, 44100, 44100)); sound = 1; 0`);
const soak = JSON.parse(await page.run(`(() => {
  const L = [[one], [${uneven}]]; let bad = [], still = [0, 0], longest = 0, seen = new Set(); const last = [0, 0];
  for (const [list] of L) {
  stage(600, 1200, () => { cmd('crockery'); cmd('ball', 'foot'); buildT = 0; each(() => { g.digT = 20; g.palT = g.trickT = g.bringT = g.peek = g.bathT = 0; g.think = 1; }); }, list);
  cmd('mode', 0);
  for (let i = 0; i < 180000; i++) {
    if (i % 400 === 0) { mouse = { x: 100 + R() * (W - 200), y: 100 + R() * (H - 200) }; moveT = T; }
    if (i % 100 === 0) idle(i % 60000 < 20000 ? 1 : i % 60000 < 40000 ? 60 : 400);
    if (i % 9000 === 0) wins = [0, 1].map(k => { const x = 80 + k * 1200 + R() * 400, w = 900; return { id: k + 1, x, y: 200 + R() * 600, w, s: [[x, x + w]], flips: [], dir: 0 }; });
    if (i % 15000 === 0) cmd('snack');
    if (i % 50000 === 25000) { cmd('net', !net); if (net && things[0]) things[0].mine = true; }
    if (i === 90000) { built = 900; have = have.map(n => n + 1); placeTin(); }
    step(.02);
    for (const q of all()) { const k = q.who; seen.add(q.st); still[k] = !['in', 'sleep'].includes(q.st) && !away && Math.abs(q.x - last[k]) < .5 ? still[k] + 1 : 0; last[k] = q.x; longest = Math.max(longest, still[k]); if (!isFinite(q.x + q.y + q.trust) || q.x < 0 || q.x > W || q.y > H + 150) bad.push([i, q.who, q.st, q.x | 0, q.y | 0]); }
    for (const o of things) if (!isFinite(o.x + o.y) || o.y > H + 60) bad.push([i, o.k, o.x | 0, o.y | 0]);
  } }
  return JSON.stringify({ bad: bad.length, first: bad[0], longest: Math.round(longest / 50), seen: [...seen].join(' '), built });
})()`));
check('two hours pass without trouble', soak.bad === 0 && soak.longest < 90, JSON.stringify(soak));

const unheard = JSON.parse(await page.run(`T += 9; twinkle(); chime('goal'); clink('pebble'); JSON.stringify([...Object.keys(GAIN).filter(k => !played.has(k) && k !== 'purr_loop'), ...(played.has('unknown') ? ['unknown'] : [])])`));
check('and every effect was heard in that time', unheard.length === 0, unheard.join(' '));

await page.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
