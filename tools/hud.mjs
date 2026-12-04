/* tools/hud.mjs
   Capturas y medidas de la franja inferior del HUD y de los botones tactiles.
   Usa Playwright con emulacion tactil (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/hud.mjs --url=http://localhost:5055/ --out=docs/img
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

const DEV = "window.__dev={jump:(L)=>{lvl=L;base=0;lvScores=[];lives=3;pw=1;cargas=3;nextX=30000;pl={x:W/2,y:H-40,inv:2,roll:0,cool:0,dead:0,bank:0,sup:0};startLevel(L);st='play';banner=null},boss:(mt)=>{pIdx=3;intro=null;en=[];eb=[];it=[];boss=makeBoss(LV[lvl].boss);boss.on=1;boss.y=boss.ty;boss.mt=mt||0}};";
const browser = await chromium.launch();
const hook = async (page) => {
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  page.on('requestfailed', r => logs.push('[reqfail] ' + r.url() + ' ' + ((r.failure() || {}).errorText || '')));
  await page.route('**/*', async route => {
    const req = route.request();
    if (req.resourceType() !== 'document') return route.continue();
    const res = await route.fetch();
    let body = await res.text();
    if (!body.includes('window.__dev')) body = body.replace('</body>', '<script>' + DEV + '</script></body>');
    await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/html; charset=utf-8' } });
  })};

/* mide la franja inferior sobre los pixeles reales del canvas */
const MEASURE = () => {
  const r = cv.getBoundingClientRect(), k = r.width/W, q = cv.width/W;
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  const scan = (pred, xa, xb, ya, yb) => {   // rangos en px logicos
    let mnx = 1e9, mxx = -1, mny = 1e9, mxy = -1, n = 0;
    xa = Math.round(xa*q); xb = Math.round(xb*q); ya = Math.round(ya*q); yb = Math.round(yb*q);
    for(let j = ya; j < yb; j++)for(let i = xa; i < xb; i++) {
      const o = (j*cv.width + i)*4;
      if(d[o+3] > 200 && pred(d[o], d[o+1], d[o+2])) {
        n++;
        if(i < mnx)mnx = i; if(i > mxx)mxx = i;
        if(j < mny)mny = j; if(j > mxy)mxy = j}}
    if(!n)return null;
    const L = v => +(v/q*k).toFixed(1);
    return {x: L(mnx), y: L(mny), w: L(mxx-mnx+1), h: L(mxy-mny+1), px: n};
  };
  const cyan = (r2,g2,b2) => r2 == 127 && g2 == 240 && b2 == 255;
  const pink = (r2,g2,b2) => r2 == 255 && g2 == 138 && b2 == 144;
  const gold = (r2,g2,b2) => r2 == 254 && g2 == 174 && b2 == 52;
  const plane = (r2,g2,b2) => Math.min(r2,g2,b2) > 110 && Math.max(r2,g2,b2)-Math.min(r2,g2,b2) < 70;
  const bandY0 = HTOP+H, bandY1 = HTOP+H+HBOT;    // la franja inferior vive fuera del area de juego
  const out = {
    k: +k.toFixed(3), H, HB: HBOT, bandaAltoCss: +(HBOT*k).toFixed(1),
    carga: scan((r2,g2,b2) => r2 == 63 && g2 == 169 && b2 == 224, 104, 152, bandY0, bandY1),   // un punto celeste por rizo
    vidas: scan(plane, 6, 28, bandY0, bandY1),
    power: scan((r2,g2,b2) => gold(r2,g2,b2) || (r2 == 20 && g2 == 16 && b2 == 30) || (r2 == 74 && g2 == 82 && b2 == 112), 188, 251, bandY0, bandY1),
    vidaTexto: scan((r2,g2,b2) => r2 == 156 && g2 == 204 && b2 == 101, 28, 60, bandY0, bandY1),
    powerTexto: scan((r2,g2,b2) => r2 == 184 && g2 == 196 && b2 == 224, 200, 251, bandY0, bandY1),
    cargaTexto: scan((r2,g2,b2) => r2 == 255 && g2 == 255 && b2 == 255, 184, 214, bandY0, bandY1),
    touch: {}, ship: null};
  for(const n of ['act', 'pause', 'mute']) {
    const b = TB[n];
    out.touch[n] = {x: +(b[0]*k).toFixed(1), y: +(b[1]*k).toFixed(1), r: +(b[2]*k).toFixed(1),
      zonaCss: +(2*Math.max(b[2]+6, 22/k)*k).toFixed(1)}}
  const ship = {x: (pl.x-14)*k, y: (HTOP+pl.y-13)*k, w: 28*k, h: 26*k};
  out.ship = {x: +ship.x.toFixed(1), y: +ship.y.toFixed(1), w: +ship.w.toFixed(1), h: +ship.h.toFixed(1)};
  out.banda = {x: 0, y: (HTOP+H)*k, w: W*k, h: HBOT*k};
  out.solape = {
    bandaBotones: out.touch.act.y + out.touch.act.r > out.banda.y,
    bandaNave: ship.y + ship.h > out.banda.y};
  out.solapeNaveIconos = ['carga', 'vidas', 'power', 'powerTexto'].filter(n2 => {
    const b = out[n2];
    return b && !(b.x + b.w < ship.x || b.x > ship.x + ship.w || b.y + b.h < ship.y || b.y > ship.y + ship.h)});
  return out};

