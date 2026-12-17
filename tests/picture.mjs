// Draws docs/wicklings.png for the readme, using the goblins' own drawing code.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openPage, root } from './page.mjs';

const page = await openPage(1280, 560);
await page.run(`awake = false; document.body.style.background = 'linear-gradient(#cfc3ee, #f6c9cf 60%, #ffe2c0)';
for (const [x, y, w, h, bar, fill] of [[210, 300, 500, 300, '#8d7cc9', '#fff8ec'], [800, 400, 400, 200, '#e79a8f', '#fff8ec']]) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;border-radius:12px 12px 0 0;box-shadow:0 10px 30px #6b4a7a44;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;background:linear-gradient(' + bar + ' 36px,' + fill + ' 36px)';
  document.body.prepend(d);
} 0`);
await page.sleep(300);
await page.run(`things = []; sparks = []; have = FINDS.map(() => 1); tinX = 90; drawTin();
each(() => Object.assign(g, { vx: 0, vy: 0, ang: 0, spin: 0, sq: 0, goal: null, blink: 3, moodT: 9, mood: 'grin', drawn: 0, was: 0 }));
Object.assign(SK, { x: 400, y: 300, dir: 1, st: 'idle', on: 1 }); Object.assign(PY, { x: 560, y: 300, dir: -1, st: 'idle', on: 1 });
things.push(thing('foot', 482, 214, { a: .3 }), thing('teapot', 1120, 400), thing('tennis', 900, 400), thing('snack', 1010, 400));
mouse = { x: 482, y: 180 }; T = 2; draw(); 0`);
await page.sleep(300);
const { result } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 110, width: 1280, height: 450, scale: 1 } });
writeFileSync(join(root, 'docs/wicklings.png'), Buffer.from(result.data, 'base64'));
await page.close();
process.exit();
