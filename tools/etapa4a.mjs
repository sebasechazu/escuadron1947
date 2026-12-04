/* tools/etapa4a.mjs
   Etapa 4a (interfaz en pixel art: HUD, titulo, menus, pausa y game over): piezas cargadas,
   0 errores de consola, capturas, rectangulos de texto sin solapes ni cortes (375 y 411 de ancho)
   y rendimiento contra la etapa 3.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/img-etapa4a.mjs
     node tools/etapa4a.mjs --url=http://localhost:5055/ --out=docs/img --antes=<dir con los js previos a la etapa 4a>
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
const ANTES = args.antes || path.join(os.tmpdir(), 'etapa4a-antes');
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

/* pagina ANTES de la etapa 4a: los js del snapshot previo (hud, sprites, input, config, menus, main)
   y sin las 4 piezas nuevas. La etapa 3 no esta commiteada, asi que no se puede usar git show HEAD. */
const paginaAntes = async (vw, vh, dpr) => {
  const c = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
  await c.addInitScript(semilla);
  await c.addInitScript(congelar);
  const p = await c.newPage();
  p.on('pageerror', e => logs.push('[antes pageerror] ' + (e && e.message)));
  await p.route('**/*', async route => {
    const rel = new URL(route.request().url()).pathname.replace(/^\//, '');
    if (/^js\/(hud|sprites|input|config|menus|main)\.js$/.test(rel)) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(ANTES, path.basename(rel)), 'utf8') });
    if (/^img\/(hud-superior|hud-inferior|emblema|panel)\.png$/.test(rel)) return route.abort();
    return route.continue();
  });
  await p.goto(URL_, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });   // por temporizador: con requestAnimationFrame congelado el sondeo por raf nunca corre
  return p;
};

