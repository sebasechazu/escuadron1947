/* tools/retoques.mjs
   Retoques tras la prueba del dueno: islas con claros, esquive suave de barcos, aire del HUD superior
   y alineacion de las presentaciones. Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5077
     node tools/retoques.mjs --url=http://localhost:5077/ --out=docs/img
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5077/';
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
const semilla = () => {
  window.__rs = 1;
  Math.random = () => {
    let t = window.__rs += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
const congelar = () => { window.requestAnimationFrame = () => 0; };

const browser = await chromium.launch();
const nuevo = async (query = '', vw = 390, vh = 844, dpr = 3) => {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
  await ctx.addInitScript(semilla);
  await ctx.addInitScript(congelar);
  const page = await ctx.newPage();
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  await page.goto(URL_ + query, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });
  return { ctx, page };
};
/* pagina con scenery.js revertido (islas sin claros) para el antes/despues */
const paginaAntes = async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(semilla);
  await ctx.addInitScript(congelar);
  const page = await ctx.newPage();
  page.on('pageerror', e => logs.push('[antes pageerror] ' + (e && e.message)));
  await page.route('**/*', async route => {
    const rel = new URL(route.request().url()).pathname.replace(/^\//, '');
    if (rel == 'js/scenery.js') {
      let src = fs.readFileSync('public/js/scenery.js', 'utf8');
      const linea = "    if(claro(i, j) > .5)return BAY[j&3][i&3]/16 < .5 ? PA: PB;              // claro de pasto con dither\n";
      if (!src.includes(linea)) throw new Error('no se pudo revertir el claro');
      return route.fulfill({ contentType: 'text/javascript', body: src.replace(linea, '') });
    }
    return route.continue();
  });
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });
  return { ctx, page };
};

/* ================= 1. ISLAS: % de dosel sobre el interior ================= */
console.log('===== 1. ISLAS SUELTAS: dosel sobre el interior =====');
const MEDIR_ISLAS = () => {
  const RGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const out = [];
  for (const L of [0, 2, 3]) {
    startLevel(L);
    const G = (L == 2 ? ['#6b7a3a', '#9aaa52', '#3e4c22'] : L == 3 ? ['#24403a', '#3e6656', '#122420'] : ['#3f8a3a', '#72c252', '#245a2a']).map(RGB);
    const dosel = [G[0], G[1], G[2], mixc(G[1], [255, 255, 255], .18)].map(c => c.map(Math.round));
    const pasto = [mixc(G[1], [255, 255, 255], .12), mixc(G[1], [255, 255, 255], .03)].map(c => c.map(Math.round));
    const palma = [[140, 204, 82], [36, 90, 30], [106, 74, 42]];
    const cerca = (c, l) => l.some(q => Math.abs(c[0] - q[0]) <= 2 && Math.abs(c[1] - q[1]) <= 2 && Math.abs(c[2] - q[2]) <= 2);
    for (const c of ISL) {
      const d = c.hd.getContext('2d').getImageData(0, 0, c.hd.width, c.hd.height).data;
      let nDosel = 0, nPasto = 0, nPalma = 0;
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
        const k = (j * 2 * c.hd.width + i * 2) * 4, px = [d[k], d[k + 1], d[k + 2]];
        if (cerca(px, dosel)) nDosel++; else if (cerca(px, pasto)) nPasto++; else if (cerca(px, palma)) nPalma++;
      }
      const interior = nDosel + nPasto + nPalma;
      out.push({ nivel: L + 1, w: c.width, h: c.height, dosel: nDosel, pasto: nPasto, palma: nPalma, pct: interior ? +(nDosel / interior * 100).toFixed(1) : 0 });
    }
  }
  return out;
};
const { ctx: cI, page: pI } = await nuevo();
const islasDespues = await pI.evaluate(MEDIR_ISLAS);
const { ctx: cA, page: pA } = await paginaAntes();
const islasAntes = await pA.evaluate(MEDIR_ISLAS);
const prom = a => +(a.reduce((s, o) => s + o.pct, 0) / a.length).toFixed(1);
for (const L of [1, 3, 4]) {
  const a = islasAntes.filter(o => o.nivel == L), b = islasDespues.filter(o => o.nivel == L);
  console.log('   N' + L + ': antes ' + a.map(o => o.pct + '%').join(' ') + ' (promedio ' + prom(a) + '%) | despues ' + b.map(o => o.pct + '%').join(' ') + ' (promedio ' + prom(b) + '%) | claros=' + b.map(o => o.pasto).join('/'));
  ok(prom(a) > 90, 'N' + L + ': antes el interior era todo dosel', prom(a) + ' %');
  ok(prom(b) > 35 && prom(b) < 65, 'N' + L + ': el dosel ocupa ~la mitad del interior', prom(b) + ' %');
}
/* captura antes/despues en recuadros (390x844 DPR 3) */
const MONT = async () => {
  const filas = [];
  for (const L of [0, 2, 3]) { startLevel(L); filas.push(ISL.slice(0, 2).map(c => c.hd.toDataURL())); }
  return filas;
};
const montA = await pA.evaluate(MONT), montD = await pI.evaluate(MONT);
await pI.evaluate(async ([a, d]) => {
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
  const c = document.createElement('canvas');
  c.id = 'montaje';
  c.width = 390 * 3; c.height = 844 * 3;
  c.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:844px;z-index:99';
  document.body.appendChild(c);
  const g = c.getContext('2d');
  g.fillStyle = '#12203a'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = false;
  g.font = '20px monospace'; g.textAlign = 'center';
  const cw = c.width / 2, ch = c.height / 3;
  for (let f = 0; f < 3; f++) {
    for (let col = 0; col < 2; col++) {
      const src = col ? d : a, X = col * cw, Y = f * ch;
      g.fillStyle = col ? '#0d2a22' : '#2a1418'; g.fillRect(X + 6, Y + 6, cw - 12, ch - 12);
      g.fillStyle = '#feae34'; g.fillText('N' + [1, 3, 4][f] + (col ? ' DESPUES' : ' ANTES'), X + cw / 2, Y + 34);
      let yy = Y + 50;
      for (const u of src[f]) {
        const im = await load(u), k = Math.min((cw - 40) / im.width, (ch - 90) / 2 / im.height, 3);
        g.drawImage(im, X + (cw - im.width * k) / 2, yy, im.width * k, im.height * k);
        yy += im.height * k + 12;
      }
    }
  }
}, [montA, montD]);
await pI.waitForTimeout(200);
await pI.locator('#montaje').screenshot({ path: path.join(OUT, 'retoque-islas.png') });
console.log('   docs/img/retoque-islas.png');
await cA.close(); await cI.close();

