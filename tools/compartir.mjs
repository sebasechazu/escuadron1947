/* tools/compartir.mjs
   Prueba de la imagen de compartir (poster 1080x1920) y de la Web Share API:
     - genera 3 posters de ejemplo (N1, N3, victoria) + miniaturas de 400 px
     - verifica que el poster tiene 6 bloques de texto o menos (nada de estadisticas)
     - verifica que el puntaje, el nivel y el link se leen en la miniatura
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
  ['N1', {score: 12850, nivel: 1, record: false, victoria: false, bosses: 0}, {nivel: 'NIVEL 1', nombre: 'MAR DEL CORAL', rango: 'RECRUTA'}],
  ['N3', {score: 186400, nivel: 3, record: true, victoria: false, bosses: 2}, {nivel: 'NIVEL 3', nombre: 'COSTA EN LLAMAS', rango: 'AS DEL AIRE'}],
  ['win', {score: 742900, nivel: 5, record: true, victoria: true, bosses: 5}, {nivel: 'MISION CUMPLIDA', rango: 'LEYENDA'}]];
/* lo que NO puede aparecer en el poster (se pidio limpiar) */
const PROHIBIDO = ['HI-SCORE', 'FICHAS', 'PRECISION', 'TIEMPO', 'BAJAS', 'JEFES', 'ESCUADRON SOFT'];
for (const [n, o, e] of CASOS) {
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
    const k = 400/c.width;
    const cuenta = (y0, y1, test) => {                 // pixeles que cumplen el test en la franja
      let n = 0;
      const a = Math.round(y0*k), b = Math.round(y1*k);
      for (let y = a; y < b; y++) for (let x = 0; x < t.width; x++) {
        const p = (y*t.width+x)*4;
        if (test(d[p], d[p+1], d[p+2])) n++}
      return n};
    const lay = c.__layout;
    return {grande, mini: t.toDataURL('image/png'), w: c.width, h: c.height, mw: t.width, mh: t.height, lay, textos: c.__textos,
      verdes: cuenta(lay.puntaje[0], lay.puntaje[1], (r, g, b) => Math.abs(r-156) < 48 && Math.abs(g-204) < 48 && Math.abs(b-101) < 48),
      claros: cuenta(lay.link[0], lay.link[1], (r, g, b) => r > 170 && g > 170 && b > 170),
      nivel: cuenta(lay.sub[0], lay.sub[1], (r, g, b) => r > 150 && g > 110 && b > 70)};
  }, o);
  const buf = Buffer.from(r.grande.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, 'compartir-ejemplo-' + n + '.png'), buf);
  const mb = Buffer.from(r.mini.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, 'compartir-ejemplo-' + n + '-mini400.png'), mb);
  const textos = r.textos.map(t => t.s);
  const bloques = [...new Set(r.textos.map(t => t.b))];
  const todo = textos.join(' ');
  const url = await page.evaluate(() => SHARE_URL());
  ok(r.w == 1080 && r.h == 1920, n + ': el poster es de 1080x1920', r.w + 'x' + r.h);
  ok(buf.length < 400*1024, n + ': el PNG pesa menos de 400 KB', (buf.length/1024).toFixed(0) + ' KB');
  ok(bloques.length <= 6, n + ': el poster tiene 6 bloques de texto o menos', bloques.length + ' [' + bloques.join(', ') + ']');
  ok(!PROHIBIDO.some(p => todo.includes(p)), n + ': sin estadisticas, hi-score ni pie de pagina', PROHIBIDO.filter(p => todo.includes(p)).join(',') || 'limpio');
  ok(!/\d{2}\/\d{2}\/\d{4}/.test(todo), n + ': sin fecha en el poster');
  ok(textos.includes('PUNTAJE'), n + ': el poster dice PUNTAJE');
  ok(textos.includes(String(o.score)), n + ': el puntaje esta en el poster', String(o.score));
  ok(textos.some(t => t.includes(e.nivel)), n + ': la linea secundaria dice ' + e.nivel, todo);
  if(e.nombre)ok(textos.some(t => t.includes(e.nombre)), n + ': la linea secundaria dice el nombre del nivel (' + e.nombre + ')');
  ok(textos.some(t => t.includes(e.rango)), n + ': la linea secundaria trae el rango ' + e.rango);
  ok(textos.includes('¿ME SUPERAS?'), n + ': el poster pide ¿ME SUPERAS?');
  ok(textos.some(t => t.includes(url.replace(/^https?:\/\//, ''))), n + ': el poster trae el link del juego', url);
  ok((todo.match(/https?:\/\//g) || []).length <= 1, n + ': el link aparece una sola vez en el poster', todo);
  ok(r.verdes > 200, n + ': el puntaje se lee en la miniatura de 400 px', r.verdes + ' px verdes');
  ok(r.nivel > 25, n + ': el nivel se lee en la miniatura de 400 px', r.nivel + ' px claros');
  ok(r.claros > 40, n + ': el link se lee en la miniatura de 400 px', r.claros + ' px claros');
  console.log('PNG=' + path.join(OUT, 'compartir-ejemplo-' + n + '.png') + ' bytes=' + buf.length + ' mini=' + r.mw + 'x' + r.mh + ' bloques=' + bloques.length + ' verdes=' + r.verdes + ' nivel=' + r.nivel + ' claros=' + r.claros);}

/* --- 2. share con archivo (mock de navigator.share) --- */
const sh = await page.evaluate(async () => {
  const calls = [];
  navigator.canShare = o => { calls.push({tipo: 'canShare', archivos: o.files ? o.files.length : 0, archivo: o.files && o.files[0] && o.files[0].name, tipoMime: o.files && o.files[0] && o.files[0].type, bytes: o.files && o.files[0] && o.files[0].size}); return true; };
  navigator.share = o => { calls.push({tipo: 'share', archivos: o.files ? o.files.length : 0, archivo: o.files && o.files[0] && o.files[0].name, tipoMime: o.files && o.files[0] && o.files[0].type, bytes: o.files && o.files[0] && o.files[0].size, texto: o.text, url: o.url, titulo: o.title}); return Promise.resolve(); };
  score = 128500; lvl = 3; hi = 210000; recordNuevo = 1; contUsed = 2; st = 'final';
  stKills = 132; stBosses = 2; stShots = 980; stHits = 522; stTime = 421;
  const r = await compartirPuntaje();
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
const fb = await page.evaluate(async () => {
  navigator.canShare = () => false;
  navigator.share = () => Promise.reject(new Error('no share'));
  const urls = [];
  const w = window.open;
  window.open = u => { urls.push(u); return null; };
  let descarga = null;
  const oc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() { if (this.download) descarga = {download: this.download, href: this.href.slice(0, 30)}; };
  touchMode = true;
  const r = await compartirPuntaje();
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
  const r = await compartirPuntaje();
  HTMLAnchorElement.prototype.click = oc;
  return {r, copiado};
});
ok(ds.copiado && ds.copiado.startsWith('http'), 'en escritorio se copia el enlace al portapapeles', String(ds.copiado));

/* --- 5. la imagen aparece en la pantalla final --- */
await page.evaluate(() => { newGame(); addScore(54321); lvl = 2; st = 'final'; finSel = 0; });
await page.waitForTimeout(500);
await page.screenshot({path: path.join(OUT, 'compartir-pantalla-411.png')});
ok(true, 'captura de la pantalla PUNTAJE FINAL');

/* --- 6. un solo toque en COMPARTIR: share con activacion de usuario --- */
const tapComp = async () => {
  const b = await page.evaluate(() => {
    const b = FINB[0], r = cv.getBoundingClientRect();
    return {x: r.left + (b.x + b.w/2)/W*r.width, y: r.top + (b.y + b.h/2)/CT()*r.height}});
  await page.touchscreen.tap(b.x, b.y);
};
await page.evaluate(() => {
  window.__share = [];
  window.__fb = 0;
  window.__gesto = 0;                   // 1 solo dentro del manejador de pointerup / click (como la activacion en Chrome/Android)
  const gesto = () => { window.__gesto = 1; setTimeout(() => window.__gesto = 0, 0) };
  cv.addEventListener('pointerup', gesto, true);
  cv.addEventListener('click', gesto, true);
  navigator.canShare = () => true;
  navigator.share = o => {              // rechaza si no hay activacion de usuario o si no corre dentro del gesto
    const activacion = !!(navigator.userActivation && navigator.userActivation.isActive);
    const act = activacion && window.__gesto == 1;
    window.__share.push({act, activacion, gesto: window.__gesto, archivos: o.files.length});
    return act ? Promise.resolve(): Promise.reject(Object.assign(new Error('sin activacion'), {name: 'NotAllowedError'}))};
  /* la causa: share llamado desde pointerdown (como antes) se rechaza */
  window.__causa = new Promise(res => cv.addEventListener('pointerdown', () => {
    navigator.share({files: [new File(['x'], 'a.png', {type: 'image/png'})]}).then(() => res('resuelto'), e => res(e.name));
  }, {once: true, capture: true}));
  newGame(); addScore(54321); lvl = 2; st = 'final'; finSel = 0; finMsg = '';
});
await page.waitForTimeout(500);
ok(await page.evaluate(() => !!shareFile), 'el PNG del poster ya esta en memoria al entrar a la pantalla final');
await tapComp();
await page.waitForTimeout(500);
const causa = await page.evaluate(() => window.__causa);
ok(causa == 'NotAllowedError', 'causa confirmada: share llamado desde pointerdown se rechaza por falta de activacion', causa);
const t0 = await page.evaluate(() => ({calls: window.__share, finMsg}));
ok(t0.finMsg == 'COMPARTIDO', 'el mismo toque, desde pointerup, si comparte', JSON.stringify(t0.calls));
await page.evaluate(() => { window.__share = []; finMsg = ''; });
await tapComp();
await page.waitForTimeout(500);
const t1 = await page.evaluate(() => ({calls: window.__share, finMsg}));
ok(t1.calls.length == 1 && t1.calls[0].act && t1.calls[0].gesto == 1,
  'un solo toque (pointerdown + pointerup) llama a share una vez, con activacion y dentro del gesto', JSON.stringify(t1.calls));
ok(t1.finMsg == 'COMPARTIDO', 'y muestra COMPARTIDO', t1.finMsg);

/* share que rechaza con AbortError: CANCELADO, sin plan B */
await page.evaluate(() => {
  window.__share = []; window.__fb = 0; finMsg = '';
  window.open = () => { window.__fb++; return null };
  HTMLAnchorElement.prototype.click = function() { window.__fb++ };
  navigator.share = () => Promise.reject(Object.assign(new Error('cancelado'), {name: 'AbortError'}));
});
await tapComp();
await page.waitForTimeout(500);
const t2 = await page.evaluate(() => ({n: window.__share.length, fb: window.__fb, finMsg}));
ok(t2.finMsg == 'CANCELADO' && t2.fb == 0, 'share con AbortError muestra CANCELADO y no cae al plan B', JSON.stringify(t2));

/* otro error: plan B (PNG + WhatsApp) */
await page.evaluate(() => { finMsg = ''; navigator.share = () => Promise.reject(new Error('otro')); });
await tapComp();
await page.waitForTimeout(500);
const t3 = await page.evaluate(() => ({fb: window.__fb, finMsg}));
ok(t3.finMsg == 'PNG DESCARGADO' && t3.fb > 0, 'otro error de share cae al plan B (PNG + WhatsApp)', JSON.stringify(t3));

const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('ERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'compartir-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
