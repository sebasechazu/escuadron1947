/* tools/verificar.mjs
   Verificacion de balance (simulacion), spawns de barcos sobre tierra, audio y capturas.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/verificar.mjs --url=http://localhost:5055/ --out=docs/img [--solo=balance|spawn|audio|capturas|todo]
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5055/';
const OUT = args.out || 'docs/img';
const SOLO = args.solo || 'todo';
const want = s => SOLO == 'todo' || SOLO == s;

const logs = [];
const md = rows => {
  let s = '| ' + rows[0].join(' | ') + ' |\n|' + rows[0].map(() => '---').join('|') + '|\n';
  for (const r of rows.slice(1)) s += '| ' + r.join(' | ') + ' |\n';
  return s;
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await ctx.addInitScript(() => {                     // RNG con semilla: simulaciones reproducibles
  window.__rs = 1;
  Math.random = () => {
    let t = window.__rs += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296};
});
await page.goto(URL_, { waitUntil: 'load' });
await page.waitForTimeout(900);

/* ---------- 1. balance ---------- */
if (want('balance')) {
  const bal = await page.evaluate(() => {
    const CNT = {down:4, swoop:5, loop:4, side:5, red:5, heavy:1, boat:2.5, ship:1.5, carrier:1, aa:2};
    const medir = (lvl, p) => {
      const od = PATHS.down;
      PATHS.down = e => { e.x = e.sx; e.y = 60; };
      startLevel(lvl); st = 'play'; en = []; eb = []; pb = []; it = []; fx = []; boss = null;
      freeze = 0; intro = null; lvT = 0; spawnT = 9999;
      pw = p; pl.dead = 0; pl.inv = 1e9; pl.x = W/2; pl.y = H-40; pl.cool = 0; pl.roll = 0; pl.sup = 0;
      const fila = [];
      for (const X of [16, 44, 72, 100, 156, 184, 212, 240]) { const e = add('zero', 'down', {sx: X, sp: 0}); e.hp = 1e9; e.sh = 1e9; fila.push(e); }
      const hv = add('heavy', 'down', {sx: W/2, sp: 0});
      hv.hp = 1e9; hv.sh = 1e9;
      const f0 = fire; let shots = 0;
      fire = function() { shots++; return f0.apply(this, arguments); };
      K.KeyZ = 1;
      const steps = 600;
      for (let i = 0; i < steps; i++) update(1/60);
      fire = f0; K.KeyZ = 0; PATHS.down = od;
      const dH = 1e9 - hv.hp;
      const dF = fila.reduce((a, e) => a + (1e9 - e.hp), 0);
      return {dps: (dH + dF)/10, dpsFila: dF/10, dpsHeavy: dH/10, shots};
    };
    const hpDe = (lvl, t) => { const e = add(t, 'down', {sx: -999}); const h = e.hp; en = []; return h; };
    const niveles = [];
    for (let L = 0; L < 5; L++) {
      startLevel(L);
      const cap = pcap();
      const w = LV[L].w; let tot = 0;
      for (const k in w) tot += w[k];
      let per = 0;
      for (const k in w) per += w[k]/tot*(CNT[k] || 1);
      const intervalo = Math.max(.8, 1.9 - L*.28);
      const d1 = medir(L, 1), dc = medir(L, cap);
      const tipos = {};
      for (const t of ['zero', 'red', 'heavy', 'boat', 'ship']) tipos[t] = hpDe(L, t);
      niveles.push({L, cap, porOleada: +per.toFixed(2), intervalo: +intervalo.toFixed(2), porSegundo: +(per/intervalo).toFixed(2),
        dps1: +d1.dps.toFixed(1), dpsCap: +dc.dps.toFixed(1), dpsFilaCap: +dc.dpsFila.toFixed(1),
        limpiarFila: +(8*tipos.zero/dc.dps).toFixed(2),
        disparos10s: dc.shots, tipos});
    }
    return niveles;
  });
  const rows = [['Nivel', 'pcap', 'DPS pantalla pw1', 'DPS pantalla pwMax', 'HP zero', 'HP red', 'HP heavy', 'HP boat', 'HP ship',
    'enem/oleada', 'enem/s', 'TTK heavy pwMax (s)', 'limpiar fila de 8 cazas (s)']];
  for (const n of bal)
    rows.push([n.L+1, n.cap, n.dps1, n.dpsCap, n.tipos.zero, n.tipos.red, n.tipos.heavy, n.tipos.boat, n.tipos.ship,
      n.porOleada, n.porSegundo, +(n.tipos.heavy/n.dpsCap).toFixed(2), n.limpiarFila]);
  console.log('=== BALANCE ===');
  console.log(md(rows));
  fs.writeFileSync(path.join(OUT, 'balance.json'), JSON.stringify(bal, null, 1));
}