/* ================= 2. BARCOS: esquive suave ================= */
console.log('\n===== 2. BARCOS: esquive suave (60 s simulados por nivel) =====');
const { ctx: cB, page: pB } = await nuevo();
for (const L of [0, 1, 2, 3, 4]) {
  const r = await pB.evaluate((L) => {
    const oUpd = window.update, oSeaX = window.seaX;
    window.update = () => {};
    let desc = 0, pedidos = 0;
    window.seaX = function (...a) { pedidos++; const v = oSeaX.apply(this, a); if (v < 0) desc++; return v; };
    startLevel(L); st = 'play'; banner = null; intro = null;
    en = []; eb = []; pb = []; it = []; fx = []; boss = null;
    spawnT = 0; lvT = 0; freeze = 0; pIdx = 9; shake = 0; pw = 1;
    pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
    lives = 9;
    let n = 0;
    const oAdd = window.add;
    window.add = function (...a) { const e = oAdd.apply(this, a); e.id = ++n; return e; };
    const prev = {}, maxD = { ax: 0, x: 0 }, sobre = [], goneTierra = [];
    let barcos = 0;
    for (let f = 0; f < 3600; f++) {
      oUpd(1 / 60);
      for (const e of en) {
        if (!e.D.ground || e.type == 'aa') continue;
        const p = prev[e.id] || (prev[e.id] = { ax: e.ax || 0, x: e.x, gone: 0, n: 0 });
        if (e.t >= 0 && !e.gone && p.n++ > 0) {      // el primer cuadro es la entrada (x salta de -99 al carril)
          maxD.ax = Math.max(maxD.ax, Math.abs((e.ax || 0) - p.ax));
          maxD.x = Math.max(maxD.x, Math.abs(e.x - p.x));
        }
        if (e.gone && !p.gone && e.y > -20 && e.y < H + 20) goneTierra.push({ tipo: e.type, x: +e.x.toFixed(1), y: +e.y.toFixed(1), f });
        p.ax = e.ax || 0; p.x = e.x; p.gone = e.gone || 0;
        if (e.t >= 0 && !e.gone && e.hp > 0 && e.y > 0 && e.y < H) {
          const m = e.spr.m;
          for (let j = 0; j < m.h; j += 3) for (let i = 0; i < m.w; i += 3) {
            if (!m.b[j * m.w + i]) continue;
            if (landAt(e.x + i + .5 - m.hw, e.y + j + .5 - m.hh)) { sobre.push({ tipo: e.type, x: +e.x.toFixed(1), y: +e.y.toFixed(1), f }); j = m.h; break; }
          }
        }
      }
    }
    window.add = oAdd; window.seaX = oSeaX; window.update = oUpd;
    return { nivel: L + 1, maxAx: +maxD.ax.toFixed(3), maxX: +maxD.x.toFixed(3), sobre: sobre.length, ejSobre: sobre.slice(0, 3),
      pedidos, desc, gone: goneTierra.length, ejGone: goneTierra.slice(0, 3), barcos: n };
  }, L);
  console.log('   N' + r.nivel + ': ' + JSON.stringify(r));
  ok(r.maxAx <= 1, 'N' + r.nivel + ': el esquive nunca mueve mas de 1 logico por cuadro', 'max |dx| esquive=' + r.maxAx + ' (x total=' + r.maxX + ')');
  ok(r.sobre === 0, 'N' + r.nivel + ': 0 cascos sobre tierra en 60 s', r.sobre + ' casos');
}
await cB.close();

