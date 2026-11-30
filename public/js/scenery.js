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
const SAND = [RGB('#f2dfa6'), RGB('#c9a86a')], SHAL = RGB('#b4eef2');
function island(w, h, r, li) {
  const f = field(w, h, 9, r), G = (li == 2 ? ['#6b7a3a', '#9aaa52', '#3e4c22']: li == 3 ? ['#24403a', '#3e6656', '#122420']: ['#3f8a3a', '#72c252', '#245a2a']).map(RGB);
  const c = bmp(w, h, (i, j) => {
    const v = f(i, j);
    if(v <= 0)return;
    if(v<2.5) {
      const c = SHAL;
      return[c[0], c[1], c[2], v/2.5*120]}
    const lit = cl01((v-f(i-1.5, j-1.5))*.9), sh = cl01((v-f(i+1.5, j+1.5))*.9);
    if(v<4.8) {
      const c = mixc(SAND[0], SAND[1], cl01((v-2.5)/2.3)*.6+sh*.4);
      return c}
    const n = Math.sin(i*1.1+Math.sin(j*.7)*2)*Math.sin(j*1.05+Math.cos(i*.6)*2);
    let c = mixc(G[0], G[2], cl01((v-5)/14)*.6);
    if(n>.35)c = mixc(c, G[1], cl01((n-.35)*2.5)*(.5+lit*.5));
    else if(n<-.4)c = mixc(c, G[2], .45);
    c = mixc(c, G[1], lit*.35);
    c = mixc(c, G[2], sh*.35);
    return c}
  ,
  li == 1 ? g => {
    for(let k = 0;k<7;k++) {
      const px = r()*w|0, py = r()*h|0;
      if(f(px, py)>7) {
        g.fillStyle = 'rgba(0,0,0,.3)';
        g.fillRect(px-1.5, py+.5, 6, 2.5);
        for(const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [2, -2], [-2, 2]]) {
          g.strokeStyle = '#245a1e';
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px+dx, py+dy);
          g.stroke();
          g.strokeStyle = '#8ccc52';
          g.lineWidth = .6;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px+dx*.8, py+dy*.8);
          g.stroke()}
        g.fillStyle = '#6a4a2a';
        g.fillRect(px-.5, py-.5, 1, 1)}
    }
  }
  : null);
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
function coast() {
  const sh = [], rr = rng(77);
  for(let r = 0;r<CH;r++)sh.push(Math.round(shoreF(r)));
  const o = bmp(W, CH, (i, j) => {
    const s = shoreF(j), a = j*Math.PI*2/CH;
    if(i>s+9)return;
    if(i>s) {
      const t = (i-s)/9;
      return i<s+1 ? [245, 252, 255, 190]: [175, 236, 242, (1-t)*110]}
    if(i>s-7) {
      const c = mixc(SAND[0], SAND[1], (s-i)/7*.5+(i>s-1.5?.5: 0));
      return c}
    const rd = s*.42+6*Math.sin(a*4);
    if(Math.abs(i-rd-2.5)<2.5) {
      return mixc(RD[1], RD[0], Math.abs(i-rd-2.5)/2.5)}
    const n = Math.sin(i*.9+a*40)*Math.cos(i*.37-a*29), m = Math.sin(i*1.7+a*80)*Math.sin(i*.5-a*60);
    let c = mixc(LG[1], n>0 ? LG[2]: LG[0], Math.abs(n));
    if(m>.5)c = mixc(c, LG[2], .5);
    if(m<-.6)c = mixc(c, LG[0], .6);
    return c}
  ,
  g => {
    for(let k = 0;k<14;k++) {
      const r = 30+rr()*570|0, s = sh[r], X = 8+rr()*Math.max(8, s-36)|0;
      if(rr()<.55) {
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(X+2, r+2, 11, 9);
        g.fillStyle = '#14101e';
        g.fillRect(X-.5, r-.5, 12, 10);
        g.fillStyle = '#9a9aa4';
        g.fillRect(X, r, 11, 9);
        g.fillStyle = '#a2382e';
        g.fillRect(X, r, 11, 4.5);
        g.fillStyle = '#d86a5a';
        g.fillRect(X, r, 11, 1);
        g.fillStyle = '#6a2620';
        g.fillRect(X, r+4, 11, .5);
        g.fillStyle = '#3a3a48';
        g.fillRect(X+2, r+6, 2, 2);
        g.fillRect(X+7, r+6, 2, 2)} else {
        const q = g.createRadialGradient(X+6, r+5, 0, X+6, r+5, 10);
        q.addColorStop(0, 'rgba(255,200,80,.7)');
        q.addColorStop(1, 'rgba(255,90,30,0)');
        g.fillStyle = q;
        g.fillRect(X-4, r-5, 20, 20);
        for(let z = 0;z<40;z++) {
          g.fillStyle = ['#fff3a0', '#feae34', '#f77622', '#e43b44', '#2a2028', '#2a2028'][rr()*6|0];
          g.fillRect(X+rr()*12, r+rr()*9, 1+rr(), 1+rr())}
      }
    }
  }
  );
  o.sh = sh;
  return o}
const cr = rng(42), CLD = [0, 1, 2, 3, 4].map(() => cloud(50+cr()*40|0, 24+cr()*16|0, cr));
function seaTile(L) {
  const A = RGB(L.sea), B = RGB(L.s2), C = RGB(L.s3), r = rng(7);
  return bmp(64, 64, (i, j) => {
    const a = i/64*Math.PI*2, b = j/64*Math.PI*2, v = Math.sin(a*2+Math.sin(b*2)*1.5)*Math.sin(b*3+Math.cos(a)*1.2)*.7+.3*Math.sin(a*5-b*4);
    let c = mixc(A, B, Math.pow(cl01(v*.5+.5), 1.6));
    if(v>.62)c = mixc(c, C, cl01((v-.62)/.38)*.85);
    const dth = BAY[j&3][i&3]/16, t = v*.5+.5;
    if(t<.34&&dth<.10)c = mixc(c, A, .22);
    else if(t<.58&&dth>.90)c = mixc(c, C, .18);
    return c}
  , g => {
    for(let i = 0;i<46;i++) {
      const X = r()*64, Y = r()*64, w = 1+r()*5;
      g.fillStyle = r()<.55 ? L.s2: L.s3;
      for(const o of [0, -64])g.fillRect(X+o, Y, w, 1)}
    for(let i = 0;i<14;i++) {
      const X = r()*64, Y = r()*64;
      g.fillStyle = '#ffffff';
      g.fillRect(X, Y, 1, 1);
      g.fillStyle = L.s3;
      g.fillRect(X, Y+1, 1, 1)}
  }
)}
