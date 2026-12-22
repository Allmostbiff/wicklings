// The break timer: working beside you, knocking, and the break.
import { openStage, roofed, two } from './stage.mjs';

const { page, check, done } = await openStage();
const texts = `[...$('bell').querySelectorAll('button')].map(b => b.textContent).join()`;
const press = n => `$('bell').querySelectorAll('button')[${n}].click()`;
// Started with 25 minutes; `rung` goes on until they have knocked
const work = (more = '') => `stage(900, 1200, () => { ${roofed}; mouse = { x: 1300, y: 300 }; moveT = T; ${more} }); fun = -99; sent = []; cmd('timer', 25)`;
const rung = (more = '') => `${work(more)}; until(() => false, 3); timer.end = tick(); until(() => timer.n > 0, 10)`;

// While you work
check('the sign counts down the minutes', await page.run(`${work()}; draw(); const a = signed.split(',')[1], shown = $('sign').style.display === ''; tick = () => T * 1000 + 24.5 * 60000; draw(); const b = signed.split(',')[1]; cmd('timer', 0); draw(); shown && a === '25' && b === '1' && $('sign').style.display === 'none'`));
check('it goes by the clock, also when they were hidden meanwhile', await page.run(`${work()}; const t = timer.end; tick = () => t - 1000; step(.02); const before = timer.ph; tick = () => t + 3600000; step(.02); before === 'work' && timer.ph === 'ring'`));
for (const mode of [0, 1, 2]) check(`they stay calm and leave you alone (mood ${mode})`, await page.run(`stage(900, 1200, () => { ${roofed}; }); cmd('mode', ${mode}); cmd('ball', 'foot'); mouse = { x: 1300, y: 300 }; fun = -99; cmd('timer', 25); wishT = snailT = mothT = 0; let ok = calmly, hung = 0; for (let i = 0; i < 20000; i++) { if (i % 100 === 0) { idle(i % 1000 ? 1 : 30); moveT = T; } step(.02); ok &&= !wish && !guest; hung += all().some(q => q.st === 'hang' || q.fake); if (i > 2500) ok &&= calmly; } ok && !hung`));
check('they hammer on the house, now and then, in helmets', await page.run(`${work()}; const n = [0, 0]; let caps = 0; const was = helmet; helmet = (...a) => { caps++; was(...a); }; for (let i = 0; i < 50 * 600; i++) { step(.02); if (i % 500 === 0) { each(() => g.drawn = 0); draw(); } each(() => { if (g.make && g.brick == null) n[g.who]++; }); } helmet = was; n.every(k => k > 50 * 15 && k < 50 * 300) && caps > 20`));
check('they stay up with you at night', await page.run(`stage(900, 1200, () => { ${roofed}; mouse = { x: 1300, y: 300 }; }); fun = -99; clock = () => new Date(2026, 5, 15, 23); look(); cmd('mode', 0); each(() => set('sleep', 900)); cmd('timer', 25); let z = 0, w = 0; for (let i = 0; i < 50 * 600; i++) { step(.02); each(() => { z += ['sleep', 'in'].includes(g.st); w += !!g.make; }); } clock = () => new Date(2026, 5, 15, 12); look(); z / 60000 < .6 && w / 50 > 30`));
check('without a sound, unless you play with them', await page.run(`${work()}; until(() => false, 1); const h = () => { hush = {}; as(SK, () => { chirp(); tap(); hop(); }); return Object.keys(hush).length; }; const quiet1 = h(); fun = T; const loud = h(); quiet1 === 0 && loud === 3`));
check('building goes on as well', await page.run(`${work()}; have[3] = 8; built = 300; placeTin(); buildT = 0; const b = built; until(() => built > b, 400)`));

