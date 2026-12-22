// Hide and seek, and bowling with the crockery.
import { openStage, roofed, two } from './stage.mjs';

const { page, check, scene, done } = await openStage();
const win = `wins = [{ id: 1, x: 700, y: 560, w: 620, h: 400, s: [[700, 1320]], flips: [], dir: 0 }]`;
const hide = (more = '') => `stage(300, 1700, () => { ${win}; ${more} }); cmd('game', 'seek'); until(() => false, 1.5)`;

// Hide and seek
check('they hide, with a little showing', await page.run(`${hide()}; all().every(q => q.st === 'hide' && q.show > 8 && q.show < 70)`));
check('behind windows most of the time, and never both in one place', await page.run(`let n = 0, ok = true; const sides = new Set(); for (let i = 0; i < 150; i++) { ${hide()}; all().forEach(q => { if (q.on === 1) n++; sides.add(q.spot.side ?? 0); }); ok &&= SK.on !== PY.on || Math.abs(SK.x - PY.x) > 100; } ok && n > 200 && sides.size === 3`));
check('what shows can be clicked, the rest cannot', await page.run(`let ok = true; for (let i = 0; i < 60; i++) { ${hide(roofed)}; each(() => { const [x, y, w, h] = pose().hit; ok &&= onG({ x: x + w / 2, y: y + h / 2 }) && !onG({ x: x + w / 2 + 300, y }) && (g.spot.side ? true : !onG({ x, y: y + h + 20 })); }); } ok`));
check('the cursor does not give them away', await page.run(`${hide()}; const [x, y, w, h] = as(SK, pose).hit; cursor(x + w / 2, y + h / 2); heat(); hot && document.documentElement.style.cursor === 'default'`));
check('nor does resting it on them', await page.run(`until(() => false, 3); SK.st === 'hide' && !SK.duck`));
check('finding both ends the game and keeps the time', await page.run(`${hide()}; found(SK); const one = !!game && SK.st === 'air'; until(() => false, 4); found(PY); one && !game && best[0] >= 5 && best[0] <= 7 && !$('say').hidden && diary.some(e => NOTES[e[1]][0] === 'seek')`));
await page.run(`${hide()}; T += 5; each(() => g.up = 1e9); until(() => false, .5); 0`);
for (const who of ['SK', 'PY']) {
  const [x, y] = JSON.parse(await page.run(`awake = false; const [x, y, w, h] = as(${who}, pose).hit; cursor(x + w / 2, y + h / 2); JSON.stringify([x + w / 2, y + h / 2])`));
  for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
}
check('a mouse click finds them', await page.run(`!game && best[0] > 0 && all().every(q => q.st !== 'hide')`));
check('with only full-screen windows they spread out along the taskbar too', await page.run(`const xs = []; for (let i = 0; i < 60; i++) { stage(3000, 3500, () => { wins = []; }, ${two}); cmd('game', 'seek'); xs.push(SK.x, PY.x); } Math.min(...xs) < 1500 && Math.max(...xs) > 2500 && xs.filter(x => Math.abs(x - tinX) > 500).length > 25`));
check('a better time is kept, a worse one is not', await page.run(`best = [3, 0]; cmd('game', 'seek'); until(() => false, 6); found(SK); found(PY); const worse = best[0]; best = [50, 0]; cmd('game', 'seek'); until(() => false, 6); found(SK); found(PY); worse === 3 && best[0] < 10`));
check('moving a window along keeps them hidden behind it', await page.run(`${hide()}; as(SK, () => { g.spot = { id: 1, x: 900, e: 0 }; g.on = 1; g.x = 900; }); windows([{ id: 1, x: 660, y: 520, w: 620, h: 400, s: [[660, 1280]] }]); step(.02); SK.st === 'hide' && SK.x === 860 && SK.y === 520`));
check('closing it gives them away', await page.run(`windows([]); step(.02); step(.02); SK.st !== 'hide' && !!game === (PY.st === 'hide')`));
check('so does moving the tin', await page.run(`${hide('have[0] = 1')}; as(SK, () => { g.spot = { id: base(), x: tinX, e: 40 }; g.on = base(); g.x = tinX; g.y = tinY; }); mouse = { x: tinX, y: tinY - 20 }; ptr = { tin: true, dx: 0, move: 0 }; cursor(tinX + 60, tinY - 20); ptr = null; SK.st === 'air'`));
check('they come out by themselves in the end', await page.run(`${hide()}; until(() => !game, 100) && all().every(q => q.st !== 'hide') && best[0] === 0 && until(() => all().every(q => q.on != null), 10)`));
check('it works without any windows, and with Skrutt alone', await page.run(`stage(300, 1700, () => { wins = []; }); cmd('pal', false); cmd('game', 'seek'); until(() => false, 1.5); const ok = SK.st === 'hide'; found(SK); ok && !game`));
check('they can be stopped, and sent home', await page.run(`${hide()}; cmd('game'); const stopped = !game && SK.st === 'air'; cmd('game', 'seek'); cmd('quiet', true); step(.02); const home = !game && SK.st !== 'hide'; cmd('quiet', false); stopped && home`));
check('a game calls them out from home', await page.run(`stage(900, 1300); ${roofed}; cmd('quiet', true); until(() => SK.st === 'in' && PY.st === 'in', 40); sent = []; cmd('game', 'seek'); !quiet && sent.includes('quiet 0') && SK.st === 'hide'`));
check('everything is drawn, in every kind of place', await page.run(`${hide(roofed)}; for (const s of [{ id: 1, x: 900, e: 0 }, { id: 1, x: 718, e: 0, side: -1 }, { id: 1, x: 1302, e: 0, side: 1 }, { id: 0, x: tinX, e: 40 }, { id: 0, x: hutX(), e: 138 }]) { each(() => { g.spot = s; g.on = s.id; g.x = s.x; g.drawn = 0; }); draw(); } const x = SK.x; x === hutX() && SK.ang === 0`));