/* ================= 3. HUD SUPERIOR: aire texto-marco ================= */
console.log('\n===== 3. HUD SUPERIOR: aire real (tinta) contra el marco =====');
const MEDIR_HUD = (conJefe) => {
  const o = window.tx, rec = [];
  window.tx = function (...a) { if (a[2] < HTOP) rec.push(a); };
  if (conJefe) { boss = makeBoss(LV[lvl].boss); boss.on = 1; boss.y = boss.ty; boss.phT = 1; boss.phLabel = 'FASE 4'; boss.ph = 1; }
  else boss = null;
  render();
  window.tx = o;
  const g = cv.getContext('2d'), w = cv.width, h = Math.round(HTOP * QS);
  const base = g.getImageData(0, 0, w, h);
  const P = HUDP.sup, out = [];
  for (const a of rec) {
    g.putImageData(base, 0, 0);
    o(...a);
    const d = g.getImageData(0, 0, w, h).data, b = base.data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4;
      if (d[k] !== b[k] || d[k + 1] !== b[k + 1] || d[k + 2] !== b[k + 2]) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    }
    if (x1 < 0) { out.push({ s: a[0], tinta: null }); continue; }
    const r = { s: a[0], x0: x0 / QS, x1: (x1 + 1) / QS, y0: y0 / QS, y1: (y1 + 1) / QS };
    const p = P.pozos.find(q => r.x0 >= q[0] - 1 && r.x1 <= q[1] + 1);
    r.pozo = p ? p.join('-') : 'NINGUNO';
    r.aire = p ? { izq: +(r.x0 - p[0]).toFixed(2), der: +(p[1] - r.x1).toFixed(2), arr: +(r.y0 - P.y0).toFixed(2), aba: +(P.y1 - r.y1).toFixed(2) } : null;
    if (conJefe) r.aireBarra = +(24 - r.y1).toFixed(2);   // la barra del jefe arranca en y=24
    out.push(r);
  }
  return out;
};
const minAire = rs => {
  const m = { izq: 99, der: 99, arr: 99, aba: 99, barra: 99 };
  for (const r of rs) if (r.aire) { for (const k of ['izq', 'der', 'arr', 'aba']) m[k] = Math.min(m[k], r.aire[k]); if (r.aireBarra != null) m.barra = Math.min(m.barra, r.aireBarra); }
  return m;
};
for (const [vw, vh] of [[375, 667], [390, 844], [411, 914]]) {
  const { ctx, page } = await nuevo('', vw, vh, 3);
  const res = {};
  for (const [tag, L, jefe] of [['nivel', 1, false], ['jefe', 0, true]]) {
    await page.evaluate(([L, jefe]) => {
      startLevel(L); st = 'play'; banner = null; intro = null; en = []; eb = []; pb = []; it = []; fx = [];
      pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
      lives = 4; pw = 3; cargas = 2; lvScore = 12345; score = 987654; hi = 1234567; fichas = 3;
    }, [L, jefe]);
    const rs = await page.evaluate(MEDIR_HUD, jefe);
    res[tag] = rs;
    const m = minAire(rs), todos = Object.values(m).filter(v => v < 99);
    console.log('   ' + vw + 'x' + vh + ' ' + tag + ': minimos ' + JSON.stringify(m) + ' | ' + rs.map(r => r.s + (r.aire ? '' : '(sin pozo)')).join(' / '));
    ok(todos.every(v => v >= 2), vw + 'x' + vh + ' ' + tag + ': aire texto-marco >= 2 logicos', 'min=' + Math.min(...todos).toFixed(2));
    ok(rs.every(r => r.pozo != 'NINGUNO'), vw + 'x' + vh + ' ' + tag + ': cada texto dentro de su pozo (sin pisar divisores)', rs.filter(r => r.pozo == 'NINGUNO').map(r => r.s).join(','));
    const sol = [];
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j];
      if (a.tinta === null || b.tinta === null) continue;
      if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) sol.push(a.s + ' x ' + b.s);
    }
    ok(sol.length === 0, vw + 'x' + vh + ' ' + tag + ': los textos no se pisan entre si', sol.join(','));
    if ((vw == 411 && tag == 'jefe') || (vw == 375 && tag == 'jefe')) {
      await page.evaluate(() => { window.requestAnimationFrame = () => 0; render(); });
      await page.waitForTimeout(150);
      await page.locator('#g').screenshot({ path: path.join(OUT, 'retoque-hud-' + vw + '.png') });
      console.log('   docs/img/retoque-hud-' + vw + '.png');
    }
  }
  await ctx.close();
}

