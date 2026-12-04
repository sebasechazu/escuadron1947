/* Escuadron 1947 - escenografia
   Fondos procedurales: tile de mar, nubes, islas, arrecifes, aceite y costa.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const RGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], mixc = (a, b, t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t], cl01 = v => v<0 ? 0: v>1 ? 1: v;
function bmp(w, h, pix, post) {
  const c = mk(w*2, h*2), g = c.getContext('2d'), im = g.createImageData(w*2, h*2), d = im.data;
  for(let j = 0;j<h*2;j++)for(let i = 0;i<w*2;i++) {
    const q = pix(i/2, j/2);
    if(q) {
      const k = (j*w*2+i)*4;
      d[k] = q[0];
      d[k+1] = q[1];
      d[k+2] = q[2];
      d[k+3] = q[3] == null ? 255: q[3]}
  }
  g.putImageData(im, 0, 0);
  if(post) {
    g.setTransform(2, 0, 0, 2, 0, 0);
    post(g)}
  c.h2 = 1;
  return{width: w, height: h, hd: c}}
/* ---------- etapa 3: mar, islas y costa en pixel art ---------- */
const hsh = (a, b, s) => {                      // hash deterministico: no consume el rng, asi la forma de las islas no cambia
  let t = Math.imul(a|0, 374761393)+Math.imul(b|0, 668265263)+Math.imul(s|0, 1274126177)|0;
  t = Math.imul(t^t >>> 13, 1274126177);
  return ((t^t >>> 16) >>> 0)/4294967296};
/* dosel de selva: copas redondas con luz arriba-izquierda y sombra abajo-derecha (como la maqueta).
   per = cantidad de celdas que se repiten en vertical (para que la costa no tenga costura) */
function dosel(i, j, cs, s, per) {
  const gi = Math.floor(i/cs), gj = Math.floor(j/cs);
  let b = -99, ci = 0, cj = 0;
  for(let dj = -1;dj <= 1;dj++)for(let di = -1;di <= 1;di++) {
    let c = gj+dj;
    if(per)c = ((c%per)+per)%per;
    const a = gi+di, cx = (a+.2+hsh(a, c, s)*.6)*cs, cy = (c+.2+hsh(a, c, s+7)*.6)*cs, r = cs*(.34+hsh(a, c, s+13)*.2);
    let dy = j+.5-cy;
    if(per) { if(dy > per*cs/2)dy -= per*cs; else if(dy < -per*cs/2)dy += per*cs; }
    const dx = i+.5-cx, v = r-Math.hypot(dx, dy);
    if(v > b) { b = v; ci = dx; cj = dy; }
  }
  return[b, ci, cj]}
function bmp1(w, h, pix) {                       // como bmp(), pero calcula una sola vez por celda logica (4 px)
  const c = mk(w*2, h*2), g = c.getContext('2d'), im = g.createImageData(w*2, h*2), d = im.data, W2 = w*2;
  for(let j = 0;j<h;j++)for(let i = 0;i<w;i++) {
    const q = pix(i, j);
    if(!q)continue;
    for(let v = 0;v<2;v++)for(let u = 0;u<2;u++) {
      const k = ((j*2+v)*W2+i*2+u)*4;
      d[k] = q[0];
      d[k+1] = q[1];
      d[k+2] = q[2];
      d[k+3] = q[3] == null ? 255: q[3]}
  }
  g.putImageData(im, 0, 0);
  c.h2 = 1;
  return{width: w, height: h, hd: c}}
/* mascara de tierra de las islas: solo los pixels opacos (arena/vegetacion) */
function landMask(c) {
  const w = c.width, h = c.height, cw = c.hd.width, ch = c.hd.height;
  const d = c.hd.getContext('2d').getImageData(0, 0, cw, ch).data;
  const m = new Uint8Array(w*h);
  for(let j = 0;j<h;j++)for(let i = 0;i<w;i++)if(d[((j*2)*cw+i*2)*4+3] > 200)m[j*w+i] = 1;
  return {w, h, m}}
