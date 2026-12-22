// The snail with the shop, the moth, the wardrobe, and moving the house to another screen.
import { openStage, roofed, two, uneven } from './stage.mjs';

const { page, check, scene, done } = await openStage();
const here = `snailT = 0; until(() => trading(), 90)`;

// Old Moss
check('Old Moss comes and opens the shop', await page.run(`stage(900, 1300); ${here} && guest.y === floor && guest.shelf.length === 3 && guest.shelf[0] === BAG && diary.some(e => NOTES[e[1]][0] === 'snail')`));
check('something can be swapped for mushrooms', await page.run(`basket = [0, 1, 2, 3, 0, 1, 2, 3, 0]; const w = guest.shelf[1], price = WARES[w][2]; trade(w) && basket.length === 9 - price && wares === 1 << w && on[w] === 1 && !guest.shelf.includes(w) && diary.some(e => NOTES[e[1]][0] === 'swap' && e[2] === w)`));
check('but not twice, nor without enough mushrooms', await page.run(`basket = [1, 1]; const w = [...guest.shelf]; w.every(i => !trade(i)) && !trade(99) && basket.length === 2`));
check('a mystery bag holds a treasure', await page.run(`basket = [1, 1, 1, 1]; const n = have.reduce((a, b) => a + b); trade(BAG) && basket.length === 1 && have.reduce((a, b) => a + b) === n + 1`));
check('a click opens the shop, and its buttons work', await page.run(`panel.hidden = true; basket = [1, 1, 1, 1]; mouse = { x: guest.x - 20, y: floor - 40 }; const over = !!onGuest(mouse); ptr = { guest: true, move: 0 }; lift(); const shown = !panel.hidden && view === 'shop' && !$('tab5').hidden; $('shelf').querySelector('button').click(); over && shown && basket.length === 1`));
check('it waits while the shop is open, then leaves', await page.run(`mouse = { x: -99, y: -99 }; guest.t = .1; const waits = !until(() => guest.st === 'go', 30); panel.hidden = true; waits && until(() => !guest, 120) && $('tab5').hidden && cv3.style.display === 'none'`));
check('a second visit offers only what you do not have', await page.run(`stage(900, 1300); let ok = true; for (let i = 0; i < 40; i++) { wares = R() * 256 | 0; arriveSnail(); ok &&= guest.shelf.slice(1).every(k => !(wares >> k & 1)); leave(); } wares = 255; arriveSnail(); ok && guest.shelf.length === 1`));
check('Pyssla does the swapping if you do not', await page.run(`stage(900, 1300); ${here}; basket = [0, 1, 2, 3]; each(() => { g.goal = null; set('idle', .1); }); guest.t = 71; until(() => guest?.swaps === 1, 60) && basket.length === 1`));
check('it lets a click through when you rest on it', await page.run(`stage(300, 1700); ${here}; cursor(guest.x - 5, floor - 40); cursor(guest.x, floor - 40); heat(); const first = hot; until(() => false, 2); heat(); const passed = !hot; cursor(100, 100); until(() => false, .1); first && passed && guest.duck === 0`));
check('no snail at night, when sent home, or while you are away', await page.run(`stage(900, 1300); clock = () => new Date(2026, 5, 15, 23); look(); snailT = 0; until(() => guest, 60); const night = !guest; clock = () => new Date(2026, 5, 15, 12); look(); quiet = true; until(() => guest, 60); const sent = !guest; quiet = false; away = true; until(() => guest, 60); const gone = !guest; away = false; night && sent && gone`));
check('it goes if its floor goes', await page.run(`stage(900, 1300); ${here}; screens(0, 0, [{ n: 0, x: 0, y: 0, w: 1400, h: 900 }]); step(.02); !guest`));

