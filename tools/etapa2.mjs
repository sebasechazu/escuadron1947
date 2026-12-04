/* tools/etapa2.mjs
   Etapa 2 (barcos, portaaviones, torretas, jefes 2-5 y dano en pixel art): piezas cargadas y
   tamanos logicos, jefes dentro de pantalla, choques por mascara, rutas de los barcos
   (grilla de tierra/costa y rutas antes vs despues), capturas y rendimiento.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/etapa2.mjs --url=http://localhost:5055/ --out=docs/img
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
const semilla = () => {                      // RNG con semilla: escenas reproducibles
  window.__rs = 1;
  Math.random = () => {
    let t = window.__rs += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};

/* el bucle del juego (requestAnimationFrame) no corre nunca: la simulacion la maneja el test con dt fijo,
   asi dos corridas dan exactamente lo mismo */
const congelar = () => { window.requestAnimationFrame = () => 0; };

const browser = await chromium.launch();
const nuevo = async (query = '') => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(semilla);
  await ctx.addInitScript(congelar);
  const page = await ctx.newPage();
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.goto(URL_ + query, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });   // por temporizador: con requestAnimationFrame congelado el sondeo por raf nunca corre
  return { ctx, page };
};

/* ================= 1. piezas cargadas y tamanos logicos ================= */
console.log('===== 1. PIEZAS CARGADAS Y TAMANOS LOGICOS =====');
const { ctx, page } = await nuevo();
const carga = await page.evaluate(() => {
  const tam = c => { const s = c.hd || c, k = s.sc || (s.h2 ? 2 : 1); return [s.width / k, s.height / k]; };
  const filas = [
    ['Jugador P-38', 'img/jugador.png', PF[3], [28, 26]],
    ['Zero', 'img/zero.png', ET.zero.spr, [21, 18]],
    ['Zero rojo', 'img/zero-rojo.png', ET.red.spr, [21, 18]],
    ['Zero nocturno', 'img/zero-nocturno.png', ET.night.spr, [21, 18]],
    ['MED', 'img/med.png', ET.heavy.spr, [36, 30]],
    ['Destructor', 'img/destructor.png', ET.ship.spr, [30, 80]],
    ['Barco', 'img/barco.png', ET.boat.spr, [24, 54]],
    ['Portaaviones', 'img/portaaviones.png', ET.carrier.spr, [76, 196]],
    ['Torreta', 'img/torreta.png', ET.aa.spr, [22, 22]],
    ['Jefe 1', 'img/jefe.png', BSPR.b1, [150, 110]],
    ['Jefe 2', 'img/jefe-b2.png', BSPR.b2, [198, 140]],
    ['Jefe 3', 'img/jefe-b3.png', BSPR.b3, [216, 143]],
    ['Jefe 4', 'img/jefe-b4.png', BSPR.b4, [232, 118]],
    ['Jefe 5', 'img/jefe-b5.png', BSPR.b5, [240, 132]],
    ['Bala del jugador', 'img/bala-jugador.png', SPB, [3, 9]],
    ['Bala enemiga', 'img/bala-enemiga.png', SPE && SPE[0], [6, 6]],
    ['Bala de jefe', 'img/bala-jefe.png', SPE && SPE[1], [6, 6]],
    ['Explosion chica (cuadro)', 'img/explosion-chica.png', EXPX && EXPX.c[0], [24, 24]],
    ['Explosion grande (cuadro)', 'img/explosion-grande.png', EXPX && EXPX.g[0], [38, 38]],
    ['Item', 'img/item.png', SPI && SPI.P, [16, 16]]];      // etapa 4c: SPI paso a ser un mapa por item (P, M, C y L)
  return filas.map(([nombre, ruta, spr, esp]) => {
    const n = ruta.slice(4, -4), im = PIEZAS[n];
    const med = spr ? tam(spr) : [0, 0];
    return { nombre, ruta, natural: im ? im.naturalWidth + 'x' + im.naturalHeight : 'NO CARGADA',
      medido: med[0] + 'x' + med[1], esperado: esp[0] + 'x' + esp[1], ok: !!im && im.naturalWidth > 0 && med[0] === esp[0] && med[1] === esp[1] };
  });
});
console.log(md([['Pieza', 'Archivo', 'PNG (px)', 'Logico medido', 'Logico TAMANOS.md', 'OK'], ...carga.map(c => [c.nombre, c.ruta, c.natural, c.medido, c.esperado, c.ok ? 'si' : 'NO'])]));
for (const c of carga) ok(c.ok, 'cargada y con el tamano logico de TAMANOS.md: ' + c.nombre, c.natural + ' -> ' + c.medido);

