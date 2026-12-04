/* tools/toques.mjs
   Auditoria de toques: en cada pantalla, para cada control tocable, toca el centro y las 4 esquinas
   (2 logicos hacia adentro) del rectangulo dibujado y 2 puntos justo afuera, y verifica que el toque
   active ese control y no otro. Usa Playwright con emulacion tactil (no lo usa el juego).
   Uso: node tools/toques.mjs --url=http://localhost:5080/ --out=<carpeta> [--vp=375x667] [--aviso=<png>]
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5080/';
const OUT = args.out || 'docs/img';
const SOLO = args.vp || '';
const AVISO = args.aviso || '';          // captura del aviso de nueva version (PNG)
fs.mkdirSync(OUT, { recursive: true });

const VP = [{n: '375x667', w: 375, h: 667}, {n: '390x844', w: 390, h: 844}, {n: '411x914', w: 411, h: 914}];
const logs = [], fallos = [], filas = [];
const ok = (cond, txt) => { const l = (cond ? 'OK   ' : 'FALLA') + ' | ' + txt; logs.push(l); if(!cond)fallos.push(txt); return cond; };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

/* puntos de prueba de un control: centro + 4 esquinas a 2 logicos hacia adentro, y 2 puntos a 2 logicos hacia afuera */
const puntos = c => {
  if(c.forma == 'disc') {
    const x = c.r[0], y = c.r[1], r = c.r[2], d = (r - 2) * Math.SQRT1_2;
    return {dentro: [[x, y], [x - d, y - d], [x + d, y - d], [x - d, y + d], [x + d, y + d]], fuera: [[x, y - r - 2], [x, y + r + 2]]};
  }
  const r = c.rect;
  return {dentro: [[r.x + r.w / 2, r.y + r.h / 2], [r.x + 2, r.y + 2], [r.x + r.w - 2, r.y + 2], [r.x + 2, r.y + r.h - 2], [r.x + r.w - 2, r.y + r.h - 2]],
    fuera: [[r.x + r.w / 2, r.y - 2], [r.x + r.w / 2, r.y + r.h + 2]]};
};
const centroY = c => c.forma == 'disc' ? c.r[1] : c.rect.y + c.rect.h / 2;
const rectTxt = c => c.forma == 'disc' ? 'disco ' + c.r.map(v => Math.round(v)).join(',') : 'rect ' + [c.rect.x, c.rect.y, c.rect.w, c.rect.h].map(v => Math.round(v)).join(',');