/* true si el punto esta sobre tierra (isla o costa) */
function landAt(X, Y) {
  if(COAST) {
    const s = shoreAt(Y);
    if(s > -90 && X < s-6)return true}
  for(const o of gr) {
    const c = o.c;
    if(!c.land)continue;
    const ix = Math.round(X)-Math.round(o.x), iy = Math.round(Y)-Math.round(o.y);
    if(ix < 0 || iy < 0 || ix >= c.land.w || iy >= c.land.h)continue;
    if(c.land.m[iy*c.land.w+ix])return true}
  return false}
function field(w, h, n, r) {
  const cs = [];
  for(let i = 0;i<n;i++) {
    const rad = Math.min(w, h)*(.16+r()*.2);
    cs.push([rad+r()*(w-2*rad), rad+r()*(h-2*rad), rad])}
  return(i, j) => {
    let b=-99;
    for(const c of cs) {
      const dx = i-c[0], dy = j-c[1], v = c[2]-Math.sqrt(dx*dx+dy*dy);
      if(v>b)b = v}
    return b}
}
const CW = RGB('#ffffff'), CM = RGB('#e2e9f5'), CS = RGB('#93a3c0');
function cloud(w, h, r) {
  const f = field(w, h, 8, r);
  return bmp(w, h, (i, j) => {
    const v = f(i, j);
    if(v <= 0)return;
    const lit = cl01((v-f(i-2.5, j-2.5))/2.5), sh = cl01(1-f(i+1, j+4)/4);
    const c = mixc(mixc(CM, CW, lit), CS, sh*.75);
    return[c[0], c[1], c[2], cl01(v/2.2)*238]}
)}
const SAND = [RGB('#f2dfa6'), RGB('#c9a86a')], SHAL = RGB('#b4eef2'), FOAM = [245, 252, 255];
const PALM = [RGB('#8ccc52'), RGB('#245a1e'), RGB('#6a4a2a')];
/* isla en pixel art: la forma sale de field() (la misma que usa landMask): el borde es el de la mascara.
   v<=0 agua (con la sombra de la isla), v<2.5 agua baja turquesa, v>=2.5 tierra (espuma, arena, dosel). */
function island(w, h, r, li) {
  const f = field(w, h, 9, r), G = (li == 2 ? ['#6b7a3a', '#9aaa52', '#3e4c22']: li == 3 ? ['#24403a', '#3e6656', '#122420']: ['#3f8a3a', '#72c252', '#245a2a']).map(RGB);
  const pal = [];
  if(li == 1) {                                   // N2: las palmeras salen del rng, con el mismo consumo que antes (la forma no cambia)
    for(let k = 0;k<7;k++) {
      const px = r()*w|0, py = r()*h|0;
      if(f(px, py) > 7)pal.push([px, py]);
    }
  } else {                                        // el resto: por hash, sin tocar el rng
    for(let a = 0;a*13 < w;a++)for(let b = 0;b*13 < h;b++) {
      if(hsh(a, b, 91) > .45)continue;
      const px = (a+.5+hsh(a, b, 92)*.6)*13|0, py = (b+.5+hsh(a, b, 93)*.6)*13|0;
      if(f(px, py) > 8)pal.push([px, py]);
    }
  }
  /* claros de pasto: ruido suave por hash (deterministico, sin tocar el rng): grupos naturales, no un tablero */
  const claro = (i, j) => {
    const cs = 21, a = Math.floor(i/cs), b = Math.floor(j/cs), s = 40+li;
    let u = (i-a*cs)/cs, v = (j-b*cs)/cs;
    u = u*u*(3-2*u); v = v*v*(3-2*v);
    const n = (p, q) => hsh(a+p, b+q, s);
    return (n(0, 0)*(1-u)+n(1, 0)*u)*(1-v) + (n(0, 1)*(1-u)+n(1, 1)*u)*v};
  const PA = mixc(G[1], [255, 255, 255], .12), PB = mixc(G[1], [255, 255, 255], .03);   // pasto: dos tonos claros del mismo verde, con dither
  const c = bmp(w, h, (i, j) => {
    const v = f(i, j);
    if(v <= 0)return f(i-3, j-4) >= 2.5 ? [6, 16, 40, 70]: null;           // sombra al agua: la silueta corrida 3 a la derecha y 4 abajo
    if(v < 2.5)return v < 1.2 ? [120, 220, 230, 70]: [170, 240, 240, 125];   // agua baja: dos bandas turquesa
    if(v < 3.4)return FOAM;                                                  // espuma en el borde
    if(v < 5.8) {
      const d = BAY[j&3][i&3]/16;
      return (v < 4.6 ? d < .55: d < .25) ? SAND[0]: SAND[1];               // arena con dither
    }
    for(const p of pal) {                                                    // palmeras: 4 hojas en cruz + tronco
      const dx = i-p[0], dy = j-p[1], ax = Math.abs(dx), ay = Math.abs(dy);
      if(ax == ay&&ax <= 3)return dx+dy < 0 ? PALM[0]: PALM[1];
      if(ax == 0&&dy >= 0&&dy <= 3)return PALM[2];
    }
    if(claro(i, j) > .5)return BAY[j&3][i&3]/16 < .5 ? PA: PB;              // claro de pasto con dither
    const dd = dosel(i, j, 9, 3+li);
    if(dd[0] <= 0)return G[2];                                              // huecos entre copas
    const l = dd[1]+dd[2];
    return l < -3 ? mixc(G[1], [255, 255, 255], .18): l > 2.5 ? G[2]: G[0];
  });
  c.land = landMask(c);
  return c}
