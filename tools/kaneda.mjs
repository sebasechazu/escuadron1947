/* tools/kaneda.mjs
   Duelo contra Kaneda: desbloqueo por puntaje, reglas del duelo, modo practica
   (?kaneda) con host permitido/prohibido y simulacion con un bot simple.
   Verifica contra el juego real con Playwright y guarda capturas en docs/img/.
   No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/kaneda.mjs --url=http://localhost:5055/
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1']: [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5055/';
const OUT = args.out || 'docs/img';
const PORT = (URL_.match(/:(\d+)/) || [])[1] || '5055';
fs.mkdirSync(OUT, { recursive: true });

const fallos = [];
const logs = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ': 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra: ''));
  if (!cond)fallos.push(txt);
  return cond};

/* ---------- pagina principal ---------- */
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(1000);

/* ---------- 1. desbloqueo: base = 350000 -> victoria normal, 350001 -> duelo ---------- */
const finTally = (base) => page.evaluate(b => {
  kdExit();
  en = [];
  eb = [];
  pb = [];
  boss = null;
  intro = null;
  lvl = 4;
  lvScore = 0;
  lvScores[4] = 0;
  base = b;
  score = b;
  tally = {pts: 0, boss: 0, roll: 0, rn: 0, t: 0, tk: 0};
  st = 'clear';
  clearT = 0;
  return true}, base);
await finTally(350000);
await page.waitForTimeout(400);
const v350 = await page.evaluate(() => ({st, kd: !!kd, base}));
ok(v350.st == 'win' && !v350.kd, 'base=350000: victoria normal (sin duelo)', JSON.stringify(v350));
await finTally(350001);
await page.waitForTimeout(400);
const v351 = await page.evaluate(() => ({st, kd: !!kd, base, hp: kd && kd.hp, intro: intro && intro.k}));
ok(v351.st == 'play' && v351.kd, 'base=350001: arranca el duelo contra Kaneda', JSON.stringify(v351));
ok(v351.intro == 'kaneda', 'el duelo se presenta con la presentacion propia del jefe secreto', String(v351.intro));

/* ---------- 2. reglas del duelo ---------- */
/* arranca el duelo de practica (mismo duelo, sin campana) y congela el bucle */
const arranque = () => page.evaluate(() => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;   // el bucle principal no debe avanzar el juego
  for (let i = 0; i < 420; i++)update(1/60);  // pasa la presentacion
  return {st, intro: !!intro, hp: kd && kd.hp, pw, cargas, it: it.length, t: kd && kd.t}});
const a0 = await arranque();
ok(a0.st == 'play' && !a0.intro, 'el duelo arranca (la presentacion dura ~6 s)', JSON.stringify(a0));
ok(a0.pw == 1, 'en el duelo pw=1 (disparo doble basico)', 'pw=' + a0.pw);
ok(a0.cargas == 3, 'el duelo tiene 3 rizos (cargas)', 'cargas=' + a0.cargas);

/* disparo: 2 balas por disparo y sin misiles */
const disp = await page.evaluate(() => {
  pb = [];
  K.KeyZ = 1;
  for (let i = 0; i < 40; i++)update(1/60);
  K.KeyZ = 0;
  const ms = pb.filter(b => b.ms).length;
  const n = pb.length;
  pb = [];
  return {n, ms}});
ok(disp.n > 0 && disp.ms == 0, 'el disparo del duelo es doble y sin misiles', 'balas=' + disp.n + ' misiles=' + disp.ms);
ok(disp.n <= 80, 'el disparo del duelo no se multiplica por el power', 'balas en 40 ticks=' + disp.n);

/* sin items durante el duelo */
const sinItems = await page.evaluate(() => {
  const n = it.length;
  for (let i = 0; i < 600; i++)update(1/60);
  return {antes: n, ahora: it.length}});
ok(sinItems.ahora == 0, 'en el duelo no hay items', JSON.stringify(sinItems));

/* el rizo no hace dano a Kaneda ni borra sus balas */
const rizo = await page.evaluate(() => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  pl.inv = 1e9;
  const hp0 = kd.hp;
  const eb0 = eb.length;
  KP.KeyX = 1;
  update(1/60);
  delete KP.KeyX;
  for (let i = 0; i < 90; i++)update(1/60);
  return {hp0, hp1: kd.hp, cargas, roll: pl.roll, sup: pl.sup, eb0, eb1: eb.length, over: kd.over}});
ok(rizo.hp1 == rizo.hp0, 'el rizo no hace dano a Kaneda', 'hp ' + rizo.hp0 + ' -> ' + rizo.hp1);
ok(rizo.cargas == 2, 'el rizo gasta una carga', 'cargas=' + rizo.cargas);

