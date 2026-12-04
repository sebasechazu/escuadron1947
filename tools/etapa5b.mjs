/* tools/etapa5b.mjs
   Etapa 5b (agua y reflejos en la capa PixiJS):
     a) 60 s simulados de N1 a N5: ningun destello ni anillo de lluvia sobre tierra (cuenta = 0) y
        posicion en el mundo constante (desvio maximo <= 1 logico) con el scroll
     b) con EFECTOS: BAJOS y sin WebGL no se crea nada de esto
     c) capturas 390x844 DPR 3: docs/img/etapa5b-agua.png (N1, N3 costa y N4 noche), etapa5b-jefe.png y etapa5b-estela.png
     d) ms/frame con 20 enemigos + 100 balas + 10 explosiones + agua (N3: costa, islas y destellos): ALTOS contra BAJOS
   Usa Playwright (no lo usa el juego). No modifica public/.
     npx serve public -l 5055
     node tools/etapa5b.mjs --url=http://localhost:5055/ --out=docs/img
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

const logs = [], fallos = [];
const ok = (cond, txt, extra) => {
  const l = (cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : '');
  console.log(l);
  logs.push(l);
  if (!cond) fallos.push(txt);
  return cond;
};
const md = rows => {
  let s = '| ' + rows[0].join(' | ') + ' |\n|' + rows[0].map(() => '---').join('|') + '|\n';
  for (const r of rows.slice(1)) s += '| ' + r.join(' | ') + ' |\n';
  return s;
};
const congelar = () => { window.requestAnimationFrame = () => 0; };
const sinWebGL = () => {
  const o = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    if (t == 'webgl' || t == 'webgl2') return null;
    return o.call(this, t, ...a);
  };
};
const browser = await chromium.launch();
const nuevo = async (vw, vh, dpr, query = '', init = null, movil = true) => {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, isMobile: movil, hasTouch: movil });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.goto(URL_ + query, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });
  return { ctx, page };
};
const capaOn = page => page.waitForFunction(() => typeof FXC !== 'undefined' && FXC.on === true, null, { timeout: 20000, polling: 100 });
const erroresDe = (desde) => logs.slice(desde).filter(l => /pageerror|\[error\]/i.test(l));

/* escena de juego congelada (el bucle real esta apagado: se avanza a mano) */
const escena = () => {
  kdExit(); startLevel(0); st = 'play'; banner = null; intro = null; tally = null; finMsg = null; edgeT = 0;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null; gr = []; cl = [];
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0; fdt = 1 / 60; T = 10; scroll = 200;
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9; pw = 3; cargas = 2; score = 0; lvScore = 0;
};
const paso = () => { update(1 / 60); render(); fxDraw(); };

