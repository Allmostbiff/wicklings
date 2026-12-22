// The first day: the suitcase, and the four notes.
import { openStage, two } from './stage.mjs';

const { page, check, done } = await openStage();
const mouse = async (x, y, ...types) => { for (const type of types) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
const fresh = `stage(900, 1200); have = FINDS.map(() => 0); placeTin(); sent = []; T = 0.5; cmd('first'); moveT = T`;
const note = k => `stage(900, 1200, () => { have[5] = 1; placeTin(); }); mouse = { x: 1500, y: 300 }; met = ${k}; hi = { k: ${k}, t: 0, s: 0, gap: T }; sent = []; until(() => false, .5); draw()`;

// Moving in
check('they come down with the suitcase, onto the place for the tin', await page.run(`${fresh}; until(() => false, 4); draw(); const up = SK.y < floor - 100 && PY.y < SK.y && SK.st === 'come' && $('bag').style.display === '' && tin.hidden; until(() => hi.ph === 'land', 10); up && Math.abs(hi.x - tinX) < 1 && hi.y === floor && !$('say').hidden`));
check('it turns into the tin, with a first treasure in it', await page.run(`until(() => hi?.k === 1, 6); have.filter(Boolean).length === 1 && !tin.hidden && $('bag').style.display === 'none' && diary.some(e => NOTES[e[1]][0] === 'came') && [SK, PY].every(q => q.st !== 'come')`));
check('and they stand on the floor, apart', await page.run(`until(() => SK.on === 0 && PY.on === 0, 5) && Math.abs(SK.x - PY.x) > 40`));
check('they cannot be caught on the way down, and nothing else begins', await page.run(`${fresh}; until(() => false, 4); const [x, y] = [SK.x, SK.y - 30]; const free1 = !onWho({ x, y }); cmd('game', 'seek'); cmd('shift'); snailT = wishT = 0; until(() => false, 1); free1 && !game && !guest && !wish && SK.st === 'come'`));
check('a change of screens on the way does not drop them', await page.run(`${fresh}; until(() => false, 3); size(); screens(0, 0, one); const held = SK.st === 'come' && PY.st === 'come'; held && until(() => hi.k === 1, 14)`));
check('with Skrutt alone, or on a second screen to the right', await page.run(`${fresh}; cmd('pal', false); until(() => hi.k === 1, 14); const alone = !tin.hidden; stage(3000, 3300, () => {}, ${two}); tinAt = { n: 0, x: 1860 }; placeTin(); have = FINDS.map(() => 0); placeTin(); cmd('first'); let ok = true; until(() => { ok &&= SK.x > 1920 && SK.x < 3840; return hi.k === 1; }, 14); until(() => SK.on != null && PY.on != null, 5); alone && ok && SK.x > 1920 && PY.x > 1920`));

// The notes, with a real mouse
await page.run(`${note(1)}; const q = SK; cursor(q.x - 30, q.y - 40); 0`);
check('the first note is about stroking', await page.run(`!$('note').hidden && $('note').textContent.includes('Stroke Skrutt') && until(() => { cursor(SK.x + Math.sin(T * 9) * 25, SK.y - 40); return hi.k === 2; }, 15) && met === 2 && sent.some(m => m.startsWith('save '))`));
check('Skrutt waits there to be stroked, even with the cursor resting on him', await page.run(`${note(1)}; const x = SK.x; mouse = { x, y: SK.y - 40 }; until(() => false, 20); SK.x === x && !SK.duck && hi.k === 1`));
const [bx, by, d] = JSON.parse(await page.run(`${note(2)}; until(() => hi.ball?.on != null && !hi.ball.vx, 10); draw(); const o = hi.ball; cursor(o.x, o.y - 14); JSON.stringify([o.x, o.y - 14, hd])`));
check('a ball is put out, and they leave it alone', await page.run(`$('note').textContent.includes('Throw the ball') && (() => { const o = hi.ball, x = o.x; mouse = { x: -99, y: -99 }; until(() => false, 15); return things.includes(o) && Math.abs(o.x - x) < 1; })()`));
check('and keep out of the way of it', await page.run(`${note(2)}; until(() => hi.ball?.on != null && !hi.ball.vx, 10); let n = 0; for (let k = 0; k < 6; k++) { each(() => { g.x = hi.ball.x + (g.who ? 20 : -15); g.goal = null; set('idle', .1); }); until(() => false, 2.5); if (all().every(q => Math.abs(q.x - hi.ball.x) > 60)) n++; } n === 6`));
await page.run(`${note(2)}; until(() => hi.ball?.on != null && !hi.ball.vx, 10); cursor(${bx}, ${by}); 0`);
await mouse(bx, by, 'mousePressed');
await page.run(`for (let i = 1; i <= 10; i++) { cursor(${bx} + ${d} * i * 22, ${by} - i * 8); step(.016); } 0`);
await mouse(bx + d * 220, by - 80, 'mouseReleased');
check('throwing it brings the next note', await page.run(`hi.k === 3 && until(() => false, 2) === false && until(() => things.some(o => o.kicks > 0), 40)`));
const [tx, ty] = JSON.parse(await page.run(`${note(3)}; cursor(tinX, tinY - 20); JSON.stringify([tinX, tinY - 20])`));
await mouse(tx, ty, 'mousePressed', 'mouseReleased');
check('a click on the tin opens it and brings the last one, once it is closed again', await page.run(`const open = !panel.hidden; step(.02); const four = hi.k === 4; until(() => false, 3); draw(); const waits = $('note').hidden; togglePanel(false); until(() => false, .5); draw(); open && four && waits && !$('note').hidden && $('note').textContent.includes('Right-click')`));
const [sx, sy] = JSON.parse(await page.run(`${note(4)}; cursor(SK.x, SK.y - 40); JSON.stringify([SK.x, SK.y - 40])`));
for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: sx, y: sy, button: 'right', clickCount: 1 });
check('a right-click ends it, for good', await page.run(`hi === null && met === MET && sent.includes('menu') && Number(sent.filter(m => m.startsWith('save ')).at(-1).split(' ').at(-1)) === MET`));