/* con vidas de reserva un impacto resta una y el duelo sigue */
const sigue = await page.evaluate(() => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  kd.hp -= 10;
  const antes = {lives, hp: kd.hp};
  pl.inv = 0;
  eb = [{x: pl.x, y: pl.y, vx: 0, vy: 0, c: 0}];
  for (let i = 0; i < 180; i++)update(1/60);
  return {antes, lives, hp: kd.hp, st, over: kd.over, dead: pl.dead > 0}});
ok(sigue.antes.lives == 2 && sigue.lives == 1 && sigue.st == 'play' && !sigue.over && !sigue.dead && sigue.hp == sigue.antes.hp,
  'un impacto con reserva resta una vida, reaparece y Kaneda conserva el dano', JSON.stringify(sigue));

/* sin reserva, un impacto termina el duelo */
const impacto = await page.evaluate(() => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  lives = 0;
  pl.inv = 0;
  pl.roll = 0;
  pl.sup = 0;
  eb = [{x: pl.x, y: pl.y, vx: 0, vy: 0, c: 0}];
  for (let i = 0; i < 20; i++)update(1/60);
  return {st, over: kd && kd.over, reason: kd && kd.reason}});
ok(impacto.st == 'kdlose' && impacto.over == 2, 'sin vidas de reserva un impacto termina el duelo', JSON.stringify(impacto));

/* a los 90 s se pierde */
const tiempo = await page.evaluate(() => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  kd.t = .4;
  pl.inv = 1e9;
  for (let i = 0; i < 60; i++)update(1/60);
  return {st, over: kd && kd.over, reason: kd && kd.reason, t: kd && kd.t}});
ok(tiempo.st == 'kdlose' && /TIEMPO/.test(tiempo.reason || ''), 'a los 90 s se pierde (motivo: tiempo)', JSON.stringify(tiempo));

/* derribarlo suma 100000 y activa el flag */
const mata = await page.evaluate(() => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  base = 400000;
  score = base;
  hiIni = hi;
  kanedaWin = 0;
  kd.hp = 1;
  pb = [{x: kd.x, y: kd.y, vx: 0, vy: -340, d: 1}];
  for (let i = 0; i < 5; i++)update(1/60);
  return {st, over: kd && kd.over, score, base, flag: kanedaWin, win: st == 'kdwin'}});
ok(mata.win && mata.flag == 1, 'derribar a Kaneda gana el duelo y activa el flag', JSON.stringify(mata));
ok(mata.base == 500000 && mata.score == 500000, 'derribarlo suma 100000 puntos al puntaje de campana', 'score=' + mata.score + ' base=' + mata.base);
ok(mata.base == 500000, 'el puntaje de campana queda en base+100000', 'base=' + mata.base);

/* ---------- 3. host permitido / prohibido para ?kaneda ---------- */
const hosts = await page.evaluate(() => ({
  permitidos: ['localhost', '127.0.0.1', '127.0.0.53', '[::1]', '10.0.0.5', '192.168.1.20', '172.16.4.4', '172.31.255.1', '169.254.10.1', '', 'escuadron1947-sebas--pr-1234.web.app'],
  prohibidos: ['escuadron1947-sebas.web.app', 'escuadron1947-sebas.firebaseapp.com', 'escuadron1947-sebas--.web.app', 'example.com', '8.8.8.8', '172.32.0.1', '172.15.0.1', '193.168.1.1', 'escuadron1947-sebas--pr-1234.firebaseapp.com']}));
const mal = hosts.permitidos.filter(h => !hosts.ok);
const resHosts = await page.evaluate(hs => ({p: hs.permitidos.map(h => [h, kHost(h)]), b: hs.prohibidos.map(h => [h, kHost(h)])}), hosts);
const pBad = resHosts.p.filter(r => !r[1]).map(r => r[0]);
const bBad = resHosts.b.filter(r => r[1]).map(r => r[0]);
ok(pBad.length == 0, 'host permitido: kHost() da true', pBad.join(',') || 'todo ok');
ok(bBad.length == 0, 'host prohibido: kHost() da false', bBad.join(',') || 'todo ok');

/* el parametro se ignora en un host prohibido (navegacion real) */
const browser2 = await chromium.launch({args: ['--host-resolver-rules=MAP escuadron1947-sebas.web.app 127.0.0.1:' + PORT]});
const p2 = await (await browser2.newContext({viewport: {width: 411, height: 850}})).newPage();
p2.on('pageerror', e => logs.push('[pageerror][host] ' + (e && e.message)));
await p2.goto('http://escuadron1947-sebas.web.app/?kaneda', {waitUntil: 'load'});
await p2.waitForTimeout(900);
const prohibido = await p2.evaluate(() => ({K_PRACT, host: location.hostname, st}));
ok(prohibido.K_PRACT === false, 'en el host publico ?kaneda se ignora por completo', JSON.stringify(prohibido));
await p2.keyboard.press('Enter');
await p2.waitForTimeout(400);
const trasEnter = await p2.evaluate(() => ({st, kd: !!kd}));
ok(trasEnter.st == 'menu' && !trasEnter.kd, 'en el host publico Enter abre el menu normal (no el duelo)', JSON.stringify(trasEnter));
await browser2.close();

