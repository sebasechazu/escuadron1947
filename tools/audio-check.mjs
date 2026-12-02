/* tools/audio-check.mjs
   Verificacion de musica: consola limpia en el flujo de estados, cambio de tema
   por transicion, render offline de cada tema (pico, RMS, tonos unicos, nodos/s)
   y comparacion de diversidad tonal antes/despues.
   No modifica public/. Uso:
     node tools/audio-check.mjs [--url=http://localhost:5099/] [--out=docs/img]
*/
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const i = a.indexOf('=');
  return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]}));
const OUT = args.out || path.join(ROOT, 'docs/img');
let URL_ = args.url;

/* ---------- servidor estatico minimo (sin dependencias) ---------- */
const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if(p == '/')p = '/index.html';
  const f = path.join(PUB, p);
  if(!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404);
    return res.end('404')}
  res.writeHead(200, {'Content-Type': MIME[path.extname(f)] || 'application/octet-stream'});
  fs.createReadStream(f).pipe(res)});
await new Promise(r => server.listen(5099, r));
if(!URL_)URL_ = 'http://localhost:5099/';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

/* ---------- linea base: temas originales (para comparar diversidad tonal) ---------- */
const OLD = [
{n:'MAR DEL CORAL', root:45, ch:[[0,3,7],[0,3,7],[-4,0,3],[-2,2,5]],
  bs:'0.-.-.-.0.-.-.-.0.-.-.-.3.-.-.-.', ld:'12.-.15.-.19.-.17.-.15.-.12.-.10.-.14.-', ap:'0.-.-.-.2.-.-.-.1.-.-.-.2.-.-.-.'},
{n:'ARCHIPIELAGO', root:50, ch:[[0,3,7],[5,8,12],[7,10,14],[-2,2,5]],
  bs:'0.-.-.-.3.-.-.-.5.-.-.-.3.-.-.-.', ld:'12.-.14.-.17.-.19.-.17.-.14.-.12.-.10.-', ap:'0.-.1.-.2.-.1.-.0.-.1.-.2.-.1.-'},
{n:'COSTA EN LLAMAS', root:43, ch:[[0,3,7],[1,4,8],[0,3,7],[-2,1,5]],
  bs:'0.-.1.-.0.-.-.1.-.0.-.-.1.-.0.-', ld:'12.-.13.-.15.-.12.-.10.-.12.-.15.-.13.-', ap:'0.-.2.-.1.-.2.-.0.-.2.-.1.-.2.-'},
{n:'TORMENTA NOCTURNA', root:38, ch:[[0,3,7],[-2,1,5],[-4,0,3],[-5,-1,2]],
  bs:'0.-.-.-.-.-.-.-.0.-.-.-.-.-.-.-.', ld:'12.-.-.-.-.10.-.-.-.-.-.7.-.-.-.-', ap:'0.-.-.-.-.-.-.-.2.-.-.-.-.-.-.-.'},
{n:'LA GRAN FLOTA', root:45, ch:[[0,3,7],[0,3,7],[-2,2,5],[-4,0,3]],
  bs:'0.-.3.-.0.-.-.2.-.0.-.3.-.0.-.2.-', ld:'12.-.15.-.19.-.17.-.15.-.12.-.10.-', ap:'0.-.1.-.2.-.1.-.0.-.1.-.2.-.1.-'},
{n:'EL JEFE', root:45, ch:[[0,3,7],[1,4,8],[0,3,7],[-2,1,4]],
  bs:'0.-.0.-.1.-.0.-.1.-.0.-.0.-.1.-', ld:'12.-.12.-.13.-.15.-.16.-.15.-.13.-.12.-', ap:'0.-.1.-.2.-.3.-.2.-.1.-.0.-.1.-'}];
const oldEvents = t => {
  const cnt = s => s.split('.').filter(v => v !== '' && v !== '-').length;
  return (cnt(t.bs)+cnt(t.ld)+cnt(t.ap))*4};
const oldTones = t => {
  const ok = v => v !== '' && v !== '-';
  const s = new Set();
  for(const c of t.ch)for(const v of c)s.add(t.root+v);
  for(const v of t.bs.split('.'))if(ok(v)) {
    const n = +v, c = t.ch[n%t.ch.length];
    s.add(t.root+c[0]+(n>=3?12:0)-12)}
  for(const v of t.ld.split('.'))if(ok(v))s.add(t.root+(+v)+12);
  for(const v of t.ap.split('.'))if(ok(v)) {
    const n = +v, c = t.ch[n%t.ch.length];
    s.add(t.root+c[0]+(n>=3?12:0)+12)}
  return s};

/* ---------- navegador ---------- */
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 1280, height: 800}});
const page = await ctx.newPage();
const logs = [];
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(1200);

/* ---------- C1 + C3: flujo de estados ---------- */
const snap = () => page.evaluate(() => ({
  st, tema: song ? song.n : null, idx: songI,
  secciones: song ? song.tl.length : 0,
  log: songLog.length}));
const flow = [];
const mark = async (nombre) => {
  const s = await snap();
  flow.push({paso: nombre, st: s.st, tema: s.tema, idx: s.idx, compases: s.compases, setSong: s.log});
  await page.waitForTimeout(260)};
