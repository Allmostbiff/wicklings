// Spring and Halloween: what grows on the windows, the hats, painted eggs and something sweet.
import { openStage, roofed } from './stage.mjs';

const { page, check, scene, done } = await openStage();
const on = (month, day, hour = 12, year = 2026) => `clock = () => new Date(${year}, ${month - 1}, ${day}, ${hour}); look()`;

// The calendar
check('each season starts and ends on its day', await page.run(`const s = (m, d) => { clock = () => new Date(2026, m - 1, d, 12); look(); return sky.sea; };
  [[3, 19], [3, 20], [5, 31], [6, 1], [10, 16], [10, 17], [10, 31], [11, 1], [11, 30], [12, 1], [12, 31], [1, 1]].map(q => s(...q)).join() === ',spring,spring,,,spook,spook,,,dec,dec,'`));
check('a season can be kept all year, or turned off', await page.run(`${on(6, 15)}; const seen = [0, 1, 2, 3, 4].map(v => { cmd('season', v); return sky.sea; }).join(); ${on(12, 5)}; cmd('season', 0); const off = sky.sea; cmd('season', 1); seen === ',,spring,spook,dec' && off === '' && sky.dec`));
check('Easter falls on the right day', await page.run(`[[2024, 331], [2025, 420], [2026, 405], [2027, 328], [2028, 416], [2035, 325], [2038, 425]].every(([y, d]) => easter(y) === d)`));

// On the windows
for (const [name, month, day] of [['flowers', 4, 20], ['leaves', 10, 20]]) {
  check(`${name} grow on the windows and fall off one that moves`, await page.run(`stage(900, 1300); cmd('season', 0); drawSnow(); cmd('season', 1); ${on(month, day)}; drifts.clear(); $('snow').replaceChildren(); snowP = null; bare.clear(); bare.set(1, T); drawSnow(); const k = () => [...drifts.values()][0].k, thin = k(); until(() => false, 200); drawSnow(); const deep = k(); sparks = []; windows([{ id: 1, x: 760, y: 560, w: 620, h: 400, s: [[760, 1380]] }]); drawSnow(); const ok = thin < .3 && deep === 1 && k() < .3 && sparks.length > 0; windows([]); drawSnow(); ok && drifts.size === 0`));
}
check('something is drawn there, and only above and on the edge', await page.run(`let ok = true; for (const v of [2, 3, 4]) { stage(900, 1300); cmd('season', v); drawSnow(); const e = [...drifts.values()][0].el, d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; ok &&= n > 300 && e.height <= 36 * D; } ok`));
check('one season never leaves anything behind for the next', await page.run(`stage(900, 1300); cmd('season', 2); drawSnow(); things.push(thing('egg', 1000, floor, { on: 0, n: 0 })); const e = [...drifts.values()][0].el; cmd('season', 3); drawSnow(); const a = !e.isConnected && drifts.size === 1 && !things.length; cmd('season', 0); drawSnow(); a && !drifts.size && !$('snow').childElementCount`));
check('a held egg is let go when spring ends', await page.run(`stage(900, 1300); cmd('season', 2); things.push(thing('egg', 1000, floor, { on: 0, n: 0 })); ptr = { o: things[0], move: 0 }; cmd('season', 1); ptr === null && !things.length`));

// Hats and house
check('the house and the goblins are drawn in every season, by day and night, with every look', await page.run(`stage(900, 1300); ${roofed}; for (const v of [0, 2, 3, 4]) for (const h of [12, 23]) { clock = () => new Date(2026, 5, 15, h); cmd('season', v); look(); for (let i = 0; i < 4; i++) { worn = [i, i, i, i]; drawHut(); } each(() => { for (const st of ['idle', 'sleep', 'drag', 'eat', 'bath']) { g.food = thing('sweet', 0, 0, { n: 1 }); g.grab = 40; g.st = st; g.drawn = 0; draw(); } }); } ${on(6, 15)}; true`));
const top = who => `(() => { let n = 0; const keep = HATS[sky.sea]; HATS[sky.sea] = (...a) => { n++; keep(...a); }; each(() => g.drawn = 0); draw(); HATS[sky.sea] = keep; return n; })()`;
check('something from the wardrobe goes before the season hat', await page.run(`stage(900, 1300); cmd('season', 3); const both = ${top()}; wares = 1; on[0] = 1; const one = ${top()}; both === 2 && one === 1`));