// Skipping and waiting
const [nx, ny] = JSON.parse(await page.run(`${note(1)}; const b = hi.box; cursor(b.x + b.w / 2, b.y + 20); JSON.stringify([b.x + b.w / 2, b.y + 20])`));
check('a note catches the click', await page.run(`hot`));
await mouse(nx, ny, 'mousePressed', 'mouseReleased');
check('and is skipped', await page.run(`hi.k === 2 && met === 2`));
check('what nobody does goes away by itself, but only while you are there', await page.run(`${note(1)}; moveT = -99; until(() => false, 120); const waits = hi.k === 1; until(() => { if (Math.random() < .02) moveT = T; return !hi; }, 500); waits && !hi && met === MET`));
check('games, the hoard and going home put the notes aside', await page.run(`${note(1)}; const seen = () => { step(.02); draw(); return !$('note').hidden; }; const a = seen(); cmd('hoard'); const b = seen(); cmd('hoard'); cmd('quiet', true); const e = seen(); cmd('quiet', false); cmd('game', 'seek'); const f = seen(); cmd('game'); a && !b && !e && !f && seen()`));
check('notes stay on the screen', await page.run(`let ok = true; for (const x of [60, 1000, 1880]) for (const k of [1, 2, 3, 4]) { stage(x, 900); have[5] = 1; tinAt = { n: 0, x }; placeTin(); hi = { k, t: 0, s: 0, gap: T }; until(() => false, 1); draw(); const b = $('note').getBoundingClientRect(); ok &&= b.left >= 0 && b.right <= 1920 && b.top >= 0 && b.bottom <= 1040; } ok`));

// Who gets to see it
const state = extra => `stage(900, 1200); T = 0.5; have[5] = 1; met = ${extra}; sent = []; save(); v = sent[0].slice(5).split(' ').map(Number)`;
check('an older save never shows it', await page.run(`let v; ${state('MET')}; v.pop(); cmd('state', v); hi === null && met === MET && v.length < 64`));
check('one that was broken off goes on where it was', await page.run(`let v; ${state('3')}; cmd('state', v); const a = hi.k === 3; ${state('0')}; cmd('state', v); a && hi.k === 0 && SK.st === 'come'`));
check('a finished one does not come back', await page.run(`let v; ${state('MET')}; cmd('state', v); hi === null`));
check('the menu shows the notes again, without the suitcase', await page.run(`stage(900, 1200, () => { have[5] = 1; placeTin(); }); T = 100; quiet = true; sent = []; cmd('tour'); until(() => false, 1); draw(); hi.k === 1 && !quiet && sent.includes('quiet 0') && !$('note').hidden && met === MET && (learned(true), met === MET)`));
await page.run(`hi = null; 0`);

await done();
