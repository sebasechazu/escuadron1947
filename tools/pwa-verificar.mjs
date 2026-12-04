/* tools/pwa-verificar.mjs
   Verifica la PWA de punta a punta:
     C1 registro y activacion del service worker
     C2 instalabilidad (DevTools: manifest + iconos 192/512)
     C3 arranque offline con el service worker sirviendo la cache
     C4 auto-actualizacion: toma la version nueva sin hard refresh, sin bucle
        y sin cortar una partida en curso
   Levanta su propio servidor estatico (mismos headers que firebase.json),
   salvo que se pase --url para probar otro servidor.
     node tools/pwa-verificar.mjs [--url=http://localhost:5055/]
*/
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const SW = path.join(PUB, 'sw.js');
const SHOTS = path.join(ROOT, 'docs', 'img');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || null;

const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json'};
const headerFor = p => /(\/fonts\/|\/icons\/)/.test(p) ? 'public, max-age=31536000, immutable' : 'no-cache';

const srv = URL_ ? null : await new Promise(r => {
  const s = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://localhost');
    let p = path.join(PUB, decodeURIComponent(u.pathname));
    if (!p.startsWith(PUB)) { res.writeHead(403); return res.end(); }
    if (u.pathname === '/' || u.pathname === '') p = path.join(PUB, 'index.html');
    fs.readFile(p, (err, buf) => {
      if (err) { res.writeHead(404, {'Cache-Control': 'no-cache'}); return res.end('404'); }
      res.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': headerFor(p)});
      res.end(buf);
    });
  });
  s.listen(0, '127.0.0.1', () => r(s));
});
const base = URL_ || `http://127.0.0.1:${srv.address().port}/`;
fs.mkdirSync(SHOTS, {recursive: true});

const R = {base, c1: null, c2: {}, c3: null, c4: null, errores: []};
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'allow'});
const page = await ctx.newPage();
const logs = [];
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + e.message));
page.on('requestfailed', r => logs.push('[reqfail] ' + r.url() + ' ' + ((r.failure() || {}).errorText || '')));
let navs = 0;
page.on('framenavigated', f => { if (f === page.mainFrame()) navs++; });

const versionDe = () => (fs.readFileSync(SW, 'utf8').match(/const VERSION = '([^']+)'/) || [])[1];
const probe = path.join(PUB, 'js', '__version-probe.js');

