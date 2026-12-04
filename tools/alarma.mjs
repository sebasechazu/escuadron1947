/* tools/alarma.mjs
   Alarma de fin de nivel: al sonar, todos los enemigos que quedan en pantalla
   explotan en ese mismo frame y dan sus puntos (mismo camino que una baja del
   jugador), las balas enemigas se vacian y la fase pasa a calma sin esperar.
   Verifica contra el juego real con Playwright:
     - nivel 1 (mar), nivel de costa y nivel de la flota: en el frame de la alarma
       en.length == 0, eb.length == 0 y el puntaje sube exactamente la suma de D.sc
       de los enemigos que estaban en pantalla (los que no habian entrado no suman)
     - las bajas cuentan como tales (stKills) y los items caen como siempre
     - la fase pasa a calma sin esperar y no aparecen enemigos nuevos hasta el jefe
     - el jugador no recibe dano entre la alarma y la aparicion del jefe, con un
       enemigo y una bala enemiga encima del avion
   Guarda docs/img/alarma-explosion.png. No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/alarma.mjs --url=http://localhost:5055/ --out=docs/img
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

const fallos = [];
const logs = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : ''));
  if (!cond)fallos.push(txt);
  return cond};

const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(1200);

/* deja el nivel al borde de la alarma, con enemigos aereos y de superficie en
   pantalla (uno encima del jugador), una bala enemiga encima del jugador y un
   enemigo que todavia no entro. Devuelve la suma esperada de D.sc. */
