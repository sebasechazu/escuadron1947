/* tools/etapa1.mjs
   Etapa 1 (arte PNG a 4x sobre la logica actual): carga de piezas, tamanos logicos,
   choques por mascara de alfa, fases de dano, capturas y rendimiento.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/etapa1.mjs --url=http://localhost:5055/ --out=docs/img
*/
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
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

const browser = await chromium.launch();
const nuevo = async (query = '') => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(semilla);
  const page = await ctx.newPage();
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.goto(URL_ + query, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000 });
  return { ctx, page };
};

/* ================= 1. carga y tamanos logicos ================= */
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
    ['Jefe 1', 'img/jefe.png', BSPR.b1, [150, 110]],
    ['Bala del jugador', 'img/bala-jugador.png', SPB, [3, 9]],
    ['Bala enemiga', 'img/bala-enemiga.png', SPE && SPE[0], [6, 6]],
    ['Bala de jefe', 'img/bala-jefe.png', SPE && SPE[1], [6, 6]],
    ['Explosion chica (cuadro)', 'img/explosion-chica.png', EXPX && EXPX.c[0], [24, 24]],
    ['Explosion grande (cuadro)', 'img/explosion-grande.png', EXPX && EXPX.g[0], [38, 38]],
    ['Item', 'img/item.png', SPI && SPI.P, [16, 16]]];
  return filas.map(([nombre, ruta, spr, esp]) => {
    const n = ruta.slice(4, -4), im = PIEZAS[n];
    const med = spr ? tam(spr) : [0, 0];
    return { nombre, ruta, natural: im ? im.naturalWidth + 'x' + im.naturalHeight : 'NO CARGADA',
      medido: med[0] + 'x' + med[1], esperado: esp[0] + 'x' + esp[1], ok: !!im && im.naturalWidth > 0 && med[0] === esp[0] && med[1] === esp[1] };
  });
});
console.log(md([['Pieza', 'Archivo', 'PNG (px)', 'Logico medido', 'Logico TAMANOS.md', 'OK'], ...carga.map(c => [c.nombre, c.ruta, c.natural, c.medido, c.esperado, c.ok ? 'si' : 'NO'])]));
for (const c of carga) ok(c.ok, 'cargada y con el tamano logico de TAMANOS.md: ' + c.nombre, c.natural + ' -> ' + c.medido);

/* juego real: nivel 1 con bot (disparo siempre, invulnerable) y luego el jefe 1 forzado */
const juego = await page.evaluate(() => {
  const oUpd = window.update;
  window.update = () => {};
  startLevel(0); st = 'play'; pw = pcap();
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  K.KeyZ = 1;
  let bajas = 0, errores = 0;
  const oKill = window.kill;
  window.kill = function (...a) { bajas++; return oKill.apply(this, a); };
  try { for (let i = 0; i < 60 * 25; i++) oUpd(1 / 60); } catch (e) { errores++; window.__err = String(e); }
  K.KeyZ = 0;
  const enNivel = en.length;
  intro = null; banner = null; en = []; eb = []; pb = []; it = []; fx = [];
  boss = makeBoss(LV[0].boss); boss.on = 1; boss.y = boss.ty;
  K.KeyZ = 1;
  try { for (let i = 0; i < 60 * 12; i++) { boss.hp = Math.max(boss.hp, 40); oUpd(1 / 60); } } catch (e) { errores++; window.__err = String(e); }
  K.KeyZ = 0;
  window.kill = oKill;
  const r = { bajas, enNivel, errores, err: window.__err || '', jefe: boss ? { k: boss.k, w: boss.w, h: boss.h, hp: Math.round(boss.hp), fases: boss.spr.dmg.length } : null };
  window.update = oUpd;
  return r;
});
ok(juego.errores === 0, 'nivel 1 (25 s de bot) + jefe 1 (12 s) sin excepciones', JSON.stringify(juego));