function reef(w, h, r) {
  const f = field(w, h, 7, r);
  return bmp(w, h, (i, j) => {
    const v = f(i, j);
    if(v <= 0)return;
    const n = Math.sin(i*1.3+j*.7)*Math.cos(j*1.1-i*.5);
    return v<3 ? [150, 235, 225, v/3*70]: n>.55 ? [240, 125, 150, 150]: n<-.55 ? [248, 210, 125, 140]: [110+n*20, 215, 205, 115]}
)}
function oil(w, h, r) {
  const f = field(w, h, 6, r);
  return bmp(w, h, (i, j) => {
    const v = f(i, j);
    if(v <= 0)return;
    const n = Math.sin(i*.8+j*.5);
    return v<1.6 ? [150+n*40, 120, 200-n*40, v/1.6*90]: v<3 ? [60, 120, 130, 100]: [16, 14, 24, 160]}
)}
const CH = 640, shoreF = r => {
  const a = r*Math.PI*2/CH;
  return 80+26*Math.sin(a)+12*Math.sin(a*3+1)+5*Math.sin(a*7+2)}
;
const LG = ['#2f4a22', '#4a6a2c', '#6a8f3c'].map(RGB), RD = [RGB('#6e5236'), RGB('#a2805a')];
const CASAS = [                                                             // 3 variantes: color de techo y tamano
  {techoL: '#d86a5a', cumbrera: '#f0a090', techo: '#a2382e', techoD: '#6a2620', pared: '#9a9aa4', paredS: '#6a6a78'},
  {techoL: '#f0b85a', cumbrera: '#ffe0a0', techo: '#c98a3a', techoD: '#7a4a1a', pared: '#b8b0a0', paredS: '#80786a'},
  {techoL: '#7a9aba', cumbrera: '#a8c4dc', techo: '#4a6a8a', techoD: '#2a3a52', pared: '#a8a8b0', paredS: '#70707c'}];