/* deja el juego en un estado y lo dibuja una vez (el bucle esta congelado) */
const estado = (nombre) => {
  touchMode = true;
  window.update = () => {};
  const juego = () => {
    startLevel(0); st = 'play'; banner = null; intro = null; tally = null; finMsg = null; edgeT = 0;
    en = []; eb = []; pb = []; it = []; fx = []; boss = null; gr = []; cl = [];
    spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
    pl = { x: W / 2, y: H - 40, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    lvScore = 12400; score = 45600; hi = 50000; lives = 3; cargas = 2; pw = 3; fichas = 3; menuI = 0; menuScr = 'main';
  };
  const jefe = (k, ph, phT, phLabel) => {
    boss = makeBoss(k); boss.x = W / 2; boss.y = 92; boss.on = 1; boss.hp = boss.max * .55; boss.ph = ph; boss.phT = phT; boss.phLabel = phLabel || '';
  };
  if (nombre == 'titulo') st = 'title';
  else if (nombre == 'menu') { st = 'menu'; menuScr = 'main'; menuI = 0; }
  else if (nombre == 'opts') { st = 'menu'; menuScr = 'opts'; menuI = 0; }
  else if (nombre == 'ctrl') { st = 'menu'; menuScr = 'ctrl'; menuI = 0; }
  else if (nombre == 'pausa') { juego(); jefe('b1', 0, 0); st = 'pause'; menuScr = 'pause'; menuI = 0; }
  else if (nombre == 'over') { juego(); st = 'over'; contT = 9; }
  else if (nombre == 'juego') juego();
  else if (nombre == 'juego-b1') { juego(); jefe('b1', 0, 0); }
  else if (nombre == 'juego-b2') { juego(); jefe('b2', 0, 0); }
  else if (nombre == 'juego-b3') { juego(); jefe('b3', 0, 0); }
  else if (nombre == 'juego-b4') { juego(); jefe('b4', 0, 0); }
  else if (nombre == 'juego-b5') { juego(); jefe('b5', 0, 0); }
  else if (nombre == 'juego-fase') { juego(); jefe('b1', 1, 1, 'FASE 2'); }
  else if (nombre == 'juego-furia') { juego(); jefe('b5', 3, 1, 'FURIA FINAL'); }
  render();
  return { st, H, CT: CT() };
};

/* ================= 1. piezas cargadas ================= */
console.log('===== 1. PIEZAS CARGADAS =====');
const { page } = await nuevo(390, 844, 3);
const carga = await page.evaluate(() => {
  const esp = { emblema: [512, 192], panel: [800, 800] };
  const filas = Object.keys(esp).map(n => {
    const im = UI[n];
    return { n, ruta: RUTAS_UI[n], natural: im ? im.naturalWidth + 'x' + im.naturalHeight : 'NO CARGADA', esperado: esp[n].join('x'),
      ok: !!im && im.naturalWidth === esp[n][0] && im.naturalHeight === esp[n][1] };
  });
  const m = marcoHud('sup'), m2 = marcoHud('inf'), p = marco9(UI.panel, 184, 102, PANEL_BORDE);
  return { filas, marcos: [m.width + 'x' + m.height, m2.width + 'x' + m2.height, p.width + 'x' + p.height], cache: Object.keys(MARCOS).length };
});
console.log(md([['Pieza', 'Archivo', 'PNG (px)', 'Esperado', 'OK'], ...carga.filas.map(c => [c.n, c.ruta, c.natural, c.esperado, c.ok ? 'si' : 'NO'])]));
for (const c of carga.filas) ok(c.ok, 'cargada con su tamano: ' + c.n, c.natural);
ok(carga.marcos[0] === '256x29' && carga.marcos[1] === '256x27' && carga.marcos[2] === '736x408', 'marcos del HUD por partes y panel de 9 trozos del tamano logico pedido', carga.marcos.join(' | '));

/* ================= 2. capturas ================= */
console.log('\n===== 2. CAPTURAS =====');
for (const [suf, vw, vh, dpr] of [['', 390, 844, 3], ['-375', 375, 667, 3]]) {
  const { ctx, page: p } = await nuevo(vw, vh, dpr);
  for (const [nombre, archivo] of [['titulo', 'etapa4a-titulo'], ['menu', 'etapa4a-menu'], ['juego-b1', 'etapa4a-hud'], ['juego-b2', 'etapa4a-hud-b2'], ['pausa', 'etapa4a-pausa'], ['over', 'etapa4a-gameover']]) {
    const info = await p.evaluate(estado, nombre);
    await p.waitForTimeout(120);
    await p.locator('#g').screenshot({ path: path.join(OUT, archivo + suf + '.png') });
    console.log('   docs/img/' + archivo + suf + '.png  (' + vw + 'x' + vh + ' DPR ' + dpr + ', H=' + info.H + ', st=' + info.st + ')');
  }
  await ctx.close();
}

/* ================= 3. rectangulos de texto (375 y 411 de ancho) ================= */
console.log('\n===== 3. TEXTO: SOLAPES, CORTES Y MARCO =====');
const ESTADOS = ['titulo', 'menu', 'opts', 'ctrl', 'pausa', 'juego', 'juego-b1', 'juego-b2', 'juego-b3', 'juego-b4', 'juego-b5', 'juego-fase', 'juego-furia', 'over'];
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
  return res;
};
for (const [vw, vh] of [[375, 812], [411, 850]]) {
  const { ctx, page: p } = await nuevo(vw, vh, 2);
  const r = await p.evaluate(([estados, srcEstado, srcRevisar]) => {
    window.__estados = estados;
    window.__estado = new Function('return (' + srcEstado + ')')();
    return new Function('return (' + srcRevisar + ')')()();
  }, [ESTADOS, estado.toString(), revisar.toString()]);
  console.log(md([['Estado', 'Textos', 'Solapes', 'Cortados', 'Texto sobre marco'], ...r.map(f => [f.estado, f.n, f.solapes.join('; ') || 'ninguno', f.cortados.join('; ') || 'ninguno', f.marco.join('; ') || 'ninguno'])]));
  for (const f of r) ok(f.solapes.length === 0 && f.cortados.length === 0 && f.marco.length === 0, 'sin texto solapado, cortado ni sobre marco @' + vw + ': ' + f.estado, f.n + ' textos' + (f.solapes.length ? ' | ' + f.solapes.join('; ') : '') + (f.cortados.length ? ' | ' + f.cortados.join('; ') : '') + (f.marco.length ? ' | ' + f.marco.join('; ') : ''));
  await ctx.close();
}