await mark('carga (titulo)');
await page.keyboard.press('KeyZ');                 // titulo -> menu
await mark('titulo -> menu');
await page.evaluate(() => {st = 'menu'; menuScr = 'main'; menuI = 0});
await page.waitForTimeout(200);
await mark('menu');
await page.evaluate(() => {newGame(); st = 'play'});
await page.waitForTimeout(700);
await mark('menu -> jugar (N1)');
await page.evaluate(() => {lvT = LV[0].len + 8; intro = null; en = []; eb = []; spawnT = 9999; pIdx = 9});
await page.waitForTimeout(900);
await mark('N1 -> despeje del campo');
await page.waitForTimeout(5400);          // despeje + calma + cartel: recien ahi entra el jefe
await mark('jefe (tema jefe)');
await page.evaluate(() => {if(boss){boss.dying = .02; boss.on = 1}});
await page.waitForTimeout(900);
await mark('jefe -> clear (tally)');
await page.evaluate(() => {clearT = .05});
await page.waitForTimeout(900);
await mark('clear -> N2');
await page.evaluate(() => {lives = 0; pl.dead = .1; die();});
await page.waitForTimeout(2600);
await mark('jugar -> game over');
await page.evaluate(() => {lvl = 4; lvScores = [1,2,3,4,5]; score = 12345; tally = {pts:100, boss:1000, roll:200, rn:1, t:5, tk:0}; st = 'clear'; clearT = .01;});
await page.waitForTimeout(700);
await mark('clear final -> win');
await page.evaluate(() => {st = 'menu'; menuScr = 'main'; menuI = 0; setSong('title')});
await page.waitForTimeout(400);
await mark('vuelta al menu');

/* ---------- C4 + C5: render offline de cada tema ---------- */
const med = await page.evaluate(async () => {
  const out = [];
  const keys = [];
  for(let i = 0;i<TH.length;i++)keys.push({id: 'nivel'+(i+1), k:i, nombre:TH[i].n});
  for(const k in ST)keys.push({id: k, k:k, nombre:ST[k].n});
  for(const it of keys) {
    const r = await renderSong(it.k, 30);
    const ch0 = r.buf.getChannelData(0), ch1 = r.buf.getChannelData(1);
    let peak = 0, sum = 0, nan = 0;
    for(let i = 0;i<ch0.length;i++) {
      const a = ch0[i], b = ch1[i];
      if(!isFinite(a) || !isFinite(b)){nan++; continue}
      const v = Math.max(Math.abs(a), Math.abs(b));
      if(v > peak)peak = v;
      sum += a*a}
    const rms = Math.sqrt(sum/ch0.length);
    const tonos = {}, inst = {};
    for(const n of r.notes) {
      tonos[n.s] = 1;
      inst[n.i] = (inst[n.i] || 0)+1}
    out.push({id: it.id, nombre: it.nombre, pico: +peak.toFixed(4), rms: +rms.toFixed(5),
      nan, tonosUnicos: Object.keys(tonos).length, eventos: r.notes.length, inst,
      nodos: r.nodes, nodosPorSeg: +(r.nodes/30).toFixed(1),
      tonosCiclo: songTones(it.k).length,
      compases: (songOf(it.k).tl || []).length,
      cicloSeg: +(((songOf(it.k).tl.length)*(4*60/songOf(it.k).bpm))).toFixed(1)});
  }
  return out});
await page.evaluate(() => {setSong('title')});

/* ---------- informe ---------- */
console.log('=== FLUO DE ESTADOS (C1/C3) ===');
for(const f of flow)console.log(JSON.stringify(f));
const err = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('=== CONSOLA ===');
console.log('ERRORES_CONSOLA=' + err.length);
if(err.length)console.log(err.join('\n'));
console.log('=== TEMAS (C4/C5) ===');
console.log(JSON.stringify(med, null, 1));
console.log('=== DIVERSIDAD TONAL ANTES vs DESPUES ===');
const rows = [];
const newById = Object.fromEntries(med.map(m => [m.id, m]));
for(let i = 0;i<OLD.length;i++) {
  const id = 'nivel'+(i+1), o = oldTones(OLD[i]), n = newById[id];
  rows.push({tema: OLD[i].n, id, antes: o.size, despues: n ? n.tonosCiclo : 0,
    eventosAntes: oldEvents(OLD[i]), eventosDespues: n ? Math.round(n.eventos/30*n.cicloSeg) : 0,
    tonosVentana30s: n ? n.tonosUnicos : 0})}
for(const id of ['title', 'clear', 'over', 'win']) {
  const n = newById[id];
  rows.push({tema: n ? n.nombre : id, id, antes: 0, despues: n ? n.tonosCiclo : 0,
    eventosAntes: 0, eventosDespues: n ? Math.round(n.eventos/30*n.cicloSeg) : 0,
    tonosVentana30s: n ? n.tonosUnicos : 0})}
console.log(JSON.stringify(rows, null, 1));
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(path.join(OUT, 'audio-check.json'), JSON.stringify({flow, consola: err, temas: med, diversidad: rows}, null, 1), 'utf8');
fs.writeFileSync(path.join(OUT, 'audio-consola.txt'), logs.join('\n'), 'utf8');
console.log('SALIDA=' + path.join(OUT, 'audio-check.json'));
await browser.close();
server.close();
