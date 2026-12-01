/* tools/tactil.mjs
   Verificacion de los botones tactiles: rizo, bomba, pausa y mute de musica.
   Usa Playwright con emulacion tactil (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/tactil.mjs --url=http://localhost:5055/ --out=docs/img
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

/* posicion logica -> px CSS del canvas */
const at = (page, X, Y) => page.evaluate(([X, Y]) => {
  const r = cv.getBoundingClientRect();
  return {x: r.left + X/W*r.width, y: r.top + Y/H*r.height}}, [X, Y]);
const tapLog = async (page, X, Y) => { const p = await at(page, X, Y); await page.touchscreen.tap(p.x, p.y) };
const dragLog = async (cdp, page, X0, Y0, X1, Y1) => {
  const a = await at(page, X0, Y0), b = await at(page, X1, Y1);
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: a.x, y: a.y}]});
  for(let i = 1; i <= 6; i++)
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: a.x + (b.x-a.x)*i/6, y: a.y + (b.y-a.y)*i/6}]});
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})};

const hook = async (page) => {
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  page.on('requestfailed', r => logs.push('[reqfail] ' + r.url() + ' ' + ((r.failure() || {}).errorText || '')))};

const VIEWPORTS = [{n: '375', w: 375, h: 812}, {n: '411', w: 411, h: 850}];
const resumen = {};

