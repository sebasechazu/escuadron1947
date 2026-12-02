/* tools/accion.mjs
   Accion unica (rizo + bomba) con teclado y tactil, y disparo tactil solo
   mientras hay un dedo apoyado. Usa Playwright (no lo usa el juego).

   Uso:
     npx serve public -l 5055
     node tools/accion.mjs --url=http://localhost:5055/ --out=docs/img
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

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(900);
const cdp = await ctx.newCDPSession(page);

const at = async (X, Y) => page.evaluate(([X, Y]) => {   // Y en coords del canvas
  const r = cv.getBoundingClientRect();
  return {x: r.left + X/W*r.width, y: r.top + Y/CT()*r.height}}, [X, Y]);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts});

/* partida estable: sin enemigos y con el jugador invulnerable */
const preparar = () => page.evaluate(() => {
  touchMode = true;
  st = 'play';
  lvl = 0;
  banner = null;
  en = []; eb = []; pb = []; it = []; boss = null; fx = [];
  pl = {x: W/2, y: H-40, inv: 99, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
  cargas = 3;
  lives = 3;
  pw = 1;
  stShots = 0});
await preparar();

/* ---------- C2a: un solo boton = loop + bomba a la vez, un solo consumo ---------- */
console.log('\n===== C2: ACCION UNICA (RIZO + BOMBA) =====');
const btn = await page.evaluate(() => TB.act.slice());
const bp = await at(btn[0], btn[1]);
const c0 = await page.evaluate(() => ({cargas, hayBomba: typeof bombs != 'undefined'}));
ok(!c0.hayBomba, 'ya no existe el recurso separado de bombas', 'cargas=' + c0.cargas);
await touch('touchStart', [{x: bp.x, y: bp.y, id: 1}]);
await page.waitForTimeout(120);
await touch('touchEnd', []);
await page.waitForTimeout(150);
const c1 = await page.evaluate(() => ({cargas, roll: +pl.roll.toFixed(2), sup: +pl.sup.toFixed(2), inv: pl.inv}));
ok(c1.cargas === c0.cargas-1, 'un toque gasta exactamente 1 carga', 'cargas ' + c0.cargas + ' -> ' + c1.cargas);
ok(c1.roll > 0 && c1.sup > 0, 'loop y bomba activos a la vez', 'pl.roll=' + c1.roll + ' pl.sup=' + c1.sup);
ok(await page.evaluate(() => vuln()) === false, 'el jugador es invulnerable durante la accion');

/* doble toque rapido -> una sola activacion */
await page.waitForTimeout(3000);
const c2 = await page.evaluate(() => ({cargas, roll: +pl.roll.toFixed(2), sup: +pl.sup.toFixed(2)}));
await touch('touchStart', [{x: bp.x, y: bp.y, id: 1}]);
await touch('touchEnd', []);
await touch('touchStart', [{x: bp.x, y: bp.y, id: 1}]);
await touch('touchEnd', []);
await page.waitForTimeout(180);
const c3 = await page.evaluate(() => ({cargas, roll: +pl.roll.toFixed(2), sup: +pl.sup.toFixed(2)}));
ok(c3.cargas === c2.cargas-1, 'doble toque rapido: una sola activacion (1 carga)', 'cargas ' + c2.cargas + ' -> ' + c3.cargas);

/* ---------- C2c/d: el item unificado da +1 carga, con tope ---------- */
await page.waitForTimeout(3000);
await page.evaluate(() => { it = []; cargas = 2; drop(W/2, H-120, 'C'); pl.x = W/2; pl.y = H-120; });
await page.waitForTimeout(400);
const it1 = await page.evaluate(() => ({cargas, n: it.length}));
ok(it1.cargas === 3 && it1.n === 0, 'el item unificado (C) suma +1 carga', 'cargas=' + it1.cargas);
await page.evaluate(() => { it = []; cargas = 5; drop(W/2, H-120, 'C'); pl.x = W/2; pl.y = H-120; });
await page.waitForTimeout(400);
const it2 = await page.evaluate(() => ({cargas, n: it.length, score: lvScore}));
ok(it2.cargas === 5, 'con las cargas al tope el item no las sube', 'cargas=' + it2.cargas);
ok(it2.score > 0, 'con las cargas al tope el item da puntos', 'lvScore=' + it2.score);

/* ---------- C3: disparo tactil solo con el dedo apoyado ---------- */
console.log('\n===== C3: DISPARO TACTIL CON EL DEDO APOYADO =====');
await preparar();
const s0 = await page.evaluate(() => stShots);
await page.waitForTimeout(600);
const s1 = await page.evaluate(() => stShots);
ok(s1 === s0, 'sin dedo apoyado: 0 balas nuevas', 'balas ' + s0 + ' -> ' + s1);

const fp = await at(120, 260);
const p0 = await page.evaluate(() => ({x: +pl.x.toFixed(1), y: +pl.y.toFixed(1)}));
await touch('touchStart', [{x: fp.x, y: fp.y, id: 1}]);
await page.waitForTimeout(500);
const m1 = await page.evaluate(() => ({shots: stShots, x: +pl.x.toFixed(1), y: +pl.y.toFixed(1)}));
ok(m1.shots > s1, 'con el dedo apoyado se dispara', 'balas ' + s1 + ' -> ' + m1.shots);
await touch('touchMove', [{x: fp.x + 50, y: fp.y - 40, id: 1}]);
await page.waitForTimeout(300);
const m2 = await page.evaluate(() => ({shots: stShots, x: +pl.x.toFixed(1), y: +pl.y.toFixed(1)}));
ok(m2.shots > m1.shots, 'arrastrando sigue disparando', 'balas ' + m1.shots + ' -> ' + m2.shots);
ok(Math.abs(m2.x - m1.x) > 8 || Math.abs(m2.y - m1.y) > 8, 'arrastrando mueve la nave',
  '(' + m1.x + ',' + m1.y + ') -> (' + m2.x + ',' + m2.y + ')');

/* multitoco: un dedo mueve/dispara y otro pulsa la accion */
const btn2 = await page.evaluate(() => TB.act.slice());
const bp2 = await at(btn2[0], btn2[1]);
const mt0 = await page.evaluate(() => ({cargas, shots: stShots}));
await touch('touchStart', [{x: bp2.x, y: bp2.y, id: 2}]);
await page.waitForTimeout(250);
const mt1 = await page.evaluate(() => ({cargas, shots: stShots, roll: +pl.roll.toFixed(2), sup: +pl.sup.toFixed(2), tp: tp != null}));
ok(mt1.cargas === mt0.cargas-1, 'multitoco: el segundo dedo activa la accion', 'cargas ' + mt0.cargas + ' -> ' + mt1.cargas);
ok(mt1.roll > 0 && mt1.sup > 0, 'multitoco: loop + bomba con el segundo dedo');
ok(mt1.tp, 'multitoco: el dedo que arrastra sigue siendo el de la nave');
await page.waitForTimeout(3200);
const mt2 = await page.evaluate(() => stShots);
await page.waitForTimeout(300);
const mt3 = await page.evaluate(() => stShots);
ok(mt3 > mt2, 'multitoco: tras la accion el primer dedo sigue disparando', 'balas ' + mt2 + ' -> ' + mt3);

/* soltar el dedo: deja de disparar de inmediato y la nave queda quieta */
await touch('touchEnd', []);
await page.waitForTimeout(150);              // deja pasar el frame en vuelo
const b0 = await page.evaluate(() => ({shots: stShots, x: +pl.x.toFixed(1)}));
await page.waitForTimeout(400);
const b1 = await page.evaluate(() => ({shots: stShots, x: +pl.x.toFixed(1), tp: tp != null}));
ok(b1.shots === b0.shots, 'al soltar el dedo deja de disparar', 'balas ' + b0.shots + ' -> ' + b1.shots);
ok(!b1.tp, 'al soltar el dedo se suelta el puntero de arrastre');
ok(Math.abs(b1.x - b0.x) < 1, 'la nave queda quieta al soltar', b0.x + ' -> ' + b1.x);

/* touchcancel */
await touch('touchStart', [{x: fp.x, y: fp.y, id: 1}]);
await page.waitForTimeout(300);
await cdp.send('Input.dispatchTouchEvent', {type: 'touchCancel', touchPoints: []});
await page.waitForTimeout(150);
const tc0 = await page.evaluate(() => stShots);
await page.waitForTimeout(300);
const tc1 = await page.evaluate(() => stShots);
ok(tc1 === tc0, 'touchcancel resetea el disparo', 'balas ' + tc0 + ' -> ' + tc1);

/* visibilitychange (perder el foco) */
await touch('touchStart', [{x: fp.x, y: fp.y, id: 1}]);
await page.waitForTimeout(250);
await page.evaluate(() => {
  Object.defineProperty(document, 'hidden', {value: true, configurable: true});
  document.dispatchEvent(new Event('visibilitychange'))});
await page.waitForTimeout(150);
const vc0 = await page.evaluate(() => stShots);
await page.waitForTimeout(300);
const vc1 = await page.evaluate(() => stShots);
ok(vc1 === vc0, 'visibilitychange resetea el disparo', 'balas ' + vc0 + ' -> ' + vc1);
await page.evaluate(() => { Object.defineProperty(document, 'hidden', {value: false, configurable: true}); });

/* ---------- C2b: las teclas X y C hacen lo mismo (al final: apagan el touch mode) ---------- */
console.log('\n===== C2: TECLAS X y C =====');
for(const key of ['KeyX', 'KeyC']) {
  await page.evaluate(() => { touchMode = true; st = 'play'; en = []; eb = []; pl.roll = 0; pl.sup = 0; cargas = 3; });
  await page.keyboard.press(key);
  await page.waitForTimeout(150);
  const k = await page.evaluate(() => ({cargas, roll: +pl.roll.toFixed(2), sup: +pl.sup.toFixed(2)}));
  ok(k.cargas === 2 && k.roll > 0 && k.sup > 0, 'la tecla ' + key.slice(3) + ' hace la accion completa (loop + bomba, 1 carga)',
    'cargas=' + k.cargas + ' roll=' + k.roll + ' sup=' + k.sup);
  await page.waitForTimeout(3000)}

const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'accion-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