// Bowling
const lane = `stage(300, 1700); cmd('game', 'bowl'); until(() => game.ball.on != null, 5)`;
const roll = v => `(() => { const o = game.ball; o.x = game.x1; o.y = game.y; o.on = null; o.vx = game.d * ${v}; o.vy = 0; bowled(o); })()`;
check('the lane is set', await page.run(`${lane}; game.pins.length === 6 && game.ph === 'ready' && game.pins.every(p => p.x > 0 && p.x < W) && Math.abs(game.ball.x - game.x0) > 500 && until(() => SK.on === game.id && PY.on === game.id, 5)`));
const falls = JSON.parse(await page.run(`const out = []; for (const v of [500, 900, 1300, 1700, 2200]) { let n = 0, strikes = 0; for (let i = 0; i < 40; i++) { ${lane}; ${roll('v')}; until(() => game.ph !== 'roll' && game.ph !== 'count', 12); const k = game.down; n += k; strikes += k === 6; } out.push([v, +(n / 40).toFixed(1), strikes]); } JSON.stringify(out)`));
check('a harder throw takes more, and strikes are possible but not certain', falls.every((f, i) => !i || f[1] >= falls[i - 1][1] - .3) && falls[4][2] > 3 && falls[4][2] < 39 && falls[0][1] < 3, JSON.stringify(falls));
const [bx, by, dir] = JSON.parse(await page.run(`awake = false; ${lane}; const o = game.ball; cursor(o.x, o.y - 12); JSON.stringify([o.x, o.y - 12, game.d])`));
await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: bx, y: by, button: 'left', clickCount: 1 });
const held = await page.run(`const ok = !!game.ball.held; for (let i = 1; i <= 12; i++) { cursor(${bx} + game.d * i * 24, ${by}); step(.016); } ok`);
await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: bx + dir * 288, y: by, button: 'left', clickCount: 1 });
const thrown = await page.run(`const v = Math.round(game.ball.vx * game.d), ph = game.ph; until(() => game.ph === 'prep', 12); JSON.stringify([ph, v, game.down])`);
check('the ball is thrown with the mouse', held && thrown.startsWith('["roll"') && JSON.parse(thrown)[2] > 0, thrown);
check('a high ball flies over', await page.run(`${lane}; const o = game.ball; o.x = game.x0 - game.d * 260; o.y = game.y - 260; o.on = null; o.vx = game.d * 1600; o.vy = -500; bowled(o); until(() => game.ph === 'prep', 12) && game.down <= 2`));
check('no throwing from right in front: Skrutt sends the ball back', await page.run(`${lane}; const o = game.ball; o.x = game.x0 - game.d * 80; o.on = null; o.vx = game.d * 1500; bowled(o); const go = game.go; until(() => false, .5); game.ph === 'prep' && until(() => game.ph === 'ready' && Math.abs(game.ball.vx) < 20, 20) && game.go === go && game.pins.every(p => !p.st) && (game.x0 - game.ball.x) * game.d > 200`));
check('Skrutt sends the ball back', await page.run(`${lane}; ${roll(700)}; until(() => game.ph === 'prep', 12); game.pins.some(p => p.st) || (game.up = true); const t = T, go = game.go; until(() => game.ph === 'ready', 30) && T - t < 9 && until(() => Math.abs(game.ball.vx) < 20, 12) && (game.x0 - game.ball.x) * game.d > 200 && (go !== 2 || game.go === 2)`));
check('Pyssla sets the pins up for the next round', await page.run(`${lane}; game.go = 2; ${roll(1200)}; until(() => game.ph === 'prep', 12); const fell = game.pins.filter(p => p.st).length, t = T; until(() => game.ph === 'ready', 30) && fell > 0 && T - t < 9 && game.round === 2 && game.pins.every(p => !p.st)`));
check('a whole game is played to the end and the score kept', await page.run(`${lane}; let n = 0; while (game && game.ph !== 'over' && n++ < 8) { until(() => game.ph === 'ready' && Math.abs(game.ball.vx) < 60, 30); ${roll('1300')}; until(() => game.ph === 'prep' || game.ph === 'over', 12); } const s = game.score; until(() => !game, 20) && n >= 3 && n <= 6 && s > 6 && best[1] === s && !things.length && $('lane').style.display === 'none' && diary.some(e => NOTES[e[1]][0] === 'bowl')`));
check('it is put away when nobody throws', await page.run(`${lane}; until(() => !game, 100) && !things.length`));
check('or when everything is cleared away', await page.run(`${lane}; cmd('clear'); step(.02); !game`));
check('the goal and the lane are never up at once', await page.run(`${lane}; cmd('net', true); const a = !game && !!net; sent = []; cmd('game', 'bowl'); a && !!game && !net && sent.includes('net 0')`));
check('it works on either of two screens, away from the house', await page.run(`let ok = true; for (const x of [300, 3000]) { stage(3000, 3500, () => {}, ${two}); mouse = { x, y: 500 }; cmd('game', 'bowl'); const s = at(x, 500); ok &&= game.pins.every(p => p.x > s.x && p.x < s.x + s.w && Math.abs(p.x - tinX) > 400) && game.ball.x > s.x && game.ball.x < s.x + s.w; } ok`));
check('a screen that goes away ends the game', await page.run(`screens(1920, 0, one); !game`));
check('best results are saved and read back', await page.run(`stage(300, 1300); best = [12, 27]; sent = []; save(); const v = sent.find(m => m.startsWith('save ')).slice(5).split(' ').map(Number); best = [0, 0]; cmd('state', v); v.length <= 64 && best.join() === '12,27'`));
check('wishes for a game come true', await page.run(`let ok = true; for (const k of ['seek', 'bowl']) { stage(300, 1300); dream(SK, WISHES.findIndex(w => w[0] === k)); const b = bubble(); ptr = { wish: true, move: 0 }; lift(); ok &&= game?.k === k && !wish; } ok`));

await done();