/* ---------- 1b. curva de dificultad por nivel ---------- */
if (want('dificultad')) {
  const p2 = await ctx.newPage();                  // pagina limpia: la simulacion no hereda estado de otras secciones
  await p2.goto(URL_, { waitUntil: 'load' });
  await p2.waitForTimeout(700);
  const difRuns = [];
  for (let sb = 0; sb < 3; sb++) difRuns.push(await p2.evaluate((sb) => {
    const res = [];
    const oUpd = window.update;
    window.update = () => {};                          // el bucle rAF no simula en paralelo
    const dt = 1/60;
    for (let L = 0; L < 5; L++) {
      window.__rs = 7919*(L+1)+13+sb*104729;
      const Lv = LV[L];
      startLevel(L);
      st = 'play';
      en = []; eb = []; pb = []; it = []; fx = []; boss = null;
      freeze = 0; intro = null; lvT = 0; spawnT = 3; banner = null;
      pl = {x: W/2, y: H-40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0};
      pw = 1; lives = 3; cargas = 3;
      const oAdd = window.add, oShot = window.eShot;
      let spawned = 0, bullets = 0, peak = 0;
      const tipos = {};
      window.add = function(...a) { spawned++; const e = oAdd.apply(this, a); tipos[e.type] = (tipos[e.type]||0)+1; return e; };
      window.eShot = function(...a) { bullets++; return oShot.apply(this, a); };
      for (let i = 0; i < Math.round(Lv.len/dt); i++) { oUpd(dt); if (en.length > peak) peak = en.length; }
      window.add = oAdd; window.eShot = oShot;
      const hp = {};
      for (const t of ['zero', 'night', 'red', 'heavy', 'boat', 'ship', 'aa', 'carrier']) {
        const e = add(t, 'down', {sx: -999});
        hp[t] = e.hp;
        en = [];
      }
      // jefe: 30 s con la vida al maximo (fase 1 sostenida)
      window.__rs = 7919*(L+1)+13+sb*104729;
      startLevel(L); st = 'play';
      en = []; eb = []; pb = []; it = []; fx = []; intro = null; pIdx = 9; lvT = 0;
      pl = {x: W/2, y: H-40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0};
      boss = makeBoss(LV[L].boss); boss.on = 1; boss.y = boss.ty;
      let jb = 0;
      const oShot2 = window.eShot;
      window.eShot = function(...a) { jb++; return oShot2.apply(this, a); };
      for (let i = 0; i < 30*60; i++) { boss.hp = boss.max; oUpd(dt); }
      window.eShot = oShot2;
      // jefe: TTK con el power del nivel + balas por fase (jugador pegado al jefe)
      startLevel(L); st = 'play';
      en = []; eb = []; pb = []; it = []; fx = []; intro = null; pIdx = 9; lvT = 0; spawnT = 9999;
      pl = {x: W/2, y: H-40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0};
      pw = pcap(); K.KeyZ = 1;
      boss = makeBoss(LV[L].boss); boss.on = 1; boss.y = boss.ty;
      const perPh = {}, durPh = {};
      let jb2 = 0, lastPh = -1, phStart = 0, ttk = 0;
      const oShot3 = window.eShot;
      window.eShot = function(...a) {
        jb2++;
        const p = boss ? boss.ph: -1;
        perPh[p] = (perPh[p] || 0) + 1;
        return oShot3.apply(this, a)};
      for (let i = 0; i < 120*60; i++) {
        if (boss && boss.on && !boss.dying)pl.x = boss.x;
        oUpd(dt);
        const t = i/60;
        if(!boss) { ttk = +t.toFixed(2); break}
        if(boss.ph != lastPh) {
          if(lastPh >= 0)durPh[lastPh] = +(t-phStart).toFixed(2);
          lastPh = boss.ph;
          phStart = t}
        if(boss.hp <= 0) {
          ttk = +t.toFixed(2);
          durPh[lastPh] = +(t-phStart).toFixed(2);
          break}
      }
      window.eShot = oShot3;
      K.KeyZ = 0;
      const fases = Object.keys(perPh).filter(k => k >= 0).sort((a, b) => a-b);
      const jefe = {hp: BOSS[LV[L].boss].hp, ttk, fases: fases.length, patron: BOSS[LV[L].boss].pat,
        bPorFase: fases.map(k => durPh[k] ? +(perPh[k]/durPh[k]).toFixed(2): 0), porSeg: +(jb2/(ttk || 1)).toFixed(2)};
      res.push({nivel: L+1, len: Lv.len, spawns: spawned, porMin: +(spawned/Lv.len*60).toFixed(1),
        pico: peak, balasPorSeg: +(bullets/Lv.len).toFixed(2), jefePorSeg: +(jb/30).toFixed(2),
        tipos: Object.keys(tipos).sort(), detalle: tipos, hp, jefeHp: boss.max, jefe});
      en = []; boss = null;
    }
    window.update = oUpd;
    return res;
  }, sb*104729));
  const dif = difRuns[0].map((n, i) => {          // promedio de 3 semillas: numeros estables
    const m = f => +(difRuns.reduce((a, r) => a + f(r[i]), 0)/difRuns.length).toFixed(2);
    return {...n, spawns: Math.round(m(r => r.spawns)), porMin: m(r => r.porMin), pico: Math.round(m(r => r.pico)),
      balasPorSeg: m(r => r.balasPorSeg), jefePorSeg: m(r => r.jefePorSeg),
      jefe: {...n.jefe, ttk: m(r => r.jefe.ttk), porSeg: m(r => r.jefe.porSeg),
        bPorFase: n.jefe.bPorFase.map((_, j) => +(difRuns.reduce((a, r) => a + r[i].jefe.bPorFase[j], 0)/difRuns.length).toFixed(2))},
      tipos: [...new Set(difRuns.flatMap(r => r[i].tipos))].sort()};
  });
  await p2.close();
  const rows = [['Nivel', 'enem/min', 'pico vivos', 'balas enemigas/s', 'HP jefe', 'fases', 'TTK jefe (s)', 'balas/s por fase', 'patron', 'tipos activos']];
  for (const n of dif)
    rows.push([n.nivel, n.porMin, n.pico, n.balasPorSeg, n.jefe.hp, n.jefe.fases, n.jefe.ttk, n.jefe.bPorFase.join(' / '), n.jefe.patron, n.tipos.join('+')]);
  console.log('=== DIFICULTAD ===');
  console.log(md(rows));
  const ratios = [['Nivel', 'enem/min x', 'pico x', 'balas x', 'HP jefe x', 'TTK jefe x']];
  for (let i = 0; i < dif.length; i++) {
    const p = dif[i-1], c = dif[i];
    ratios.push([c.nivel, p ? +(c.porMin/p.porMin).toFixed(2) : '-', p ? +(c.pico/p.pico).toFixed(2) : '-',
      p ? +(c.balasPorSeg/p.balasPorSeg).toFixed(2) : '-', p ? +(c.jefe.hp/p.jefe.hp).toFixed(2) : '-',
      p ? +(c.jefe.ttk/p.jefe.ttk).toFixed(2) : '-']);
  }
  console.log(md(ratios));
  const hpRows = [['Nivel', 'zero', 'night', 'red', 'heavy', 'boat', 'ship', 'aa', 'carrier']];
  for (const n of dif)
    hpRows.push([n.nivel, n.hp.zero, n.hp.night, n.hp.red, n.hp.heavy, n.hp.boat, n.hp.ship, n.hp.aa, n.hp.carrier]);
  console.log(md(hpRows));
  fs.writeFileSync(path.join(OUT, 'dificultad.json'), JSON.stringify(dif, null, 1));
}

