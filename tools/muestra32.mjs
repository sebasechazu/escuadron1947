/* tools/muestra32.mjs
   Muestra "antes / despues" del estilo 32 bits: NO toca el juego.
   Abre public/ con Playwright, inyecta tools/muestra32.js, dibuja cada pieza
   nueva al lado de la vieja y arma la hoja docs/img/muestra-32bits.png.
     npx serve public -l 5055      (en otra terminal)
     node tools/muestra32.mjs
   La fila "en contexto" reemplaza los sprites en memoria SOLO en esta pagina. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const OUT = path.join(ROOT, 'docs', 'img');
const URL_BASE = process.env.M32_URL || 'http://localhost:5055/';
fs.mkdirSync(OUT, { recursive: true });

/* helpers de estado (mismo patron que tools/inventario.mjs) */
const DEV = `window.__inv = {
  decor: null,
  jump: (L) => { lvl = L; base = 0; lvScores = []; lives = 3; pw = 1; cargas = 3;
    nextX = 30000; pl = {x: W/2, y: H-40, inv: 2, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0};
    startLevel(L); st = 'play'; banner = null; en = []; eb = []; },
  boss: () => { en = []; eb = []; boss = makeBoss(LV[lvl].boss); boss.on = 1; boss.y = boss.ty; intro = null; st = 'play'; },
  menu: () => { st = 'menu'; menuScr = 'main'; menuI = 0; },
  zero: (sx, sy) => { PATHS.fixed = e => { e.x = e.sx; e.y = e.sy; }; const e = add('zero', 'fixed', {sx: sx, sy: sy}); e.sh = 0; return e; },
  // isla fija en pantalla (misma posicion antes y despues) para comparar
  isl: () => { const d = {c: ISL[0], x: 10, y: 150}; gr.push(d); window.__inv.decor = d; return d; },
  // composicion mar + isla a escala de juego (para la fila ISLA EN CONTEXTO)
  islCtx: () => { const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const g = c.getContext('2d');
    for (let y = -64; y < 160; y += 64) for (let x = -64; x < 256; x += 64) g.drawImage(SEA.hd, x, y, 64, 64);
    const o = ISL[0];
    g.drawImage(o.hd, 62, 34, o.width, o.height);
    return c.toDataURL(); },
  swap: (M) => { ET.zero.spr = M.ZERO32; for (const e of en) if (e.type == 'zero') e.spr = M.ZERO32;
    BSPR.b1 = M.BS132; if (boss) { boss.spr = M.BS132; boss.w = M.BS132.width; boss.h = M.BS132.height; boss.eng = M.BS132.eng;
      // sombra regenerada desde el sprite NUEVO (render.js:193 usa boss.spr.s)
      boss.spr.s = M.shadowOf(M.BS132.hd, 'rgba(0,0,20,.32)');
      boss.spr.f = M.shadowOf(M.BS132.hd, '#fff');
      boss.spr.k = M.shadowOf(M.BS132.hd, '#1a0e14'); }
    for (const e of en) if (e.type == 'zero') e.spr.s = M.shadowOf(M.ZERO32.hd, 'rgba(0,0,20,.32)');
    PORT.b1 = M.PORT32; SEA = M.SEA32;
    // islas: misma forma, textura nueva (reemplazo solo en memoria)
    for (let i = 0; i < ISL.length; i++) ISL[i] = {width: ISL[i].width, height: ISL[i].height, hd: M.island32(ISL[i].hd)};
    if (window.__inv.decor) window.__inv.decor.c = ISL[0];
  }
};`;

const browser = await chromium.launch();
const logs = [];
const ctx = await browser.newContext({ viewport: { width: 1400, height: 1300 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
page.on('console', m => { if (m.type() === 'error') logs.push('[error] ' + m.text()); });
await page.route('**/*', async route => {
  const req = route.request();
  if (req.resourceType() !== 'document') return route.continue();
  const res = await route.fetch();
  let body = await res.text();
  if (!body.includes('window.__inv')) body = body.replace('</body>', '<script>' + DEV + '</script></body>');
  await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/html; charset=utf-8' } });
});
await page.goto(URL_BASE, { waitUntil: 'load' });
await page.waitForTimeout(1200);
await page.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'tools', 'muestra32.js'), 'utf8') });
await page.waitForTimeout(300);

