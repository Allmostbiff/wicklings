// Day and night, December, mushrooms and the diary.
import { openStage, roofed } from './stage.mjs';

const { page, check, scene, done } = await openStage();
const at = (month, day, hour) => `clock = () => new Date(2026, ${month - 1}, ${day}, ${Math.floor(hour)}, ${Math.round(hour % 1 * 60)}); look()`;

// Day and night
check('dark early in winter and late in summer', await page.run(`const d = (m, h) => { clock = () => new Date(2026, m, 21, h); look(); return sky.dark; }; d(11, 17) && d(11, 7) && !d(11, 12) && !d(5, 20) && !d(5, 6) && d(5, 23)`));
check('the house lights up after dark', await page.run(`stage(900, 1300); ${roofed}; ${at(6, 15, 12)}; const day = hutLit; ${at(6, 15, 23)}; !day && hutLit`));
const asleep = (hour, mode) => page.run(`stage(900, 1300); ${roofed}; ${at(6, 15, hour)}; cmd('mode', ${mode}); each(() => g.think = 1); (() => { let n = 0; for (let i = 0; i < 60000; i++) { step(.02); each(() => { if (['sleep', 'in'].includes(g.st)) n++; }); } return Math.round(n / 1200); })()`);
const [noon, night, lively] = [await asleep(12, 0), await asleep(23, 0), await asleep(23, 2)];
check('they sleep at night, unless kept lively', night > 60 && night > noon * 1.5 && lively < night - 20, `asleep ${noon}% at noon, ${night}% at night, ${lively}% at night when lively`);
check('they yawn first', await page.run(`stage(900, 1300); ${at(6, 15, 23)}; cmd('mode', 0); as(SK, () => doze()); SK.mood === 'yawn' && until(() => SK.st === 'sleep', 6)`));
check('a ball wakes them at night', await page.run(`stage(900, 1300); ${at(6, 15, 23)}; cmd('mode', 0); each(() => set('sleep', 900)); cmd('ball', 'foot'); each(() => { g.peek = 0; }); until(() => things[0]?.kicks > 1, 30)`));

// December
check('snow settles on windows in December only', await page.run(`stage(900, 1300); ${at(11, 30, 12)}; drawSnow(); const before = drifts.size; ${at(12, 5, 12)}; drawSnow(); const during = drifts.size; ${at(1, 1, 12)}; drawSnow(); before === 0 && during === 1 && drifts.size === 0 && $('snow').childElementCount === 0`));
check('it builds up, and falls off a window that moves', await page.run(`stage(900, 1300); ${at(12, 5, 12)}; drifts.clear(); bare.clear(); bare.set(1, T); drawSnow(); const k = () => [...drifts.values()][0].k, thin = k(); until(() => false, 200); drawSnow(); const deep = k(); windows([{ id: 1, x: 760, y: 560, w: 620, s: [[760, 1380]] }]); drawSnow(); thin < .3 && deep === 1 && k() < .3 && sparks.length > 0`));
check('snow goes when its window closes', await page.run(`windows([]); drawSnow(); drifts.size === 0 && $('snow').childElementCount === 0`));
check('and can be turned off', await page.run(`stage(900, 1300); cmd('season', false); drawSnow(); const off = !sky.dec && drifts.size === 0; cmd('season', true); off && sky.dec`));
await page.run(`${at(6, 15, 12)}; 0`);