/* ================= 4. rendimiento: antes (etapa 3) vs despues ================= */
console.log('\n===== 4. RENDIMIENTO (ms por frame; antes = etapa 3) =====');
const medir = (L) => {
  const oUpd = window.update;
  window.update = () => {};
  for (const p of ['down', 'ship', 'boat']) PATHS[p] = e => { e.x = e.sx; e.y = e.sy; };
  PATHS.land = e => { if (e.lx == null) e.lx = e.sx || 0; e.x = e.lx; e.y = e.sy; };
  startLevel(L); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  const pon = (t, p, x, y) => { const e = add(t, p, { sx: x, sy: y, sp: 0 }); e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9; return e; };
  const libre = (x, y0, y1, hw) => { for (let y = y0; y <= y1; y += 4) for (let d = -hw; d <= hw; d += 6) if (landAt(x + d, y)) return false; return true; };
  if (L === 2) {
    let x = 96;
    for (const [t, y, hw] of [['carrier', 150, 40], ['ship', 110, 16], ['boat', 210, 13], ['ship', 250, 16]]) {
      while (!libre(x, y - 100, y + 100, hw) && x < 240) x += 6;
      pon(t, t === 'boat' ? 'boat' : 'ship', x, y);
      x += 40;
    }
    for (let y = 40, n = 0; y < H - 40 && n < 6; y += 14) { const s = shoreAt(y); if (s > 30) { const e = add('aa', 'land', {}); e.lx = Math.max(10, s - 22); e.x = e.lx; e.y = y; e.t = 1; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9; n++; } }
    for (let i = 0; i < 10; i++) pon(i % 2 ? 'red' : 'zero', 'down', 24 + (i % 5) * 44, 40 + ((i / 5) | 0) * 40);
  } else {
    for (let i = 0; i < 16; i++) pon(i % 2 ? 'red' : 'zero', 'down', 24 + (i % 8) * 30, 40 + ((i / 8) | 0) * 44);
    for (let i = 0; i < 4; i++) pon('heavy', 'down', 40 + i * 58, 150);
  }
  const frame = () => {
    while (pb.length < 50) pb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: -340, d: 1 });
    while (eb.length < 50) eb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: 60, c: Math.random() < .5 ? 0 : 1 });
    oUpd(1 / 60);
    render();
  };
  for (let i = 0; i < 60; i++) frame();
  const N = 300, t0 = performance.now();
  for (let i = 0; i < N; i++) frame();
  const ms = (performance.now() - t0) / N;
  window.update = oUpd;
  return { ms: +ms.toFixed(3), enemigos: en.length, balas: pb.length + eb.length };
};
if (!fs.existsSync(path.join(ANTES, 'hud.js'))) {
  ok(false, 'rendimiento contra la etapa 3: falta el snapshot previo', 'pasá --antes=<dir con hud.js, sprites.js, input.js, config.js, menus.js, main.js>');
} else {
  const pA = await paginaAntes(390, 844, 3);
  for (const [L, nombre] of [[0, 'N1: 20 enemigos + 100 balas'], [2, 'N3: 20 enemigos + 100 balas (costa)']]) {
    const ms1 = await pA.evaluate(medir, L);
    const ms2 = await page.evaluate(medir, L);
    const delta = (ms2.ms / ms1.ms - 1) * 100;
    console.log('   ' + nombre + ': antes (etapa 3) ' + JSON.stringify(ms1) + ' | despues (etapa 4a) ' + JSON.stringify(ms2));
    ok(delta <= 20, 'ms por frame no empeora mas de un 20 % respecto de la etapa 3: ' + nombre, 'antes=' + ms1.ms + ' ms, despues=' + ms2.ms + ' ms, delta=' + delta.toFixed(1) + ' %');
  }
}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
fs.writeFileSync(path.join(OUT, 'etapa4a-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