/* ================= 4. PRESENTACIONES: aire e interlineado ================= */
console.log('\n===== 4. PRESENTACIONES: aire contra el marco e interlineado =====');
const MEDIR_INTRO = (k) => {
  const o = window.tx, oP = window.panelArte, oD = window.drawIntro, rec = [], pan = [];
  window.drawIntro = function (...a) { window.__enIntro = true; const r = oD.apply(this, a); window.__enIntro = false; return r; };
  window.tx = function (...a) { if (window.__enIntro) rec.push({ a, f: x.getTransform().f / QS }); };
  window.panelArte = function (X, Y, w, h) { pan.push({ X, Y: Y + x.getTransform().f / QS, w, h }); oP(X, Y, w, h); };
  const sec = k == 'kaneda';
  intro = { k, ph: 'show', t: sec ? 5.9 : 3.9, fast: 0 };
  st = 'play'; boss = null; banner = null;
  render();
  window.tx = o; window.panelArte = oP;
  const g = cv.getContext('2d'), w = cv.width, h = cv.height;
  const base = g.getImageData(0, 0, w, h), B = PANEL_BORDE;
  const caja = pan[0] || { X: 0, Y: HTOP, w: W, h: H };   // la presentacion secreta no tiene panel: el marco es la pantalla
  const out = [];
  for (const { a, f } of rec) {
    g.putImageData(base, 0, 0);
    x.setTransform(QS, 0, 0, QS, 0, f * QS);          // la misma transformada con la que se dibujo
    o(...a);
    const d = g.getImageData(0, 0, w, h).data, b = base.data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k2 = (j * w + i) * 4;
      if (d[k2] !== b[k2] || d[k2 + 1] !== b[k2 + 1] || d[k2 + 2] !== b[k2 + 2]) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    }
    if (x1 < 0) continue;
    const L = v => v / QS;
    const sz = a[4] || 8, al = a[5] || 'center';
    x.font = sz + 'px "Press Start 2P",monospace';
    const aw = x.measureText(a[0]).width, av = al == 'center' ? a[1] : al == 'right' ? a[1] - aw / 2 : a[1] + aw / 2;
    out.push({ s: a[0], x0: L(x0), x1: L(x1 + 1), y0: L(y0), y1: L(y1 + 1), sz, avance: +av.toFixed(2) });
  }
  g.putImageData(base, 0, 0);
  const marco = caja ? { x0: caja.X + B.izq, x1: caja.X + caja.w - B.der, y0: caja.Y + B.sup, y1: caja.Y + caja.h - B.inf } : { x0: 0, x1: W, y0: 0, y1: CT() };
  for (const r of out) {
    r.aire = { izq: +(r.x0 - marco.x0).toFixed(2), der: +(marco.x1 - r.x1).toFixed(2), arr: +(r.y0 - marco.y0).toFixed(2), aba: +(marco.y1 - r.y1).toFixed(2) };
    r.centro = r.avance;
  }
  return { marco, textos: out, panel: caja, W, H, kanW: KAN_W, port: sec ? secretLayout() : null, f: rec.length ? rec[0].f : 0 };
};
const { ctx: cN, page: pN } = await nuevo();
for (const k of ['b1', 'b2', 'b3', 'b4', 'b5', 'kaneda']) {
  const r = await pN.evaluate(MEDIR_INTRO, k);
  const t = r.textos, min = Math.min(...t.flatMap(x => Object.values(x.aire)));
  const filas = t.map(x => x.s + ' aire=' + JSON.stringify(x.aire) + ' centro=' + x.centro).join(' | ');
  console.log('   ' + k + ': marco ' + JSON.stringify(r.marco) + '\n      ' + filas);
  ok(min >= 4, k + ': aire >= 4 logicos contra el marco', 'min=' + min.toFixed(2));
  if (k != 'kaneda') {
    const c = r.marco, mitad = (c.x0 + c.x1) / 2;
    const desc = t.slice(2);
    ok(desc.every(x => Math.abs(x.centro - mitad) <= 1), k + ': lineas de descripcion centradas en el panel', desc.map(x => x.centro).join(','));
    const d = desc.map((x, i) => i ? +(x.y0 - desc[i - 1].y0).toFixed(2) : 0).slice(1);
    ok(d.every(v => Math.abs(v - d[0]) < .01), k + ': interlineado parejo en la descripcion', 'pasos=' + d.join(','));
    const izq = r.marco.x0 + 4 + 56 + 4, der = r.marco.x1;   // espacio a la derecha del retrato (4 px de aire a cada lado)
    const tit = t.slice(0, 2).map(x => x.centro);
    ok(tit.every(v => Math.abs(v - (izq + der) / 2) <= 1), k + ': titulo y nombre centrados en su espacio', tit.join(',') + ' vs ' + ((izq + der) / 2).toFixed(1));
  } else {
    const L = r.port, pt = L.portY + r.f, d = [+(pt - t[0].y1).toFixed(2), +(t[1].y0 - (pt + r.kanW)).toFixed(2), +(t[2].y0 - t[1].y1).toFixed(2)];
    ok(d.every(v => v >= 4), 'kaneda: nada pegado al retrato ni entre lineas', 'huecos=' + d.join(','));
    ok(d.every(v => Math.abs(v - d[0]) < .01), 'kaneda: interlineado parejo', 'huecos=' + d.join(','));
    ok(t.every(x => Math.abs(x.centro - r.W / 2) <= 1), 'kaneda: textos centrados', t.map(x => x.centro).join(','));
  }
}
/* captura con 3 presentaciones */
const caps = [];
for (const k of ['b1', 'b3', 'kaneda']) {
  await pN.evaluate((k) => { intro = { k, ph: 'show', t: k == 'kaneda' ? 5.9 : 3.9, fast: 0 }; st = 'play'; boss = null; banner = null; render(); }, k);
  await pN.waitForTimeout(120);
  caps.push((await pN.locator('#g').screenshot()).toString('base64'));
}
const hoja = await pN.evaluate(async (cuadros) => {
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + u; });
  const ims = [];
  for (const c of cuadros) ims.push(await load(c));
  const c = document.createElement('canvas');
  c.width = ims[0].width; c.height = ims[0].height;
  const g = c.getContext('2d');
  g.drawImage(ims[0], 0, 0);
  const alto = Math.round(ims[0].height * .34);
  for (let i = 1; i < ims.length; i++) g.drawImage(ims[i], 0, alto * (i - 1), ims[i].width, alto, 0, alto * (i - 1), ims[i].width, alto);
  return c.toDataURL('image/png');
}, caps);
fs.writeFileSync(path.join(OUT, 'retoque-intro.png'), Buffer.from(hoja.split(',')[1], 'base64'));
console.log('   docs/img/retoque-intro.png');
await cN.close();

