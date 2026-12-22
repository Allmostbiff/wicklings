// The thought bubbles, and what it takes to make them come true.
import { openStage } from './stage.mjs';

const { page, check, scene, done } = await openStage();
const kind = k => `WISHES.findIndex(w => w[0] === '${k}')`, got = `(!wish && diary.some(e => NOTES[e[1]][0] === 'wish'))`;
// Someone wishes for something, then `act` happens
const wishing = (who, k, act, seconds = 0, a = 0) => page.run(`stage(300, 1300); dream(${who}, ${kind(k)}, ${a}); const before = ${who}.trust; ${act}; ${seconds ? `until(() => ${got}, ${seconds})` : got} && ${who}.trust >= before + 4`);

check('a wish comes by itself', await page.run(`stage(300, 1300); wishT = 0; until(() => wish && wishful(), 20)`));
check('and is forgotten in the end, with no hard feelings', await page.run(`const t = [SK.trust, PY.trust].join(); wish.t = .1; until(() => !wish, 60) && [SK.trust, PY.trust].join() === t && wishT > T + 200 && $('think').style.display === 'none'`));
check('they wish for different things, and only what makes sense', await page.run(`const seen = {}; let ok = true, was = -1; for (let i = 0; i < 400; i++) { stage(300, 1300); lastWish = was; wares = 5; wishT = 0; step(.02); if (!wish) { ok = false; break; } const k = WISHES[wish.k][0]; ok &&= wish.k !== was && !(wish.q === PY && ['net', 'crockery'].includes(k)); was = wish.k; seen[k] = 1; } ok && !seen.treat /* only before Halloween */ && Object.keys(seen).length === WISHES.length - 1`));
check('a mushroom', await wishing('PY', 'snack', `cmd('snack'); PY.think = .1`, 90));
check('the other one leaves it alone', await page.run(`stage(300, 1300); dream(PY, 0); things.push(thing('snack', 400, floor - 5)); SK.think = .1; PY.think = 999; !until(() => SK.st === 'eat', 60)`));
check('one of their own does not count', await page.run(`stage(300, 1300); dream(SK, 0); as(SK, () => { g.food = { k: 'shroom', n: 0 }; set('eat', .05); }); until(() => SK.st !== 'eat', 3) && !!wish`));
check('a ball, from the menu', await wishing('SK', 'ball', `cmd('ball', 'tennis')`));
check('a ball, thrown by hand', await wishing('PY', 'ball', `things.push(thing('foot', 900, 500)); const o = things[0]; o.held = true; ptr = { o, move: 90 }; lift()`));
check('a cuddle', await wishing('PY', 'pet', `for (let i = 0; i < 200; i++) { mouse = { x: 1300, y: floor - 30 }; as(PY, () => stroke(20)); step(.02); }`));
check('a lift up to a window', await wishing('PY', 'ride', `PY.st = 'drag'; PY.on = null; mouse = { x: 1000, y: 470 }; ptr = { g: PY, move: 90 }; until(() => false, .3); lift()`, 5));
check('but not onto the floor', await page.run(`stage(300, 1500); dream(PY, ${kind('ride')}); PY.st = 'drag'; PY.on = null; mouse = { x: 1500, y: 900 }; ptr = { g: PY, move: 90 }; until(() => false, .3); lift(); until(() => PY.on === 0, 5) && !!wish`));
check('climbing up there alone is not a lift', await page.run(`stage(300, 1300); dream(PY, ${kind('ride')}); PY.goal = { id: 1, x: 1000, act: 'rest' }; until(() => PY.on === 1, 30) && !!wish`));
check('no windows left, no wish for one', await page.run(`windows([]); step(.02); !wish`));
check('a firefly', await wishing('SK', 'fly', `cmd('fly', true)`));
check('something to push', await wishing('SK', 'crockery', `cmd('crockery')`));
check('a football goal', await wishing('SK', 'net', `cmd('net', true)`));
check('something to wear, and only that', await page.run(`stage(300, 1300); wares = 5; dream(PY, WEAR, 2); put(0, 2); const still = !!wish; put(2, 1); const wrong = !!wish; put(2, 2); still && wrong && ${got}`));
check('it is written in the diary', await page.run(`showDiary(); [...$('leaf').querySelectorAll('li')].some(e => e.textContent === "Pyssla wished for a wizard's hat, and got it.")`));
check('the hoard says what it is', await page.run(`stage(300, 1300); dream(SK, 0); view = 'hoard'; showPanel(); const t = $('mood').textContent; panel.hidden = true; t.endsWith('Wishes for a mushroom.')`));

// Clicking the bubble
const click = `const b = bubble(); mouse = { x: b.x, y: b.y }; const hit = onWish(mouse); ptr = { wish: true, move: 0 }; lift()`;
check('a click on the bubble gives a mushroom', await page.run(`stage(300, 1300); dream(PY, 0); ${click}; hit && things.some(o => o.k === 'snack' && Math.abs(o.x - PY.x) < 330)`));
check('or a ball', await page.run(`stage(300, 1300); dream(SK, 1); ${click}; ${got} && BOUNCE[things[0].k] > 0`));
check('a firefly given that way flies off again', await page.run(`stage(300, 1300); sent = []; dream(SK, ${kind('fly')}); ${click}; const lit = !!fly && sent.includes('fly 1'); until(() => !fly, 90) && lit && sent.includes('fly 0')`));
check('and a goal is put away after the game', await page.run(`stage(300, 1300); sent = []; dream(SK, ${kind('net')}); ${click}; const up = !!net && sent.includes('net 1'); until(() => !net, 200) && up && sent.includes('net 0')`));
check('one from the menu stays', await page.run(`stage(300, 1300); cmd('net', true); cmd('fly', true); !until(() => !net || !fly, 300)`));
check('for a cuddle a click is not enough', await page.run(`stage(300, 1300); dream(SK, 2); ${click}; hit && !!wish`));
check('it lets a click through when you rest on it', await page.run(`stage(300, 1300); dream(PY, 0); let b = bubble(); cursor(b.x - 4, b.y); cursor(b.x, b.y); heat(); const first = hot; until(() => false, 2); heat(); first && !hot`));
check('no new wishes while you work or at night', await page.run(`stage(300, 1300); cmd('mode', 0); calmly = true; wishT = 0; const work = until(() => wish, 30); cmd('mode', 0); calmly = false; fun = -99; clock = () => new Date(2026, 5, 15, 23); look(); const night = until(() => wish, 5); clock = () => new Date(2026, 5, 15, 12); look(); !work && !night`));
check('the bubble hides while they sleep', await page.run(`stage(300, 1300); dream(SK, 0); as(SK, () => set('sleep', 60)); drawWish(); $('think').style.display === 'none' && !onWish(bubble())`));
check('it stays on the screen', await page.run(`stage(1900, 20); dream(SK, 0); const a = bubble(); SK.y = 80; const b = bubble(); wish = null; dream(PY, 0); const e = bubble(); a.x < 1900 && a.d === -1 && b.y >= 34 && e.x > 32`));

await done();
