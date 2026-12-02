/* tools/inventario.mjs
   Hoja de inventario visual: TODOS los sprites y pantallas actuales del juego,
   rotulados con su origen (archivo:linea) y su tamano.
   No modifica el juego: abre public/ con Playwright, captura el estado real de
   cada pantalla y extrae los sprites de los globals del juego.
     npx serve public -l 5055      (en otra terminal)
     node tools/inventario.mjs
   Salida: docs/img/estilo-inventario.png (PNG de analisis: no se versiona). */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const OUT = path.join(ROOT, 'docs', 'img');
const URL_BASE = process.env.INV_URL || 'http://localhost:5055/';
fs.mkdirSync(OUT, { recursive: true });

/* helpers de estado para capturar cada pantalla del juego */
const DEV = `window.__inv = {
  jump: (L) => { lvl = L; base = 0; lvScores = []; lives = 3; pw = 1; cargas = 3;
    nextX = 30000; pl = {x: W/2, y: H-40, inv: 2, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0};
    startLevel(L); st = 'play'; banner = null; en = []; eb = []; },
  boss: () => { en = []; eb = []; boss = makeBoss(LV[lvl].boss); boss.on = 1; boss.y = boss.ty; intro = null; st = 'play'; },
  card: (k) => { intro = {k, ph: 'show', t: 2.2, fast: 0}; },
  secret: () => { intro = {k: 'kaneda', ph: 'show', t: 4.2}; },
  loot: () => { it.push({k: 'P', x: 44, y: 118, ttl: 7, t: 1, vy: 16});
    it.push({k: 'M', x: 88, y: 118, ttl: 6, t: 1, vy: 16});
    it.push({k: 'C', x: 132, y: 118, ttl: 7, t: 1, vy: 15});
    it.push({k: 'L', x: 176, y: 118, ttl: 9, t: 1, vy: 14});
    eb.push({x: 60, y: 200, vx: 0, vy: 40, c: 0}); eb.push({x: 120, y: 218, vx: 0, vy: 40, c: 1});
    boom(168, 258, 2); },
  menu: () => { st = 'menu'; menuScr = 'main'; menuI = 0; },
  ctrl: () => { st = 'menu'; menuScr = 'ctrl'; menuI = 0; },
  pause: () => { st = 'pause'; menuScr = 'pause'; menuI = 0; },
  over: () => { st = 'over'; fichas = 2; contT = 17; score = 45678; lvl = 1; },
  final: () => { st = 'final'; score = 123456; hi = 200000; recordNuevo = 1;
    lvScores = [10000, 20000, 30000, 40000, 50000]; finSel = 0; finMsg = ''; contUsed = 1; },
  rank: () => { st = 'rank'; rkSub = 'top'; rkAviso = ''; rkUrl = () => 'http://localhost:9/rank';
    rkTop = [{puesto: 1, nombre: 'PILOTO', puntos: 250000, kaneda: 1},
             {puesto: 2, nombre: 'RECRUTA', puntos: 140000, kaneda: 0},
             {puesto: 3, nombre: 'ACE', puntos: 90000, kaneda: 0},
             {puesto: 4, nombre: 'ZAPA', puntos: 70000, kaneda: 0},
             {puesto: 5, nombre: 'LEVI', puntos: 50000, kaneda: 0}]; },
  nombre: () => { st = 'rank'; rkSub = 'nombre'; rkSlots = ['P', 'I', 'L', 'O', 'T']; rkCursor = 0; },
  share: () => shareCanvas({score: 123456, nivel: 3, record: true, victoria: false, kaneda: true}).toDataURL('image/png')
};`;

const browser = await chromium.launch();
const logs = [];

/* ---------- 1) pagina del juego: capturas de las pantallas ---------- */
const ctx = await browser.newContext({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1 });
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

const shots = [];
const grab = async (name, label, sub) => {
  process.stdout.write('shot ' + name + '\n');
  const buf = await page.locator('#g').screenshot();
  shots.push({ name, label, sub, data: buf.toString('base64') });
};
const set = async (fn, arg) => { await page.evaluate(([f, a]) => window.__inv[f](a), [fn, arg]); await page.waitForTimeout(420); };

