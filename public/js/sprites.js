/* Escuadron 1947 - sprites
   Pixel-art: paleta, helpers de dibujo y sprites de jugador, enemigos y proyectiles.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- pixel art ---------- */
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d', {willReadFrequently: true});
  return c}
;
function outline(c) {
  const g = c.getContext('2d'), w = c.width, h = c.height, a = g.getImageData(0, 0, w, h).data, o = new Uint8ClampedArray(a), f = (i, j) => i >= 0&&j >= 0&&i<w&&j<h&&a[(j*w+i)*4+3]>0;
  for(let j = 0;j<h;j++)for(let i = 0;i<w;i++) {
    const k = (j*w+i)*4;
    if(!a[k+3]&&(f(i-1, j)||f(i+1, j)||f(i, j-1)||f(i, j+1))) {
      o[k] = 20;
      o[k+1] = 16;
      o[k+2] = 30;
      o[k+3] = 255}
  }
  g.putImageData(new ImageData(o, w, h), 0, 0);
  return c}
function spr(rows) {
  const R = rows.map(r => r+[...r].reverse().join('')), c = mk(R[0].length+2, R.length+2), g = c.getContext('2d');
  R.forEach((r, j) => [...r].forEach((ch, i) => {
    if(ch != '.') {
      g.fillStyle = P[ch];
      g.fillRect(i+1, j+1, 1, 1)}
  }
  ));
  return c}
function draw(w, h, fn) {
  const c = mk(w+2, h+2), g = c.getContext('2d');
  g.translate(1, 1);
  fn(g, (col, X, Y, ww, hh) => {
    X |= 0;
    Y |= 0;
    g.fillStyle = col;
    g.fillRect(X, Y, ww, hh);
    g.fillRect(w-X-ww, Y, ww, hh)}
  );
  return c}
function tint(c, col) {
  const t = mk(c.width, c.height);
  t.h2 = c.h2;
  t.sc = c.sc;
  const g = t.getContext('2d');
  g.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = col;
  g.fillRect(0, 0, t.width, t.height);
  return t}
function scale2x(c) {
  const w = c.width, h = c.height, src = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer), r = mk(w*2, h*2), g = r.getContext('2d'), o = g.createImageData(w*2, h*2), d = new Uint32Array(o.data.buffer), W2 = w*2, q = (i, j) => i<0||j<0||i >= w||j >= h ? 0: src[j*w+i];
  for(let j = 0;j<h;j++)for(let i = 0;i<w;i++) {
    const p = q(i, j), A = q(i, j-1), B = q(i+1, j), C = q(i-1, j), D = q(i, j+1), k = j*2*W2+i*2;
    d[k] = C == A&&C != D&&A != B ? A: p;
    d[k+1] = A == B&&A != C&&B != D ? B: p;
    d[k+W2] = D == C&&D != B&&C != A ? C: p;
    d[k+W2+1] = B == D&&B != A&&D != C ? D: p}
  g.putImageData(o, 0, 0);
  return r}
function shade(c) {
  const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), a = im.data, D = new Float32Array(w*h), at = (i, j) => i<0||j<0||i >= w||j >= h ? 0: D[j*w+i];
  for(let k = 0;k<w*h;k++)D[k] = a[k*4+3] ? 99: 0;
  for(let j = 0;j<h;j++)for(let i = 0;i<w;i++) {
    const k = j*w+i;
    if(D[k])D[k] = Math.min(D[k], at(i-1, j)+1, at(i, j-1)+1)}
  for(let j = h-1;j >= 0;j--)for(let i = w-1;i >= 0;i--) {
    const k = j*w+i;
    if(D[k])D[k] = Math.min(D[k], at(i+1, j)+1, at(i, j+1)+1)}
  const Hh = (i, j) => Math.sqrt(Math.min(at(i, j), 6)/6);
  for(let j = 0;j<h;j++)for(let i = 0;i<w;i++) {
    const k = j*w+i;
    if(!D[k])continue;
    const dx = Hh(i+1, j)-Hh(i-1, j), dy = Hh(i, j+1)-Hh(i, j-1), l = (dx+dy)*.75;
    let f = 1+l*.9;
    if(D[k] <= 1)f *= l>0 ? 1.12: .78;
    const sp = l>.32 ? 40: 0, o = k*4;
    for(let c3 = 0;c3<3;c3++)a[o+c3] = Math.max(0, Math.min(255, a[o+c3]*f+sp))}
  g.putImageData(im, 0, 0);
  return c}
