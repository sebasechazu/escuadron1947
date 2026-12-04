/* tools/etapa5a.mjs
   Etapa 5a (capa de efectos con PixiJS):
     a) #fx con el mismo rectangulo que el canvas del juego (375x667, 390x844 y 411x914), pointer-events: none, 0 errores
     b) sin WebGL el juego arranca, se juega y dibuja los efectos 2D de siempre
     c) el reloj de rendimiento apaga la capa si el cuadro promedia > 20 ms durante 3 s (forzado)
     d) capturas 390x844 DPR 3: explosion (4 cuadros de un Zero y de un barco), jefe muriendo en cadena, balas e items con brillo
     e) ms/frame con 20 enemigos + 100 balas + 10 explosiones: ALTOS contra BAJOS, en escritorio y con CPU x4
   Usa Playwright (no lo usa el juego). No modifica public/.
     npx serve public -l 5055
     node tools/etapa5a.mjs --url=http://localhost:5055/ --out=docs/img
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
const sinWebGL = () => {                 // WebGL anulado: getContext devuelve null para webgl y webgl2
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

/* ================= a) rectangulo de #fx ================= */
console.log('===== a) #fx: mismo rectangulo que el canvas del juego =====');
{
  const desde = logs.length, filas = [];
  for (const [vw, vh] of [[375, 667], [390, 844], [411, 914]]) {
    const { ctx, page } = await nuevo(vw, vh, 3, '?fx=altos');
    await capaOn(page);
    const r = await page.evaluate(() => {
      const rect = e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(v => +v.toFixed(2)); };
      const g = document.getElementById('g'), f = document.getElementById('fx');
      return { g: rect(g), fx: rect(f), pe: getComputedStyle(f).pointerEvents, disp: getComputedStyle(f).display, cv: [g.width, g.height], fz: [f.width, f.height], on: FXC.on };
    });
    const mismo = JSON.stringify(r.g) == JSON.stringify(r.fx);
    filas.push([vw + 'x' + vh, r.g.join(','), r.fx.join(','), r.pe, r.cv.join('x'), r.fz.join('x')]);
    ok(mismo, '#fx con el mismo rectangulo que #g @' + vw + 'x' + vh, '#g=' + r.g.join(',') + ' #fx=' + r.fx.join(','));
    ok(r.pe == 'none' && r.disp != 'none' && r.on, 'pointer-events: none y capa visible @' + vw + 'x' + vh, 'pe=' + r.pe + ' display=' + r.disp + ' on=' + r.on);
    ok(r.cv[0] == r.fz[0] && r.cv[1] == r.fz[1], 'el renderer de PixiJS mide lo mismo que el canvas del juego @' + vw + 'x' + vh, r.cv.join('x') + ' vs ' + r.fz.join('x'));
    await ctx.close();
  }
  console.log(md([['Viewport', '#g (x,y,w,h)', '#fx (x,y,w,h)', 'pointer-events', 'canvas', 'renderer'], ...filas]));
  const errs = erroresDe(desde);
  ok(errs.length === 0, '0 errores de consola con la capa prendida', errs.length ? errs.slice(0, 3).join(' / ') : 'ninguno');
}