await grab('title', 'TITULO / LOGO', 'hud.js:131 logo()');
await set('menu'); await grab('menu', 'MENU PRINCIPAL', 'hud.js:258 drawMenu()');
await set('ctrl'); await grab('ctrl', 'PANTALLA DE CONTROLES', 'hud.js:261 panel + tx');
await set('jump', 0); await page.waitForTimeout(1500); await grab('game', 'JUEGO (mar + HUD + enemigos)', 'render.js:164 world()');
await set('loot'); await grab('loot', 'ITEMS, BALAS Y EXPLOSION', 'render.js:206 items / render.js:250');
await set('boss'); await page.waitForTimeout(700); await grab('boss', 'JEFE 1 (HALCON VERDE)', 'bosses.js:63 BS1');
await set('card', 'b3'); await grab('card', 'PRESENTACION DE JEFE (retrato)', 'intro.js:265 drawIntro()');
await set('secret'); await grab('secret', 'PRESENTACION SECRETA (Kaneda)', 'intro.js:222 drawSecretIntro()');
await set('pause'); await grab('pause', 'PAUSA', 'hud.js:90 hud() / menus.js:6');
await set('over'); await grab('over', 'CONTINUAR (GAME OVER)', 'hud.js:178 st==over');
await set('final'); await grab('final', 'PUNTAJE FINAL', 'hud.js:196 st==final');
await set('rank'); await grab('rank', 'RANKING (MEJORES 10)', 'ranking.js:251 rkDibujar()');
await set('nombre'); await grab('nombre', 'CARGA DE NOMBRE', 'ranking.js:295 rkDibujaNombre()');
process.stdout.write('share...\n');
const shareURL = await page.evaluate(() => window.__inv.share());

/* ---------- 2) pagina limpia: solo los scripts que definen los sprites ---------- */
const p2 = await browser.newPage();
p2.on('console', m => process.stdout.write('  [p2] ' + m.text() + '\n'));
await p2.setContent('<div id="stage"><canvas id="g"></canvas></div>');
await p2.addScriptTag({ content: fs.readFileSync(path.join(PUB, 'js/config.js'), 'utf8') });
await p2.addScriptTag({ content: fs.readFileSync(path.join(PUB, 'js/sprites.js'), 'utf8') });
await p2.addScriptTag({ content: fs.readFileSync(path.join(PUB, 'js/bosses.js'), 'utf8') });
await p2.addScriptTag({ content: fs.readFileSync(path.join(PUB, 'js/scenery.js'), 'utf8') });
await p2.addScriptTag({ content: fs.readFileSync(path.join(PUB, 'js/intro.js'), 'utf8') });

