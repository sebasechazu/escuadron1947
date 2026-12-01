/* tools/explosion.mjs
   Explosion del jugador: sin recuadro oscuro de fondo (C6).
   1) test de sprite: los frames EXP no pueden ser un cuadrado opaco
   2) test en pantalla: las esquinas de la caja de la explosion no cambian
      al quitar los frames de explosion (mismo fondo, misma escena)
   3) capturas ampliadas (x4) con DPR 2.6 y 2.75 sobre mar y sobre costa

   Uso:
     npx serve public -l 5055
     node tools/explosion.mjs --url=http://localhost:5055/ --out=docs/img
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
const COMBOS = [{nivel: 0, nombre: 'mar', dpr: 2.6}, {nivel: 0, nombre: 'mar', dpr: 2.75},
  {nivel: 2, nombre: 'costa', dpr: 2.6}, {nivel: 2, nombre: 'costa', dpr: 2.75}];

/* ---------- 1) test de sprite: nada de recuadro ---------- */
console.log('===== SPRITE EXP (sin recuadro) =====');
{
  const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2});
  const page = await ctx.newPage();
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.goto(URL_, {waitUntil: 'load'});
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => EXP.map((c, i) => {
    const g = c.hd.getContext('2d'), w = c.hd.width, h = c.hd.height;
    const d = g.getImageData(0, 0, w, h).data;
    let op = 0;
    for(let j = 0; j < h; j++)for(let k = 0; k < w; k++)if(d[(j*w+k)*4+3] > 8)op++;
    const corner = (k, j) => d[(j*w+k)*4+3];
    return {i, w, h, opaco: +(op/(w*h)).toFixed(3),
      esquinas: [corner(0, 0), corner(w-1, 0), corner(0, h-1), corner(w-1, h-1)]}}));
  console.log(JSON.stringify(r));
  for(const f of r) {
    ok(f.esquinas.every(a => a === 0), 'frame EXP[' + f.i + ']: las 4 esquinas son transparentes (sin marco)',
      'alfa=' + f.esquinas.join('/'));
    ok(f.opaco < .6, 'frame EXP[' + f.i + ']: no es un cuadrado opaco', 'opaco=' + f.opaco)}
  await ctx.close()}

/* ---------- 2 y 3) en pantalla, con DPR fraccionario ---------- */
for(const C of COMBOS) {
  console.log('\n===== NIVEL ' + (C.nivel+1) + ' (' + C.nombre + ') DPR ' + C.dpr + ' =====');
  const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: C.dpr, isMobile: true, hasTouch: true});
  const page = await ctx.newPage();
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.goto(URL_, {waitUntil: 'load'});
  await page.waitForTimeout(800);
  await page.evaluate((n) => {
    lvl = n;
    startLevel(n);
    st = 'play';
    banner = null;
    en = []; eb = []; pb = []; it = []; boss = null; fx = [];
    pl = {x: W/2, y: H-120, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
    lives = 3;
    pl.inv = 0;
    die();
  }, C.nivel);
  const r = await page.evaluate(async () => {
    const Q = cv.width/W;
    const cx = Math.round(pl.x*Q), cy = Math.round(pl.y*Q);
    const R = Math.round(56*Q);
    const x0 = Math.max(0, cx-R), y0 = Math.max(0, cy-R);
    const w = Math.min(cv.width-x0, R*2), h = Math.min(cv.height-y0, R*2);
    const frames = [], hojas = [];
    for(let f = 0; f < 31; f++) {
      await new Promise(r => setTimeout(r, 50));
      shake = 0;                 // la sacudida es aleatoria: sin esto las dos capturas no coinciden
      render();
      const con = x.getImageData(x0, y0, w, h).data;
      const save = fx;
      fx = fx.filter(e => e.k != 'fb');
      render();
      const sin = x.getImageData(x0, y0, w, h).data;
      fx = save;
      let peor = 0, cajas = 0;
      for(const e of fx) {
        if(e.k != 'fb' || e.t < 0)continue;
        const u = e.t/e.m, s = 22*(e.r/9)*(.55+u*.75);
        const ex = Math.round(e.x*Q - s*Q/2), ey = Math.round(e.y*Q - s*Q/2), es = Math.round(s*Q);
        for(const [cx2, cy2] of [[ex+1, ey+1], [ex+es-2, ey+1], [ex+1, ey+es-2], [ex+es-2, ey+es-2]]) {
          if(cx2 < x0 || cy2 < y0 || cx2 >= x0+w || cy2 >= y0+h)continue;
          const o = ((cy2-y0)*w + (cx2-x0))*4;
          peor = Math.max(peor, Math.abs(con[o]-sin[o]), Math.abs(con[o+1]-sin[o+1]), Math.abs(con[o+2]-sin[o+2]));
          cajas++}
      }
      frames.push({f, cajas, peor});
      hojas.push(con.slice(0))}
    // hoja ampliada x4 (recorte de 56 px logicos)
    const fw = 56*Q, fh = 56*Q, cols = 6, filas = Math.ceil(hojas.length/cols);
    const sh = document.createElement('canvas');
    sh.width = cols*fw;
    sh.height = filas*fh;
    const sg = sh.getContext('2d');
    sg.imageSmoothingEnabled = false;
    hojas.forEach((d, i) => {
      const tmp = document.createElement('canvas');
      tmp.width = w;
      tmp.height = h;
      tmp.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d), w, h), 0, 0);
      sg.drawImage(tmp, 0, 0, w, h, (i%cols)*fw + (fw-w)/2, Math.floor(i/cols)*fh + (fh-h)/2, fw, fh)});
    return {frames, hoja: sh.toDataURL('image/png'), Q, x0, y0, w, h}});
  const peor = r.frames.reduce((a, b) => b.peor > a.peor ? b : a);
  console.log('   Q=' + r.Q + ' | caja de pixeles ' + r.w + 'x' + r.h + ' | peor diferencia en las esquinas: ' + peor.peor);
  ok(r.frames.every(f => f.cajas > 0 || f.peor === 0), 'todas las explosiones tienen caja de sprite');
  ok(peor.peor <= 2, 'las esquinas de la caja de la explosion no tienen recuadro (mar y costa, DPR ' + C.dpr + ')',
    'peor diferencia=' + peor.peor);
  fs.writeFileSync(path.join(OUT, 'explosion-' + C.nombre + '-dpr' + String(C.dpr).replace('.', '_') + '.png'),
    Buffer.from(r.hoja.split(',')[1], 'base64'));
  await ctx.close()}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'explosion-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