/* pixel dentro del disco (fuera del icono) para comparar opacidad */
const PUNT = `() => {                 // promedio 3x3: un solo pixel depende del oleaje de fondo
  const q = cv.width/W, b = TB.act;
  const d = cv.getContext('2d').getImageData(Math.round((b[0]-18)*q), Math.round((b[1]+4)*q), 3, 3).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s += d[i]+d[i+1]+d[i+2];
  return Math.round(s/9)}`;

/* el fondo (mar con oleaje, jefe y balas) se mueve bajo el disco translucido y tapa el cambio de opacidad
   (medido: 150 -> 134 -> 116 en 240 ms sin tocar nada): se congela el bucle para esta pagina y cada lectura
   redibuja el mismo estado, asi el unico cambio entre lecturas es el de tBtn */
const FOTO = `() => {
  window.requestAnimationFrame = () => 0;      // el bucle queda congelado hasta cerrar el contexto
  render(); touchUI();
  const q = cv.width/W, b = TB.act;
  const d = cv.getContext('2d').getImageData(Math.round((b[0]-18)*q), Math.round((b[1]+4)*q), 3, 3).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s += d[i]+d[i+1]+d[i+2];
  return Math.round(s/9)}`;

const VIEWS = [
  {n: '411', w: 411, h: 850, movil: true},
  {n: '375', w: 375, h: 812, movil: true},
  {n: 'escritorio', w: 1280, h: 800, movil: false}];
const resumen = {};

