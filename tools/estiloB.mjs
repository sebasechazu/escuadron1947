/* tools/estiloB.mjs
   Prueba del estilo B (pixel art 32 bits) al tamano real del juego, version 4x.
   NO toca public/: lee los sprites del juego y reemplaza los B SOLO en memoria
   dentro de la pagina de Playwright (mismo patron que tools/muestra32.mjs).
     npx serve public -l 5055      (en otra terminal)
     node tools/estiloB.mjs
   Salidas: docs/img/estiloB-prueba.png (hoja actual | B 1x | B 4x + escenario + fila en contexto)
            docs/img/estiloB/*.png (los sprites 4x que irian al juego)
   La hoja simula el render real: cada pixel logico del juego = 3 px fisicos
   (QS=3, celular) y la hoja lo magnifica x2 sin suavizado (= x6 logicos). */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONC = path.join(ROOT, 'docs', 'img', 'concepto');
const OUT = path.join(ROOT, 'docs', 'img');
const SPR = path.join(OUT, 'estiloB');
fs.mkdirSync(SPR, { recursive: true });
const URL_BASE = process.env.EB_URL || 'http://localhost:5055/';
const ZOOM = 2;            // ampliacion final de la hoja (x2 sin suavizado) => x6 logicos

const PIEZAS = [
  { id: 'jugador', files: ['B-jugador.webp'], box: [28, 26], logico: [28, 26], old: 'player', label: 'JUGADOR P-38', sub: 'sprites.js:95 playerFrame - 28x26 logicos (lienzo actual 112x104, sc=4)' },
  { id: 'caza', files: ['B-caza5-1.webp', 'B-caza5-2.webp', 'B-caza4-1.webp', 'B-caza4-2.webp', 'B-caza3-1.webp', 'B-caza3-2.webp', 'B-caza2-1.webp', 'B-caza2-2.webp'], box: [28, 24], logico: [14, 12], old: 'zero', label: 'CAZA ZERO', sub: 'sprites.js:264 ZERO - lienzo actual 28x24 (se dibuja en 14x12 logicos)' },
  { id: 'jefe', files: ['B-jefe5-1.webp', 'B-jefe5-2.webp', 'B-jefe4-1.webp', 'B-jefe4-2.webp', 'B-jefe3-1.webp', 'B-jefe3-2.webp', 'B-jefe2-1.webp', 'B-jefe2-2.webp'], box: [124, 92], logico: [62, 46], old: 'boss', label: 'JEFE 1 HALCON VERDE', sub: 'bosses.js:63 BS1 - lienzo actual 124x92 (se dibuja en 62x46 logicos)' },
  { id: 'retrato', files: ['B-retrato.webp'], box: [56, 56], logico: [56, 56], old: 'port', label: 'RETRATO PILOTO 1', sub: 'intro.js:22 pilotArt - 56x56' }
];
/* escenario B: tiles de 256 px = 64 logicos x4 */
const ESCENA = { mar: 'B-mar.webp', selva: 'B-selva.webp', arena: 'B-arena.webp', nubes: ['B-nube-1.webp', 'B-nube-2.webp', 'B-nube-3.webp'] };

