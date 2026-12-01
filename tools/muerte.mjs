/* tools/muerte.mjs
   Secuencia de muerte del jugador: tira de frames cada ~50 ms en 6 situaciones
   (disparando, con rizo, con bomba, con jefe en pantalla, en la entrada del
   nivel y justo despues de puntuar) + hoja de 8 frames antes/despues.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/muerte.mjs --url=http://localhost:5055/ --out=docs/img --tag=despues
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5055/';
const OUT = args.out || 'docs/img';
const TAG = args.tag || 'despues';
const VIEJO = args.viejo === '1';   // reproduce el comportamiento previo al arreglo
fs.mkdirSync(OUT, { recursive: true });

const fallos = [];
const logs = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : ''));
  if (!cond)fallos.push(txt);
  return cond};

/* Preparacion de cada situacion + muerte, y captura de la tira de frames. */
const SITUACIONES = [
  ['disparando', 'disparando (K.KeyZ)'],
  ['rizo', 'con rizo activo (pl.roll)'],
  ['bomba', 'con la bomba especial (pl.sup)'],
  ['jefe', 'con jefe en pantalla'],
  ['entrada', 'primer frame del nivel (entryT)'],
  ['puntaje', 'justo despues de puntuar']];

/* Con --viejo=1 se reponen a mano la muerte y la reaparicion anteriores al arreglo,
   para dejar la tira "antes" en el mismo juego (no hace falta un build viejo). */
const parcheViejo = () => page.evaluate(() => {
  window.die = function() {
    boom(pl.x, pl.y, 3);
    sfx('die');
    pl.dead = 1.8;
    pl.sup = 0;
    pl.roll = 0;
    pl.bk = 0;
    pl.flash = .16;
    lives--;
    flashT = .35;
    shake = Math.max(shake, 7);
    freeze = .11;
    pw = Math.max(1, pw-1);
    cargas = 3;
    eb = []};
  const orig = window.plUpd;
  let prev = 0;
  window.plUpd = function(dt) {
    orig(dt);
    if (prev > 0 && pl.dead <= 0) { pl.y = H-40; entryT = 0; pl.flash = .16; }
    prev = pl.dead};
});

const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 411, height: 850}});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(1200);
if (VIEJO)await parcheViejo();

const preparar = async (sit) => page.evaluate(sit => {
  K.KeyZ = false;
  KP.KeyZ = false;
  st = 'play';
  banner = null;
  boss = null;
  en = [];
  eb = [];
  pb = [];
  fx = [];
  entryT = 0;
  freeze = 0;
  flashT = 0;
  edgeT = 0;
  pl = {x: W/2, y: H-40, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
  lives = 3;
  pw = 4;
  if (sit == 'disparando') { K.KeyZ = true; pl.cool = 0; }
  if (sit == 'rizo') { pl.roll = .55; }
  if (sit == 'bomba') { pl.sup = 1.6; pl.bombed = 0; }
  if (sit == 'jefe') { boss = makeBoss('b1'); boss.on = 1; boss.y = boss.ty; boss.hp = boss.max*.5; }
  if (sit == 'entrada') { pl.y = H+30; entryT = .9; pl.inv = 2.5; }
  if (sit == 'puntaje') { addScore(500); popup(pl.x, pl.y-20, '500', '#ffe478'); }
  return true;
}, sit);

/* captura N frames del canvas del juego cada ~50 ms y arma la hoja */
const tira = async (frames, cols) => page.evaluate(([frames, cols]) => new Promise(res => {
  const fw = 96, fh = Math.round(cv.height/cv.width*fw);
  const sh = document.createElement('canvas');
  sh.width = cols*fw;
  sh.height = Math.ceil(frames/cols)*fh;
  const sg = sh.getContext('2d');
  sg.imageSmoothingEnabled = false;
  let n = 0;
  const step = () => {
    sg.drawImage(cv, (n%cols)*fw, Math.floor(n/cols)*fh, fw, fh);
    n++;
    if(n < frames)setTimeout(step, 50);
    else res(sh.toDataURL('image/png'));
  };
  setTimeout(step, 0);
}), [frames, cols]);

const guardar = (name, dataUrl) => {
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, name), buf);
  return buf.length};

const errores = [];

for (const [sit, desc] of SITUACIONES) {
  await preparar(sit);
  await page.waitForTimeout(120);
  const antes = await page.evaluate(() => ({dead: pl.dead, x: pl.x, y: pl.y}));
  await page.evaluate(() => { die(); });
  await page.waitForTimeout(40);
  const durante = await page.evaluate(() => ({dead: pl.dead, flash: flashT, freeze: freeze}));
  const du = await tira(60, 10);
  const bytes = guardar('muerte-' + TAG + '-' + sit + '.png', du);
  const fin = await page.evaluate(() => ({dead: pl.dead, inv: pl.inv, y: pl.y, entry: entryT, st: st}));
  const vivo = fin.dead <= 0 && fin.inv > 0;
  console.log((vivo ? 'OK   ' : 'FALLA') + ' | ' + sit + ': vuelve a la vida | ' + JSON.stringify(fin));
  if (!vivo)fallos.push('muerte ' + sit);
  console.log('     | ' + desc + ' | frame=' + JSON.stringify(antes) + ' impacto=' + JSON.stringify(durante) + ' | ' + (bytes/1024|0) + ' KB');
}

/* hoja antes/despues: 8 frames del momento del impacto */
await preparar('disparando');
await page.waitForTimeout(120);
await page.evaluate(() => { die(); });
const du8 = await tira(8, 8);
const b8 = guardar('muerte-' + TAG + '.png', du8);
console.log('muerte-' + TAG + '.png = ' + (b8/1024|0) + ' KB (8 frames)');

const erroresConsola = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('ERRORES_CONSOLA=' + erroresConsola.length);
if (erroresConsola.length)console.log(erroresConsola.join('\n'));
fs.writeFileSync(path.join(OUT, 'muerte-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || erroresConsola.length ? 1 : 0);
