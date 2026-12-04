/* tools/img-etapa2.mjs
   Etapa 2: piezas PNG a 4x de barcos, torreta y jefes 2-5.
   - barcos y torreta: se copian tal cual de docs/img/maqueta/piezas/ (ya estan a 4x)
   - jefes 2-5: se procesan los originales generados (docs/img/concepto/originales/jefe-bN-K.png):
     sin fondo -> recorte -> reduccion al tamano logico -> cuantizacion a 48 colores con alfa
     binaria -> x4 sin suavizado (1 px de arte = 1 logico, igual que la etapa 1)
   Todas salen como PNG indexado con paleta exacta. El service worker las levanta solo
   (tools/version.mjs recorre public/).

   Uso: node tools/img-etapa2.mjs [pieza]   (sin argumento: todas)
*/
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const PZ = 'docs/img/maqueta/piezas/';
const ORIG = 'docs/img/concepto/originales/';
const DST = 'public/img/';
const COPIAS = ['destructor', 'barco', 'portaaviones', 'torreta'];
const SOLO = process.argv[2];            // node tools/img-etapa2.mjs jefe-b2: solo esa pieza (las demas no se tocan)
const JEFES = [                       // logico aprobado (docs/img/maqueta/TAMANOS.md) y original elegido
  {n: 'jefe-b2', src: 'jefe-b2-2.png', w: 198, h: 140},
  {n: 'jefe-b3', src: 'jefe-b3-2.png', w: 216, h: 143},
  {n: 'jefe-b4', src: 'jefe-b4-2.png', w: 232, h: 118},
  {n: 'jefe-b5', src: 'jefe-b5-1.png', w: 240, h: 132}];

