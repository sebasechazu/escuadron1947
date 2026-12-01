/* tools/spawns.mjs
   Genera muchos spawns de barcos por nivel y comprueba que:
     - ningun enemigo de mar se solapa con otro (hitbox)
     - ningun enemigo de mar aparece sobre tierra
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/spawns.mjs --url=http://localhost:5055/ --out=docs/img
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5055/';
const OUT = args.out || 'docs/img';
const N = +(args.n || 2000);
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, { waitUntil: 'load' });
await page.waitForTimeout(900);

const res = await page.evaluate((N) => {
  const out = [];
  for (let L = 0; L < 5; L++) {
    startLevel(L);
    st = 'play';
    const W0 = LV[L].w, orig = JSON.parse(JSON.stringify(W0));
    let spawns = 0, checks = 0, solapes = 0, sobre = 0, vivos = 0, maxVivos = 0, spawnTierra = 0;
    const ejSolape = [], ejTierra = [], ejSpawn = [];
    for (let i = 0; i < N; i++) {
      for (const k in W0) W0[k] = 0;
      W0[['boat', 'ship', 'carrier'][i % 3]] = 1;
      const n0 = en.length;
      wave();
      for (let q = n0; q < en.length; q++) {
        const e = en[q];
        if (!e.D.ground) continue;
        spawns++;
        if (e.t < 0) continue;                       // todavia no entra en pantalla
        if (landAt(e.sx, 8) || landAt(e.sx, 24) || landAt(e.sx, -6)) {
          spawnTierra++;
          if (ejSpawn.length < 4) ejSpawn.push({tipo: e.type, x: +e.x.toFixed(1)});
        }
      }
      for (let s = 0; s < 20; s++) {
        update(1/60);
        const mar = en.filter(e => e.D.ground && e.t >= 0 && e.hp > 0 && !e.gone && e.y + e.spr.height/2 > 0 && e.y < H);
        vivos = mar.length;
        if (vivos > maxVivos) maxVivos = vivos;
        for (let a = 0; a < mar.length; a++)for (let b = a + 1; b < mar.length; b++) {
          const A = mar[a], B = mar[b];
          checks++;
          if (Math.abs(A.x - B.x) < A.D.r + B.D.r && Math.abs(A.y - B.y) < (A.D.rh || A.D.r) + (B.D.rh || B.D.r)) {
            solapes++;
            if (ejSolape.length < 4) ejSolape.push({a: A.type, b: B.type, dx: +(A.x - B.x).toFixed(1), dy: +(A.y - B.y).toFixed(1)});
          }
        }
        for (const e of mar) {
          if (landAt(e.x, e.y)) {
            sobre++;
            if (ejTierra.length < 4) ejTierra.push({tipo: e.type, x: +e.x.toFixed(1), y: +e.y.toFixed(1)});
          }
        }
      }
      // (los spawns se contaron al crearse)
    }
    LV[L].w = orig;
    out.push({nivel: L + 1, oleadas: N, spawns, paresRevisados: checks, maxVivos, solapes, spawnSobreTierra: spawnTierra, sobreTierraDuranteDescenso: sobre, ejSolape, ejTierra, ejSpawn});
  }
  return out;
}, N);

console.log('=== SPAWNS DE MAR ===');
for (const r of res) console.log(`N${r.nivel}: spawns=${r.spawns} pares=${r.paresRevisados} maxVivos=${r.maxVivos} SOLAPES=${r.solapes} SPAWN_SOBRE_TIERRA=${r.spawnSobreTierra} (casco sobre isla al descender: ${r.sobreTierraDuranteDescenso})` + (r.ejSolape.length ? ' ' + JSON.stringify(r.ejSolape) : '') + (r.ejSpawn.length ? ' ' + JSON.stringify(r.ejSpawn) : ''));
fs.writeFileSync(path.join(OUT, 'spawns.json'), JSON.stringify(res, null, 1));
const fallos = res.reduce((a, r) => a + r.solapes + r.spawnSobreTierra, 0);
console.log('FALLOS=' + fallos);
const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('ERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'spawns-consola.txt'), logs.join('\n'), 'utf8');
await browser.close();
process.exit(fallos || errores.length ? 1 : 0);