/* ---------- helpers de estado (mismo patron que tools/muestra32.mjs) ---------- */
const DEV = `window.__inv = {
  jump: (L) => { lvl = L; base = 0; lvScores = []; lives = 3; pw = 1; cargas = 3;
    nextX = 30000; pl = {x: W/2, y: H-40, inv: 2, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0};
    startLevel(L); st = 'play'; banner = null; en = []; eb = []; },
  boss: () => { en = []; eb = []; boss = makeBoss(LV[lvl].boss); boss.on = 1; boss.y = boss.ty; intro = null; st = 'play'; },
  zero: (sx, sy) => { PATHS.fixed = e => { e.x = e.sx; e.y = e.sy; }; const e = add('zero', 'fixed', {sx: sx, sy: sy}); e.sh = 0; return e; },
  /* reemplaza los sprites por las piezas B 4x SOLO en memoria */
  swapB: (M) => {
    for(let i = 0; i < PF.length; i++) {                      // jugador (mismo arte en los 7 frames de inclinacion)
      const c = M.player4; c.sc = 4;
      PF[i] = c;
      PFS[i] = tint(c, 'rgba(0,0,20,.32)'); PFS[i].sc = 4;
      PFW[i] = tint(c, '#fff'); PFW[i].sc = 4;
    }
    const z = M.zero4;
    const zs = tint(z, 'rgba(0,0,20,.32)'); zs.sc = 8;
    const zf = tint(z, '#fff'); zf.sc = 8;
    const zobj = {width: 14, height: 12, hd: z, dmg: [z, z, z, z], s: zs, f: zf};
    ET.zero.spr = zobj;
    for(const e of en) if(e.type == 'zero') e.spr = zobj;
    const b = M.boss4;
    const bs = tint(b, 'rgba(0,0,20,.32)'); bs.sc = 8;
    const bf = tint(b, '#fff'); bf.sc = 8;
    const bk = tint(b, '#1a0e14'); bk.sc = 8;
    const bobj = {width: 62, height: 46, hd: b, dmg: [b, b, b, b], s: bs, f: bf, k: bk, eng: [[-14.5, 10], [14.5, 10]]};
    BSPR.b1 = bobj;
    if(boss) { boss.spr = bobj; boss.w = 62; boss.h = 46; boss.eng = bobj.eng; }
  }
};`;

const browser = await chromium.launch();
const logs = [];

/* ---------- 1) reduccion de las 4 piezas B + tiles del escenario ---------- */
const ctxA = await browser.newContext({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });
const page = await ctxA.newPage();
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
await page.waitForTimeout(1500);

/* ---------- contexto celular (DPR 3): se mide el QS real antes de simular ---------- */
const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page2 = await ctxB.newPage();
page2.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
page2.on('console', m => { if (m.type() === 'error') logs.push('[error] ' + m.text()); });
await page2.route('**/*', async route => {
  const req = route.request();
  if (req.resourceType() !== 'document') return route.continue();
  const res = await route.fetch();
  let body = await res.text();
  if (!body.includes('window.__inv')) body = body.replace('</body>', '<script>' + DEV + '</script></body>');
  await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/html; charset=utf-8' } });
});
await page2.goto(URL_BASE, { waitUntil: 'load' });
await page2.waitForTimeout(1500);
const qsReal = await page2.evaluate(() => QS);

const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(CONC, f)).toString('base64');
const src = {};
for (const p of PIEZAS) for (const f of p.files) {
  if (!fs.existsSync(path.join(CONC, f))) { console.error('falta ' + f); process.exit(1); }
  src[p.id + '|' + f] = b64(f);
}
const esc = { mar: b64(ESCENA.mar), selva: b64(ESCENA.selva), arena: b64(ESCENA.arena), nubes: ESCENA.nubes.map(b64) };

