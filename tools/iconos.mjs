/* tools/iconos.mjs
   Genera los iconos PNG de la PWA (192, 512, maskable 512 y apple-touch 180)
   reutilizando el sprite del avion del juego (public/js/sprites.js) sobre fondo
   azul noche. Usa Playwright (no lo usa el juego).
     node tools/iconos.mjs
   Los iconos quedan versionados en public/icons/. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const OUT = path.join(PUB, 'icons');
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<div id="stage"><canvas id="g"></canvas></div>');
await page.addScriptTag({ content: fs.readFileSync(path.join(PUB, 'js/config.js'), 'utf8') });
await page.addScriptTag({ content: fs.readFileSync(path.join(PUB, 'js/sprites.js'), 'utf8') });

const urls = await page.evaluate(() => {
  const spr = PF[3];                      // avion centrado del juego (112x104)
  let seed = 1947;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mk = (size, fill) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#1b2547');
    bg.addColorStop(.5, '#0c1226');
    bg.addColorStop(1, '#070912');
    g.fillStyle = bg;
    g.fillRect(0, 0, size, size);
    g.fillStyle = '#8fa0c8';
    for (let i = 0; i < 44; i++) {
      g.globalAlpha = .2 + rnd() * .6;
      const s = Math.max(1, size * .01 * (.5 + rnd()));
      g.fillRect((rnd() * size) | 0, (rnd() * size) | 0, s, s);
    }
    g.globalAlpha = 1;
    const s = size * fill / Math.max(spr.width, spr.height), w = spr.width * s, h = spr.height * s;
    const glow = g.createRadialGradient(size/2, size/2, 0, size/2, size/2, w * .8);
    glow.addColorStop(0, 'rgba(90,140,220,.28)');
    glow.addColorStop(1, 'rgba(90,140,220,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, size, size);
    g.imageSmoothingEnabled = false;
    g.drawImage(spr, (size - w)/2, (size - h)/2, w, h);
    return c.toDataURL('image/png');
  };
  return {
    'icon-192.png': mk(192, .86),
    'icon-512.png': mk(512, .86),
    'icon-maskable-512.png': mk(512, .62),   // dentro de la zona segura (circulo 80%)
    'apple-touch-icon-180.png': mk(180, .86)
  };
});

for (const [name, url] of Object.entries(urls)) {
  const buf = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log(`icons/${name} ${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)} ${buf.length}b`);
}
await browser.close();
