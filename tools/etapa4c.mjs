/* tools/etapa4c.mjs
   Etapa 4c (pantallas finales, ranking, poster de compartir e items en pixel art):
   piezas cargadas, 0 errores de consola, capturas 390x844 DPR 3 y rectangulos de texto sin solapes,
   cortes ni texto sobre marco (375 y 411 de ancho).
   Usa Playwright (no lo usa el juego). No modifica public/.
     npx serve public -l 5055
     node tools/etapa4c.mjs --url=http://localhost:5055/ --out=docs/img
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
  await page.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });
  return { ctx, page };
};

/* deja el juego en un estado y lo dibuja una vez (el bucle esta congelado) */
const estado = (nombre) => {
  touchMode = true;
  const juego = () => {
    kdExit(); startLevel(0); st = 'play'; banner = null; intro = null; tally = null; finMsg = null; edgeT = 0;
    en = []; eb = []; pb = []; it = []; fx = []; boss = null; gr = []; cl = [];
    spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
    pl = { x: W / 2, y: H - 40, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    lvScore = 12400; score = 45600; hi = 50000; lives = 3; cargas = 2; pw = 3; fichas = 3; menuI = 0; menuScr = 'main';
    contUsed = 1; recordNuevo = 1; finSel = 0; kanedaWin = 0; lvScores = [10000, 20000, 30000, 40000, 50000];
    rkTop = null; rkSub = 'top'; rkCargando = 0; rkAviso = ''; rkNuevo = '';
  };
  const top = () => {
    const n = ['SEBAS', 'ACE47', 'MAURO', 'NIEBL', 'CORSA', 'PILOT', 'HALCO', 'RIZOX', 'NUEVE', 'RECRU'];
    rkTop = n.map((s, i) => ({ puesto: i + 1, nombre: s, puntos: 312400 - i * 31000, kaneda: i == 0 || i == 2 ? 1 : 0 }));
  };
  if (nombre == 'final') { juego(); st = 'final'; }
  else if (nombre == 'win') { juego(); st = 'win'; }
  else if (nombre == 'kdwin') { juego(); startLevel(4); kd = { hp: 0, max: 1, t: 0, tot: 42, reason: '', over: 1, x: W / 2, y: H / 2, vx: 0, vy: 0, intro: 0, warn: 0, dash: 0 }; st = 'kdwin'; kanedaWin = 1; }
  else if (nombre == 'rank') { juego(); st = 'rank'; top(); rkNuevo = 'NUEVE|' + rkTop[8].puntos; }
  else if (nombre == 'nombre') { juego(); st = 'rank'; rkSub = 'nombre'; top(); rkInput.value = 'SEBAS'; }
  else if (nombre == 'items') {
    juego();
    it = [['P', 40], ['M', 100], ['C', 160], ['L', 216]].map(p => ({ k: p[0], x: p[1], y: 150, t: 8.5, ttl: 9, vy: 0 }));
  }
  window.update = () => {};
  render();
  if (st == 'rank') rkCampo();
  return { st, H, CT: CT(), items: it.length };
};

/* ================= 1. piezas cargadas ================= */
console.log('===== 1. PIEZAS CARGADAS =====');
const { page } = await nuevo(390, 844, 3, '?ranking=http://localhost:5055/rk');
const carga = await page.evaluate(() => {
  const esp = { 'item-m': [64, 64], 'item-c': [96, 96], 'item-l': [64, 64], panel: [800, 800] };
  return Object.keys(esp).map(n => {
    const im = UI[n] || (typeof PIEZAS != 'undefined' && PIEZAS[n]);
    return { n, natural: im ? im.naturalWidth + 'x' + im.naturalHeight : 'NO CARGADA', esperado: esp[n].join('x'), ok: !!im && im.naturalWidth === esp[n][0] && im.naturalHeight === esp[n][1] };
  }).concat([{ n: 'SPI (P/M/C/L)', natural: SPI ? Object.keys(SPI).join(',') : 'sin PNG', esperado: 'P,M,C,L', ok: !!SPI && ['P', 'M', 'C', 'L'].every(k => SPI[k]) }]);
});
console.log(md([['Pieza', 'PNG (px)', 'Esperado', 'OK'], ...carga.map(c => [c.n, c.natural, c.esperado, c.ok ? 'si' : 'NO'])]));
for (const c of carga) ok(c.ok, 'pieza cargada: ' + c.n, c.natural);

/* ================= 2. capturas ================= */
console.log('\n===== 2. CAPTURAS =====');
for (const [suf, vw, vh, dpr] of [['', 390, 844, 3], ['-375', 375, 667, 3]]) {
  const { ctx, page: p } = await nuevo(vw, vh, dpr, '?ranking=http://localhost:5055/rk');
  for (const [nombre, archivo] of [['final', 'etapa4c-final'], ['win', 'etapa4c-victoria'], ['rank', 'etapa4c-ranking'], ['nombre', 'etapa4c-nombre']]) {
    const info = await p.evaluate(estado, nombre);
    await p.waitForTimeout(120);
    await p.locator('#g').screenshot({ path: path.join(OUT, archivo + suf + '.png') });
    console.log('   docs/img/' + archivo + suf + '.png  (' + vw + 'x' + vh + ' DPR ' + dpr + ', H=' + info.H + ', st=' + info.st + ')');
  }
  await ctx.close();
}
{
  const info = await page.evaluate(estado, 'items');
  await page.waitForTimeout(120);
  const caja = await page.locator('#g').boundingBox(), esc = caja.width / 256, ht = await page.evaluate(() => HTOP);
  await page.screenshot({ path: path.join(OUT, 'etapa4c-items.png'), clip: { x: caja.x, y: caja.y + (ht + 110) * esc, width: 256 * esc, height: 90 * esc } });
  console.log('   docs/img/etapa4c-items.png  (P, M, C y L con el aro de caducidad; ' + info.items + ' items)');
}
{
  const u = await page.evaluate(() => {
    score = 12400; lvl = 2; recordNuevo = 0; st = 'final'; kanedaWin = 0;
    return shareCanvas(shareOpts()).toDataURL('image/png');
  });
  fs.writeFileSync(path.join(OUT, 'etapa4c-poster.png'), Buffer.from(u.split(',')[1], 'base64'));
  const dim = await page.evaluate(() => { const c = shareCanvas(shareOpts()); return c.width + 'x' + c.height + ' titulos=' + c.__textos.filter(t => t.b == 'titulo').length + ' puntaje=' + c.__textos.filter(t => t.b == 'puntaje').length; });
  console.log('   docs/img/etapa4c-poster.png  (' + dim + ')');
  ok(dim.startsWith('1080x1920') && /titulos=1/.test(dim) && /puntaje=1/.test(dim), 'el poster del juego es 1080x1920 con un solo titulo y un solo puntaje', dim);
}

/* ================= 3. rectangulos de texto (375 y 411) ================= */
console.log('\n===== 3. TEXTO: SOLAPES, CORTES Y MARCO =====');
const ESTADOS = ['final', 'win', 'kdwin', 'rank', 'nombre'];
const revisar = () => {
  const o = window.tx, oP = window.panelArte, rec = [], pan = [], B = PANEL_BORDE;   // B: marco interior real de panel.png
  window.panelArte = function (X, Y, w, h) { oP(X, Y, w, h); pan.push({ X, Y: Y + x.getTransform().f / QS, w, h }); };
  window.tx = function (s, X, Y, col, sz = 8, al = 'center') {
    o(s, X, Y, col, sz, al);
    const w = x.measureText(s).width, oy = x.getTransform().f / QS;
    rec.push({ s, x: al == 'center' ? X - w / 2 : al == 'right' ? X - w : X, y: Y + oy - sz * .8, w, h: sz * .95 });
  };
  /* 2 px de aire en los pozos del HUD (m por defecto) y 4 px contra el marco interior de los paneles */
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
      const f = franja(a), oy = f === HUDP.inf ? HTOP + H : 0;
      if (f && !f.pozos.some(p => dentro(a, p[0], p[1], f.y0 + oy, f.y1 + oy))) marco.push('"' + a.s + '" sobre metal del HUD ' + caja);
      for (const p of pan) {              // paneles en 9 partes: el marco interior real de panel.png (PANEL_BORDE)
        if (a.x < p.X + p.w && p.X < a.x + a.w && a.y < p.Y + p.h && p.Y < a.y + a.h && !dentro(a, p.X + B.izq, p.X + p.w - B.der, p.Y + B.sup, p.Y + p.h - B.inf, 4)) marco.push('"' + a.s + '" sobre el borde de un panel ' + caja);
      }
      for (let j = i + 1; j < rec.length; j++) {
        const b = rec[j];
        if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) solapes.push('"' + a.s + '" x "' + b.s + '"');
      }
    }
    const campo = e == 'nombre' && pan.length ? dentro({ x: RK_CAMPO.x, y: RK_CAMPO.y + HTOP, w: RK_CAMPO.w, h: RK_CAMPO.h }, pan[0].X + B.izq, pan[0].X + pan[0].w - B.der, pan[0].Y + B.sup, pan[0].Y + pan[0].h - B.inf, 4) : null;   // el <input> #rkn no pasa por tx()
    res.push({ estado: e, n: rec.length, filas: rec.filter(r => /^\d+$/.test(r.s)).length, solapes, cortados, marco, campo });
  }
  window.tx = o; window.panelArte = oP;
  return { res };
};
for (const [vw, vh] of [[375, 812], [411, 850]]) {
  const { ctx, page: p } = await nuevo(vw, vh, 2, '?ranking=http://localhost:5055/rk');
  const r = await p.evaluate(([estados, srcEstado, srcRevisar]) => {
    window.__estados = estados;
    window.__estado = new Function('return (' + srcEstado + ')')();
    return new Function('return (' + srcRevisar + ')')()();
  }, [ESTADOS, estado.toString(), revisar.toString()]);
  console.log(md([['Estado', 'Textos', 'Solapes', 'Cortados', 'Texto sobre marco'], ...r.res.map(f => [f.estado, f.n, f.solapes.join('; ') || 'ninguno', f.cortados.join('; ') || 'ninguno', f.marco.join('; ') || 'ninguno'])]));
  for (const f of r.res) ok(f.solapes.length === 0 && f.cortados.length === 0 && f.marco.length === 0, 'sin texto solapado, cortado ni sobre marco @' + vw + ': ' + f.estado, f.n + ' textos' + (f.solapes.length ? ' | ' + f.solapes.join('; ') : '') + (f.cortados.length ? ' | ' + f.cortados.join('; ') : '') + (f.marco.length ? ' | ' + f.marco.join('; ') : ''));
  const nombre = r.res.find(f => f.estado == 'nombre');
  ok(nombre && nombre.campo === true, 'el campo del nombre (#rkn) no toca el marco del panel @' + vw);
  const tabla = r.res.find(f => f.estado == 'rank');
  ok(tabla && tabla.filas >= 10, 'la tabla del ranking muestra las 10 filas @' + vw, tabla ? tabla.filas + ' numeros de puesto' : 'sin tabla');
  await ctx.close();
}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
fs.writeFileSync(path.join(OUT, 'etapa4c-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
