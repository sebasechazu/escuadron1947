/* tools/local-movil.mjs
   Prueba manual en el celular: levanta el juego (public/) en :5055 y un ranking
   de PRUEBA en :5056 (worker/index.js con D1 en memoria, nunca la tabla real).
   Pensado para Android por USB con reenvio de puertos de chrome://inspect
   (5055 y 5056 -> localhost:5055 / localhost:5056): asi el celular abre
   http://localhost:5055/?ranking=http://localhost:5056, que es contexto seguro
   (navigator.share funciona) y origen aceptado por el worker.
   Uso:  node tools/local-movil.mjs      (Ctrl+C para cortar) */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { d1, dbNueva } from './d1-mock.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { handle } = await import(pathToFileURL(path.join(ROOT, 'worker/index.js')).href);
const P_JUEGO = 5055, P_RANK = 5056;

const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json'};
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  let f = path.join(ROOT, 'public', decodeURIComponent(u.pathname));
  if(u.pathname == '/')f = path.join(ROOT, 'public/index.html');
  if(!f.startsWith(path.join(ROOT, 'public'))) { res.writeHead(403); res.end(); return}
  fs.readFile(f, (e, b) => {
    if(e) { res.writeHead(404); res.end('no'); return}
    res.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'});
    res.end(b)});
}).listen(P_JUEGO);

const env = {DB: d1(dbNueva(fs.readFileSync(path.join(ROOT, 'worker/schema.sql'), 'utf8')))};
http.createServer(async (req, res) => {
  const trozos = [];
  for await (const c of req)trozos.push(c);
  const headers = new Headers();
  for(const [k, v] of Object.entries(req.headers))if(typeof v == 'string')headers.set(k, v);
  const r = new Request('http://localhost:' + P_RANK + req.url, {method: req.method, headers,
    body: (req.method == 'GET' || req.method == 'HEAD') ? undefined: Buffer.concat(trozos)});
  const out = await handle(r, env);
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
}).listen(P_RANK);

console.log('Juego:   http://localhost:' + P_JUEGO + '/?ranking=http://localhost:' + P_RANK);
console.log('Ranking de prueba vacio en :' + P_RANK + ' (se pierde al cortar).');