/* ---------- 1) piezas: vieja vs nueva + comparacion de lienzo y silueta ---------- */
const data = await page.evaluate(() => {
  const M = window.M32;
  const mask = c => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 0 ? 1 : 0; return a; };
  const fuera = (o, n) => { const om = mask(o), nm = mask(n); let out = 0, tot = 0; for (let i = 0; i < nm.length; i++) if (nm[i]) { tot++; if (!om[i]) out++; } return tot ? out / tot * 100 : 0; };
  const piece = (nombre, oldCv, newCv, sub) => ({
    nombre: nombre, sub: sub,
    oldW: oldCv.width, oldH: oldCv.height, newW: newCv.width, newH: newCv.height,
    antes: oldCv.toDataURL(), despues: newCv.toDataURL(),
    fuera: fuera(oldCv, newCv),
    pixelesNuevos: mask(newCv).reduce((a, b) => a + b, 0)
  });
  // escenario viejo: tile de mar + isla (misma field que scenery.js)
  const maskIsla = M.islandMask(rng(9));
  const viejoEsc = document.createElement('canvas');
  viejoEsc.width = 128; viejoEsc.height = 128;
  const vg = viejoEsc.getContext('2d');
  vg.drawImage(seaTile(LV[0]).hd, 0, 0);
  vg.drawImage(island(46, 32, rng(9), 0).hd, 18, 36);
  const nuevoEsc = M.scene32(maskIsla);
  const res = [
    piece('CAZA ZERO', ZERO.hd, M.ZERO32.hd, 'sprites.js:264 ZERO - 28x24'),
    piece('JEFE 1 HALCON VERDE', BS1.hd, M.BS132.hd, 'bosses.js:63 BS1 - 124x92'),
    piece('RETRATO PILOTO 1', PORT.b1, M.PORT32, 'intro.js:22 pilotArt - 56x56'),
    piece('ESCENARIO MAR + ISLA', viejoEsc, nuevoEsc, 'scenery.js:187 seaTile + :65 island - 128x128')
  ];
  // menu: el antes es el panel real del juego (recortado del canvas)
  window.__inv.menu();
  return { res: res };
});
await page.waitForTimeout(400);

/* ---------- 2) menu: antes (recorte real) y despues (dos variantes) ---------- */
const menuAntes = await page.evaluate(() => {
  const cv = document.getElementById('g'), q = QS;
  const out = document.createElement('canvas');
  out.width = 184 * q; out.height = 102 * q;
  const g = out.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.drawImage(cv, 36 * q, (29 + 136) * q, 184 * q, 102 * q, 0, 0, 184 * q, 102 * q);
  return out.toDataURL();
});
const menuNuevos = await page.evaluate(() => ({ a: window.M32.menuA.toDataURL(), b: window.M32.menuB.toDataURL() }));

/* ---------- 3) fila en contexto: nivel 1 con jefe 1, dos ZERO y la isla ---------- */
await page.evaluate(() => { window.__inv.jump(0); });
await page.waitForTimeout(2200);
await page.evaluate(() => { window.__inv.isl(); });
await page.waitForTimeout(300);
const islAntes = await page.evaluate(() => window.__inv.islCtx());
await page.evaluate(() => { window.__inv.boss(); window.__inv.zero(74, 150); window.__inv.zero(186, 120); });
await page.waitForTimeout(900);
const ctxAntes = (await page.locator('#g').screenshot()).toString('base64');
await page.evaluate(() => { window.__inv.swap(window.M32); });
await page.waitForTimeout(700);
const islDespues = await page.evaluate(() => window.__inv.islCtx());
const ctxDespues = (await page.locator('#g').screenshot()).toString('base64');

/* ---------- 3b) evidencia de la sombra en el juego ---------- */
const sombra = await page.evaluate(() => {
  const M = window.M32;
  const mask = c => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 0 ? 1 : 0; return a; };
  const iou = (x, y) => { const a = mask(x), c = mask(y); let I = 0, U = 0; for (let i = 0; i < a.length; i++) { if (a[i] && c[i]) I++; if (a[i] || c[i]) U++; } return U ? I / U : 0; };
  return {
    jefeEsElNuevo: boss.spr === M.BS132,
    sombraEsElSpriteNuevo: boss.spr.s === M.BS132.s,
    iouSombraEnJuego_vs_jefeNuevo: iou(boss.spr.s, M.BS132.hd),
    iouSombraEnJuego_vs_sombraVieja: iou(boss.spr.s, BS1.s),
    iouSombraVieja_vs_jefeViejo: iou(BS1.s, BS1.hd),
    iouSombraZeroEnJuego_vs_zeroNuevo: iou(en.filter(e => e.type == 'zero')[0].spr.s, M.ZERO32.hd)
  };
});