/* ================= a) 60 s simulados por nivel ================= */
console.log('===== a) 60 s simulados de N1 a N5: nada sobre tierra y sin patinar con el scroll =====');
{
  const desde = logs.length;
  const { ctx, page } = await nuevo(390, 844, 1, '?fx=altos', congelar);   // DPR 1: 18000 cuadros en software son lentos y el agua no depende de la escala
  await capaOn(page);
  const filas = [];
  for (let L = 0; L < 5; L++) {
    const r = await page.evaluate((L) => {
      kdExit(); startLevel(L); st = 'play'; banner = null; intro = null; tally = null; en = []; eb = []; pb = []; it = []; fx = []; boss = null; cl = [];
      spawnT = 9999; lvT = 0; pIdx = 9; shake = 0; T = 10; scroll = 0; fdt = 1 / 60;
      pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
      AGUA.br.length = AGUA.an.length = AGUA.es.length = 0;
      const n0 = { b: AGUA.nB, a: AGUA.nA };
      const vistos = new Map();
      let tierra = 0, dev = 0, cuadros = 0, vivos = 0, islas = 0, costa = 0;
      for (let f = 0; f < 1800; f++) {                                    // 60 s simulados a 1/30 s por cuadro
        bgUpd(1 / 30); fdt = 1 / 30; render(); fxDraw();
        cuadros++;
        for (const p of AGUA.br.concat(AGUA.an)) {                       // posicion en el mundo de cada destello / anillo
          const w = p.sy - scroll, w0 = vistos.get(p);
          if (w0 === undefined) vistos.set(p, w); else dev = Math.max(dev, Math.abs(w - w0));
        }
        for (let i = 0; i < AGUA.nr; i++) {                              // lo dibujado: cada sprite aditivo de agua
          const s = AGUA.pr[i];
          if (landAt(s.x, s.y)) tierra++;
        }
        for (let i = 0; i < AGUA.nw; i++) {                              // espuma: pegada a la costa y a las islas
          const s = AGUA.pw[i];
          if (s.width == W) { const off = hp2(scroll % CH); dev = Math.max(dev, Math.min(Math.abs(s.y - off), Math.abs(s.y - (off - CH)))); costa++; }
          else if (s.width > 4) { let d = 9; for (const o of gr) if (o.c.land) d = Math.min(d, Math.abs(s.y - (hp2(o.y) - 4))); if (d < 9) { dev = Math.max(dev, d); islas++; } }
        }
        vivos = Math.max(vivos, AGUA.br.length + AGUA.an.length);
      }
      return { nivel: L + 1, destellos: AGUA.nB - n0.b, anillos: AGUA.nA - n0.a, tierra, dev: +dev.toFixed(3), cuadros, vivos, islas, costa, sprites: AGUA.nw + AGUA.nr, scroll: Math.round(scroll) };
    }, L);
    filas.push([r.nivel, r.destellos, r.anillos, r.tierra, r.dev, r.vivos, r.islas + ' / ' + r.costa, r.scroll]);
    ok(r.tierra === 0, 'N' + r.nivel + ': 0 destellos ni anillos sobre tierra en 60 s (' + r.cuadros + ' cuadros)', 'destellos=' + r.destellos + ' anillos=' + r.anillos + ' sobre tierra=' + r.tierra);
    ok(r.dev <= 1, 'N' + r.nivel + ': el efecto no patina con el scroll (desvio maximo <= 1 logico)', 'desvio maximo=' + r.dev + ' px logicos');
    ok(r.destellos > 100 && r.sprites > 0, 'N' + r.nivel + ': el agua se dibuja en la capa', 'destellos=' + r.destellos + ' anillos=' + r.anillos + ' sprites de agua en el ultimo cuadro=' + r.sprites);
  }
  console.log(md([['Nivel', 'destellos', 'anillos', 'sobre tierra', 'desvio max. (px)', 'vivos a la vez', 'cuadros espuma isla / costa', 'scroll final'], ...filas]));
  const errs = erroresDe(desde);
  ok(errs.length === 0, '0 errores de consola con el agua prendida', errs.length ? errs.slice(0, 3).join(' / ') : 'ninguno');
  await ctx.close();
}

/* ================= b) BAJOS y sin WebGL ================= */
console.log('\n===== b) con EFECTOS: BAJOS y sin WebGL no se crea nada de esto =====');
{
  const desde = logs.length;
  for (const [nombre, q, init] of [['BAJOS (?fx=bajos)', '?fx=bajos', congelar], ['sin WebGL (?fx=altos)', '?fx=altos', sinWebGL]]) {
    const { ctx, page } = await nuevo(390, 844, 3, q, init);
    await page.waitForTimeout(1200);
    const r = await page.evaluate(() => {
      kdExit(); startLevel(0); st = 'play'; banner = null; en = []; eb = []; pb = []; it = []; fx = []; boss = null; spawnT = 9999; lvT = 0; pIdx = 9; fdt = 1 / 60; scroll = 0;
      for (let f = 0; f < 300; f++) { bgUpd(1 / 60); render(); fxDraw(); }
      return { on: FXC.on, capa: !!document.getElementById('fx'), pixi: typeof PIXI, destellos: AGUA.nB, anillos: AGUA.nA, vivos: AGUA.br.length + AGUA.an.length + AGUA.es.length, sprites: AGUA.nw + AGUA.nr, scroll: Math.round(scroll) };
    });
    ok(!r.on && !r.capa && r.destellos === 0 && r.anillos === 0 && r.vivos === 0 && r.sprites === 0, nombre + ': no hay capa ni efectos de agua', JSON.stringify(r));
    await ctx.close();
  }
  const errs = erroresDe(desde);
  ok(errs.length === 0, '0 errores de consola en BAJOS y sin WebGL', errs.length ? errs.slice(0, 3).join(' / ') : 'ninguno');
}