// Painted eggs
check('eggs hide in spring only, one at a time', await page.run(`stage(900, 1300); ${on(6, 15)}; eggT = 0; until(() => false, 5); const none = things.length; ${on(5, 10)}; eggT = 0; until(() => false, 5); const one = things.length; eggT = 0; until(() => false, 5); none === 0 && one === 1 && things[0].k === 'egg' && things.length === 1`));
check('and more of them at Easter', await page.run(`stage(900, 1300); let n = []; for (const [m, d] of [[4, 2], [4, 3], [4, 5], [4, 6], [4, 7]]) { things = []; clock = () => new Date(2026, m - 1, d, 12); look(); for (let i = 0; i < 6; i++) layEgg(); n.push(things.length); } n.join() === '1,3,3,3,1'`));
check('never under the house, and on windows as well', await page.run(`stage(900, 1300); ${on(5, 10)}; let ok = true, high = 0; for (let i = 0; i < 300; i++) { things = []; layEgg(); ok &&= things.length === 1 && (things[0].on > 0 || things[0].x - tinX > 339 || things[0].x - tinX < -89); high += things[0].on > 0; } ok && high > 100 && high < 290`));
const [ex, ey] = JSON.parse(await page.run(`stage(300, 1700); ${on(5, 10)}; things.push(thing('egg', 1100, floor, { on: 0, n: 2 })); mouse = { x: 1100, y: floor - 12 }; heat(); JSON.stringify([1100, floor - 12])`));
for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: ex, y: ey, button: 'left', clickCount: 1 });
check('a mouse click opens one, with a treasure inside', await page.run(`things.length === 1 && things[0].k === 'find' && FINDS[things[0].n] && until(() => things[0]?.on === 0, 5) && diary.some(e => NOTES[e[1]][0] === 'egg')`));
check('the treasure ends up in the tin', await page.run(`each(() => g.think = .1); until(() => { each(() => g.think = Math.min(g.think, .2)); return have.some(Boolean); }, 200)`));
check('Skrutt opens one that nobody found', await scene(900, 1700, `${on(5, 10)}; things.push(thing('egg', 1100, floor, { on: 0, n: 1, born: T - 301 })); SK.think = .1`, `!things.some(o => o.k === 'egg') && things.some(o => o.k === 'find')`, 60));
check('an egg can be moved without breaking', await page.run(`stage(300, 1700); ${on(5, 10)}; things.push(thing('egg', 1100, floor, { on: 0, n: 0 })); const o = things[0]; o.held = true; o.on = null; ptr = { o, move: 200 }; mouse = { x: 1300, y: floor - 200 }; step(.02); lift(); until(() => o.on != null, 5) && things.includes(o)`));
check('eggs let clicks through while you work', await page.run(`stage(300, 1700); ${on(5, 10)}; things.push(thing('egg', 1100, floor, { on: 0, n: 0 })); mouse = { x: 1100, y: floor - 12 }; const a = !!onO(mouse); cmd('mode', 1); a && !onO(mouse)`));

// Something sweet
check('they only wish for sweets before Halloween', await page.run(`stage(900, 1300); let n = 0, m = 0; for (const v of [0, 3]) { cmd('season', v); for (let i = 0; i < 80; i++) { wish = null; wishT = 0; lastWish = -1; longing(.02); if (wish?.k === TREAT) v ? m++ : n++; } } wish = null; wishT = 1e9; n === 0 && m > 20 && m < 75`));
check('a click on the bubble throws one, and it is eaten', await page.run(`let ok = true; for (const q of [SK, PY]) { stage(900, 1300); cmd('season', 3); q.trust = 30; dream(q, TREAT); ptr = { wish: true, move: 0 }; lift(); ok &&= things[0]?.k === 'sweet' && until(() => { each(() => g.think = Math.min(g.think, .2)); return !wish; }, 40) && q.trust > 33 && diary.some(e => NOTES[e[1]][0] === 'treat') && !diary.some(e => NOTES[e[1]][0] === 'ate'); } ok`));
check('nothing sweet means bats, and no hard feelings', await page.run(`stage(900, 1300); cmd('season', 3); dream(PY, TREAT); const t = PY.trust; wish.t = .1; sparks = []; until(() => !wish, 3); const n = sparks.filter(p => p.bat).length; draw(); n === 9 && PY.trust === t && until(() => !sparks.length, 5) && diary.some(e => NOTES[e[1]][0] === 'trick' && e[2] === 1)`));
check('other wishes run out quietly', await page.run(`stage(900, 1300); cmd('season', 3); dream(PY, 2); wish.t = .1; sparks = []; until(() => !wish, 3); !sparks.some(p => p.bat)`));
await page.run(`cmd('season', 1); ${on(6, 15)}; 0`);

await done();
