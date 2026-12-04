/* tools/img-etapa4c.mjs
   Etapa 4c: genera las piezas PNG a 4x de los items M, C y L con la misma moneda que item.png
   (misma forma, borde y sombreado; otra letra/color). No toca ningun otro archivo de public/.
     node tools/img-etapa4c.mjs
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'img');
const browser = await chromium.launch();
const page = await browser.newPage();
const piezas = await page.evaluate(() => {
  const K = 4;                                   // 1 px de arte = 1/4 de px logico
  const GLIFOS = {
    $: ['..X..', '.XXXX', 'X.X..', '.XXX.', '..X.X', 'XXXX.', '..X..'],
    P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
    avion: ['....w....', '...www...', '.r.wbw.r.', 'wwwwwwwww', '.s.www.s.', '.s..w..s.', '...sss...']};
  const GC = {w: '#e6ebf5', s: '#9aa7c0', b: '#3fa9e0', r: '#e43b44'};
  /* moneda: circulo con borde oscuro, aro y tres tonos (luz arriba-izquierda) */
  const moneda = (s, pal, glifo, colGlifo, colBorde, extra) => {
    const c = document.createElement('canvas');
    c.width = s * K; c.height = s * K;
    const g = c.getContext('2d'), R = s / 2 - .5, cc = s / 2;
    const px = (i, j, col) => { g.fillStyle = col; g.fillRect(i * K, j * K, K, K); };
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const dx = i + .5 - cc, dy = j + .5 - cc, d = Math.hypot(dx, dy);
      if (d > R) continue;
      if (d > R - 1) { px(i, j, '#14101e'); continue; }
      const t = (-dx * .6 - dy * .8) / R;
      if (d > R - 2.5) px(i, j, pal.aro);
      else px(i, j, t > .45 ? pal.luz : t > -.35 ? pal.medio : pal.sombra);
    }
    const gl = typeof glifo == 'string' ? GLIFOS[glifo] : glifo, gw = gl[0].length, gh = gl.length;
    const x0 = Math.round(cc - gw / 2), y0 = Math.round(cc - gh / 2);
    const celdas = [];
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const ch = gl[j][i];
      if (ch != '.') celdas.push([x0 + i, y0 + j, ch]);
    }
    for (const [i, j] of celdas) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      const q = [i + a, j + b];
      if (!celdas.some(c2 => c2[0] == q[0] && c2[1] == q[1]) && Math.hypot(q[0] + .5 - cc, q[1] + .5 - cc) < R - 1) px(q[0], q[1], colBorde);
    }
    for (const [i, j, ch] of celdas) px(i, j, typeof colGlifo == 'string' ? colGlifo : (colGlifo[ch] || '#fff'));
    if (extra) extra(px, cc, R);
    return c.toDataURL('image/png');
  };
  const ORO = {luz: '#ffe478', medio: '#feae34', sombra: '#f9920b', aro: '#c9741a'};
  const VIOLETA = {luz: '#d7bcff', medio: '#7a4bd0', sombra: '#4a2a8a', aro: '#2a1550'};
  const VERDE = {luz: '#c8ffd8', medio: '#3fbf6a', sombra: '#2a8a48', aro: '#124a28'};
  /* item de carga: el icono de la accion unica (aro con estela + P-38) dentro de la moneda */
  const aro = (px, cc, R) => {
    const STOPS = ['#a22633', '#f77622', '#feae34', '#fff6c8'];
    for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) {
      const dx = i + .5 - cc, dy = j + .5 - cc, d = Math.hypot(dx, dy);
      let a = Math.atan2(dy, dx);
      if (a < 10 * Math.PI / 180) a += 2 * Math.PI;
      if (a > 310 * Math.PI / 180) continue;
      const t = (a - 10 * Math.PI / 180) / (300 * Math.PI / 180), w = t > .55 ? 1.6 : 1;
      if (d > 9 - w && d <= 9) px(i, j, STOPS[Math.min(3, Math.floor(t * 4))]);
    }
  };
  return {
    'item-m': moneda(16, ORO, '$', '#1a4c7c', '#ffffff'),
    'item-c': moneda(24, VIOLETA, GLIFOS.avion, GC, '#14101e', aro),
    'item-l': moneda(16, VERDE, GLIFOS.avion, GC, '#14101e')};
});
for (const [n, u] of Object.entries(piezas)) {
  const f = path.join(OUT, n + '.png');
  fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
  console.log('escrito ' + path.relative(ROOT, f));
}
await browser.close();
