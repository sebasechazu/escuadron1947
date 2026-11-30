/* tools/transicion.mjs
   Secuencia de la transicion entre niveles: el avion acelera hacia arriba y entra al
   siguiente nivel. Capturas por frame + log de los cambios de estado (clear -> go -> play).
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/transicion.mjs --url=http://localhost:5055/ --out=docs/img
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

const DEV = "window.__dev={jump:(L)=>{lvl=L;base=0;lvScores=[];lives=3;pw=1;rolls=3;bombs=1;nextX=30000;pl={x:W/2,y:H-40,inv:2,roll:0,cool:0,dead:0,bank:0,sup:0};startLevel(L);st='play';banner=null},win:()=>{if(!boss)boss=makeBoss(LV[lvl].boss);killBoss()}};";
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.route('**/*', async route => {
  const req = route.request();
  if (req.resourceType() !== 'document') return route.continue();
  const res = await route.fetch();
  let body = await res.text();
  if (!body.includes('window.__dev')) body = body.replace('</body>', '<script>' + DEV + '</script></body>');
  await route.fulfill({response: res, body, headers: {...res.headers(), 'content-type': 'text/html; charset=utf-8'}});
});
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(900);

/* log de cambios de estado + congelar frames para capturar */
await page.evaluate(() => {
  window.__log = [];
  window.__last = null;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(t => {
    if (window.__last !== st) { window.__last = st; window.__log.push(st)}
    cb(t)});
});

await page.evaluate(() => window.__dev.jump(0));
await page.waitForTimeout(600);
await page.evaluate(() => window.__dev.win());
await page.waitForFunction(() => st == 'clear', null, {timeout: 20000});
ok(await page.evaluate(() => st) === 'clear', 'el jefe derribado deja la pantalla de puntaje', 'st=' + await page.evaluate(() => st));
await page.waitForTimeout(4200);

/* dispara la transicion y la interrumpe con varios toques */
await page.evaluate(() => { window.__log = []; window.__last = null});
for (let i = 0; i < 5; i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(70);}

/* capturas de la transicion */
const shot = async (n) => { await page.locator('#g').screenshot({path: path.join(OUT, 'transicion-' + n + '.png')}); };
const hold = async (t) => {
  await page.waitForFunction((T) => st == 'go' && goT >= T, t, {timeout: 8000});
  await page.evaluate(() => { freeze = 3});
  await page.waitForTimeout(90);
};
await hold(.12);
await shot('1-acelera');
await page.evaluate(() => { freeze = 0});
await hold(.5);
await shot('2-estela');
await page.evaluate(() => { freeze = 0});
await hold(.95);
await shot('3-salida');
await page.evaluate(() => { freeze = 0});
await page.waitForFunction(() => st == 'play', null, {timeout: 8000});
await page.waitForTimeout(120);
await shot('4-entrada');
await page.waitForTimeout(900);
await shot('5-nivel');

const log = await page.evaluate(() => window.__log);
console.log('   estados: ' + JSON.stringify(log));
const nGo = log.filter(s => s == 'go').length, nPlay = log.filter(s => s == 'play').length;
ok(nGo === 1, 'la transicion se dispara una sola vez', 'go x' + nGo);
ok(nPlay === 1, 'el nivel nuevo arranca una sola vez', 'play x' + nPlay);
ok(log.indexOf('go') > log.indexOf('clear'), 'el orden es clear -> go -> play', log.join('>'));
const fin = await page.evaluate(() => ({lvl: lvl + 1, banner: banner && banner.a, plY: +pl.y.toFixed(1), entry: +entryT.toFixed(2)}));
ok(fin.lvl === 2, 'arranca el nivel 2', JSON.stringify(fin));
ok(!!fin.banner, 'el banner del nivel aparece', String(fin.banner));

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'transicion-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
