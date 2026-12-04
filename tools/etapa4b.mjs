/* tools/etapa4b.mjs
   Etapa 4b (presentaciones de jefes y Kaneda en pixel art): retratos cargados, 0 errores de consola,
   capturas, rectangulos de texto sin solapes ni cortes (375 y 411 de ancho) y duracion de las
   presentaciones antes/despues.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/img-etapa4b.mjs
     node tools/etapa4b.mjs --url=http://localhost:5055/ --out=docs/img --antes=<dir con intro.js y kaneda.js previos>
*/
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5055/';
const OUT = args.out || 'docs/img';
const ANTES = args.antes || path.join(os.tmpdir(), 'etapa4b-antes');
fs.mkdirSync(OUT, { recursive: true });

const logs = [], fallos = [];
const ok = (cond, txt, extra) => {
  const l = (cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : '');
  console.log(l);
  logs.push(l);
  if (!cond) fallos.push(txt);
  return cond;
};
const md = rows => {
  let s = '| ' + rows[0].join(' | ') + ' |\n|' + rows[0].map(() => '---').join('|') + '|\n';
  for (const r of rows.slice(1)) s += '| ' + r.join(' | ') + ' |\n';
  return s;
};
const semilla = () => {
  window.__rs = 1;
  Math.random = () => {
    let t = window.__rs += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
const congelar = () => { window.requestAnimationFrame = () => 0; };
const browser = await chromium.launch();
const nuevo = async (vw, vh, dpr, query = '') => {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
  await ctx.addInitScript(semilla);
  await ctx.addInitScript(congelar);
  const page = await ctx.newPage();
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.goto(URL_ + query, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });   // por temporizador: con requestAnimationFrame congelado el sondeo por raf nunca corre
  return { ctx, page };
};

/* deja el juego en un estado y lo dibuja una vez (el bucle esta congelado) */
const estado = (nombre) => {
  touchMode = true;
  const upd = window.__upd || (window.__upd = window.update);   // el update real: los estados siguientes lo dejan congelado
  const juego = () => {
    kdExit();
    startLevel(0); st = 'play'; banner = null; intro = null; tally = null; finMsg = null; edgeT = 0;
    en = []; eb = []; pb = []; it = []; fx = []; boss = null; gr = []; cl = [];
    spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
    pl = { x: W / 2, y: H - 40, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    lvScore = 12400; score = 45600; hi = 50000; lives = 3; cargas = 2; pw = 3; fichas = 3; menuI = 0; menuScr = 'main';
  };
  if (/^b\d$/.test(nombre)) { juego(); intro = { k: nombre, ph: 'show', t: INTRO_SHOW, fast: 0 }; }
  else if (nombre == 'kaneda') { kdExit(); kdPractice(); window.requestAnimationFrame = () => 0; intro = { k: 'kaneda', ph: 'show', t: 5.9, fast: 0 }; }
  else if (nombre == 'duelo') { kdExit(); kdPractice(); window.requestAnimationFrame = () => 0; for (let i = 0; i < 420; i++) upd(1 / 60); kd.hp = kd.max * .55; kd.t = 73; }   // 7 s: pasa la presentacion
  window.update = () => {};
  render();
  return { st, H, CT: CT(), kd: !!kd, k: intro ? intro.k : '' };
};

/* ================= 1. retratos cargados ================= */
console.log('===== 1. RETRATOS CARGADOS =====');
const { page } = await nuevo(390, 844, 3);
const carga = await page.evaluate(() => {
  const esp = { 'retrato-b1': [224, 224], 'retrato-b2': [224, 224], 'retrato-b3': [224, 224], 'retrato-b4': [224, 224], 'retrato-b5': [224, 224], 'retrato-kaneda': [448, 448] };
  const filas = Object.keys(esp).map(n => {
    const im = UI[n];
    return { n, ruta: RUTAS_UI[n], natural: im ? im.naturalWidth + 'x' + im.naturalHeight : 'NO CARGADA', esperado: esp[n].join('x'), logico: im ? (im.naturalWidth / 4) + 'x' + (im.naturalHeight / 4) : '-', ok: !!im && im.naturalWidth === esp[n][0] && im.naturalHeight === esp[n][1] };
  });
  const R = kanRetratos();
  return { filas, kan: { w: R.base.width, h: R.base.height, png: R.base !== KAN_PORT, sil: R.sil.width + 'x' + R.sil.height, red: R.red.width + 'x' + R.red.height } };
});
console.log(md([['Pieza', 'Archivo', 'PNG (px)', 'Esperado', 'Logico', 'OK'], ...carga.filas.map(c => [c.n, c.ruta, c.natural, c.esperado, c.logico, c.ok ? 'si' : 'NO'])]));
for (const c of carga.filas) ok(c.ok, 'retrato cargado con su tamano: ' + c.n, c.natural + ' = ' + c.logico + ' logicos');
ok(carga.kan.png && carga.kan.w === 448, 'la presentacion de Kaneda usa el retrato PNG (silueta y luz roja incluidas)', JSON.stringify(carga.kan));

/* ================= 2. capturas ================= */
console.log('\n===== 2. CAPTURAS =====');
const caja = await page.locator('#g').boundingBox();
const esc = caja.width / 256;                          // px CSS por px logico
const ht = await page.evaluate(() => HTOP);            // alto de la franja superior (el panel vive en el area de juego)
const recorte = { x: caja.x, y: caja.y + (ht + 34) * esc, width: 256 * esc, height: 156 * esc };   // el panel y su entorno
const bufs = [];
for (const k of ['b1', 'b2', 'b3', 'b4', 'b5']) {
  const info = await page.evaluate(estado, k);
  await page.waitForTimeout(120);
  bufs.push((await page.screenshot({ clip: recorte })).toString('base64'));
  console.log('   recuadro ' + k + ' (H=' + info.H + ', st=' + info.st + ')');
}
const hoja = await browser.newPage({ viewport: { width: 2620, height: 400 }, deviceScaleFactor: 1 });
await hoja.setContent('<body style="margin:0;background:#05060f;display:flex;gap:10px;padding:10px">' + bufs.map(b => '<img style="width:510px" src="data:image/png;base64,' + b + '">').join('') + '</body>');
await hoja.screenshot({ path: path.join(OUT, 'etapa4b-presentaciones.png'), fullPage: true });
await hoja.close();
console.log('   docs/img/etapa4b-presentaciones.png  (390x844 DPR 3, los 5 jefes, uno por recuadro)');
for (const [nombre, archivo] of [['kaneda', 'etapa4b-kaneda'], ['duelo', 'etapa4b-duelo']]) {
  const info = await page.evaluate(estado, nombre);
  await page.waitForTimeout(120);
  await page.locator('#g').screenshot({ path: path.join(OUT, archivo + '.png') });
  console.log('   docs/img/' + archivo + '.png  (390x844 DPR 3, H=' + info.H + ', st=' + info.st + ')');
}
{
  const { ctx, page: p } = await nuevo(375, 667, 3);
  const info = await p.evaluate(estado, 'b5');
  await p.waitForTimeout(120);
  await p.locator('#g').screenshot({ path: path.join(OUT, 'etapa4b-presentacion-375.png') });
  console.log('   docs/img/etapa4b-presentacion-375.png  (375x667 DPR 3, H=' + info.H + ', jefe b5: la descripcion mas larga)');
  await ctx.close();
}

/* ================= 3. rectangulos de texto (375 y 411 de ancho) ================= */
console.log('\n===== 3. TEXTO: SOLAPES, CORTES Y MARCO =====');
const ESTADOS = ['b1', 'b2', 'b3', 'b4', 'b5', 'kaneda', 'duelo'];
const revisar = () => {
  const o = window.tx, oP = window.panelArte, rec = [], pan = [], B = PANEL_BORDE;   // B: marco interior real de panel.png
  window.panelArte = function (X, Y, w, h) { oP(X, Y, w, h); pan.push({ X, Y: Y + x.getTransform().f / QS, w, h }); };   // en coordenadas del lienzo
  window.tx = function (s, X, Y, col, sz = 8, al = 'center') {
    o(s, X, Y, col, sz, al);
    const w = x.measureText(s).width, oy = x.getTransform().f / QS;
    rec.push({ s, x: al == 'center' ? X - w / 2 : al == 'right' ? X - w : X, y: Y + oy - sz * .8, w, h: sz * .95 });
  };
  /* texto contra marco: 2 px logicos de aire en los pozos del HUD (estan hechos con 2 px por lado)
     y 4 px contra el marco interior de los paneles (m = 4 solo para panelArte / PANEL_BORDE) */
  const dentro = (r, x0, x1, y0, y1, m = 2) => r.x >= x0 + m && r.x + r.w <= x1 - m && r.y >= y0 + m && r.y + r.h <= y1 - m;
  const franja = r => r.y + r.h <= HTOP ? HUDP.sup : r.y >= HTOP + H ? HUDP.inf : null;
  const res = [];
  for (const e of window.__estados) {
    rec.length = 0; pan.length = 0;
    window.__estado(e);
    const solapes = [], cortados = [], marco = [];
    for (let i = 0; i < rec.length; i++) {
      const a = rec[i], caja = a.s + ' [' + [a.x, a.y, a.w, a.h].map(v => +v.toFixed(1)).join(',') + ']';
      if (a.x < 0 || a.x + a.w > W || a.y < 0 || a.y + a.h > CT()) cortados.push(caja);
      const f = franja(a), oy = f === HUDP.inf ? HTOP + H : 0;      // la franja inferior arranca en HTOP+H
      if (f && !f.pozos.some(p => dentro(a, p[0], p[1], f.y0 + oy, f.y1 + oy))) marco.push('"' + a.s + '" sobre metal del HUD ' + caja);
      for (const p of pan) {              // paneles en 9 partes: el marco interior real de panel.png (PANEL_BORDE)
        if (a.x < p.X + p.w && p.X < a.x + a.w && a.y < p.Y + p.h && p.Y < a.y + a.h && !dentro(a, p.X + B.izq, p.X + p.w - B.der, p.Y + B.sup, p.Y + p.h - B.inf, 4)) marco.push('"' + a.s + '" sobre el borde de un panel ' + caja);
      }
      for (let j = i + 1; j < rec.length; j++) {
        const b = rec[j];
        if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) solapes.push('"' + a.s + '" x "' + b.s + '"');
      }
    }
    res.push({ estado: e, n: rec.length, solapes, cortados, marco });
  }
  window.tx = o; window.panelArte = oP;
  /* tinta real del reloj de 16 px del duelo (base 20): no puede tocar el marco de arriba (pozo desde y = 1) ni la barra de vida (y = 22) */
  x.font = '16px "Press Start 2P",monospace';
  const m = x.measureText('90');
  return { res, reloj: { asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent } };
};
for (const [vw, vh] of [[375, 812], [411, 850]]) {
  const { ctx, page: p } = await nuevo(vw, vh, 2, '?kaneda');   // con ?kaneda el duelo muestra PRACTICA (el texto mas ancho del pozo derecho)
  const r = await p.evaluate(([estados, srcEstado, srcRevisar]) => {
    window.__estados = estados;
    window.__estado = new Function('return (' + srcEstado + ')')();
    return new Function('return (' + srcRevisar + ')')()();
  }, [ESTADOS, estado.toString(), revisar.toString()]);
  console.log(md([['Estado', 'Textos', 'Solapes', 'Cortados', 'Texto sobre marco'], ...r.res.map(f => [f.estado, f.n, f.solapes.join('; ') || 'ninguno', f.cortados.join('; ') || 'ninguno', f.marco.join('; ') || 'ninguno'])]));
  for (const f of r.res) ok(f.solapes.length === 0 && f.cortados.length === 0 && f.marco.length === 0, 'sin texto solapado, cortado ni sobre marco @' + vw + ': ' + f.estado, f.n + ' textos' + (f.solapes.length ? ' | ' + f.solapes.join('; ') : '') + (f.cortados.length ? ' | ' + f.cortados.join('; ') : '') + (f.marco.length ? ' | ' + f.marco.join('; ') : ''));
  ok(20 - r.reloj.asc >= 3 && 20 + r.reloj.desc <= 21, 'el reloj de 16 px del duelo no toca el marco ni la barra de vida @' + vw, 'tinta de y=' + (20 - r.reloj.asc).toFixed(1) + ' a ' + (20 + r.reloj.desc).toFixed(1) + ' (pozo 1-27, barra desde 22)');
  await ctx.close();
}

/* ================= 4. duracion de las presentaciones: antes vs despues ================= */
console.log('\n===== 4. DURACION DE LAS PRESENTACIONES (reloj del juego, dt = 1/60 s) =====');
const medir = () => {
  window.requestAnimationFrame = () => 0;
  const upd = window.__upd || (window.__upd = window.update);   // el update real (los estados de captura lo dejan congelado)
  const jefe = (L, fast) => {
    kdExit(); startLevel(L); st = 'play'; banner = null; en = []; eb = []; pb = []; it = []; fx = []; boss = null; spawnT = 9999; pIdx = 9; lives = 9;
    pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    intro = { k: LV[L].boss, ph: 'show', t: 0, fast };
    let n = 0;
    while (intro && n < 3000) { upd(1 / 60); n++; }
    return +(n / 60).toFixed(3);
  };
  const secreto = () => {
    kdExit(); kdPractice(); window.requestAnimationFrame = () => 0;
    let n = 0;
    while (intro && n < 3000) { upd(1 / 60); n++; }
    return +(n / 60).toFixed(3);
  };
  return { 'cartel b1 (N1)': jefe(0, 0), 'cartel b1 repetido (ficha)': jefe(0, 1), 'cartel b5 (N5)': jefe(4, 0), 'presentacion de Kaneda': secreto() };
};
if (!fs.existsSync(path.join(ANTES, 'intro.js')) || !fs.existsSync(path.join(ANTES, 'kaneda.js'))) {
  ok(false, 'duracion antes/despues: falta el snapshot previo', 'pasá --antes=<dir con intro.js y kaneda.js previos a la etapa 4b>');
} else {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await c.addInitScript(semilla);
  await c.addInitScript(congelar);
  const pA = await c.newPage();
  pA.on('pageerror', e => logs.push('[antes pageerror] ' + (e && e.message)));
  await pA.route('**/*', async route => {
    const rel = new URL(route.request().url()).pathname.replace(/^\//, '');
    if (/^js\/(intro|kaneda)\.js$/.test(rel)) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(ANTES, path.basename(rel)), 'utf8') });
    if (/^img\/retrato-.*\.png$/.test(rel)) return route.abort();
    return route.continue();
  });
  await pA.goto(URL_, { waitUntil: 'load' });
  await pA.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });   // por temporizador: con requestAnimationFrame congelado el sondeo por raf nunca corre
  const a = await pA.evaluate(medir), b = await page.evaluate(medir);
  console.log(md([['Presentacion', 'Antes (s)', 'Despues (s)'], ...Object.keys(b).map(k => [k, a[k], b[k]])]));
  for (const k of Object.keys(b)) ok(Math.abs(a[k] - b[k]) < 0.02, 'misma duracion que antes: ' + k, 'antes=' + a[k] + ' s, despues=' + b[k] + ' s');
  await c.close();
}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
fs.writeFileSync(path.join(OUT, 'etapa4b-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