/* ================= 1b. ALFA DE LAS PIEZAS: ninguna con fondo opaco ================= */
console.log('\n===== 1b. ALFA DE LAS PIEZAS (esquinas y anillo del borde) =====');
const alfa = await page.evaluate(() => {
  const out = [];
  for (const n of Object.keys(PIEZAS)) {
    const im = PIEZAS[n], c = document.createElement('canvas');
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(im, 0, 0);
    const w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, anillo = [];
    for (let x = 0; x < w; x++) anillo.push(x);
    for (let y = 1; y < h; y++) anillo.push(y*w+w-1);
    for (let x = w-2; x >= 0; x--) anillo.push((h-1)*w+x);
    for (let y = h-2; y > 0; y--) anillo.push(y*w);
    let op = 0, run = 0, maxRun = 0, esq = 0, semi = 0, opacos = 0;
    for (const p of anillo) { if (d[p*4+3] > 0) { op++; run++; if (run > maxRun) maxRun = run; } else run = 0; }
    for (const [x, y] of [[0, 0], [w-1, 0], [0, h-1], [w-1, h-1]]) if (d[(y*w+x)*4+3] > 0) esq++;
    for (let p = 0; p < w*h; p++) { const a = d[p*4+3]; if (a > 0) opacos++; if (a > 0 && a < 255) semi++; }
    out.push({ n, w, h, esq, anillo: +(op/anillo.length*100).toFixed(1), run: maxRun, semi, opaco: +(opacos/(w*h)*100).toFixed(1) });
  }
  return out;
});
console.log(md([['Pieza', 'PNG (px)', 'Esquinas opacas', 'Anillo opaco %', 'Corrida opaca mas larga (px)', 'Alfa semitransparente', 'Opaco %'], ...alfa.map(a => [a.n + '.png', a.w + 'x' + a.h, a.esq, a.anillo, a.run, a.semi, a.opaco])]));
for (const a of alfa) ok(a.esq === 0 && a.run < 100 && a.semi === 0, 'sin fondo opaco ni halo: ' + a.n + '.png', 'esquinas=' + a.esq + ' anillo=' + a.anillo + ' % corrida=' + a.run + ' px semi=' + a.semi);

/* juego real: nivel 1 con bot y los 5 jefes, sin excepciones */
const juego = await page.evaluate(() => {
  const oUpd = window.update;
  window.update = () => {};
  startLevel(0); st = 'play'; pw = pcap();
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  K.KeyZ = 1;
  let errores = 0;
  try { for (let i = 0; i < 60 * 15; i++) oUpd(1 / 60); } catch (e) { errores++; window.__err = String(e); }
  K.KeyZ = 0;
  const jefes = [];
  for (let L = 0; L < 5; L++) {
    startLevel(L); st = 'play'; intro = null; banner = null; en = []; eb = []; pb = []; it = []; fx = [];
    boss = makeBoss(LV[L].boss); boss.on = 1; boss.y = boss.ty;
    K.KeyZ = 1;
    try { for (let i = 0; i < 60 * 10; i++) { boss.hp = Math.max(boss.hp, 40); oUpd(1 / 60); } } catch (e) { errores++; window.__err = String(e); }
    K.KeyZ = 0;
    jefes.push({ k: boss.k, w: boss.w, h: boss.h, fases: boss.spr.dmg.length, eng: (boss.eng || []).length });
  }
  window.update = oUpd;
  return { errores, err: window.__err || '', jefes };
});
ok(juego.errores === 0, 'nivel 1 (15 s de bot) + los 5 jefes (10 s cada uno) sin excepciones', JSON.stringify(juego));

