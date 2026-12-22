// What the goblins build after the crown.
import { openStage, roofed } from './stage.mjs';

const { page, check, scene, done } = await openStage();
const finished = `stage(900, 1300); ${roofed}`;

check('nothing new before the crown', await page.run(`stage(900, 1300); built = 899; have = FINDS.map(() => 2); raise(0); built === 900 && laid === 0 && owned === FIRST`));
check('then spare treasures go into new looks', await page.run(`have[1] = 5; raise(1); built === 900 && laid === 1 && have[1] === 4`));
check('not while the crown itself is missing', await page.run(`${finished}; have[15] = 0; !crowned() && (wear(1), want === 0)`));
check('the goblins carry them there by themselves', await scene(400, 1700, `${roofed}; have[3] = 4; buildT = 0; each(() => g.think = .1)`, `laid === 3 && have[3] === 1`, 400));
check('a finished look is put up and written down', await page.run(`${finished}; laid = COST - 1; const q = project(); have[0] = 2; raise(0); owns(q) && worn[q >> 2] === (q & 3) && laid === 0 && diary.some(e => NOTES[e[1]][0] === 'look' && e[2] === q)`));
check('you choose what comes next', await page.run(`${finished}; laid = 20; wear(14); project() === 14 && laid === 20 && !owns(14) && worn[3] === 0`));
check('and it is built first', await page.run(`laid = COST - 1; have[0] = 2; raise(0); owns(14) && worn[3] === 2 && want === 0 && project() === 1`));
check('looks that are built can be swapped at once', await page.run(`wear(12); const plain = worn[3]; wear(14); plain === 0 && worn[3] === 2 && want === 0`));
check('everything is built in the end, each thing once', await page.run(`${finished}; const got = []; for (let i = 0; i < COST * 12; i++) { const q = project(); if (improve()) got.push(q); } got.length === 12 && new Set(got).size === 12 && owned === 0xffff && project() === undefined && polish === 0`));
check('after that they earn gold stars', await page.run(`for (let i = 0; i < SHINE * 2; i++) improve(); polish === SHINE * 2 && diary.find(e => NOTES[e[1]][0] === 'star')[3] === 2 && plan().includes('2 gold stars')`));
check('it is saved and read back', await page.run(`${finished}; basket = [1, 2]; owned |= 1 << 6 | 1 << 9; worn = [0, 2, 1, 0]; laid = 17; want = 3; polish = 5; sent = []; save(); const v = sent.find(m => m.startsWith('save ')).slice(5).split(' ').map(Number), was = [basket, owned, worn, laid, want, polish].join('|'); stage(900, 1300); cmd('state', v); [basket, owned, worn, laid, want, polish].join('|') === was`));
check('a save from 0.10.0 still loads', await page.run(`cmd('state', [68, 80, ...FINDS.map(() => 1), 62, 58, 0, 2, 1, 3]); built === 58 && basket.join() === '1,3' && owned === FIRST && worn.join() === '0,0,0,0' && laid + want + polish === 0`));
check('a damaged save does no harm', await page.run(`cmd('state', [68, 80, ...FINDS.map(() => 1), 62, 900, 0, 0, 0, 999, 77, 3, 3, 3, 3, 9]); worn.join() === '0,0,0,0' && laid < COST && want === 0 && (drawHut(), true)`));
check('every look can be drawn, by day, by night and in December', await page.run(`${finished}; for (const d of [new Date(2026, 5, 15, 12), new Date(2026, 5, 15, 23), new Date(2026, 11, 15, 23)]) { clock = () => d; look(); for (let i = 0; i < 4; i++) { worn = [i, i, i, i]; drawHut(); } } clock = () => new Date(2026, 5, 15, 12); look(); true`));
check('the panel shows them, and a click works', await page.run(`${finished}; cmd('hoard', 'house'); const b = () => [...$('looks').querySelectorAll('button')]; const n = b().length; b()[2].click(); const next = project() === 2 && b()[2].className.includes('next'); owned |= 1 << 5; showPanel(); b()[5].click(); n === 16 && next && worn[1] === 1 && b()[5].ariaPressed === 'true'`));
check('before the crown they can only be looked at', await page.run(`stage(900, 1300); built = 58; showPanel(); const ok = [...$('looks').querySelectorAll('button')].every(b => b.disabled) && $('plan').textContent.includes('842'); panel.hidden = true; ok`));

await done();
