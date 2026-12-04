/* tools/img-etapa4b.mjs
   Etapa 4b (presentaciones de jefes y Kaneda): copia a public/img/ los 6 retratos de la maqueta
   (PNG a 4x, sin procesar): los 5 pilotos (56x56 logicos) y el de Kaneda (112x112 logicos).

   Uso: node tools/img-etapa4b.mjs
*/
import fs from 'node:fs';
import path from 'node:path';

const ORIGEN = 'docs/img/maqueta/piezas', DESTINO = 'public/img';
const PIEZAS = ['retrato-b1.png', 'retrato-b2.png', 'retrato-b3.png', 'retrato-b4.png', 'retrato-b5.png', 'retrato-kaneda.png'];
fs.mkdirSync(DESTINO, { recursive: true });
for (const n of PIEZAS) {
  fs.copyFileSync(path.join(ORIGEN, n), path.join(DESTINO, n));
  console.log('copiada ' + n + ' -> ' + path.join(DESTINO, n));
}
