// Two hours of everything at once, with the sound on. The first hour is Easter and then Halloween, and in the second it is December and the days fly by.
import { soundPack } from './page.mjs';
import { openStage, uneven } from './stage.mjs';

const { page, check, done } = await openStage();
// Sound: every effect exists, has a level, and plays; the two-hour run below then has the sound on
const pack = soundPack();
check('every sound effect has a file and a level', await page.run(`JSON.stringify(Object.keys(GAIN).sort())`) === JSON.stringify(Object.keys(pack).sort()));
await page.run(`window.PACK = ${JSON.stringify(pack)}; window.played = new Set(); window.wakeAudio = () => {};
const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (t) { played.add(Object.keys(loaded).find(k => loaded[k] === this.buffer) ?? 'unknown'); return start.call(this, t); };
audio(new OfflineAudioContext(2, 44100, 44100)); sound = 1; 0`);
const soak = JSON.parse(await page.run(`(() => {
  const L = [[one, 0], [${uneven}, 1]]; const summer = clock; let rings = 0, bad = [], still = [0, 0], longest = 0, guests = new Set(), wished = new Set(), games2 = new Set(), seen = new Set(); const last = [0, 0];
  for (const [list, winter] of L) {
  let late = false; clock = winter ? () => new Date(2026, 11, 20, T / 25 % 240) : () => late ? new Date(2026, 9, 25, 12) : new Date(2026, 3, 5, 12); look(); window.hats ??= new Set(); window.allTold ??= new Set();
  stage(600, 1200, () => { cmd('crockery'); cmd('ball', 'foot'); buildT = sproutT = 0; snailT = mothT = T + 60; wishT = 0; wares = 3; each(() => { g.supT = g.pickT = 0; g.digT = 20; g.palT = g.trickT = g.bringT = g.peek = g.bathT = 0; g.think = 1; }); }, list);
  cmd('mode', 0); eggT = T + 30;
  for (let i = 0; i < 180000; i++) {
    if (i % 400 === 0) { mouse = { x: 100 + R() * (W - 200), y: 100 + R() * (H - 200) }; moveT = T; }
    if (i % 100 === 0) idle(i % 60000 < 20000 ? 1 : i % 60000 < 40000 ? 60 : 400);
    if (i % 9000 === 0) wins = [0, 1].map(k => { const x = 80 + k * 1200 + R() * 400, w = 900; return { id: k + 1, x, y: 200 + R() * 600, w, s: [[x, x + w]], flips: [], dir: 0 }; });
    if (i % 15000 === 0) { cmd('snack'); snailT = Math.min(snailT, T + 200); mothT = Math.min(mothT, T + 200); }
    if (i % 7000 === 0 && wish) { wished.add(WISHES[wish.k][0]); if (R() < .6) answer(); } if (!wish) wishT = Math.min(wishT, T + 30);
    if (i % 20000 === 4000) cmd('timer', 1 + R() * 3); if (i % 700 === 0 && !$('bell').hidden) { const L = [...$('bell').querySelectorAll('button')]; rings++; any(L).click(); }
    if (i % 24000 === 12000) cmd('game', i % 48000 === 12000 ? 'bowl' : 'seek');
    if (game) { games2.add(game.k); if (i % 250 === 0) { const h = all().find(q => q.st === 'hide'); if (h && R() < .2) found(h); if (game?.ph === 'ready' && game.ball.on != null) { const o = game.ball; o.on = null; o.vx = game.d * (500 + R() * 1500); o.vy = -100; bowled(o); } } }
    if (i % 9000 === 0) guests.add(guest?.k); if (guest && !isFinite(guest.x + guest.y)) bad.push([i, guest.k]);
    if (i % 50000 === 25000) { cmd('net', !net); if (net && things[0]) things[0].mine = true; }
    if (i === 90000) late = true; if (i % 100 === 0) { hats.add(sky.sea); for (const e of diary) allTold.add(NOTES[e[1]][0]); } if (i % 5000 === 0) { const e = things.find(o => o.k === 'egg'); if (e && R() < .5) crack(e); }
    if (i === 90000) { built = 900; laid = 55; have = have.map(n => n + 1); placeTin(); }
    step(.02); if (i % 50 === 0) drawSnow();
    if (things.filter(wild).length > 2 + scr.length * 2 || basket.length > FULL) bad.push([i, 'mushrooms']);
    for (const q of all()) { const k = q.who; seen.add(q.st); still[k] = !['in', 'sleep', 'hide'].includes(q.st) && !away && !playing() && Math.abs(q.x - last[k]) < .5 ? still[k] + 1 : 0; last[k] = q.x; longest = Math.max(longest, still[k]); if (!isFinite(q.x + q.y + q.trust) || q.x < 0 || q.x > W || q.y > H + 150) bad.push([i, q.who, q.st, q.x | 0, q.y | 0]); }
    for (const o of things) if (!isFinite(o.x + o.y) || o.y > H + 60) bad.push([i, o.k, o.x | 0, o.y | 0]);
  } }
  return JSON.stringify({ bad: bad.length, first: bad[0], longest: Math.round(longest / 50), seen: [...seen].join(' '), built, basket: basket.length, days: new Set(diary.map(e => e[0])).size, told: [...allTold].join(' '), owned: owned.toString(2), guests: [...guests].join(' '), wished: [...wished].join(' '), games: [...games2].join(' '), best: best.join('/'), seasons: [...hats].join(' '), rings });
})()`));
check('two hours pass without trouble', soak.bad === 0 && soak.longest < 90 && soak.seasons === 'spring spook dec' && soak.told.includes('egg') && soak.rings > 5, JSON.stringify(soak));

const unheard = JSON.parse(await page.run(`cmd('timer', 0); T += 9; twinkle(); chime('goal'); clink('pebble'); JSON.stringify([...Object.keys(GAIN).filter(k => !played.has(k) && k !== 'purr_loop'), ...(played.has('unknown') ? ['unknown'] : [])])`));
check('and every effect was heard in that time', unheard.length === 0, unheard.join(' '));

await done();