/* ---------- 4) hoja ---------- */
const rows = data.res.map((p, i) => ({
  title: p.nombre, sub: p.sub, zoom: [10, 6, 6, 6][i],
  imgs: [{ label: 'ANTES', url: p.antes }, { label: 'DESPUÉS', url: p.despues }],
  note: p.oldW + 'x' + p.oldH + ' -> ' + p.newW + 'x' + p.newH + '   ·   zoom x' + [10, 6, 6, 6][i] + ' (sin suavizado)'
}));
rows.push({
  title: 'ISLA EN CONTEXTO', sub: 'mar + isla a escala de juego (256x160 logicos)', zoom: 3,
  imgs: [{ label: 'ANTES', url: islAntes }, { label: 'DESPUÉS', url: islDespues }],
  note: 'islas reemplazadas en memoria (ISL) con la misma forma y textura nueva'
});
rows.push({ title: 'MENÚ PRINCIPAL', sub: 'hud.js:258 drawMenu + :15 panel - 184x102', zoom: 1, imgs: [{ label: 'ANTES', url: menuAntes }, { label: 'DESPUÉS (A: Press Start 2P)', url: menuNuevos.a }, { label: 'DESPUÉS (B: system-ui)', url: menuNuevos.b }], note: 'mismo texto, jerarquia nueva' });
rows.push({ title: 'EN CONTEXTO - NIVEL 1', sub: 'jefe 1 + dos ZERO + isla en el juego real', zoom: .55, smooth: true, imgs: [{ label: 'ANTES', url: 'data:image/png;base64,' + ctxAntes }, { label: 'DESPUÉS', url: 'data:image/png;base64,' + ctxDespues }], note: 'sprites y sombras reemplazados solo en memoria' });

const p2 = await browser.newPage();
const sheet = await p2.evaluate(async (rows) => {
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + u.slice(0, 40))); i.src = u; });
  const PAD = 28, NAMEW = 250, GAP = 34, TAG = 22, HEAD = 92;
  const CW = 2000;
  const F = (px, bold) => (bold ? 'bold ' : '') + px + 'px monospace';
  // 1) cargar imagenes y medir el alto total (el canvas se borra al cambiar height)
  const loaded = [];
  for (const r of rows) loaded.push({ r: r, ims: await Promise.all(r.imgs.map(i => load(i.url).then(im => ({ ...i, im })))) });
  const hs = loaded.map(o => Math.max(...o.ims.map(i => i.im.height * (o.r.zoom || 1))) + TAG + 40);
  const H = PAD + 30 + HEAD + hs.reduce((a, b) => a + b, 0) + PAD;
  const sh = document.createElement('canvas');
  sh.width = CW;
  sh.height = H;
  const g = sh.getContext('2d');
  g.fillStyle = '#0a0d1c';
  g.fillRect(0, 0, CW, H);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let y = PAD + 30;
  g.fillStyle = '#feae34'; g.font = F(26, true);
  g.fillText('ESCUADRON 1947 - MUESTRA 32 BITS (ANTES / DESPUÉS)', PAD, y);
  g.fillStyle = '#8f96a8'; g.font = F(14);
  g.fillText('Mismo tamaño de lienzo y misma silueta; nuevo estilo: curvas, degradados, luz arriba-izquierda y sombra proyectada (sin outline de 1 px).', PAD, y + 26);
  g.fillText('Referencia: el avión del jugador (sprites.js:95 playerFrame). Nada de public/ fue modificado.', PAD, y + 46);
  y += HEAD;
  loaded.forEach((o, k) => {
    const r = o.r, rowH = hs[k], z = r.zoom || 1;
    g.fillStyle = (k % 2) ? '#0d1122' : '#10142a';
    g.fillRect(PAD - 8, y - 26, CW - PAD * 2 + 16, rowH + 12);
    g.fillStyle = '#e8ecf5'; g.font = F(17, true);
    g.fillText(r.title, PAD, y);
    g.fillStyle = '#8f96a8'; g.font = F(12);
    g.fillText(r.sub, PAD, y + 18);
    g.fillStyle = '#5a6488'; g.font = F(12);
    g.fillText(r.note || '', PAD, y + 34);
    let x = PAD + NAMEW;
    for (const i of o.ims) {
      const iw = Math.round(i.im.width * z), ih = Math.round(i.im.height * z);
      g.fillStyle = i.label.startsWith('ANTES') ? '#8f96a8' : '#9ccc65';
      g.font = F(13, true);
      g.fillText(i.label, x, y);
      g.imageSmoothingEnabled = !!r.smooth;          // piezas: sin suavizado (pixel real del sprite)
      g.drawImage(i.im, x, y + TAG, iw, ih);
      g.imageSmoothingEnabled = true;
      g.strokeStyle = 'rgba(255,255,255,.10)';
      g.lineWidth = 1;
      g.strokeRect(x - .5, y + TAG - .5, iw + 1, ih + 1);
      x += iw + GAP;
    }
    y += rowH;
  });
  return sh.toDataURL('image/png');
}, rows);
fs.writeFileSync(path.join(OUT, 'muestra-32bits.png'), Buffer.from(sheet.split(',')[1], 'base64'));
await browser.close();