/* ================= b) sin WebGL ================= */
console.log('\n===== b) sin WebGL: arranca, se juega y usa los efectos 2D =====');
{
  const desde = logs.length;
  const { ctx, page } = await nuevo(390, 844, 3, '?fx=altos', sinWebGL);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl');          // debe ser null
    startLevel(0); st = 'play'; banner = null; intro = null; en = []; eb = []; pb = []; it = []; fx = []; boss = null;
    spawnT = 0; lvT = 0; lives = 9; pw = 3;
    pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    K.KeyZ = 1;                                                               // dispara
    let aparecidos = 0; const oAdd = window.add; window.add = function (...a) { aparecidos++; return oAdd.apply(this, a); };
    for (let i = 0; i < 240; i++) update(1 / 60);                             // 4 s de juego
    K.KeyZ = 0; window.add = oAdd;
    const juego = { st, en: en.length, pb: pb.length, score, aparecidos, t: +lvT.toFixed(2) };
    /* efectos 2D: el mismo humo y las mismas chispas dibujados por el canvas del juego */
    const leer = () => { const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; const g = k.getContext('2d'); g.drawImage(cv, 0, 0); return g.getImageData(0, 0, k.width, k.height).data; };
    render(); const A = leer();
    fx = [];
    for (let i = 0; i < 30; i++) fx.push({ k: 'sm', x: 40 + i * 6, y: 150, vx: 0, vy: 0, t: .1, m: 1, z: 4, f: 1 });
    for (let i = 0; i < 30; i++) fx.push({ k: 'p', x: 40 + i * 6, y: 180, vx: 0, vy: 0, t: .05, m: .5, z: 2 });
    render(); const B = leer();
    let d = 0; for (let i = 0; i < A.length; i += 4) if (A[i] != B[i] || A[i + 1] != B[i + 1] || A[i + 2] != B[i + 2]) d++;
    return { gl: !!gl, on: FXC.on, capa: !!document.getElementById('fx'), pixi: typeof PIXI, juego, dif2D: d };
  });
  ok(r.gl === false, 'getContext("webgl") devuelve null', 'webgl=' + r.gl);
  ok(r.on === false && r.capa === false, 'la capa PixiJS no arranca sin WebGL', 'FXC.on=' + r.on + ' #fx=' + r.capa + ' PIXI=' + r.pixi);
  /* con pw 3 y 4 s de disparo el jugador mata todo lo que aparece: en puede ser 0 en el instante medido, asi que se cuenta lo aparecido */
  ok(r.juego.st == 'play' && r.juego.aparecidos > 0 && r.juego.pb > 0, 'el juego arranca y se juega (4 s con el disparo apretado)', 'st=' + r.juego.st + ' aparecidos=' + r.juego.aparecidos + ' enemigos=' + r.juego.en + ' balas=' + r.juego.pb + ' puntaje=' + r.juego.score);
  ok(r.dif2D > 0, 'sin capa el canvas 2D dibuja el humo y las chispas', r.dif2D + ' px distintos al dibujar 30 humos y 30 chispas');
  const errs = erroresDe(desde);
  ok(errs.length === 0, '0 errores de consola sin WebGL', errs.length ? errs.slice(0, 3).join(' / ') : 'ninguno');
  await ctx.close();
}

/* ================= c) reloj de rendimiento ================= */
console.log('\n===== c) reloj: promedio de cuadro > 20 ms durante 3 s apaga la capa =====');
{
  const { ctx, page } = await nuevo(390, 844, 3, '');                        // sin ?fx: el reloj esta activo
  await capaOn(page);
  await page.evaluate(() => {
    kdExit(); startLevel(0); st = 'play'; banner = null; intro = null; en = []; eb = []; pb = []; it = []; fx = []; boss = null;
    spawnT = 9999; lvT = 0; lives = 9; pw = 3;
    pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  });
  await page.waitForTimeout(1200);
  const antes = await page.evaluate(() => ({ on: FXC.on, prom: FXC.n ? +(FXC.t / FXC.n).toFixed(2) : null, n: FXC.n }));
  await page.evaluate(() => { const real = performance.now.bind(performance); let t = real(); performance.now = () => (t += 40); });   // 40 ms por cuadro
  let apago = true;
  try { await page.waitForFunction(() => FXC.on === false, null, { timeout: 15000, polling: 100 }); } catch (e) { apago = false; }
  const desp = await page.evaluate(() => ({ on: FXC.on, disp: document.getElementById('fx') ? getComputedStyle(document.getElementById('fx')).display : 'sin capa', altos: fxAltos }));
  ok(antes.on === true, 'la capa arranca prendida con el reloj activo', 'promedio medido antes de forzar=' + antes.prom + ' ms (' + antes.n + ' cuadros)');
  ok(apago && desp.on === false && desp.disp == 'none', 'con 40 ms por cuadro la capa se apaga sola', 'FXC.on=' + desp.on + ' display=' + desp.disp + ' opcion=' + (desp.altos ? 'ALTOS' : 'BAJOS'));
  await ctx.close();
}