const data = await page.evaluate(async (args) => {
  const { piezas, src, esc, qs } = args;
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('load')); i.src = u; });

  /* --- quitar el fondo gris plano: flood fill desde el borde + 1 px de borde del sprite --- */
  function sinFondo(img) {
    const w = img.width, h = img.height, c = mkc(w, h), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, w, h).data;
    const br = d[0], bg = d[1], bb = d[2], tol = 34 * 34;
    const near = i => { const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb; return dr * dr + dg * dg + db * db <= tol; };
    const bgm = new Uint8Array(w * h), st = [];
    for (let x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); }
    for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
    while (st.length) {
      const p = st.pop();
      if (bgm[p] || !near(p * 4)) continue;
      bgm[p] = 1;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) st.push(p - 1);
      if (x < w - 1) st.push(p + 1);
      if (y > 0) st.push(p - w);
      if (y < h - 1) st.push(p + w);
    }
    for (let p = 0; p < w * h; p++) if (bgm[p]) d[p * 4 + 3] = 0;
    /* borra 1 px de halo que tocaba el fondo */
    const halo = [];
    for (let p = 0; p < w * h; p++) if (!bgm[p] && d[p * 4 + 3] > 0) {
      const x = p % w, y = (p / w) | 0;
      if ((x > 0 && bgm[p - 1]) || (x < w - 1 && bgm[p + 1]) || (y > 0 && bgm[p - w]) || (y < h - 1 && bgm[p + w])) halo.push(p);
    }
    for (const p of halo) d[p * 4 + 3] = 0;
    g.putImageData(new ImageData(d, w, h), 0, 0);
    return c;
  }
  /* --- recorte al contenido (bbox alpha > 0) --- */
  function recortar(c) {
    const g = c.getContext('2d', { willReadFrequently: true });
    const w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return c;
    const o = mkc(x1 - x0 + 1, y1 - y0 + 1), og = o.getContext('2d');
    og.drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  const encaje = (src2, bw, bh) => { const s = Math.min(bw / src2.width, bh / src2.height); const dw = Math.max(1, Math.round(src2.width * s)), dh = Math.max(1, Math.round(src2.height * s)); return { dw, dh, dx: Math.round((bw - dw) / 2), dy: Math.round((bh - dh) / 2) }; };
  /* --- reduccion en pasos (mipmaps) + cuantizacion a N colores + alfa binaria --- */
  function reducir(src2, bw, bh) {
    let cur = src2;
    while (cur.width > bw * 2 && cur.height > bh * 2) {
      const nw = Math.max(bw, cur.width >> 1), nh = Math.max(bh, cur.height >> 1);
      const t = mkc(nw, nh), tg = t.getContext('2d');
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
      tg.drawImage(cur, 0, 0, nw, nh);
      cur = t;
    }
    const out = mkc(bw, bh), g = out.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const f = encaje(cur, bw, bh);
    g.drawImage(cur, f.dx, f.dy, f.dw, f.dh);
    return out;
  }
  function paleta(cols, max) {
    let boxes = [cols];
    while (boxes.length < max) {
      let bi = -1, br = -1, ch = 0;
      boxes.forEach((b, i) => { for (let c = 0; c < 3; c++) { let mn = 255, mx = 0; for (const p of b) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; } if (mx - mn > br) { br = mx - mn; bi = i; ch = c; } } });
      if (br <= 0 || bi < 0) break;
      const b = boxes[bi].slice().sort((p, q) => p[ch] - q[ch]), mid = b.length >> 1;
      boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
    }
    return boxes.map(b => { let r = 0, g = 0, bl = 0; for (const p of b) { r += p[0]; g += p[1]; bl += p[2]; } const n = b.length || 1; return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)]; });
  }
  function cuantizar(c, maxCols) {
    const g = c.getContext('2d', { willReadFrequently: true });
    const w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data;
    const hist = new Map();
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] >= 128) { const k = (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]; hist.set(k, (hist.get(k) || 0) + 1); }
    const cols = [...hist.keys()].map(k => [(k >> 16) & 255, (k >> 8) & 255, k & 255]);
    if (!cols.length) return 0;
    const pal = paleta(cols, maxCols);
    const cache = new Map();
    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      if (d[o + 3] < 128) { d[o + 3] = 0; continue; }
      const k = (d[o] << 16) | (d[o + 1] << 8) | d[o + 2];
      let p = cache.get(k);
      if (!p) { let bd = 1e9; for (const q of pal) { const dd = (q[0] - d[o]) ** 2 + (q[1] - d[o + 1]) ** 2 + (q[2] - d[o + 2]) ** 2; if (dd < bd) { bd = dd; p = q; } } cache.set(k, p); }
      d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
    }
    g.putImageData(new ImageData(d, w, h), 0, 0);
    return new Set([...cache.values()].map(p => p.join(','))).size;
  }
  const mask = c => { const g = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 0 ? 1 : 0; return a; };
  const suma = a => a.reduce((x, y) => x + y, 0);
  function fuera(oldC, newC) {
    const om = mask(oldC), nm = mask(newC);
    if (om.length !== nm.length) return -1;
    let out = 0, tot = 0;
    for (let i = 0; i < nm.length; i++) if (nm[i]) { tot++; if (!om[i]) out++; }
    return tot ? out / tot * 100 : 0;
  }
  /* --- tile repetible por codigo: copia desplazada media baldosa (sin costura en el borde)
         y mezcla suave con la original alrededor de la union del centro --- */
  function hacerTileable(c, B) {
    const w = c.width, h = c.height, a = mkc(w, h), ag = a.getContext('2d', { willReadFrequently: true });
    for (const dy of [0, h]) for (const dx of [0, w]) ag.drawImage(c, dx - w / 2, dy - h / 2);
    const s = ag.getImageData(0, 0, w, h).data, b = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const o = mkc(w, h), og = o.getContext('2d'), im = og.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = Math.min(1, Math.max(Math.abs(x - w / 2), Math.abs(y - h / 2)) / B), k = (y * w + x) * 4;
      for (let q = 0; q < 4; q++) d[k + q] = Math.round(b[k + q] * (1 - t) + s[k + q] * t);
    }
    og.putImageData(im, 0, 0);
    return o;
  }
  const mosaico = t => { const o = mkc(t.width * 3, t.height * 3), g = o.getContext('2d'); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) g.drawImage(t, x * t.width, y * t.height); return o; };
  /* sprite viejo del juego, recortado al contenido */
  const OLD = {
    player: () => PF[3], zero: () => ZERO.hd, boss: () => BS1.hd, port: () => PORT.b1
  };
  /* render simulado: el asset se dibuja en (logico x QS) pixeles fisicos y la hoja lo magnifica */
  function columna(asset, lw, lh, zoom) {
    const dw = lw * qs, dh = lh * qs;
    const tmp = mkc(dw, dh), tg = tmp.getContext('2d');
    tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
    tg.drawImage(asset, 0, 0, dw, dh);
    const out = mkc(dw * zoom, dh * zoom), g = out.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(tmp, 0, 0, out.width, out.height);
    return out;
  }
  const res = [];
  for (const p of piezas) {
    const [bw, bh] = p.box, [lw, lh] = p.logico;
    const oldCrop = recortar(OLD[p.old]());
    const oldBox = mkc(bw, bh), og = oldBox.getContext('2d');
    og.imageSmoothingEnabled = false;
    const of = encaje(oldCrop, bw, bh); og.drawImage(oldCrop, of.dx, of.dy, of.dw, of.dh);
    const oldBox4 = mkc(bw * 4, bh * 4), og4 = oldBox4.getContext('2d');
    og4.imageSmoothingEnabled = false;
    const of4 = encaje(oldCrop, bw * 4, bh * 4); og4.drawImage(oldCrop, of4.dx, of4.dy, of4.dw, of4.dh);
    const area4 = bw * 4 * bh * 4, ocupaViejo = suma(mask(oldBox4)) / area4 * 100;
    /* candidatos: se elige el primero que cumple (>= 80% de la caja del actual y <= 10% fuera de silueta) */
    const cands = [];
    for (const f of p.files) {
      const img = await load(src[p.id + '|' + f]);
      const limpio = sinFondo(img);
      const crop = recortar(limpio);
      const b1 = reducir(crop, bw, bh); const c1 = cuantizar(b1, 32);
      const b4 = reducir(crop, bw * 4, bh * 4); const c4 = cuantizar(b4, 32);
      cands.push({
        file: f, colores1: c1, colores4: c4,
        fuera1: fuera(oldBox, b1), fuera4: fuera(oldBox4, b4),
        ocupa4: suma(mask(b4)) / area4 * 100,
        colActual: columna(OLD[p.old](), lw, lh, 2).toDataURL('image/png'),
        col1: columna(b1, lw, lh, 2).toDataURL('image/png'),
        col4: columna(b4, lw, lh, 2).toDataURL('image/png'),
        sinFondo: limpio.toDataURL('image/png'),
        b4url: b4.toDataURL('image/png')
      });
    }
    const ok = c => c.ocupa4 >= ocupaViejo * .8 && c.fuera4 <= 10;
    const elegido = cands.find(ok) || cands.slice().sort((a, b) => b.ocupa4 - a.ocupa4)[0];
    res.push({ id: p.id, label: p.label, sub: p.sub, box: [bw, bh], logico: [lw, lh], ocupaViejo, cands, elegido: elegido.file, ...elegido });
  }
  /* --- escenario B: tiles de 256 px (64 logicos x4) hechos repetibles --- */
  const tile = async u => { const t = hacerTileable(reducir(await load(u), 256, 256), 40); cuantizar(t, 24); return t; };
  const mar = await tile(esc.mar), selva = await tile(esc.selva), arena = await tile(esc.arena);
  const nubes = [];
  for (const u of esc.nubes) nubes.push(recortar(sinFondo(await load(u))).toDataURL('image/png'));
  return {
    piezas: res,
    esc: { mar: mar.toDataURL('image/png'), selva: selva.toDataURL('image/png'), arena: arena.toDataURL('image/png'), nubes, mosaico: mosaico(mar).toDataURL('image/png') }
  };
}, { piezas: PIEZAS, src, esc, qs: qsReal });