for (const V of VIEWPORTS) {
  console.log('\n===== VIEWPORT ' + V.w + 'x' + V.h + ' =====');
  const ctx = await browser.newContext({viewport: {width: V.w, height: V.h}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const page = await ctx.newPage();
  await hook(page);
  const cdp = await ctx.newCDPSession(page);
  await page.goto(URL_, {waitUntil: 'load'});
  await page.waitForTimeout(1200);
  await page.screenshot({path: path.join(OUT, 'tactil-' + V.n + '-titulo.png')});
  const posTitulo = await page.evaluate(() => ({mute: TB.mute.slice(), pause: TB.pause.slice()}));

  /* --- arranca la partida con toques reales: title -> menu -> COMENZAR --- */
  await tapLog(page, 128, 160);
  await page.waitForTimeout(350);
  await tapLog(page, 128, 156);
  await page.waitForTimeout(700);
  ok(await page.evaluate(() => st) === 'play', 'partida arrancada con toques', 'st=' + await page.evaluate(() => st));

  /* --- medidas reales en px CSS --- */
  const med = await page.evaluate(() => {
    const r = cv.getBoundingClientRect(), k = r.width/W;
    const m = {};
    for(const n of ['roll', 'bomb', 'pause', 'mute']) {
      const b = TB[n];
      m[n] = {logico: b.slice(), radioDibujoPx: +(b[2]*k).toFixed(1), zonaTáctilPx: +(2*Math.max(b[2]+6, 22/k)*k).toFixed(1),
        centroPx: {x: +(r.left + b[0]*k).toFixed(1), y: +(r.top + b[1]*k).toFixed(1)}}}
    m._k = +k.toFixed(3);
    m._canvas = {w: +r.width.toFixed(1), h: +r.height.toFixed(1), H};
    m._hud = {bandaInferior: H-(typeof HB != 'undefined' ? HB: 19), barraSuperior: 26};
    return m});
  resumen[V.n] = med;
  console.log('canvas ' + med._canvas.w + 'x' + med._canvas.h + ' css | 1 unidad logica = ' + med._k + ' px css | H=' + med._canvas.H);
  for(const n of ['roll', 'bomb', 'pause', 'mute'])
    console.log('  ' + n.padEnd(6) + ' radio dibujan ' + med[n].radioDibujoPx + ' px | zona tactil ' + med[n].zonaTáctilPx + ' px');
  ok(med.roll.zonaTáctilPx >= 44 && med.bomb.zonaTáctilPx >= 44 && med.mute.zonaTáctilPx >= 44, 'zona tactil >= 44 px (rizo, bomba, mute)');
  ok(med.pause.zonaTáctilPx >= 40, 'zona tactil pausa >= 40 px');
  const b = med.roll.logico, bo = med.bomb.logico;
  ok(b[1]+b[2] < med._hud.bandaInferior && bo[1]+bo[2] < med._hud.bandaInferior, 'rizo/bomba no chocan con el HUD inferior',
    'borde inf roll=' + (b[1]+b[2]) + ' bomb=' + (bo[1]+bo[2]) + ' vs HUD ' + med._hud.bandaInferior);
  ok(med.pause.logico[1]-med.pause.logico[2] > med._hud.barraSuperior, 'pausa/mute no chocan con el HUD superior');
  const mb = med.mute.logico, mp = med.pause.logico;
  ok(mb[0] < 40 && mp[0] > 216, 'mute a la izquierda y pausa a la derecha', 'mute x=' + mb[0] + ' | pausa x=' + mp[0]);
  ok(mb[1] === 40 && mp[1] === 40, 'ambos justos debajo de la franja del HUD (y=40)', 'mute y=' + mb[1] + ' pausa y=' + mp[1]);
  ok(mb[0]+mb[2] < 44 && mp[0]-mp[2] > 212, 'no tapan la barra de vida del jefe (x 44..212)', 'mute borde=' + (mb[0]+mb[2]) + ' pausa borde=' + (mp[0]-mp[2]));
  ok(posTitulo.mute[0] === mb[0] && posTitulo.mute[1] === mb[1] && posTitulo.pause[0] === mp[0] && posTitulo.pause[1] === mp[1],
    'posicion fija en todas las pantallas (titulo == juego)', JSON.stringify(posTitulo) + ' vs ' + JSON.stringify({mute: mb, pause: mp}));

  /* --- RIZO --- */
  const r0 = await page.evaluate(() => rolls);
  await tapLog(page, b[0], b[1]);
  await page.waitForTimeout(250);
  const r1 = await page.evaluate(() => ({rolls, roll: +pl.roll.toFixed(2)}));
  ok(r1.rolls === r0-1 && r1.roll > 0, 'toque RIZO ejecuta el rizo', 'rolls ' + r0 + ' -> ' + r1.rolls + ' pl.roll=' + r1.roll);

  /* --- BOMBA --- (el rizo bloquea la bomba ~1 s, igual que con el teclado) --- */
  await page.waitForTimeout(1200);
  const b0 = await page.evaluate(() => bombs);
  await tapLog(page, bo[0], bo[1]);
  await page.waitForTimeout(250);
  const b1 = await page.evaluate(() => ({bombs, sup: +pl.sup.toFixed(2)}));
  ok(b1.bombs === b0-1 && b1.sup > 0, 'toque BOMBA usa la bomba especial', 'bombs ' + b0 + ' -> ' + b1.bombs + ' pl.sup=' + b1.sup);

  await page.screenshot({path: path.join(OUT, 'tactil-' + V.n + '-juego.png')});

  /* --- PAUSA --- */
  await tapLog(page, med.pause.logico[0], med.pause.logico[1]);
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => st) === 'pause', 'toque PAUSA pausa el juego', 'st=' + await page.evaluate(() => st));
  await page.screenshot({path: path.join(OUT, 'tactil-' + V.n + '-pausa.png')});

  /* --- MUTE (en pausa) --- */
  const m0 = await page.evaluate(() => ({musOn, ls: localStorage.getItem('esc1947set')}));
  await tapLog(page, med.mute.logico[0], med.mute.logico[1]);
  await page.waitForTimeout(250);
  const m1 = await page.evaluate(() => ({musOn, ls: localStorage.getItem('esc1947set'), gate: E ? +E.mGate.gain.value.toFixed(4) : null}));
  ok(m1.musOn === !m0.musOn, 'toque MUTE cambia el estado de musica', 'musOn ' + m0.musOn + ' -> ' + m1.musOn);
  ok(JSON.parse(m1.ls || '{}').m === m1.musOn, 'MUTE se guarda en localStorage', m1.ls);
  ok(m1.gate !== null && m1.gate < .02, 'ganancia del bus de musica en 0 con mute', 'mGate=' + m1.gate);
  await page.screenshot({path: path.join(OUT, 'tactil-' + V.n + '-mute.png')});

  /* --- la tecla M comparte estado con el boton --- */
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(200);
  const m3 = await page.evaluate(() => ({musOn, ls: localStorage.getItem('esc1947set')}));
  ok(m3.musOn === !m1.musOn && JSON.parse(m3.ls || '{}').m === m3.musOn, 'tecla M y boton MUTE comparten estado',
    'musOn ' + m1.musOn + ' -> ' + m3.musOn + ' | ' + m3.ls);
  ok(await page.evaluate(() => st) === 'pause', 'el mute no despausa el juego');

  /* --- reanudar con el boton pausa --- */
  await tapLog(page, med.pause.logico[0], med.pause.logico[1]);
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => st) === 'play', 'toque PAUSA (en pausa) reanuda');

  /* --- arrastrar mueve la nave (zona libre) --- */
  const p0 = await page.evaluate(() => ({x: +pl.x.toFixed(1), y: +pl.y.toFixed(1)}));
  await dragLog(cdp, page, 128, 300, 180, 250);
  await page.waitForTimeout(200);
  const p1 = await page.evaluate(() => ({x: +pl.x.toFixed(1), y: +pl.y.toFixed(1)}));
  ok(Math.abs(p1.x-p0.x) > 20 && Math.abs(p1.y-p0.y) > 10, 'arrastrar en zona libre mueve la nave',
    'pl (' + p0.x + ',' + p0.y + ') -> (' + p1.x + ',' + p1.y + ')');

  /* --- CONTINUAR y PUNTAJE FINAL (pantallas de fichas) --- */
  await page.evaluate(() => { lives = -1; pl.dead = .001; });
  await page.waitForTimeout(800);
  ok(await page.evaluate(() => st) == 'over', 'el game over abre la pantalla CONTINUAR', 'st=' + await page.evaluate(() => st));
  const fb = await page.evaluate(() => ({n: FINB.length, r: FINB.map(b => ({x: b.x, y: b.y, w: b.w, h: b.h, l: b.label})), k: cv.getBoundingClientRect().width / W}));
  ok(fb.n == 2, 'la pantalla CONTINUAR tiene 2 botones', 'botones=' + fb.n);
  const mz = Math.max(6, 22 / fb.k);
  const zonas = fb.r.map(b => ({l: b.l, w: +((b.w + 2 * mz) * fb.k).toFixed(1), h: +((b.h + 2 * mz) * fb.k).toFixed(1), k: fb.k}));
  console.log('   botones CONTINUAR: ' + JSON.stringify(zonas));
  ok(zonas.every(z => z.h >= 44 && z.w >= 44), 'los botones de CONTINUAR son >= 44 px CSS', JSON.stringify(zonas));
  await page.screenshot({path: path.join(OUT, 'tactil-' + V.n + '-continuar.png')});
  const bCont = fb.r[0];
  await tapLog(page, bCont.x + bCont.w / 2, bCont.y + bCont.h / 2);
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => st) == 'play', 'el boton CONTINUAR sigue la partida con un toque', 'st=' + await page.evaluate(() => st));
  await page.evaluate(() => { fichas = 0; contUsed = 3; score = 123456; lvl = 2; st = 'final'; finSel = 0; banner = null; });
  await page.waitForTimeout(500);
  const ff = await page.evaluate(() => ({n: FINB.length, r: FINB.map(b => ({x: b.x, y: b.y, w: b.w, h: b.h, l: b.label})), k: cv.getBoundingClientRect().width / W}));
  ok(ff.n == 3, 'la pantalla PUNTAJE FINAL tiene 3 botones (COMPARTIR / REINTENTAR / MENU)', 'botones=' + ff.n);
  const mz2 = Math.max(6, 22 / ff.k);
  const zf = ff.r.map(b => ({l: b.l, w: +((b.w + 2 * mz2) * ff.k).toFixed(1), h: +((b.h + 2 * mz2) * ff.k).toFixed(1), k: ff.k}));
  console.log('   botones PUNTAJE FINAL: ' + JSON.stringify(zf));
  ok(zf.every(z => z.h >= 44 && z.w >= 44), 'los botones de PUNTAJE FINAL son >= 44 px CSS', JSON.stringify(zf));
  ok(zf.map(z => z.l).join('|').indexOf('COMPARTIR') == 0, 'el primer boton es COMPARTIR', zf.map(z => z.l).join('|'));
  await page.screenshot({path: path.join(OUT, 'tactil-' + V.n + '-puntaje-final.png')});

  /* --- persistencia del mute tras recargar --- */
  await page.reload({waitUntil: 'load'});
  await page.waitForTimeout(900);
  const m2 = await page.evaluate(() => musOn);
  ok(m2 === m3.musOn, 'el mute persiste tras recargar', 'musOn=' + m2);
  await ctx.close();
}