/* ================= d) capturas ================= */
console.log('\n===== d) CAPTURAS 390x844 DPR 3 =====');
{
  const { ctx, page } = await nuevo(390, 844, 3, '?fx=altos', congelar);
  await capaOn(page);
  await page.evaluate(([a, b]) => { window.escena = new Function('return (' + a + ')')(); window.paso = new Function('return (' + b + ')')(); }, [escena.toString(), paso.toString()]);
  const caja = await page.locator('#g').boundingBox();
  const esc = caja.width / 256, ht = await page.evaluate(() => HTOP);
  const recorte = (cx, cy, w, h) => ({ x: caja.x + (cx - w / 2) * esc, y: caja.y + (ht + cy - h / 2) * esc, width: w * esc, height: h * esc });
  const b64 = async (clip) => (await page.screenshot({ clip })).toString('base64');
  /* 4 cuadros de la explosion de un Zero y de un barco */
  const cuadros = [];
  for (const [tipo, nombre] of [['zero', 'Zero'], ['boat', 'barco']]) {
    await page.evaluate((tipo) => {
      escena();
      const e = add(tipo, 'frozen', { sx: 128, sy: 120 }); e.t = 1; e.x = 128; e.y = 120; e.rot = 0; e.hp = e.max = 1;
      render(); fxDraw();
      kill(e); en = [];
    }, tipo);
    let n = 0;
    for (const hasta of [1, 4, 10, 20]) {
      for (; n < hasta; n++) await page.evaluate(paso);
      cuadros.push(await b64(recorte(128, 120, 120, 120)));
    }
    console.log('   ' + nombre + ': 4 cuadros (1, 4, 10 y 20 cuadros despues de la baja)');
  }
  const hoja = await browser.newPage({ viewport: { width: 1460, height: 740 }, deviceScaleFactor: 1 });
  await hoja.setContent('<body style="margin:0;background:#05060f;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:6px">' + cuadros.map(b => '<img style="width:100%" src="data:image/png;base64,' + b + '">').join('') + '</body>');
  await hoja.screenshot({ path: path.join(OUT, 'etapa5a-explosion.png'), fullPage: true });
  await hoja.close();
  console.log('   docs/img/etapa5a-explosion.png  (arriba: Zero; abajo: barco; 4 cuadros cada uno)');
  /* jefe muriendo en cadena */
  await page.evaluate(() => { escena(); boss = makeBoss('b1'); boss.on = 1; boss.y = boss.ty; boss.x = W / 2; boss.hp = boss.max * .4; killBoss(); for (let i = 0; i < 45; i++) paso(); });
  fs.writeFileSync(path.join(OUT, 'etapa5a-jefe.png'), await page.screenshot({ clip: caja }));
  const jefe = await page.evaluate(() => ({ dying: boss.dying, fx: fx.length, humos: fx.filter(f => f.k == 'sm').length, chispas: fx.filter(f => f.k == 'p').length }));
  console.log('   docs/img/etapa5a-jefe.png  (jefe b1 muriendo: ' + jefe.fx + ' efectos, ' + jefe.humos + ' humos y ' + jefe.chispas + ' chispas vivos)');
  ok(jefe.dying > 0 && jefe.chispas > 20, 'el jefe muere en cadena con efectos en la capa', JSON.stringify(jefe));
  /* balas e items con brillo */
  await page.evaluate(() => {
    escena();
    for (let i = 0; i < 12; i++) pb.push({ x: 30 + i * 17, y: 120 + (i % 3) * 40, vx: 0, vy: -340, d: i % 4 == 0 ? 2 : 1 });
    for (let i = 0; i < 12; i++) eb.push({ x: 30 + i * 17, y: 60 + (i % 3) * 30, vx: 0, vy: 60, c: i % 2 });
    it = [['P', 50], ['M', 100], ['C', 150], ['L', 200]].map(p => ({ k: p[0], x: p[1], y: 200, t: 3, ttl: 9, vy: 0 }));   // t: 3 -> sin parpadeo de caducidad
    for (let i = 0; i < 3; i++) paso();
  });
  fs.writeFileSync(path.join(OUT, 'etapa5a-balas.png'), await page.screenshot({ clip: caja }));
  // los brillos de balas e items van en el pool pg (FXC.ng) dentro de la capa de agua, para que el hueco 'erase' del jefe los borre; na es el pool de destellos de explosion
  const brillos = await page.evaluate(() => ({ pb: pb.length, eb: eb.length, it: it.length, sprites: FXC.ng, capa: FXC.on }));
  console.log('   docs/img/etapa5a-balas.png  (' + brillos.pb + ' balas del jugador, ' + brillos.eb + ' enemigas y ' + brillos.it + ' items; ' + brillos.sprites + ' sprites aditivos)');
  ok(brillos.capa && brillos.sprites >= brillos.pb + brillos.eb + brillos.it, 'balas e items con brillo aditivo en la capa', JSON.stringify(brillos));
  /* la capa dibuja lo que el canvas 2D deja de dibujar */
  const d = await page.evaluate(() => {
    const leer = () => { const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; const g = k.getContext('2d'); g.drawImage(cv, 0, 0); return g.getImageData(0, 0, k.width, k.height).data; };
    escena(); render(); const A = leer();
    for (let i = 0; i < 30; i++) fx.push({ k: 'sm', x: 40 + i * 6, y: 150, vx: 0, vy: 0, t: .1, m: 1, z: 4, f: 1 });
    for (let i = 0; i < 30; i++) fx.push({ k: 'p', x: 40 + i * 6, y: 180, vx: 0, vy: 0, t: .05, m: .5, z: 2 });
    render(); fxDraw(); const B = leer();
    let n = 0; for (let i = 0; i < A.length; i += 4) if (A[i] != B[i] || A[i + 1] != B[i + 1] || A[i + 2] != B[i + 2]) n++;
    return { dif2D: n, sprites: FXC.nb };
  });
  ok(d.dif2D === 0 && d.sprites >= 60, 'con la capa prendida el canvas 2D no dibuja chispas ni humo: los dibuja la capa', 'px distintos en #g=' + d.dif2D + ', sprites en la capa=' + d.sprites);
  await ctx.close();
}