/* ---------- 1c. tiempo-para-matar de cada enemigo con el power del nivel ---------- */
if (want('ttk')) {
  const ttk = await page.evaluate(() => {
    const od = PATHS.down;
    const medir = (lvl, tipo, pwv) => {
      PATHS.down = e => { e.x = e.sx; e.y = H/2; };
      startLevel(lvl); st = 'play';
      en = []; eb = []; pb = []; it = []; fx = []; boss = null;
      freeze = 0; intro = null; lvT = 0; spawnT = 9999; pIdx = 9;
      pw = pwv; pl = {x: W/2, y: H-40, inv: 1e9, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, bk: 0};
      K.KeyZ = 1;
      const e = add(tipo, 'down', {sx: W/2, sp: 0});
      e.hp = e.max; e.sh = 1e9; e.t = 0;
      let f = -1;
      for (let i = 0; i < 60*60; i++) {
        update(1/60);
        if (e.hp <= 0 || e.gone) { f = i; break; }
      }
      K.KeyZ = 0;
      return {hp: e.max, ttk: f < 0 ? null: +(f/60).toFixed(2)};
    };
    const tipos = ['boat', 'ship', 'carrier', 'heavy', 'red', 'zero'];
    const out = [];
    for (let L = 0; L < 5; L++) {
      const row = {nivel: L+1, pcap: pcap(), tipos: {}};
      for (const t of tipos) {
        const a = medir(L, t, pcap());
        const b = medir(L, t, 1);
        row.tipos[t] = {hp: a.hp, ttkMax: a.ttk, ttk1: b.ttk};
      }
      out.push(row);
    }
    PATHS.down = od;
    return out;
  });
  const rows = [['Nivel', 'tipo', 'HP', 'TTK power max (s)', 'TTK power 1 (s)']];
  for (const n of ttk)for (const t in n.tipos)rows.push([n.nivel, t, n.tipos[t].hp, n.tipos[t].ttkMax, n.tipos[t].ttk1]);
  console.log('=== TTK POR ENEMIGO ===');
  console.log(md(rows));
  fs.writeFileSync(path.join(OUT, 'ttk.json'), JSON.stringify(ttk, null, 1));
}