/* ===== audio: bus de musica vs SFX (C4) ===== */
console.log('\n===== AUDIO: MUTE SOLO MUSICA =====');
{
  const ctx = await browser.newContext({viewport: {width: 375, height: 812}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const page = await ctx.newPage();
  await hook(page);
  await page.goto(URL_, {waitUntil: 'load'});
  await page.waitForTimeout(900);
  await tapLog(page, 128, 160);
  await page.waitForTimeout(1200);
  const au = await page.evaluate(async () => {
    initAudio();
    if(AC.state == 'suspended')await AC.resume();
    const medir = async (ms) => {
      const an = AC.createAnalyser();
      an.fftSize = 2048;
      E.out.connect(an);
      const buf = new Float32Array(an.fftSize);
      let pk = 0;
      const t0 = performance.now();
      while(performance.now()-t0 < ms) {
        an.getFloatTimeDomainData(buf);
        for(let i = 0; i<buf.length; i++)pk = Math.max(pk, Math.abs(buf[i]));
        await new Promise(r => setTimeout(r, 20))}
      return pk};
    const conMusica = await medir(700);
    musOn = false;
    musGate();
    await new Promise(r => setTimeout(r, 400));
    const gateMute = +E.mGate.gain.value.toFixed(4);
    const sBus = E.sBus.gain.value;
    const silencio = await medir(500);
    sfx('ok');
    const sfxPico = await medir(500);
    return {conMusica, gateMute, sBus, silencio, sfxPico, mBus: E.mBus.gain.value, master: E.master.gain.value}});
  console.log(JSON.stringify(au, null, 1));
  ok(au.gateMute < .02, 'con mute la ganancia del bus de musica es 0', 'mGate=' + au.gateMute);
  ok(au.sBus === 1, 'el bus de SFX queda intacto con el mute', 'sBus=' + au.sBus);
  ok(au.sfxPico > .001, 'los SFX suenan igual con la musica silenciada', 'pico SFX=' + au.sfxPico);
  ok(au.silencio < au.conMusica, 'sin mute se escucha la musica', 'pico con musica=' + au.conMusica + ' vs mute=' + au.silencio);
  await ctx.close();
}

const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'tactil-consola.txt'), logs.join('\n'), 'utf8');
fs.writeFileSync(path.join(OUT, 'tactil-medidas.json'), JSON.stringify(resumen, null, 1), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