/* ---------- 2) guardar los 4x que irian al juego ---------- */
const save = (name, url) => fs.writeFileSync(path.join(SPR, name), Buffer.from(url.split(',')[1], 'base64'));
for (const p of data.piezas) { save(p.id + '-4x.png', p.b4url); save(p.id + '-sinfondo.png', p.sinFondo); }
save('mar-4x.png', data.esc.mar); save('selva-4x.png', data.esc.selva); save('arena-4x.png', data.esc.arena);
data.esc.nubes.forEach((u, i) => save('nube-' + (i + 1) + '-sinfondo.png', u));

/* ---------- 3) fila en contexto: nivel 1 con jefe 1, dos ZERO y el jugador (DPR 3) ---------- */
await page2.evaluate(() => { window.__inv.jump(0); });
await page2.waitForTimeout(2500);
await page2.evaluate(() => { window.__inv.boss(); window.__inv.zero(74, 150); window.__inv.zero(186, 120); });
await page2.waitForTimeout(900);
const ctxHoy = (await page2.locator('#g').screenshot()).toString('base64');
/* estado actual del escenario para la hoja (antes del reemplazo) */
const actuales = await page2.evaluate(() => {
  const mosaico = t => { const o = document.createElement('canvas'); o.width = t.width * 3; o.height = t.height * 3; const g = o.getContext('2d'); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) g.drawImage(t, x * t.width, y * t.height); return o.toDataURL('image/png'); };
  return {
    mar: mosaico(SEA.hd), isla: ISL[0].hd.toDataURL('image/png'), nube: CLD[0].hd.toDataURL('image/png'),
    medidas: { mar: SEA.hd.width + 'x' + SEA.hd.height, isla: ISL[0].width + 'x' + ISL[0].height, nube: CLD[0].width + 'x' + CLD[0].height, islas: ISL.length, nubes: CLD.length }
  };
});
const swap = await page2.evaluate(async (A) => {
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('load')); i.src = u; });
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const imgs = await Promise.all([A.player4, A.zero4, A.boss4, A.mar, A.selva, A.arena, ...A.nubes].map(load));
  const M = { player4: mkc(imgs[0].width, imgs[0].height), zero4: mkc(imgs[1].width, imgs[1].height), boss4: mkc(imgs[2].width, imgs[2].height) };
  [M.player4, M.zero4, M.boss4].forEach((c, i) => c.getContext('2d').drawImage(imgs[i], 0, 0));
  const mar = mkc(256, 256), selva = mkc(256, 256), arena = mkc(256, 256);
  [mar, selva, arena].forEach((c, i) => c.getContext('2d').drawImage(imgs[3 + i], 0, 0));
  const nubes = imgs.slice(6);
  /* isla B: misma mascara (c.land), selva adentro, arena en el borde, espuma clara alrededor */
  function repintarIsla(c) {
    const w = c.width, h = c.height, m = c.land.m, S = 4;
    const dentro = (i, j) => i >= 0 && j >= 0 && i < w && j < h && m[j * w + i] === 1;
    const dist = new Int16Array(w * h).fill(-1);
    let q = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m[j * w + i] && !(dentro(i - 1, j) && dentro(i + 1, j) && dentro(i, j - 1) && dentro(i, j + 1))) { dist[j * w + i] = 0; q.push(j * w + i); }
    for (let k = 0; k < q.length; k++) {
      const p = q[k], i = p % w, j = (p / w) | 0, d = dist[p] + 1;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + a, nj = j + b; if (dentro(ni, nj) && dist[nj * w + ni] < 0) { dist[nj * w + ni] = d; q.push(nj * w + ni); } }
    }
    const fuera = new Int16Array(w * h).fill(-1); q = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!m[j * w + i] && (dentro(i - 1, j) || dentro(i + 1, j) || dentro(i, j - 1) || dentro(i, j + 1))) { fuera[j * w + i] = 0; q.push(j * w + i); }
    for (let k = 0; k < q.length; k++) {
      const p = q[k], i = p % w, j = (p / w) | 0, d = fuera[p] + 1;
      if (d > 3) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue; const np = nj * w + ni; if (!m[np] && fuera[np] < 0) { fuera[np] = d; q.push(np); } }
    }
    const o = mkc(w * S, h * S), g = o.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = j * w + i;
      if (m[p]) {
        const d = dist[p];
        g.drawImage(d < 3 ? arena : selva, (i * S) % 256, (j * S) % 256, S, S, i * S, j * S, S, S);
        const luz = !dentro(i - 1, j - 1) ? .22 : !dentro(i + 1, j + 1) ? -.25 : 0;   // luz desde arriba-izquierda
        const a = Math.max(0, -luz) + Math.min(1, Math.max(0, (d - 3) / 12)) * .3;   // mas oscuro hacia el centro
        if (a > 0) { g.fillStyle = 'rgba(6,22,30,' + a.toFixed(3) + ')'; g.fillRect(i * S, j * S, S, S); }
        else if (luz > 0) { g.fillStyle = 'rgba(255,255,190,' + luz.toFixed(3) + ')'; g.fillRect(i * S, j * S, S, S); }
      } else if (fuera[p] >= 0) {
        g.fillStyle = 'rgba(214,246,255,' + ((1 - fuera[p] / 4) * .5).toFixed(3) + ')';   // alfa <= 128: fuera de la mascara
        g.fillRect(i * S, j * S, S, S);
      }
    }
    return o;
  }
  const nubeB = (img, w, h) => { const o = mkc(w * 4, h * 4), g = o.getContext('2d'); g.imageSmoothingEnabled = false; const s = Math.min(w * 4 / img.width, h * 4 / img.height), dw = Math.round(img.width * s), dh = Math.round(img.height * s); g.drawImage(img, Math.round((w * 4 - dw) / 2), Math.round((h * 4 - dh) / 2), dw, dh); return o; };
  const grid = () => { let s = ''; for (let Y = -120; Y <= H + 120; Y += 2) for (let X = 0; X <= W; X += 2) s += landAt(X, Y) ? 1 : 0; return s; };
  const g0 = grid();
  window.__inv.swapB(M);
  SEA.hd = mar;
  ISL.forEach(c => { c.hd = repintarIsla(c); });
  CLD.forEach((c, i) => { c.hd = nubeB(nubes[i % nubes.length], c.width, c.height); });
  const g1 = grid();
  let dif = 0; for (let i = 0; i < g0.length; i++) if (g0[i] !== g1[i]) dif++;
  /* mascara recalculada desde el lienzo nuevo (4x) contra la mascara vieja */
  let difMask = 0;
  for (const c of ISL) {
    const S = c.hd.width / c.width, d = c.hd.getContext('2d').getImageData(0, 0, c.hd.width, c.hd.height).data;
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if ((d[((j * S) * c.hd.width + i * S) * 4 + 3] > 200 ? 1 : 0) !== c.land.m[j * c.width + i]) difMask++;
  }
  return {
    puntos: g0.length, dif, difMask, islas: ISL.length,
    jugador: PF[0].width + 'x' + PF[0].height, jefe: boss && boss.spr.width + 'x' + boss.spr.height, zero: ET.zero.spr.width + 'x' + ET.zero.spr.height,
    mar: SEA.hd.width + 'x' + SEA.hd.height,
    urls: { isla: ISL[0].hd.toDataURL('image/png'), nubes: CLD.map(c => c.hd.toDataURL('image/png')) }
  };
}, { player4: data.piezas[0].b4url, zero4: data.piezas[1].b4url, boss4: data.piezas[2].b4url, mar: data.esc.mar, selva: data.esc.selva, arena: data.esc.arena, nubes: data.esc.nubes });
save('isla-1-4x.png', swap.urls.isla);
swap.urls.nubes.forEach((u, i) => save('nube-' + (i + 1) + '-4x.png', u));
await page2.waitForTimeout(900);
const ctxB4 = (await page2.locator('#g').screenshot()).toString('base64');
fs.writeFileSync(path.join(SPR, 'contexto-B.png'), Buffer.from(ctxB4, 'base64'));
fs.writeFileSync(path.join(SPR, 'contexto-hoy.png'), Buffer.from(ctxHoy, 'base64'));

