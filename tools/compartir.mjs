/* tools/compartir.mjs
   Prueba de la imagen de compartir (poster 1080x1920) y de la Web Share API:
     - genera 3 posters de ejemplo (N1, N3, victoria) + miniaturas de 400 px
     - verifica que el puntaje y el link se leen en la miniatura
     - canShare/share se invocan con un archivo PNG y el texto con el link UNA sola vez
     - fallback: descarga del PNG y apertura de wa.me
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

/* --- 1. posters de ejemplo generados por el codigo real --- */
const CASOS = [
  ['N1', {score: 12850, nivel: 1, hi: 210000, record: false, usadas: 0, victoria: false, kills: 14, bosses: 0, shots: 120, hits: 41, tiempo: 96}],
  ['N3', {score: 186400, nivel: 3, hi: 210000, record: true, usadas: 1, victoria: false, kills: 132, bosses: 2, shots: 980, hits: 522, tiempo: 421}],
  ['win', {score: 742900, nivel: 5, hi: 742900, record: true, usadas: 2, victoria: true, kills: 431, bosses: 5, shots: 3200, hits: 2210, tiempo: 918}]];
for (const [n, o] of CASOS) {
  const r = await page.evaluate(o => {
    const c = shareCanvas(o);
    const grande = c.toDataURL('image/png');
    /* miniatura de 400 px de ancho: como se ve en WhatsApp */
    const t = document.createElement('canvas');
    t.width = 400;
    t.height = Math.round(c.height*400/c.width);
    const tg = t.getContext('2d');
    tg.imageSmoothingEnabled = true;
    tg.drawImage(c, 0, 0, t.width, t.height);
    const d = tg.getImageData(0, 0, t.width, t.height).data;
    let verdes = 0, claros = 0;
    for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) {
      const k = (y*t.width+x)*4, r = d[k], g = d[k+1], b = d[k+2];
      if (y > 290 && y < 390 && Math.abs(r-156) < 45 && Math.abs(g-204) < 45 && Math.abs(b-101) < 45)verdes++;
      if (y > 595 && y < 680 && r > 170 && g > 170 && b > 170)claros++}
    return {grande, mini: t.toDataURL('image/png'), w: c.width, h: c.height, verdes, claros, mw: t.width, mh: t.height};
  }, o);
  const buf = Buffer.from(r.grande.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, 'compartir-ejemplo-' + n + '.png'), buf);
  const mb = Buffer.from(r.mini.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, 'compartir-ejemplo-' + n + '-mini400.png'), mb);
  ok(r.w == 1080 && r.h == 1920, n + ': el poster es de 1080x1920', r.w + 'x' + r.h);
  ok(buf.length < 600*1024, n + ': el PNG pesa menos de 600 KB', (buf.length/1024).toFixed(0) + ' KB');
  ok(r.verdes > 200, n + ': el puntaje se lee en la miniatura de 400 px', r.verdes + ' px verdes');
  ok(r.claros > 40, n + ': el link se lee en la miniatura de 400 px', r.claros + ' px claros');
  console.log('PNG=' + path.join(OUT, 'compartir-ejemplo-' + n + '.png') + ' bytes=' + buf.length + ' mini=' + r.mw + 'x' + r.mh + ' verdes=' + r.verdes + ' claros=' + r.claros);}

/* --- 2. share con archivo (mock de navigator.share) --- */
const sh = await page.evaluate(() => {
  const calls = [];
  navigator.canShare = o => { calls.push({tipo: 'canShare', archivos: o.files ? o.files.length : 0, archivo: o.files && o.files[0] && o.files[0].name, tipoMime: o.files && o.files[0] && o.files[0].type, bytes: o.files && o.files[0] && o.files[0].size}); return true; };
  navigator.share = o => { calls.push({tipo: 'share', archivos: o.files ? o.files.length : 0, archivo: o.files && o.files[0] && o.files[0].name, tipoMime: o.files && o.files[0] && o.files[0].type, bytes: o.files && o.files[0] && o.files[0].size, texto: o.text, url: o.url, titulo: o.title}); return Promise.resolve(); };
  score = 128500; lvl = 3; hi = 210000; recordNuevo = 1; contUsed = 2; st = 'final';
  stKills = 132; stBosses = 2; stShots = 980; stHits = 522; stTime = 421;
  const r = compartirPuntaje();
  return {r, calls, finMsg};
});
ok(sh.r == 'share', 'compartirPuntaje() usa la Web Share API', 'r=' + sh.r);
ok(sh.calls.some(c => c.tipo == 'canShare' && c.tipoMime == 'image/png' && c.archivos == 1), 'canShare recibe 1 archivo image/png', JSON.stringify(sh.calls[0]));
const call = sh.calls.find(c => c.tipo == 'share');
ok(!!call && call.archivos == 1 && call.tipoMime == 'image/png' && call.bytes > 20000, 'share() recibe 1 PNG del puntaje', JSON.stringify(call));
ok(!!call && /puntos en Escuadr/.test(call.texto), 'el texto compartido menciona el puntaje', call && call.texto);
const links = call ? (call.texto.match(/https?:\/\//g) || []).length : 0;
ok(links == 1, 'el texto tiene el link UNA sola vez', 'links=' + links);
ok(!!call && call.url === undefined, 'el link no se pasa aparte en url (no se duplica en WhatsApp)', 'url=' + call.url);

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
const wtext = decodeURIComponent(fb.urls[0] || '').replace(/^https:\/\/wa\.me\/\?text=/, '');
const wlinks = wtext.match(/https?:\/\//g) || [];
ok(wlinks.length == 1, 'el texto de wa.me tiene el link UNA sola vez', 'links=' + wlinks.length + ' texto=' + wtext);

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