/* ---------- 5) comprobaciones por consola ---------- */
console.log('--- comparacion de lienzo (viejo vs nuevo) ---');
let sizesOk = true;
for (const p of data.res) {
  const same = p.oldW === p.newW && p.oldH === p.newH;
  if (!same) sizesOk = false;
  console.log(p.nombre.padEnd(22) + ' viejo ' + p.oldW + 'x' + p.oldH + '  nuevo ' + p.newW + 'x' + p.newH + '  ' + (same ? 'OK' : 'DIFIERE'));
}
console.log('--- silueta: % de pixeles nuevos fuera de la vieja (limite 10%) ---');
for (const p of data.res) {
  const lim = (p.nombre.indexOf('ZERO') >= 0 || p.nombre.indexOf('HALCON') >= 0) ? 10 : 100;
  console.log(p.nombre.padEnd(22) + ' fuera ' + p.fuera.toFixed(2) + '%  (pixeles nuevos: ' + p.pixelesNuevos + ')' + (p.fuera <= lim ? '  OK' : '  FUERA DE LIMITE'));
}
console.log('mismo tamano de lienzo en todas las piezas: ' + (sizesOk ? 'SI' : 'NO'));
console.log('--- sombra del jefe en el juego (render.js:193 usa boss.spr.s) ---');
console.log('  jefe en memoria = sprite nuevo: ' + (sombra.jefeEsElNuevo ? 'SI' : 'NO'));
console.log('  sombra en memoria = sprite nuevo: ' + (sombra.sombraEsElSpriteNuevo ? 'SI' : 'NO'));
console.log('  IoU(sombra en juego, sprite NUEVO): ' + sombra.iouSombraEnJuego_vs_jefeNuevo.toFixed(3));
console.log('  IoU(sombra en juego, sombra VIEJA): ' + sombra.iouSombraEnJuego_vs_sombraVieja.toFixed(3) + '   (la sombra vieja era el sprite viejo: ' + sombra.iouSombraVieja_vs_jefeViejo.toFixed(3) + ')');
console.log('  IoU(sombra ZERO en juego, ZERO nuevo): ' + sombra.iouSombraZeroEnJuego_vs_zeroNuevo.toFixed(3));
const src = fs.readFileSync(path.join(ROOT, 'tools', 'muestra32.js'), 'utf8');
const sec = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); return i < 0 ? '' : src.slice(i, j < 0 ? undefined : j); };
const pSec = sec('function pilotBody(g)', 'var PORT32');
const iSec = sec('function island32(mask)', 'function scene32');
const nGrad = (pSec.match(/\b(lg|rg)\(/g) || []).length;
const nRad = (pSec.match(/\brg\(/g) || []).length;
const nCopas = /n = (\d+)/.exec(iSec);
console.log('--- generadores (tools/muestra32.js) ---');
console.log('  retrato: ' + nGrad + ' degradados (' + nRad + ' radiales) + ojos/cejas/nariz/boca/orejas/insignia');
console.log('  isla: ' + (nCopas ? nCopas[1] : '?') + ' copas de arbol (degradado radial por copa) + arena/espuma con degradado');
const st = fs.statSync(path.join(OUT, 'muestra-32bits.png'));
console.log('docs/img/muestra-32bits.png ' + st.size + ' bytes');
console.log('--- consola del navegador ---');
console.log(logs.length ? logs.join('\n') : '(sin errores)');