const S = c => {
  const hd = outline(shade(scale2x(c)));
  hd.h2 = 1;
  c.hd = hd;
  c.f = tint(hd, '#fff');
  c.s = tint(hd, 'rgba(0,0,20,.32)');
  c.k = tint(hd, '#1a0e14');
  return c}
;
const sw = (rows, m) => rows.map(r => [...r].map(c => m[c]||c).join(''));
function playerFrame(bk) {
  const L = 24, HH = 22, K = 4, M = 2, c = mk((L+M*2)*K, (HH+M*2)*K), g = c.getContext('2d');
  g.scale(K, K);
  g.translate(M, M);
  const cx = 12, rf = bk/3;
  g.translate(12, 0);
  g.scale(1-Math.abs(rf)*.26, 1);
  g.translate(-12, 0);
  const met = (a, b) => {
    const q = g.createLinearGradient(a, 0, b, 0);
    q.addColorStop(0, '#f4f8fe');
    q.addColorStop(.4, '#c6cfdc');
    q.addColorStop(1, '#6e7a90');
    return q}
  ;
  const vg = (a, b, c1, c2, c3) => {
    const q = g.createLinearGradient(0, a, 0, b);
    q.addColorStop(0, c1);
    q.addColorStop(.5, c2);
    q.addColorStop(1, c3);
    return q}
  ;
  const line = (x1, y1, x2, y2, w = .18, col = 'rgba(30,38,56,.55)') => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke()}
  ;
  // ala
  g.fillStyle = vg(9.4, 12.8, '#f6f9fe', '#c4ccd8', '#717d92');
  g.beginPath();
  g.moveTo(1.1, 10.5);
  g.quadraticCurveTo(1, 9.5, 2.3, 9.5);
  g.lineTo(21.7, 9.5);
  g.quadraticCurveTo(23, 9.5, 22.9, 10.5);
  g.lineTo(22.3, 12.5);
  g.quadraticCurveTo(12, 12.9, 1.7, 12.5);
  g.closePath();
  g.fill();
  line(2.2, 11.7, 21.8, 11.7);
  for(const s2 of [-1, 1]) {
    line(cx+s2*3.2, 9.6, cx+s2*3.2, 12.5);
    line(cx+s2*8.2, 9.6, cx+s2*8.2, 12.5, .14)}
  g.fillStyle = 'rgba(255,255,255,.7)';
  g.fillRect(2.4, 9.6, 19.2, .3);
  // estabilizador
  g.fillStyle = vg(17.6, 20, '#eef2f8', '#b8c2d0', '#6e7a90');
  g.beginPath();
  g.roundRect ? g.roundRect(5.2, 17.8, 13.6, 1.9, .6): g.rect(5.2, 17.8, 13.6, 1.9);
  g.fill();
  line(5.6, 19, 18.4, 19, .14);
  g.save();
  g.translate(rf*1.3, 0);
  // botalones y motores
  for(const s2 of [-1, 1]) {
    const bx = cx+s2*5.5;
    g.fillStyle = met(bx-1.5, bx+1.5);
    g.beginPath();
    g.moveTo(bx-1.45, 6.5);
    g.lineTo(bx-1.05, 19.6);
    g.quadraticCurveTo(bx, 20.7, bx+1.05, 19.6);
    g.lineTo(bx+1.45, 6.5);
    g.closePath();
    g.fill();
    g.fillStyle = met(bx-1.95, bx+1.95);
    g.beginPath();
    g.ellipse(bx, 6.6, 1.95, 3.4, 0, 0, 7);
    g.fill();
    line(bx-1.2, 5, bx+1.2, 5, .15);
    line(bx, 7.5, bx, 16, .12, 'rgba(30,38,56,.35)');
    g.fillStyle = '#262c3a';
    g.beginPath();
    g.ellipse(bx, 3.7, 1.25, .55, 0, 0, 7);
    g.fill();
    g.fillStyle = '#e43b44';
    g.beginPath();
    g.ellipse(bx, 3.1, .75, .85, 0, 0, 7);
    g.fill();
    g.fillStyle = '#ff9a9a';
    g.fillRect(bx-.4, 2.7, .3, .3);
    g.fillStyle = '#4a5468';
    g.fillRect(bx-.55, 13.2, 1.1, 1.7);
    g.fillStyle = '#8a94a8';
    g.fillRect(bx-.55, 13.2, .4, 1.7);
    g.fillStyle = '#3a4458';
    g.fillRect(bx-.38, 17, .76, 3.6);
    g.fillStyle = '#e43b44';
    g.fillRect(bx-.38, 20.2, .76, .5);
    // insignia
    const rx = cx+s2*8.6, ry = 11;
    g.fillStyle = '#14101e';
    g.beginPath();
    g.arc(rx, ry, 1.35, 0, 7);
    g.fill();
    g.fillStyle = '#2b4c9a';
    g.beginPath();
    g.arc(rx, ry, 1.15, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    for(let i = 0;i<10;i++) {
      const a=-Math.PI/2+i*Math.PI/5, r2 = i%2?.38: .95;
      g.lineTo(rx+Math.cos(a)*r2, ry+Math.sin(a)*r2)}
    g.closePath();
    g.fill()}
  // gondola central
  g.fillStyle = met(cx-1.75, cx+1.75);
  g.beginPath();
  g.moveTo(cx-1.6, 13.6);
  g.lineTo(cx-1.75, 5.2);
  g.quadraticCurveTo(cx, 1, cx+1.75, 5.2);
  g.lineTo(cx+1.6, 13.6);
  g.quadraticCurveTo(cx, 14.8, cx-1.6, 13.6);
  g.fill();
  g.fillStyle = 'rgba(58,70,40,.6)';
  g.beginPath();
  g.ellipse(cx, 4.7, .95, 1.7, 0, 0, 7);
  g.fill();
  g.fillStyle = '#14101e';
  for(const d of [-.65, 0, .65])g.fillRect(cx+d-.15, 2.5, .3, .7);
  const q = g.createLinearGradient(cx-1, 6.3, cx+1.2, 10.6);
  q.addColorStop(0, '#f0fdff');
  q.addColorStop(.3, '#78d6f4');
  q.addColorStop(1, '#1a4c7c');
  g.fillStyle = q;
  g.beginPath();
  g.ellipse(cx, 8.4, 1.08, 2.4, 0, 0, 7);
  g.fill();
  g.strokeStyle = '#26304a';
  g.lineWidth = .22;
  g.stroke();
  line(cx-1, 8.9, cx+1, 8.9, .2, '#26304a');
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.beginPath();
  g.ellipse(cx-.4, 7.4, .25, .75, -.2, 0, 7);
  g.fill();
  line(cx-1.3, 11.5, cx+1.3, 11.5, .14);
  g.restore();
  // sombreado por inclinación
  if(bk) {
    g.setTransform(K, 0, 0, K, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    const d = Math.abs(rf), q2 = g.createLinearGradient(0, 0, L, 0);
    const lit = 'rgba(255,255,255,'+(d*.45)+')', dk = 'rgba(8,12,36,'+(d*.8)+')';
    q2.addColorStop(0, bk>0 ? lit: dk);
    q2.addColorStop(.5, 'rgba(0,0,0,0)');
    q2.addColorStop(1, bk>0 ? dk: lit);
    g.fillStyle = q2;
    g.fillRect(0, 0, L+M*2, HH+M*2);
    g.globalCompositeOperation = 'source-over'}
  const o = mk(c.width, c.height), og = o.getContext('2d'), dk2 = tint(c, '#14101e');
  for(const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-.7, -.7], [.7, .7], [.7, -.7], [-.7, .7]])og.drawImage(dk2, a*1.6, b*1.6);
  og.drawImage(c, 0, 0);
  o.sc = 4;
  return o}