/* ================= 2. los 5 jefes dentro de pantalla ================= */
console.log('\n===== 2. JEFES DENTRO DE PANTALLA (bbox de la mascara) =====');
const jefes = await page.evaluate(() => {
  const out = {};
  for (const k of ['b1', 'b2', 'b3', 'b4', 'b5']) {
    const spr = BSPR[k], m = spr.m, C = BOSS[k], kk = spr.sc || (spr.h2 ? 2 : 1);
    let x0 = m.w, x1 = -1, y0 = m.h, y1 = -1;
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (m.b[j * m.w + i]) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    const amp = Math.max(8, W / 2 - spr.width / kk / 2 - 4) * C.amp;
    const xMin = W / 2 - amp + (x0 - m.hw), xMax = W / 2 + amp + (x1 + 1 - m.hw);
    const yTop = C.ty + (y0 - m.hh), yBot = C.ty + (y1 + 1 - m.hh);
    out[k] = { nombre: BN[k], logico: [spr.width / kk, spr.height / kk], bbox: [x1 - x0 + 1, y1 - y0 + 1], amp: +amp.toFixed(1),
      xMin: +xMin.toFixed(1), xMax: +xMax.toFixed(1), yTop: +yTop.toFixed(1), yBot: +yBot.toFixed(1),
      ok: xMin >= 0 && xMax <= W && yTop >= 0 && yBot <= H };
  }
  return out;
});
console.log(md([['Jefe', 'Logico', 'bbox mascara', 'amp x', 'x min', 'x max', 'y top', 'y bot', 'Dentro'], ...Object.values(jefes).map(j => [j.nombre, j.logico.join('x'), j.bbox.join('x'), j.amp, j.xMin, j.xMax, j.yTop, j.yBot, j.ok ? 'si' : 'NO'])]));
for (const j of Object.values(jefes)) ok(j.ok, j.nombre + ' dentro de la pantalla (256 de ancho)', 'x ' + j.xMin + '..' + j.xMax + '  y ' + j.yTop + '..' + j.yBot);

