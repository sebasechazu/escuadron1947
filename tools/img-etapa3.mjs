/* tools/img-etapa3.mjs
   Etapa 3 (escenario): copia a public/img/ las 3 nubes de la maqueta (PNG a 4x, sin procesar).
   El mar, las islas y la costa se generan por codigo en public/js/scenery.js a partir de la misma
   forma que usa el choque (field / landMask / shoreF), asi que no hay piezas que copiar.

   Uso: node tools/img-etapa3.mjs
*/
import fs from 'node:fs';
import path from 'node:path';

const ORIGEN = 'docs/img/maqueta/piezas', DESTINO = 'public/img';
const PIEZAS = ['nube-1.png', 'nube-2.png', 'nube-3.png'];
fs.mkdirSync(DESTINO, { recursive: true });
for (const n of PIEZAS) {
  fs.copyFileSync(path.join(ORIGEN, n), path.join(DESTINO, n));
  console.log('copiada ' + n + ' -> ' + path.join(DESTINO, n));
}
