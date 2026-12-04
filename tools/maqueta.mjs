/* tools/maqueta.mjs
   Maqueta visual del juego completo en estilo B (pixel art 32 bits).
   NO toca public/: solo lee imagenes y compone PNG en docs/img/maqueta/.
     node tools/maqueta.mjs
   Piezas: docs/img/concepto/originales/m-*.png (generadas) + docs/img/estiloB/*-sinfondo.png (reuso).
   Cada pieza se reduce a su tamano logico propuesto x4 (K=4) y se compone a 1024x1820 (256x455 logicos). */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIG = path.join(ROOT, 'docs/img/concepto/originales');
const SPR = path.join(ROOT, 'docs/img/estiloB');
const OUT = path.join(ROOT, 'docs/img/maqueta');
fs.mkdirSync(path.join(OUT, 'piezas'), { recursive: true });
const K = 4, W = 256, H = 455;

/* id, fuentes (primera que exista), modo, tamano logico propuesto, opciones */
const PIEZAS = [
  { id: 'jugador', src: [SPR + '/jugador-sinfondo.png'], modo: 'alfa', log: [28, 26] },
  { id: 'zero', src: [ORIG + '/m-zero.png'], modo: 'fondo', log: [21, 18], cols: 32 },
  { id: 'zero-rojo', de: 'zero', log: [21, 18], recolor: 'rojo' },
  { id: 'zero-nocturno', de: 'zero', log: [21, 18], recolor: 'nocturno' },
  { id: 'med', src: [ORIG + '/m-med.png'], modo: 'fondo', log: [36, 30], cols: 32 },
  { id: 'destructor', src: [ORIG + '/m-destructor.png'], modo: 'fondo', log: [30, 80], cols: 32 },
  { id: 'barco', src: [ORIG + '/m-barco.png'], modo: 'fondo', log: [24, 54], cols: 32 },
  { id: 'portaaviones', src: [ORIG + '/m-portaaviones.png'], modo: 'fondo', log: [76, 196], cols: 32 },
  { id: 'torreta', src: [ORIG + '/m-torreta.png'], modo: 'fondo', log: [22, 22], cols: 32 },
  { id: 'jefe', src: [ORIG + '/m-jefe-2.png'], modo: 'fondo', log: [150, 110], cols: 40 },
  { id: 'islas', src: [ORIG + '/m-islas-1.png'], modo: 'fondo', tol: 20, cols: 32, mascara: 1, partes: [['isla-1', 108, 82], ['isla-2', 108, 82], ['isla-3', 108, 82]] },
  { id: 'nubes', src: [ORIG + '/m-nubes-1.png'], modo: 'fondo', tol: 20, cols: 24, feather: 8, partes: [['nube-1', 44, 26], ['nube-2', 72, 44], ['nube-3', 112, 60]] },
  { id: 'bala-jugador', mapa: ['.K.', 'KWK', 'KWK', 'KYK', 'KYK', 'KYK', 'KOK', 'KOK', '.K.'], pal: { K: '#5a2406', W: '#fffbe0', Y: '#ffd83a', O: '#ff9a1e' }, log: [3, 9] },
  { id: 'bala-enemiga', mapa: ['.KKKK.', 'KOOOOK', 'KOWWOK', 'KRWWRK', 'KRRRRK', '.KKKK.'], pal: { K: '#1c0a0a', O: '#ff8a1e', R: '#c4201e', W: '#fff2b0' }, log: [6, 6] },
  { id: 'bala-jefe', mapa: ['..KK..', '.KOOK.', 'KOWWOK', 'KRWWRK', '.KRRK.', '..KK..'], pal: { K: '#1c0a0a', O: '#ff8a1e', R: '#d1202f', W: '#ffffff' }, log: [6, 6] },
  { id: 'explosion', src: [ORIG + '/m-explosion-2.png'], modo: 'fondo', log: [144, 24], cols: 32, cuadros: 6 },
  { id: 'item', mapa: ['.....KKKKKK.....', '...KHGGGGGGGK...', '..KHGGGGGGGGK..', '.KHGGGGGGGGGGK.', 'KHGGGGGGGGGGGGK', 'KGGGGWWWWRRGGGGK', 'KGGRRWRRRWRRRGGK', 'KGGRRWRRRWRRRGGK', 'KGGRRWWWWRRRRGGK', 'KGGRRWRRrrrrrGGK', 'KGGRRWRRrrrrrGGK', 'KGGGGWRRrrrGGGGK', '.KggggggggggggK.', '..KggggggggggK..', '...KggggggggK...', '.....KKKKKK.....'], pal: { K: '#1c1408', H: '#fff6c0', G: '#ffd24a', g: '#c88a1a', R: '#e2432e', r: '#a8201c', W: '#fff8e0' }, log: [16, 16] },
  { id: 'mar', src: [ORIG + '/m-mar2-1.png', ORIG + '/m-mar2-2.png', ORIG + '/m-mar.png'], modo: 'tile', log: [256, 256], cols: 16, suave: 0.7, oleaje: true },
  { id: 'costa-pueblo', src: [ORIG + '/m-costa-pueblo.png'], modo: 'tile', log: [120, 220], cols: 32, agua: true },
  { id: 'costa-fuego', src: [ORIG + '/m-costa-fuego.png'], modo: 'tile', log: [120, 220], cols: 32, agua: true },
  { id: 'hud-superior', src: [ORIG + '/m-hud-superior.png'], modo: 'tile', log: [256, 16], cols: 32 },
  { id: 'hud-inferior', src: [ORIG + '/m-hud-inferior.png'], modo: 'tile', log: [256, 16], cols: 32 }
];