/* ================= c) capturas ================= */
console.log('\n===== c) CAPTURAS 390x844 DPR 3 =====');
{
  const { ctx, page } = await nuevo(390, 844, 3, '?fx=altos', congelar);
  await capaOn(page);
  await page.evaluate(([a, b]) => { window.escena = new Function('return (' + a + ')')(); window.paso = new Function('return (' + b + ')')(); }, [escena.toString(), paso.toString()]);
  const caja = await page.locator('#g').boundingBox();
  const b64 = async () => (await page.screenshot({ clip: caja, timeout: 120000 })).toString('base64');   // con la capa WebGL cada captura tarda 30-40 s en esta maquina
  /* agua: N1, N3 (costa) y N4 (noche) */
  const cuadros = [];
  for (const [L, nombre] of [[0, 'N1 MAR DEL CORAL'], [2, 'N3 COSTA EN LLAMAS'], [3, 'N4 TORMENTA NOCTURNA']]) {
    const r = await page.evaluate((L) => {
      escena(); startLevel(L); st = 'play'; banner = null; spawnT = 9999; lvT = 0; pIdx = 9; scroll = 0;
      for (let f = 0; f < 150; f++) { bgUpd(1 / 60); fdt = 1 / 60; render(); fxDraw(); }
      return { nombre: LV[L].n, destellos: AGUA.br.length, anillos: AGUA.an.length, espuma: AGUA.nw, costa: !!COAST, islas: gr.filter(o => o.c.land).length };
    }, L);
    console.log('   ' + nombre + ': ' + r.destellos + ' destellos y ' + r.anillos + ' anillos vivos, ' + r.espuma + ' sprites de espuma (costa=' + r.costa + ', islas=' + r.islas + ')');
    cuadros.push(await b64());
  }
  const hoja = await browser.newPage({ viewport: { width: 1200, height: 860 }, deviceScaleFactor: 1 });
  await hoja.setContent('<body style="margin:0;background:#05060f;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:6px">' + cuadros.map(b => '<img style="width:100%" src="data:image/png;base64,' + b + '">').join('') + '</body>');
  await hoja.screenshot({ path: path.join(OUT, 'etapa5b-agua.png'), fullPage: true });
  await hoja.close();
  console.log('   docs/img/etapa5b-agua.png  (N1, N3 costa y N4 noche, uno por recuadro)');
  /* jefe con reflejo */
  const j = await page.evaluate(() => {
    escena(); boss = makeBoss('b1'); boss.on = 1; boss.y = boss.ty; boss.x = W / 2; boss.hp = boss.max;
    for (let i = 0; i < 20; i++) paso();
    return { filas: AGUA.filas.size ? [...AGUA.filas.values()][0].length : 0, sprites: AGUA.nw, y: boss.y, h: boss.h };
  });
  fs.writeFileSync(path.join(OUT, 'etapa5b-jefe.png'), await page.screenshot({ clip: caja, timeout: 120000 }));
  console.log('   docs/img/etapa5b-jefe.png  (jefe b1 con ' + j.sprites + ' sprites en la capa: reflejo de ' + j.filas + ' filas)');
  ok(j.filas > 20 && j.sprites >= Math.min(46, j.filas), 'el jefe lleva reflejo en la capa', JSON.stringify(j));
  /* barco con estela */
  const e = await page.evaluate(() => {
    escena(); startLevel(0); st = 'play'; banner = null; spawnT = 9999; lvT = 0; pIdx = 9; scroll = 0;
    const b = add('boat', 'boat', { sx: 96, dir: 1 }); b.t = 7;
    const s = add('ship', 'ship', { sx: 176 }); s.t = 6;
    for (let i = 0; i < 70; i++) paso();
    return { barco: { x: Math.round(b.x), y: Math.round(b.y) }, destructor: { x: Math.round(s.x), y: Math.round(s.y) }, particulas: AGUA.es.length, sprites: AGUA.nw };
  });
  fs.writeFileSync(path.join(OUT, 'etapa5b-estela.png'), await page.screenshot({ clip: caja, timeout: 120000 }));
  console.log('   docs/img/etapa5b-estela.png  (barco en ' + e.barco.x + ',' + e.barco.y + ' y destructor en ' + e.destructor.x + ',' + e.destructor.y + ': ' + e.particulas + ' particulas de estela)');
  ok(e.particulas > 10, 'las estelas sueltan particulas', JSON.stringify(e));
  await ctx.close();
}