/* ---------- 4) hoja ---------- */
const rows = data.piezas.map(p => ({
  title: p.label + (p.cands.length > 1 ? '  (' + p.elegido + ')' : ''), sub: p.sub, zoom: 1,
  imgs: [{ label: 'ACTUAL', url: p.colActual },
         { label: 'B 1x', url: p.col1 },
         { label: 'B 4x', url: p.col4 }],
  note: 'lienzo actual: ' + p.logico[0] + 'x' + p.logico[1] + ' logicos  ·  B 1x: ' + p.box[0] + 'x' + p.box[1] + '  ·  B 4x: ' + p.box[0] * 4 + 'x' + p.box[1] * 4 +
        '  ·  colores: 1x ' + p.colores1 + '  4x ' + p.colores4 +
        '  ·  caja ocupada: actual ' + p.ocupaViejo.toFixed(1) + '%  B 4x ' + p.ocupa4.toFixed(1) + '%' +
        '  ·  fuera de silueta vieja: 1x ' + p.fuera1.toFixed(2) + '%  4x ' + p.fuera4.toFixed(2) + '%'
}));
rows.push({
  title: 'MAR - MOSAICO 3x3', sub: 'scenery.js:187 seaTile - baldosa de 64x64 logicos', zoom: 1,
  imgs: [{ label: 'ACTUAL', url: actuales.mar }, { label: 'B 4x (tile repetible por codigo)', url: data.esc.mosaico }],
  note: 'actual: baldosa de ' + actuales.medidas.mar + ' px  ·  B 4x: baldosa de 256 px (64 logicos x4), desplazamiento de media baldosa + mezcla de bordes'
});
rows.push({
  title: 'ISLA', sub: 'scenery.js:65 island - misma mascara landMask, solo cambia la textura', zoom: 1,
  imgs: [{ label: 'ACTUAL', url: actuales.isla }, { label: 'B 4x', url: swap.urls.isla }],
  note: 'isla logica ' + actuales.medidas.isla + '  ·  arena en el borde, selva adentro, espuma clara en el agua  ·  landAt: ' + swap.dif + ' diferencias en ' + swap.puntos + ' puntos'
});
rows.push({
  title: 'NUBE', sub: 'scenery.js:186 CLD - 5 nubes de 50-90 x 24-40 logicos', zoom: 1,
  imgs: [{ label: 'ACTUAL', url: actuales.nube }, { label: 'B 4x', url: swap.urls.nubes[0] }],
  note: 'nube logica ' + actuales.medidas.nube + '  ·  3 nubes B generadas, repartidas en las 5 posiciones'
});
rows.push({
  title: 'EN CONTEXTO - NIVEL 1 (DPR 3)', sub: 'jefe 1 + dos ZERO + jugador, en el juego real', zoom: 1, smooth: false,
  imgs: [{ label: 'HOY (sprites del juego)', url: 'data:image/png;base64,' + ctxHoy },
         { label: 'B 4x (reemplazado solo en memoria)', url: 'data:image/png;base64,' + ctxB4 }],
  note: 'QS=' + qsReal + ' px fisicos por pixel logico  ·  sombras regeneradas desde el sprite nuevo'
});

