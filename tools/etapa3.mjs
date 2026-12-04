/* tools/etapa3.mjs
   Etapa 3 (mar, islas, nubes y costa en pixel art): piezas cargadas, 0 errores de consola,
   grilla landAt/shoreAt identica antes y despues en los 5 niveles, contorno dibujado de cada isla
   contra su mascara, capturas y rendimiento.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/etapa3.mjs --url=http://localhost:5055/ --out=docs/img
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

/* pagina ANTES de la etapa 3: scenery.js de HEAD (no cambio en las etapas 1 y 2) y render.js sin el mar
   nuevo ni la sombra de las nubes */
const DRAWSEA_VIEJO = "function drawSea() {\n  const L = LV[lvl], lay = (mult, al, dx) => {\n    const o = hp2((scroll*mult)%64);\n    x.globalAlpha = al;\n    for(let y=-64;y<H;y += 64)for(let X=-64;X<W+64;X += 64)x.drawImage(SEA.hd, X+dx, y+o, 64, 64);\n    x.globalAlpha = 1}\n  ;\n  lay(1, 1, 0);\n  lay(.62, .3, 32);\n  lay(.3, .16, 16);\n  for(let i = 0;i<28;i++) {";
const DRAWSEA_NUEVO = "function drawSea() {\n  const o = hp2(scroll%SH), o2 = hp2((scroll*1.3)%SH);      // mar prerenderizado de 256x960: se envuelve sin costura\n  x.drawImage(SEA.hd, 0, o-SH, W, SH);\n  x.drawImage(SEA.hd, 0, o, W, SH);\n  x.drawImage(SEA.crest, 0, o2-SH, W, SH);                  // oleaje: crestas que se mueven con otro ritmo\n  x.drawImage(SEA.crest, 0, o2, W, SH);\n  for(let i = 0;i<28;i++) {";
const SOMBRA_NUEVA = "  for(const o of cl)if(!o.hi&&o.c.s) {                 // sombra de las nubes bajas sobre el agua\n    x.globalAlpha = .2;\n    dimg(o.c.s, o.x+8, hp2(o.y)+12)}\n";
const paginaAntes = async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await c.addInitScript(semilla);
  await c.addInitScript(congelar);
  const p = await c.newPage();
  p.on('pageerror', e => logs.push('[antes pageerror] ' + (e && e.message)));
  const sceneryViejo = execSync('git show HEAD:public/js/scenery.js', { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (sceneryViejo.includes('const SH = 960')) throw new Error('scenery.js de HEAD ya tiene la etapa 3: no se puede comparar contra antes');
  await p.route('**/*', async route => {
    const rel = new URL(route.request().url()).pathname.replace(/^\//, '');
    if (rel == 'js/scenery.js') return route.fulfill({ contentType: 'text/javascript', body: sceneryViejo });
    if (rel == 'js/render.js') {
      let src = fs.readFileSync('public/js/render.js', 'utf8').replace(/\r\n/g, '\n');   // los textos de abajo usan \n
      if (!/function drawSea\(\) \{[\s\S]*?for\(let i = 0;i<28;i\+\+\) \{/.test(src)) throw new Error('no se pudo revertir drawSea');
      src = src.replace(/function drawSea\(\) \{[\s\S]*?for\(let i = 0;i<28;i\+\+\) \{/, DRAWSEA_VIEJO);
      if (!src.includes(SOMBRA_NUEVA)) throw new Error('no se pudo revertir la sombra de las nubes');
      src = src.replace(SOMBRA_NUEVA, '');
      return route.fulfill({ contentType: 'text/javascript', body: src });
    }
    if (/^img\/nube-[123]\.png$/.test(rel)) return route.abort();
    return route.continue();
  });
  await p.goto(URL_, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });   // por temporizador: con requestAnimationFrame congelado el sondeo por raf nunca corre
  return p;
};

/* ================= 1. piezas cargadas ================= */
console.log('===== 1. PIEZAS CARGADAS =====');
const { page } = await nuevo();
const carga = await page.evaluate(() => {
  const tam = c => { const s = c.hd || c, k = s.sc || (s.h2 ? 2 : 1); return [s.width / k, s.height / k]; };
  const filas = [
    ['Nube 1', 'img/nube-1.png', CLD[0], [44, 26]], ['Nube 2', 'img/nube-2.png', CLD[1], [72, 44]], ['Nube 3', 'img/nube-3.png', CLD[2], [112, 60]]];
  const out = filas.map(([nombre, ruta, spr, esp]) => {
    const n = ruta.slice(4, -4), im = NUBES[n], med = [spr.width, spr.height];   // las nubes se dibujan con c.width/c.height (dimg)
    return { nombre, ruta, natural: im ? im.naturalWidth + 'x' + im.naturalHeight : 'NO CARGADA', medido: med[0] + 'x' + med[1], esperado: esp.join('x'),
      ok: !!im && im.naturalWidth > 0 && med[0] === esp[0] && med[1] === esp[1] && !!spr.s };
  });
  startLevel(0);
  const mar = { w: SEA.width, h: SEA.height, hd: SEA.hd.width + 'x' + SEA.hd.height, crest: !!SEA.crest && SEA.crest.width === SEA.width && SEA.crest.height === SEA.height };
  const islas = ISL.map(c => ({ w: c.width, h: c.height, land: c.land.w + 'x' + c.land.h, celdas: c.land.m.reduce((a, b) => a + b, 0) }));
  startLevel(2);
  const costa = { sh: COAST.sh.length, hd: COAST.hd.width + 'x' + COAST.hd.height };
  return { out, mar, islas, costa };
});
console.log(md([['Pieza', 'Archivo', 'PNG (px)', 'Logico medido', 'Logico TAMANOS.md', 'OK'], ...carga.out.map(c => [c.nombre, c.ruta, c.natural, c.medido, c.esperado, c.ok ? 'si' : 'NO'])]));
for (const c of carga.out) ok(c.ok, 'cargada con su tamano logico y con sombra: ' + c.nombre, c.natural + ' -> ' + c.medido);
ok(carga.mar.w === 256 && carga.mar.h === 960 && carga.mar.crest, 'mar prerenderizado de 256x960 logicos con su capa de oleaje', JSON.stringify(carga.mar));
ok(carga.islas.length === 4 && carga.islas.every(i => i.celdas > 200), '4 islas por nivel, cada una con su mascara de tierra', JSON.stringify(carga.islas));
ok(carga.costa.sh === 640, 'costa de 640 px de alto (sin costura vertical)', JSON.stringify(carga.costa));

/* ================= 2. landAt/shoreAt identicos antes y despues (5 niveles) ================= */
console.log('\n===== 2. GRILLA landAt/shoreAt ANTES vs DESPUES (5 niveles) =====');
const medirGrilla = (L) => {
  window.__rs = 1;                                  // misma semilla en las dos paginas: las islas caen en el mismo lugar
  startLevel(L); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
  const g = [];
  for (let s = 0; s < 6; s++) {
    scroll = s * 41;
    for (let y = -40; y <= H + 40; y += 4) { g.push(shoreAt(y)); for (let x = 0; x < W; x += 4) g.push(landAt(x, y) ? 1 : 0); }
  }
  const islas = ISL.map(c => Array.from(c.land.m));
  return { g, islas };
};
const pA = await paginaAntes();
for (let L = 0; L < 5; L++) {
  const b = await page.evaluate(medirGrilla, L);
  const a = await pA.evaluate(medirGrilla, L);
  let dif = 0;
  for (let i = 0; i < Math.max(a.g.length, b.g.length); i++) if (a.g[i] !== b.g[i]) dif++;
  ok(dif === 0, 'N' + (L + 1) + ': grilla landAt/shoreAt identica antes y despues', dif + ' diferencias en ' + a.g.length + ' puntos');
  let fuera = 0, sin = 0, total = 0;
  for (let k = 0; k < 4; k++) {                       // dibujo nuevo (alfa > 200) contra la mascara vieja de la misma isla
    const A = a.islas[k], B = b.islas[k];
    for (let i = 0; i < A.length; i++) { if (A[i]) total++; if (B[i] && !A[i]) fuera++; if (A[i] && !B[i]) sin++; }
  }
  ok(fuera === 0 && sin === 0, 'N' + (L + 1) + ': la tierra dibujada coincide con la mascara anterior', 'tierra=' + total + ' celdas, dibujada fuera de la mascara=' + (fuera / total * 100).toFixed(2) + ' %, mascara sin dibujo=' + (sin / total * 100).toFixed(2) + ' %');
}

/* ================= 3. contorno dibujado contra la mascara (las 20 islas) ================= */
console.log('\n===== 3. CONTORNO DIBUJADO vs MASCARA (20 islas) =====');
const contornos = await page.evaluate(() => {
  const out = [];
  for (let L = 0; L < 5; L++) {
    startLevel(L);
    ISL.forEach((c, k) => {
      const w = c.width, h = c.height, d = c.hd.getContext('2d').getImageData(0, 0, c.hd.width, c.hd.height).data, cw = c.hd.width;
      let tierra = 0, fuera = 0, sin = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const dib = d[((j * 2) * cw + i * 2) * 4 + 3] > 200 ? 1 : 0, m = c.land.m[j * w + i];
        if (m) tierra++;
        if (dib && !m) fuera++;
        if (m && !dib) sin++;
      }
      out.push({ nivel: L + 1, isla: k + 1, tam: w + 'x' + h, tierra, fuera: +(fuera / tierra * 100).toFixed(2), sin: +(sin / tierra * 100).toFixed(2) });
    });
  }
  return out;
});
console.log(md([['Nivel', 'Isla', 'Tamano', 'Celdas de tierra', 'Dibujada fuera de la mascara %', 'Mascara sin dibujo %'], ...contornos.map(c => [c.nivel, c.isla, c.tam, c.tierra, c.fuera, c.sin])]));
ok(contornos.every(c => c.fuera < 2 && c.sin < 2), 'contorno dibujado de cada isla dentro de la mascara (< 2 %)', 'max fuera=' + Math.max(...contornos.map(c => c.fuera)) + ' %, max sin dibujo=' + Math.max(...contornos.map(c => c.sin)) + ' %');

/* ================= 4. capturas ================= */
console.log('\n===== 4. CAPTURAS =====');
const CONGELA = 'window.__oUpd = window.update; window.update = () => {};';
const descongela = p => p.evaluate(() => { window.update = window.__oUpd; });
const escena = (L, conCosta) => page.evaluate(([L, conCosta]) => {
  startLevel(L); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0; pw = 3;
  pl = { x: 128, y: H - 60, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  for (const p of ['down', 'ship', 'boat']) PATHS[p] = e => { e.x = e.sx; e.y = e.sy; };
  PATHS.land = e => { if (e.lx == null) e.lx = e.sx || 0; e.x = e.lx; e.y = e.sy; };
  const pon = (t, p, x, y) => { const e = add(t, p, { sx: x, sy: y, sp: 0 }); e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9; return e; };
  const libre = (x, y0, y1, hw) => { for (let y = y0; y <= y1; y += 4) for (let d = -hw; d <= hw; d += 6) if (landAt(x + d, y)) return false; return true; };
  gr = [];
  if (!conCosta) { gr.push({ c: ISL[0], x: 30, y: 150 }, { c: ISL[1], x: 150, y: 300 }); }
  else { gr.push({ c: ISL[0], x: 170, y: 250 }); }
  cl = [{ c: CLD[2], x: 60, y: 80, v: 60, hi: 0 }, { c: CLD[0], x: 170, y: 200, v: 60, hi: 0 }, { c: CLD[1], x: 90, y: 330, v: 60, hi: 0 }];
  for (let i = 0; i < 4; i++) pon(i % 2 ? 'red' : 'zero', 'down', 30 + i * 60, 60 + (i % 2) * 40);
  if (conCosta) {
    let x = 150;
    for (const [t, y, hw] of [['ship', 120, 16], ['boat', 210, 13]]) { while (!libre(x, y - 60, y + 60, hw) && x < 240) x += 6; pon(t, t == 'boat' ? 'boat' : 'ship', x, y); x += 30; }
    for (const y of [70, 160, 250]) { const s = shoreAt(y); if (s > 30) pon('aa', 'land', Math.max(10, s - 22), y); }
  }
  window.__oUpd = window.update; window.update = () => {};
  render();
  return LV[L].n;
}, [L, conCosta]);

/* a) los 5 niveles, uno por recuadro */
const cuadros = [];
for (let L = 0; L < 5; L++) {
  const nombre = await escena(L, L === 2);
  await page.waitForTimeout(120);
  cuadros.push({ k: 'N' + (L + 1) + ' ' + nombre, png: (await page.locator('#g').screenshot()).toString('base64') });
  await descongela(page);
}
const hoja = await page.evaluate(async (cuadros) => {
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
fs.writeFileSync(path.join(OUT, 'etapa3-niveles.png'), Buffer.from(hoja.split(',')[1], 'base64'));
console.log('   docs/img/etapa3-niveles.png');

/* b) N3 (costa) */
await escena(2, true);
await page.waitForTimeout(120);
await page.locator('#g').screenshot({ path: path.join(OUT, 'etapa3-costa.png') });
console.log('   docs/img/etapa3-costa.png');
await descongela(page);

/* c) recorte ampliado del mar (sin islas ni nubes): no debe verse grilla repetida */
await page.evaluate(() => {
  startLevel(0); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null; gr = []; cl = [];
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0;
  pl = { x: 128, y: H + 60, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  scroll = 300;
  window.__oUpd = window.update; window.update = () => {};
  render();
});
await page.waitForTimeout(120);
const marPng = (await page.locator('#g').screenshot()).toString('base64');
const zoom = await page.evaluate(async (png) => {
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + png; });
  const q = im.width / W, s = 128 * q, c = document.createElement('canvas');
  c.width = 900; c.height = 900;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(im, 30 * q, (HTOP + 60) * q, s, s, 0, 0, 900, 900);   // 128x128 logicos -> 900 px (x7)
  return c.toDataURL('image/png');
}, marPng);
fs.writeFileSync(path.join(OUT, 'etapa3-mar-zoom.png'), Buffer.from(zoom.split(',')[1], 'base64'));
console.log('   docs/img/etapa3-mar-zoom.png');
await descongela(page);

/* ================= 5. rendimiento: antes (etapa 2) vs despues ================= */
console.log('\n===== 5. RENDIMIENTO (ms por frame; antes = etapa 2) =====');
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
for (const [L, nombre] of [[0, 'N1: 20 enemigos + 100 balas'], [2, 'N3: 20 enemigos + 100 balas (costa)']]) {
  const ms1 = await pA.evaluate(medir, L);
  const ms2 = await page.evaluate(medir, L);
  const delta = (ms2.ms / ms1.ms - 1) * 100;
  console.log('   ' + nombre + ': antes (etapa 2) ' + JSON.stringify(ms1) + ' | despues (etapa 3) ' + JSON.stringify(ms2));
  ok(delta <= 20, 'ms por frame no empeora mas de un 20 % respecto de la etapa 2: ' + nombre, 'antes=' + ms1.ms + ' ms, despues=' + ms2.ms + ' ms, delta=' + delta.toFixed(1) + ' %');
}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
fs.writeFileSync(path.join(OUT, 'etapa3-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