/* ---------- 4. modo practica: no toca localStorage ---------- */
const ctxP = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2});
const pageP = await ctxP.newPage();
pageP.on('pageerror', e => logs.push('[pageerror][practica] ' + (e && e.message)));
await pageP.goto(URL_ + '?kaneda', {waitUntil: 'load'});
await pageP.waitForTimeout(900);
const ls0 = await pageP.evaluate(() => localStorage.getItem('esc1947hi'));
await pageP.keyboard.press('Enter');
await pageP.waitForTimeout(1500);
const practica = await pageP.evaluate(() => ({K_PRACT, st, kd: !!kd, prat: K_PRACT}));
ok(practica.K_PRACT === true, 'en localhost ?kaneda activa el modo practica', JSON.stringify(practica));
ok(practica.st == 'play' && practica.kd, 'en practica se entra directo al duelo desde el titulo', JSON.stringify(practica));
await pageP.keyboard.down('KeyZ');
await pageP.waitForTimeout(2500);
await pageP.keyboard.up('KeyZ');
const ls1 = await pageP.evaluate(() => ({hi: localStorage.getItem('esc1947hi'), ls: JSON.stringify(Object.keys(localStorage))}));
ok(ls1.hi === ls0, 'el modo practica no modifica el hi-score de localStorage', 'antes=' + ls0 + ' despues=' + ls1.hi);

/* ---------- 5. simulacion con bot ---------- */
const simular = (n, quieto) => page.evaluate(({n, quieto}) => {
  const res = [];
  for (let g = 0; g < n; g++) {
    kdExit();
    kdPractice();
    window.requestAnimationFrame = () => 0;
    let steps = 0;
    const maxSteps = 60*100;
    while (steps < maxSteps && st == 'play' && kd && !kd.over) {
      const KD = kd;                     // OJO: "K" es el mapa de teclas global
      if(!quieto) {
        let tx = pl.x, ty = pl.y;
        // 1) esquivar las balas de Kaneda (prioridad)
        let bx = null, bd = 1e9;
        for(const b of eb)if(b.vy < 0 && b.y > pl.y - 12 && b.y < pl.y + 95) {
          const d = Math.abs(b.x - pl.x);
          if(d < bd) {
            bd = d;
            bx = b}}
        if(KD.dash == 1) {                                 // embestida anunciada: salir de paso
          tx = clamp(pl.x + Math.cos(KD.da + 1.57)*95, 12, W-12);
          ty = clamp(pl.y - 20, plYLo(), plYHi());
        } else if(bx && bd < 40) {
          // elegir la x mas segura entre varias candidatas
          let best = pl.x, bestD = -1;
          for(const cand of [pl.x - 46, pl.x - 30, pl.x, pl.x + 30, pl.x + 46]) {
            let mind = 1e9;
            for(const b of eb)if(b.vy < 0 && b.y > pl.y - 12 && b.y < pl.y + 110)mind = Math.min(mind, Math.abs(cand - b.x));
            if(mind > bestD) {
              bestD = mind;
              best = cand}}
          tx = clamp(best, 12, W-12);
          ty = clamp(pl.y - 6, plYLo(), plYHi());
        } else if(KD.mode == 'adelante' && !KD.cross && KD.y < pl.y - 4) {   // 2) atacar cuando esta ahead
          const t = Math.max(0, KD.y - pl.y)/340;  // anticipar su movimiento
          tx = KD.x + KD.vx*t;
          ty = clamp(KD.y + 58, plYLo(), plYHi());
        } else {                                  // 3) mantener la distancia
          tx = clamp(W/2 + Math.sin(KD.tot*1.1)*70, 12, W-12);
          ty = clamp(pl.y - 8, plYLo(), plYHi());
        }
        if(!bx && Math.hypot(pl.x - KD.x, pl.y - KD.y) < 42) {   // no chocarse con Kaneda
          tx = clamp(pl.x + (pl.x < KD.x ? -48: 48), 12, W-12);
          ty = pl.y;}
        const sp = 118/60;
        pl.x = clamp(pl.x + Math.max(-sp, Math.min(sp, tx - pl.x)), 10, W-10);
        pl.y = clamp(pl.y + Math.max(-sp, Math.min(sp, ty - pl.y)), plYLo(), plYHi());
        if(cargas > 0 && pl.roll <= 0 && pl.sup <= 0) {
          // rizo de emergencia: bala encima o embestida anunciada
          const cerca = bx && bd < 6 && bx.y > pl.y - 8 && bx.y < pl.y + 26;
          if(cerca || (KD.dash == 1 && Math.abs(KD.x - pl.x) < 46))KP.KeyX = 1;}
        K.KeyZ = 1;
      }
      update(1/60);
      delete KP.KeyX;
      K.KeyZ = 0;
      steps++}
    res.push({win: !!(kd && kd.over == 1), over: kd && kd.over, reason: kd && kd.reason, t: +(kd ? kd.tot: 0).toFixed(1), hp: kd ? Math.round(kd.hp): 0, ahead: kd ? +(kd.ahead/Math.max(.1, kd.tot)*100).toFixed(1): 0});
  }
  return res}, {n, quieto});