/* ================= 5. CASAS DE LA COSTA (N3) ================= */
console.log('\n===== 5. COSTA: casas en un claro al costado del camino =====');
const { ctx: cC, page: pC } = await nuevo();
const casas = await pC.evaluate(() => {
  startLevel(2);
  const LG = ['#2f4a22', '#4a6a2c', '#6a8f3c'].map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const cerca = (c, l) => l.some(q => Math.abs(c[0] - q[0]) <= 2 && Math.abs(c[1] - q[1]) <= 2 && Math.abs(c[2] - q[2]) <= 2);
  const c = COAST, d = c.hd.getContext('2d').getImageData(0, 0, c.hd.width, c.hd.height).data, W2 = c.hd.width, out = [];
  for (const o of c.cosas) {
    let camino = 0, arena = 0, agua = 0, copa = 0;
    for (let j = o.r - 3; j < o.r + o.h + 3; j++) for (let i = o.x - 3; i < o.x + o.w + 3; i++) {
      const dx = Math.max(Math.abs(i + .5 - o.x - o.w / 2) - o.w / 2, 0), dy = Math.max(Math.abs(j + .5 - o.r - o.h / 2) - o.h / 2, 0);
      const enCasa = i >= o.x && i < o.x + o.w && j >= o.r && j < o.r + o.h;
      const s = shoreF(j), rd = s * .42 + 6 * Math.sin(j * Math.PI * 2 / CH * 4);
      if (enCasa) {
        if (Math.abs(i - rd - 2.5) < 2.5) camino++;
        if (i > s - 7 && i <= s) arena++;
        if (i > s) agua++;
      }
      const k = (j * 2 * W2 + i * 2) * 4;
      if (dx * dx + dy * dy <= 9 && cerca([d[k], d[k + 1], d[k + 2]], LG)) copa++;
    }
    out.push({ x: o.x, y: o.r, w: o.w, h: o.h, fuego: o.fuego, lado: o.lado, camino, arena, agua, copa });
  }
  return { n: c.cosas.length, casas: out.filter(o => !o.fuego).length, fuegos: out.filter(o => o.fuego).length, out };
});
const suma = k => casas.out.reduce((s, o) => s + o[k], 0);
console.log('   ' + JSON.stringify(casas.out));
ok(casas.n === 14, 'N3: 14 casas/focos en la costa', 'casas=' + casas.casas + ' focos=' + casas.fuegos);
ok(suma('camino') === 0 && suma('arena') === 0 && suma('agua') === 0, 'N3: 0 px de casa sobre el camino, la arena o el agua', 'camino=' + suma('camino') + ' arena=' + suma('arena') + ' agua=' + suma('agua'));
ok(suma('copa') === 0, 'N3: 0 px de copa dentro del claro de cada casa', 'copa=' + suma('copa'));
ok(casas.out.filter(o => o.lado < 0).length > 0 && casas.out.filter(o => o.lado > 0).length > 0, 'N3: hay casas de los dos lados del camino', 'izq=' + casas.out.filter(o => o.lado < 0).length + ' der=' + casas.out.filter(o => o.lado > 0).length);
/* captura antes/despues en 2 recuadros (390x844 DPR 3) */
const paginaCasasAntes = async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(semilla);
  await ctx.addInitScript(congelar);
  const page = await ctx.newPage();
  page.on('pageerror', e => logs.push('[antes pageerror] ' + (e && e.message)));
  await page.route('**/*', async route => {
    const rel = new URL(route.request().url()).pathname.replace(/^\//, '');
    if (rel == 'js/scenery.js') {
      let src = fs.readFileSync('public/js/scenery.js', 'utf8');
      const viejo = [
        '  g => {',
        '    for(let k = 0;k<14;k++) {',
        '      const r = 30+rr()*570|0, s = sh[r], X = 8+rr()*Math.max(8, s-36)|0;',
        '      if(rr()<.55) {',
        "        g.fillStyle = 'rgba(0,0,0,.35)';",
        '        g.fillRect(X+2, r+2, 11, 9);',
        "        g.fillStyle = '#14101e';",
        '        g.fillRect(X-.5, r-.5, 12, 10);',
        "        g.fillStyle = '#9a9aa4';",
        '        g.fillRect(X, r, 11, 9);',
        "        g.fillStyle = '#a2382e';",
        '        g.fillRect(X, r, 11, 4.5);',
        "        g.fillStyle = '#d86a5a';",
        '        g.fillRect(X, r, 11, 1);',
        "        g.fillStyle = '#6a2620';",
        '        g.fillRect(X, r+4, 11, .5);',
        "        g.fillStyle = '#3a3a48';",
        '        g.fillRect(X+2, r+6, 2, 2);',
        '        g.fillRect(X+7, r+6, 2, 2)} else {',
        "        g.fillStyle = 'rgba(20,16,30,.6)';",
        '        g.fillRect(X-1, r-1, 14, 11);',
        '        for(let z = 0;z<40;z++) {',
        "          g.fillStyle = ['#fff3a0', '#feae34', '#f77622', '#e43b44', '#2a2028', '#2a2028'][rr()*6|0];",
        '          g.fillRect(X+rr()*12, r+rr()*9, 1+rr(), 1+rr())}',
        '      }',
        '    }',
        '  }',
        ''].join('\n');
      const a = src.indexOf('    for(const c of cosas) {'), b = src.indexOf('    const dd = dosel(i, j, 16, 77, 40);');
      const c = src.indexOf('  /* casas y focos de fuego'), d = src.indexOf('  const o = bmp(W, CH, (i, j) => {');
      const e = src.indexOf('  g => {'), f = src.indexOf('  );\n  o.sh = sh;');
      if (a < 0 || b < 0 || c < 0 || d < 0 || e < 0 || f < 0) throw new Error('no se pudo revertir la costa');
      src = src.slice(0, a) + src.slice(b);                                       // sin claros ni senderitos
      src = src.slice(0, src.indexOf('  /* casas y focos de fuego')) + src.slice(src.indexOf('  const o = bmp(W, CH, (i, j) => {'));   // sin la lista de casas
      src = src.slice(0, src.indexOf('  g => {')) + viejo + src.slice(src.indexOf('  );\n  o.sh = sh;'));
      src = src.replace('  o.sh = sh;\n  o.cosas = cosas;', '  o.sh = sh;');
      return route.fulfill({ contentType: 'text/javascript', body: src });
    }
    return route.continue();
  });
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof listo !== 'undefined' && listo === true, null, { timeout: 15000, polling: 100 });
  return { ctx, page };
};
const { ctx: cV, page: pV } = await paginaCasasAntes();
const COSTA = () => { startLevel(2); st = 'play'; banner = null; intro = null; en = []; eb = []; pb = []; it = []; fx = []; boss = null; cl = []; spawnT = 9999; lvT = 0; pIdx = 9; shake = 0; T = 10; scroll = 120; render(); };
await pC.evaluate(COSTA); await pV.evaluate(COSTA);
await pC.waitForTimeout(200); await pV.waitForTimeout(200);
const capA = (await pV.locator('#g').screenshot()).toString('base64'), capD = (await pC.locator('#g').screenshot()).toString('base64');
const hojaCosta = await pC.evaluate(async ([a, d]) => {
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + u; });
  const A = await load(a), D = await load(d), c = document.createElement('canvas');
  c.id = 'montaje';
  c.width = A.width * 2; c.height = A.height;
  c.style.cssText = 'position:fixed;left:0;top:0;width:780px;height:844px;z-index:99';
  document.body.appendChild(c);
  const g = c.getContext('2d');
  g.fillStyle = '#12203a'; g.fillRect(0, 0, c.width, c.height);
  g.font = '28px monospace'; g.textAlign = 'center';
  g.drawImage(A, 0, 0); g.drawImage(D, A.width, 0);
  g.fillStyle = '#feae34'; g.fillText('ANTES', A.width / 2, 40); g.fillText('DESPUES', A.width * 1.5, 40);
  return c.toDataURL('image/png');
}, [capA, capD]);
fs.writeFileSync(path.join(OUT, 'retoque2-costa.png'), Buffer.from(hojaCosta.split(',')[1], 'base64'));
console.log('   docs/img/retoque2-costa.png');
await cV.close(); await cC.close();