/* ================= 3. choques por mascara ================= */
console.log('\n===== 3. CHOQUES: 1 logico fuera / 1 logico dentro (bala del jugador) =====');
const choques = await page.evaluate(() => {
  const base = () => {
    startLevel(0); st = 'play'; banner = null; intro = null;
    en = []; eb = []; pb = []; it = []; fx = []; boss = null;
    spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
    pl = { x: W / 2, y: H - 60, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    lives = 9;
  };
  const borde = (A, B, bx, by) => {
    let maxX = -1, fila = -1;
    for (let j = 0; j < B.h; j++) for (let i = 0; i < B.w; i++) if (B.b[j * B.w + i] && i > maxX) { maxX = i; fila = j; }
    let minX = 99, filaA = -1;
    for (let j = 0; j < A.h; j++) for (let i = 0; i < A.w; i++) if (A.b[j * A.w + i] && i < minX) { minX = i; filaA = j; }
    const derB = bx + (maxX + 1 - B.hw), izqA = minX - A.hw;
    const y = by + (fila + .5 - B.hh) - (filaA + .5 - A.hh);
    return { dentro: [derB - 1 - izqA, y], fuera: [derB + 1 - izqA, y], derB: +derB.toFixed(2) };
  };
  const out = {};
  const dy = 340 / 60;
  const tiro = (e, x, y) => { e.hp = 1e9; pb = [{ x, y: y + dy, vx: 0, vy: -340, d: 1 }]; update(1 / 60); return { pega: pb.length === 0, dano: 1e9 - e.hp }; };
  /* a) enemigos de mar y torreta */
  for (const [tipo, p, x, y] of [['ship', 'ship', 128, 120], ['carrier', 'ship', 128, 150], ['aa', 'land', 128, 120]]) {
    base();
    PATHS[p] = e => { e.x = e.sx; e.y = e.sy; };
    const e = add(tipo, p, { sx: x, sy: y, sp: 0 });
    e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9;
    const b = borde(ZONAS.balaJug, e.spr.m, e.x, e.y);
    out[tipo] = { dentro: tiro(e, ...b.dentro), fuera: tiro(e, ...b.fuera), borde: b.derB, x: b.dentro.map(v => +v.toFixed(2)) };
  }
  /* b) los 5 jefes */
  for (const k of ['b1', 'b2', 'b3', 'b4', 'b5']) {
    base();
    const mv = BOSS[k].mv;
    BOSS[k].mv = 0;
    boss = makeBoss(k); boss.on = 1; boss.y = boss.ty; boss.x = W / 2; boss.mt = 0; boss.hp = boss.max = 1e9;
    const b = borde(ZONAS.balaJug, boss.spr.m, boss.x, boss.y);
    const tiroJ = (x, y) => { boss.x = W / 2; boss.y = boss.ty; boss.mt = 0; boss.hp = 1e9; pb = [{ x, y: y + dy, vx: 0, vy: -340, d: 1 }]; update(1 / 60); return { pega: pb.length === 0, dano: 1e9 - boss.hp }; };
    out[k] = { dentro: tiroJ(...b.dentro), fuera: tiroJ(...b.fuera), borde: b.derB, x: b.dentro.map(v => +v.toFixed(2)) };
    BOSS[k].mv = mv;
  }
  return out;
});
for (const [k, v] of Object.entries(choques)) {
  console.log('   ' + k + ': ' + JSON.stringify(v));
  ok(v.dentro.pega === true, k + ': 1 logico DENTRO del dibujo -> pega', 'x=' + v.x[0] + ' y=' + v.x[1] + ' borde=' + v.borde);
  ok(v.fuera.pega === false, k + ': 1 logico FUERA del dibujo -> no pega', 'x=' + (v.x[0] + 2).toFixed(2));
}

/* ================= 4. barcos: grilla de tierra/costa y rutas antes vs despues ================= */
console.log('\n===== 4. BARCOS: grilla landAt/shoreAt y rutas antes vs despues =====');
const medirRutas = (L) => {                            // N3 (costa) y N5 (flota: destructor y portaaviones)
  const oUpd = window.update, oRaf = window.requestAnimationFrame;   // bucle congelado: la simulacion avanza solo con dt fijo
  window.update = () => {};
  window.requestAnimationFrame = () => 0;
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  startLevel(L); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 0; lvT = 0; freeze = 0; pIdx = 9; shake = 0; pw = 1;
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  const grid = [];
  for (let s = 0; s < 6; s++) {
    scroll = s * 41;
    for (let y = -40; y <= H + 40; y += 8) { grid.push(shoreAt(y)); for (let x = 0; x < W; x += 8) grid.push(landAt(x, y) ? 1 : 0); }
  }
  let n = 0;
  const oAdd = window.add;
  window.add = function (...a) { const e = oAdd.apply(this, a); e.id = ++n; return e; };
  const rutas = {}, sobre = [];
  for (let f = 0; f < 3600; f++) {
    oUpd(1 / 60);
    for (const e of en) {
      if (!e.D.ground || e.type == 'aa' || e.t < 0 || e.hp <= 0 || e.gone) continue;
      const r = rutas[e.id] || (rutas[e.id] = { tipo: e.type, sx: +e.sx.toFixed(2), x: [] });
      if (f % 20 == 0) r.x.push(Math.round(e.x));
      if (e.y > 0 && e.y < H) {                    // casco sobre tierra: se muestrea la mascara del dibujo
        const m = e.spr.m;
        for (let j = 0; j < m.h; j += 3) for (let i = 0; i < m.w; i += 3) {
          if (!m.b[j * m.w + i]) continue;
          if (landAt(e.x + i + .5 - m.hw, e.y + j + .5 - m.hh)) { sobre.push({ tipo: e.type, x: +e.x.toFixed(1), y: +e.y.toFixed(1), f }); j = m.h; break; }
        }
      }
    }
  }
  window.add = oAdd;
  window.update = oUpd;
  window.requestAnimationFrame = oRaf;
  return { grid, rutas, sobre: sobre.length, ejSobre: sobre.slice(0, 3), barcos: Object.values(rutas).filter(r => r.tipo != 'aa').length,
    huella: fnv(JSON.stringify(rutas)) + '-' + fnv(JSON.stringify(sobre)) };
};
/* pagina ANTES de la etapa 2: mismo codigo con los cambios de ruta revertidos y sin las piezas nuevas */
const paginaAntes = async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await c.addInitScript(semilla);
  await c.addInitScript(congelar);
  const p = await c.newPage();
  p.on('pageerror', e => logs.push('[antes pageerror] ' + (e && e.message)));
  await p.route('**/*', async route => {
    const u = new URL(route.request().url()), rel = u.pathname.replace(/^\//, '');
    const rev = (src, pares) => { for (const [a, b] of pares) { if (!src.includes(a)) throw new Error('no se pudo revertir: ' + a.slice(0, 50)); src = src.replace(a, b); } return src; };
    if (rel == 'js/enemies.js') return route.fulfill({ contentType: 'text/javascript', body: rev(fs.readFileSync('public/js/enemies.js', 'utf8'), [
      ['Math.max(ET[t].r, MAR[t].half)', 'Math.max(ET[t].r, ET[t].spr.width/2)'],
      ['e.y=-MAR[e.type].h2-2+e.t*(SC-6);', 'e.y=-e.spr.height/2-2+e.t*(SC-6);']])});   // el esquive nuevo (avoidLand/seaX) queda en las dos paginas: se mide aparte en tools/retoques.mjs
    if (rel == 'js/game.js') return route.fulfill({ contentType: 'text/javascript', body: rev(fs.readFileSync('public/js/game.js', 'utf8'), [
      ['e.D.ground ? MAR[e.type].h2: 0', 'e.D.ground ? e.spr.height/2: 0']])});
    if (/^img\/(destructor|barco|portaaviones|torreta|jefe-b[2-5])\.png$/.test(rel)) return route.abort();
    return route.continue();
  });
  await p.goto(URL_, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });   // por temporizador: con requestAnimationFrame congelado el sondeo por raf nunca corre
  return p;
};
const { ctx: ctxD, page: pD } = await nuevo();       // pagina limpia (rendimiento)
const pA = await paginaAntes();                       // pagina sin la etapa 2 (rendimiento)
const rutas = {};
for (const L of [2, 4]) {                             // una pagina nueva por nivel: misma semilla y mismo estado inicial
  const { ctx: c1, page: p1 } = await nuevo();
  const b = await p1.evaluate(medirRutas, L);
  const p2 = await paginaAntes();
  const a = await p2.evaluate(medirRutas, L);
  rutas[L] = { a, b };
  await c1.close();
  await p2.context().close();
}
for (const L of [2, 4]) {
  const a = rutas[L].a, b = rutas[L].b;
  let difGrid = 0;
  for (let i = 0; i < Math.max(a.grid.length, b.grid.length); i++) if (a.grid[i] !== b.grid[i]) difGrid++;
  const ids = new Set([...Object.keys(a.rutas), ...Object.keys(b.rutas)]);
  let difRutas = 0, difX = 0;
  for (const id of ids) {
    const ra = a.rutas[id], rb = b.rutas[id];
    if (!ra || !rb || ra.tipo !== rb.tipo || ra.sx !== rb.sx) { difRutas++; continue; }
    for (let i = 0; i < Math.max(ra.x.length, rb.x.length); i++) if (ra.x[i] !== rb.x[i]) { difX++; break; }
  }
  console.log('   nivel ' + (L + 1) + ': grilla ' + a.grid.length + ' puntos, diferencias=' + difGrid + ' | barcos=' + b.barcos + ' rutas distintas=' + difRutas + ' con x distinto=' + difX + ' | casco sobre tierra=' + b.sobre + (b.ejSobre.length ? ' ' + JSON.stringify(b.ejSobre) : '') + ' | huella=' + b.huella);
  ok(difGrid === 0, 'N' + (L + 1) + ': grilla landAt/shoreAt identica antes y despues', difGrid + ' diferencias en ' + a.grid.length + ' puntos');
  /* las rutas ya no se comparan: la pagina ANTES carga los sprites de codigo (las PNG de la etapa 2 se abortan) y el casco revertido,
     asi que el esquive nuevo —que quedo en las dos paginas— elige carriles distintos. El esquive se mide en tools/retoques.mjs */
  console.log('   N' + (L + 1) + ': rutas no comparables (pagina ANTES con sprites de codigo y casco revertido): ' + b.barcos + ' barcos, ' + difRutas + ' ids distintos, ' + difX + ' con x distinto');
  ok(b.sobre === 0, 'N' + (L + 1) + ': ningun barco sobre tierra en 60 s simulados', b.sobre + ' casos');
}