// Time is up
check('they come to the cursor and knock', await page.run(`${rung()}; until(() => Math.abs(SK.x - timer.x) < 80 && Math.abs(PY.x - timer.x) < 80, 12) && !$('bell').hidden && $('bell').textContent.includes('25 minutes are up') && ${texts} === 'Take 5 minutes,10 more minutes,Stop' && !calmly`));
check('also from home, and from sleep', await page.run(`${work()}; cmd('quiet', true); until(() => SK.st === 'in' && PY.st === 'in', 60); sent = []; timer.end = tick(); until(() => timer.n > 0, 10); !quiet && sent.includes('quiet 0') && until(() => Math.abs(SK.x - timer.x) < 80, 15) && all().every(q => q.st !== 'in')`));
check('three knocks, no more', await page.run(`${rung()}; until(() => false, 90); timer.n === 3 && ringing()`));
check('no answer means no', await page.run(`until(() => !timer, 240) && $('bell').hidden`));
check('it waits while you are away, or in the middle of a game', await page.run(`${work()}; away = true; timer.end = tick(); until(() => false, 5); const a = timer.ph; away = false; cmd('game', 'bowl'); until(() => false, 5); const b = timer.ph; cmd('game'); step(.02); a === 'work' && b === 'work' && timer.ph === 'ring'`));
check('the note stays on the screen it belongs to', await page.run(`let ok = true; for (const x of [5, 960, 1915, 1925, 3835]) for (const y of [20, 700, 1030]) { stage(900, 1200, () => {}, ${two}); cmd('timer', 25); mouse = { x, y }; timer.end = 0; step(.02); const b = $('bell').getBoundingClientRect(), s = x < 1920 ? 0 : 1920; ok &&= !b.width || b.left >= s && b.right <= s + 1920 && b.top >= 0 && b.bottom <= 1040; } ok`));

// The answers, with a real mouse
const [x, y] = JSON.parse(await page.run(`${rung()}; const b = $('bell').querySelector('button').getBoundingClientRect(); mouse = { x: b.x + 30, y: b.y + 20 }; heat(); JSON.stringify([b.x + 30, b.y + 20])`));
check('the note catches clicks', await page.run(`hot`));
for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
check('a break gives a treasure and five minutes', await page.run(`timer.ph === 'rest' && $('bell').hidden && things.filter(o => o.k === 'find' && o.gift).length === 1 && Math.round((timer.end - tick()) / 60000) === 5 && diary.some(e => NOTES[e[1]][0] === 'break')`));
check('and then they ask about another round', await page.run(`timer.end = tick(); step(.02); until(() => false, 1); const t = ${texts}; ${press(0)}; t === 'Another 25 minutes,Stop' && timer.ph === 'work' && timer.min === 25 && calmly`));
check('ten more minutes', await page.run(`${rung()}; ${press(1)}; const m = Math.round((timer.end - tick()) / 60000); timer.end = tick(); step(.02); m === 10 && $('bell').textContent.includes('10 more minutes are up') && !things.some(o => o.gift)`));
check('stop', await page.run(`until(() => false, 1); ${press(2)}; draw(); !timer && $('bell').hidden && $('sign').style.display === 'none' && !hot`));
check('a click that was already on its way does not answer it', await page.run(`${work()}; timer.end = tick(); step(.02); ${press(0)}; const still = ringing(); until(() => false, 1); ${press(0)}; still && timer.ph === 'rest'`));

// With everything else
check('starting again starts over', await page.run(`${rung()}; cmd('timer', 45); $('bell').hidden && timer.ph === 'work' && Math.round((timer.end - tick()) / 60000) === 45`));
check('a lively mood is lively again afterwards, a calm one stays calm', await page.run(`${work()}; const a = calmly; cmd('timer', 0); const b = calmly; cmd('mode', 1); cmd('timer', 25); cmd('timer', 0); const e = calmly; cmd('mode', 2); a && !b && e`));
check('it works without a house, a tin or Pyssla', await page.run(`stage(900, 1200); cmd('pal', false); cmd('house', false); mouse = { x: 1300, y: 300 }; cmd('timer', 15); until(() => SK.make, 120); draw(); timer.end = tick(); until(() => timer.n > 0, 10) && until(() => Math.abs(SK.x - timer.x) < 80, 15)`));
check('the first-day notes wait for it', await page.run(`stage(900, 1200, () => { have[5] = 1; placeTin(); }); hi = { k: 1, t: 0, s: 0, gap: T }; cmd('timer', 25); until(() => false, 2); draw(); const a = $('note').hidden; cmd('timer', 0); until(() => false, 1); draw(); a && !$('note').hidden`));
await page.run(`hi = timer = null; $('bell').hidden = true; 0`);

await done();
