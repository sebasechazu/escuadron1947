/* tools/version.mjs
   Calcula el hash del contenido de public/ y lo escribe en public/sw.js
   (VERSION + lista de assets). Corre antes de cada deploy:
     node tools/version.mjs
   No toca ningun otro archivo de public/. */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const SW = path.join(PUB, 'sw.js');
const SKIP = new Set(['sw.js', 'version.json']);

const walk = dir => fs.readdirSync(dir, {withFileTypes: true}).flatMap(e => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : [path.relative(PUB, p).split(path.sep).join('/')];
});

const files = walk(PUB).filter(f => !SKIP.has(f)).sort();
const h = crypto.createHash('sha256');
for (const f of files) h.update(f).update('\0').update(fs.readFileSync(path.join(PUB, f))).update('\0');
const version = h.digest('hex').slice(0, 12);

let sw = fs.readFileSync(SW, 'utf8');
sw = sw.replace(/const VERSION = .*;/, () => `const VERSION = '${version}';`);
sw = sw.replace(/const ASSETS = .*;/, () => `const ASSETS = ${JSON.stringify(files)};`);
fs.writeFileSync(SW, sw, 'utf8');

console.log(`version=${version} assets=${files.length} sw=public/sw.js`);