/* ================= 2. choques por mascara ================= */
console.log('\n===== 2. CHOQUES: 1 logico fuera / 1 logico dentro =====');
const choques = await page.evaluate(() => {
  const base = () => {
    startLevel(0); st = 'play'; banner = null; intro = null;
    en = []; eb = []; pb = []; it = []; fx = []; boss = null;
    spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
    pl = { x: W / 2, y: H - 60, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    lives = 9;
  };
  /* alinea A (la pieza chica) contra el borde derecho del dibujo de B:
     dentro = 1 logico de solape, fuera = 1 logico de separacion */
  const borde = (A, B, bx, by) => {
    let maxX = -1, fila = -1;
    for (let j = 0; j < B.h; j++) for (let i = 0; i < B.w; i++) if (B.b[j * B.w + i] && i > maxX) { maxX = i; fila = j; }
    let minX = 99, filaA = -1;
    for (let j = 0; j < A.h; j++) for (let i = 0; i < A.w; i++) if (A.b[j * A.w + i] && i < minX) { minX = i; filaA = j; }
    const derB = bx + (maxX + 1 - B.hw), izqA = minX - A.hw;
    const y = by + (fila + .5 - B.hh) - (filaA + .5 - A.hh);
    return { dentro: [derB - 1 - izqA, y], fuera: [derB + 1 - izqA, y], derB: +derB.toFixed(2), fila, maxX, minX };
  };
  const out = {};

  /* a) bala del jugador vs Zero (la bala sube 340 px/s: se compensa el avance de un frame) */
  {
    base();
    PATHS.down = e => { e.x = e.sx; e.y = e.sy; };
    const e = add('zero', 'down', { sx: 128, sy: 100, sp: 0 });
    e.t = 1; e.x = 128; e.y = 100; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9;
    const b = borde(ZONAS.balaJug, e.spr.m, e.x, e.y), dy = 340 / 60;
    const tiro = (x, y) => { e.hp = 1e9; pb = [{ x, y: y + dy, vx: 0, vy: -340, d: 1 }]; update(1 / 60); return { pega: pb.length === 0, dano: 1e9 - e.hp }; };
    out.zero = { dentro: tiro(...b.dentro), fuera: tiro(...b.fuera), borde: b.derB, x: b.dentro.map(v => +v.toFixed(2)) };
  }
  /* b) bala enemiga vs jugador (zona de cabina) */
  {
    base();
    pl.x = 128; pl.y = 200;
    const b = borde(ZONAS.balaEne[0], ZONAS.cabina, pl.x, pl.y);
    const tiro = (x, y) => { pl.dead = 0; eb = [{ x, y, vx: 0, vy: 0, c: 0 }]; update(1 / 60); return { pega: pl.dead > 0 }; };
    out.jugador = { dentro: tiro(...b.dentro), fuera: tiro(...b.fuera), borde: b.derB, x: b.dentro.map(v => +v.toFixed(2)) };
  }
  /* c) jugador vs jefe 1 */
  {
    base();
    const mv = BOSS.b1.mv;
    BOSS.b1.mv = 0;                                   // jefe quieto: el borde medido es el del dibujo
    boss = makeBoss('b1'); boss.on = 1; boss.y = boss.ty; boss.x = W / 2; boss.mt = 0;
    const b = borde(ZONAS.cabina, boss.spr.m, boss.x, boss.y);
    const chocar = (x, y) => { pl.dead = 0; pl.x = x; pl.y = y; boss.mt = 0; update(1 / 60); return { pega: pl.dead > 0 }; };
    out.jefe = { dentro: chocar(...b.dentro), fuera: chocar(...b.fuera), borde: b.derB, x: b.dentro.map(v => +v.toFixed(2)) };
    BOSS.b1.mv = mv;
  }
  return out;
});
for (const [k, v] of Object.entries(choques)) {
  console.log('   ' + k + ': ' + JSON.stringify(v));
  ok(v.dentro.pega === true, k + ': 1 logico DENTRO del dibujo -> pega', 'x=' + v.x[0] + ' y=' + v.x[1] + ' borde=' + v.borde);
  ok(v.fuera.pega === false, k + ': 1 logico FUERA del dibujo -> no pega', 'x=' + (v.x[0] + 2).toFixed(2));
}

/* ================= 3. fases de dano ================= */
console.log('\n===== 3. FASES DE DANO (4 fases sobre el PNG) =====');
const dano = await page.evaluate(() => {
  const S = 2, c = document.createElement('canvas');
  c.width = 4 * 150 * S + 5 * 20;
  c.height = 110 * S + 20 + 18 * S + 46;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#2b6cb0';
  g.fillRect(0, 0, c.width, c.height);
  g.font = '14px monospace';
  const dif = (a, b) => {                            // pixeles distintos entre dos fases
    const A = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, B = b.getContext('2d').getImageData(0, 0, b.width, b.height).data;
    let n = 0;
    for (let i = 0; i < A.length; i += 4) if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2] || A[i + 3] !== B[i + 3]) n++;
    return n;
  };
  const fila = (spr, y0, nombre, w, h) => {
    const out = [];
    for (let i = 0; i < 4; i++) {
      const d = spr.dmg[i], x = 20 + i * (150 * S + 20);
      g.drawImage(d, x, y0, w * S, h * S);
      g.fillStyle = '#fff';
      g.fillText(nombre + ' fase ' + i + ' (' + d.width + 'x' + d.height + ' px)', x, y0 + h * S + 16);
      out.push(dif(spr.dmg[0], d));
    }
    return out;
  };
  const z = ET.zero.spr, j = BSPR.b1;
  const rz = fila(z, 14, 'Zero', 21, 18), rj = fila(j, 14 + 18 * S + 46, 'Jefe 1', 150, 110);
  return { url: c.toDataURL('image/png'), zero: rz, jefe: rj, fases: [z.dmg.length, j.dmg.length] };
});
fs.writeFileSync(path.join(OUT, 'etapa1-dano.png'), Buffer.from(dano.url.split(',')[1], 'base64'));
ok(dano.fases[0] === 4 && dano.fases[1] === 4, '4 fases de dano por pieza', 'zero=' + dano.fases[0] + ' jefe=' + dano.fases[1]);
ok(dano.zero.slice(1).every(n => n > 0) && dano.jefe.slice(1).every(n => n > 0), 'cada fase de dano difiere del intacto (sobre el PNG)',
  'zero=' + dano.zero.join('/') + ' jefe=' + dano.jefe.join('/'));

