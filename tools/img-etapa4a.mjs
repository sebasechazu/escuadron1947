/* tools/img-etapa4a.mjs
   Etapa 4a (interfaz): copia a public/img/ las 2 piezas de la maqueta que usa el juego (PNG a 4x, sin procesar):
   emblema del titulo y marco de panel. Los marcos del HUD se arman por partes en hud.js (marcoHud).
   Al panel copiado se le saca la barra interior del borde de arriba (puntos, rayas y abrazaderas): las
   25 filas logicas de arriba pasan a ser el espejo vertical de las 25 de abajo, asi el borde superior
   queda igual a los otros tres (marco de metal con remaches + sombra interior) y el interior, azul #110f45.

   Uso: node tools/img-etapa4a.mjs
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ORIGEN = 'docs/img/maqueta/piezas', DESTINO = 'public/img';
const PIEZAS = ['emblema.png', 'panel.png'];
const FILAS = 25;                          // filas logicas del borde de arriba que se espejan desde abajo
fs.mkdirSync(DESTINO, { recursive: true });
for (const n of PIEZAS) {
  fs.copyFileSync(path.join(ORIGEN, n), path.join(DESTINO, n));
  console.log('copiada ' + n + ' -> ' + path.join(DESTINO, n));
}
const b64 = fs.readFileSync(path.join(DESTINO, 'panel.png')).toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage();
const url = await page.evaluate(async ({ b64, FILAS }) => {
  const im = new Image();
  im.src = 'data:image/png;base64,' + b64;
  await im.decode();
  const W = im.naturalWidth, H = im.naturalHeight, K = 4, n = FILAS * K;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  const src = g.getImageData(0, 0, W, H), out = new ImageData(W, H);
  out.data.set(src.data);
  for (let y = 0; y < n; y++) out.data.set(src.data.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);   // espejo vertical
  g.putImageData(out, 0, 0);
  return c.toDataURL('image/png');
}, { b64, FILAS });
await browser.close();
fs.writeFileSync(path.join(DESTINO, 'panel.png'), Buffer.from(url.split(',')[1], 'base64'));
console.log('panel.png: borde de arriba espejado del de abajo (' + FILAS + ' filas logicas)');