const NG = 12;
const res = await simular(NG, false);
const wins = res.filter(r => r.win);
const prom = a => a.length ? +(a.reduce((s, v) => s + v, 0) / a.length).toFixed(1): 0;
const stat = {victorias: wins.length, total: res.length, pct: Math.round(wins.length/res.length*100), tiempoMedio: prom(wins.map(r => r.t)), tiempoTodos: prom(res.map(r => r.t)), ahead: prom(res.map(r => r.ahead))};
console.log('SIM ' + JSON.stringify(stat) + ' razones=' + JSON.stringify(res.reduce((a, r) => (a[r.reason || 'ganada'] = (a[r.reason || 'ganada'] || 0) + 1, a), {})));
ok(stat.pct > 0 && stat.tiempoMedio >= 40, 'el duelo es ganable pero no trivial (bot: ' + stat.pct + '% de victorias, ' + stat.tiempoMedio + ' s de media)', JSON.stringify(stat));
ok(stat.ahead >= 45 && stat.ahead <= 60, 'Kaneda esta ahead el ~50-55 % del tiempo', stat.ahead + '%');
ok(stat.tiempoMedio > 0 && stat.tiempoMedio < 90, 'el bot gana antes de los 90 s', stat.tiempoMedio + ' s');
const quieto = await simular(3, true);
ok(quieto.every(r => !r.win), 'quedarse quieto pierde siempre', JSON.stringify(quieto.map(r => r.reason)));

/* ---------- 6. capturas ---------- */
const capt = async (nombre, prep) => {
  await page.evaluate(prep);
  await page.evaluate(() => render());
  await page.screenshot({path: path.join(OUT, nombre)});
  console.log('PNG=' + path.join(OUT, nombre))};
await capt('kaneda-detras.png', () => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  pl.inv = 1e9;
  for (let i = 0; i < 2000 && !(kd && kd.y > pl.y && !kd.cross); i++)update(1/60);
  pl.inv = 1e9});
await capt('kaneda-adelante.png', () => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  pl.inv = 1e9;
  for (let i = 0; i < 4000 && !(kd && kd.y < pl.y - 20); i++)update(1/60);
  pl.inv = 1e9});
await capt('kaneda-gana.png', () => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  base = 420000;
  score = base;
  kd.hp = 1;
  kdWin();
  render()});
await capt('kaneda-pierde.png', () => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  kdLose('SE ACABO EL TIEMPO');
  render()});
await pageP.evaluate(() => {
  kdExit();
  kdPractice();
  for (let i = 0; i < 420; i++)update(1/60);
  render()});
await pageP.screenshot({path: path.join(OUT, 'kaneda-practica.png')});
console.log('PNG=' + path.join(OUT, 'kaneda-practica.png'));

/* ---------- 7. pausa y salida al menu limpian todo ---------- */
const pausa = await page.evaluate(() => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 420; i++)update(1/60);
  const antes = {bgMul, kd: !!kd};
  KP.KeyP = 1;
  update(1/60);
  delete KP.KeyP;
  const enPausa = st;
  KP.KeyP = 1;
  update(1/60);
  delete KP.KeyP;
  const deVuelta = st;
  // salida al menu desde la pausa
  KP.KeyP = 1;
  update(1/60);
  delete KP.KeyP;
  menuScr = 'pause';
  menuI = 2;                 // SALIR AL MENU
  KP.Enter = 1;
  menuUpd();
  delete KP.Enter;
  return {antes, enPausa, deVuelta, st, kd: !!kd, bgMul, intro: !!intro}});
ok(pausa.enPausa == 'pause' && pausa.deVuelta == 'play', 'la pausa funciona en el duelo', JSON.stringify(pausa));
ok(pausa.st == 'menu' && !pausa.kd && pausa.bgMul == 1 && !pausa.intro, 'salir al menu limpia el duelo (bgMul y flags)', JSON.stringify(pausa));

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('ERRORES_CONSOLA=' + errores.length);
if (errores.length)console.log(errores.slice(0, 10).join('\n'));
fs.writeFileSync(path.join(OUT, 'kaneda-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n'): ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1: 0);
