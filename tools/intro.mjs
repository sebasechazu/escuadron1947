/* tools/intro.mjs
   Presentacion de los jefes (despeje -> calma -> cartel del piloto -> jefe).
   Verifica contra el juego real con Playwright:
     - en cada nivel 1..5 el cartel aparece con 0 enemigos y 0 balas enemigas
     - entre el despeje y el cartel pasan ~1,5 s
     - el jefe entra despues del cartel
     - con un enemigo que no se va, el jefe igual llega (tope de seguridad)
     - tras continuar contra el mismo jefe el cartel dura la mitad
     - el cartel entra completo en pantalla con H=320 y H=480
   Guarda en docs/img/ las capturas de los 6 carteles (411x850) y una con alto
   chico (375x560). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/intro.mjs --url=http://localhost:5055/ --out=docs/img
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
const logs = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : ''));
  if (!cond)fallos.push(txt);
  return cond};

/* ---------- pagina ---------- */
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(1200);

/* deja el nivel listo para el despeje: salta al final del tiempo de nivel */
const preparar = (L, obstinado) => page.evaluate(({L, obstinado}) => {
  startLevel(L);
  st = 'play';
  lvT = LV[L].len;
  spawnT = 9999;
  pIdx = 9;
  en = [];
  eb = [];
  pb = [];
  it = [];
  fx = [];
  boss = null;
  banner = null;
  lives = 9;
  pl = {x: W/2, y: H-40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
  if (obstinado) {                       // enemigo que nunca se va de la pantalla
    PATHS.frozen = e => { e.x = e.sx; e.y = H/2; };
    const e = add('boat', 'frozen', {sx: W/2, dir: 1});
    e.hp = 1e9;
    e.max = 1e9;
    e.sh = 1e9}
  return {H, W}}, {L, obstinado});

/* espera a una fase de la presentacion y devuelve el instante (performance.now) */
const fase = (f, maxMs) => page.evaluate(async ({f, maxMs}) => {
  const t0 = performance.now();
  while (performance.now() - t0 < maxMs) {
    if (intro && intro.ph === f)return {ok: true, t: performance.now(), en: en.length, eb: eb.length, fast: !!intro.fast};
    if (!intro)return {ok: false, motivo: 'la presentacion ya termino'};
    await new Promise(r => setTimeout(r, 20))}
  return {ok: false, motivo: 'timeout'}}, {f, maxMs});
const jefe = (maxMs) => page.evaluate(async (maxMs) => {
  const t0 = performance.now();
  while (performance.now() - t0 < maxMs) {
    if (boss)return {ok: true, t: performance.now()};
    await new Promise(r => setTimeout(r, 20))}
  return {ok: false, motivo: 'timeout'}}, maxMs);

/* la capa de efectos (PixiJS, etapas 4-5b) se inicializa con el primer nivel: los primeros ~2,5 s corren a
   ~40 ms por frame y la calma de 1,5 s de juego se estira en reloj real. Se calienta antes de medir. */
await page.evaluate(() => { startLevel(0); st = 'play'; spawnT = 9999; });
await page.waitForTimeout(3000);

/* ---------- 1. cada nivel: despeje -> calma -> cartel -> jefe ---------- */
const BOSSES = ['b1', 'b2', 'b3', 'b4', 'b5'];      // los jefes de los niveles 1..5
for (let L = 0; L < 5; L++) {
  const k = BOSSES[L];
  await preparar(L, false);
  const cal = await fase('calm', 30000);
  const sho = await fase('show', 6000);
  await page.waitForTimeout(2600);                 // la frase ya esta escrita
  const info = await page.evaluate(() => {
    const r = introRect();
    return {rect: r, H, W, en: en.length, eb: eb.length, plY: pl.y, frase: PILOT[intro ? intro.k : 'b1'].line, t: intro ? intro.t : -1}});
  await page.screenshot({path: path.join(OUT, 'intro-' + k + '.png')});
  const bo = await jefe(8000);
  const calma = cal.ok && sho.ok ? (sho.t - cal.t) / 1000 : null;
  const cartel = sho.ok && bo.ok ? (bo.t - sho.t) / 1000 : null;
  ok(sho.ok && cal.ok, k + ': el cartel aparece tras el despeje', JSON.stringify({cal: cal.ok, sho: sho.ok}));
  ok(sho.ok && sho.en === 0 && sho.eb === 0, k + ': el cartel aparece con 0 enemigos y 0 balas enemigas', 'en=' + (sho.en) + ' eb=' + (sho.eb));
  ok(calma !== null && calma > 1.1 && calma < 2.1, k + ': entre el despeje y el cartel pasan ~1,5 s', 'calma=' + (calma === null ? 'null' : calma.toFixed(2)) + 's');
  ok(bo.ok && sho.ok && bo.t > sho.t, k + ': el jefe entra despues del cartel', 'jefe=' + (bo.ok ? 'si' : 'no'));
  ok(cartel !== null && cartel > 3.3 && cartel < 4.9, k + ': el cartel dura ~4 s', 'cartel=' + (cartel === null ? 'null' : cartel.toFixed(2)) + 's');
  ok(info.rect.y + info.rect.h < info.H && info.rect.x + info.rect.w <= info.W, k + ': el cartel entra en pantalla', JSON.stringify(info.rect) + ' H=' + info.H);
  ok(info.plY > info.rect.y + info.rect.h, k + ': el cartel no tapa al avion del jugador', 'avion y=' + info.plY + ' cartel hasta=' + (info.rect.y + info.rect.h));}

/* ---------- 1b. durante el cartel: no se dispara, no se gastan cargas, la pausa funciona ---------- */
await preparar(0, false);
await fase('show', 8000);
const conTeclas = await page.evaluate(async () => {
  const c0 = cargas, b0 = pb.length;
  dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyZ'}));
  await new Promise(r => setTimeout(r, 500));
  dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyZ'}));
  const disparado = pb.length - b0;
  dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyX'}));
  await new Promise(r => setTimeout(r, 300));
  dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyX'}));
  return {disparado, cargasGastadas: cargas - c0, st}});
ok(conTeclas.disparado === 0, 'durante el cartel el jugador no dispara', JSON.stringify(conTeclas));
ok(conTeclas.cargasGastadas === 0, 'durante el cartel no se gastan cargas', JSON.stringify(conTeclas));
await page.keyboard.press('KeyP');
await page.waitForTimeout(250);
const enPausa = await page.evaluate(() => st);
await page.keyboard.press('KeyP');
await page.waitForTimeout(250);
const reanudado = await page.evaluate(() => st);
ok(enPausa === 'pause' && reanudado === 'play', 'la pausa (P) funciona durante el cartel', enPausa + ' -> ' + reanudado);

/* ---------- 2. tope de seguridad: un enemigo que no se va ---------- */
await preparar(0, true);
const c2 = await fase('calm', 40000);
const s2 = await fase('show', 8000);
const b2 = await jefe(15000);
ok(c2.ok && s2.ok && b2.ok, 'tope de seguridad: el jefe igual llega con un enemigo que no se va', JSON.stringify({calm: c2.ok, show: s2.ok, boss: b2.ok}));

/* ---------- 3. repetir contra el mismo jefe (continuar con ficha): cartel a la mitad ---------- */
await page.evaluate(() => {
  st = 'over';
  contT = 10;
  fichas = 3;
  lvl = 0;
  continuar();                       // reinicia el nivel 1 con ficha
  lvT = LV[0].len;
  en = [];
  eb = [];
  banner = null});
const c3 = await fase('calm', 20000);
const s3 = await fase('show', 8000);
const b3 = await jefe(8000);
const dur3 = s3.ok && b3.ok ? (b3.t - s3.t) / 1000 : null;
ok(s3.ok && !!s3.fast, 'tras continuar con ficha el cartel es la version corta', 'fast=' + (s3.ok ? s3.fast : '?'));
ok(dur3 !== null && dur3 > 1.4 && dur3 < 2.7, 'tras continuar con ficha el cartel dura la mitad', 'dur=' + (dur3 === null ? 'null' : dur3.toFixed(2)) + 's');
ok(c3.ok && s3.ok && (s3.t - c3.t) / 1000 > 1.1 && (s3.t - c3.t) / 1000 < 2.1, 'la calma se mantiene al repetir', 'calma=' + ((s3.t - c3.t) / 1000).toFixed(2) + 's');

/* ---------- 4. presentacion propia del jefe secreto (Kaneda) ---------- */
await page.evaluate(() => {
  kdExit();
  kdPractice()});                    // arranca el duelo: presentacion propia del jefe secreto
await page.waitForTimeout(250);
const sec = await page.evaluate(() => ({k: intro && intro.k, ph: intro && intro.ph, dur: INTRO_SECRET, line: KSEC.line, enPILOT: !!PILOT.kaneda, w: KAN_W, wOtros: PORT.b1.width}));
ok(sec.k === 'kaneda' && sec.ph === 'show', 'el duelo arranca con la presentacion secreta', JSON.stringify(sec));
ok(sec.line === '¡Por fin un digno oponente!', 'la frase del jefe secreto es exacta', sec.line);
ok(!sec.enPILOT, 'Kaneda no usa el cartel de los otros jefes (sin nave ni PILOTO)');
ok(sec.w >= sec.wOtros*2, 'el retrato del jefe secreto es el doble que el de los otros', sec.w + ' vs ' + sec.wOtros);
ok(sec.dur > 5.5 && sec.dur < 6.5, 'la presentacion dura ~6 s', sec.dur + ' s');
/* un toque no saltea la presentacion */
const toque = await page.evaluate(async () => {
  const t0 = intro ? intro.t: -1;
  const c = document.querySelector('canvas');
  c.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
  c.dispatchEvent(new PointerEvent('pointerup', {bubbles: true}));
  await new Promise(r => setTimeout(r, 300));
  return {t0, t1: intro ? intro.t: -1, vivo: !!intro}});
ok(toque.vivo && toque.t1 > toque.t0 && (toque.t1 - toque.t0) < 1.5, 'un toque no saltea la presentacion', JSON.stringify(toque));
/* la pausa funciona */
await page.keyboard.press('KeyP');
await page.waitForTimeout(250);
const enPausaSec = await page.evaluate(() => st);
await page.keyboard.press('KeyP');
await page.waitForTimeout(250);
const deNuevoSec = await page.evaluate(() => st);
ok(enPausaSec === 'pause' && deNuevoSec === 'play', 'la pausa funciona durante la presentacion secreta', enPausaSec + ' -> ' + deNuevoSec);
/* duracion real medida con el reloj del juego (no del navegador) */
const med = await page.evaluate(() => {
  window.requestAnimationFrame = () => 0;
  intro.t = 0;
  let ticks = 0;
  while (intro && ticks < 1200) {update(1/60); ticks++}
  return {seg: ticks/60}});
ok(med.seg > 5.4 && med.seg < 6.6, 'la presentacion termina a los ~6 s', med.seg.toFixed(2) + ' s');
/* la frase se escribe mas despacio que en los otros jefes */
const frase = await page.evaluate(() => ({ms: SEC_SPAN/KSEC.line.length*1000, otros: INTRO_SHOW*.55/PILOT.b3.line.length*1000}));
ok(frase.ms > frase.otros + 10, 'la frase del jefe secreto se escribe mas despacio', JSON.stringify(frase));
/* captura del cartel secreto */
await page.evaluate(() => {intro = {k: 'kaneda', ph: 'show', t: 4.6, fast: 0}; render()});
await page.waitForTimeout(150);
await page.screenshot({path: path.join(OUT, 'intro-kaneda.png')});
await page.evaluate(() => kdExit());

/* ---------- 5. viewport con alto chico ---------- */
const ctx2 = await browser.newContext({viewport: {width: 375, height: 560}, deviceScaleFactor: 2});
const p2 = await ctx2.newPage();
p2.on('console', m => logs.push('[375] [' + m.type() + '] ' + m.text()));
p2.on('pageerror', e => logs.push('[375] [pageerror] ' + (e && e.message)));
await p2.goto(URL_, {waitUntil: 'load'});
await p2.waitForTimeout(1200);
await p2.evaluate(() => {
  startLevel(0);
  st = 'play';
  en = [];
  eb = [];
  boss = null;
  banner = null;
  pl = {x: W/2, y: H-40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
  intro = {k: 'b3', ph: 'show', t: 2.7, fast: 0}});
await p2.waitForTimeout(200);
const chico = await p2.evaluate(() => {
  const r = introRect();
  return {r, H, W}});
ok(chico.r.y + chico.r.h < chico.H && chico.r.x + chico.r.w <= chico.W, 'el cartel entra en pantalla con alto chico (375x560)', JSON.stringify(chico));
/* la presentacion secreta tambien entra con alto chico */
await p2.evaluate(() => {
  kdExit();
  kdPractice();
  window.requestAnimationFrame = () => 0;
  intro = {k: 'kaneda', ph: 'show', t: 4.6, fast: 0};
  render()});
await p2.waitForTimeout(150);
await p2.screenshot({path: path.join(OUT, 'intro-kaneda-375.png')});
const chicoK = await p2.evaluate(() => {
  const r = introRect();
  return {r, H, W}});
ok(chicoK.r.y + chicoK.r.h < chicoK.H && chicoK.r.x + chicoK.r.w <= chicoK.W, 'la presentacion secreta entra en pantalla con alto chico (375x560)', JSON.stringify(chicoK));
await ctx2.close();

/* ---------- 6. cartel con H=320 (el mas bajo posible) ---------- */
await page.evaluate(() => {
  H = 320;                      // el alto minimo del canvas logico
  cv.height = H*QS;
  cv.style.height = (H*QS/(window.devicePixelRatio || 1)) + 'px';
  st = 'play';
  boss = null;
  en = [];
  eb = [];
  banner = null;
  intro = {k: 'b5', ph: 'show', t: 2.7, fast: 0}});
await page.waitForTimeout(150);
const bajo = await page.evaluate(() => {
  const r = introRect();
  return {r, H}});
ok(bajo.r.y + bajo.r.h < bajo.H, 'el cartel entra en pantalla con H=320', JSON.stringify(bajo));
await page.screenshot({path: path.join(OUT, 'intro-h320.png')});
/* la presentacion secreta entra con H=320 y H=480 */
for(const HH of [320, 480]) {
  const r = await page.evaluate(HH => {
    H = HH;
    cv.height = H*QS;
    cv.style.height = (H*QS/(window.devicePixelRatio || 1)) + 'px';
    intro = {k: 'kaneda', ph: 'show', t: 4.6, fast: 0};
    render();
    const rr = introRect();
    return {rr, H, W}}, HH);
  ok(r.rr.y + r.rr.h < r.H && r.rr.x + r.rr.w <= r.W, 'la presentacion secreta entra en pantalla con H=' + HH, JSON.stringify(r.rr) + ' H=' + r.H)}

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('ERRORES_CONSOLA=' + errores.length);
if (errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'intro-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