// Mushrooms
check('mushrooms come up and grow, but never too many', await page.run(`stage(900, 1300); sproutT = 0; each(() => g.on = 0); until(() => things.some(ripe), 400) && (until(() => false, 1500), things.filter(wild).length === 4) && things.filter(wild).every(o => o.y === floor)`));
check('never under the tin or the house', await page.run(`stage(900, 1300); let ok = true; for (let i = 0; i < 400; i++) { things = []; sprout(1); ok &&= things.length === 1 && (things[0].x - tinX > 339 || things[0].x - tinX < -89); } ok`));
const cap = (x, more = '') => `things.push(thing('shroom', ${x}, floor, { on: 0, n: 1, grow: 1, big: 1${more} }))`;
check('Pyssla picks one and puts it in the basket', await scene(1700, 900, `${cap(1100)}; PY.pickT = 0; PY.think = .1`, `basket.length === 1 && !PY.lug && !things.some(wild) || (PY.st === 'idle' && !PY.goal && !PY.lug && (PY.think = Math.min(PY.think, .1), PY.pickT = 0, false))`, 300));
check('Skrutt eats one where it stands', await scene(900, 300, `${cap(1100)}; SK.supT = 0; SK.think = .1`, `SK.st === 'eat' || (SK.st === 'idle' && !SK.goal && (SK.think = Math.min(SK.think, .1), SK.supT = 0, false))`, 300) && await page.run(`until(() => !things.some(wild), 5)`));
check('or sneaks one from the basket', await scene(900, 1700, `basket = [0, 1, 2]; drawBasket(); SK.goal = toBasket('supper')`, `basket.length === 2 && SK.st === 'eat'`, 30));
check('a wild mushroom earns no trust, one from you does', await page.run(`stage(900, 1700); const eat = o => { as(SK, () => { g.fed = -99; g.food = o; set('eat', .05); }); until(() => SK.st !== 'eat', 3); return SK.trust; }; const a = SK.trust, b = eat(thing('shroom', 0, 0, { n: 0 })), d = eat(thing('shroom', 0, 0, { n: 0, loose: true })); a === b && d === b + 3`));
check('a moon mushroom makes them glow', await page.run(`stage(900, 1700); as(SK, () => { g.food = thing('shroom', 0, 0, { n: MOON }); set('eat', .05); }); until(() => SK.glow > T, 3)`));
check('unripe ones are left alone', await scene(900, 1100, `${cap(1000, ', grow: .1')}; each(() => { g.supT = g.pickT = 0; g.think = .1; })`, `things[0].grow < 1 && all().some(q => q.goal?.o?.k === 'shroom')`, 60) === false);
check('they let clicks through while you work', await page.run(`stage(300, 1700); ${cap(1100)}; mouse = { x: 1100, y: floor - 12 }; const free1 = !!onO(mouse); cmd('mode', 1); free1 && !onO(mouse)`));
check('you can drop one in the basket', await page.run(`stage(900, 1700); ${cap(1100)}; const o = things[0]; o.held = o.loose = true; ptr = { o, move: 90 }; mouse = { x: baskX(), y: floor - 30 }; lift(); step(.02); basket.length === 1 && !things.length`));
check('one she carries is not lost when she is picked up', await page.run(`stage(300, 900); PY.lug = 'shroom'; PY.kind = 2; as(PY, () => tip(0)); things.length === 1 && things[0].n === 2 && things[0].loose && !PY.lug`));
check('the basket is saved and read back', await page.run(`stage(900, 1200); basket = [3, 1, 4]; sent = []; save(); const v = sent.find(m => m.startsWith('save ')).slice(5).split(' ').map(Number); basket = []; cmd('state', v); basket.join() === '3,1,4'`));

// The diary
check('the diary counts what they did', await page.run(`stage(900, 1200); jot('dance'); jot('dance'); jot('first', 4); showDiary(); const t = [...$('leaf').querySelectorAll('li')].map(e => e.textContent); t.length === 2 && t[0] === 'They danced together twice.' && t[1].includes('a blue marble')`));
check('every note reads well', await page.run(`NOTES.every(q => [1, 2, 5].every(n => { const t = q[1](n, 1); return t.endsWith('.') && !/undefined|NaN/.test(t); }))`));
check('a treasure and a house part are written down', await page.run(`stage(900, 1200); built = 20; stash(0); diary.map(e => NOTES[e[1]][0]).join() === 'first,part'`));
check('a new day gets a new page', await page.run(`stage(900, 1200); jot('tag'); ${at(6, 16, 12)}; jot('tag'); const L = leaves(); L.length === 2 && L[0].day === 20260615 && L[1].day === 20260616`));
check('a full day takes more pages', await page.run(`stage(900, 1200); for (const q of NOTES) jot(q[0]); const L = leaves(); L.length === Math.ceil(NOTES.length / 6) && L.flatMap(p => p.N).length === NOTES.length`));
check('it is saved and read back', await page.run(`sent = []; saveDiary(); const v = sent.find(m => m.startsWith('diary ')).slice(6).split(' ').map(Number), was = JSON.stringify(diary); diary = []; cmd('diary', v); JSON.stringify(diary) === was`));
check('a damaged diary does no harm', await page.run(`cmd('diary', [20260615, 99, 0, 1, 5, 5, 5, 5, 20260615, 3, 0, 2, 7]); showDiary(); diary.length === 1`));
check('old pages go after sixty days', await page.run(`diary = Array.from({ length: 90 }, (_, i) => [20250101 + i, 3, 0, 1]); saveDiary(); diary.length === 60 && diary[0][0] === 20250131`));
check('the menu opens it, and turns between hoard and diary', await page.run(`stage(900, 1200); panel.hidden = true; cmd('hoard', 'diary'); const a = !panel.hidden && !$('page2').hidden; cmd('hoard'); const b = !panel.hidden && $('page2').hidden && !$('page1').hidden; cmd('hoard'); a && b && panel.hidden`));

await done();