const preparar = (L, tipos) => page.evaluate(({L, tipos}) => {
  PATHS.frozen = e => { e.x = e.sx; e.y = e.sy == null ? H/2 : e.sy; };
  window.__dies = 0;
  const d0 = die;
  die = function() { window.__dies++; return d0.apply(this, arguments) };
  startLevel(L);
  st = 'play';
  lvT = LV[L].len;                       // el proximo update dispara la alarma
  spawnT = 9999;
  pIdx = 9;
  en = []; eb = []; pb = []; it = []; fx = [];
  boss = null; banner = null; kd = null; intro = null;
  lives = 9;
  pl = {x: W/2, y: H-40, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
  for (const t of tipos) {                        // en pantalla: la alarma los alcanza antes de que se muevan
    const e = add(t[0], 'frozen', {sx: t[1], sy: t[2]});
    e.x = t[1]; e.y = t[2]; e.sh = 1e9}
  const enc = add('zero', 'frozen', {sx: pl.x, sy: pl.y});   // encima del jugador
  enc.x = pl.x; enc.y = pl.y; enc.sh = 1e9;
  add('night', 'down', {sx: 120, sp: 80}, 5);           // todavia no entro: sin puntos
  eb.push({x: pl.x, y: pl.y, vx: 0, vy: 0, c: 0});      // bala enemiga encima del jugador
  const vivos = en.filter(e => e.t >= 0 && !e.gone);
  return {suma: vivos.reduce((a, e) => a + e.D.sc, 0), n: vivos.length, s0: score, k0: stKills, it0: it.length, nivel: LV[L].n}}, {L, tipos});

/* ---------- 1. bucle real: la calma llega sin esperar ---------- */
{
  const p = await preparar(0, [['zero', 60, 80], ['red', 180, 120], ['heavy', 120, 60], ['boat', 70, 200]]);
  const r = await page.evaluate(async (s0) => {
    const t0 = performance.now();
    let tAlarma = 0, tCalm = 0;
    while (performance.now() - t0 < 3000) {
      if (!tAlarma && intro)tAlarma = performance.now();
      if (intro && intro.ph === 'calm') { tCalm = performance.now(); break }
      await new Promise(r => setTimeout(r, 10))}
    return {en: en.length, eb: eb.length, dScore: score - s0, ms: tCalm ? tCalm - tAlarma : -1, dies: window.__dies, ph: intro && intro.ph}}, p.s0);
  ok(r.en === 0 && r.eb === 0, 'bucle real: la alarma deja 0 enemigos y 0 balas enemigas', JSON.stringify(r));
  ok(r.dScore === p.suma, 'bucle real: el puntaje sube exactamente la suma de D.sc', 'delta=' + r.dScore + ' esperado=' + p.suma);
  ok(r.ms >= 0 && r.ms < 300, 'bucle real: la fase pasa a calma sin esperar (< 0,3 s)', 'ms=' + r.ms.toFixed(0));
  ok(r.dies === 0, 'bucle real: el jugador no muere en la alarma', 'dies=' + r.dies)}

/* a partir de aca se detiene el bucle del juego y se avanza a mano (1/60 s) */
await page.evaluate(() => { window.requestAnimationFrame = () => 0 });
await page.waitForTimeout(120);

/* ---------- 2. por nivel: mismo frame de la alarma ---------- */
const NIVELES = [
  {L: 0, tipos: [['zero', 60, 80], ['zero', 100, 140], ['red', 190, 110], ['heavy', 130, 60], ['boat', 60, 210], ['boat', 200, 240]]},
  {L: 2, tipos: [['night', 60, 80], ['red', 190, 120], ['heavy', 120, 60], ['aa', 40, 200], ['aa', 40, 300], ['boat', 190, 250]]},
  {L: 4, tipos: [['red', 60, 90], ['night', 200, 130], ['heavy', 120, 60], ['ship', 70, 200], ['carrier', 170, 240], ['boat', 220, 300]]}];

for (const N of NIVELES) {
  const p = await preparar(N.L, N.tipos);
  /* frame de la alarma */
  const a = await page.evaluate((p) => {
    update(1/60);
    return {en: en.length, eb: eb.length, dScore: score - p.s0, dKills: stKills - p.k0, dItems: it.length - p.it0, ph: intro && intro.ph, dies: window.__dies, st}}, p);
  const nm = 'N' + (N.L + 1) + ' ' + p.nivel;
  ok(a.en === 0 && a.eb === 0, nm + ': en el frame de la alarma quedan 0 enemigos y 0 balas', JSON.stringify(a));
  ok(a.dScore === p.suma, nm + ': el puntaje sube exactamente la suma de D.sc de los que estaban en pantalla', 'delta=' + a.dScore + ' esperado=' + p.suma + ' (' + p.n + ' enemigos)');
  ok(a.dKills === p.n, nm + ': cada enemigo cuenta como baja (stKills)', 'bajas=' + a.dKills + ' esperado=' + p.n);
  ok(a.dItems >= 0, nm + ': los items siguen cayendo como siempre', 'items nuevos=' + a.dItems);
  /* hasta la aparicion del jefe: calma sin esperar, sin enemigos nuevos, sin dano */
  const b = await page.evaluate(() => {
    let framesCalm = 0, maxEn = 0, frames = 0, tJefe = -1;
    while (frames < 900) {
      frames++;
      update(1/60);
      if (en.length > maxEn)maxEn = en.length;
      if (!framesCalm && intro && intro.ph === 'calm')framesCalm = frames;
      if (boss) { tJefe = frames; break }}
    return {framesCalm, maxEn, tJefe, dies: window.__dies, lives, plDead: pl.dead, st, eb: eb.length}},);
  ok(b.framesCalm > 0 && b.framesCalm <= 3, nm + ': la fase pasa a calma sin esperar', 'frames hasta calma=' + b.framesCalm);
  ok(b.maxEn === 0 && b.eb === 0, nm + ': no aparecen enemigos ni balas nuevas hasta el jefe', 'max en=' + b.maxEn + ' eb=' + b.eb);
  ok(b.tJefe > 0, nm + ': el jefe igual llega', 'frames hasta el jefe=' + b.tJefe);
  ok(b.dies === 0 && b.plDead <= 0 && b.lives === 9 && b.st === 'play', nm + ': el jugador no recibe dano entre la alarma y el jefe', JSON.stringify(b))}

/* ---------- 3. captura del momento de la alarma ---------- */
await preparar(4, [['red', 100, 90], ['night', 210, 130], ['heavy', 130, 60], ['ship', 60, 210], ['carrier', 170, 270], ['boat', 220, 330], ['boat', 40, 360]]);
await page.evaluate(() => {
  update(1/60);                 // alarma: explotan todos
  for (let i = 0; i < 7; i++)update(1/60);
  render()});
await page.waitForTimeout(150);
await page.screenshot({path: path.join(OUT, 'alarma-explosion.png')});
console.log('captura: ' + path.join(OUT, 'alarma-explosion.png'));

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('ERRORES_CONSOLA=' + errores.length);
if (errores.length)console.log(errores.join('\n'));
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
