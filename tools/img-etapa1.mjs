/* tools/img-etapa1.mjs
   Copia a public/img/ las piezas de la etapa 1 desde docs/img/maqueta/piezas/ y las
   recodifica como PNG indexado (paleta exacta: las piezas tienen <= 40 colores y alfa
   0/255, asi que no hay perdida). El service worker las levanta solo (tools/version.mjs
   recorre public/).

   Uso: node tools/img-etapa1.mjs
*/
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const SRC = 'docs/img/maqueta/piezas/';
const DST = 'public/img/';
const PIEZAS = ['jugador', 'zero', 'zero-rojo', 'zero-nocturno', 'med', 'jefe', 'bala-jugador', 'bala-enemiga',
  'bala-jefe', 'explosion-chica', 'explosion-grande', 'item'];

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
let total = 0, antes = 0;
for (const n of PIEZAS) {
  const src = fs.readFileSync(path.join(SRC, n + '.png'));
  const b64 = 'data:image/png;base64,' + src.toString('base64');
  const r = await page.evaluate(async (b64) => {
    const im = new Image();
    im.src = b64;
    await im.decode();
    const c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const g = c.getContext('2d');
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
  if (r.pal.length > 256) { console.log('FALLA ' + n + ': ' + r.pal.length + ' colores (> 256)'); process.exit(1); }
  const out = pngIndexado(r.w, r.h, r.pal, r.idx);
  fs.writeFileSync(path.join(DST, n + '.png'), out);
  antes += src.length; total += out.length;
  console.log(n.padEnd(18) + r.w + 'x' + r.h + '  ' + String(r.pal.length).padStart(3) + ' colores  ' +
    String(src.length).padStart(7) + ' -> ' + String(out.length).padStart(7) + ' bytes');
}
await browser.close();
console.log('TOTAL ' + antes + ' -> ' + total + ' bytes (' + Math.round((1 - total/antes)*100) + ' % menos)');
