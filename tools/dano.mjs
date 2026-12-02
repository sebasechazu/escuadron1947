/* tools/dano.mjs
   Capturas de las 4 fases de dano de cada tipo de enemigo + medicion de canvases
   nuevos por frame en el render. Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/dano.mjs --url=http://localhost:5055/ --out=docs/img
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5055/';
const OUT = args.out || 'docs/img';
fs.mkdirSync(OUT, { recursive: true });

const logs = [];
const fallos = [];
const ok = (cond, txt, extra) => {
  const l = (cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : '');
  console.log(l);
  logs.push(l);
  if(!cond)fallos.push(txt);
  return cond};

const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(900);

/* escena: 4 instancias del mismo enemigo, una por fase de dano (100-76 / 75-51 / 50-26 / 25-1 %) */
const escena = async (tipo, tag) => {
  const info = await page.evaluate((t) => {
    PATHS.down = e => { e.x = e.sx; e.y = e.sy};
    PATHS.boat = e => { e.x = e.sx; e.y = e.sy};
    PATHS.land = e => { e.x = e.sx; e.y = e.sy};
    startLevel(0);
    st = 'play';
    en = []; eb = []; pb = []; it = []; fx = []; boss = null; banner = null;
    spawnT = 9999; lvT = 0; intro = null;
    pl = {x: 128, y: H-40, inv: 1e9, roll: 0, cool: 0, dead: 5, bank: 0, sup: 0, bk: 0};
    const xs = [34, 90, 146, 202], fases = [1, .63, .38, .12], out = [];
    for (let i = 0; i < 4; i++) {
      const e = add(t, t == 'aa' ? 'land' : 'down', {sx: xs[i], sy: 96});
      e.t = 1; e.x = xs[i]; e.y = 96; e.rot = 0; e.sh = 1e9;
      e.hp = Math.max(1, Math.round(e.max*fases[i]));
      out.push({tipo: t, hp: e.hp, max: e.hp, fase: dmgFase(e.hp, e.max)})}
    return out;
  }, tipo);
  await page.waitForTimeout(260);
  await page.locator('#g').screenshot({path: path.join(OUT, 'dano-' + tag + '.png')});
  console.log('   ' + tag + ': ' + JSON.stringify(info));
  return info};

const tipos = [['heavy', 'avion'], ['boat', 'barco'], ['aa', 'terrestre'], ['zero', 'cazador']];
const fasesOK = {'avion': '0,1,2,3', 'barco': '0,1,2,3', 'terrestre': '0,1,2,3', 'cazador': '0,2,2,2'};
for (const [t, tag] of tipos) {
  const info = await escena(t, tag);
  ok(info.map(i => i.fase).join(',') === fasesOK[tag], 'fases de dano correctas (' + tag + ')', info.map(i => i.fase).join(',') + ' | HP ' + info.map(i => i.hp + '/' + i.max).join(' '));
}

/* ---------- 0 canvases nuevos por frame en el render ---------- */
const perf = await page.evaluate(() => new Promise(res => {
  const o = document.createElement.bind(document);
  let n = 0;
  document.createElement = function(t, ...a) { if(String(t).toLowerCase() === 'canvas')n++; return o(t, ...a)};
  let f = 0;
  const tick = () => {
    f++;
    if(f < 150)requestAnimationFrame(tick);
    else { document.createElement = o; res({canvases: n, frames: f})}};
  requestAnimationFrame(tick);
}));
console.log('   ' + JSON.stringify(perf));
ok(perf.canvases === 0, '0 canvas nuevos por frame en el render', JSON.stringify(perf));

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'dano-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