function coast() {
  const sh = [], rr = rng(77);
  for(let r = 0;r<CH;r++)sh.push(Math.round(shoreF(r)));
  /* casas y focos de fuego: al costado del camino (rd = s*.42+6*sin(a*4)), a 2-4 logicos de su borde, alternando lados */
  const cosas = [];
  for(let k = 0;k<14;k++) {
    const fuego = rr() >= .55, V = k%3, w = fuego ? 14: [12, 10, 13][V], h = fuego ? 11: [10, 9, 11][V];
    for(let t = 0;t<40;t++) {
      const r = 30+rr()*570|0, s = shoreF(r), rd = s*.42+6*Math.sin(r*Math.PI*2/CH*4);
      const lado = (k+t)%2 ? 1: -1, d = 2+rr()*2, X = lado < 0 ? Math.round(rd-d-w): Math.round(rd+5+d);
      let s0 = s, r0 = rd, r1 = rd;                                        // el camino y la orilla se mueven fila a fila: vale toda la altura de la casa
      for(let j = r+1;j<r+h;j++) { const q = shoreF(j), p = q*.42+6*Math.sin(j*Math.PI*2/CH*4); s0 = Math.min(s0, q); r0 = Math.min(r0, p); r1 = Math.max(r1, p); }
      if(X < 3||X+w > Math.floor(s0)-7)continue;                           // ni fuera de pantalla ni sobre la playa
      if(lado < 0 ? X+w > Math.floor(r0) : X < Math.ceil(r1+5))continue;   // ni encima del camino
      if(cosas.some(c => X < c.x+c.w+8&&c.x < X+w+8&&r < c.r+c.h+8&&c.r < r+h+8))continue;
      cosas.push({fuego, x: X, r, w, h, lado, V});
      break}
  }
  const o = bmp(W, CH, (i, j) => {
    const s = shoreF(j), a = j*Math.PI*2/CH, d = BAY[j&3][i&3]/16, b = Math.min(21, Math.floor(j/29));
    if(hsh(b, 0, 55) < .5) {                                                 // rocas en la orilla
      const cx = s+1-hsh(b, 1, 55)*7, cy = b*29+4+hsh(b, 2, 55)*20, R = 2.2+hsh(b, 3, 55)*2, dv = R-Math.hypot(i+.5-cx, j+.5-cy);
      if(dv > 0)return dv > R-1 ? [20, 16, 30]: (i-cx)+(j-cy) < -1 ? [150, 150, 160]: [92, 92, 104];
    }
    if(i>s+18)return;
    if(i>s) {                                                                 // agua baja: espuma + turquesa con el borde dithered
      const t = (i-s)/18;
      return t < .09 ? FOAM: t < .5 || d < (1-t)*1.5 ? [118, 220, 228]: null;
    }
    if(i>s-7)return i > s-1.2 ? SAND[1]: d < .16 ? SAND[1]: SAND[0];         // playa: arena mojada en la orilla + motas
    const rd = s*.42+6*Math.sin(a*4);
    if(Math.abs(i-rd-2.5)<2.5)return Math.abs(i-rd-2.5) > 1.8&&d < .5 ? RD[0]: RD[1];   // camino de tierra
    for(const c of cosas) {                                                  // claro de tierra alrededor de cada casa + senderito hasta el camino
      const dx = Math.max(Math.abs(i+.5-c.x-c.w/2)-c.w/2, 0), dy = Math.max(Math.abs(j+.5-c.r-c.h/2)-c.h/2, 0);
      if(dx*dx+dy*dy <= 9)return d < .5 ? RD[0]: RD[1];
      if(Math.abs(j+.5-c.r-c.h/2) < 1&&(c.lado < 0 ? i >= c.x+c.w-1&&i <= rd+1 : i >= rd+4&&i <= c.x+1))return d < .5 ? RD[0]: RD[1];
    }
    const dd = dosel(i, j, 16, 77, 40);                                      // selva: copas que se repiten cada 640 px (sin costura)
    if(dd[0] <= 0)return LG[0];
    const l = dd[1]+dd[2];
    return l < -3 ? LG[2]: l > 3 ? LG[0]: LG[1];
  }
  ,
  g => {
    for(const c of cosas) {
      const X = c.x, r = c.r;
      if(c.fuego) {
        g.fillStyle = 'rgba(20,16,30,.6)';                                // terreno quemado alrededor del foco
        g.fillRect(X-1, r-1, c.w+2, c.h+2);
        for(let z = 0;z<40;z++) {
          g.fillStyle = ['#fff3a0', '#feae34', '#f77622', '#e43b44', '#2a2028', '#2a2028'][rr()*6|0];
          g.fillRect(X+rr()*(c.w-1), r+rr()*(c.h-1), 1+rr(), 1+rr())}
        continue}
      const V = CASAS[c.V], rh = Math.round(c.h*.55), m = Math.floor((rh-1)/2);
      g.fillStyle = 'rgba(0,0,0,.35)';                                     // sombra proyectada abajo a la derecha, como el resto
      g.fillRect(X+2, r+2, c.w, c.h);
      g.fillStyle = '#14101e';                                             // borde oscuro de 1 logico
      g.fillRect(X-1, r-1, c.w+2, c.h+2);
      g.fillStyle = V.pared;                                               // pared de frente, con la franja de la derecha en sombra
      g.fillRect(X, r+rh, c.w, c.h-rh);
      g.fillStyle = V.paredS;
      g.fillRect(X+c.w-3, r+rh, 3, c.h-rh);
      g.fillStyle = '#14101e';                                             // puerta
      g.fillRect(X+2, r+c.h-3, 2, 3);
      g.fillStyle = V.techoD;                                              // ventana
      g.fillRect(X+c.w-6, r+c.h-3, 2, 2);
      g.fillStyle = V.techoL;                                              // techo a dos aguas: faldon de luz (arriba-izquierda), cumbrera y faldon de sombra
      g.fillRect(X, r, c.w, m);
      g.fillStyle = V.cumbrera;
      g.fillRect(X, r+m, c.w, 1);
      g.fillStyle = V.techo;
      g.fillRect(X, r+m+1, c.w, rh-m-2);
      g.fillStyle = V.techoD;
      g.fillRect(X, r+rh-1, c.w, 1)}
  }
  );
  o.sh = sh;
  o.cosas = cosas;
  return o}