/* ================= 5. capturas 390x844 DPR 3 ================= */
console.log('\n===== 5. CAPTURAS =====');
const CONGELA = 'window.__oUpd = window.update; window.update = () => {};';
const descongela = p => p.evaluate(() => { window.update = window.__oUpd; });
/* a) nivel de costa con destructor, barco, portaaviones y torretas */
await page.evaluate(() => {
  startLevel(2); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0; pw = 3;
  pl = { x: 128, y: H - 70, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  for (const p of ['ship', 'boat', 'land']) PATHS[p] = e => { e.x = e.sx; e.y = e.sy; };
  const libre = (x, y0, y1) => { for (let y = y0; y <= y1; y += 4) if (landAt(x, y)) return false; return true; };
  const pon = (t, p, x, y, hp) => { const e = add(t, p, { sx: x, sy: y }); e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; if (hp) e.hp = e.max = hp; return e; };
  let x = 96;
  for (const [t, y] of [['ship', 110], ['boat', 190], ['carrier', 130]]) {
    while (!libre(x, y - 90, y + 90) && x < 240) x += 6;
    pon(t, t == 'boat' ? 'boat' : 'ship', x, y);
    x += 34;
  }
  for (const y of [70, 150, 230]) { const s = shoreAt(y); if (s > 30) pon('aa', 'land', Math.max(10, s - 22), y); }
  window.__oUpd = window.update; window.update = () => {};
  render();
});
await page.waitForTimeout(150);
await page.locator('#g').screenshot({ path: path.join(OUT, 'etapa2-costa.png') });
console.log('   docs/img/etapa2-costa.png');
await descongela(page);

/* b) los 5 jefes, uno por recuadro, en el juego */
const cuadros = [];
for (let L = 0; L < 5; L++) {
  const nombre = await page.evaluate((L) => {
    startLevel(L); st = 'play'; banner = null; intro = null;
    en = []; eb = []; pb = []; it = []; fx = []; boss = null;
    spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0; pw = 3;
    pl = { x: 128, y: H - 60, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    lives = 9;
    boss = makeBoss(LV[L].boss); boss.on = 1; boss.y = boss.ty; boss.x = W / 2; boss.hp = boss.max * .8;
    pb = [{ x: 124, y: 250, vx: 0, vy: -340, d: 1 }, { x: 132, y: 250, vx: 0, vy: -340, d: 1 }];
    window.__oUpd = window.update; window.update = () => {};
    render();
    return BN[LV[L].boss] + ' (N' + (L + 1) + ')';
  }, L);
  await page.waitForTimeout(150);
  cuadros.push({ k: nombre, png: (await page.locator('#g').screenshot()).toString('base64') });
  await descongela(page);
}
const hojaJefes = await page.evaluate(async (cuadros) => {
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
  const ims = [];
  for (const c of cuadros) ims.push({ k: c.k, im: await load('data:image/png;base64,' + c.png) });
  const W = ims[0].im.width, H = ims[0].im.height, c = document.createElement('canvas');
  c.width = W * ims.length; c.height = H + 40;
  const g = c.getContext('2d');
  g.fillStyle = '#0a0d1e'; g.fillRect(0, 0, c.width, c.height);
  g.font = '22px monospace'; g.textAlign = 'center';
  ims.forEach((o, i) => { g.drawImage(o.im, i * W, 40); g.fillStyle = '#feae34'; g.fillText(o.k, i * W + W / 2, 28); });
  return c.toDataURL('image/png');
}, cuadros);
fs.writeFileSync(path.join(OUT, 'etapa2-jefes.png'), Buffer.from(hojaJefes.split(',')[1], 'base64'));
console.log('   docs/img/etapa2-jefes.png');

/* ================= 5b. MONTAJES: torretas sobre la cubierta y eng sobre los motores ================= */
console.log('\n===== 5b. MONTAJES (torretas sobre la cubierta, eng sobre motores) =====');
const mont = await page.evaluate(() => {
  const enMascara = (m, dx, dy) => { const i = Math.floor(dx + m.hw), j = Math.floor(dy + m.hh); return i >= 0 && j >= 0 && i < m.w && j < m.h && !!m.b[j*m.w+i]; };
  const c = document.createElement('canvas');
  c.width = 1300; c.height = 1300;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#2b6cb0'; g.fillRect(0, 0, c.width, c.height);
  g.font = '15px monospace'; g.textAlign = 'center';
  const tor = (X, Y, esc) => {                       // la misma torreta que dibuja render.js (apuntando hacia abajo)
    g.save(); g.translate(X, Y); g.scale(esc, esc);
    g.fillStyle = '#14101e'; g.beginPath(); g.arc(0, 0, 4.5, 0, 7); g.fill();
    g.fillStyle = '#55556a'; g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill();
    g.fillStyle = '#9a9aae'; g.beginPath(); g.arc(-1, -1, 1.6, 0, 7); g.fill();
    g.fillStyle = '#14101e'; g.fillRect(-1.25, 0, 2.5, 7.5);
    g.fillStyle = '#7a7a8a'; g.fillRect(-.5, 1, 1, 6);
    g.restore();
  };
  const aro = (X, Y, r) => { g.strokeStyle = '#ff2a4a'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); };
  const out = { tur: [], eng: [] };
  const S = 3, SB = 2, PAD = 24;
  let X = PAD, Y = PAD + 18;
  for (const [t, nombre] of [['ship', 'DESTRUCTOR'], ['boat', 'BARCO'], ['carrier', 'PORTAVIONES']]) {
    const s = ET[t].spr, m = s.m, w = lw(s), h = lh(s);
    g.drawImage(s.hd, X, Y, w*S, h*S);
    g.fillStyle = '#fff'; g.fillText(nombre + ' ' + w + 'x' + h, X + w*S/2, Y - 6);
    for (const q of ET[t].tur) {
      const cx = X + (w/2 + q[0])*S, cy = Y + (h/2 + q[1])*S;
      tor(cx, cy, S);
      aro(cx, cy, 16);
      out.tur.push({ pieza: nombre, q: q.join(','), enCubierta: enMascara(m, q[0], q[1]) });
    }
    X += w*S + PAD*2;
  }
  Y += lh(ET.carrier.spr)*S + PAD*2 + 18;
  let col = 0;
  for (const k of ['b1', 'b2', 'b3', 'b4', 'b5']) {
    const s = BSPR[k], m = s.m, w = lw(s), h = lh(s);
    if (col == 3) { col = 0; Y += 143*SB + PAD*2 + 18; }
    const x = PAD + col*(240*SB + PAD*2);
    g.drawImage(s.hd, x, Y, w*SB, h*SB);
    g.fillStyle = '#fff'; g.fillText(BN[k] + ' ' + w + 'x' + h + (s.eng ? '' : ' (sin eng)'), x + w*SB/2, Y - 6);
    for (const e of (s.eng || [])) {
      const cx = x + (w/2 + e[0])*SB, cy = Y + (h/2 + e[1])*SB;
      aro(cx, cy, 15);
      out.eng.push({ jefe: k, e: e.join(','), enDibujo: enMascara(m, e[0], e[1]) });
    }
    col++;
  }
  return { url: c.toDataURL('image/png'), tur: out.tur, eng: out.eng };
});
fs.writeFileSync(path.join(OUT, 'etapa2-montajes.png'), Buffer.from(mont.url.split(',')[1], 'base64'));
console.log('   docs/img/etapa2-montajes.png');
console.log(md([['Pieza', 'Torreta (x,y)', 'Sobre la cubierta'], ...mont.tur.map(t => [t.pieza, t.q, t.enCubierta ? 'si' : 'NO'])]));
console.log(md([['Jefe', 'eng (x,y)', 'Sobre el dibujo'], ...mont.eng.map(t => [t.jefe, t.e, t.enDibujo ? 'si' : 'NO'])]));
for (const t of mont.tur) ok(t.enCubierta, 'torreta sobre la cubierta: ' + t.pieza + ' (' + t.q + ')');
for (const t of mont.eng) ok(t.enDibujo, 'eng sobre el dibujo: ' + t.jefe + ' (' + t.e + ')');

/* c) dano: un Zero, un destructor y el jefe 1 en sus 4 fases */
const dano = await page.evaluate(() => {
  const S = 2, c = document.createElement('canvas');
  c.width = 4 * 150 * S + 5 * 20;
  c.height = 20 + (18 + 80 + 110) * S + 3 * 46;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#2b6cb0';
  g.fillRect(0, 0, c.width, c.height);
  g.font = '14px monospace';
  const dif = (a, b) => {
    const A = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, B = b.getContext('2d').getImageData(0, 0, b.width, b.height).data;
    let n = 0;
    for (let i = 0; i < A.length; i += 4) if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2] || A[i + 3] !== B[i + 3]) n++;
    return n;
  };
  let y = 14;
  const out = {};
  for (const [nombre, spr, w, h] of [['Zero', ET.zero.spr, 21, 18], ['Destructor', ET.ship.spr, 30, 80], ['Jefe 1', BSPR.b1, 150, 110]]) {
    out[nombre] = [];
    for (let i = 0; i < 4; i++) {
      const d = spr.dmg[i], x = 20 + i * (150 * S + 20);
      g.drawImage(d, x, y, w * S, h * S);
      g.fillStyle = '#fff';
      g.fillText(nombre + ' fase ' + i, x, y + h * S + 16);
      out[nombre].push(dif(spr.dmg[0], d));
    }
    y += h * S + 46;
  }
  return { url: c.toDataURL('image/png'), dif: out, fases: [ET.zero.spr.dmg.length, ET.ship.spr.dmg.length, BSPR.b1.dmg.length] };
});
fs.writeFileSync(path.join(OUT, 'etapa2-dano.png'), Buffer.from(dano.url.split(',')[1], 'base64'));
console.log('   docs/img/etapa2-dano.png');
ok(dano.fases.every(n => n === 4), '4 fases de dano por pieza', 'zero=' + dano.fases[0] + ' destructor=' + dano.fases[1] + ' jefe=' + dano.fases[2]);
ok(Object.values(dano.dif).every(a => a.slice(1).every(n => n > 0)), 'cada fase de dano difiere del intacto', JSON.stringify(dano.dif));