/* ================= 6. JEFE SOBRE TIERRA: #fx nunca encima ================= */
console.log('\n===== 6. JEFE sobre isla/costa con EFECTOS ALTOS: nada de #fx encima del sprite, reflejo solo sobre agua =====');
const { ctx: cJ, page: pJ } = await nuevo('?fx=altos');
await pJ.waitForFunction(() => typeof FXC !== 'undefined' && FXC.on === true, null, { timeout: 20000, polling: 100 });
const MEDIR_JEFE = ([k, costa]) => {
  kdExit(); startLevel(costa ? 2 : 0); st = 'play'; banner = null; intro = null; tally = null;
  en = []; eb = []; pb = []; it = []; fx = []; cl = []; boss = null;
  spawnT = 9999; lvT = 0; pIdx = 9; shake = 0; T = 10; scroll = 200; fdt = 1 / 60;
  pl = { x: W / 2, y: H - 40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0, flash: 0 };
  boss = makeBoss(k); boss.on = 1; boss.hp = boss.max;
  if (costa) { boss.y = 120; boss.x = Math.round(shoreAt(boss.y + 26) - 40); }   // la sombra (x+18, y+26) cae 22 px adentro de la orilla: sobre tierra
  else { const o = gr.find(q => q.c.land) || gr[0]; o.x = 24; o.y = 200; boss.x = o.x + o.c.width / 2 - 18; boss.y = o.y + o.c.height / 2 - 26; }   // idem: la sombra cae en el centro de la isla
  const b = boss, c = document.getElementById('fx'), t = document.createElement('canvas');
  t.width = c.width; t.height = c.height;
  const g = t.getContext('2d'), leer = () => { g.clearRect(0, 0, t.width, t.height); g.drawImage(c, 0, 0); return g.getImageData(0, 0, t.width, t.height).data; };
  const x0 = Math.floor(b.x - b.w / 2), y0 = Math.floor(b.y - b.h / 2), x1 = Math.ceil(b.x + b.w / 2), y1 = Math.ceil(b.y + b.h / 2);
  const interior = (i, j) => landAt(i, j) && landAt(i - 3, j) && landAt(i + 3, j) && landAt(i, j - 3) && landAt(i, j + 3);   // tierra a mas de 3 px del borde: la espuma vive en el borde
  FXC.base.visible = FXC.add.visible = false;                    // solo la capa de agua y brillos: lo que va por debajo del jefe
  render(); fxDraw();
  const agua = leer();
  b.sea = 1; render(); fxDraw();                                 // la misma capa sin el jefe: la espuma de islas y costa queda igual, el reflejo no se dibuja
  const sinReflejo = leer();
  b.sea = 0;
  FXC.base.visible = FXC.add.visible = true;
  render(); fxDraw();
  const todo = leer();
  /* reflejoTierra: solo lo que el reflejo del jefe agrega a la capa de agua (diferencia con y sin jefe), no toda la capa */
  let enJefe = 0, reflejoTierra = 0, enJefeTotal = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const px = Math.round(i * QS), py = Math.round((j + HTOP) * QS);
    if (px >= t.width || py >= t.height) continue;
    const q = (py * t.width + px) * 4;
    if (agua[q + 3]) {
      if (i >= x0 && i < x1 && j >= y0 && j < y1) enJefe++;
      if (!sinReflejo[q + 3] && interior(i, j)) reflejoTierra++;
    }
    if (todo[q + 3] && i >= x0 && i < x1 && j >= y0 && j < y1) enJefeTotal++;
  }
  const sombraTierra = landAt(Math.round(b.x + 18), Math.round(b.y + 26)) ? 1 : 0;   // la sombra del jefe (canvas 2D) cae sobre la tierra, desplazada
  return { jefe: k, costa, w: b.w, h: b.h, x: +b.x.toFixed(1), y: +b.y.toFixed(1), enJefe, reflejoTierra, enJefeTotal, sombraTierra };
};
const capsJ = [];
for (const costa of [false, true]) for (const k of ['b1', 'b2', 'b3', 'b4', 'b5']) {
  const r = await pJ.evaluate(MEDIR_JEFE, [k, costa]);
  const don = k + (costa ? ' (costa)' : ' (isla)');
  console.log('   ' + JSON.stringify(r));
  ok(r.enJefe === 0 && r.enJefeTotal === 0, don + ': 0 px de #fx dentro del sprite del jefe', 'agua=' + r.enJefe + ' capa completa=' + r.enJefeTotal);
  ok(r.reflejoTierra === 0, don + ': 0 px de reflejo sobre tierra', 'reflejoTierra=' + r.reflejoTierra);
  ok(r.sombraTierra === 1, don + ': la sombra del jefe cae sobre la tierra', 'sombraTierra=' + r.sombraTierra);
  await pJ.waitForTimeout(150);
  capsJ.push((await pJ.locator('#g').screenshot()).toString('base64'));
}
const hojaJefe = await pJ.evaluate(async (cuadros) => {
  const load = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + u; });
  const ims = [];
  for (const u of cuadros) ims.push(await load(u));
  const c = document.createElement('canvas'), k = .5, w = Math.round(ims[0].width * k), h = Math.round(ims[0].height * k);
  c.id = 'montaje';
  c.width = w * 5; c.height = h * 2 + 40;
  c.style.cssText = 'position:fixed;left:0;top:0;width:' + (w * 5 / 3) + 'px;z-index:99';
  document.body.appendChild(c);
  const g = c.getContext('2d');
  g.fillStyle = '#12203a'; g.fillRect(0, 0, c.width, c.height);
  g.font = '22px monospace'; g.textAlign = 'center';
  for (let i = 0; i < ims.length; i++) {
    const X = (i % 5) * w, Y = 40 + Math.floor(i / 5) * h;
    g.drawImage(ims[i], X, Y, w, h);
    g.fillStyle = '#feae34'; g.fillText(['b1', 'b2', 'b3', 'b4', 'b5'][i % 5] + (i < 5 ? ' isla' : ' costa'), X + w / 2, 28);
  }
  return c.toDataURL('image/png');
}, capsJ);
fs.writeFileSync(path.join(OUT, 'retoque2-jefe.png'), Buffer.from(hojaJefe.split(',')[1], 'base64'));
console.log('   docs/img/retoque2-jefe.png');
await cJ.close();

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
ok(errores.length === 0, 'sin errores de consola');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length ? 1 : 0);