/* ================= d) rendimiento ================= */
console.log('\n===== d) RENDIMIENTO: 20 enemigos + 100 balas + 10 explosiones + agua (N3) =====');
const medir = (altos) => {
  fxSet(altos);
  for (const p of ['down', 'ship', 'boat']) PATHS[p] = e => { e.x = e.sx; e.y = e.sy; };
  kdExit(); startLevel(2); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0; fdt = 1 / 60; scroll = 0;
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  const pon = (t, x, y) => { const e = add(t, 'down', { sx: x, sy: y, sp: 0 }); e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9; return e; };
  for (let i = 0; i < 16; i++) pon(i % 2 ? 'red' : 'zero', 24 + (i % 8) * 30, 40 + ((i / 8) | 0) * 44);
  for (let i = 0; i < 4; i++) pon('heavy', 40 + i * 58, 150);
  let n = 0, vivos = 0, agua = 0;
  const frame = () => {
    while (pb.length < 50) pb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: -340, d: 1 });
    while (eb.length < 50) eb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: 60, c: Math.random() < .5 ? 0 : 1 });
    if (n % 45 === 0) for (let i = 0; i < 10; i++) boom(30 + (i % 5) * 48, 60 + ((i / 5) | 0) * 90, 1);
    n++;
    update(1 / 60); render(); fxDraw();
    vivos += fx.length;
    agua += AGUA.nw + AGUA.nr;
  };
  for (let i = 0; i < 60; i++) frame();
  const N = 240, t0 = performance.now();
  for (let i = 0; i < N; i++) frame();
  const ms = (performance.now() - t0) / N;
  return { ms: +ms.toFixed(3), enemigos: en.length, balas: pb.length + eb.length, efectos: Math.round(vivos / (N + 60)), agua: Math.round(agua / (N + 60)), capa: FXC.on };
};
{
  const filas = [];
  for (const [nombre, vw, vh, dpr, cpu] of [['escritorio 1280x800', 1280, 800, 1, 0], ['escritorio con CPU x4', 1280, 800, 1, 4]]) {
    const { ctx, page } = await nuevo(vw, vh, dpr, '?fx=altos', congelar, false);
    await capaOn(page);
    if (cpu) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu }); }
    const b1 = await page.evaluate(medir, false), a1 = await page.evaluate(medir, true);
    const b2 = await page.evaluate(medir, false), a2 = await page.evaluate(medir, true);
    const b = (b1.ms + b2.ms) / 2, a = (a1.ms + a2.ms) / 2, delta = (a / b - 1) * 100;
    filas.push([nombre, b.toFixed(2), a.toFixed(2), (delta >= 0 ? '+' : '') + delta.toFixed(1) + ' %', a1.enemigos + ' / ' + a1.balas + ' / ' + a1.efectos + ' / ' + a1.agua]);
    ok(delta <= 30, 'ALTOS no peor de +30 % que BAJOS: ' + nombre, 'BAJOS=' + b.toFixed(2) + ' ms, ALTOS=' + a.toFixed(2) + ' ms, delta=' + delta.toFixed(1) + ' %');
    await ctx.close();
  }
  console.log(md([['Escena', 'BAJOS (ms/frame)', 'ALTOS (ms/frame)', 'Delta', 'enemigos / balas / efectos / sprites de agua'], ...filas]));
}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
fs.writeFileSync(path.join(OUT, 'etapa5b-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