/* ================= 6. rendimiento: antes (etapa 1) vs despues ================= */
console.log('\n===== 6. RENDIMIENTO (ms por frame; antes = etapa 1) =====');
const medir = (escena) => {
  const oUpd = window.update;
  window.update = () => {};
  for (const p of ['down', 'ship', 'boat']) PATHS[p] = e => { e.x = e.sx; e.y = e.sy; };
  PATHS.land = e => { if (e.lx == null) e.lx = e.sx || 0; e.x = e.lx; e.y = e.sy; };
  const base = L => {
    startLevel(L); st = 'play'; banner = null; intro = null;
    en = []; eb = []; pb = []; it = []; fx = []; boss = null;
    spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
    pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    lives = 9;
  };
  const pon = (t, p, x, y) => { const e = add(t, p, { sx: x, sy: y, sp: 0 }); e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9; return e; };
  const libre = (x, y0, y1, hw) => { for (let y = y0; y <= y1; y += 4) for (let d = -hw; d <= hw; d += 6) if (landAt(x + d, y)) return false; return true; };
  let hpFase = 0;
  if (escena == 'comun') {
    base(0);
    for (let i = 0; i < 16; i++) pon(i % 2 ? 'red' : 'zero', 'down', 24 + (i % 8) * 30, 40 + ((i / 8) | 0) * 44);
    for (let i = 0; i < 4; i++) pon('heavy', 'down', 40 + i * 58, 150);
  } else if (escena == 'costa') {
    base(2);
    let x = 96;
    for (const [t, y, hw] of [['carrier', 150, 40], ['ship', 110, 16], ['ship', 200, 16]]) {
      while (!libre(x, y - 100, y + 100, hw) && x < 240) x += 6;
      pon(t, 'ship', x, y);
      x += 44;
    }
    for (let y = 40, n = 0; y < H - 40 && n < 6; y += 14) { const s = shoreAt(y); if (s > 30) { const e = add('aa', 'land', {}); e.lx = Math.max(10, s - 22); e.x = e.lx; e.y = y; e.t = 1; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9; n++; } }
  } else {                                            // jefe 5 en la ultima fase de dano
    base(4);
    boss = makeBoss('b5'); boss.on = 1; boss.y = boss.ty; boss.x = W / 2;
    const f = BOSS.b5.fases;
    hpFase = boss.max * (.5 / f);                     // (1-hp)*f = f-0.5 -> ultima fase
    boss.hp = hpFase;
  }
  const frame = () => {
    while (pb.length < 50) pb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: -340, d: 1 });
    while (eb.length < 50) eb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: 60, c: Math.random() < .5 ? 0 : 1 });
    if (boss) boss.hp = hpFase;                      // se queda en esa fase
    oUpd(1 / 60);
    render();
  };
  for (let i = 0; i < 60; i++) frame();
  const N = 300, t0 = performance.now();
  for (let i = 0; i < N; i++) frame();
  const ms = (performance.now() - t0) / N;
  window.update = oUpd;
  return { ms: +ms.toFixed(3), enemigos: en.length, balas: pb.length + eb.length, jefe: boss ? boss.k + ' fase de dano ' + dmgFase(boss.hp, boss.max) : '-' };
};
for (const [escena, nombre] of [['comun', '20 enemigos + 100 balas'], ['costa', 'costa: portaaviones + 2 destructores + 6 torretas + 100 balas'], ['jefe5', 'jefe 5 en fase 3 de dano + 100 balas']]) {
  const ms1 = await pA.evaluate(medir, escena);
  const ms2 = await pD.evaluate(medir, escena);
  const delta = (ms2.ms / ms1.ms - 1) * 100;
  console.log('   ' + nombre + ': antes (etapa 1) ' + JSON.stringify(ms1) + ' | despues (etapa 2) ' + JSON.stringify(ms2));
  ok(delta <= 20, 'ms por frame no empeora mas de un 20 % respecto de la etapa 1: ' + nombre, 'antes=' + ms1.ms + ' ms, despues=' + ms2.ms + ' ms, delta=' + delta.toFixed(1) + ' %');
}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
fs.writeFileSync(path.join(OUT, 'etapa2-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
