/* tools/maqueta2.mjs
   Maqueta parte 2: pantallas (titulo, menu, presentacion, kaneda, pausa/game over, final/ranking),
   hoja de efectos, poster y hoja resumen. NO toca public/.
     node tools/maqueta2.mjs
   Piezas: docs/img/maqueta/piezas/*.png (parte 1) + docs/img/concepto/originales/m2-*.png (generadas). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIG = path.join(ROOT, 'docs/img/concepto/originales');
const OUT = path.join(ROOT, 'docs/img/maqueta');
const PZ = path.join(OUT, 'piezas');
const K = 4, W = 256, H = 455;
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');

const LIB = `window.M = (() => {
  const K = ${K};
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const g2 = c => c.getContext('2d', { willReadFrequently: true });
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('load')); i.src = u; });
  const cv = im => { const c = mkc(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); return c; };
  const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const ruido = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (hsh(xi, yi) * (1 - u) + hsh(xi + 1, yi) * u) * (1 - v) + (hsh(xi, yi + 1) * (1 - u) + hsh(xi + 1, yi + 1) * u) * v; };
  function sinFondo(img, tol = 34) {
    const w = img.width, h = img.height, c = mkc(w, h), g = g2(c);
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, w, h).data, br = d[0], bg = d[1], bb = d[2], T = tol * tol;
    const near = i => { const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb; return dr * dr + dg * dg + db * db <= T; };
    const bgm = new Uint8Array(w * h), st = [];
    for (let x = 0; x < w; x++) st.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) st.push(y * w, y * w + w - 1);
    while (st.length) { const p = st.pop(); if (bgm[p] || !near(p * 4)) continue; bgm[p] = 1;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) st.push(p - 1); if (x < w - 1) st.push(p + 1); if (y > 0) st.push(p - w); if (y < h - 1) st.push(p + w); }
    for (let p = 0; p < w * h; p++) if (bgm[p]) d[p * 4 + 3] = 0;
    const halo = [];
    for (let p = 0; p < w * h; p++) if (!bgm[p] && d[p * 4 + 3] > 0) { const x = p % w, y = (p / w) | 0;
      if ((x > 0 && bgm[p - 1]) || (x < w - 1 && bgm[p + 1]) || (y > 0 && bgm[p - w]) || (y < h - 1 && bgm[p + w])) halo.push(p); }
    for (const p of halo) d[p * 4 + 3] = 0;
    g.putImageData(new ImageData(d, w, h), 0, 0); return c;
  }
  /* fondo de un cuadro: quita todos los colores que tocan el borde (marco negro + fondo gris) */
  function sinFondoBorde(c, tol = 24) {
    const w = c.width, h = c.height, g = g2(c), d = g.getImageData(0, 0, w, h).data, T = tol * tol, R = 8, hist = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < R || y < R || x >= w - R || y >= h - R) {
      const i = (y * w + x) * 4; if (!d[i + 3]) continue;
      const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; hist.set(k, (hist.get(k) || 0) + 1); }
    const tot = [...hist.values()].reduce((a, b) => a + b, 0) || 1;
    const cols = [...hist.entries()].filter(e => e[1] / tot > .06).map(e => [(e[0] >> 16) & 255, (e[0] >> 8) & 255, e[0] & 255]);
    const near = i => { for (const q of cols) { const dr = d[i] - q[0], dg = d[i + 1] - q[1], db = d[i + 2] - q[2]; if (dr * dr + dg * dg + db * db <= T) return true; } return false; };
    /* arranca del anillo de 3 px y recorre tambien lo ya transparente: el fondo gris queda encerrado por el marco */
    const bgm = new Uint8Array(w * h), st = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < R || y < R || x >= w - R || y >= h - R) st.push(y * w + x);
    while (st.length) { const p = st.pop(); if (bgm[p]) continue; bgm[p] = 1;
      if (d[p * 4 + 3] && near(p * 4)) d[p * 4 + 3] = 0;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) st.push(p - 1); if (x < w - 1) st.push(p + 1); if (y > 0) st.push(p - w); if (y < h - 1) st.push(p + w); }
    g.putImageData(new ImageData(d, w, h), 0, 0); return c;
  }
  /* % de pixeles opacos en el borde de 2 px de cada cuadro de una tira */
  function bordeOpaco(c, n, s) {
    const g = g2(c), h = c.height, out = [];
    for (let i = 0; i < n; i++) { const d = g.getImageData(i * s, 0, s, h).data; let op = 0, tot = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < s; x++) if (x < 2 || y < 2 || x >= s - 2 || y >= h - 2) { tot++; if (d[(y * s + x) * 4 + 3] > 0) op++; }
      out.push(+(100 * op / tot).toFixed(2)); }
    return out;
  }
  /* por cuadro: [pixeles opacos gris neutro (|r-g|<8, |g-b|<8, 40<r<140), los que estan conectados al borde del cuadro] */
  function grises(c, n, s) {
    const g = g2(c), h = c.height, out = [];
    for (let i = 0; i < n; i++) { const d = g.getImageData(i * s, 0, s, h).data, gr = new Uint8Array(s * h), v = new Uint8Array(s * h), st = [];
      for (let p = 0; p < s * h; p++) { const o = p * 4;
        if (d[o + 3] > 0 && Math.abs(d[o] - d[o + 1]) < 8 && Math.abs(d[o + 1] - d[o + 2]) < 8 && d[o] > 40 && d[o] < 140) gr[p] = 1; }
      for (let y = 0; y < h; y++) for (let x = 0; x < s; x++) if ((x == 0 || y == 0 || x == s - 1 || y == h - 1) && gr[y * s + x]) st.push(y * s + x);
      while (st.length) { const p = st.pop(); if (v[p]) continue; v[p] = 1; const x = p % s, y = (p / s) | 0;
        if (x > 0 && gr[p - 1]) st.push(p - 1); if (x < s - 1 && gr[p + 1]) st.push(p + 1); if (y > 0 && gr[p - s]) st.push(p - s); if (y < h - 1 && gr[p + s]) st.push(p + s); }
      let tot = 0, b = 0; for (let p = 0; p < s * h; p++) { tot += gr[p]; b += v[p]; }
      out.push([tot, b]); }
    return out;
  }
  function recortar(c) {
    const g = g2(c), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return c;
    const o = mkc(x1 - x0 + 1, y1 - y0 + 1);
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
  }
  const encaje = (s, bw, bh) => { const k = Math.min(bw / s.width, bh / s.height), dw = Math.max(1, Math.round(s.width * k)), dh = Math.max(1, Math.round(s.height * k)); return { dw, dh, dx: Math.round((bw - dw) / 2), dy: Math.round((bh - dh) / 2) }; };
  function reducir(src, bw, bh, estirar) {
    let cur = src;
    while (cur.width > bw * 2 && cur.height > bh * 2) { const nw = Math.max(bw, cur.width >> 1), nh = Math.max(bh, cur.height >> 1), t = mkc(nw, nh), tg = t.getContext('2d');
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high'; tg.drawImage(cur, 0, 0, nw, nh); cur = t; }
    const out = mkc(bw, bh), g = out.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (estirar) g.drawImage(cur, 0, 0, bw, bh); else { const f = encaje(cur, bw, bh); g.drawImage(cur, f.dx, f.dy, f.dw, f.dh); }
    return out;
  }
  function paleta(cols, max) {
    let boxes = [cols];
    while (boxes.length < max) { let bi = -1, br = -1, ch = 0;
      boxes.forEach((b, i) => { for (let c = 0; c < 3; c++) { let mn = 255, mx = 0; for (const p of b) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; } if (mx - mn > br) { br = mx - mn; bi = i; ch = c; } } });
      if (br <= 0 || bi < 0) break;
      const b = boxes[bi].slice().sort((p, q) => p[ch] - q[ch]), mid = b.length >> 1;
      boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid)); }
    return boxes.map(b => { let r = 0, g = 0, bl = 0; for (const p of b) { r += p[0]; g += p[1]; bl += p[2]; } const n = b.length || 1; return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)]; });
  }
  function cuantizar(c, maxCols) {
    const g = g2(c), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, hist = new Map();
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] >= 128) { const k = (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]; hist.set(k, (hist.get(k) || 0) + 1); }
    const cols = [...hist.keys()].map(k => [(k >> 16) & 255, (k >> 8) & 255, k & 255]);
    if (!cols.length) return c;
    const pal = paleta(cols, maxCols), cache = new Map();
    for (let i = 0; i < w * h; i++) { const o = i * 4;
      if (d[o + 3] < 128) { d[o + 3] = 0; continue; }
      const k = (d[o] << 16) | (d[o + 1] << 8) | d[o + 2]; let p = cache.get(k);
      if (!p) { let bd = 1e9; for (const q of pal) { const dd = (q[0] - d[o]) ** 2 + (q[1] - d[o + 1]) ** 2 + (q[2] - d[o + 2]) ** 2; if (dd < bd) { bd = dd; p = q; } } cache.set(k, p); }
      d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255; }
    g.putImageData(new ImageData(d, w, h), 0, 0); return c;
  }
  function tint(c, col) { const t = mkc(c.width, c.height), g = t.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height); return t; }
  /* divide una hoja en cols x rows por los huecos mas anchos */
  function dividir2(c, cols, rows) {
    const w = c.width, h = c.height, d = g2(c).getImageData(0, 0, w, h).data, ox = new Uint8Array(w), oy = new Uint8Array(h);
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 0) { ox[x] = 1; oy[y] = 1; }
    const cuts = (occ, n, lim) => { const gaps = []; let i = 0;
      while (i < lim) { if (!occ[i]) { let j = i; while (j < lim && !occ[j]) j++; if (i > 2 && j < lim - 2) gaps.push([i, j]); i = j; } else i++; }
      gaps.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])); return gaps.slice(0, n - 1).sort((a, b) => a[0] - b[0]); };
    const cx = cuts(ox, cols, w), cy = cuts(oy, rows, h), out = [];
    let y0 = 0;
    for (const [a, b] of cy.concat([[h, h]])) { let x0 = 0;
      for (const [p, q] of cx.concat([[w, w]])) { const o = mkc(p - x0, b - y0); o.getContext('2d').drawImage(c, x0, y0, p - x0, b - y0, 0, 0, p - x0, b - y0); out.push(recortar(o)); x0 = q; }
      y0 = b; }
    return out;
  }
  /* marco de 9 trozos: el borde queda a 1:1 y el interior se estira */
  function panel9(im, w, h, b) {
    const o = mkc(w * K, h * K), g = o.getContext('2d'), B = b * K, sw = im.width, sh = im.height, W2 = w * K, H2 = h * K;
    g.drawImage(im, 0, 0, B, B, 0, 0, B, B); g.drawImage(im, sw - B, 0, B, B, W2 - B, 0, B, B);
    g.drawImage(im, 0, sh - B, B, B, 0, H2 - B, B, B); g.drawImage(im, sw - B, sh - B, B, B, W2 - B, H2 - B, B, B);
    g.drawImage(im, B, 0, sw - 2 * B, B, B, 0, W2 - 2 * B, B); g.drawImage(im, B, sh - B, sw - 2 * B, B, B, H2 - B, W2 - 2 * B, B);
    g.drawImage(im, 0, B, B, sh - 2 * B, 0, B, B, H2 - 2 * B); g.drawImage(im, sw - B, B, B, sh - 2 * B, W2 - B, B, B, H2 - 2 * B);
    g.drawImage(im, B, B, sw - 2 * B, sh - 2 * B, B, B, W2 - 2 * B, H2 - 2 * B);
    return o;
  }
  function mapa(filas, pal) {
    const h = filas.length, w = filas[0].length, c = mkc(w * K, h * K), g = c.getContext('2d');
    filas.forEach((f, y) => [...f].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * K, y * K, K, K); } }));
    return c;
  }
  /* oleaje fino sobre el mar ya tileado, a resolucion logica */
  function oleaje(c) {
    const g = g2(c), w = c.width, h = c.height;
    for (let n = 0; n < 150; n++) { const x = Math.floor(hsh(n, 1) * w), y = Math.floor(hsh(n, 2) * h), len = 2 + Math.floor(hsh(n, 3) * 4);
      for (let j = 0; j < len; j++) { const px = (x + j) % w;
        g.fillStyle = j == 0 || j == len - 1 ? 'rgba(150,205,240,.6)' : 'rgba(196,232,250,.8)'; g.fillRect(px, y, 1, 1);
        if (hsh(n, 5) > .55) { g.fillStyle = 'rgba(16,52,110,.4)'; g.fillRect(px, (y + 1) % h, 1, 1); } } }
    return c;
  }
  return { K, mkc, g2, load, cv, sinFondo, sinFondoBorde, bordeOpaco, grises, recortar, reducir, cuantizar, tint, dividir2, panel9, mapa, oleaje, hsh, ruido };
})();`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 1820 } });
const logs = [];
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
page.on('console', m => { if (m.type() === 'error') logs.push('[error] ' + m.text()); });
await page.setContent('<body style="margin:0;background:#000"></body>');
await page.evaluate(LIB);
const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'public/fonts/PressStart2P.woff2')).toString('base64');
await page.evaluate(async (f) => { const ff = new FontFace('Press Start 2P', 'url(' + f + ')'); await ff.load(); document.fonts.add(ff); }, font);

/* ---------- 1) piezas nuevas ---------- */
const save = (name, url) => fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
const piezas = {};
for (const f of fs.readdirSync(PZ)) if (f.endsWith('.png')) piezas[f.replace('.png', '')] = b64(path.join(PZ, f));
const nuevos = await page.evaluate(async (src) => {
  const out = {}, bordes = {}, grises = {}, K = M.K, load = M.load;
  const hoja = async (f, cols, rows, celda) => { const im = await load(src[f]); const cs = M.dividir2(M.sinFondo(im, 40), cols, rows); return celda ? cs.map(c => M.sinFondoBorde(M.sinFondo(c, 60), 24)) : cs; };
  /* retratos: 6 en una hoja 3x2 */
  const r = await hoja('m2-A1.png', 3, 2), ids = ['b1', 'b2', 'b3', 'b4', 'b5', 'kaneda'];
  ids.forEach((id, i) => { const n = id == 'kaneda' ? 112 : 56, o = M.cuantizar(M.reducir(r[i], n * K, n * K), 28); out['retrato-' + id] = o.toDataURL('image/png'); });
  /* emblema del logo */
  out.emblema = M.cuantizar(M.reducir(M.recortar(M.sinFondo(await load(src['m2-A3.png']), 40)), 128 * K, 48 * K), 32).toDataURL('image/png');
  /* marco de panel */
  out.panel = M.cuantizar(M.reducir(await load(src['m2-A5.png']), 200 * K, 200 * K, true), 32).toDataURL('image/png');
  /* humo, chispas y destello dibujados por codigo (la hoja generada traia fondo y tramado): 4 cuadros de 24 */
  const lienzo = (n, s, id, fn) => { const o = M.mkc(n * s * K, s * K), g = o.getContext('2d');
    for (let i = 0; i < n; i++) fn(i, (x, y, col) => { if (x >= 2 && x < s - 2 && y >= 2 && y < s - 2) { g.fillStyle = col; g.fillRect((i * s + x) * K, y * K, K, K); } });
    bordes[id] = M.bordeOpaco(o, n, s * K); grises[id] = M.grises(o, n, s * K); return o.toDataURL('image/png'); };
  out.humo = lienzo(4, 24, 'humo', (f, px) => {
    const R = [7, 9, 10, 10][f], hueco = [.1, .3, .5, .68][f], cols = f < 2 ? ['#232733', '#3d4352', '#5c6474', '#858d9e'] : ['#3d4352', '#5c6474', '#858d9e', '#b4bbc9'];
    for (let y = 2; y < 22; y++) for (let x = 2; x < 22; x++) {
      const dx = x + .5 - 12, dy = y + .5 - 12, d = Math.hypot(dx, dy);
      const n = M.ruido(x / 3.4 + f * 7.1, y / 3.4 + f * 3.3) * .6 + M.hsh(x + f * 31, y + f * 17) * .4;
      if (d > R || n < hueco) continue;
      const b = .5 - (dx * .4 + dy * .6) / R + (n - .5) * .5;
      px(x, y, cols[Math.max(0, Math.min(3, Math.floor(b * 4)))]);
    }
  });
  out.chispas = lienzo(4, 24, 'chispas', (f, px) => {
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6 + M.hsh(k, 9) * .45, v = .75 + M.hsh(k, 4) * .5;
      const r0 = [1, 4, 7, 9][f] * v, r1 = [5, 9, 10, 10][f] * v, n = Math.max(1, Math.round(r1 - r0));
      for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * i / n;
        px(Math.floor(11.5 + Math.cos(a) * r), Math.floor(11.5 + Math.sin(a) * r), i < n * .5 ? ['#fffbe0', '#ffe478', '#feae34', '#f77622'][f] : ['#ffe478', '#feae34', '#f77622', '#a22633'][f]); }
    }
    if (f < 2) for (let y = 10; y < 14; y++) for (let x = 10; x < 14; x++) px(x, y, f ? '#fffbe0' : '#ffffff');
  });
  out.destello = lienzo(4, 24, 'destello', (f, px) => {
    if (f == 3) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .39, r = k % 2 ? 9 : 6;
      px(Math.floor(11.5 + Math.cos(a) * r), Math.floor(11.5 + Math.sin(a) * r), k % 2 ? '#3fa9e0' : '#b8f0ff'); } return; }
    const L = [6, 10, 0][f], nuc = [4, 7, 3][f];
    for (let y = 2; y < 22; y++) for (let x = 2; x < 22; x++) {
      const dx = Math.abs(x - 11.5), dy = Math.abs(y - 11.5), d = Math.max(dx, dy);
      if (dx + dy <= nuc) px(x, y, dx + dy <= nuc - 3 ? '#ffffff' : '#b8f0ff');
      else if (f == 2 && d >= 7.5 && d <= 9.5) px(x, y, '#3fa9e0');
      else if ((dx <= 1 || dy <= 1) && d <= L) px(x, y, dx <= 1 && dy <= 1 ? '#ffffff' : '#7ff0ff');
    }
  });
  /* explosiones dibujadas por codigo (la hoja generada m2-B1.png traia fondo gris que la clave de color no quita):
     destello blanco-amarillo -> bola de fuego irregular con nucleo amarillo, borde naranja/rojo y contorno oscuro
     -> fuego que se rompe en lenguas -> humo oscuro que se disipa. Luz arriba-izquierda. */
  const FUEGO = ['#a22633', '#f77622', '#feae34', '#ffe478', '#fffbe0'], BORDE = '#14101e';
  const explosion = (s, f, px) => {
    const c = s / 2, es = s / 7, R = s * [.3, .38, .44, .44, .4, .33][f], hueco = [0, 0, .12, .36, .5, .64][f];
    if (f == 0) {                                            // destello: nucleo blanco, halo palido y rayos
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const dx = Math.abs(x + .5 - c), dy = Math.abs(y + .5 - c), d = Math.hypot(dx, dy);
        if (dx + dy <= s * .2) px(x, y, '#ffffff');
        else if (dx + dy <= s * .3) px(x, y, '#fffbe0');
        else if ((dx <= 1 || dy <= 1) && d <= s * .44) px(x, y, '#ffe478');
        else if (Math.abs(dx - dy) <= 1 && d <= s * .28) px(x, y, '#fffbe0');
      }
      return;
    }
    const fuego = f <= 3, cols = fuego ? FUEGO : f == 4 ? ['#232733', '#3d4352', '#5c6474', '#858d9e'] : ['#3d4352', '#5c6474', '#858d9e', '#b4bbc9'], m = [];
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = x + .5 - c, dy = y + .5 - c, d = Math.hypot(dx, dy), n = M.ruido(x / es + f * 7.1, y / es + f * 3.3) * .6 + M.hsh(x + f * 31, y + f * 17) * .4;
      m.push(d <= R && n >= hueco ? { x, y, dx, dy, d, n } : null);
    }
    for (const p of m) {
      if (!p) continue;
      if (fuego && (p.x < 1 || p.y < 1 || p.x > s - 2 || p.y > s - 2 || !m[p.y * s + p.x - 1] || !m[p.y * s + p.x + 1] || !m[(p.y - 1) * s + p.x] || !m[(p.y + 1) * s + p.x])) { px(p.x, p.y, BORDE); continue; }
      const b = fuego ? (1 - (p.d + p.dx * .35 + p.dy * .5) / R) * cols.length + (p.n - .5) * 1.2 : (.5 - (p.dx * .4 + p.dy * .6) / R + (p.n - .5) * .5) * cols.length;
      px(p.x, p.y, cols[Math.max(0, Math.min(cols.length - 1, Math.floor(b)))]);
    }
  };
  out['explosion-chica'] = lienzo(6, 24, 'explosion-chica', (f, px) => explosion(24, f, px));
  out['explosion-grande'] = lienzo(6, 38, 'explosion-grande', (f, px) => explosion(38, f, px));
  return { out, bordes, grises };
}, Object.fromEntries(['m2-A1.png', 'm2-A3.png', 'm2-A5.png', 'm2-B3.png'].map(f => [f, b64(path.join(ORIG, f))])));
for (const [k, v] of Object.entries(nuevos.out)) { piezas[k] = v; save('piezas/' + k + '.png', v); }

/* ---------- 2) pantallas ---------- */
const P = piezas;
const pantallas = await page.evaluate(async ([P, lista]) => {
  const K = M.K, W = 256, H = 455, img = {};
  for (const k in P) img[k] = await M.load(P[k]);
  const out = {}, info = {};
  let logo = null;
  const texto = (g, s, x, y, px, col = '#f4f8fe', al = 'center') => {
    g.font = (px * K) + 'px "Press Start 2P", monospace'; g.textAlign = al; g.textBaseline = 'middle';
    g.fillStyle = '#10121c'; g.fillText(s, x * K + 2, y * K + 2); g.fillStyle = col; g.fillText(s, x * K, y * K);
  };
  /* logo de metal: bisel de 3 colores + degradado de acero + brillo diagonal */
  const metal = (g, s, x, y, px) => {
    const t = M.mkc(W * K, H * K), tg = t.getContext('2d');
    tg.font = (px * K) + 'px "Press Start 2P", monospace'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
    ['#a22633', '#f77622', '#feae34'].forEach((c, i) => { tg.fillStyle = c; tg.fillText(s, x * K + (2 - i) * K, y * K + (2 - i) * K); });
    tg.fillStyle = '#fff'; tg.fillText(s, x * K, y * K);
    tg.globalCompositeOperation = 'source-atop';
    const gr = tg.createLinearGradient(0, (y - px / 2) * K, 0, (y + px / 2) * K);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.42, 'rgba(226,236,250,.8)'); gr.addColorStop(.52, 'rgba(110,130,168,.85)'); gr.addColorStop(1, 'rgba(236,242,252,.92)');
    tg.fillStyle = gr; tg.fillRect(0, 0, W * K, H * K);
    tg.save(); tg.translate(x * K, y * K); tg.rotate(-.45); tg.fillStyle = 'rgba(255,255,255,.6)'; tg.fillRect(-px * K * 3, -px * K * .1, px * K * 6, px * K * .2); tg.restore();
    g.drawImage(t, 0, 0);
  };
  /* fondo de mar igual que la parte 1 */
  const fondo = (g, c) => {
    const mar = M.mkc(1024, 1024), mg = mar.getContext('2d');
    mg.drawImage(img.mar, 0, 0); mg.globalAlpha = .5; mg.drawImage(img.mar, 512, 512); mg.drawImage(img.mar, -512, 512); mg.drawImage(img.mar, 512, -512); mg.drawImage(img.mar, -512, -512);
    M.cuantizar(mar, 16);
    for (let y = 0; y < H * K; y += 1024) for (let x = 0; x < W * K; x += 1024) g.drawImage(mar, x, y);
    const tono = M.mkc(W, H), tg = tono.getContext('2d'), td = tg.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = M.ruido(x / 42, y / 42) * .7 + M.ruido(x / 15 + 9, y / 15 + 3) * .3, i = (y * W + x) * 4;
      if (n < .42) { td.data[i] = 8; td.data[i + 1] = 28; td.data[i + 2] = 66; td.data[i + 3] = n < .32 ? 60 : 34; }
      else if (n > .6) { td.data[i] = 70; td.data[i + 1] = 160; td.data[i + 2] = 210; td.data[i + 3] = n > .7 ? 46 : 26; } }
    tg.putImageData(td, 0, 0); g.drawImage(tono, 0, 0, W * K, H * K); M.cuantizar(c, 20);
  };
  const pon = (g, id, cx, cy, o = {}) => {
    const im = img[id], w = im.width, h = im.height, fw = o.cuadro ? w / (o.n || 1) : w, x = Math.round(cx * K - fw / 2), y = Math.round(cy * K - h / 2);
    if (o.sombra !== false && !o.cuadro) { g.globalAlpha = .32; g.drawImage(M.tint(im, '#04101e'), x + 8, y + 12); g.globalAlpha = 1; }
    if (o.cuadro) g.drawImage(im, o.cuadro * fw, 0, fw, im.height, x, y, fw, h); else g.drawImage(im, x, y);
  };
  const nube = (g, id, x, y, a = .86) => { g.globalAlpha = a; g.drawImage(img[id], x * K, y * K); g.globalAlpha = 1; };
  const hud = (g, c, jefe) => {
    g.drawImage(img['hud-superior'], 0, 0); g.drawImage(img['hud-inferior'], 0, (H - 16) * K);
    [['SCORE', 30, 8], ['012400', 67, 8], ['HI', 104, 8], ['050000', 132, 8], ['POWER 3', 46, 447], ['VIDAS 3', 111, 447], ['RIZOS 2', 190, 447]].forEach(r => texto(g, r[0], r[1], r[2], 6));
  };
  const panel = (g, x, y, w, h) => g.drawImage(M.panel9(img.panel, w, h, 12), x * K, y * K);
  const velo = (g, a) => { g.fillStyle = 'rgba(6,8,22,' + a + ')'; g.fillRect(0, 0, W * K, H * K); };
  const boton = (g, x, y, w, h, label, sel, col) => {
    g.fillStyle = sel ? 'rgba(254,174,52,.22)' : 'rgba(8,10,26,.74)'; g.fillRect(x * K, y * K, w * K, h * K);
    g.strokeStyle = sel ? '#feae34' : (col || '#5a6488'); g.lineWidth = K; g.strokeRect((x + .5) * K, (y + .5) * K, (w - 1) * K, (h - 1) * K);
    texto(g, label, x + w / 2, y + h / 2 + 3, 8, sel ? '#feae34' : '#e8ecf5');
  };
  /* escena de juego de fondo (jefe) para las pantallas superpuestas */
  const escena = (g, c, conJefe) => {
    fondo(g, c);
    pon(g, 'isla-3', 34, 396, { sombra: false });
    nube(g, 'nube-3', 6, 240); nube(g, 'nube-1', 200, 300);
    if (conJefe) { pon(g, 'jefe', 128, 96); for (let a = 0; a < 5; a++) pon(g, 'bala-jefe', 128 + (a - 2) * 26, 208 + Math.abs(a - 2) * 8, { sombra: false }); }
    pon(g, 'jugador', 128, 398);
    for (const y of [366, 340, 314]) pon(g, 'bala-jugador', 128, y, { sombra: false });
    hud(g, c);
  };
  /* ---------- 4-titulo ---------- */
  {
    const c = M.mkc(W * K, H * K), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    fondo(g, c);
    nube(g, 'nube-2', 14, 214); nube(g, 'nube-1', 186, 168);
    pon(g, 'isla-1', 62, 330, { sombra: false }); pon(g, 'isla-2', 196, 100, { sombra: false });
    velo(g, .45);
    pon(g, 'emblema', 128, 86, { sombra: false });
    metal(g, 'ESCUADRON', 128, 150, 22); metal(g, '1947', 128, 196, 40);
    /* el mismo logo, recortado, para el poster */
    const lg = M.mkc(W * K, H * K), lgg = lg.getContext('2d');
    pon(lgg, 'emblema', 128, 86, { sombra: false }); metal(lgg, 'ESCUADRON', 128, 150, 22); metal(lgg, '1947', 128, 196, 40);
    logo = M.recortar(lg);
    g.globalAlpha = .32; g.drawImage(M.tint(img.jugador, '#04101e'), (128 - 36) * K + 8, 250 * K + 12); g.globalAlpha = 1;
    g.drawImage(img.jugador, (128 - 36) * K, 250 * K);
    texto(g, 'HI-SCORE 0050000', 128, 20, 8, '#feae34');
    texto(g, 'PULSA ENTER', 128, 330, 8, '#fff');
    texto(g, '1947 ESCUADRON SOFT', 128, 386, 8, '#5a6488');
    out['4-titulo.png'] = c.toDataURL('image/png');
  }
  /* ---------- 5-menu ---------- */
  {
    const c = M.mkc(W * K, H * K), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    fondo(g, c); nube(g, 'nube-2', 150, 400, .8); velo(g, .5);
    pon(g, 'emblema', 128, 52, { sombra: false });
    metal(g, 'ESCUADRON', 128, 100, 16); metal(g, '1947', 128, 134, 28);
    panel(g, 36, 168, 184, 104);
    ['COMENZAR', 'CONTROLES', 'OPCIONES', 'MEJORES 10'].forEach((s, i) => {
      const y = 186 + i * 20, sel = i == 0;
      if (sel) { g.imageSmoothingEnabled = true; g.drawImage(img.jugador, 50 * K, (y - 6) * K, 14 * K, 13 * K); g.imageSmoothingEnabled = false; }
      texto(g, s, 134, y, 8, sel ? '#feae34' : '#b8c4e0');
    });
    out['5-menu.png'] = c.toDataURL('image/png');
  }
  /* ---------- 6-presentacion ---------- */
  {
    const c = M.mkc(W * K, H * K), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    escena(g, c, true);
    panel(g, 12, 58, 232, 100);
    g.drawImage(img['retrato-b1'], 20 * K, 66 * K);
    texto(g, 'HALCON VERDE', 84, 84, 8, '#feae34', 'left');
    texto(g, 'PILOTO HALCON', 84, 98, 8, '#9ccc65', 'left');
    texto(g, '¿Un solo avión? Esto va a', 128, 130, 8, '#fff');
    texto(g, 'ser rápido.', 128, 141, 8, '#fff');
    out['6-presentacion.png'] = c.toDataURL('image/png');
  }
  /* ---------- 7-kaneda ---------- */
  {
    const c = M.mkc(W * K, H * K), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#040206'; g.fillRect(0, 0, W * K, H * K);
    const oy = 47, bx = 72, by = 32 + oy;
    texto(g, 'JEFE SECRETO', 128, 24 + Math.round(oy * .2), 8, '#e43b44');
    const q = g.createRadialGradient((bx + 56) * K, (by + 56) * K, 4 * K, (bx + 56) * K, (by + 56) * K, 112 * .9 * K);
    q.addColorStop(0, 'rgba(158,18,28,.8)'); q.addColorStop(.55, 'rgba(74,6,14,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q; g.fillRect((bx - 40) * K, (by - 40) * K, (112 + 80) * K, (112 + 80) * K);
    g.drawImage(M.tint(img['retrato-kaneda'], '#0a0710'), bx * K, by * K);
    const rojo = M.mkc(112 * K, 112 * K), rg = rojo.getContext('2d');
    rg.drawImage(img['retrato-kaneda'], 0, 0); rg.globalCompositeOperation = 'source-atop'; rg.fillStyle = 'rgba(226,64,48,.62)'; rg.fillRect(0, 0, 112 * K, 112 * K);
    const r = 112 * .78 * K, cx = (bx + 56) * K, cy = (by + 56) * K;
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.drawImage(rojo, bx * K, by * K); g.restore();
    g.strokeStyle = 'rgba(255,140,100,.9)'; g.lineWidth = K; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(228,59,68,.35)'; g.lineWidth = 3 * K; g.beginPath(); g.arc(cx, cy, r + 3 * K, 0, 7); g.stroke();
    texto(g, 'KANEDA', 128, 170 + oy, 20, '#ffe478');
    texto(g, '¡Por fin un digno oponente!', 128, 194 + oy, 8, '#fff');
    out['7-kaneda.png'] = c.toDataURL('image/png');
  }
  /* ---------- 8-pausa-gameover ---------- */
  {
    const c = M.mkc(W * K, H * K), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    escena(g, c, false); velo(g, .6);
    /* mitad superior: PAUSA */
    texto(g, 'PAUSA', 128, 60, 16, '#fff');
    panel(g, 36, 78, 184, 84);
    ['CONTINUAR', 'OPCIONES', 'SALIR AL MENU'].forEach((s, i) => {
      const y = 100 + i * 20, sel = i == 0;
      if (sel) { g.imageSmoothingEnabled = true; g.drawImage(img.jugador, 50 * K, (y - 6) * K, 14 * K, 13 * K); g.imageSmoothingEnabled = false; }
      texto(g, s, 134, y, 8, sel ? '#feae34' : '#b8c4e0');
    });
    g.fillStyle = '#feae34'; g.fillRect(0, 200 * K, W * K, K);
    /* mitad inferior: GAME OVER / CONTINUAR */
    const T0 = 208;
    texto(g, 'GAME OVER', 128, T0 + 16, 16, '#e43b44');
    texto(g, 'CONTINUAR?', 128, T0 + 46, 12, '#fff');
    texto(g, 'FICHAS: 2', 128, T0 + 72, 8, '#ffe478');
    texto(g, '9', 128, T0 + 116, 28, '#9ccc65');
    boton(g, 34, T0 + 140, 188, 32, 'CONTINUAR (ENTER)', true, '#3fa9e0');
    boton(g, 34, T0 + 178, 188, 32, 'TERMINAR', false);
    texto(g, 'NIVEL 3 · PUNTAJE 0012400', 128, T0 + 224, 8, '#8f96a8');
    out['8-pausa-gameover.png'] = c.toDataURL('image/png');
  }
  /* ---------- 9-final-ranking ---------- */
  {
    const c = M.mkc(W * K, H * K), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    escena(g, c, false); velo(g, .8);
    /* PUNTAJE FINAL */
    texto(g, 'PUNTAJE FINAL', 128, 14, 14, '#feae34');
    texto(g, 'NUEVO RECORD!', 128, 32, 8, '#9ccc65');
    panel(g, 18, 42, 220, 84);
    [['NIVEL ALCANZADO', 'NIVEL 3', '#fff'], ['PUNTAJE', '0012400', '#9ccc65'], ['HI-SCORE', '0050000', '#feae34'], ['FICHAS USADAS', '1/3', '#fff']]
      .forEach((r, i) => { texto(g, r[0], 30, 56 + i * 18, 8, '#b8c4e0', 'left'); texto(g, r[1], 226, 56 + i * 18, 8, r[2], 'right'); });
    ['COMPARTIR', 'REINTENTAR', 'RANKING', 'MENU'].forEach((s, i) => boton(g, 34, 132 + i * 22, 188, 18, s, i == 0, i == 0 ? '#3fa9e0' : i == 2 ? '#7ff0ff' : null));
    g.fillStyle = '#feae34'; g.fillRect(0, 222 * K, W * K, K);
    /* MEJORES 10 */
    texto(g, 'MEJORES 10', 128, 238, 16, '#feae34');
    texto(g, '#', 44, 258, 8, '#5a6488', 'right'); texto(g, 'NOMBRE', 56, 258, 8, '#5a6488', 'left'); texto(g, 'PUNTAJE', 210, 258, 8, '#5a6488', 'right');
    const top = [['1', 'SEBAS', '312400', 1], ['2', 'ACE47', '245000', 0], ['3', 'MAURO', '198300', 1], ['4', 'NIEBLA', '154000', 0], ['5', 'CORSAR', '120500', 0],
      ['6', 'PILOTO', '98400', 0], ['7', 'HALCON', '76500', 0], ['8', 'RIZO', '61200', 0], ['9', 'NUEVE', '44800', 0], ['10', 'RECRUT', '25000', 0]];
    top.forEach((r, i) => { const y = 272 + i * 12;
      if (i % 2) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(20 * K, (y - 6) * K, 216 * K, 12 * K); }
      texto(g, r[0], 44, y, 8, r[0] == '1' ? '#feae34' : '#b8c4e0', 'right'); texto(g, r[1], 56, y, 8, '#fff', 'left'); texto(g, r[2], 210, y, 8, '#9ccc65', 'right'); });
    g.fillStyle = '#feae34'; g.fillRect(0, 392 * K, W * K, K);
    /* carga de nombre */
    texto(g, 'TU NOMBRE', 128, 404, 8, '#feae34');
    for (let i = 0; i < 5; i++) { const X = 48 + i * 32, sel = i == 0;
      g.fillStyle = sel ? 'rgba(254,174,52,.22)' : 'rgba(8,10,26,.8)'; g.fillRect(X * K, 412 * K, 28 * K, 24 * K);
      g.strokeStyle = sel ? '#feae34' : '#5a6488'; g.lineWidth = K; g.strokeRect((X + .5) * K, 412.5 * K, 27 * K, 23 * K);
      texto(g, 'ABCDE'[i], X + 14, 424, 12, sel ? '#fff' : '#b8c4e0'); }
    boton(g, 34, 440, 92, 14, 'ACEPTAR', true); boton(g, 130, 440, 92, 14, 'CANCELAR', false);
    out['9-final-ranking.png'] = c.toDataURL('image/png');
  }
  /* ---------- 10-efectos ---------- */
  {
    const c = M.mkc(W * K, H * K), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#0b1626'; g.fillRect(0, 0, W * K, H * K);
    const tira = (id, n, s, x, y) => { for (let i = 0; i < n; i++) g.drawImage(img[id], i * s * K, 0, s * K, s * K, (x + i * (s + 2)) * K, y * K, s * K, s * K); };
    texto(g, 'EXPLOSION CHICA 24x24', 128, 10, 8, '#b8c4e0'); tira('explosion-chica', 6, 24, 46, 18);
    texto(g, 'EXPLOSION GRANDE 38x38', 128, 52, 8, '#b8c4e0'); tira('explosion-grande', 6, 38, 6, 60);
    texto(g, 'HUMO', 68, 108, 8, '#b8c4e0'); texto(g, 'CHISPAS', 188, 108, 8, '#b8c4e0');
    tira('humo', 4, 24, 16, 116); tira('chispas', 4, 24, 136, 116);
    texto(g, 'DESTELLO DE IMPACTO', 128, 150, 8, '#b8c4e0'); tira('destello', 4, 24, 76, 158);
    /* disparos por nivel de power (player.js fire) */
    texto(g, 'DISPAROS POR POWER', 128, 190, 8, '#b8c4e0');
    const celdas = [], rotulos = [];
    let bb = null;
    const marca = (x0, y0, x1, y1) => { bb[0] = Math.min(bb[0], x0); bb[1] = Math.min(bb[1], y0); bb[2] = Math.max(bb[2], x1); bb[3] = Math.max(bb[3], y1); };
    const bala = (x, y, a, s = 1) => { g.save(); g.translate(x * K, y * K); g.rotate(a); g.drawImage(img['bala-jugador'], -1.5 * s * K, -4.5 * s * K, 3 * s * K, 9 * s * K); g.restore(); marca(x - 5 * s, y - 5 * s, x + 5 * s, y + 5 * s); };
    const misil = M.mapa(['..K..', '.KWK.', 'KWWWK', 'KWRWK', 'KWRWK', 'KWWWK', 'KSSSK', 'KOSOK', 'KOOKO', '.OO..', '..O..'], { K: '#1c1408', W: '#f4f8fe', R: '#e43b44', S: '#9aa7c0', O: '#feae34' });
    for (let pw = 1; pw <= 8; pw++) {
      const cx = 34 + ((pw - 1) % 4) * 62, cy = 222 + Math.floor((pw - 1) / 4) * 62;
      bb = [cx - 7, cy + 12, cx + 7, cy + 25];
      g.imageSmoothingEnabled = true; g.drawImage(img.jugador, (cx - 7) * K, (cy + 12) * K, 14 * K, 13 * K); g.imageSmoothingEnabled = false;
      bala(cx - 3, cy + 2, 0); bala(cx + 3, cy + 2, 0);
      if (pw >= 2) { bala(cx - 7, cy - 6, -.12); bala(cx + 7, cy - 6, .12); }
      if (pw >= 3) { bala(cx - 11, cy - 12, -.26, .8); bala(cx + 11, cy - 12, .26, .8); }
      if (pw >= 4) bala(cx, cy - 14, 0, pw >= 8 ? 1.6 : 1.2);
      if (pw >= 6) { bala(cx - 13, cy - 18, -.42, .7); bala(cx + 13, cy - 18, .42, .7); }
      if (pw >= 5) { const n = pw >= 7 ? 2 : 1; for (let i = 0; i < n; i++) { const mx = cx + (n == 2 ? (i ? 9 : -9) : 9) - 2.5; g.drawImage(misil, mx * K, (cy - 2) * K); marca(mx, cy - 2, mx + 5, cy + 9); } }
      texto(g, 'PW ' + pw, cx, cy + 34, 8, pw >= 5 ? '#7ff0ff' : '#feae34');
      celdas.push(bb); rotulos.push([cx - 16, cy + 30, cx + 16, cy + 38]);
    }
    texto(g, 'MISIL', 30, 328, 8, '#b8c4e0'); g.drawImage(misil, 27 * K, 334 * K);
    texto(g, 'BALAS ENEMIGAS', 150, 328, 8, '#b8c4e0');
    for (let i = 0; i < 3; i++) { pon(g, 'bala-enemiga', 110 + i * 16, 340, { sombra: false }); pon(g, 'bala-jefe', 180 + i * 16, 340, { sombra: false }); }
    /* items (render.js:223-261) */
    texto(g, 'ITEMS', 128, 354, 8, '#b8c4e0');
    const ico = M.mkc(24 * K, 25 * K), ig = ico.getContext('2d');
    const icoacc = (fase) => {
      const CX = 12, CY = 12.5, STOPS = [[162, 38, 51], [247, 118, 34], [254, 174, 52], [255, 246, 200]];
      const estela = t => { let i = 0; while (i < 2 && t > (i + 1) / 3) i++; const u = Math.max(0, Math.min(1, (t - (i + 1) / 3) * 3)), a = STOPS[i], b = STOPS[i + 1]; return 'rgb(' + a.map((v, k) => Math.round(v + (b[k] - v) * u)).join(',') + ')'; };
      const A0 = (10 + fase * 360) * Math.PI / 180, A1 = A0 + 300 * Math.PI / 180;
      for (let j = 0; j < 25; j++) for (let i = 0; i < 24; i++) {
        const dx = i + .5 - CX, dy = j + .5 - CY, d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx);
        while (a < A0) a += 2 * Math.PI; if (a > A1) continue;
        const t = (a - A0) / (A1 - A0), w = t > .55 ? 2 : 1;
        if (d > 9.5 - w && d <= 9.5) { ig.fillStyle = estela(t); ig.fillRect(i * K, j * K, K, K); } }
      const PL = ['....w....', '...www...', '.r.wbw.r.', 'wwwwwwwww', '.s.www.s.', '.s..w..s.', '...sss...'], PC = { w: '#e6ebf5', s: '#9aa7c0', b: '#3fa9e0', r: '#e43b44' };
      PL.forEach((row, j) => [...row].forEach((ch, i) => { if (ch != '.') { ig.fillStyle = PC[ch]; ig.fillRect((8 + i) * K, (9 + j) * K, K, K); } }));
      [[2, 5], [3, 5], [3, 3], [4, 3], [5, 1], [6, 1]].forEach(m => { ig.fillStyle = '#ffe478'; ig.fillRect(m[0] * K, m[1] * K, K, K); });
      return ico;
    };
    icoacc(0);
    const item = (k, cx, cy) => {
      const cc = k == 'P' ? ['#ff8a5a', '#e43b44', '#7a1a24'] : k == 'C' ? ['#d7bcff', '#7a4bd0', '#2a1550'] : k == 'L' ? ['#c8ffd8', '#3fbf6a', '#124a28'] : ['#fff3a0', '#feae34', '#8a5a10'];
      const big = k == 'C', X = cx * K, Y = cy * K;
      g.fillStyle = '#14101e'; g.beginPath(); g.arc(X, Y, (big ? 11.5 : 7.5) * K, 0, 7); g.fill();
      const q = g.createRadialGradient(X - 2.5 * K, Y - 2.5 * K, .5 * K, X, Y, (big ? 10 : 7) * K);
      q.addColorStop(0, '#fff'); q.addColorStop(.3, cc[0]); q.addColorStop(.75, cc[1]); q.addColorStop(1, cc[2]);
      g.fillStyle = q; g.beginPath(); g.arc(X, Y, (big ? 10 : 6.5) * K, 0, 7); g.fill();
      if (k == 'L') { g.imageSmoothingEnabled = true; g.drawImage(img.jugador, X - 7 * K, Y - 4.2 * K, 14 * K, 8.4 * K); g.imageSmoothingEnabled = false; }
      else if (k == 'C') { g.globalAlpha = .65; g.strokeStyle = '#ffe478'; g.lineWidth = 1.5 * K; g.beginPath(); g.arc(X, Y, 13 * K, 0, 7); g.stroke(); g.globalAlpha = 1;
        g.drawImage(ico, X - ico.width * .4, Y - ico.height * .4, ico.width * .8, ico.height * .8); }
      else texto(g, k == 'M' ? '$' : k, cx + .5, cy + 4, 8, '#fff');
    };
    item('P', 40, 370); item('M', 88, 370); item('C', 140, 370); item('L', 192, 370);
    texto(g, 'P', 40, 386, 8, '#5a6488'); texto(g, 'M ($)', 88, 386, 8, '#5a6488'); texto(g, 'C', 140, 386, 8, '#5a6488'); texto(g, 'L 1UP', 192, 386, 8, '#5a6488');
    /* accion unica (loop) + botones tactiles (input.js:199-216) */
    texto(g, 'ACCION UNICA', 64, 402, 8, '#b8c4e0');
    for (let i = 0; i < 4; i++) g.drawImage(icoacc(i / 4), (10 + i * 27) * K, 410 * K);
    texto(g, 'BOTONES TACTILES', 180, 402, 8, '#b8c4e0');
    const btn = (cx, cy, r, col, ico2) => { const X = cx * K, Y = cy * K, R = r * K;
      g.fillStyle = 'rgba(8,11,26,.40)'; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
      g.strokeStyle = 'rgba(232,236,245,.66)'; g.lineWidth = K; g.beginPath(); g.arc(X, Y, R + .5 * K, 0, 7); g.stroke();
      g.strokeStyle = col; g.lineWidth = 2 * K; g.beginPath(); g.arc(X, Y, R - 1.5 * K, 0, 7); g.stroke(); ico2(X, Y, R); };
    btn(146, 422, 15, '#3fa9e0', (X, Y, R) => g.drawImage(ico, X - ico.width * .8, Y - ico.height * .8, ico.width * 1.6, ico.height * 1.6));
    btn(190, 422, 15, '#feae34', (X, Y, R) => { g.fillStyle = '#e8ecf5'; g.fillRect(X - R * .26, Y - R * .34, R * .2, R * .68); g.fillRect(X + R * .06, Y - R * .34, R * .2, R * .68); });
    btn(234, 422, 15, '#5f9e3a', (X, Y, R) => { const s = R / 16; g.fillStyle = '#e8ecf5'; g.fillRect(X - 6 * s, Y - 2.5 * s, 2.5 * s, 5 * s);
      g.beginPath(); g.moveTo(X - 3.5 * s, Y - 2.5 * s); g.lineTo(X + .5 * s, Y - 5.5 * s); g.lineTo(X + .5 * s, Y + 5.5 * s); g.lineTo(X - 3.5 * s, Y + 2.5 * s); g.closePath(); g.fill();
      g.strokeStyle = '#e8ecf5'; g.lineWidth = 1.5 * s; for (const q of [3.4, 5.6]) { g.beginPath(); g.arc(X + s, Y, q * s, -.85, .85); g.stroke(); } });
    texto(g, 'ESCALA X4 - 256x455 LOGICOS', 128, 446, 8, '#5a6488');
    /* ningun rotulo PW puede quedar pisado por los disparos de otra celda */
    const pisados = [];
    rotulos.forEach((r, i) => celdas.forEach((cc, j) => { if (r[0] < cc[2] && cc[0] < r[2] && r[1] < cc[3] && cc[1] < r[3]) pisados.push('PW ' + (i + 1) + ' x celda ' + (j + 1)); }));
    info.efectos = { rotulos, celdas, pisados };
    out['10-efectos.png'] = c.toDataURL('image/png');
  }
  /* ---------- 11-poster (1080x1920) ---------- */
  {
    const c = M.mkc(1080, 1920), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const ESC = 1080 / (W * K);                       // 1.055: el lienzo logico 256x455 entra justo
    const base = M.mkc(W * K, H * K), bg = base.getContext('2d'); bg.imageSmoothingEnabled = false;
    fondo(bg, base);
    g.save(); g.scale(ESC, ESC); g.drawImage(base, 0, 0); g.restore();
    /* escena: jefe, P-38 del jugador, islas y explosiones sobre el mar, en su propia banda */
    const SW = 256, SH = 150, sc = M.mkc(SW * K, SH * K), sg = sc.getContext('2d'); sg.imageSmoothingEnabled = false;
    nube(sg, 'nube-2', 8, 8); nube(sg, 'nube-3', 136, 86, .8);
    pon(sg, 'isla-1', 56, 44, { sombra: false }); pon(sg, 'isla-2', 200, 108, { sombra: false });
    pon(sg, 'jefe', 128, 58);
    for (let i = 0; i < 5; i++) pon(sg, 'bala-jugador', 128 + (i - 2) * 9, 124 - Math.abs(i - 2) * 5, { sombra: false });
    pon(sg, 'explosion-grande', 62, 92, { cuadro: 2, n: 6, sombra: false });
    pon(sg, 'explosion-chica', 198, 54, { cuadro: 3, n: 6, sombra: false });
    pon(sg, 'jugador', 128, 134);
    /* titulo: el mismo logo de 4-titulo.png, una sola vez, a 3 px por pixel logico */
    const LW = Math.round(logo.width * .75), LH = Math.round(logo.height * .75), yLogo = 40;
    const yEsc = yLogo + LH + 20, escH = Math.round(SH * K * ESC);
    g.drawImage(logo, Math.round((1080 - LW) / 2), yLogo, LW, LH);
    g.drawImage(sc, 0, yEsc, 1080, escH);
    g.fillStyle = 'rgba(8,10,26,.78)'; g.fillRect(0, yEsc + escH, 1080, 1920 - yEsc - escH);
    /* textos reales de public/js/share.js */
    const caja = (s, x, y, px, al) => { g.font = px + 'px "Press Start 2P", monospace'; g.textAlign = al || 'center'; g.textBaseline = 'alphabetic';
      const m = g.measureText(s), x0 = al == 'left' ? x : x - m.width / 2;
      return [Math.round(x0), Math.round(y - m.actualBoundingBoxAscent), Math.round(x0 + m.width), Math.round(y + m.actualBoundingBoxDescent)]; };
    const T = (s, x, y, px, col, al) => { const b = caja(s, x, y, px, al);
      g.fillStyle = '#14101e'; g.fillText(s, x + 3, y + 3); g.fillStyle = col; g.fillText(s, x, y); return b; };
    const SCORE = '12400', NIVEL = 3;                 // share.js:173 y share.js:196
    const yL = yEsc + escH + 70;
    const bLabel = T('PUNTAJE', 540, yL, 42, '#b8c4e0');
    let fs = 230; g.font = fs + 'px "Press Start 2P", monospace'; g.textAlign = 'center';
    while (g.measureText(SCORE).width > 960 && fs > 40) { fs -= 4; g.font = fs + 'px "Press Start 2P", monospace'; }      // margen >= 40 px a cada lado
    const scoreW = g.measureText(SCORE).width, yS = yL + fs + 14;
    const bScore = T(SCORE, 540, yS, fs, '#9ccc65');
    g.fillStyle = '#feae34'; g.fillRect(400, yS + 26, 280, 5);
    const parts = [['NIVEL ' + NIVEL, '#ffe478'], ['· COSTA EN LLAMAS', '#ffffff'], ['· RECRUTA', '#b8c4e0']];   // LV[2].n (config.js:39), rankOf (share.js:19)
    let ss = 34, w = 0; g.font = ss + 'px "Press Start 2P", monospace';
    for (const p of parts) w += g.measureText(p[0]).width;
    while (w > 1010 && ss > 18) { ss -= 2; g.font = ss + 'px "Press Start 2P", monospace'; w = 0; for (const p of parts) w += g.measureText(p[0]).width; }
    let X = 540 - w / 2, bSub = null;
    for (const p of parts) { const b = T(p[0], X, yS + 110, ss, p[1], 'left');
      bSub = bSub ? [Math.min(bSub[0], b[0]), Math.min(bSub[1], b[1]), Math.max(bSub[2], b[2]), Math.max(bSub[3], b[3])] : b; X += g.measureText(p[0]).width; }
    const bCta = T('¿ME SUPERAS?', 540, yS + 190, 56, '#feae34');   // share.js:221
    g.fillStyle = 'rgba(8,10,26,.92)'; g.fillRect(60, 1696, 960, 148);
    g.strokeStyle = '#3fa9e0'; g.lineWidth = 5; g.strokeRect(62.5, 1698.5, 955, 143);
    const HOST = 'escuadron1947-sebas.web.app';                // share.js:229-232
    let usz = 44; g.font = usz + 'px "Press Start 2P", monospace'; g.textAlign = 'center';
    while (g.measureText(HOST).width > 912 && usz > 18) { usz -= 2; g.font = usz + 'px "Press Start 2P", monospace'; }   // margen >= 24 px a cada lado del panel de 960
    const hostW = g.measureText(HOST).width;
    T('https://', 540, 1742, 24, '#7ff0ff'); T(HOST, 540, 1806, usz, '#fff');   // share.js:228-230
    g.fillStyle = '#14101e'; g.fillRect(0, 1864, 1080, 56); g.fillStyle = '#2f6ea5'; g.fillRect(0, 1864, 1080, 6);
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#feae34' : '#a22633'; g.fillRect(30 + i * 86, 1882, 56, 22); }
    const bl = { titulo: [Math.round((1080 - LW) / 2), yLogo, Math.round((1080 + LW) / 2), yLogo + LH], escena: [0, yEsc, 1080, yEsc + escH],
      puntaje: [Math.min(bLabel[0], bScore[0]), bLabel[1], Math.max(bLabel[2], bScore[2]), bScore[3]], sub: bSub, cta: bCta, link: [60, 1696, 1020, 1844] };
    const nb = Object.keys(bl), chocan = [];
    for (let i = 0; i < nb.length; i++) for (let j = i + 1; j < nb.length; j++) { const p = bl[nb[i]], q = bl[nb[j]];
      if (p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]) chocan.push(nb[i] + ' x ' + nb[j]); }
    info.poster = { bloques: bl, chocan, puntaje: { texto: SCORE, fuente: fs, ancho: Math.round(scoreW), margen: Math.round((1080 - scoreW) / 2) }, subFuente: ss, host: { texto: HOST, fuente: usz, ancho: Math.round(hostW), margen: Math.round((960 - hostW) / 2) } };
    out['11-poster.png'] = c.toDataURL('image/png');
  }
  return { out, info };
}, [P, null]);
for (const [n, u] of Object.entries(pantallas.out)) save(n, u);

/* ---------- 3) hoja resumen ---------- */
const todas = ['1-mar.png', '1-mar-choques.png', '2-costa.png', '3-jefe.png', '4-titulo.png', '5-menu.png', '6-presentacion.png', '7-kaneda.png', '8-pausa-gameover.png', '9-final-ranking.png', '10-efectos.png', '11-poster.png'];
const hoja = await page.evaluate(async ([P, scr, lista]) => {
  const K = M.K, CW = 512, CH = 910, GAP = 24, W = 4 * CW + 5 * GAP, img = {};
  for (const k in P) img[k] = await M.load(P[k]);
  const S = []; for (const u of scr) S.push(await M.load(u));
  const pos = []; let y = 0, x = 0, alto = 0;
  for (const id of lista) { const p = { id, w: img[id].width, h: img[id].height };
    if (x + p.w > W - GAP) { y += alto + 44; x = 0; alto = 0; }
    pos.push({ ...p, x: x + GAP, y }); x += p.w + GAP; alto = Math.max(alto, p.h); }
  const altoPiezas = y + alto + 60, H = 70 + 3 * (CH + 60) + altoPiezas, c = M.mkc(W, H), g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.fillStyle = '#0b1626'; g.fillRect(0, 0, W, H);
  const txt = (s, x, y, px, col = '#f4f8fe') => { g.font = px + 'px "Press Start 2P", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#10121c'; g.fillText(s, x + 2, y + 2); g.fillStyle = col; g.fillText(s, x, y); };
  const tit = ['1-MAR', '1-MAR CHOQUES', '2-COSTA', '3-JEFE', '4-TITULO', '5-MENU', '6-PRESENTACION', '7-KANEDA', '8-PAUSA/GAMEOVER', '9-FINAL/RANKING', '10-EFECTOS', '11-POSTER'];
  S.forEach((s, i) => { const col = i % 4, row = Math.floor(i / 4), px = GAP + col * (CW + GAP), py = 60 + row * (CH + 60);
    txt(tit[i], px + CW / 2, py - 26, 16); g.drawImage(s, px, py, CW, CH); });
  const y0 = 70 + 3 * (CH + 60);
  g.fillStyle = '#2f6ea5'; g.fillRect(GAP, y0, W - 2 * GAP, altoPiezas);
  txt('PIEZAS A TAMANO REAL X4 (LOGICO PROPUESTO x4)', W / 2, y0 + 22, 16);
  for (const p of pos) { const py = y0 + 50 + p.y; g.drawImage(img[p.id], p.x, py); txt(p.id + ' ' + (p.w / K) + 'x' + (p.h / K), p.x + p.w / 2, py + p.h + 14, 12); }
  return c.toDataURL('image/png');
}, [P, todas.map(f => b64(path.join(OUT, f))), Object.keys(piezas)]);
save('hoja.png', hoja);
await browser.close();
const rep = { pantallas: [...Object.keys(pantallas.out), 'hoja.png'].map(k => [k, fs.statSync(path.join(OUT, k)).size]), bordes: nuevos.bordes, grises: nuevos.grises, info: pantallas.info, logs };
fs.writeFileSync(path.join(OUT, 'medidas2.json'), JSON.stringify(rep, null, 1));
console.log(JSON.stringify(rep));