const cr = rng(42), CLD = [0, 1, 2, 3, 4].map(() => cloud(50+cr()*40|0, 24+cr()*16|0, cr));
/* mar en pixel art: un solo lienzo de 256 x 960 logicos (2-3 pantallas) que se envuelve sin costura,
   en 6 tonos de la paleta del nivel con dither ordenado y guiones de cresta sueltos (sin grilla).
   .crest = segunda capa transparente solo con crestas: se dibuja con otro ritmo y es el oleaje. */
const SH = 960;
function seaTile(L) {
  const A = RGB(L.sea), B = RGB(L.s2), C = RGB(L.s3);
  const tonos = [mixc(A, [0, 0, 0], .22), mixc(A, [0, 0, 0], .08), A, mixc(A, B, .55), B, mixc(B, C, .45)];
  const KI = Math.PI*2/W, KJ = Math.PI*2/SH;
  const guiones = (n, s) => {                                                 // guiones de 1 px de alto, sueltos
    const q = rng(s), m = new Uint8Array(W*SH);
    for(let k = 0;k<n;k++) {
      const X = q()*W|0, Y = q()*SH|0, w = 2+q()*5|0, t = q() < .6 ? 1: 2;
      for(let u = 0;u<w;u++)m[Y*W+(X+u)%W] = t;
      if(t == 2)for(let u = 1;u<w-1;u++)m[((Y+1)%SH)*W+(X+u)%W] = 3;          // cresta con su sombra debajo
    }
    return m};
  const g1 = guiones(1500, 7), g2 = guiones(520, 23), CR = mixc(C, [255, 255, 255], .5), CR2 = mixc(C, [255, 255, 255], .8);
  const base = bmp1(W, SH, (i, j) => {
    const a = i*KI, b = j*KJ;
    const v = Math.sin(a*2+Math.sin(b*3)*1.6)*Math.sin(b*5+Math.cos(a*3)*1.3)*.55+.3*Math.sin(a*5-b*7+1.3)+.25*Math.sin(a*3+b*11)*Math.cos(a+b*4);
    const q = clamp(Math.floor((v*.5+.5)*5.2+(BAY[j&3][i&3]/16-.5)*.9), 0, 5), m = g1[j*W+i];
    return m == 1 ? C: m == 2 ? CR: m == 3 ? tonos[1]: tonos[q];
  });
  base.crest = bmp1(W, SH, (i, j) => { const m = g2[j*W+i]; return m == 1 ? CR: m == 2 ? CR2: null; });
  return base;
}