// The wardrobe
check('each thing is worn by one of them, one for each place', await page.run(`stage(900, 1300); wares = 255; put(0, 1); put(2, 1); const swapped = on[0] === 0 && on[2] === 1; put(4, 1); put(2, 2); swapped && on.join() === '0,0,2,0,1,0,0,0' && as(SK, () => wearing(0)) === -1 && as(PY, () => wearing(0)) === 2`));
check('what is not yours cannot be worn', await page.run(`wares = 1; on = WARES.map(() => 0); put(3, 1); on[3] === 0`));
check('the wardrobe puts things on with a click', await page.run(`wares = 0b11; view = 'wardrobe'; showPanel(); const b = i => $('wares').children[i]; b(0).click(); const a = on[0]; b(0).click(); const c2 = on[0]; b(0).click(); const ok = a === 1 && c2 === 2 && on[0] === 0 && b(5).disabled && b(5).textContent === 'Not found yet'; panel.hidden = true; ok`));
check('it is saved and read back', await page.run(`wares = 0b10010001; on = [2, 0, 0, 0, 1, 0, 0, 1]; basket = [3]; polish = 4; sent = []; save(); const line = sent.find(m => m.startsWith('save ')).slice(5).split(' '); stage(900, 1300); cmd('state', line.map(Number)); line.length <= 64 && wares === 0b10010001 && on.join() === '2,0,0,0,1,0,0,1' && polish === 4 && basket.join() === '3'`));
check('a full save still fits', await page.run(`basket = [1, 1, 1, 1, 1, 1, 1, 1, 1]; sent = []; save(); sent.find(m => m.startsWith('save ')).slice(5).split(' ').length <= 64`));
check('a save from 0.11.0 still loads', await page.run(`cmd('state', [68, 80, ...FINDS.map(() => 1), 62, 900, 0, 1, 2, 0x1113, 7, 0, 1, 0, 0, 0, 3]); wares === 0 && on.every(o => o === 0) && polish === 3 && worn[0] === 1`));
check('a damaged diary entry is dropped', await page.run(`cmd('diary', [20260615, NOTES.findIndex(q => q[0] === 'look'), 99, 1, 20260615, 0, 99, 1, 20260615, 3, 0, 2]); diary.length === 1`));
check('everything can be drawn on both, in every state', await page.run(`stage(900, 1300); wares = 255; for (let i = 0; i < 8; i++) for (const who of [1, 2]) { put(i, who); each(() => { for (const st of ['idle', 'sleep', 'eat', 'dance', 'bath', 'steal']) { g.st = st; g.drawn = 0; draw(); } }); } true`));

// The moth
check('a moth comes to the light after dark', await page.run(`stage(900, 1300); ${roofed}; clock = () => new Date(2026, 5, 15, 23); look(); mothT = 0; until(() => guest?.k === 'moth', 5) && until(() => Math.hypot(guest.x - lamp().x, guest.y - lamp().y) < 90, 20)`));
check('it lands on a cursor that is held still', await page.run(`cursor(guest.x + 60, guest.y - 60); until(() => guest.sit, 14)`));
check('never catches a click', await page.run(`!onGuest(guest) && !onGuest(mouse)`));
check('and leaves moon mushrooms behind', await page.run(`things = []; guest.t = 0; until(() => !guest, 30) && things.filter(o => o.k === 'shroom' && o.n === MOON).length > 0`));
check('no moth by day', await page.run(`stage(900, 1300); clock = () => new Date(2026, 5, 15, 12); look(); mothT = 0; !until(() => guest, 60)`));

// Moving the house
for (const [name, list] of [['level', two], ['uneven', uneven]]) {
  check(`the house moves between two ${name} screens and back`, await page.run(`stage(3000, 3500, () => {}, ${list}); ${roofed}; const a = tinX; cmd('shift'); const s = scr[1], moved = tinAt.n === 1 && tinX < 1920 && tinY === s.y + s.h; until(() => SK.on != null && PY.on != null, 5); const along = all().every(q => q.x < 1920); cmd('shift'); moved && along && tinAt.n === 0 && Math.abs(tinX - a) < 1`));
  check(`and by dragging the tin (${name})`, await page.run(`stage(3000, 3500, () => {}, ${list}); ${roofed}; as(SK, () => { set('in', 99); g.x = hutX(); }); mouse = { x: tinX, y: tinY - 20 }; ptr = { tin: true, dx: 0, move: 0 }; for (let x = tinX; x > 700; x -= 40) cursor(x, 900); lift(); const s = scr[1]; tinAt.n === 1 && Math.abs(tinX - 700) < 45 && tinY === s.y + s.h && SK.y === tinY && Math.abs(SK.x - hutX()) < 1`));
}
check('someone at home moves with it', await page.run(`stage(3000, 3500, () => {}, ${two}); ${roofed}; as(SK, () => { set('in', 99); g.x = hutX(); }); cmd('shift'); step(.02); SK.st === 'in' && SK.x === hutX() && SK.y === tinY && base() === SK.on`));
check('they go on building there', await page.run(`stage(3000, 3500, () => {}, ${two}); have[3] = 4; cmd('shift'); buildT = 0; each(() => g.think = .1); until(() => built === 3, 400) && all().every(q => q.on != null || q.st === 'air')`));
check('the place is remembered when a screen is unplugged for a while', await page.run(`stage(3000, 3500, () => {}, ${two}); cmd('shift'); const x = tinAt.x; screens(1920, 0, one); const moved = tinY === 1040 && tinX < 1920; screens(0, 0, ${two}); moved && tinAt.n === 1 && tinX === x`));
check('with one screen nothing happens', await page.run(`stage(900, 1300); const x = tinX; cmd('shift'); tinX === x && tinAt.n === 0`));

await done();
