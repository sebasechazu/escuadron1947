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
/* Dano en pixel art del mismo estilo que el sprite: quemaduras oscuras de borde irregular,
   agujeros con el borde metalico claro, chapas dobladas y, en la fase 3, humo y fuego chicos
   y partes arrancadas (la pieza se descompone). Trabaja en celdas de 1/2 logico (2 px en las
   piezas PNG a 4x, 1 px en los sprites viejos), nunca fuera de la silueta. */
function dmgVar(base, fase) {
  const w = base.width, h = base.height, u = base.sc ? 2: 1;
  const gw = Math.floor(w/u), gh = Math.floor(h/u);
  const c = mk(w, h), g = c.getContext('2d');
  g.drawImage(base, 0, 0);
  const im = g.getImageData(0, 0, w, h), d = im.data;
  const on = new Uint8Array(gw*gh);                      // celda opaca
  for(let j = 0;j<gh;j++)for(let i = 0;i<gw;i++) {
    let o = 0;
    for(let v = 0;v<u&&!o;v++)for(let q = 0;q<u;q++)if(d[((j*u+v)*w+i*u+q)*4+3] > 40) { o = 1; break; }
    on[j*gw+i] = o}
  const r = rng(fase*977 + w*31 + h*7 + 5);
  const k = Math.max(.7, Math.min(2.4, Math.min(gw, gh)/40));   // el dano escala con el sprite
  const n = v => Math.max(1, Math.round(v*k));
  const celda = (i, j, col) => {                         // pinta una celda (col = null: la arranca)
    if(i < 0||j < 0||i >= gw||j >= gh)return;
    for(let v = 0;v<u;v++)for(let q = 0;q<u;q++) {
      const o = ((j*u+v)*w+i*u+q)*4;
      if(col) { d[o] = col[0]; d[o+1] = col[1]; d[o+2] = col[2]; d[o+3] = 255; }
      else d[o+3] = 0;
    }
  };
  const pick = interior => {                             // celda opaca al azar (interior: con vecinas opacas)
    for(let t = 0;t < 160;t++) {
      const i = (r()*gw)|0, j = (r()*gh)|0;
      if(!on[j*gw+i])continue;
      if(interior&&!(i > 1&&j > 1&&i < gw-2&&j < gh-2&&on[j*gw+i-1]&&on[j*gw+i+1]&&on[(j-1)*gw+i]&&on[(j+1)*gw+i]))continue;
      return [i, j]}
    return null};
  const mancha = (ci, cj, R, col, borde) => {            // mancha de borde irregular (ruido por angulo)
    const s1 = r()*6.28, s2 = r()*6.28, R2 = Math.max(1, R);
    for(let j = -R2-1;j <= R2+1;j++)for(let i = -R2-1;i <= R2+1;i++) {
      const dd = Math.hypot(i, j), a = Math.atan2(j, i), rr = R2*(1+.34*Math.sin(a*3+s1)+.2*Math.sin(a*7+s2));
      if(dd > rr)continue;
      const x = ci+i, y = cj+j;
      if(x < 0||y < 0||x >= gw||y >= gh||!on[y*gw+x])continue;
      celda(x, y, dd > rr-1.2 && borde ? borde: col)}
  };
  const QUEM = [26, 20, 24], QUEM2 = [72, 50, 40], METAL = [206, 214, 226], SOMBRA = [54, 58, 72];
  const HUMO = [98, 98, 112], HUMO2 = [148, 148, 162], FUEGO = [247, 118, 34], FUEGO2 = [255, 228, 120], BRASA = [162, 38, 51];
  const alfa = (i, j) => i < 0||j < 0||i >= gw||j >= gh ? 0: d[(j*u*w+i*u)*4+3];
  for(let i = 0;i < n(1+fase*2);i++) {                   // quemaduras oscuras
    const p = pick(true);
    if(p)mancha(p[0], p[1], n(1.4+r()*(1+fase*.6)), QUEM, QUEM2)}
  for(let i = 0;i < n(fase);i++) {                       // agujeros con el borde metalico claro
    const p = pick(true);
    if(!p)break;
    const R = n(1.1+r()*1.2);
    mancha(p[0], p[1], R, null, null);
    for(let j = -R-2;j <= R+2;j++)for(let q = -R-2;q <= R+2;q++) {   // el borde claro queda alrededor del hueco
      const x = p[0]+q, y = p[1]+j;
      if(!on[y*gw+x]||alfa(x, y))continue;
      if(!alfa(x-1, y)||!alfa(x+1, y)||!alfa(x, y-1)||!alfa(x, y+1))celda(x, y, METAL)}
  }
  for(let i = 0;i < n(fase);i++) {                       // chapas dobladas: una linea clara y su sombra
    const p = pick(true);
    if(!p)break;
    const l = n(2+r()*2);
    for(let t = 0;t < l;t++) {
      celda(p[0]+t, p[1]+t, METAL);
      celda(p[0]+t, p[1]+t+1, SOMBRA)}
  }
  if(fase >= 2)for(let i = 0;i < n(1+fase);i++) {        // humo chico
    const p = pick(true);
    if(!p)break;
    mancha(p[0], p[1], n(1+r()), HUMO, HUMO2)}
  if(fase >= 3)for(let i = 0;i < n(3);i++) {             // fuego chico
    const p = pick(true);
    if(!p)break;
    mancha(p[0], p[1], n(1+r()*.8), FUEGO, FUEGO2);
    celda(p[0], p[1], FUEGO2);
    celda(p[0]+1, p[1]+1, BRASA)}
  if(fase >= 3)for(let i = 0;i < n(3);i++) {             // partes arrancadas: la pieza se descompone
    const p = pick(false);
    if(p)mancha(p[0], p[1], n(2+r()*2), null, null)}
  g.putImageData(im, 0, 0);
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

/* ---------- etapa 1: piezas PNG a 4x, zonas de choque por mascara y cargador ---------- */
const CHOQUES = /[?&]choques(?:[=&]|$)/.test(location.search);   // ?choques: dibuja el contorno de cada zona de choque
const ZONA_JUGADOR = 4.5;      // radio (logicos) de la zona de choque del P-38 contra balas enemigas, enemigos y jefes:
                               // hitbox de cabina, mas chica que el dibujo (como antes). 0 = todo el dibujo
const lw = s => { const t = s.hd || s; return t.width/(t.sc || (t.h2 ? 2: 1)); };   // ancho logico de un sprite
const lh = s => { const t = s.hd || s; return t.height/(t.sc || (t.h2 ? 2: 1)); };  // alto logico
function maskOf(c, rmax) {     // mascara binaria a resolucion logica desde el alfa del sprite que se dibuja
  const s = c.hd || c, k = s.sc || (s.h2 ? 2 : 1), w = Math.round(s.width/k), h = Math.round(s.height/k), px = s.width/w;
  const d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data, b = new Uint8Array(w*h);
  let rad = 0;
  for(let j = 0;j<h;j++)for(let i = 0;i<w;i++) {
    let on = 0;
    for(let v = 0;v<px&&!on;v++)for(let u = 0;u<px;u++)if(d[((j*px+v)*s.width+i*px+u)*4+3] > 40) { on = 1; break; }
    if(!on)continue;
    const r = Math.hypot(i+.5-w/2, j+.5-h/2);
    if(rmax && r > rmax)continue;
    b[j*w+i] = 1;
    if(r > rad)rad = r;
  }
  const m = {w, h, b, hw: w/2, hh: h/2, rad: rad+.71};
  if(CHOQUES) {                                    // contorno de la zona (1 logico) para el modo ?choques
    const o = mk(w, h), g = o.getContext('2d');
    g.fillStyle = '#ff2a4a';
    for(let j = 0;j<h;j++)for(let i = 0;i<w;i++) {
      if(!b[j*w+i])continue;
      if((i > 0&&b[j*w+i-1])&&(i < w-1&&b[j*w+i+1])&&(j > 0&&b[(j-1)*w+i])&&(j < h-1&&b[(j+1)*w+i]))continue;
      g.fillRect(i, j, 1, 1);
    }
    m.c = o;
  }
  return m;
}
/* choque de dibujo contra dibujo: celdas solidas de A contra la mascara de B.
   Descarte rapido por circulo (radio de cada mascara) y confirmacion celda a celda. */
function hitMask(A, ax, ay, arot, B, bx, by, brot) {
  const dx = bx-ax, dy = by-ay, rr = A.rad+B.rad;
  if(dx*dx+dy*dy > rr*rr)return false;
  const ca = Math.cos(arot), sa = Math.sin(arot), cb = Math.cos(brot), sb = Math.sin(brot);
  for(let j = 0;j<A.h;j++) {
    const oy = j+.5-A.hh;
    for(let i = 0;i<A.w;i++) {
      if(!A.b[j*A.w+i])continue;
      const ox = i+.5-A.hw, wx = ox*ca-oy*sa-dx, wy = ox*sa+oy*ca-dy;
      const lx = Math.floor(wx*cb+wy*sb+B.hw), ly = Math.floor(-wx*sb+wy*cb+B.hh);
      if(lx >= 0&&ly >= 0&&lx < B.w&&ly < B.h&&B.b[ly*B.w+lx])return true;
    }
  }
  return false;
}
const lienzo = (w, h, fn) => {
  const c = mk(w, h);
  fn(c.getContext('2d'));
  return c};
const png4 = im => {                               // pieza PNG a 4x como sprite (sc=4: 1 px de arte = 1/4 de logico)
  const c = lienzo(im.naturalWidth, im.naturalHeight, g => g.drawImage(im, 0, 0));
  c.sc = 4;
  return c};
function setPNG(c, im, dano = true) {              // el sprite pasa a ser el PNG (mismo objeto: no se rompen las referencias)
  c.width = im.naturalWidth;
  c.height = im.naturalHeight;
  c.getContext('2d').drawImage(im, 0, 0);
  c.sc = 4;
  c.h2 = 0;
  c.hd = c;
  c.f = tint(c, '#fff');
  c.s = tint(c, 'rgba(0,0,20,.32)');
  c.k = tint(c, '#1a0e14');
  if(dano)dmgSprites(c);
  return c;
}
const tira = (im, n) => {                          // n cuadros de una tira PNG
  const w = im.naturalWidth/n, h = im.naturalHeight, v = [];
  for(let i = 0;i<n;i++) {
    const c = lienzo(w, h, g => g.drawImage(im, i*w, 0, w, h, 0, 0, w, h));
    c.sc = 4;                                       // cuadro a 4x: 24x24 o 38x38 logicos
    v.push(c);
  }
  return v};
/* zonas de choque de todo lo que choca (desde el alfa de lo que se dibuja) */
const ZONAS = {balaJug: null, balaEne: [], item: {}, jug: null, cabina: null};
let SPB = null, SPE = null, SPI = null, EXPX = null;   // bala del jugador, balas enemigas [0 normal, 1 jefe], item y tiras de explosion
function zonas() {
  for(const t in ET)ET[t].spr.m = maskOf(ET[t].spr);
  for(const k in BSPR)BSPR[k].m = maskOf(BSPR[k]);
  ZONAS.jug = maskOf(PF[3]);                        // dibujo completo: para recoger items
  ZONAS.cabina = maskOf(PF[3], ZONA_JUGADOR);      // zona de cabina: contra balas, enemigos y jefes
  ZONAS.balaJug = maskOf(SPB || lienzo(3, 9, g => g.fillRect(0, 0, 3, 9)));
  ZONAS.balaEne = [0, 1].map(i => maskOf(SPE ? SPE[i]: EBS[i]));
  const circ = (r, d) => lienzo(d, d, g => {
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(d/2, d/2, r, 0, 7);
    g.fill()});
  ZONAS.item = {P: maskOf((SPI && SPI.P) || circ(7.5, 16)), M: maskOf(circ(7.5, 16)), L: maskOf(circ(7.5, 16)), C: maskOf(circ(11.5, 24))};
}
/* ---------- cargador: las piezas PNG reemplazan a los sprites por codigo ---------- */
let listo = false;                                 // el juego no empieza hasta que las piezas estan (o fallaron)
const PIEZAS = {};
const RUTAS = {jugador: 'img/jugador.png', zero: 'img/zero.png', 'zero-rojo': 'img/zero-rojo.png', 'zero-nocturno': 'img/zero-nocturno.png',
  med: 'img/med.png', jefe: 'img/jefe.png', 'bala-jugador': 'img/bala-jugador.png', 'bala-enemiga': 'img/bala-enemiga.png',
  'bala-jefe': 'img/bala-jefe.png', 'explosion-chica': 'img/explosion-chica.png', 'explosion-grande': 'img/explosion-grande.png', item: 'img/item.png',
  'item-m': 'img/item-m.png', 'item-c': 'img/item-c.png', 'item-l': 'img/item-l.png',   // etapa 4c: los otros tres items en pixel art
  destructor: 'img/destructor.png', barco: 'img/barco.png', portaaviones: 'img/portaaviones.png', torreta: 'img/torreta.png',
  'jefe-b2': 'img/jefe-b2.png', 'jefe-b3': 'img/jefe-b3.png', 'jefe-b4': 'img/jefe-b4.png', 'jefe-b5': 'img/jefe-b5.png'};
/* etapa 4a: piezas de la interfaz (marcos del HUD, emblema del titulo y marco de panel)
   etapa 4b: retratos de los 5 pilotos y de Kaneda (presentaciones) */
const UI = {}, RUTAS_UI = {emblema: 'img/emblema.png', panel: 'img/panel.png',
  'retrato-b1': 'img/retrato-b1.png', 'retrato-b2': 'img/retrato-b2.png', 'retrato-b3': 'img/retrato-b3.png',
  'retrato-b4': 'img/retrato-b4.png', 'retrato-b5': 'img/retrato-b5.png', 'retrato-kaneda': 'img/retrato-kaneda.png'};
/* marco de 9 trozos (como la maqueta): el borde queda a 1:1 y el interior se estira; se cachea por pieza y tamano */
const MARCOS = {};
function marco9(im, w, h, b) {
  const k = im.src + '|' + w + 'x' + h + '|' + JSON.stringify(b), o = MARCOS[k];
  if(o)return o;
  const B = typeof b == 'number' ? {sup: b, inf: b, izq: b, der: b}: b;   // b: grosor del borde en logicos (numero o por lado)
  const c = mk(w*4, h*4), g = c.getContext('2d'), sw = im.naturalWidth, sh = im.naturalHeight, W2 = w*4, H2 = h*4;
  const s = B.sup*4, i = B.inf*4, l = B.izq*4, r = B.der*4;              // arriba, abajo, izquierda y derecha en px del PNG
  g.drawImage(im, 0, 0, l, s, 0, 0, l, s);
  g.drawImage(im, sw-r, 0, r, s, W2-r, 0, r, s);
  g.drawImage(im, 0, sh-i, l, i, 0, H2-i, l, i);
  g.drawImage(im, sw-r, sh-i, r, i, W2-r, H2-i, r, i);
  g.drawImage(im, l, 0, sw-l-r, s, l, 0, W2-l-r, s);
  g.drawImage(im, l, sh-i, sw-l-r, i, l, H2-i, W2-l-r, i);
  g.drawImage(im, 0, s, l, sh-s-i, 0, s, l, H2-s-i);
  g.drawImage(im, sw-r, s, r, sh-s-i, W2-r, s, r, H2-s-i);
  g.drawImage(im, l, s, sw-l-r, sh-s-i, l, s, W2-l-r, H2-s-i);
  return MARCOS[k] = c;
}
/* las nubes van aparte de PIEZAS: no son sprites de choque y tienen bordes semitransparentes */
const NUBES = {}, RUTAS_NUBES = {'nube-1': 'img/nube-1.png', 'nube-2': 'img/nube-2.png', 'nube-3': 'img/nube-3.png'};
/* motores de los jefes 2-5 donde el dibujo los muestra (logicos, relativos al centro): de ahi sale el humo */
const ENG = {b2: [[-52, 38], [52, 38], [-28, 38], [28, 38]], b3: [[-51, 38], [51, 38], [-30, 38], [30, 38]],
  b4: [[-59, -36], [59, -36], [-30, -36], [30, -36]], b5: [[-68, 24], [68, 24], [-46, 28], [46, 28], [-24, 32], [24, 32], [-115, -3], [115, -3]]};
function setNube(c, im) {                           // nube PNG a 4x con la misma logica de dibujo que las de codigo + su sombra
  const k = lienzo(im.naturalWidth, im.naturalHeight, g => g.drawImage(im, 0, 0));
  c.width = im.naturalWidth/4;
  c.height = im.naturalHeight/4;
  c.hd = k;
  c.h2 = 0;
  c.s = {width: c.width, height: c.height, hd: tint(k, 'rgba(0,0,20,.6)')};
}
function cargarPiezas() {
  const carga = (n, ruta, destino) => new Promise(res => {
    const im = new Image();
    im.onload = () => im.decode().then(() => { destino[n] = im; res(); }, res);
    im.onerror = res;                               // si una pieza falla, queda el sprite viejo de esa pieza
    im.src = ruta;
  });
  return Promise.all([...Object.keys(RUTAS).map(n => carga(n, RUTAS[n], PIEZAS)), ...Object.keys(RUTAS_NUBES).map(n => carga(n, RUTAS_NUBES[n], NUBES)), ...Object.keys(RUTAS_UI).map(n => carga(n, RUTAS_UI[n], UI))]).then(() => {
    const P = PIEZAS, N = NUBES;
    if(P.jugador) {
      const p = setPNG(PF[3], P.jugador, false);
      for(let i = 0;i<PF.length;i++) {              // sin arte por inclinacion: la misma imagen con la deformacion de render.js
        PF[i] = p;
        PFS[i] = p.s;
        PFW[i] = p.f;
        KDF[i] = redPlane(p);
      }
    }
    for(const [n, t] of [['zero', 'zero'], ['zero-rojo', 'red'], ['zero-nocturno', 'night'], ['med', 'heavy']]) {
      if(!P[n])continue;
      setPNG(ET[t].spr, P[n]);
      ET[t].props = null;                           // las helices ya estan en el arte
    }
    if(P.jefe) {
      setPNG(BS1, P.jefe);
      BS1.eng = null;                               // idem: helices en el arte
    }
    for(const [n, t] of [['destructor', 'ship'], ['barco', 'boat'], ['portaaviones', 'carrier'], ['torreta', 'aa']]) {
      if(P[n])setPNG(ET[t].spr, P[n]);
    }
    for(const k of ['b2', 'b3', 'b4', 'b5']) {      // jefes 2-5: arte generado, motores donde el dibujo los muestra
      const n = 'jefe-' + k;
      if(!P[n])continue;
      setPNG(BSPR[k], P[n]);
      BSPR[k].eng = ENG[k];
      BSPR[k].arte = 1;                             // las helices ya estan en el arte: no se dibuja el propulsor de codigo
    }
    for(const [n, k] of [['nube-1', 0], ['nube-2', 1], ['nube-3', 2], ['nube-2', 3], ['nube-1', 4]]) {   // las 5 nubes del juego se reparten las 3 de la maqueta
      if(N[n])setNube(CLD[k], N[n]);
    }
    if(P['bala-jugador'])SPB = png4(P['bala-jugador']);
    if(P['bala-enemiga']&&P['bala-jefe'])SPE = [png4(P['bala-enemiga']), png4(P['bala-jefe'])];
    SPI = {};                                      // etapa 4c: un PNG por item (P, M, C y L)
    for(const [n, k] of [['item', 'P'], ['item-m', 'M'], ['item-c', 'C'], ['item-l', 'L']])if(P[n])SPI[k] = png4(P[n]);
    if(P['explosion-chica']&&P['explosion-grande'])EXPX = {c: tira(P['explosion-chica'], 6), g: tira(P['explosion-grande'], 6)};
    zonas();
    listo = true;
  });
}

