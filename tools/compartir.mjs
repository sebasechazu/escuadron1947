/* tools/compartir.mjs
   Prueba de la imagen de compartir (1080x1920) y de la Web Share API:
     - canShare/share se invocan con un archivo PNG
     - fallback: descarga del PNG y apertura de wa.me
     - guarda un PNG de ejemplo generado por el codigo real
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/compartir.mjs --url=http://localhost:5055/ --out=docs/img
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5055/';
const OUT = args.out || 'docs/img';
fs.mkdirSync(OUT, { recursive: true });

const fallos = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : ''));
  if (!cond)fallos.push(txt);
  return cond};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 411, height: 850 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, { waitUntil: 'load' });
await page.waitForTimeout(1200);

/* --- 1. PNG de ejemplo generado por el codigo real --- */
const dataUrl = await page.evaluate(async () => {
  const c = shareCanvas({score: 128500, nivel: 4, hi: 210000, record: true, usadas: 2, victoria: false, url: 'https://escuadron1947-sebas.web.app'});
  return {url: c.toDataURL('image/png'), w: c.width, h: c.height};
});
const b64 = dataUrl.url.split(',')[1];
const buf = Buffer.from(b64, 'base64');
fs.writeFileSync(path.join(OUT, 'compartir-ejemplo.png'), buf);
ok(dataUrl.w == 1080 && dataUrl.h == 1920, 'la imagen es de 1080x1920 (formato estado)', dataUrl.w + 'x' + dataUrl.h);
ok(buf.length > 20000, 'el PNG tiene contenido', buf.length + ' bytes');
console.log('PNG=' + path.join(OUT, 'compartir-ejemplo.png') + ' bytes=' + buf.length);

/* --- 2. share con archivo (mock de navigator.share) --- */
const sh = await page.evaluate(() => {
  const calls = [];
  navigator.canShare = o => { calls.push({tipo: 'canShare', archivo: o.files && o.files[0] && o.files[0].name, tipoMime: o.files && o.files[0] && o.files[0].type, bytes: o.files && o.files[0] && o.files[0].size}); return true; };
  navigator.share = o => { calls.push({tipo: 'share', archivo: o.files && o.files[0] && o.files[0].name, tipoMime: o.files && o.files[0] && o.files[0].type, bytes: o.files && o.files[0] && o.files[0].size, texto: o.text, url: o.url, titulo: o.title}); return Promise.resolve(); };
  score = 128500; lvl = 3; hi = 210000; recordNuevo = 1; contUsed = 2; st = 'final';
  const r = compartirPuntaje();
  return {r, calls, finMsg};
});
ok(sh.r == 'share', 'compartirPuntaje() usa la Web Share API', 'r=' + sh.r);
ok(sh.calls.some(c => c.tipo == 'canShare' && c.tipoMime == 'image/png'), 'canShare recibe un archivo image/png', JSON.stringify(sh.calls[0]));
const call = sh.calls.find(c => c.tipo == 'share');
ok(!!call && call.tipoMime == 'image/png' && call.bytes > 20000, 'share() recibe el PNG del puntaje', JSON.stringify(call));
ok(!!call && /puntos en Escuadr/.test(call.texto) && /https?:\/\//.test(call.url), 'el texto compartido tiene puntaje y URL', call && call.texto);

/* --- 3. fallback: sin share con archivos --- */
const fb = await page.evaluate(() => {
  navigator.canShare = () => false;
  navigator.share = () => Promise.reject(new Error('no share'));
  const urls = [];
  const w = window.open;
  window.open = u => { urls.push(u); return null; };
  let descarga = null;
  const oc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() { if (this.download) descarga = {download: this.download, href: this.href.slice(0, 30)}; };
  touchMode = true;
  const r = compartirPuntaje();
  HTMLAnchorElement.prototype.click = oc;
  window.open = w;
  return {r, urls, descarga, finMsg};
});
ok(fb.r == 'fallback', 'sin Web Share API se usa el fallback', 'r=' + fb.r);
ok(!!fb.descarga && fb.descarga.download.endsWith('.png'), 'el fallback descarga el PNG', JSON.stringify(fb.descarga));
ok(fb.urls.some(u => u.startsWith('https://wa.me/?text=')), 'el fallback abre wa.me con el texto', fb.urls[0]);
ok(decodeURIComponent(fb.urls[0] || '').includes('Escuadrón 1947'), 'el texto de wa.me menciona el juego');

/* --- 4. escritorio: copia el enlace al portapapeles --- */
const ds = await page.evaluate(async () => {
  navigator.canShare = () => false;
  touchMode = false;
  let copiado = null;
  Object.defineProperty(navigator, 'clipboard', {value: {writeText: t => { copiado = t; return Promise.resolve(); }}, configurable: true});
  const oc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {};
  const r = compartirPuntaje();
  HTMLAnchorElement.prototype.click = oc;
  return {r, copiado};
});
ok(ds.copiado && ds.copiado.startsWith('http'), 'en escritorio se copia el enlace al portapapeles', String(ds.copiado));

/* --- 5. la imagen aparece en la pantalla final --- */
await page.evaluate(() => { newGame(); addScore(54321); lvl = 2; st = 'final'; finSel = 0; });
await page.waitForTimeout(500);
await page.screenshot({path: path.join(OUT, 'compartir-pantalla-411.png')});
ok(true, 'captura de la pantalla PUNTAJE FINAL');

const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('ERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'compartir-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