for(const V of VP) {
  if(SOLO && SOLO != V.n)continue;
  const ctx = await browser.newContext({viewport: {width: V.w, height: V.h}, deviceScaleFactor: 3, isMobile: true, hasTouch: true});
  const page = await ctx.newPage();
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.goto(URL_, {waitUntil: 'load'});
  await page.waitForTimeout(1500);
  await page.evaluate(new Function('window.__menuUpd0 = menuUpd'));
  const G = await page.evaluate(() => ({W: W, HTOP: HTOP, H: H, sup: PANEL_BORDE.sup, k: cv.getBoundingClientRect().width / W}));
  const at = (X, Y) => page.evaluate(([X, Y]) => { const r = cv.getBoundingClientRect(); return {x: r.left + X / W * r.width, y: r.top + Y / CT() * r.height}; }, [X, Y]);
  const tap = async (X, Y) => { const p = await at(X, Y); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(150); };
  const tapa = (X, Y) => page.evaluate(([X, Y]) => {
    const r = cv.getBoundingClientRect(), e = document.elementFromPoint(r.left + X / W * r.width, r.top + Y / CT() * r.height);
    return e == cv ? '' : ((e && (e.id || e.tagName)) || 'nada'); }, [X, Y]);
  const ver = expr => page.evaluate(new Function('return String(' + expr + ')'));
  const disco = n => page.evaluate(new Function('return ' + n + '.slice()'));

  /* ---------- pantallas ---------- */
  const pantallas = [
    {n: 'titulo', ir: "st='title'",
      c: async () => [{n: 'SILENCIAR', forma: 'disc', r: await disco('TB.mute'), ver: 'musOn', ok: (a, b) => a !== b},
        {n: 'TOCA PARA JUGAR', forma: 'rect', rect: {x: 0, y: G.HTOP + 40, w: G.W, h: G.H - 40}, ver: 'st', ok: (a, b) => b === 'menu', todo: 1}]},
    {n: 'menu', ir: "st='menu'; menuScr='main'; menuI=0; menuUpd=function(){window.__fila=menuI}",
      c: async () => filasMenu('main')},
    {n: 'menu-opciones', ir: "st='menu'; menuScr='opts'; optFrom='main'; menuI=0; menuUpd=function(){window.__fila=menuI}",
      c: async () => filasMenu('opts')},
    {n: 'menu-controles', ir: "st='menu'; menuScr='ctrl'; menuI=0; menuUpd=window.__menuUpd0",
      c: async () => [{n: '> VOLVER', forma: 'rect', rect: {x: G.W / 2 - 32, y: G.HTOP + 150 + 122 - 8, w: 64, h: 8}, ver: 'menuScr', ok: (a, b) => b === 'main'}]},
    {n: 'pausa', ir: "st='pause'; menuScr='pause'; menuI=0; menuUpd=function(){window.__fila=menuI}",
      c: async () => (await filasMenu('pause')).concat([
        {n: 'PAUSA (reanudar)', forma: 'disc', r: await disco('TB.pause'), ver: 'st', ok: (a, b) => b === 'play'},
        {n: 'SILENCIAR', forma: 'disc', r: await disco('TB.mute'), ver: 'musOn', ok: (a, b) => a !== b}])},
    {n: 'juego', ir: "newGame(); st='play'; en=[]; eb=[]; it=[]; pl.inv=99; intro=null; lvT=0; spawnT=9999; pIdx=99; banner=null; window.__fila=-1",
      c: async () => [
        {n: 'ACCION (rizo+bomba)', forma: 'disc', r: await disco('TB.act'), ver: 'cargas', ok: (a, b) => b === '2', pre: 'pl.roll=0; pl.sup=0; cargas=3; en=[]; eb=[]; pl.inv=99; intro=null'},
        {n: 'PAUSA', forma: 'disc', r: await disco('TB.pause'), ver: 'st', ok: (a, b) => b === 'pause'},
        {n: 'SILENCIAR', forma: 'disc', r: await disco('TB.mute'), ver: 'musOn', ok: (a, b) => a !== b}]},
    {n: 'kaneda-presentacion', ir: "kdSetup(); pl.inv=99; en=[]; eb=[]",
      c: async () => [
        {n: 'ACCION (no se dibuja: no debe activar)', forma: 'disc', r: await disco('TB.act'), ver: 'cargas', ok: (a, b) => a === b, pre: 'pl.roll=0; pl.sup=0; cargas=3'},
        {n: 'PAUSA', forma: 'disc', r: await disco('TB.pause'), ver: 'st', ok: (a, b) => b === 'pause'},
        {n: 'SILENCIAR', forma: 'disc', r: await disco('TB.mute'), ver: 'musOn', ok: (a, b) => a !== b}]},
    {n: 'continuar', ir: "st='over'; contT=99; fichas=2; window.__acc=[]; continuar=function(){window.__acc.push('continuar')}; terminar=function(){window.__acc.push('terminar')}",
      c: async () => finB(['continuar', 'terminar'])},
    {n: 'puntaje-final', ir: "st='final'; finSel=0; finMsg=''; window.__acc=[]; accionFinal=function(i){window.__acc.push(i)}",
      c: async () => finB(['0', '1', '2', '3'])},
    {n: 'victoria', ir: "st='win'; finSel=0; window.__acc=[]; accionFinal=function(i){window.__acc.push(i)}",
      c: async () => finB(['0', '1', '2', '3'])},
    {n: 'kaneda-victoria', ir: "kd={hp:0,max:1,t:0,tot:0,vx:0,over:1,reason:'PRUEBA'}; st='kdwin'; finSel=0; window.__acc=[]; accionFinal=function(i){window.__acc.push(i)}",
      c: async () => finB(['0', '1', '2', '3'])},
    {n: 'kaneda-derrota', ir: "kd={hp:0,max:1,t:0,tot:0,vx:0,over:2,reason:'PRUEBA'}; st='kdlose'; finSel=0; window.__acc=[]; accionFinal=function(i){window.__acc.push(i)}",
      c: async () => finB(['0', '1', '2', '3'])},
    {n: 'ranking-tabla', ir: "st='rank'; rkSub='top'; rkVolver='menu'; rkCargando=0; rkTop=[{puesto:1,nombre:'PRUEBA',puntos:1000,kaneda:0}]; rkAviso=''",
      c: async () => [{n: 'ENTER PARA VOLVER', forma: 'rect', rect: {x: G.W / 2 - 72, y: G.HTOP + G.H - 6 - 8, w: 144, h: 8}, ver: 'st', ok: (a, b) => b === 'menu'}]},
    {n: 'ranking-nombre', ir: "st='rank'; rkSub='nombre'; rkVolver='menu'; rkInput.value='AB'; window.__acc=[]; rkAceptar=function(){window.__acc.push('aceptar')}; rkSalir=function(){window.__acc.push('cancelar')}",
      c: async () => (await page.evaluate(() => RK_BTN.map(b => ({x: b.x, y: b.y + HTOP, w: b.w, h: b.h, a: b.a})))).map(b => ({
        n: b.a === 'ok' ? 'ACEPTAR' : 'CANCELAR', forma: 'rect', rect: b, ver: 'window.__acc.join()', ok: (a, c) => c === (b.a === 'ok' ? 'aceptar' : 'cancelar')}))}
  ];

  async function filasMenu(scr) {
    const L = await page.evaluate(([scr]) => { menuScr = scr; window.__fila = -1; return items(); }, [scr]);
    const y0 = await page.evaluate(() => menuY0());
    return L.map((s, i) => ({n: s, forma: 'rect', ver: 'window.__fila', ok: (a, b) => b === String(i),
      rect: {x: G.W / 2 + 6 - s.length * 4, y: G.HTOP + y0 - 26 + G.sup + 11 + i * 20 - 8, w: s.length * 8, h: 8}}));
  }
  async function finB(esp) {
    const B = await page.evaluate(() => FINB.map(b => ({x: b.x, y: b.y, w: b.w, h: b.h, l: b.label})));
    return B.map((b, i) => ({n: b.l, forma: 'rect', rect: b, ver: 'window.__acc.join()', ok: (a, c) => c === esp[i]}));
  }

  console.log('===== ' + V.n + ' (1 logico = ' + G.k.toFixed(3) + ' px css, H=' + G.H + ') =====');
  for(const P of pantallas) {
    await page.evaluate(new Function(P.ir));
    await page.waitForTimeout(250);
    const cs = await P.c();
    for(const c of cs) {
      const pt = puntos(c);
      let dOk = 0, fOk = 0, dMal = [], fMal = [];
      const t = await tapa(pt.dentro[0][0], pt.dentro[0][1]);
      ok(!t, V.n + ' ' + P.n + ' / ' + c.n + ': el centro no esta tapado (elementFromPoint=' + (t || 'canvas') + ')');
      for(const p of pt.dentro) {
        await page.evaluate(new Function(P.ir)); await page.waitForTimeout(120);
        if(c.pre)await page.evaluate(new Function(c.pre));
        const a = await ver(c.ver);
        await tap(p[0], p[1]);
        const b = await ver(c.ver);
        if(c.ok(a, b))dOk++; else dMal.push(p.map(Math.round).join(','));
      }
      if(!c.todo)for(const p of pt.fuera) {
        await page.evaluate(new Function(P.ir)); await page.waitForTimeout(120);
        if(c.pre)await page.evaluate(new Function(c.pre));
        const a = await ver(c.ver);
        await tap(p[0], p[1]);
        const b = await ver(c.ver);
        const j = parseInt(b, 10);        // si activo otro control, vale solo si es el mas cercano al punto (margenes que se solapan)
        const cerca = !isNaN(j) && cs[j] && Math.abs(p[1] - centroY(cs[j])) <= Math.abs(p[1] - centroY(c)) + .01;
        if(b === a || c.ok(a, b) || cerca)fOk++; else fMal.push(p.map(Math.round).join(',') + '->' + b);
      }
      const bien = !dMal.length && !fMal.length;
      ok(bien, V.n + ' ' + P.n + ' / ' + c.n + ' [' + rectTxt(c) + ']: dentro ' + dOk + '/5' + (dMal.length ? ' (falla ' + dMal.join(' | ') + ')' : '') + ', fuera ' + fOk + '/2' + (fMal.length ? ' (activa ' + fMal.join(' | ') + ')' : ''));
      filas.push({vp: V.n, pantalla: P.n, control: c.n, rect: rectTxt(c), dentro: dOk + '/5', fuera: c.todo ? '-' : fOk + '/2', falla: dMal.concat(fMal).join(' | ')});
    }
  }

  /* ---------- nada tapa el canvas ---------- */
  await page.evaluate("newGame(); st='play'; en=[]; eb=[]; pl.inv=99; intro=null; lvT=0; spawnT=9999; pIdx=99");
  await page.waitForTimeout(250);
  const oculto = await page.evaluate(() => ({rkn: rkInput.hidden, rknRect: rkInput.getBoundingClientRect().width}));
  ok(oculto.rkn && !oculto.rknRect, V.n + ' el campo de nombre (#rkn) esta oculto fuera de la carga de nombre');
  const fx = await page.evaluate(() => { const e = document.getElementById('fx'); return e ? getComputedStyle(e).pointerEvents : 'sin #fx'; });
  ok(fx === 'none', V.n + ' la capa de efectos (#fx) no recibe toques (pointer-events=' + fx + ')');
  /* aviso de nueva version: se mide con el mismo CSS que usa pwa.js, contra la zona de toque de cada disco.
     Se sale de pantalla completa antes: el toque de PANTALLA COMPLETA deja #stage en la capa superior,
     por encima de cualquier hijo de body (el aviso no se ve en pantalla completa). */
  const fs1 = await page.evaluate(() => !!document.fullscreenElement);
  if(fs1) { await page.evaluate(() => document.exitFullscreen()); await page.waitForTimeout(400); }
  console.log('fullscreen antes de medir el aviso: ' + fs1 + ' -> ' + await page.evaluate(() => !!document.fullscreenElement));
  await page.evaluate(() => {
    const t = document.createElement('div');
    t.id = 'pwa-toast';
    t.innerHTML = 'NUEVA VERSION<br><b>TOCA PARA ACTUALIZAR</b>';
    document.body.appendChild(t);
  });
  const toast = await page.evaluate(() => {
    const r = document.getElementById('pwa-toast').getBoundingClientRect(), k = cv.getBoundingClientRect().width / W, cr = cv.getBoundingClientRect();
    const zona = b => { const R = Math.max(b[2] + 6, 22 / k) * k; return [cr.left + b[0] * k - R, cr.top + b[1] * k - R, cr.left + b[0] * k + R, cr.top + b[1] * k + R]; };
    const solapa = q => !(r.right < q[0] || r.left > q[2] || r.bottom < q[1] || r.top > q[3]);
    const z = {pause: zona(TB.pause), mute: zona(TB.mute), act: zona(TB.act)};
    return {t: [r.left, r.top, r.right, r.bottom].map(Math.round), z: z, pause: solapa(z.pause), mute: solapa(z.mute), act: solapa(z.act)};
  });
  if(AVISO && V.n == '375x667') await page.waitForTimeout(300).then(() => page.screenshot({path: AVISO, clip: {x: 0, y: 0, width: V.w, height: 220}}));
  await page.evaluate(() => document.getElementById('pwa-toast').remove());
  for(const b of ['pause', 'mute', 'act']) {
    ok(!toast[b], V.n + ' el aviso de nueva version no tapa la zona de ' + b + ' (aviso ' + toast.t.join(',') + ' vs zona ' + toast.z[b].map(Math.round).join(',') + ')');
  }
  await ctx.close();
}

const errores = logs.filter(l => /^\[(error|pageerror)\]/.test(l));
const txt = ['# auditoria de toques ' + URL_, '', '| viewport | pantalla | control | rect dibujado (logicos) | dentro | fuera | falla |', '|---|---|---|---|---|---|---|']
  .concat(filas.map(f => '| ' + [f.vp, f.pantalla, f.control, f.rect, f.dentro, f.fuera, f.falla || '-'].join(' | ') + ' |')).join('\n');
fs.writeFileSync(path.join(OUT, 'toques-tabla.md'), txt, 'utf8');
fs.writeFileSync(path.join(OUT, 'toques-consola.txt'), logs.join('\n'), 'utf8');
console.log(txt);
console.log('ERRORES_CONSOLA=' + errores.length + (errores.length ? '\n' + errores.join('\n') : ''));
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.slice(0, 40).join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