try {
  /* ---------- C1: registro y activacion ---------- */
  await page.goto(base, {waitUntil: 'load'});
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout: 20000});
  R.c1 = await page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    return {estado: r && r.active && r.active.state, scope: r && r.scope, controller: !!navigator.serviceWorker.controller, installing: !!(r && r.installing), waiting: !!(r && r.waiting)};
  });
  R.c1.consola = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));

  /* ---------- C2: instalabilidad ---------- */
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Page.enable');
  try { R.c2.installabilityErrors = await cdp.send('Page.getInstallabilityErrors'); }
  catch (e) { R.c2.installabilityErrors = {error: e.message}; }
  try {
    const m = await cdp.send('Page.getAppManifest');
    R.c2.manifest = {url: m.url, errors: m.errors, parsed: m.parsed && {name: m.parsed.name, display: m.parsed.display, start_url: m.parsed.start_url, icons: (m.parsed.icons || []).map(i => i.src + ' ' + i.sizes + ' ' + i.purpose)}};
  } catch (e) { R.c2.manifest = {error: e.message}; }
  R.c2.manifestJson = await page.evaluate(() => fetch('manifest.webmanifest').then(r => r.json()));
  R.c2.iconos = await page.evaluate(async () => {
    const m = await (await fetch('manifest.webmanifest')).json();
    const out = [];
    for (const i of m.icons) {
      const r = await fetch(i.src);
      const b = await r.arrayBuffer();
      const u = new Uint8Array(b);
      out.push({src: i.src, status: r.status, type: r.headers.get('content-type'), bytes: u.length, w: u[16] * 16777216 + u[17] * 65536 + u[18] * 256 + u[19], h: u[20] * 16777216 + u[21] * 65536 + u[22] * 256 + u[23], sizes: i.sizes, purpose: i.purpose});
    }
    return out;
  });

  /* ---------- C3: offline ---------- */
  await ctx.setOffline(true);
  await page.reload({waitUntil: 'load'});
  await page.waitForTimeout(1200);
  R.c3 = await page.evaluate(() => {
    const c = document.getElementById('g');
    const g = c.getContext('2d');
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let pintados = 0;
    for (let i = 3; i < d.length; i += 4 * 97) if (d[i]) pintados++;
    return {canvas: c.width + 'x' + c.height, pintados, estado: typeof st != 'undefined' ? st : null, fuente: document.fonts ? 'ok' : 'no'};
  });
  R.c3.consola = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
  await page.screenshot({path: path.join(SHOTS, 'pwa-offline.png')});
  await ctx.setOffline(false);
  await page.reload({waitUntil: 'load'});
  await page.waitForTimeout(600);

  /* ---------- C4: auto-actualizacion ---------- */
  const vAntes = versionDe();
  const navsAntes = navs;
  await page.evaluate(() => {
    window.__dev = {jump: (L) => {lvl = L; base = 0; lvScores = []; lives = 3; pw = 1; cargas = 3; nextX = 30000; pl = {x: W/2, y: H-40, inv: 2, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0}; startLevel(L); st = 'play'; banner = null;}};
    window.__dev.jump(0);
  });
  fs.writeFileSync(probe, '// probe de version ' + Date.now() + '\n');
  execFileSync('node', [path.join(ROOT, 'tools', 'version.mjs')], {stdio: 'pipe'});
  const vDespues = versionDe();
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  await page.waitForSelector('#pwa-toast', {timeout: 20000});
  const navsConAviso = navs;
  R.c4 = {versionAntes: vAntes, versionDespues: vDespues, aviso: (await page.textContent('#pwa-toast')).trim(), recargaDurantePartida: navsConAviso !== navsAntes};
  await page.screenshot({path: path.join(SHOTS, 'pwa-nueva-version.png')});
  // en pantalla completa solo se ve #stage: el aviso tiene que seguir visible y tocable
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(300);
  R.c4.pantallaCompleta = await page.evaluate(() => { const t = document.getElementById('pwa-toast'), r = t.getBoundingClientRect(); return {activa: document.fullscreenElement?.id || null, avisoArriba: t.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))}; });
  if (R.c4.pantallaCompleta.activa !== 'stage' || !R.c4.pantallaCompleta.avisoArriba) R.errores.push('aviso de version tapado en pantalla completa');
  if (await page.evaluate(() => !!document.fullscreenElement)) await page.evaluate(() => document.exitFullscreen());
  await page.evaluate(() => { st = 'pause'; });
  let t = 0;
  while (navs === navsConAviso && t < 10000) { await page.waitForTimeout(200); t += 200; }
  const navsTrasPausa = navs;
  await page.waitForTimeout(4000);
  R.c4.recargaAlPausar = navsTrasPausa !== navsConAviso;
  R.c4.recargasTotales = navs - navsAntes;
  R.c4.bucle = navs !== navsTrasPausa;
  R.c4.caches = await page.evaluate(() => caches.keys());
  R.c4.estadoTrasRecarga = await page.evaluate(() => ({registrado: !!navigator.serviceWorker.controller, estado: typeof st != 'undefined' ? st : null}));
  R.c4.consola = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
  /* ---------- modo file:// (debe seguir funcionando) ---------- */
  const fpage = await ctx.newPage();
  const flogs = [];
  fpage.on('console', m => flogs.push('[' + m.type() + '] ' + m.text()));
  fpage.on('pageerror', e => flogs.push('[pageerror] ' + e.message));
  await fpage.goto('file:///' + path.join(PUB, 'index.html').replace(/\\/g, '/'), {waitUntil: 'load'});
  await fpage.waitForTimeout(900);
  R.file = await fpage.evaluate(() => ({protocolo: location.protocol, estado: typeof st != 'undefined' ? st : null, sw: 'serviceWorker' in navigator ? !!navigator.serviceWorker.controller : false}));
  R.file.consola = flogs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
  await fpage.close();
} catch (e) {
  R.errores.push(String(e && e.stack || e));
} finally {
  if (fs.existsSync(probe)) fs.unlinkSync(probe);
  try { execFileSync('node', [path.join(ROOT, 'tools', 'version.mjs')], {stdio: 'pipe'}); } catch (e) {}
  await browser.close();
  if (srv) srv.close();
}

console.log(JSON.stringify(R, null, 1));
console.log('--- consola del navegador ---');
console.log(logs.slice(-40).join('\n'));