for (const V of VIEWS) {
  console.log('\n===== ' + V.n + ' (' + V.w + 'x' + V.h + ') =====');
  const ctx = await browser.newContext({viewport: {width: V.w, height: V.h}, deviceScaleFactor: V.movil ? 2: 1, isMobile: V.movil, hasTouch: V.movil});
  const page = await ctx.newPage();
  await hook(page);
  await page.goto(URL_, {waitUntil: 'load'});
  await page.waitForTimeout(900);

  for (const [tag, lvlNivel, mt] of [['nivel2', 1, 2.1], ['jefefinal', 4, 3.3]]) {
    await page.evaluate(([L, mt2]) => {
      window.__dev.jump(L);
      lives = 4; pw = 3; cargas = 2;
      window.__dev.boss(mt2);
      banner = null;
    }, [lvlNivel, mt]);
    await page.waitForTimeout(700);
    const m = await page.evaluate(MEASURE);
    resumen[V.n + '-' + tag] = m;
    await page.screenshot({path: path.join(OUT, 'hud-' + V.n + '-' + tag + '.png')});
    console.log('--- ' + tag + ' | 1 px logico = ' + m.k + ' px css | franja ' + m.bandaAltoCss + ' px css');
    for(const n2 of ['carga', 'vidas', 'power'])
      console.log('   ' + n2.padEnd(6) + (m[n2] ? m[n2].w + ' x ' + m[n2].h + ' px css  @(' + m[n2].x + ',' + m[n2].y + ')' : 'no medido'));
    console.log('   textos: vida=' + (m.vidaTexto ? m.vidaTexto.w + 'x' + m.vidaTexto.h : '-') +
      ' power=' + (m.powerTexto ? m.powerTexto.w + 'x' + m.powerTexto.h : '-') +
      ' cargas=' + (m.cargaTexto ? m.cargaTexto.w + 'x' + m.cargaTexto.h : '-'));
    console.log('   nave ' + JSON.stringify(m.ship) + ' | banda ' + JSON.stringify(m.banda));
    ok(m.carga && m.carga.w >= 14, 'indicador de rizos (puntos) >= 14 px css', m.carga ? m.carga.w + ' px' : 'n/d');
    ok(m.vidas && m.vidas.w >= 14, 'mini-avion de vida >= 14 px css', m.vidas ? m.vidas.w + ' px' : 'n/d');
    ok(m.power && m.power.h >= 8, 'barra de power >= 8 px css de alto', m.power ? m.power.h + ' px' : 'n/d');
    ok(!m.solape.bandaBotones, 'la franja inferior no pisa los botones tactiles');
    ok(!m.solape.bandaNave, 'la franja inferior no pisa la nave en su posicion inicial');
    ok(m.solapeNaveIconos.length == 0, 'ningun indicador del HUD pisa la nave', m.solapeNaveIconos.join(','));
    ok(m.vidaTexto && m.vidaTexto.w >= 14, 'contador de vidas (xN) legible', m.vidaTexto ? m.vidaTexto.w + ' px' : 'n/d');
    ok(m.powerTexto && m.powerTexto.w >= 14, 'rotulo POWER legible', m.powerTexto ? m.powerTexto.w + ' px' : 'n/d');
  }
  if (V.movil) {
    const cdp = await ctx.newCDPSession(page);
    const b = await page.evaluate(() => TB.act);
    const pos = await page.evaluate(([X, Y]) => {
      const r = cv.getBoundingClientRect();
      return {x: r.left + X/W*r.width, y: r.top + Y/CT()*r.height}}, [b[0], b[1]]);
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; });   // congela el bucle
    await page.waitForTimeout(150);                                          // deja pasar el frame ya pedido
    const antes = await page.evaluate(eval(FOTO));
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: pos.x, y: pos.y}]});
    await page.waitForTimeout(60);
    const pulsado = await page.evaluate(eval(FOTO));
    const estado = await page.evaluate(() => tBtn);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await page.waitForTimeout(60);
    const despues = await page.evaluate(eval(FOTO));
    const estadoFin = await page.evaluate(() => tBtn);
    console.log('   pulsacion: pixel ' + antes + ' -> ' + pulsado + ' -> ' + despues + ' | tBtn ' + estado + ' -> ' + estadoFin);
    ok(estado == 'act', 'el boton pulsado queda marcado (tBtn)', 'tBtn=' + estado);
    ok(estadoFin === null, 'al soltar el boton se limpia el estado', 'tBtn=' + estadoFin);
    ok(pulsado < antes, 'pulsado: el disco se vuelve mas opaco', antes + ' -> ' + pulsado);
    ok(despues > pulsado, 'suelto: el disco vuelve a su opacidad normal', pulsado + ' -> ' + despues);
  }
  await ctx.close();
}

const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'hud-consola.txt'), logs.join('\n'), 'utf8');
fs.writeFileSync(path.join(OUT, 'hud-medidas.json'), JSON.stringify(resumen, null, 1), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1: 0);