/* ---------- 2. spawns de barcos sobre tierra ---------- */
if (want('spawn')) {
  const sp = await page.evaluate(() => {
    if (typeof landAt != 'function') return {error: 'landAt no disponible'};
    const tipos = ['boat', 'ship', 'carrier'];
    const res = [];
    for (let L = 0; L < 5; L++) {
      startLevel(L); st = 'play';
      const W0 = LV[L].w, orig = JSON.parse(JSON.stringify(W0));
      let spawns = 0, sobre = 0, checks = 0, ej = [];
      for (let i = 0; i < 1400; i++) {
        for (const k in W0) W0[k] = 0;
        W0[tipos[i % 3]] = 1;
        en = []; eb = []; pb = [];
        freeze = 0; intro = null; lvT = 0; spawnT = 9999;
        pw = 1; pl.inv = 1e9; pl.dead = 0; pl.x = W/2; pl.y = H-40;
        wave();
        for (const e of en) if (e.D.ground) spawns++;
        for (let s = 0; s < 24; s++) {
          update(1/60);
          for (const e of en) if (e.D.ground && e.t > 0 && e.y + e.spr.height/2 > 0) {
            checks++;
            if (landAt(e.x, e.y)) { sobre++; if (ej.length < 4) ej.push({tipo: e.type, x: +e.x.toFixed(1), y: +e.y.toFixed(1)}); }
          }
        }
      }
      LV[L].w = orig;
      res.push({nivel: L+1, spawns, posicionesRevisadas: checks, sobreTierra: sobre, ejemplos: ej});
    }
    return res;
  });
  console.log('=== SPAWN ===');
  console.log(JSON.stringify(sp, null, 1));
}

/* ---------- 3. audio: pico, temas y errores ---------- */
if (want('audio')) {
  await page.keyboard.press('KeyZ');
  await page.waitForTimeout(400);
  const au = await page.evaluate(async () => {
    initAudio();
    if (AC && AC.state == 'suspended') await AC.resume();
    setSong(0);
    const an = AC.createAnalyser(); an.fftSize = 2048;
    E.out.connect(an);
    const buf = new Float32Array(an.fftSize);
    let mx = 0;
    const t0 = performance.now();
    while (performance.now() - t0 < 2500) {
      an.getFloatTimeDomainData(buf);
      for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > mx) mx = v; }
      await new Promise(r => setTimeout(r, 25));
    }
    const temas = [];
    for (let L = 0; L < 5; L++) { startLevel(L); await new Promise(r => setTimeout(r, 600)); temas.push({nivel: L+1, tema: songI, nombre: song.n}); }
    setSong(5); await new Promise(r => setTimeout(r, 600));
    temas.push({nivel: 'jefe', tema: songI, nombre: song.n});
    return {pico: mx, temas, comp: {umbral: E.comp.threshold.value, ratio: E.comp.ratio.value, knee: E.comp.knee.value}};
  });
  console.log('=== AUDIO ===');
  console.log(JSON.stringify(au, null, 1));
}

/* ---------- 4. capturas ---------- */
if (want('capturas')) {
  fs.mkdirSync(OUT, { recursive: true });
  await page.evaluate(() => { startLevel(0); st = 'play'; pw = pcap(); });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: path.join(OUT, 'nivel1-pow-max.png') });
  await page.evaluate(() => { const w = LV[0].w; for (const k in w) w[k] = 0; w.boat = 1; w.ship = 1; for (let i = 0; i < 6; i++) wave(); for (const k in w) w[k] = 0; });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(OUT, 'barcos-agua.png') });
  const st = await page.evaluate(() => en.filter(e => e.D.ground).map(e => ({t: e.type, x: +e.x.toFixed(1), y: +e.y.toFixed(1), tierra: landAt(e.x, e.y)})));
  console.log('=== BARCOS EN PANTALLA ===');
  console.log(JSON.stringify(st));
}

fs.writeFileSync(path.join(OUT, 'verificar-consola.txt'), logs.join('\n'), 'utf8');
const bad = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('ERRORES_CONSOLA=' + bad.length);
if (bad.length) console.log(bad.join('\n'));
await browser.close();
