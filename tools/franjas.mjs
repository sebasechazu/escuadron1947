/* tools/franjas.mjs
   Verifica las franjas del HUD: el canvas es franja superior (HTOP 29) + area
   de juego (W x H) + franja inferior (HBOT 27) y el mundo va recortado al area
   de juego: ningun enemigo, bala, item ni efecto fuera del area pinta las
   franjas (prueba por pixeles). Verifica tambien que los items caen y se
   detienen dentro del area. Genera las capturas franjas-*.png.
   No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/franjas.mjs --url=http://localhost:5055/ --out=docs/img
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

const logs = [];
const fallos = [];
const ok = (cond, txt, extra) => {
  const l = (cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : '');
  console.log(l);
  logs.push(l);
  if(!cond)fallos.push(txt);
  return cond};

/* ---------- helpers dentro de la pagina ----------
   Se instalan como window.__fr: los metodos se definen en la pagina, asi que
   ven sus globales (HTOP, HBOT, H, CT, iflItem...) sin inyeccion por eval. */
const HELPERS = () => {
  const setup = () => {                 // arranca una partida en el nivel 1 sin HUD animandose
    newGame();
    st = 'play';
    banner = null;
    intro = null;
    en = []; eb = []; pb = []; it = []; fx = [];
    boss = null;
    spawnT = 9999;                      // sin enemigos durante la prueba
    entryT = 0;
    lives = 3; pw = 2; cargas = 2; score = 12340; lvScore = 1200;
    pl = {x: W/2, y: H-20, inv: 99, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
    return true};
  const setH = (h) => {                 // fuerza la altura jugable (320..480) como hace fit()
    H = h;
    cv.height = CT()*QS;
    cv.style.height = (CT()*QS/devicePixelRatio)+'px';
    return {H, CT: CT(), cvh: cv.height}};
  const region = (y0, y1) => {          // suma y pixeles transparentes de una franja (px del canvas)
    const q = cv.height/CT();
    const a = Math.round(y0*q), b = Math.round(y1*q);
    const d = x.getImageData(0, a, cv.width, b-a).data;
    let s = 0, tr = 0;
    for(let i = 0; i < d.length; i += 4) {
      s += d[i]+d[i+1]+d[i+2];
      if(d[i+3] < 255)tr++}
    return {sum: s, transp: tr, px: d.length/4}};
  const force = () => {                 // enemigos, balas, items y efectos fuera del area de juego
    en = []; eb = []; pb = []; it = []; fx = [];
    const S = PF[3], spr = {width: S.width, height: S.height, hd: S, dmg: [S, S, S, S], f: S, s: S};
    const mk = y => ({x: 40, y, hp: 99, max: 99, t: 0, D: {r: 6, rh: 6}, spr, rot: 0});
    en.push(mk(-30)); en.push(mk(-6)); en.push(mk(H+20)); en.push(mk(H+60));
    pb.push({x: 60, y: -20, vx: 0, vy: 0, d: 1});
    pb.push({x: 60, y: H+20, vx: 0, vy: 0, d: 1});
    eb.push({x: 90, y: -25, vx: 0, vy: 0, c: 0});
    eb.push({x: 90, y: H+25, vx: 0, vy: 0, c: 0});
    it.push({x: 120, y: -25, fl: 100, k: 'P', t: 0, ttl: 99, vy: 0});
    it.push({x: 120, y: H+25, fl: H-100, k: 'M', t: 0, ttl: 99, vy: 0});
    fx.push({k: 'ring', x: 150, y: -20, t: 0, m: .3, r: 26});
    fx.push({k: 'ring', x: 150, y: H+20, t: 0, m: .3, r: 26});
    fx.push({k: 'fb', x: 180, y: -22, t: 0, m: .42, r: 9});
    fx.push({k: 'fb', x: 180, y: H+22, t: 0, m: .42, r: 9});
    fx.push({k: 'p', x: 210, y: -14, vx: 0, vy: 0, t: 0, m: 1, z: 3});
    fx.push({k: 'p', x: 210, y: H+14, vx: 0, vy: 0, t: 0, m: 1, z: 3});
    return {en: en.length, pb: pb.length, eb: eb.length, it: it.length, fx: fx.length}};
  const frame = () => {                 // una pasada atomica: fuerza, mide, limpia y vuelve a medir
    force();
    render();
    const con = {top: region(0, HTOP), bottom: region(HTOP+H, HTOP+H+HBOT), area: region(HTOP, HTOP+H)};
    en = []; eb = []; pb = []; it = []; fx = [];
    render();
    const sin = {top: region(0, HTOP), bottom: region(HTOP+H, HTOP+H+HBOT), area: region(HTOP, HTOP+H)};
    return {con, sin}};
  const spawnItems = () => {             // un item nacido en y=10 y otro en y=H-100
    it = [];
    const mk = (y, k, vy) => ({x: W/2, y, fl: iflItem(y), k, t: 0, ttl: 999, vy});
    it.push(mk(10, 'P', 150));           // vy alto solo para que llegue a su linea a tiempo
    it.push(mk(H-100, 'M', 16));
    return {inicio: it.map(o => ({y: o.y, fl: o.fl})), H, W, IFL: IFL()}};
  const items = () => it.map(o => ({y: o.y, fl: o.fl, x: o.x, vy: o.vy}));
  window.__fr = {setup, setH, region, force, frame, spawnItems, items};
  return true};

/* atajos: las llamadas de la pagina */
const fr = (page, fn, arg) => page.evaluate(([f, a]) => window.__fr[f](a), [fn, arg]);

const browser = await chromium.launch();
const DEV = "window.__dev={jump:(L)=>{lvl=L;base=0;lvScores=[];lives=3;pw=1;cargas=3;nextX=30000;pl={x:W/2,y:H-40,inv:2,roll:0,cool:0,dead:0,bank:0,sup:0};startLevel(L);st='play';banner=null},boss:(mt)=>{pIdx=3;intro=null;en=[];eb=[];it=[];boss=makeBoss(LV[lvl].boss);boss.on=1;boss.y=boss.ty;boss.mt=mt||0}};";

const VIEWS = [
  {n: '411', w: 411, h: 850},
  {n: '375', w: 375, h: 812},
  {n: 'escritorio', w: 1280, h: 800}];

for (const V of VIEWS) {
  console.log('\n===== ' + V.n + ' (' + V.w + 'x' + V.h + ') =====');
  const ctx = await browser.newContext({viewport: {width: V.w, height: V.h}, deviceScaleFactor: V.movil === false ? 1: 2, isMobile: V.movil !== false, hasTouch: V.movil !== false});
  const page = await ctx.newPage();
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.addInitScript({content: DEV});
  await page.goto(URL_, {waitUntil: 'load'});
  await page.waitForTimeout(900);
  await page.evaluate(HELPERS);

  for (const Hv of [320, 480]) {
    await fr(page, 'setup');
    const set = await fr(page, 'setH', Hv);
    const {con, sin} = await fr(page, 'frame');
    console.log('--- H=' + Hv + ' | canvas ' + set.cvh + ' px | area de juego ' + set.H + ' px logicos');
    ok(set.H === Hv, 'la altura jugable es la forcada (H=' + Hv + ')', 'H=' + set.H);
    ok(con.top.sum === sin.top.sum && con.top.transp === sin.top.transp,
      'la franja superior no cambia con enemigos/balas/items/efectos fuera del area',
      con.top.sum + ' vs ' + sin.top.sum);
    ok(con.bottom.sum === sin.bottom.sum && con.bottom.transp === sin.bottom.transp,
      'la franja inferior no cambia con enemigos/balas/items/efectos fuera del area',
      con.bottom.sum + ' vs ' + sin.bottom.sum);
    ok(con.top.transp === 0 && con.bottom.transp === 0,
      'las franjas son opacas (ningun pixel transparente)',
      'transp sup=' + con.top.transp + ' inf=' + con.bottom.transp);
    ok(con.area.sum !== sin.area.sum, 'el area de juego si dibuja el mundo',
      con.area.sum + ' vs ' + sin.area.sum);
  }

  /* ---------- items: nacen arriba y abajo, caen y se detienen dentro del area ---------- */
  for (const Hv of [320, 480]) {
    await fr(page, 'setup');
    await fr(page, 'setH', Hv);
    const ini = await fr(page, 'spawnItems');
    await page.waitForTimeout(2600);
    const medio = await page.evaluate(() => window.__fr.items());
    await page.waitForTimeout(700);
    const fin = await page.evaluate(() => window.__fr.items());
    console.log('   items H=' + Hv + ': ' + JSON.stringify(ini.inicio) + ' -> ' + JSON.stringify(fin));
    ok(fin.length === 2, 'los dos items siguen vivos', 'n=' + fin.length);
    ok(ini.inicio[0].fl === ini.IFL, 'el item nacido arriba flota en la linea general',
      'fl=' + ini.inicio[0].fl + ' IFL=' + ini.IFL);
    ok(ini.inicio[1].fl === ini.H-76, 'el item nacido abajo flota 24 px mas abajo de donde nacio',
      'fl=' + ini.inicio[1].fl);
    fin.forEach((o, i) => {
      const y0 = ini.inicio[i].y;
      const tol = Math.ceil(o.vy*.05)+1;      // un frame como maximo de pasada
      ok(o.y > y0, 'el item #' + i + ' cae (y ' + y0 + ' -> ' + o.y + ')');
      ok(o.y >= o.fl-1 && o.y <= o.fl+tol, 'el item #' + i + ' se detiene en su linea de flotacion',
        'y=' + o.y + ' linea=' + o.fl + ' tol=' + tol);
      ok(Math.abs(medio[i].y-o.y) <= 1, 'el item #' + i + ' ya no cae (se quedo quieto)',
        'y medio=' + medio[i].y + ' y final=' + o.y);
      ok(o.y >= 0 && o.y <= ini.H && o.x >= 0 && o.x <= ini.W, 'el item #' + i + ' queda dentro del area de juego',
        'x=' + o.x + ' y=' + o.y + ' H=' + ini.H)});
  }
  await ctx.close();
}

/* ---------- capturas ---------- */
console.log('\n===== CAPTURAS =====');
for (const [tag, V, prep] of [
  ['franjas-juego', {w: 375, h: 812}, 'juego'],
  ['franjas-jefe', {w: 375, h: 812}, 'jefe'],
  ['franjas-kaneda', {w: 375, h: 812}, 'kaneda'],
  ['franjas-h320', {w: 375, h: 812}, 'h320']]) {
  const ctx = await browser.newContext({viewport: {width: V.w, height: V.h}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const page = await ctx.newPage();
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.addInitScript({content: DEV});
  await page.goto(URL_ + (prep == 'kaneda' ? '?kaneda': ''), {waitUntil: 'load'});
  await page.waitForTimeout(900);
  await page.evaluate(HELPERS);
  await fr(page, 'setup');
  if(prep == 'jefe') {
    await page.evaluate(() => {
      window.__dev.jump(4);
      window.__dev.boss(3.3);
      banner = null;
      lives = 4; pw = 3; cargas = 2});
    await page.waitForTimeout(900);
  }
  if(prep == 'kaneda') {
    await page.evaluate(() => {
      kdPractice();
      st = 'play';
      banner = null;
      intro = null;
      kd.intro = 0;
      kd.x = W/2; kd.y = H-120; kd.hp = 150;
      lives = 3; cargas = 2; score = 385000;
      pl = {x: W/2, y: H-90, inv: 99, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0}});
    await page.waitForTimeout(900);
  }
  if(prep == 'h320') {
    await fr(page, 'setH', 320);
    await page.evaluate(() => {
      en = []; eb = []; it = [];
      lives = 3; pw = 3; cargas = 3;
      pl = {x: W/2, y: H-40, inv: 99, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0}});
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(400);
  await page.locator('#g').screenshot({path: path.join(OUT, tag + '.png')});
  console.log('   ' + tag + '.png');
  await ctx.close();
}

const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'franjas-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1: 0);
