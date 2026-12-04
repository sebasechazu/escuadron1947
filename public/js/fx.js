/* Escuadron 1947 - capa de efectos (PixiJS)
   Segundo canvas WebGL encima del juego (mismo tamano y escala, pointer-events: none) para chispas, humo,
   destellos, brillo de balas e items y estelas de dano. Es solo visual: no toca la logica del juego.
   Si no hay WebGL, PixiJS no carga, el equipo va lento o la opcion esta en BAJOS, la capa se apaga
   y el canvas 2D dibuja los efectos de siempre. */
const FXC = {on: false, app: null, c: null, root: null, base: null, add: null, pb: [], pa: [], pg: [], nb: 0, na: 0, ng: 0, agua: null, hueco: null, ps: [], tt: 0, t: 0, n: 0, last: 0};
let fxAltos = true;
const fxQ = location.search.match(/[?&]fx=(altos|bajos)/), fxForzado = !!fxQ;   // ?fx=altos|bajos fuerza el modo (sin reloj de rendimiento)
try { fxAltos = fxQ ? fxQ[1] == 'altos': localStorage.getItem('esc1947fx') != '0' } catch(e) {}
const fxGuardar = () => { if(!fxForzado)try { localStorage.setItem('esc1947fx', fxAltos ? '1': '0') } catch(e) {} };
const R = rng(1947);                     // azar propio: no gasta la secuencia de Math.random del juego
const PCOL = [0xffffff, 0xffe478, 0xf77622, 0xa22633, 0x55566a];   // la misma paleta de pcol() de game.js
let TXW = null, TXG = null;
function fxInit() {
  if(FXC.app || !fxAltos || typeof PIXI == 'undefined')return;
  let c;
  try {
    c = document.createElement('canvas');
    c.id = 'fx';
    cv.insertAdjacentElement('afterend', c);
    const app = FXC.app = new PIXI.Application();
    app.init({canvas: c, width: cv.width, height: cv.height, backgroundAlpha: 0, antialias: false, resolution: 1, autoDensity: false, autoStart: false, preference: 'webgl'})
      .then(() => {
        TXW = PIXI.Texture.WHITE;
        const g = document.createElement('canvas');                     // brillo: degradado radial de 16x16, sin suavizado
        g.width = g.height = 16;
        const q = g.getContext('2d'), gr = q.createRadialGradient(8, 8, 0, 8, 8, 8);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(.5, 'rgba(255,255,255,.45)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        q.fillStyle = gr;
        q.fillRect(0, 0, 16, 16);
        TXG = PIXI.Texture.from(g);
        TXG.source.scaleMode = 'nearest';
        const m = new PIXI.Graphics().rect(0, 0, W, H).fill(0xffffff);   // el mundo se recorta al area de juego, como en render.js
        FXC.root = new PIXI.Container();
        FXC.root.addChild(m);
        FXC.root.mask = m;
        FXC.agua = new PIXI.Container();                                // agua, reflejos y brillos: por debajo del jefe
        FXC.hueco = new PIXI.Graphics();                                // borra (blend 'erase') lo pintado por el agua dentro del sprite del jefe
        FXC.hueco.blendMode = 'erase';
        FXC.base = new PIXI.Container();
        FXC.add = new PIXI.Container();
        FXC.root.addChild(FXC.agua, FXC.hueco, FXC.base, FXC.add);       // el hueco va entre el agua y el humo: las explosiones siguen encima
        app.stage.addChild(FXC.root);
        FXC.c = c;
        fxFit();
        FXC.on = true;
      })
      .catch(() => { FXC.app = null; c.remove() });
  } catch(e) { FXC.app = null; if(c)c.remove() }
}
function fxFit() {                       // mismo rectangulo y escala que el canvas del juego (corre despues de fit())
  const A = FXC.app, c = FXC.c;
  if(!A || !c || !A.renderer)return;
  const r = cv.getBoundingClientRect(), s = stage.getBoundingClientRect();   // misma posicion exacta que el canvas del juego
  c.style.left = (r.left - s.left) + 'px';
  c.style.top = (r.top - s.top) + 'px';
  c.style.width = cv.style.width;
  c.style.height = cv.style.height;
  A.renderer.resize(cv.width, cv.height);
  FXC.root.scale.set(QS);
  FXC.root.position.set(0, HTOP*QS);
  FXC.root.children[0].clear().rect(0, 0, W, H).fill(0xffffff);
}
function fxApagar() {
  FXC.on = false;
  if(FXC.c)FXC.c.style.display = 'none';
}
function fxSet(altos) {                  // opcion del menu: ALTOS = capa PixiJS, BAJOS = efectos del canvas 2D
  fxAltos = altos;
  fxGuardar();
  if(!altos)return fxApagar();
  if(FXC.app && FXC.c) {
    FXC.c.style.display = '';
    fxFit();
    FXC.on = true;
  } else fxInit();
}
function fxTrail(X, Y) {
  if(FXC.ps.length > 300)return;
  FXC.ps.push({x: X + (R()-.5)*3, y: Y, vx: (R()-.5)*8, vy: 8 + R()*14, t: 0, m: .45 + R()*.4, z: 2 + R()*2});
}
function fxSpr(pool, n, cont, tex, X, Y, z, col, a, add) {   // cuadrado de z px logicos, en posicion entera
  let s = pool[n];
  if(!s) {
    s = new PIXI.Sprite(tex);
    cont.addChild(s);
    pool[n] = s;
  }
  s.texture = tex;
  s.tint = col;
  s.alpha = a;
  s.blendMode = add ? 'add': 'normal';
  s.width = s.height = z;
  s.x = Math.round(X - z/2);
  s.y = Math.round(Y - z/2);
  s.visible = true;
}
/* ---------- etapa 5b: agua (brillos del sol, lluvia, oleaje, reflejo del jefe y estelas) ---------- */
const AGUA = {br: [], an: [], es: [], pw: [], nw: 0, pr: [], nr: 0, tB: 0, tA: 0, nB: 0, nA: 0, lvl: -1, col: 0xffffff, costaDe: null, costa: null, isl: new WeakMap(), filas: new Map()};
const TASA_BR = [55, 55, 55, 5, 22];        // destellos por segundo: N1-N3 de dia, N4 casi nada, N5 algo
const TASA_AN = 26, TASA_ES = 24;           // gotas de lluvia y particulas de estela por segundo
const ESPUMA = 0xf5fcff, hex = c => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]);
const fxTierra = (X, Y, r) => {             // true si el centro o el anillo de radio r cae sobre tierra (landAt es solo lectura)
  if(landAt(X, Y))return true;
  for(let k = 0;k<8;k++)if(landAt(X+Math.round(Math.cos(k*.7854)*r), Y+Math.round(Math.sin(k*.7854)*r)))return true;
  return false;
};
function fxAgua(pool, n, cont, tex, X, Y, w, h, col, a, add) {   // sprite de w x h logicos en posicion entera
  let s = pool[n];
  if(!s) {
    s = new PIXI.Sprite(tex);
    cont.addChild(s);
    pool[n] = s;
  }
  s.texture = tex;
  s.tint = col;
  s.alpha = a;
  s.blendMode = add ? 'add': 'normal';
  s.width = w;
  s.height = h;
  s.x = X;
  s.y = Y;
  s.visible = true;
}
function fxTex(c) {                        // textura de un lienzo 2D sin suavizado
  const t = PIXI.Texture.from(c);
  t.source.scaleMode = 'nearest';
  return t;
}
function fxEspumaCosta() {                 // banda de espuma de 3 px por fuera de la orilla: se dibuja con el mismo desplazamiento que la costa
  const c = document.createElement('canvas');
  c.width = W;
  c.height = CH;
  const g = c.getContext('2d');
  g.fillStyle = '#f5fcff';
  for(let j = 0;j<CH;j++) {
    const s = COAST.sh[j];
    for(let i = s+1;i <= s+3;i++)if(hsh(j, i, 31) > .3)g.fillRect(i, j, 1, 1);
  }
  return fxTex(c);
}
function fxEspumaIsla(c) {                  // lo mismo para las islas: 3 px por fuera de la mascara de tierra
  const m = c.land, w = m.w, h = m.h, M = 4, k = document.createElement('canvas');
  k.width = w+M*2;
  k.height = h+M*2;
  const g = k.getContext('2d');
  g.fillStyle = '#f5fcff';
  let prev = m.m;
  for(let d = 1;d <= 3;d++) {
    const cur = new Uint8Array(w*h);
    for(let j = 0;j<h;j++)for(let i = 0;i<w;i++) {
      const q = j*w+i;
      if(prev[q])continue;
      if((i > 0&&prev[q-1])||(i < w-1&&prev[q+1])||(j > 0&&prev[q-w])||(j < h-1&&prev[q+w])) {
        cur[q] = 1;
        if(!m.m[q]&&hsh(i, j, 47) > .35)g.fillRect(i+M, j+M, 1, 1);
      }
    }
    prev = cur;
  }
  return fxTex(k);
}
function fxFilas(c) {                       // una textura por fila logica del sprite del jefe (para el reflejo ondulado)
  const t = fxTex(c), k = c.sc || (c.h2 ? 2: 1), n = Math.round(c.height/k), v = [];
  for(let j = 0;j<n;j++)v.push(new PIXI.Texture({source: t.source, frame: new PIXI.Rectangle(0, j*k, c.width, k)}));
  return v;
}
function fxAguaDraw(dt) {
  for(let i = 0;i<AGUA.nw;i++)AGUA.pw[i].visible = false;
  for(let i = 0;i<AGUA.nr;i++)AGUA.pr[i].visible = false;
  AGUA.nw = AGUA.nr = 0;
  if(AGUA.lvl != lvl) {                     // paleta del nivel: el tono mas claro del mar mezclado con blanco
    AGUA.lvl = lvl;
    AGUA.col = hex(mixc(RGB(LV[lvl].s3), [255, 255, 255], .55));
  }
  /* 1) brillos del sol: puntos y cruces de 1 px logico, aditivos, anclados al mundo (y = wy + scroll, como el mar) */
  AGUA.tB += dt*TASA_BR[lvl];
  while(AGUA.tB >= 1) {
    AGUA.tB--;
    const X = R()*W|0, Y = R()*H|0;
    if(!fxTierra(X, Y, 1)) { AGUA.nB++; AGUA.br.push({x: X, wy: Y-scroll, t: 0, m: .25+R()*.3, c: R() < .5, sx: X, sy: Y}); }
  }
  for(const p of AGUA.br) {
    p.t += dt;
    const u = p.t/p.m, X = p.x, Y = hp2(p.wy+scroll);          // wy = fila del mar: el efecto baja con el agua
    p.sx = X;
    p.sy = Y;
    if(u >= 1||fxTierra(X, Y, 1)) { p.t = p.m; continue; }      // nunca sobre tierra
    const a = Math.sin(u*Math.PI)*.6;
    fxAgua(AGUA.pr, AGUA.nr++, FXC.agua, TXW, X, Y, 1, 1, AGUA.col, a, true);
    if(p.c&&u > .2&&u < .8)for(const q of [[1, 0], [-1, 0], [0, 1], [0, -1]])fxAgua(AGUA.pr, AGUA.nr++, FXC.agua, TXW, X+q[0], Y+q[1], 1, 1, AGUA.col, a*.55, true);
  }
  keep(AGUA.br, p => p.t < p.m);
  /* 2) lluvia: gotas que pican el agua en anillos de pixel art (N4) */
  if(LV[lvl].rain) {
    AGUA.tA += dt*TASA_AN;
    while(AGUA.tA >= 1) {
      AGUA.tA--;
      const X = R()*W|0, Y = R()*H|0;
      if(!fxTierra(X, Y, 5)) { AGUA.nA++; AGUA.an.push({x: X, wy: Y-scroll, t: 0, m: .4+R()*.35, sx: X, sy: Y}); }
    }
  }
  for(const p of AGUA.an) {
    p.t += dt;
    const u = p.t/p.m, X = p.x, Y = hp2(p.wy+scroll), r = 1+Math.min(4, Math.floor(u*5));
    p.sx = X;
    p.sy = Y;
    if(u >= 1||fxTierra(X, Y, r)) { p.t = p.m; continue; }
    for(let k = 0;k<8;k++)fxAgua(AGUA.pr, AGUA.nr++, FXC.agua, TXW, X+Math.round(Math.cos(k*.7854)*r), Y+Math.round(Math.sin(k*.7854)*r), 1, 1, AGUA.col, (1-u)*.55, true);
  }
  keep(AGUA.an, p => p.t < p.m);
  /* 3) oleaje: la espuma entra y sale 1-2 px logicos siguiendo la orilla de la costa y de las islas */
  if(COAST) {
    if(AGUA.costaDe !== COAST) {
      AGUA.costaDe = COAST;
      AGUA.costa = fxEspumaCosta();
    }
    const off = hp2(scroll%CH), sx = Math.round(1+Math.sin(T*1.7));
    for(const y of [off-CH, off])fxAgua(AGUA.pw, AGUA.nw++, FXC.agua, AGUA.costa, sx, y, W, CH, 0xffffff, .8, false);
  }
  for(const o of gr) {
    const c = o.c;
    if(!c.land)continue;
    let t = AGUA.isl.get(c);
    if(!t)AGUA.isl.set(c, t = fxEspumaIsla(c));
    fxAgua(AGUA.pw, AGUA.nw++, FXC.agua, t, o.x-4+Math.round(1+Math.sin(T*1.7+o.x*.07)), hp2(o.y)-4, t.width, t.height, 0xffffff, .8, false);
  }
  /* 4) reflejo tenue y ondulado del jefe bajo el avion (ademas de la sombra del canvas 2D) */
  const b = boss, bd = b&&!b.sea&&!b.dying ? b.spr.dmg[dmgFase(b.hp, b.max)]: null;
  if(bd) {
    const c = bd.hd || bd, k = c.sc || (c.h2 ? 2: 1), lw = c.width/k;
    let f = AGUA.filas.get(c);
    if(!f)AGUA.filas.set(c, f = fxFilas(c));
    const y0 = hp2(b.y+b.h/2)+2, L = Math.min(46, f.length);
    for(let d = 0;d<L;d++) {
      const Y = y0+d, X = Math.round(b.x-lw/2+Math.sin(T*3+d*.55)*1.6);
      if(Y >= H)break;
      let tierra = false;                                                // el reflejo solo sobre agua: la fila entera se apaga si toca tierra
      for(let u = 0;u<Math.ceil(lw)&&!tierra;u++)tierra = landAt(X+u, Y);   // ceil: el sprite cubre hasta el ultimo px parcial
      if(!tierra)fxAgua(AGUA.pw, AGUA.nw++, FXC.agua, f[f.length-1-d], X, Y, lw, 1, 0xffffff, .3*(1-d/L), false)}
  }
  /* 5) estelas: espuma en V que se abre y se disuelve en particulas ancladas al mar */
  for(const e of en) {
    if(!e.D.ground||e.type == 'aa'||e.t < 0||e.hp <= 0)continue;
    const w = lw(e.spr), h = lh(e.spr), top = e.y-h/2, hw = w/2-1;
    let n = TASA_ES*dt+R();
    while(n >= 1) {
      n--;
      const s = 12+R()*16, d = 1+s*.5, sd = R() < .5 ? -1: 1;
      AGUA.es.push({x: e.x+sd*(hw+d), wy: top-s-scroll, vx: sd*(3+R()*9), t: 0, m: .45+R()*.5, z: R() < .4 ? 2: 1, sx: 0, sy: 0});
    }
  }
  for(const p of AGUA.es) {
    p.t += dt;
    p.x += p.vx*dt;
    const u = p.t/p.m;
    p.sx = Math.round(p.x);
    p.sy = hp2(p.wy+scroll);
    if(u >= 1)continue;
    fxAgua(AGUA.pw, AGUA.nw++, FXC.agua, TXW, p.sx, p.sy, p.z, p.z, ESPUMA, (1-u)*.8, false);
  }
  keep(AGUA.es, p => p.t < p.m);
}
function fxDraw() {                     // se llama en el mismo cuadro que render(): un solo requestAnimationFrame
  const A = FXC.app;
  if(!A || !FXC.on)return;
  const now = performance.now(), dt = st == 'pause' ? 0: fdt;   // con la pausa la capa se congela
  for(let i = 0;i<FXC.nb;i++)FXC.pb[i].visible = false;
  for(let i = 0;i<FXC.na;i++)FXC.pa[i].visible = false;
  for(let i = 0;i<FXC.ng;i++)FXC.pg[i].visible = false;
  FXC.nb = FXC.na = FXC.ng = 0;
  const bj = boss && !boss.sea ? boss : null, hj = FXC.hueco;             // hueco del sprite del jefe: nada de agua ni brillos encima
  hj.clear();
  if(bj) {
    const x0 = Math.max(0, Math.floor(bj.x-bj.w/2)), y0 = Math.max(0, Math.floor(bj.y-bj.h/2)), x1 = Math.min(W, Math.ceil(bj.x+bj.w/2)), y1 = Math.min(H, Math.ceil(bj.y+bj.h/2));
    if(x1 > x0&&y1 > y0)hj.rect(x0, y0, x1-x0, y1-y0).fill(0xffffff);
  }
  FXC.tt -= dt;
  if(FXC.tt <= 0 && st == 'play') {      // estelas de humo: aviones en fase 2-3 de dano y el jefe desde sus motores
    FXC.tt = .05;
    for(const e of en)if(e.t >= 0 && e.hp > 0 && dmgFase(e.hp, e.max) >= 2)fxTrail(e.x, e.y - 3);
    if(boss && !boss.dying && boss.eng && dmgFase(boss.hp, boss.max) >= 1)for(const e of boss.eng)fxTrail(boss.x + e[0], boss.y + e[1]);
  }
  for(const p of FXC.ps) {
    p.t += dt;
    p.x += p.vx*dt;
    p.y += p.vy*dt;
    const u = p.t/p.m;
    fxSpr(FXC.pb, FXC.nb++, FXC.base, TXW, p.x, p.y, Math.max(1, Math.round(p.z*(1+u*1.5))), u < .2 ? 0xf77622: u < .5 ? 0x5e5e6c: 0x8e8e9c, (1-u)*.55);
  }
  keep(FXC.ps, p => p.t < p.m);
  for(const f of fx) {                  // los mismos fx del juego: chispas que caen, humo y destello de 2-3 cuadros
    if(f.t < 0)continue;
    const u = f.t/f.m;
    if(f.k == 'p') {
      f.vy += 220*dt;
      fxSpr(FXC.pb, FXC.nb++, FXC.base, TXW, f.x, f.y, Math.max(1, Math.round(f.z*(1-u*.6))), PCOL[u < .15 ? 0: u < .35 ? 1: u < .6 ? 2: u < .8 ? 3: 4], 1);
    } else if(f.k == 'sm') {
      const z = Math.max(1, Math.round(f.z*(1+u*1.6))), a = (1-u)*.6;
      fxSpr(FXC.pb, FXC.nb++, FXC.base, TXW, f.x, f.y, z, f.f && u < .25 ? (u < .1 ? 0xfeae34: 0xf77622): u < .5 ? 0x5e5e6c: 0x8e8e9c, a);
      fxSpr(FXC.pb, FXC.nb++, FXC.base, TXW, f.x - z*.3, f.y - z*.3, Math.max(1, Math.round(z*.5)), 0xc8c8d4, a*.5);
    } else if(f.k == 'fb' && f.t < .05)fxSpr(FXC.pa, FXC.na++, FXC.add, TXG, f.x, f.y, f.big ? 46: 30, 0xfff2c8, 1 - f.t/.05);
  }
  fxAguaDraw(dt);
  for(const b of pb)fxAgua(FXC.pg, FXC.ng++, FXC.agua, TXG, Math.round(b.x-4.5), Math.round(b.y-4.5), 9, 9, b.d >= 2 ? 0x7ff0ff: 0xffe478, .5, true);
  for(const b of eb)fxAgua(FXC.pg, FXC.ng++, FXC.agua, TXG, Math.round(b.x-5), Math.round(b.y-5), 10, 10, b.c ? 0xffb0ea: 0xffa868, .45, true);
  for(const o of it) {
    const z = o.k == 'C' ? 32: 22;
    fxAgua(FXC.pg, FXC.ng++, FXC.agua, TXG, Math.round(o.x-z/2), Math.round(o.y-z/2), z, z, 0xffe478, .32 + .14*Math.sin(T*6), true)}
  A.renderer.render(A.stage);
  if(!fxForzado && st == 'play') {      // reloj: 3 s con promedio de cuadro > 20 ms -> se apaga la capa
    if(FXC.last) {
      FXC.t += Math.min(100, now - FXC.last);   // una pestana en segundo plano no cuenta como un cuadro lento
      FXC.n++;
    }
    if(FXC.t >= 3000) {
      if(FXC.t/FXC.n > 20)fxApagar();
      FXC.t = FXC.n = 0;
    }
  }
  FXC.last = now;
}
addEventListener('resize', fxFit);       // despues del fit() de config.js (registrado antes): la capa lo sigue
document.addEventListener('fullscreenchange', fxFit);
const fxWebGL = () => {                    // sin WebGL la capa no arranca: el canvas 2D dibuja los efectos de siempre
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch(e) { return false; }
};
if(fxAltos && fxWebGL()) {
  const s = document.createElement('script');   // PixiJS local (PWA sin conexion); si no carga, el juego sigue con los efectos 2D
  s.src = 'vendor/pixi.min.js';
  s.onload = fxInit;
  document.head.appendChild(s);
}