process.stdout.write('sprites...\n');
const spriteData = await p2.evaluate(() => {
  const out = [];
  const add = (label, sub, cv) => {
    if (!cv) { console.log('skip ' + label); return; }
    const c = cv.hd || cv;
    out.push({ label, sub, url: c.toDataURL('image/png'), w: c.width, h: c.height });
    console.log('ok ' + label + ' ' + c.width + 'x' + c.height);
  };
  add('AVION JUGADOR (ref)', 'sprites.js:95 playerFrame', PF[3]);
  add('AVION INCLINADO -3', 'sprites.js:252 PF[0]', PF[0]);
  add('AVION INCLINADO +3', 'sprites.js:252 PF[6]', PF[6]);
  add('SOMBRA DEL AVION', 'sprites.js:253 PFS[3]', PFS[3]);
  add('AVION BLANCO (flash)', 'sprites.js:256 PFW[3]', PFW[3]);
  add('ENEMIGO ZERO', 'sprites.js:264 ZERO', ZERO);
  add('ENEMIGO RED', 'sprites.js:264 RED', RED);
  add('ENEMIGO NIGHT', 'sprites.js:264 NIGHT', NIGHT);
  add('ENEMIGO PESADO', 'sprites.js:265 MED', MED);
  add('BARCO DESTRUCTOR', 'sprites.js:295 DEST', DEST);
  add('BARCO PESADO', 'sprites.js:295 BOAT', BOAT);
  add('TORRETA AA', 'sprites.js:296 AAS', AAS);
  add('PORTANAVES', 'sprites.js:302 CARR', CARR);
  add('JEFE 1 HALCON', 'bosses.js:63 BS1', BS1);
  add('JEFE 2 GIGANTE', 'bosses.js:63 BS2', BS2);
  add('JEFE 3 CONDOR', 'bosses.js:63 BS3', BS3);
  add('JEFE 4 ALA NEGRA', 'bosses.js:64 BS4', BS4);
  add('JEFE 5 LEVIATAN', 'bosses.js:64 BS5', BS5);
  add('RETRATO PILOTO 1', 'intro.js:22 pilotArt', PORT.b1);
  add('RETRATO PILOTO 2', 'intro.js:22 pilotArt', PORT.b2);
  add('RETRATO PILOTO 3', 'intro.js:22 pilotArt', PORT.b3);
  add('RETRATO PILOTO 4', 'intro.js:22 pilotArt', PORT.b4);
  add('RETRATO PILOTO 5', 'intro.js:22 pilotArt', PORT.b5);
  add('RETRATO SECRETO', 'intro.js:111 kanedaArt', KAN_PORT);
  add('AVION MINI (HUD)', 'sprites.js:262 MINI', MINI);
  add('BALA ENEMIGA 1', 'sprites.js:343 EBS[0]', EBS[0]);
  add('BALA ENEMIGA 2', 'sprites.js:343 EBS[1]', EBS[1]);
  add('EXPLOSION 1', 'sprites.js:410 EXP[0]', EXP[0]);
  add('EXPLOSION 2', 'sprites.js:410 EXP[1]', EXP[1]);
  add('EXPLOSION 3', 'sprites.js:410 EXP[2]', EXP[2]);
  add('EXPLOSION 4', 'sprites.js:410 EXP[3]', EXP[3]);
  add('ICONO ACCION UNICA', 'sprites.js:429 ICOACC', ICOACC);
  add('TILE DE MAR', 'scenery.js:187 seaTile', seaTile(LV[0]).hd);
  add('ISLA', 'scenery.js:65 island', island(70, 50, rng(9), 0).hd);
  add('NUBE', 'scenery.js:55 cloud', cloud(60, 30, rng(11)).hd);
  add('ARRECIFE', 'scenery.js:111 reef', reef(48, 36, rng(3)).hd);
  console.log('coast...');
  const ct = coast();
  const crop = document.createElement('canvas');
  crop.width = 512; crop.height = 320;
  crop.getContext('2d').drawImage(ct.hd, 0, 0, 512, 320);
  add('COSTA (recorte)', 'scenery.js:132 coast', crop);
  return out;
});
await p2.close();