const PF = [-3, -2, -1, 0, 1, 2, 3].map(playerFrame), PFS = PF.map(f => {
  const t = tint(f, 'rgba(0,0,20,.32)');
  t.sc = 4;
  return t}
), PFW = PF.map(f => {
  const t = tint(f, '#fff');
  t.sc = 4;
  return t}
);
const PL = {width: 28, height: 26};
const MINI = S(spr(["...c", "..cb", "bbbr", "..dd"]));
const ZR = ["..hggg", "....kg", "....gg", "....gg", "hggggg", "grgggg", "kkkkgg", "....gW", "....gw", "....yv"];
const ZERO = S(spr(ZR)), RED = S(spr(sw(ZR, {g: 'r', h: 'o', k: 'R', r: 'c'}))), NIGHT = S(spr(sw(ZR, {g: 'u', h: 't', k: 'n', r: 'q'})));
const MED = S(draw(24, 20, (g, m) => {
  m(P.k, 6, 1, 6, 3);
  m(P.g, 10, 0, 2, 20);
  m(P.h, 10, 1, 1, 17);
  m(P.g, 0, 8, 12, 4);
  m(P.k, 0, 11, 12, 1);
  m(P.h, 1, 8, 10, 1);
  m(P.t, 4, 5, 3, 10);
  m(P.s, 4, 5, 1, 9);
  m(P.y, 3, 15, 5, 1);
  m(P.W, 11, 16, 1, 3);
  m(P.r, 7, 9, 2, 2)}
));
function shipSpr(w, h, big) {
  return S(draw(w, h, (g, m) => {
    const hw = w/2, bow = h*.22;
    for(let j = 0;j<h;j++) {
      const k = j<bow ? Math.max(1, Math.round(hw*Math.pow(j/bow, .55))): j>h-3 ? hw-1: hw;
      m(P.t, hw-k, j, k, 1);
      if(k>2)m(P.s, hw-k+1, j, k-2, 1)}
    m('#8c7a5e', hw-Math.floor(hw*.55), h*.24, Math.floor(hw*.55), h*.7|0);
    m(P.u, hw-3, h*.42, 3, h*.16|0);
    m(P.e, hw-2, h*.44, 2, h*.12|0);
    m(P.d, hw-2, h*.62, 2, 4);
    if(big) {
      m(P.u, hw-5, h*.36, 5, 3);
      m(P.c, hw-1, h*.46, 1, 6);
      m(P.r, hw-3, h*.86, 3, 2)}
  }
))}
const DEST = S(shipSpr(18, 52)), BOAT = S(shipSpr(12, 30));
const AAS = S(draw(14, 14, (g, m) => {
  m('#7a6a44', 2, 0, 5, 14);
  m('#7a6a44', 0, 2, 7, 10);
  m('#9a8a5a', 3, 1, 4, 1);
  m('#3a3424', 3, 3, 4, 8)}
));
const CARR = S((() => {
  const w = 44, h = 120, c = mk(w+2, h+2), g = c.getContext('2d');
  g.translate(1, 1);
  for(let j = 0;j<h;j++) {
    const k = j<22 ? Math.max(2, Math.round(16*Math.pow(j/22, .6))): 16;
    g.fillStyle = P.t;
    g.fillRect(22-k, j, k*2, 1)}
  g.fillStyle = '#5e5a4a';
  g.fillRect(4, 12, 36, 104);
  g.fillStyle = '#4e4a3c';
  for(let j = 14;j<114;j += 4)g.fillRect(4, j, 36, 1);
  g.fillStyle = '#e8e4d0';
  for(let j = 18;j<108;j += 10)g.fillRect(21, j, 2, 5);
  g.fillStyle = '#ffe478';
  g.fillRect(6, 104, 32, 1);
  g.fillRect(6, 14, 32, 1);
  g.fillStyle = P.u;
  g.fillRect(36, 50, 8, 22);
  g.fillStyle = P.s;
  g.fillRect(37, 51, 6, 8);
  g.fillStyle = P.e;
  g.fillRect(38, 62, 4, 6);
  g.fillStyle = P.r;
  g.fillRect(39, 53, 2, 2);
  for(const [px, py] of [[9, 86], [17, 92], [9, 96], [27, 88]]) {
    g.fillStyle = P.g;
    g.fillRect(px, py, 7, 2);
    g.fillRect(px+3, py-2, 1, 6)}
  return c}
)());
function orb(c1, c2) {
  const c = mk(16, 16), g = c.getContext('2d'), q = g.createRadialGradient(7, 7, 0, 8, 8, 8);
  q.addColorStop(0, '#fff');
  q.addColorStop(.3, c2);
  q.addColorStop(.62, c1);
  q.addColorStop(.8, 'rgba(20,16,30,.9)');
  q.addColorStop(1, 'rgba(20,16,30,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 16, 16);
  c.h2 = 1;
  return c}
const EBS = [orb('#f77622', '#ffe478'), orb('#b55088', '#ffb0ea')];
/* ---------- fases de dano: 4 sprites por tipo (intacto, leve, medio, critico) ---------- */
function dmgVar(base, fase) {
  const w = base.width, h = base.height;
  const c = mk(w, h), g = c.getContext('2d');
  g.drawImage(base, 0, 0);
  const d = base.getContext('2d').getImageData(0, 0, w, h).data;
  const r = rng(fase*977 + w*31 + h*7 + 5);
  const k = Math.max(1, Math.round(Math.min(w, h)/16));    // escala del dano segun el tamano del sprite
  g.globalCompositeOperation = 'source-atop';
  const pick = () => {                                    // punto sobre el sprite (nunca al aire)
    for(let i = 0;i < 80;i++) {
      const X = (r()*(w-2))|0, Y = (r()*(h-2))|0;
      if(d[(Y*w+X)*4+3] > 40)return [X & ~1, Y & ~1]}
    return null};
  const blot = (X, Y, s, col, a) => {
    if(a !== undefined)g.globalAlpha = a;
    g.fillStyle = col;
    g.fillRect(X, Y, s, s);
    g.globalAlpha = 1};
  for(let i = 0;i < 3 + fase*3;i++) {                    // abolladuras / agujeros
    const p = pick();
    if(!p)break;
    blot(p[0], p[1], k*(1+(r()*2|0)), fase ? '#2a2028': '#4a4a58');
    if(fase)blot(p[0]+k, p[1]+k, k, '#6a3218');
    else blot(p[0]+k, p[1], k, '#ffe478')}
  if(fase >= 1)for(let i = 0;i < 1 + fase*2;i++) {       // humo
    const p = pick();
    if(!p)break;
    blot(p[0], p[1], k*(2+(r()*2|0)), fase == 1 ? '#6a6a78':'#4a4a56', .55)}
  if(fase >= 2) {                                        // motor encendido: pixel opaco mas bajo del centro
    let bx = null, bd = 1e9;
    for(let i = 0;i < 400;i++) {
      const X = (r()*(w-2))|0, Y = (r()*(h-2))|0;
      if(d[(Y*w+X)*4+3] < 40)continue;
      const dd = Math.abs(Y-(h-3))+Math.abs(X-w/2);
      if(dd < bd) { bd = dd; bx = [X & ~1, Y & ~1]}}
    if(bx) {
      blot(bx[0], bx[1], k, '#f77622');
      blot(bx[0]+k, bx[1], k, '#ffe478');
      blot(bx[0], bx[1]+k, k, '#e43b44')}
    for(let i = 0;i < 2+fase;i++) {                         // fuego en el resto del casco
      const p = pick();
      if(!p)break;
      blot(p[0], p[1], k, '#f77622');
      blot(p[0]+k, p[1], k, '#ffe478');
      blot(p[0], p[1]+k, k, '#e43b44')}}
  if(fase == 2) {                                        // partes faltantes
    g.globalCompositeOperation = 'destination-out';
    for(let i = 0;i < 3;i++) {
      const p = pick();
      if(!p)break;
      g.fillRect(p[0], p[1], k*(1+(r()*3|0)), k*(1+(r()*3|0)))}
    g.globalCompositeOperation = 'source-over'}
  c.h2 = base.h2;
  c.sc = base.sc;
  return c}
function dmgSprites(spr) {                               // cache: se generan una vez, nunca por frame
  const v = [spr.hd];
  for(let f = 1;f < 4;f++)v.push(dmgVar(spr.hd, f));
  spr.dmg = v;
  return spr}
for(const s of [ZERO, RED, NIGHT, MED, DEST, BOAT, AAS, CARR]) dmgSprites(s);
/* frames de explosion: blob REDONDO con alfa correcto y SIN marco rectangular.
   El pipeline anterior (S -> outline) hacia dos cosas: el radio del frame 3 cubria
   el lienzo entero (con lo cual la explosion salia cuadrada) y outline() dibujaba
   un recuadro oscuro de 1 px alrededor de toda la caja del sprite. */
const EXP = [0, 1, 2, 3].map(i => {
  const c = mk(24, 24), g = c.getContext('2d'), R = 3.2+i*2.1;
  for(let j = 0;j<24;j++)for(let k = 0;k<24;k++) {
    const dx = k+.5-12, dy = j+.5-12, d = Math.sqrt(dx*dx+dy*dy), an = Math.atan2(dy, dx), n = Math.sin(an*7+i*2.1)*.09+Math.sin(an*13-i)*.05, rr = R*(1+n);
    if(d<rr) {
      const q = d/rr;
      g.fillStyle = q<.28 ? (i ? '#ffe478': '#ffffff'): q<.55 ? '#feae34': q<.82 ? '#f77622': '#a22633';
      g.fillRect(k, j, 1, 1)}
  }
  const s = shade(scale2x(c));
  s.hd = s;
  return s});

/* ---------- icono de la accion unica: P-38 dentro del aro de loop ----------
   Grilla de 24x25 px: aro de trayectoria (radio 9) con estela degradada
   (rojo oscuro -> naranja -> amarillo) y cabeza clara arriba a la derecha,
   P-38 de 9x7 en el centro, 3 marcas de velocidad fuera del aro y contorno
   oscuro de 1 px. Se genera una sola vez (cacheado) y se reutiliza en el
   boton tactil, el contador del HUD y el item de carga. */
const ICOACC = (() => {
  const AW = 24, AH = 25, PAD = 1, c = mk(AW+PAD*2, AH+PAD*2), g = c.getContext('2d');
  const CX = 12, CY = 12.5;
  const STOPS = [[162,38,51],[247,118,34],[254,174,52],[255,246,200]];
  const estela = t => {
    let i = 0;
    while(i < 2 && t > (i+1)/3) i++;
    const u = Math.max(0, Math.min(1, (t-(i+1)/3)*3)), a = STOPS[i], b = STOPS[i+1];
    return 'rgb('+a.map((v, k) => Math.round(v+(b[k]-v)*u)).join(',')+')'};
  const px = (i, j, cc) => {
    g.fillStyle = cc;
    g.fillRect(i+PAD, j+PAD, 1, 1)};
  const A0 = 10*Math.PI/180, A1 = 310*Math.PI/180;    // cola (10) -> cabeza (310, arriba der.)
  for(let j = 0; j < AH; j++)for(let i = 0; i < AW; i++) {
    const dx = i+.5-CX, dy = j+.5-CY, d = Math.hypot(dx, dy);
    let a = Math.atan2(dy, dx);
    if(a < A0) a += 2*Math.PI;
    if(a > A1) continue;
    const t = (a-A0)/(A1-A0), w = t > .55 ? 2 : 1;   // 2 px de grosor en el tramo brillante
    if(d > 9.5-w && d <= 9.5) px(i, j, estela(t))}
  const PLANE = ['....w....', '...www...', '.r.wbw.r.', 'wwwwwwwww', '.s.www.s.', '.s..w..s.', '...sss...'];
  const PC = {w: '#e6ebf5', s: '#9aa7c0', b: '#3fa9e0', r: '#e43b44'};
  PLANE.forEach((row, j) => [...row].forEach((ch, i) => {
    if(ch != '.') px(8+i, 9+j, PC[ch])}));
  // 3 marcas de velocidad, fuera del aro (arriba a la izquierda)
  [[2,5], [3,5], [3,3], [4,3], [5,1], [6,1]].forEach(m => px(m[0], m[1], '#ffe478'));
  const s = scale2x(outline(c));                     // contorno oscuro de 1 px de la grilla
  s.sc = 2;                                         // 2x: 1 px de arte = 1 px logico
  return s})();