const sheet = await page2.evaluate(async ({ rows, qs }) => {
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + u.slice(0, 40))); i.src = u; });
  const PAD = 30, NAMEW = 250, GAP = 30, TAG = 22, HEAD = 104, Z = 1;
  const F = (px, bold) => (bold ? 'bold ' : '') + px + 'px monospace';
  const loaded = [];
  for (const r of rows) loaded.push({ r, ims: await Promise.all(r.imgs.map(i => load(i.url).then(im => ({ ...i, im })))) });
  const hs = loaded.map(o => Math.max(...o.ims.map(i => i.im.height * Z)) + TAG + 44);
  let CW = PAD * 2 + NAMEW;
  for (const o of loaded) CW = Math.max(CW, PAD * 2 + NAMEW + o.ims.reduce((a, i) => a + i.im.width * Z + GAP, 0));
  const H = PAD + 30 + HEAD + hs.reduce((a, b) => a + b, 0) + PAD;
  const sh = document.createElement('canvas');
  sh.width = CW; sh.height = H;
  const g = sh.getContext('2d');
  g.fillStyle = '#0a0d1c'; g.fillRect(0, 0, CW, H);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let y = PAD + 30;
  g.fillStyle = '#feae34'; g.font = F(26, true);
  g.fillText('ESCUADRON 1947 - ESTILO B (PIXEL ART 32 BITS) AL TAMANO DEL JUEGO', PAD, y);
  g.fillStyle = '#8f96a8'; g.font = F(14);
  g.fillText('Cada columna se dibuja en el rectangulo real del juego (logico x QS px fisicos, QS=' + qs + ' medido en el celular DPR 3) y la hoja lo magnifica x2 sin suavizado.', PAD, y + 26);
  g.fillText('Sin fondo -> recorte -> reduccion en pasos -> cuantizacion a 32 colores y alfa binaria. public/ NO fue modificado.', PAD, y + 46);
  y += HEAD;
  loaded.forEach((o, k) => {
    const r = o.r, rowH = hs[k];
    g.fillStyle = (k % 2) ? '#0d1122' : '#10142a';
    g.fillRect(PAD - 10, y - 28, CW - PAD * 2 + 20, rowH + 16);
    g.fillStyle = '#e8ecf5'; g.font = F(17, true);
    g.fillText(r.title, PAD, y);
    g.fillStyle = '#8f96a8'; g.font = F(12);
    g.fillText(r.sub, PAD, y + 18);
    g.fillStyle = '#5a6488'; g.font = F(12);
    g.fillText(r.note || '', PAD, y + 34);
    let x = PAD + NAMEW;
    for (const i of o.ims) {
      const iw = Math.round(i.im.width * Z), ih = Math.round(i.im.height * Z);
      g.fillStyle = i.label.startsWith('ACTUAL') || i.label.startsWith('HOY') ? '#8f96a8' : '#9ccc65';
      g.font = F(13, true);
      g.fillText(i.label, x, y);
      g.imageSmoothingEnabled = false;
      g.drawImage(i.im, x, y + TAG, iw, ih);
      g.imageSmoothingEnabled = true;
      g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1;
      g.strokeRect(x - .5, y + TAG - .5, iw + 1, ih + 1);
      x += iw + GAP;
    }
    y += rowH;
  });
  return sh.toDataURL('image/png');
}, { rows, qs: qsReal });
fs.writeFileSync(path.join(OUT, 'estiloB-prueba.png'), Buffer.from(sheet.split(',')[1], 'base64'));
await browser.close();