/* ---------- 3) hoja ---------- */
const sheet = await page.evaluate(async ({ sprites, screens, share }) => {
  const load = u => new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('img ' + u.slice(0, 40)));
    i.src = u;
  });
  const CW = 1680, PAD = 24;
  const cols = 8, cw = (CW - PAD * 2) / cols, imgH = 132, rowH = imgH + 54;
  const scCols = 4, scw = (CW - PAD * 2) / scCols, scH = 300, scRow = scH + 46;
  const rows = Math.ceil(sprites.length / cols);
  const srows = Math.ceil((screens.length + 1) / scCols);
  const sh = document.createElement('canvas');
  sh.width = CW;
  sh.height = PAD + 120 + rows * rowH + 60 + srows * scRow + PAD;
  const g = sh.getContext('2d');
  const F = (px, bold) => (bold ? 'bold ' : '') + px + 'px monospace';
  g.fillStyle = '#0a0d1c'; g.fillRect(0, 0, sh.width, sh.height);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let y = PAD + 28;
  g.fillStyle = '#feae34'; g.font = F(24, true);
  g.fillText('ESCUADRON 1947 - INVENTARIO VISUAL ACTUAL', PAD, y);
  g.fillStyle = '#8f96a8'; g.font = F(14);
  g.fillText('Todo lo que sigue es lo que hay HOY en el juego. Referencia de estilo: el avion del jugador (sprites.js:95 playerFrame).', PAD, y + 24);
  g.fillText('Sizes = px del lienzo del sprite. "Logical" = px de pantalla (W = 256 logicos).', PAD, y + 44);
  y += 86;
  g.fillStyle = '#3fa9e0'; g.font = F(18, true);
  g.fillText('1 - SPRITES Y ELEMENTOS', PAD, y);
  y += 12;
  const fit = (im, maxW, maxH) => {
    const s = Math.min(maxW / im.width, maxH / im.height, 4);
    return { w: im.width * s, h: im.height * s };
  };
  const loaded = await Promise.all(sprites.map(s => load(s.url).then(im => ({ ...s, im }))));
  loaded.forEach((s, i) => {
    const cx = PAD + (i % cols) * cw, cy = y + Math.floor(i / cols) * rowH;
    g.fillStyle = (i % 2) ? '#10142a' : '#0d1122';
    g.fillRect(cx, cy, cw - 6, rowH - 6);
    const sz = fit(s.im, cw - 44, imgH - 18);
    g.imageSmoothingEnabled = false;
    g.drawImage(s.im, cx + (cw - 6 - sz.w) / 2, cy + 10 + (imgH - 18 - sz.h) / 2, sz.w, sz.h);
    g.imageSmoothingEnabled = true;
    g.fillStyle = '#e8ecf5'; g.font = F(13, true);
    g.fillText(s.label.slice(0, 26), cx + 8, cy + imgH + 18);
    g.fillStyle = '#8f96a8'; g.font = F(12);
    g.fillText(s.sub.slice(0, 30), cx + 8, cy + imgH + 36);
    g.fillStyle = '#5a6488'; g.font = F(11);
    g.fillText(s.im.width + 'x' + s.im.height + ' px', cx + 8, cy + imgH + 50);
  });
  y += rows * rowH + 34;
  g.fillStyle = '#3fa9e0'; g.font = F(18, true);
  g.fillText('2 - PANTALLAS', PAD, y);
  y += 12;
  const cells = screens.concat([{ label: 'POSTER PARA COMPARTIR', sub: 'share.js:30 shareCanvas()', data: share }]);
  const src = c => c.data.startsWith('data:') ? c.data : 'data:image/png;base64,' + c.data;
  const imgs = await Promise.all(cells.map(c => load(src(c)).then(im => ({ ...c, im }))));
  imgs.forEach((c, i) => {
    const cx = PAD + (i % scCols) * scw, cy = y + Math.floor(i / scCols) * scRow;
    g.fillStyle = '#0d1122'; g.fillRect(cx, cy, scw - 10, scRow - 10);
    const sz = fit(c.im, scw - 44, scH - 18);
    g.drawImage(c.im, cx + (scw - 10 - sz.w) / 2, cy + 8, sz.w, sz.h);
    g.fillStyle = '#e8ecf5'; g.font = F(13, true);
    g.fillText(c.label.slice(0, 32), cx + 6, cy + scH + 18);
    g.fillStyle = '#8f96a8'; g.font = F(12);
    g.fillText(c.sub.slice(0, 46), cx + 6, cy + scH + 36);
  });
  return sh.toDataURL('image/png');
}, { sprites: spriteData, screens: shots, share: shareURL });

fs.writeFileSync(path.join(OUT, 'estilo-inventario.png'), Buffer.from(sheet.split(',')[1], 'base64'));
const st = fs.statSync(path.join(OUT, 'estilo-inventario.png'));
console.log('docs/img/estilo-inventario.png ' + st.size + ' bytes');
if (logs.length) console.log('CONSOLA:\n' + logs.join('\n'));
await browser.close();