/* ================= e) rendimiento ================= */
console.log('\n===== e) RENDIMIENTO: 20 enemigos + 100 balas + 10 explosiones =====');
const medir = (altos) => {
  fxSet(altos);
  for (const p of ['down', 'ship', 'boat']) PATHS[p] = e => { e.x = e.sx; e.y = e.sy; };
  kdExit(); startLevel(0); st = 'play'; banner = null; intro = null;
  en = []; eb = []; pb = []; it = []; fx = []; boss = null;
  spawnT = 9999; lvT = 0; freeze = 0; pIdx = 9; shake = 0; fdt = 1 / 60;
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  lives = 9;
  const pon = (t, x, y) => { const e = add(t, 'down', { sx: x, sy: y, sp: 0 }); e.t = 1; e.x = x; e.y = y; e.rot = 0; e.sh = 1e9; e.hp = e.max = 1e9; return e; };
  for (let i = 0; i < 16; i++) pon(i % 2 ? 'red' : 'zero', 24 + (i % 8) * 30, 40 + ((i / 8) | 0) * 44);
  for (let i = 0; i < 4; i++) pon('heavy', 40 + i * 58, 150);
  let n = 0, vivos = 0;
  const frame = () => {
    while (pb.length < 50) pb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: -340, d: 1 });
    while (eb.length < 50) eb.push({ x: 10 + Math.random() * (W - 20), y: 20 + Math.random() * (H - 60), vx: 0, vy: 60, c: Math.random() < .5 ? 0 : 1 });
    if (n % 45 === 0) for (let i = 0; i < 10; i++) boom(30 + (i % 5) * 48, 60 + ((i / 5) | 0) * 90, 1);   // 10 explosiones vivas
    n++;
    update(1 / 60); render(); fxDraw();
    vivos += fx.length;
  };
  for (let i = 0; i < 60; i++) frame();
  const N = 240, t0 = performance.now();
  for (let i = 0; i < N; i++) frame();
  const ms = (performance.now() - t0) / N;
  return { ms: +ms.toFixed(3), enemigos: en.length, balas: pb.length + eb.length, efectos: Math.round(vivos / (N + 60)), capa: FXC.on };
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
    filas.push([nombre, b.toFixed(2), a.toFixed(2), (delta >= 0 ? '+' : '') + delta.toFixed(1) + ' %', a1.enemigos + ' / ' + a1.balas + ' / ' + a1.efectos]);
    ok(delta <= 30, 'ALTOS no peor de +30 % que BAJOS: ' + nombre, 'BAJOS=' + b.toFixed(2) + ' ms, ALTOS=' + a.toFixed(2) + ' ms, delta=' + delta.toFixed(1) + ' %');
    await ctx.close();
  }
  console.log(md([['Escena', 'BAJOS (ms/frame)', 'ALTOS (ms/frame)', 'Delta', 'enemigos / balas / efectos'], ...filas]));
}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
fs.writeFileSync(path.join(OUT, 'etapa5a-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