/* ---------- 5) salida de consola ---------- */
console.log('--- reduction de las piezas B ---');
for (const p of data.piezas) {
  console.log(p.label + '  ->  elegido ' + p.elegido);
  for (const c of p.cands) {
    const ok = c.ocupa4 >= p.ocupaViejo * .8 && c.fuera4 <= 10;
    console.log('   ' + c.file + '  caja ocupada: actual ' + p.ocupaViejo.toFixed(2) + '%  nuevo ' + c.ocupa4.toFixed(2) + '%  (' + (c.ocupa4 / p.ocupaViejo * 100).toFixed(0) + '% del actual)' +
      '   fuera de silueta: 1x ' + c.fuera1.toFixed(2) + '%  4x ' + c.fuera4.toFixed(2) + '%   colores 4x ' + c.colores4 + (ok ? '   CUMPLE' : '   no cumple'));
  }
}
console.log('--- escenario B ---');
console.log('   mar: baldosa 256x256 (64 logicos x4), mosaico 3x3 en la hoja  ·  islas repintadas: ' + swap.islas + '  ·  nubes: ' + actuales.medidas.nubes);
console.log('   landAt antes/despues: ' + swap.dif + ' diferencias en ' + swap.puntos + ' puntos  ·  mascara recalculada vs landMask: ' + swap.difMask + ' diferencias');
console.log('--- fila en contexto ---');
console.log('   QS real en el navegador (celular DPR 3): ' + qsReal + ' px fisicos por pixel logico');
console.log('   jugador en memoria: ' + swap.jugador + '   jefe: ' + swap.jefe + '   zero: ' + swap.zero + '   mar: ' + swap.mar);
const st = fs.statSync(path.join(OUT, 'estiloB-prueba.png'));
console.log('docs/img/estiloB-prueba.png ' + st.size + ' bytes');
console.log('--- consola del navegador ---');
console.log(logs.length ? logs.join('\n') : '(sin errores)');