const chunk = (tipo, datos) => {
  const td = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]);
  const lon = Buffer.alloc(4), crc = Buffer.alloc(4);
  lon.writeUInt32BE(datos.length);
  crc.writeUInt32BE(zlib.crc32(td) >>> 0);
  return Buffer.concat([lon, td, crc]);
};
const pngIndexado = (w, h, pal, idx) => {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;                      // 8 bits por pixel
  ihdr[9] = 3;                      // color indexado
  const plte = Buffer.alloc(pal.length*3), trns = Buffer.alloc(pal.length);
  pal.forEach((p, i) => { plte[i*3] = p[0]; plte[i*3+1] = p[1]; plte[i*3+2] = p[2]; trns[i] = p[3]; });
  const raw = Buffer.alloc((w+1)*h);
  for (let y = 0; y < h; y++) { raw[y*(w+1)] = 0; for (let x = 0; x < w; x++) raw[y*(w+1)+1+x] = idx[y*w+x]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('PLTE', plte), chunk('tRNS', trns),
    chunk('IDAT', zlib.deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
};

const browser = await chromium.launch();
const page = await browser.newPage();
fs.mkdirSync(DST, {recursive: true});

/* ---------- 1. piezas ya listas: copiar y recodificar ---------- */
const leer = async (b64) => page.evaluate(async (b64) => {
  const im = new Image();
  im.src = b64;
  await im.decode();
  const c = document.createElement('canvas');
  c.width = im.naturalWidth;
  c.height = im.naturalHeight;
  const g = c.getContext('2d', {willReadFrequently: true});
  g.drawImage(im, 0, 0);
  const w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data;
  const pal = [[0, 0, 0, 0]], mapa = new Map([[0, 0]]), idx = new Array(w*h);
  for (let k = 0, p = 0; k < d.length; k += 4, p++) {
    if (!d[k+3]) { idx[p] = 0; continue; }
    const clave = (d[k] << 24) + (d[k+1] << 16) + (d[k+2] << 8) + d[k+3];
    let i = mapa.get(clave);
    if (i === undefined) { i = pal.length; pal.push([d[k], d[k+1], d[k+2], d[k+3]]); mapa.set(clave, i); }
    idx[p] = i;
  }
  return {w, h, pal, idx};
}, b64);

let total = 0;
for (const n of SOLO ? [] : COPIAS) {
  const src = fs.readFileSync(path.join(PZ, n + '.png'));
  const r = await leer('data:image/png;base64,' + src.toString('base64'));
  if (r.pal.length > 256) { console.log('FALLA ' + n + ': ' + r.pal.length + ' colores (> 256)'); process.exit(1); }
  const out = pngIndexado(r.w, r.h, r.pal, r.idx);
  fs.writeFileSync(path.join(DST, n + '.png'), out);
  total += out.length;
  console.log(n.padEnd(14) + (r.w + 'x' + r.h).padEnd(10) + 'logico ' + (r.w/4) + 'x' + (r.h/4) + '  ' + String(r.pal.length).padStart(3) + ' colores  ' +
    String(src.length).padStart(7) + ' -> ' + String(out.length).padStart(7) + ' bytes');
}

/* ---------- 2. jefes 2-5: procesar el original ---------- */
for (const J of JEFES) {
  if (SOLO && J.n !== SOLO) continue;
  const src = fs.readFileSync(path.join(ORIG, J.src));
  const r = await page.evaluate(async ({b64, W, H, N}) => {
    const im = new Image();
    im.src = b64;
    await im.decode();
    const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    let c = mkc(im.naturalWidth, im.naturalHeight);
    let g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(im, 0, 0);
    /* a) sin fondo: flood fill desde el borde. Un px es fondo si esta pegado a otro px de fondo
       (continuidad local) y no se aleja del color del borde de donde arranco la rama (anclaje):
       asi un fondo con degradado se va entero y la rampa de antialias no se come el dibujo. */
    let w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data;
    const LOCAL = 14, ANCLA = 48;
    const cerca = (i, j) => Math.abs(d[i]-d[j]) <= LOCAL && Math.abs(d[i+1]-d[j+1]) <= LOCAL && Math.abs(d[i+2]-d[j+2]) <= LOCAL;
    const anclado = (i, s) => Math.abs(d[i]-d[s]) <= ANCLA && Math.abs(d[i+1]-d[s+1]) <= ANCLA && Math.abs(d[i+2]-d[s+2]) <= ANCLA;
    const bg = new Uint8Array(w*h), st = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x == 0 || y == 0 || x == w-1 || y == h-1) st.push(y*w+x, y*w+x, y*w+x);
    while (st.length) {
      const s = st.pop(), q = st.pop(), p = st.pop();
      if (bg[p]) continue;
      if (d[p*4+3] && !(cerca(p*4, q*4) && anclado(p*4, s*4))) continue;
      bg[p] = 1;
      d[p*4+3] = 0;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) st.push(p-1, p, s);
      if (x < w-1) st.push(p+1, p, s);
      if (y > 0) st.push(p-w, p, s);
      if (y < h-1) st.push(p+w, p, s);
    }
    /* halo: los 2 px opacos pegados al fondo (borde antialias) tambien se van */
    for (let k = 0; k < 2; k++) {
      const fuera = [];
      for (let p = 0; p < w*h; p++) if (!bg[p] && d[p*4+3]) {
        const x = p % w, y = (p / w) | 0;
        if ((x > 0 && bg[p-1]) || (x < w-1 && bg[p+1]) || (y > 0 && bg[p-w]) || (y < h-1 && bg[p+w])) fuera.push(p);
      }
      for (const p of fuera) d[p*4+3] = 0;
    }
    g.putImageData(new ImageData(d, w, h), 0, 0);
    /* b) recorte al contenido */
    let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y*w+x)*4+3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const cw = x1-x0+1, ch = y1-y0+1;
    const rec = mkc(cw, ch);
    rec.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
    /* c) reduccion en pasos hasta el tamano logico (encaja y centra) */
    const s = Math.min(W/cw, H/ch), tw = Math.max(1, Math.round(cw*s)), th = Math.max(1, Math.round(ch*s));
    let cur = rec;
    while (cur.width > tw*2 && cur.height > th*2) {
      const nx = mkc(Math.max(tw, cur.width >> 1), Math.max(th, cur.height >> 1)), ng = nx.getContext('2d');
      ng.imageSmoothingEnabled = true;
      ng.drawImage(cur, 0, 0, nx.width, nx.height);
      cur = nx;
    }
    const small = mkc(W, H), sg = small.getContext('2d', {willReadFrequently: true});
    sg.imageSmoothingEnabled = true;
    sg.imageSmoothingQuality = 'high';
    sg.drawImage(cur, Math.round((W-tw)/2), Math.round((H-th)/2), tw, th);
    /* d) cuantizacion (k-means) + alfa binaria */
    const sd = sg.getImageData(0, 0, W, H).data, px = [];
    for (let p = 0; p < W*H; p++) if (sd[p*4+3] > 128) px.push([sd[p*4], sd[p*4+1], sd[p*4+2]]);
    let seed = 12345;
    const rnd = () => { seed = (seed*1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const cen = [];
    for (let i = 0; i < N; i++) cen.push(px[(rnd()*px.length) | 0].slice());
    const dist = (a, b) => { const dr = a[0]-b[0], dg = a[1]-b[1], db = a[2]-b[2]; return dr*dr + dg*dg + db*db; };
    for (let it = 0; it < 10; it++) {
      const sum = cen.map(() => [0, 0, 0, 0]);
      for (const p of px) {
        let bi = 0, bd = 1e12;
        for (let i = 0; i < N; i++) { const dd = dist(p, cen[i]); if (dd < bd) { bd = dd; bi = i; } }
        sum[bi][0] += p[0]; sum[bi][1] += p[1]; sum[bi][2] += p[2]; sum[bi][3]++;
      }
      for (let i = 0; i < N; i++) if (sum[i][3]) cen[i] = [sum[i][0]/sum[i][3], sum[i][1]/sum[i][3], sum[i][2]/sum[i][3]];
    }
    const pal = [[0, 0, 0, 0]], idx = new Array(W*H);
    for (let p = 0; p < W*H; p++) {
      if (sd[p*4+3] <= 128) { idx[p] = 0; continue; }
      const q = [sd[p*4], sd[p*4+1], sd[p*4+2]];
      let bi = 0, bd = 1e12;
      for (let i = 0; i < N; i++) { const dd = dist(q, cen[i]); if (dd < bd) { bd = dd; bi = i; } }
      const c3 = cen[bi].map(v => Math.round(v));
      let k = pal.findIndex(e => e[0] === c3[0] && e[1] === c3[1] && e[2] === c3[2] && e[3] === 255);
      if (k < 0) { k = pal.length; pal.push([c3[0], c3[1], c3[2], 255]); }
      idx[p] = k;
    }
    /* e) x4 sin suavizado */
    const big = mkc(W*4, H*4), bg2 = big.getContext('2d', {willReadFrequently: true});
    bg2.fillStyle = '#000';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = idx[y*W+x];
      if (!k) continue;
      bg2.fillStyle = 'rgb(' + pal[k][0] + ',' + pal[k][1] + ',' + pal[k][2] + ')';
      bg2.fillRect(x*4, y*4, 4, 4);
    }
    const bd = bg2.getImageData(0, 0, W*4, H*4).data, pal2 = [[0, 0, 0, 0]], mapa = new Map([[0, 0]]), idx2 = new Array(W*4*H*4);
    for (let k = 0, p = 0; k < bd.length; k += 4, p++) {
      if (!bd[k+3]) { idx2[p] = 0; continue; }
      const clave = (bd[k] << 24) + (bd[k+1] << 16) + (bd[k+2] << 8) + bd[k+3];
      let i = mapa.get(clave);
      if (i === undefined) { i = pal2.length; pal2.push([bd[k], bd[k+1], bd[k+2], bd[k+3]]); mapa.set(clave, i); }
      idx2[p] = i;
    }
    return {w: W*4, h: H*4, pal: pal2, idx: idx2, rec: [cw, ch], encaja: [tw, th]};
  }, {b64: 'data:image/png;base64,' + src.toString('base64'), W: J.w, H: J.h, N: 48});
  if (r.pal.length > 256) { console.log('FALLA ' + J.n + ': ' + r.pal.length + ' colores (> 256)'); process.exit(1); }
  const out = pngIndexado(r.w, r.h, r.pal, r.idx);
  fs.writeFileSync(path.join(DST, J.n + '.png'), out);
  total += out.length;
  console.log(J.n.padEnd(14) + (r.w + 'x' + r.h).padEnd(10) + 'logico ' + J.w + 'x' + J.h + '  ' + String(r.pal.length).padStart(3) + ' colores  ' +
    String(src.length).padStart(7) + ' -> ' + String(out.length).padStart(7) + ' bytes   recorte ' + r.rec.join('x') + ' -> ' + r.encaja.join('x'));
}
await browser.close();
console.log('TOTAL nuevas piezas: ' + total + ' bytes');
