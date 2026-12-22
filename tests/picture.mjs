// Draws docs/wicklings.png for the readme, using the goblins' own drawing code.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openPage, root } from './page.mjs';

const page = await openPage(1400, 560);
await page.run(`clock = () => new Date(2026, 5, 15, 12); awake = false; document.body.style.background = 'linear-gradient(#cfc3ee, #f6c9cf 60%, #ffe2c0)';
const d = document.createElement('div');
d.style.cssText = 'position:fixed;border-radius:12px 12px 0 0;box-shadow:0 10px 30px #6b4a7a44;left:560px;top:300px;width:440px;height:300px;background:linear-gradient(#8d7cc9 36px,#fff8ec 36px)';
document.body.prepend(d); 0`);
await page.sleep(300);
await page.run(`have = FINDS.map(() => 2); built = 900; placeTin(); mouse = { x: 900, y: 120 }; cmd('net', true); net.peb = [0, 1, 0]; drawNet();
each(() => Object.assign(g, { vx: 0, vy: 0, ang: 0, spin: 0, sq: 0, goal: null, blink: 3, moodT: 9, mood: 'grin', drawn: 0, was: 0 }));
Object.assign(SK, { x: net.kx - 10, y: H - 60, dir: -1, st: 'air', on: null }); Object.assign(PY, { x: bathX(), y: H, dir: 1, st: 'bath', on: 0 });
things = [thing('foot', 1120, 400, { a: .3 }), thing('teapot', 700, 300), thing('tennis', 860, 300), ...[0, 1, 2].map(n => thing('shroom', 440 + n * 42, H, { n, grow: 1, big: 1 }))];
basket = [0, 1, 2, 3, 1]; drawBasket(); look(); drawHut(); T = 2; heat(); draw(); 0`);
await page.sleep(600);
const { result } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 170, width: 1400, height: 390, scale: 1 } });
writeFileSync(join(root, 'docs/wicklings.png'), Buffer.from(result.data, 'base64'));
await page.close();
process.exit();