/* ================= 4. capturas 390x844 DPR 3 ================= */
console.log('\n===== 4. CAPTURAS =====');
const escena = () => {
  startLevel(0); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
  pw = 3;
  pl = { x: 128, y: H - 70, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  PATHS.down = e => { e.x = e.sx; e.y = e.sy; };
  const pon = (t, x, y, hp) => { const e = add(t, 'down', { sx: x, sy: y, sp: 0 }); e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; e.hp = e.max = hp || e.max; return e; };
  pon('zero', 60, 70); pon('zero', 100, 96, 2); pon('red', 150, 70); pon('night', 196, 100);
  const h = pon('heavy', 128, 150); h.hp = h.max = Math.round(h.max * .45);
  pb = [{ x: 124, y: 210, vx: 0, vy: -340, d: 1 }, { x: 132, y: 210, vx: 0, vy: -340, d: 1 }, { x: 118, y: 236, vx: -40, vy: -337, d: 1 }, { x: 138, y: 236, vx: 40, vy: -337, d: 1 }];
  eb = [{ x: 60, y: 130, vx: 0, vy: 60, c: 0 }, { x: 196, y: 160, vx: 0, vy: 60, c: 0 }, { x: 150, y: 200, vx: 0, vy: 60, c: 1 }, { x: 90, y: 190, vx: 0, vy: 60, c: 1 }];
  it = [{ x: 60, y: 250, fl: 250, k: 'P', t: 0, ttl: 7, vy: 16 }];
  boom(100, 130, 1);
  boom(170, 170, 2);
  fx.forEach(f => { f.t += .12; });      // explosions a mitad de animacion
  window.__oUpd = window.update;
  window.update = () => {};             // escena congelada para la captura
};
const descongelar = p => p.evaluate(() => { window.update = window.__oUpd; });
await page.evaluate(escena);
await page.waitForTimeout(150);
await page.locator('#g').screenshot({ path: path.join(OUT, 'etapa1-juego.png') });
console.log('   docs/img/etapa1-juego.png');
await descongelar(page);

await page.evaluate(() => {
  startLevel(0); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; shake = 0;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; pw = 3;
  pl = { x: 128, y: H - 60, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  boss = makeBoss('b1'); boss.on = 1; boss.y = boss.ty; boss.x = W / 2; boss.hp = boss.max * .45;
  pb = [{ x: 124, y: 230, vx: 0, vy: -340, d: 1 }, { x: 132, y: 230, vx: 0, vy: -340, d: 1 }];
  eb = [{ x: 100, y: 170, vx: 0, vy: 60, c: 1 }, { x: 156, y: 170, vx: 0, vy: 60, c: 1 }, { x: 128, y: 200, vx: 0, vy: 60, c: 1 }];
  boom(128, 110, 2);
  fx.forEach(f => { f.t += .12; });
  window.__oUpd = window.update;
  window.update = () => {};
});
await page.waitForTimeout(150);
await page.locator('#g').screenshot({ path: path.join(OUT, 'etapa1-jefe.png') });
console.log('   docs/img/etapa1-jefe.png');
await descongelar(page);

const ch = await nuevo('?choques');
await ch.page.evaluate(escena);
await ch.page.waitForTimeout(150);
await ch.page.locator('#g').screenshot({ path: path.join(OUT, 'etapa1-choques.png') });
console.log('   docs/img/etapa1-choques.png');
await ch.ctx.close();

/* ================= 5. rendimiento: antes vs despues ================= */
console.log('\n===== 5. RENDIMIENTO (20 enemigos + 100 balas) =====');
const medir = () => {
  const oUpd = window.update;
  window.update = () => {};
  PATHS.down = e => { e.x = e.sx; e.y = e.sy; };
  startLevel(0); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  const pon = (t, x, y) => { const e = add(t, 'down', { sx: x, sy: y, sp: 0 }); e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9; return e; };
  for (let i = 0; i < 16; i++) pon(i % 2 ? 'red' : 'zero', 24 + (i % 8) * 30, 40 + ((i / 8) | 0) * 44);
  for (let i = 0; i < 4; i++) pon('heavy', 40 + i * 58, 150);
  const frame = () => {
    while (pb.length < 50) pb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: -340, d: 1 });
    while (eb.length < 50) eb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: 60, c: Math.random() < .5 ? 0 : 1 });
    oUpd(1 / 60);
    render();
  };
  for (let i = 0; i < 60; i++) frame();               // calentamiento
  const N = 300, t0 = performance.now();
  for (let i = 0; i < N; i++) frame();
  const ms = (performance.now() - t0) / N;
  window.update = oUpd;
  return { ms: +ms.toFixed(3), enemigos: en.length, balas: pb.length + eb.length };
};
const ANTES = {                                        // codigo previo a la etapa 1 (git HEAD)
  'js/sprites.js': 'git show HEAD:public/js/sprites.js',
  'js/render.js': 'git show HEAD:public/js/render.js',
  'js/hud.js': 'git show HEAD:public/js/hud.js',
  'js/main.js': 'git show HEAD:public/js/main.js',
  'js/enemies.js': 'git show HEAD:public/js/enemies.js'
};
const REV = [                                          // los 8 cambios de game.js de la etapa 1, al reves
  ["fx.push({k: 'fb', x: X+(rnd()-.5)*jit*s, y: Y+(rnd()-.5)*jit*s, t: -i*.06, m: .42+.15*s, r: 6*s+rnd()*4, big: s >= 2})",
   "fx.push({k: 'fb', x: X+(rnd()-.5)*jit*s, y: Y+(rnd()-.5)*jit*s, t: -i*.06, m: .42+.15*s, r: 6*s+rnd()*4})"],
  ["if(hitMask(ZONAS.balaJug, b.x, b.y, Math.atan2(b.vy, b.vx)+Math.PI/2, e.spr.m, e.x, e.y, e.rot)) {",
   "if(Math.abs(b.x-e.x)<e.D.r+2&&Math.abs(b.y-e.y)<(e.D.rh||e.D.r)+3) {"],
  ["if(!b.gone&&boss&&!boss.dying&&hitMask(ZONAS.balaJug, b.x, b.y, Math.atan2(b.vy, b.vx)+Math.PI/2, boss.spr.m, boss.x, boss.y, 0)) {",
   "if(!b.gone&&boss&&!boss.dying&&Math.abs(b.x-boss.x)<boss.w*.42&&Math.abs(b.y-boss.y)<boss.h*.4) {"],
  ["else if(vuln()&&hitMask(ZONAS.balaEne[b.c], b.x, b.y, 0, ZONAS.cabina, pl.x, pl.y, 0)) {",
   "else if(vuln()&&Math.hypot(b.x-pl.x, b.y-pl.y)<4.5) {"],
  ["if(e.t >= 0&&!e.D.ground&&hitMask(ZONAS.cabina, pl.x, pl.y, 0, e.spr.m, e.x, e.y, e.rot)) {",
   "if(e.t >= 0&&!e.D.ground&&Math.hypot(e.x-pl.x, e.y-pl.y)<e.D.r+3) {"],
  ["if(boss&&!boss.sea&&!boss.dying&&pl.dead <= 0&&hitMask(ZONAS.cabina, pl.x, pl.y, 0, boss.spr.m, boss.x, boss.y, 0))die();",
   "if(boss&&!boss.sea&&!boss.dying&&pl.dead <= 0&&Math.abs(pl.x-boss.x)<boss.w*.35&&Math.abs(pl.y-boss.y)<boss.h*.3)die();"],
  ["if(pl.dead <= 0&&hitMask(ZONAS.item[o.k], o.x, o.y, 0, ZONAS.jug, pl.x, pl.y, 0)) {",
   "if(pl.dead <= 0&&Math.hypot(o.x-pl.x, o.y-pl.y)<13) {"],
  ["    if(!listo)return;                             // todavia cargando las piezas PNG\n", '']
];
const ctxA = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await ctxA.addInitScript(semilla);
const pA = await ctxA.newPage();
pA.on('pageerror', e => logs.push('[antes pageerror] ' + (e && e.message)));
await pA.route('**/*', async route => {
  const u = new URL(route.request().url());
  const rel = u.pathname.replace(/^\//, '');
  if (rel == 'js/game.js') {
    let src = fs.readFileSync('public/js/game.js', 'utf8').replace(/\r\n/g, '\n');
    for (const [nuevo, viejo] of REV) { if (!src.includes(nuevo)) throw new Error('no se pudo revertir: ' + nuevo.slice(0, 60)); src = src.replace(nuevo, viejo); }
    return route.fulfill({ contentType: 'text/javascript', body: src });
  }
  if (ANTES[rel]) return route.fulfill({ contentType: 'text/javascript', body: execSync(ANTES[rel], { encoding: 'utf8', maxBuffer: 1 << 24 }) });
  if (rel.startsWith('img/')) return route.abort();
  return route.continue();
});
await pA.goto(URL_, { waitUntil: 'load' });
await pA.waitForTimeout(700);
const antes = await pA.evaluate(medir);
await ctxA.close();
const despues = await page.evaluate(medir);
const delta = (despues.ms / antes.ms - 1) * 100;
console.log('   antes (arte por codigo): ' + JSON.stringify(antes));
console.log('   despues (PNG a 4x):      ' + JSON.stringify(despues));
ok(delta <= 20, 'ms por frame no empeora mas de un 20 %', 'antes=' + antes.ms + ' ms, despues=' + despues.ms + ' ms, delta=' + delta.toFixed(1) + ' %');

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
fs.writeFileSync(path.join(OUT, 'etapa1-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