const LIB = `window.M = (() => {
  const K = ${K};
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const g2 = c => c.getContext('2d', { willReadFrequently: true });
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('load')); i.src = u; });
  const b64 = u => 'data:image/png;base64,' + u.split(',')[1];

  function sinFondo(img, tol = 34) {
    const w = img.width, h = img.height, c = mkc(w, h), g = g2(c);
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, w, h).data;
    const br = d[0], bg = d[1], bb = d[2], T = tol * tol;
    const near = i => { const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb; return dr * dr + dg * dg + db * db <= T; };
    const bgm = new Uint8Array(w * h), st = [];
    for (let x = 0; x < w; x++) st.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) st.push(y * w, y * w + w - 1);
    while (st.length) {
      const p = st.pop();
      if (bgm[p] || !near(p * 4)) continue;
      bgm[p] = 1;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) st.push(p - 1); if (x < w - 1) st.push(p + 1); if (y > 0) st.push(p - w); if (y < h - 1) st.push(p + w);
    }
    for (let p = 0; p < w * h; p++) if (bgm[p]) d[p * 4 + 3] = 0;
    const halo = [];
    for (let p = 0; p < w * h; p++) if (!bgm[p] && d[p * 4 + 3] > 0) {
      const x = p % w, y = (p / w) | 0;
      if ((x > 0 && bgm[p - 1]) || (x < w - 1 && bgm[p + 1]) || (y > 0 && bgm[p - w]) || (y < h - 1 && bgm[p + w])) halo.push(p);
    }
    for (const p of halo) d[p * 4 + 3] = 0;
    g.putImageData(new ImageData(d, w, h), 0, 0);
    return c;
  }
  function recortar(c) {
    const g = g2(c), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return c;
    const o = mkc(x1 - x0 + 1, y1 - y0 + 1);
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  const encaje = (s, bw, bh) => { const k = Math.min(bw / s.width, bh / s.height), dw = Math.max(1, Math.round(s.width * k)), dh = Math.max(1, Math.round(s.height * k)); return { dw, dh, dx: Math.round((bw - dw) / 2), dy: Math.round((bh - dh) / 2) }; };
  function reducir(src, bw, bh, estirar) {
    let cur = src;
    while (cur.width > bw * 2 && cur.height > bh * 2) {
      const nw = Math.max(bw, cur.width >> 1), nh = Math.max(bh, cur.height >> 1), t = mkc(nw, nh), tg = t.getContext('2d');
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
      tg.drawImage(cur, 0, 0, nw, nh); cur = t;
    }
    const out = mkc(bw, bh), g = out.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (estirar) g.drawImage(cur, 0, 0, bw, bh); else { const f = encaje(cur, bw, bh); g.drawImage(cur, f.dx, f.dy, f.dw, f.dh); }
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
    const g = g2(c), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, hist = new Map();
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] >= 128) { const k = (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]; hist.set(k, (hist.get(k) || 0) + 1); }
    const cols = [...hist.keys()].map(k => [(k >> 16) & 255, (k >> 8) & 255, k & 255]);
    if (!cols.length) return c;
    const pal = paleta(cols, maxCols), cache = new Map();
    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      if (d[o + 3] < 128) { d[o + 3] = 0; continue; }
      const k = (d[o] << 16) | (d[o + 1] << 8) | d[o + 2];
      let p = cache.get(k);
      if (!p) { let bd = 1e9; for (const q of pal) { const dd = (q[0] - d[o]) ** 2 + (q[1] - d[o + 1]) ** 2 + (q[2] - d[o + 2]) ** 2; if (dd < bd) { bd = dd; p = q; } } cache.set(k, p); }
      d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
    }
    g.putImageData(new ImageData(d, w, h), 0, 0);
    return c;
  }
  /* distancia (chamfer 3-4) a los pixeles opacos, en px */
  function distOpaco(c) {
    const w = c.width, h = c.height, d = g2(c).getImageData(0, 0, w, h).data, D = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) D[i] = d[i * 4 + 3] > 0 ? 0 : 1e9;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + 3); if (y > 0) { v = Math.min(v, D[i - w] + 3); if (x > 0) v = Math.min(v, D[i - w - 1] + 4); if (x < w - 1) v = Math.min(v, D[i - w + 1] + 4); }
      D[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = D[i];
      if (x < w - 1) v = Math.min(v, D[i + 1] + 3); if (y < h - 1) { v = Math.min(v, D[i + w] + 3); if (x < w - 1) v = Math.min(v, D[i + w + 1] + 4); if (x > 0) v = Math.min(v, D[i + w - 1] + 4); }
      D[i] = v; }
    return D;
  }
  function feather(c, px) {
    const g = g2(c), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, inv = mkc(w, h), ig = inv.getContext('2d'), id = ig.createImageData(w, h);
    for (let i = 0; i < w * h; i++) id.data[i * 4 + 3] = d[i * 4 + 3] > 0 ? 0 : 255;      // distancia al borde transparente
    ig.putImageData(id, 0, 0);
    const D = distOpaco(inv);
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) d[i * 4 + 3] = Math.round(d[i * 4 + 3] * Math.min(1, (D[i] / 3) / px));
    g.putImageData(im, 0, 0); return c;
  }
  function fade(c, der, arriba, abajo) {
    const g = g2(c), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let a = 1;
      if (der) a = Math.min(a, (w - x) / der);
      if (arriba) a = Math.min(a, y / arriba);
      if (abajo) a = Math.min(a, (h - y) / abajo);
      d[(y * w + x) * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, a)));
    }
    g.putImageData(im, 0, 0); return c;
  }
  function hacerTileable(c, B) {
    const w = c.width, h = c.height, a = mkc(w, h), ag = a.getContext('2d');
    for (const dy of [0, h]) for (const dx of [0, w]) ag.drawImage(c, dx - w / 2, dy - h / 2);
    const s = ag.getImageData(0, 0, w, h).data, b = g2(c).getImageData(0, 0, w, h).data;
    const o = mkc(w, h), og = o.getContext('2d'), im = og.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = Math.min(1, Math.max(Math.abs(x - w / 2), Math.abs(y - h / 2)) / B), k = (y * w + x) * 4;
      for (let q = 0; q < 4; q++) d[k + q] = Math.round(b[k + q] * (1 - t) + s[k + q] * t);
    }
    og.putImageData(im, 0, 0); return o;
  }
  function suavizar(c, f) {
    const g = g2(c), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data;
    let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < w * h; i++) { r += d[i * 4]; gg += d[i * 4 + 1]; b += d[i * 4 + 2]; n++; }
    r /= n; gg /= n; b /= n;
    for (let i = 0; i < w * h; i++) { d[i * 4] = Math.round(d[i * 4] * (1 - f) + r * f); d[i * 4 + 1] = Math.round(d[i * 4 + 1] * (1 - f) + gg * f); d[i * 4 + 2] = Math.round(d[i * 4 + 2] * (1 - f) + b * f); }
    g.putImageData(im, 0, 0); return c;
  }
  const rgb2hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx != mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx == r ? (g - b) / d + (g < b ? 6 : 0) : mx == g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l]; };
  const hsl2rgb = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = ((t % 1) + 1) % 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < .5) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)]; };
  function recolorear(c, modo) {
    const g = g2(c), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < w * h; i++) {
      if (!d[i * 4 + 3]) continue;
      const [hh, s, l] = rgb2hsl(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
      if (hh < 60 || hh > 190) continue;                       // solo los verdes: bordes amarillos y discos rojos intactos
      const o = modo == 'rojo' ? hsl2rgb((hh - 60) * .2, Math.min(1, s * 1.05), l * .96) : hsl2rgb(228, s * .5, l * .62);
      d[i * 4] = o[0]; d[i * 4 + 1] = o[1]; d[i * 4 + 2] = o[2];
    }
    g.putImageData(im, 0, 0); return c;
  }
  function tint(c, col) { const t = mkc(c.width, c.height), g = t.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height); return t; }
  /* divide una fila de N cuadros por los huecos verticales mas anchos */
  function dividir(c, n) {
    const g = g2(c), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, occ = new Uint8Array(w);
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 0) { occ[x] = 1; break; }
    const gaps = []; let x = 0;
    while (x < w) { if (!occ[x]) { let y = x; while (y < w && !occ[y]) y++; gaps.push([x, y]); x = y; } else x++; }
    gaps.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
    const cuts = gaps.slice(0, n - 1).sort((a, b) => a[0] - b[0]), out = [];
    let ini = 0;
    for (const [a, b] of cuts.concat([[w, w]])) { out.push(recortar(mkc(1, 1) && (() => { const o = mkc(a - ini, h); o.getContext('2d').drawImage(c, ini, 0, a - ini, h, 0, 0, a - ini, h); return o; })())); ini = b; }
    return out;
  }
  /* contorno de choque: anillo de 1 logico alrededor de la mascara alfa, a resolucion logica */
  function contorno(c) {
    const g = g2(c), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, D = distOpaco(c);
    const ring = mkc(w, h), rg = ring.getContext('2d'), rd = rg.createImageData(w, h);
    let vis = 0, mx = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (d[i * 4 + 3] > 0) { vis++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      else if (D[i] / 3 <= K) { rd.data[i * 4] = 255; rd.data[i * 4 + 1] = 43; rd.data[i * 4 + 2] = 214; rd.data[i * 4 + 3] = 255; mx = Math.max(mx, D[i] / 3 / K); }
    }
    rg.putImageData(rd, 0, 0);
    return { ring, maxDev: +mx.toFixed(2), cobertura: 100, ancho: Math.ceil((x1 - x0 + 1) / K), alto: Math.ceil((y1 - y0 + 1) / K), area: vis };
  }
  /* ---------- HUD ---------- */
  function texto(g, s, x, y, px, col = '#f4f8fe') {
    g.font = px + 'px "Press Start 2P", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#10121c'; g.fillText(s, x + 2, y + 2);
    g.fillStyle = col; g.fillText(s, x, y);
  }
  function slots(c) {
    const g = g2(c), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, occ = new Uint8Array(w);
    for (let x = 0; x < w; x++) { let n = 0; for (let y = 0; y < h; y++) { const i = (y * w + x) * 4; if (d[i] < 70 && d[i + 1] < 85 && d[i + 2] < 135) n++; } occ[x] = n > h * .4 ? 1 : 0; }
    const runs = []; let x = 0;
    while (x < w) { if (occ[x]) { let y = x; while (y < w && occ[y]) y++; runs.push([x, y]); x = y; } else x++; }
    const out = [];
    for (const r of runs) { const p = out[out.length - 1]; if (p && r[0] - p[1] < 12) p[1] = r[1]; else out.push(r.slice()); }
    return out.filter(r => r[1] - r[0] > 40);
  }
  function hud(c, im, etiquetas, jefe, y0 = 0) {
    const g = c.getContext('2d'), w = im.width, h = im.height, t = mkc(w, h), tg = t.getContext('2d');
    tg.drawImage(im, 0, 0);
    const sl = slots(t);
    const mayor = sl.slice().sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
    const usados = jefe != null ? sl.filter(s => s !== mayor) : sl;      // el slot ancho solo se reserva si hay barra de jefe
    const info = { slots: sl.map(s => [s[0], s[1]]), usados: usados.length };
    usados.forEach((s, i) => {
      if (i >= etiquetas.length) return;
      const ancho = s[1] - s[0] - 10, t = etiquetas[i];
      let px = 24; g.font = px + 'px "Press Start 2P"';
      while (px > 8 && g.measureText(t).width > ancho) { px -= 8; g.font = px + 'px "Press Start 2P"'; }
      texto(g, t, (s[0] + s[1]) / 2, y0 + h / 2, px);
    });
    if (!mayor) return info;
    let x0 = mayor[0] - 4, x1 = mayor[1] + 4;
    const W2 = mayor[1] - mayor[0] + 40, dd = tg.getImageData(mayor[0] - 20, 0, W2, h).data;      // extension real de la barra pintada en la pieza
    let rx0 = W2, rx1 = -1;
    for (let x = 0; x < W2; x++) for (let y = 0; y < h; y++) {
      const k = (y * W2 + x) * 4;
      if (dd[k] > 150 && dd[k + 1] < 90 && dd[k + 2] < 90) { if (x < rx0) rx0 = x; if (x > rx1) rx1 = x; break; }
    }
    if (rx1 >= 0) { x0 = Math.min(x0, mayor[0] - 20 + rx0 - 2); x1 = Math.max(x1, mayor[0] - 20 + rx1 + 2); }
    const a = y0 + 8, b = y0 + h - 8, alto = b - a;      // cubre la barra pintada en la pieza
    if (jefe != null) {
      const ix = x0 + 6, iw = x1 - x0 - 12, ww = Math.round(iw * jefe), pasos = ['#ff7a66', '#f0504a', '#d6303c', '#ad1f33', '#7c1529'];
      g.fillStyle = '#180a10'; g.fillRect(x0, a, x1 - x0, alto);                                  // marco
      g.fillStyle = '#6b3038'; g.fillRect(x0, a, x1 - x0, 4);                                      // luz del marco
      g.fillStyle = '#2a121c'; g.fillRect(ix, a + 4, iw, alto - 8);                                // fondo vacio
      pasos.forEach((col, i) => { const ya = a + 4 + Math.round((alto - 8) * i / pasos.length), yb = a + 4 + Math.round((alto - 8) * (i + 1) / pasos.length); g.fillStyle = col; g.fillRect(ix, ya, ww, yb - ya); });
      g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(ix + 4, a + 8, Math.max(0, ww - 8), 4);      // brillo
    } else if (sl.indexOf(mayor) >= etiquetas.length) {                                          // slot ancho sin barra ni etiqueta
      const m = tg.getImageData((sl[1] || sl[0])[0] + 24, h >> 1, 1, 1).data;
      g.fillStyle = 'rgb(' + m[0] + ',' + m[1] + ',' + m[2] + ')'; g.fillRect(x0, a, x1 - x0, alto);
    }
    const m2 = tg.getImageData((sl[1] || sl[0])[0] + 24, h >> 1, 1, 1).data, im2 = g.getImageData(0, y0, w, h);   // restos rojos de la barra pintada en la pieza
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, d = im2.data;
      if (d[i] > 150 && d[i + 1] < 90 && d[i + 2] < 90 && (jefe == null || x < x0 || x > x1)) { d[i] = m2[0]; d[i + 1] = m2[1]; d[i + 2] = m2[2]; }
    }
    g.putImageData(im2, 0, y0);
    return info;
  }
  const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const ruido = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (hsh(xi, yi) * (1 - u) + hsh(xi + 1, yi) * u) * (1 - v) + (hsh(xi, yi + 1) * (1 - u) + hsh(xi + 1, yi + 1) * u) * v; };
  /* pieza dibujada a mano: mapa de pixeles logicos */
  function mapa(filas, pal) {
    const h = filas.length, w = filas[0].length, c = mkc(w * K, h * K), g = c.getContext('2d');
    filas.forEach((f, y) => [...f].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * K, y * K, K, K); } }));
    return c;
  }
  /* oleaje fino sobre el mar ya tileado, a resolucion logica (sin manchas: la variacion de tono va por pantalla) */
  function oleaje(c) {
    const g = g2(c), w = c.width, h = c.height;
    for (let n = 0; n < 150; n++) {
      const x = Math.floor(hsh(n, 1) * w), y = Math.floor(hsh(n, 2) * h), len = 2 + Math.floor(hsh(n, 3) * 4);
      for (let j = 0; j < len; j++) {
        const px = (x + j) % w;
        g.fillStyle = j == 0 || j == len - 1 ? 'rgba(150,205,240,.6)' : 'rgba(196,232,250,.8)';
        g.fillRect(px, y, 1, 1);
        if (hsh(n, 5) > .55) { g.fillStyle = 'rgba(16,52,110,.4)'; g.fillRect(px, (y + 1) % h, 1, 1); }
      }
    }
    return c;
  }
  /* bajio turquesa: alfa en escalones segun la distancia a la pieza (solo donde la pieza es transparente) */
  function bajio(im, r, der) {
    const w = im.width, h = im.height, pad = der ? 0 : r * K, W = w + (der ? r * K : 2 * pad), H = h + 2 * pad;
    const c = mkc(W, H), g = g2(c); g.drawImage(im, pad, pad);
    const s = g.getImageData(0, 0, W, H).data, D = distOpaco(c), d = g.createImageData(W, H), R = r * K;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, v = D[i] / 3;
      if (s[i * 4 + 3] > 0 || v > R || (der && x < w * .55)) continue;
      d.data[i * 4] = 62; d.data[i * 4 + 1] = 212; d.data[i * 4 + 2] = 200;
      d.data[i * 4 + 3] = v <= R * .35 ? 150 : v <= R * .7 ? 95 : 50;
    }
    g.putImageData(d, 0, 0);
    return { c, pad };
  }
  /* costa: el agua profunda de la pieza queda transparente (el mar sigue debajo) */
  function mascaraAgua(c) {
    const g = g2(c), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 2] > 110 && d[i * 4 + 2] > d[i * 4 + 1] + 20 && d[i * 4] < 110) d[i * 4 + 3] = 0;
    g.putImageData(im, 0, 0); return c;
  }
  /* union irregular entre los dos tramos de costa: frontera con ruido y alfa en escalones */
  function fundir(im, banda) {
    const w = im.width, h = im.height, c = mkc(w, h), g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, w, h), B = banda * K;
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4;
      if (!d[i + 3]) continue;
      const t = (y - B * (.4 + ruido(x / K / 10, y / K / 7))) / (B * .6);
      d[i + 3] = Math.round(d[i + 3] * (t >= 1 ? 1 : t <= 0 ? 0 : t < .5 ? .35 : .7));
    }
    g.putImageData(d, 0, 0); return c;
  }
  /* estela de espuma en V detras del barco, con transparencia en escalones */
  function estela(g, cx, yTop, w, h) {
    for (let j = 0; j < h; j++) {
      const t = j / h, y = yTop + j, half = Math.max(2, Math.round(w * (.25 + .75 * (1 - t)) * .5));
      const a = t > .7 ? .9 : t > .4 ? .62 : .38;
      for (let i = -half; i <= half; i++) {
        const d = Math.abs(i), brazo = d >= half - 2, centro = t > .3 && d <= half * .45 && hsh(i, j) > .5;
        if (!brazo && !centro) continue;
        if (brazo && d < half - 1 && hsh(i, j) > .7) continue;
        g.fillStyle = 'rgba(240,250,255,' + a + ')';
        g.fillRect((cx + i) * K, y * K, K, K);
      }
    }
  }
  /* espuma en la proa */
  function proa(g, cx, y) {
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      g.fillStyle = i < 2 ? 'rgba(255,255,255,.9)' : 'rgba(226,244,255,.6)';
      g.fillRect((cx + s * (i + 1)) * K, (y - i * 2) * K, K, K);
      if (i < 3) g.fillRect((cx + s * (i + 1)) * K, (y - i * 2 - 1) * K, K, K);
    }
  }
  const cv = im => { const c = mkc(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); return c; };
  /* isla irregular: la forma sale de un campo de 9 circulos, como field() de scenery.js */
  function mascaraIsla(c, semilla) {
    const w = c.width / K, h = c.height / K, g = g2(c), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    let s = semilla * 9301 + 49297;
    const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const cs = [];
    for (let i = 0; i < 9; i++) { const rad = Math.min(w, h) * (.2 + r() * .22); cs.push([rad + r() * (w - 2 * rad), rad + r() * (h - 2 * rad), rad]); }
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4; if (!d[i + 3]) continue;
      const lx = (x + .5) / K, ly = (y + .5) / K; let b = -99;
      for (const q of cs) { const v = q[2] - Math.hypot(lx - q[0], ly - q[1]); if (v > b) b = v; }
      if (b <= 0) d[i + 3] = 0;
    }
    g.putImageData(im, 0, 0); return c;
  }
  /* recorte logico de una pieza */
  function recorte(c, x, y, w, h) {
    const o = mkc(w * K, h * K); o.getContext('2d').drawImage(c, x * K, y * K, w * K, h * K, 0, 0, w * K, h * K); return o;
  }
  /* base de costa sin el pueblo: la caja del pueblo se rellena con la arena de la franja de la derecha */
  function sinPueblo(c, x0, y0, x1, y1, sx, sy, sw, sh) {
    const g = g2(c), im = g.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width;
    for (let y = y0 * K; y < y1 * K; y++) for (let x = x0 * K; x < x1 * K; x++) {
      const src = ((sy * K + (y - y0 * K) % (sh * K)) * W + sx * K + (x - x0 * K) % (sw * K)) * 4, dst = (y * W + x) * 4;
      for (let q = 0; q < 4; q++) d[dst + q] = d[src + q];
    }
    g.putImageData(im, 0, 0); return c;
  }
  /* banda de union vertical: del borde inferior al superior de la misma pieza (union invisible al repetir) */
  function bandaUnion(c, B) {
    const w = c.width, h = c.height, b = B * K, o = mkc(w, b), og = o.getContext('2d'), im = og.createImageData(w, b);
    const s = g2(c).getImageData(0, 0, w, h).data;
    for (let j = 0; j < b; j++) { const t = (j + 1) / (b + 1);
      for (let x = 0; x < w; x++) { const a = ((h - b + j) * w + x) * 4, bb = (j * w + x) * 4, k = (j * w + x) * 4;
        for (let q = 0; q < 4; q++) im.data[k + q] = Math.round(s[a + q] * (1 - t) + s[bb + q] * t); } }
    og.putImageData(im, 0, 0); return o;
  }
  /* saca los verdes (copas) de un recorte: deja humo, fuego, madera y arena */
  function quitarVerde(c) {
    const g = g2(c), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < c.width * c.height; i++) { const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
      if (gg - Math.max(r, b) > 6 || (r < 45 && gg < 60 && b < 45 && gg >= r)) d[i * 4 + 3] = 0; }
    g.putImageData(im, 0, 0); return c;
  }
  return { K, mkc, g2, load, b64, cv, sinFondo, recortar, reducir, cuantizar, feather, fade, hacerTileable, suavizar, recolorear, tint, dividir, contorno, hud, texto, estela, proa, mapa, oleaje, bajio, mascaraAgua, fundir, ruido, mascaraIsla, recorte, sinPueblo, bandaUnion, quitarVerde };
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

/* ---------- 1) piezas a tamano logico x4 ---------- */
const piezas = {};
const save = (name, url) => fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
for (const p of PIEZAS) {
  if (p.de) {
    const base = piezas[p.de];
    const r = await page.evaluate(([u, modo]) => { const c = M.mkc(1, 1); const im = new Image(); return new Promise(res => { im.onload = () => { const o = M.mkc(im.width, im.height); o.getContext('2d').drawImage(im, 0, 0); M.recolorear(o, modo); M.cuantizar(o, 24); res(o.toDataURL('image/png')); }; im.src = u; }); }, [base.url, p.recolor]);
    piezas[p.id] = { url: r, log: p.log };
    save('piezas/' + p.id + '.png', r);
    continue;
  }
  if (p.mapa) {
    const url = await page.evaluate(([m, pal]) => M.mapa(m, pal).toDataURL('image/png'), [p.mapa, p.pal]);
    piezas[p.id] = { url, log: p.log }; save('piezas/' + p.id + '.png', url); continue;
  }
  const src = p.src.find(f => fs.existsSync(f));
  if (!src) { console.error('falta ' + p.id); process.exit(1); }
  const u = 'data:image/png;base64,' + fs.readFileSync(src).toString('base64');
  const info = await page.evaluate(async ([u, p]) => {
    if (p.partes) {                                   // una hoja con N piezas separadas por huecos
      const img = await M.load(u), c = M.recortar(M.sinFondo(img, p.tol || 34)), partes = M.dividir(c, p.partes.length), res = {};
      p.partes.forEach(([id, aw, ah], i) => { const o = M.reducir(partes[i], aw * M.K, ah * M.K); M.cuantizar(o, p.cols || 32); if (p.mascara) M.mascaraIsla(o, i + 1); if (p.feather) M.feather(o, p.feather); res[id] = o.toDataURL('image/png'); });
      return { partes: res };
    }
    const [lw, lh] = p.log, bw = lw * M.K, bh = lh * M.K, img = await M.load(u);
    let out;
    if (p.modo == 'tile') {
      out = M.reducir(img, bw, bh, true);
      if (p.suave) { M.hacerTileable(out, 40); M.suavizar(out, p.suave); }
      if (p.oleaje) {
        const l = M.mkc(bw / M.K, bh / M.K), lg = l.getContext('2d');
        lg.imageSmoothingEnabled = true; lg.imageSmoothingQuality = 'high'; lg.drawImage(out, 0, 0, l.width, l.height);
        M.oleaje(l);
        const up = M.mkc(bw, bh), ug = up.getContext('2d'); ug.imageSmoothingEnabled = false; ug.drawImage(l, 0, 0, bw, bh); out = up;
      }
      M.cuantizar(out, p.cols || 32);
      if (p.agua) M.mascaraAgua(out);
      if (p.fadeR || p.fadeV) M.fade(out, p.fadeR || 0, p.fadeV ? p.fadeV[0] : 0, p.fadeV ? p.fadeV[1] : 0);
    } else {
      let c = p.modo == 'fondo' ? M.sinFondo(img, p.tol || 34) : M.mkc(img.width, img.height);
      if (p.modo == 'alfa') c.getContext('2d').drawImage(img, 0, 0);
      c = M.recortar(c);
      if (p.cuadros) {
        const partes = M.dividir(c, p.cuadros), cw = Math.floor(bw / p.cuadros), o = M.mkc(bw, bh), og = o.getContext('2d');
        for (const q of partes) { const f = M.reducir(q, cw, bh); og.drawImage(f, partes.indexOf(q) * cw, 0); }
        M.cuantizar(o, p.cols || 32); out = o;
      } else {
        out = M.reducir(c, bw, bh); M.cuantizar(out, p.cols || 32);
        if (p.feather) M.feather(out, p.feather);
      }
    }
    return { url: out.toDataURL('image/png'), w: out.width, h: out.height, cuadros: p.cuadros || 0 };
  }, [u, p]);
  if (info.partes) {
    for (const [id, url] of Object.entries(info.partes)) { const [, aw, ah] = p.partes.find(q => q[0] == id); piezas[id] = { url, log: [aw, ah] }; save('piezas/' + id + '.png', url); }
    continue;
  }
  piezas[p.id] = { url: info.url, log: p.log, cuadros: info.cuadros };
  save('piezas/' + p.id + '.png', info.url);
}

/* la explosion chica dibujada por codigo (tools/maqueta2.mjs) reemplaza la hoja generada: correr maqueta2.mjs antes */
const chica = path.join(OUT, 'piezas/explosion-chica.png');
if (fs.existsSync(chica)) { piezas.explosion = { url: 'data:image/png;base64,' + fs.readFileSync(chica).toString('base64'), log: [144, 24], cuadros: 6 }; save('piezas/explosion.png', piezas.explosion.url); }

/* ---------- 2) pantallas ---------- */
const P = Object.fromEntries(Object.entries(piezas).map(([k, v]) => [k, v.url]));
const pantalla = async (n, choques) => page.evaluate(async ([P, n, choques]) => {
  const K = M.K, W = 256, H = 455, c = M.mkc(W * K, H * K), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const img = {};
  for (const k in P) img[k] = await M.load(P[k]);
  const mar = M.mkc(1024, 1024), mg = mar.getContext('2d');           // parche de mar: baldosa + copia desplazada media baldosa
  mg.drawImage(img.mar, 0, 0); mg.globalAlpha = .5; mg.drawImage(img.mar, 512, 512); mg.drawImage(img.mar, -512, 512); mg.drawImage(img.mar, 512, -512); mg.drawImage(img.mar, -512, -512);
  M.cuantizar(mar, 16);
  for (let y = 0; y < H * K; y += 1024) for (let x = 0; x < W * K; x += 1024) g.drawImage(mar, x, y);
  /* variacion de tono del mar a escala de pantalla: zonas profundas y zonas claras, en escalones */
  const tono = M.mkc(W, H), tg = tono.getContext('2d'), td = tg.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = M.ruido(x / 42, y / 42) * .7 + M.ruido(x / 15 + 9, y / 15 + 3) * .3, i = (y * W + x) * 4;
    if (n < .42) { td.data[i] = 8; td.data[i + 1] = 28; td.data[i + 2] = 66; td.data[i + 3] = n < .32 ? 60 : 34; }
    else if (n > .6) { td.data[i] = 70; td.data[i + 1] = 160; td.data[i + 2] = 210; td.data[i + 3] = n > .7 ? 46 : 26; }
  }
  tg.putImageData(td, 0, 0);
  g.drawImage(tono, 0, 0, W * K, H * K);
  M.cuantizar(c, 20);                                    // el mar queda en escalones de paleta, sin degradados suaves
  const inst = [];
  const pon = (id, cx, cy, o = {}) => {
    const im = img[id], w = im.width, h = im.height, fw = o.cuadro ? w / (o.n || 1) : w, x = Math.round(cx * K - fw / 2), y = Math.round(cy * K - h / 2);
    if (o.sombra !== false && !o.cuadro) { g.globalAlpha = .32; g.drawImage(o.s ? o.s : M.tint(im, '#04101e'), x + 8, y + 12); g.globalAlpha = 1; }
    if (o.bajio) { const b = M.bajio(im, o.bajio); g.drawImage(b.c, x - b.pad, y - b.pad); }
    if (o.cuadro) g.drawImage(im, o.cuadro * fw, 0, fw, im.height, x, y, fw, h);
    else g.drawImage(im, x, y);
    if (!o.fondo) inst.push({ id, x, y, w: fw, h, fx: o.cuadro ? o.cuadro * fw : 0 });
    return { x, y, w, h };
  };
  const nube = (id, x, y, a = .86) => { g.globalAlpha = a; g.drawImage(img[id], x * K, y * K); g.globalAlpha = 1; };
  const hud = (jefe) => {
    g.drawImage(img['hud-superior'], 0, 0); g.drawImage(img['hud-inferior'], 0, (H - 16) * K);
    M.hud(c, img['hud-superior'], ['SCORE', '012400', 'HI', '050000'], jefe, 0);
    M.hud(c, img['hud-inferior'], ['POWER 3', 'VIDAS 3', 'RIZOS 2'], null, (H - 16) * K);
  };
  const balas = (id, pts) => { for (const [x, y] of pts) pon(id, x, y, { sombra: false }); };

  const costa = () => {                       // la MISMA pieza repetida en vertical (union invisible) + pueblo/fuego/muelle encima
    const src = M.cv(img['costa-pueblo']), pueblo = M.recorte(src, 34, 76, 52, 90);
    const base = M.sinPueblo(src, 34, 76, 86, 166, 66, 180, 18, 30), banda = M.bandaUnion(base, 24);   // arena limpia de abajo del pueblo
    const cf = M.cv(img['costa-fuego']), fuego = M.quitarVerde(M.recorte(cf, 40, 60, 40, 100)), muelle = M.recorte(cf, 82, 104, 34, 16);
    for (let k = 0; k < 2; k++) {
      const y = (15 + k * 220) * K;
      g.drawImage(M.bajio(base, 10, true).c, 0, y);
      g.drawImage(base, 0, y);
      g.drawImage(banda, 0, y + 220 * K);
    }
    g.drawImage(pueblo, 34 * K, (15 + 76) * K);
    g.drawImage(fuego, 40 * K, (235 + 60) * K);
    g.drawImage(muelle, 82 * K, (235 + 104) * K);
  };
  if (n == 1) {
    pon('isla-1', 62, 311, { sombra: false, bajio: 9 });
    pon('isla-2', 194, 96, { sombra: false, bajio: 9 });
    nube('nube-2', 14, 214); nube('nube-1', 186, 168); nube('nube-2', 150, 400, .8);
    pon('zero', 96, 170); pon('zero', 128, 145); pon('zero', 160, 170); pon('zero', 128, 195);
    pon('med', 204, 232);
    balas('bala-enemiga', [[104, 232], [152, 244], [128, 262], [190, 300]]);
    pon('explosion', 62, 150, { cuadro: 3, n: 6, sombra: false });
    pon('item', 204, 352);
    pon('jugador', 128, 396);
    balas('bala-jugador', [[128, 364], [128, 338], [128, 312]]);
    hud(null);
  } else if (n == 2) {
    costa();
    pon('torreta', 62, 118); pon('torreta', 66, 300);
    M.estela(g, 176, 78, 34, 34); let p = pon('destructor', 176, 150); M.proa(g, 176, Math.round((p.y + p.h) / K) - 1);
    M.estela(g, 148, 288, 26, 24); p = pon('barco', 148, 340); M.proa(g, 148, Math.round((p.y + p.h) / K) - 1);
    M.estela(g, 208, -70, 84, 70); p = pon('portaaviones', 208, 44); M.proa(g, 208, Math.round((p.y + p.h) / K) - 1);
    pon('zero-rojo', 150, 222); pon('zero-rojo', 192, 250); pon('zero-rojo', 120, 262);
    balas('bala-enemiga', [[150, 260], [192, 292], [124, 300], [176, 196]]);
    nube('nube-1', 196, 356);
    pon('jugador', 156, 400);
    balas('bala-jugador', [[156, 368], [156, 342], [156, 316]]);
    hud(null);
  } else {
    pon('isla-3', 34, 396, { sombra: false, bajio: 9 });
    nube('nube-3', 6, 240); nube('nube-1', 200, 300);
    pon('jefe', 128, 96);
    for (let a = 0; a < 5; a++) balas('bala-jefe', [[128 + (a - 2) * 26, 208 + Math.abs(a - 2) * 8]]);
    for (let a = 0; a < 7; a++) balas('bala-jefe', [[128 + (a - 3) * 30, 262 + Math.abs(a - 3) * 10]]);
    for (let a = 0; a < 9; a++) balas('bala-jefe', [[128 + (a - 4) * 28, 318 + Math.abs(a - 4) * 9]]);
    pon('jugador', 128, 398);
    balas('bala-jugador', [[128, 366], [128, 340], [128, 314], [128, 288]]);
    hud(.72);
  }
  if (!choques) return { url: c.toDataURL('image/png'), inst: inst.length };
  /* modo choques: contorno de la mascara alfa de cada pieza, con medidas */
  const med = [];
  for (const it of inst) {
    const src = img[it.id], w = it.w, h = it.h, t = M.mkc(w, h), tg = t.getContext('2d');
    if (it.fx) tg.drawImage(src, it.fx, 0, w, h, 0, 0, w, h); else tg.drawImage(src, 0, 0);
    const r = M.contorno(t);
    g.drawImage(r.ring, it.x, it.y);
    med.push({ id: it.id, ancho: r.ancho, alto: r.alto, maxDev: r.maxDev, cobertura: r.cobertura });
  }
  M.texto(g, 'CHOQUES: CONTORNO = MASCARA ALFA', 512, 80, 16, '#ff2bd6');
  return { url: c.toDataURL('image/png'), med };
}, [P, n, choques]);

const outs = {};
for (const [n, nombre, ch] of [[1, '1-mar.png', 0], [1, '1-mar-choques.png', 1], [2, '2-costa.png', 0], [3, '3-jefe.png', 0]]) {
  const r = await pantalla(n, ch);
  save(nombre, r.url); outs[nombre] = r;
}

/* ---------- 3) hoja resumen ---------- */
const hoja = await page.evaluate(async ([P, pantallas, lista]) => {
  const K = M.K, CW = 512, CH = 910, GAP = 24, W = 4 * CW + 5 * GAP;
  const img = {};
  for (const k in P) img[k] = await M.load(P[k]);
  const scr = [];
  for (const u of pantallas) scr.push(await M.load(u));
  /* disposicion de las piezas a tamano real x4 */
  const filas = [[], []], orden = lista.map(id => ({ id, w: img[id].width, h: img[id].height }));
  let y = 0, x = 0, fila = 0, alto = 0;
  const pos = [];
  for (const p of orden) {
    if (x + p.w > W - GAP) { y += alto + 44; x = 0; alto = 0; }
    pos.push({ ...p, x: x + GAP, y }); x += p.w + GAP; alto = Math.max(alto, p.h);
  }
  const altoPiezas = y + alto + 60, H = 70 + CH + 50 + altoPiezas;
  const c = M.mkc(W, H), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#0b1626'; g.fillRect(0, 0, W, H);
  const tit = ['1-MAR', '1-MAR CHOQUES', '2-COSTA', '3-JEFE'];
  scr.forEach((s, i) => { const px = GAP + i * (CW + GAP); M.texto(g, tit[i], px + CW / 2, 34, 16); g.drawImage(s, px, 60, CW, CH); });
  g.fillStyle = '#2f6ea5'; g.fillRect(GAP, 70 + CH + 40, W - 2 * GAP, altoPiezas);
  M.texto(g, 'PIEZAS A TAMANO REAL X4 (LOGICO PROPUESTO x4)', W / 2, 70 + CH + 22, 16);
  for (const p of pos) {
    const py = 70 + CH + 50 + p.y;
    g.drawImage(img[p.id], p.x, py);
    M.texto(g, p.id + ' ' + (p.w / K) + 'x' + (p.h / K), p.x + p.w / 2, py + p.h + 14, 12);
  }
  return c.toDataURL('image/png');
}, [P, ['1-mar.png', '1-mar-choques.png', '2-costa.png', '3-jefe.png'].map(f => 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, f)).toString('base64')), Object.keys(piezas)]);
save('hoja.png', hoja);

/* ---------- 4) mosaico 3x3 del mar (comprobacion anti-azulejo) ---------- */
const mos = await page.evaluate(async (u) => {
  const im = await M.load(u), mar = M.mkc(1024, 1024), mg = mar.getContext('2d');
  mg.drawImage(im, 0, 0); mg.globalAlpha = .5; mg.drawImage(im, 512, 512); mg.drawImage(im, -512, 512); mg.drawImage(im, 512, -512); mg.drawImage(im, -512, -512);
  M.cuantizar(mar, 16);
  const o = M.mkc(3072, 3072), g = o.getContext('2d');
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) g.drawImage(mar, x * 1024, y * 1024);
  return o.toDataURL('image/png');
}, P.mar);
fs.writeFileSync(path.join(ORIG, 'mar-mosaico-3x3.png'), Buffer.from(mos.split(',')[1], 'base64'));

await browser.close();

/* ---------- 5) informe ---------- */
const med = outs['1-mar-choques.png'].med;
const ancho = id => med.find(m => m.id == id).ancho;
const rep = {
  pantallas: Object.keys(outs).map(k => [k, fs.statSync(path.join(OUT, k)).size]),
  hoja: fs.statSync(path.join(OUT, 'hoja.png')).size,
  zero_vs_p38: +(ancho('zero') / ancho('jugador')).toFixed(3) + ' (zero ' + ancho('zero') + ' / p38 ' + ancho('jugador') + ' logicos)',
  choques: med,
  maxDevGlobal: Math.max(...med.map(m => m.maxDev)),
  logs
};
fs.writeFileSync(path.join(OUT, 'medidas.json'), JSON.stringify(rep, null, 1));
console.log(JSON.stringify(rep));
