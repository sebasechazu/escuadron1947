/* Escuadron 1947 - render
   Dibujo del mundo: mar, decorados, enemigos, jugador, jefe y efectos.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- render ---------- */
const hp2 = v => Math.round(v*2)/2;
function ds(c, X, Y, rot = 0, sx = 1, sy = 1) {
  if(c.hd)c = c.hd;
  const k = c.sc||(c.h2 ? 2: 1), w = c.width/k, h = c.height/k;
  X = hp2(X);
  Y = hp2(Y);
  if(!rot&&sx == 1&&sy == 1) {
    x.drawImage(c, X-w/2, Y-h/2, w, h);
    return}
  x.save();
  x.translate(X, Y);
  x.rotate(rot);
  x.scale(sx, sy);
  x.drawImage(c, -w/2, -h/2, w, h);
  x.restore()}
const dimg = (c, X, Y) => x.drawImage(c.hd, X, Y, c.width, c.height);
function tx(s, X, Y, col = '#fff', sz = 8, al = 'center') {
  x.font = sz+'px "Press Start 2P",monospace';
  x.textAlign = al;
  x.fillStyle = '#14101e';
  x.fillText(s, X+1, Y+1);
  x.fillStyle = col;
  x.fillText(s, X, Y)}
function turret(X, Y, big) {
  const a = Math.atan2(pl.y-Y, pl.x-X)-Math.PI/2, R0 = big ? 5: 4.5;
  x.fillStyle = '#14101e';
  x.beginPath();
  x.arc(X, Y, R0, 0, 7);
  x.fill();
  x.fillStyle = '#55556a';
  x.beginPath();
  x.arc(X, Y, R0-1, 0, 7);
  x.fill();
  x.fillStyle = '#9a9aae';
  x.beginPath();
  x.arc(X-1, Y-1, 1.6, 0, 7);
  x.fill();
  x.save();
  x.translate(X, Y);
  x.rotate(a);
  x.fillStyle = '#14101e';
  x.fillRect(-1.25, 0, 2.5, big ? 10: 7.5);
  x.fillStyle = '#7a7a8a';
  x.fillRect(-.5, 1, 1, big ? 8.5: 6);
  x.restore()}
/* estela en pixel art (1 px logico): espuma de proa en la punta de abajo y dos brazos en V
   que se abren hacia arriba, detras del barco, con huecos que se mueven */
function wake(X, Y, w, h) {
  const top = Math.round(Y-h/2), bot = Math.round(Y+h/2), hw = Math.round(w/2)-1, t = Math.floor(T*18);
  x.fillStyle = '#eef6ff';
  for(let i = 0;i<12;i++) {                             // V: dos brazos que se abren hacia arriba
    const s = (i*5+t)%32;
    if(s > 24||(i+t)%4 == 0)continue;
    const d = 1+s*.5;
    x.globalAlpha = Math.max(.3, .9-s*.025);
    x.fillRect(X-hw-d, top-s, 2, 1);
    x.fillRect(X+hw+d-2, top-s, 2, 1)}
  x.globalAlpha = .9;
  for(let i = 0;i<5;i++) {                              // espuma de proa: un arco quebrado en la punta
    const k = i-2;
    x.fillRect(X+k*3-1, bot+1+(i == 2 ? 1: 0), 2, 1);
    x.fillRect(X+k*4-1, bot-1-Math.abs(k)*2, 2, 1)}
  x.globalAlpha = 1}
function drawSea() {
  const o = hp2(scroll%SH), o2 = hp2((scroll*1.3)%SH);      // mar prerenderizado de 256x960: se envuelve sin costura
  x.drawImage(SEA.hd, 0, o-SH, W, SH);
  x.drawImage(SEA.hd, 0, o, W, SH);
  x.drawImage(SEA.crest.hd, 0, o2-SH, W, SH);             // oleaje: crestas que se mueven con otro ritmo
  x.drawImage(SEA.crest.hd, 0, o2, W, SH);
  for(let i = 0;i<28;i++) {
    const X = (i*73.3)%W, Y = ((i*131.7)+scroll)%H, a = Math.sin(T*2.5+i*1.7);
    if(a>.6) {
      x.globalAlpha = (a-.6)*2.2;
      x.fillStyle = '#fff';
      x.fillRect(X-.5, Y, 2, 1);
      x.fillRect(X, Y-.5, 1, 1.5);
      x.globalAlpha = 1}
  }
}
const dmgFase = (hp, max) => {                    // 4 fases segun % de vida: >76 intacto, >51 leve, >26 medio, resto critico
  if(max <= 1)return 0;                          // 1 HP: nada que mostrar
  const u = hp/max;
  return u > .76 ? 0: u > .51 ? 1: u > .26 ? 2: 3};
function drawEnemy(e) {
  const D = e.D, s = e.fl>0 ? e.spr.f: e.spr.dmg[dmgFase(e.hp, e.max)];
  if(D.props) {
    x.save();
    x.translate(hp2(e.x), hp2(e.y));
    x.rotate(e.rot);
    const w = e.spr.width, h = e.spr.height;
    x.drawImage(s, -w/2, -h/2, w, h);
    for(const q of D.props)prop(q[0], q[1], .5);
    x.restore()} else
  ds(s, e.x, e.y, e.rot);
  if(e.turN)for(let i = 0;i<e.turN;i++){const q = D.tur[i]; turret(e.x+q[0], e.y+q[1])}}
function prop(X, Y, k = 1) {
  x.save();
  x.translate(X, Y);
  x.scale(k, k);
  x.globalAlpha = .3;
  x.fillStyle = '#eef2fa';
  x.beginPath();
  x.ellipse(0, 0, 5.5, 1.4, 0, 0, 7);
  x.fill();
  x.globalAlpha = .9;
  x.fillStyle = '#14101e';
  const c = Math.abs(Math.cos(T*47))*5.5;
  x.fillRect(-c, -.5, c*2, 1);
  x.fillStyle = '#feae34';
  x.beginPath();
  x.arc(0, 0, 1.2, 0, 7);
  x.fill();
  x.restore();
  x.globalAlpha = 1}
function pframe() {
  return Math.max(0, Math.min(6, Math.round((pl.bk||0)+3)))}
function drawPlayer(ps, pc) {
  const fi = pframe(), rf = (pl.bk||0)/3, bx = 1-Math.abs(rf)*.26;   // sin arte por inclinacion: el avion se angosta al inclinarse
  x.save();
  x.translate(hp2(pl.x), hp2(pl.y));
  x.scale(ps*bx, ps*pc);
  x.imageSmoothingEnabled = true;
  x.drawImage(pl.flash>0 ? PFW[fi]: PF[fi], -14, -13, 28, 26);
  x.imageSmoothingEnabled = false;
  prop(-5.5+rf*1.3, -7.9, .62);
  prop(5.5+rf*1.3, -7.9, .62);
  for(const s2 of [-1, 1]) {
    const ex = s2*5.5+rf*1.3, f = .55+Math.sin(T*40+s2)*.25, q = x.createRadialGradient(ex, 3.6, 0, ex, 3.6, 2.2);
    q.addColorStop(0, 'rgba(255,240,180,'+f+')');
    q.addColorStop(1, 'rgba(255,120,40,0)');
    x.fillStyle = q;
    x.fillRect(ex-2.5, 1.2, 5, 5)}
  const on = Math.floor(T*2.5)%2;
  for(const [s2, c] of [[-1, '255,60,60'], [1, '80,255,120']]) {
    const a = on?.95: .25, q = x.createRadialGradient(s2*10.9, -.6, 0, s2*10.9, -.6, 2.4);
    q.addColorStop(0, 'rgba('+c+','+a+')');
    q.addColorStop(1, 'rgba('+c+',0)');
    x.fillStyle = q;
    x.fillRect(s2*10.9-2.5, -3, 5, 5)}
  if(pl.mf>0) {
    const q = x.createRadialGradient(0, -11, 0, 0, -11, 5);
    q.addColorStop(0, '#fff');
    q.addColorStop(.5, '#ffe478');
    q.addColorStop(1, 'rgba(255,170,50,0)');
    x.fillStyle = q;
    x.fillRect(-6, -16, 12, 10)}
  x.restore()}
function drawBoss(b) {
  const u = b.dying>0 ? 1-b.dying/DIE: 0, s = b.sea ? 1-u*.15: 1-u*.4, r = b.sea ? 0: u*.5*b.rd, ww = b.w/2, hh = b.h/2;
  if(b.sea&&!b.dying)wake(b.x, b.y, b.w, b.h);
  x.save();
  x.translate(hp2(b.x), hp2(b.y));
  x.rotate(r);
  x.scale(s, s);
  x.drawImage(b.spr.dmg[dmgFase(b.hp, b.max)], -ww, -hh, ww*2, hh*2);
  if(b.fl>0) {
    x.globalAlpha = .55;
    x.drawImage(b.spr.f, -ww, -hh, ww*2, hh*2)}
  if(u>0) {
    x.globalAlpha = Math.min(.7, u*.9);
    x.drawImage(b.spr.k, -ww, -hh, ww*2, hh*2)}
  x.globalAlpha = 1;
  if(b.eng&&!b.dying&&!b.spr.arte)for(const e of b.eng)prop(e[0], e[1]);
  x.restore();
  if(b.sea&&!b.dying)for(const q of BT)turret(b.x+q[0], b.y+q[1], 1)}
function world() {
  const L = LV[lvl];
  x.save();
  x.beginPath();                     // el mundo se recorta al area de juego: nunca invade las franjas
  x.rect(0, HTOP, W, H);
  x.clip();
  x.translate(0, HTOP);              // las coordenadas del mundo no cambian
  if(shake>0)x.translate((rnd()-.5)*shake|0, (rnd()-.5)*shake|0);
  drawSea();
  if(lvl == 3)for(let i = 0;i<6;i++) {
    const y = ((scroll*1.5+i*64)%(H+64))-32|0;
    x.fillStyle = 'rgba(0,0,12,.2)';
    x.fillRect(0, y, W, 10);
    x.fillStyle = 'rgba(200,220,255,.2)';
    for(let X = (i*37)%16;X<W;X += 16)x.fillRect(X, y-1, 8, 1)}
  if(COAST) {
    const off = hp2(scroll%CH);
    x.drawImage(COAST.hd, 0, off-CH, W, CH);
    x.drawImage(COAST.hd, 0, off, W, CH)}
  for(const o of gr)dimg(o.c, o.x, hp2(o.y));
  for(const e of en)if(e.D.ground&&e.t >= 0&&e.hp>0) {
    if(e.type != 'aa')wake(e.x, e.y, lw(e.spr), lh(e.spr));
    drawEnemy(e)}
  if(boss&&boss.sea)drawBoss(boss);
  for(const o of cl)if(!o.hi&&o.c.s) {                 // sombra de las nubes bajas sobre el agua
    x.globalAlpha = .2;
    dimg(o.c.s, o.x+8, hp2(o.y)+12)}
  for(const o of cl)if(!o.hi) {
    x.globalAlpha = .88;
    dimg(o.c, o.x, hp2(o.y))}
  x.globalAlpha = 1;
  for(const e of en)if(!e.D.ground&&e.t >= 0&&e.hp>0)ds(e.spr.s, e.x+10, e.y+14, e.rot);
  if(boss&&!boss.sea&&!boss.dying)ds(boss.spr.s, boss.x+18, boss.y+26);
  const showP = st != 'title'&&pl.dead <= 0&&!(pl.inv>0&&Math.floor(T*14)%2);
  let ps = supScale(), pc = 1;
  if(st == 'go')ps = 1+Math.min(1, goT/GOF)*.55;      // el avion crece al acelerar
  if(pl.roll>0) {
    const u = 1-pl.roll;
    ps = 1+Math.sin(u*Math.PI)*.6;
    pc = Math.cos(u*Math.PI*2)}
  if(showP) {
    x.imageSmoothingEnabled = true;
    ds(PFS[pframe()], pl.x+6+ps*6+(ps-1)*30, pl.y+10+ps*6+(ps-1)*40, 0, ps, ps*pc);
    x.imageSmoothingEnabled = false}
  for(const e of en)if(!e.D.ground&&e.t >= 0&&e.hp>0)drawEnemy(e);
  if(boss&&!boss.sea)drawBoss(boss);
  if(kd)drawKaneda();        // rival del duelo
  if(intro)drawIntro();      // cartel del piloto: debajo del avion del jugador
  if(showP)drawPlayer(ps, pc);
  for(const o of cl)if(o.hi) {
    x.globalAlpha = .42;
    dimg(o.c, o.x, hp2(o.y))}
  x.globalAlpha = 1;
  if(L.tint) {
    x.fillStyle = L.tint;
    x.fillRect(0, 0, W, H)}
  if(L.rain) {
    x.fillStyle = 'rgba(170,200,255,.5)';
    for(let i = 0;i<60;i++) {
      const X = (i*53+T*60)%W|0, Y = (i*97+T*430)%H|0;
      x.fillRect(X, Y, .5, 5)}
  }
  for(const o of it) {
    const X = hp2(o.x), Y = hp2(o.y), rem = Math.max(0, o.ttl-o.t), last = rem < 2;
    const on = !last || Math.floor((2-rem)/(.09+rem*.17))%2 == 0;   // parpadeo que acelera al caducar
    const cc = o.k == 'P' ? ['#ff8a5a', '#e43b44', '#7a1a24']: o.k == 'C' ? ['#d7bcff', '#7a4bd0', '#2a1550']: o.k == 'L' ? ['#c8ffd8', '#3fbf6a', '#124a28']: ['#fff3a0', '#feae34', '#8a5a10'];
    const im = SPI && SPI[o.k], s = o.k == 'C' ? 24: 16;       // pieza PNG del item (etapa 4c: P, M, C y L)
    if(on && o.k == 'C') {                    // aura pulsante: distingue el item de carga
      const p = .5+.5*Math.sin(T*6);
      x.globalAlpha = .3+.35*p;
      x.strokeStyle = '#ffe478';
      x.lineWidth = 1.5;
      x.beginPath();
      x.arc(X, Y, 12.5+p*1.5, 0, 7);
      x.stroke();
      x.globalAlpha = 1}
    if(on && im)x.drawImage(im, X-s/2, Y-s/2, s, s);
    else if(on) {
      const big = o.k == 'C';                 // el item de carga lleva el icono del P-38
      x.fillStyle = '#14101e';
      x.beginPath();
      x.arc(X, Y, big ? 11.5: 7.5, 0, 7);
      x.fill();
      const q = x.createRadialGradient(X-2.5, Y-2.5, .5, X, Y, big ? 10: 7);
      q.addColorStop(0, '#fff');
      q.addColorStop(.3, cc[0]);
      q.addColorStop(.75, cc[1]);
      q.addColorStop(1, cc[2]);
      x.fillStyle = q;
      x.beginPath();
      x.arc(X, Y, big ? 10: 6.5, 0, 7);
      x.fill();
      if(o.k == 'L')x.drawImage(MINI.hd, X-7, Y-4.2, 14, 8.4);   // mini-avion del 1UP
      else if(o.k == 'C')ds(ICOACC, X, Y, 0, .8, .8)
      else tx(o.k == 'M' ? '$': o.k, X+.5, Y+4, '#fff', 8)}
    if(last) {                            // aro que se achica: avisa que va a caducar
      x.globalAlpha = .85;
      x.strokeStyle = '#fff';
      x.lineWidth = 1;
      x.beginPath();
      x.arc(X, Y, (o.k == 'C' ? 11.5: 7.5)+rem*2.2, 0, 7);
      x.stroke();
      x.globalAlpha = 1}}
  for(const b of pb) {
    if(b.ms) {
      x.save();
      x.translate(b.x, b.y);
      x.rotate(Math.atan2(b.vy, b.vx)+Math.PI/2);
      const q = x.createRadialGradient(0, 4, 0, 0, 4, 3);
      q.addColorStop(0, '#fff');
      q.addColorStop(.5, '#feae34');
      q.addColorStop(1, 'rgba(247,118,34,0)');
      x.fillStyle = q;
      x.fillRect(-3, 1, 6, 7);
      x.fillStyle = '#14101e';
      x.fillRect(-1.25, -3.5, 2.5, 6.5);
      x.fillStyle = '#c8d0dc';
      x.fillRect(-.75, -3, 1.5, 5.5);
      x.fillStyle = '#e43b44';
      x.fillRect(-.75, -3.5, 1.5, 1.2);
      x.fillStyle = '#6e7a90';
      x.fillRect(-1.75, 1.5, 3.5, 1);
      x.restore();
      continue}
    if(SPB) {                              // pieza PNG, girada segun la direccion del disparo
      ds(SPB, b.x, b.y, Math.atan2(b.vy, b.vx)+Math.PI/2);
      continue}
    const g2 = b.d >= 2;
    x.fillStyle = g2 ? 'rgba(127,240,255,.35)': 'rgba(255,220,110,.35)';
    x.fillRect(b.x-(g2 ? 2.5: 1.5), b.y-5, g2 ? 5: 3, 10);
    x.fillStyle = g2 ? '#7ff0ff': '#ffe478';
    x.fillRect(b.x-(g2 ? 1.5: .75), b.y-4.5, g2 ? 3: 1.5, 8);
    x.fillStyle = '#fff';
    x.fillRect(b.x-.5, b.y-4, 1, 5)}
  for(const b of eb) {
    const c = SPE ? SPE[b.c]: EBS[b.c], s = SPE ? 6: 8;   // pieza PNG de 6x6 logicos (o el orbe viejo)
    x.drawImage(c, hp2(b.x)-s/2, hp2(b.y)-s/2, s, s)}
  for(const f of fx) {
    if(f.t<0)continue;
    if(FXC.on&&(f.k == 'p'||f.k == 'sm'))continue;   // chispas y humo los dibuja la capa PixiJS
    const u = f.t/f.m;
    if(f.k == 'tr') {
      if(pl.sup>0||pl.dead>0)continue;
      x.globalAlpha = (1-u)*.45;
      x.fillStyle = '#f4f8ff';
      x.fillRect(f.x-.25, f.y, .5, 2.5);
      x.globalAlpha = 1} else
    if(f.k == 'p') {
      const z = Math.max(.5, f.z*(1-u*.6));
      x.fillStyle = pcol(u);
      x.fillRect(f.x-z/2, f.y-z/2, z, z)} else
    if(f.k == 'fb' && EXPX) {              // tira de 6 cuadros: 24x24 o 38x38 logicos segun lo que explota
      const s = f.big ? 38: 24, fr = (f.big ? EXPX.g: EXPX.c)[Math.min(5, (u*6)|0)];
      x.globalAlpha = Math.min(1, (1-u)*2.4);
      x.drawImage(fr, f.x-s/2, f.y-s/2, s, s);
      x.globalAlpha = 1} else
    if(f.k == 'fb') {
      const fr = EXP[Math.min(3, (u*4)|0)], s = 22*(f.r/9)*(.55+u*.75);
      x.globalAlpha = Math.min(1, (1-u)*2.4);
      x.drawImage(fr.hd, f.x-s/2, f.y-s/2, s, s);
      x.globalAlpha = 1} else
    if(f.k == 'sm') {
      const z = f.z*(1+u*1.6)/2;
      x.globalAlpha = (1-u)*.6;
      x.fillStyle = f.f&&u<.25 ? (u<.1 ? '#feae34': '#f77622'): u<.5 ? '#5e5e6c': '#8e8e9c';
      x.beginPath();
      x.arc(f.x, f.y, z, 0, 7);
      x.fill();
      x.globalAlpha = (1-u)*.3;
      x.fillStyle = '#c8c8d4';
      x.beginPath();
      x.arc(f.x-z*.3, f.y-z*.3, z*.5, 0, 7);
      x.fill();
      x.globalAlpha = 1} else
    if(f.k == 'nova') {
      const r = u*340;
      x.globalAlpha = .18*(1-u);
      x.fillStyle = '#b8f0ff';
      x.beginPath();
      x.arc(f.x, f.y, r, 0, 7);
      x.fill();
      x.globalAlpha = 1;
      x.lineWidth = Math.max(1, 10*(1-u));
      x.strokeStyle = '#fff';
      x.beginPath();
      x.arc(f.x, f.y, r, 0, 7);
      x.stroke();
      x.strokeStyle = '#7ff0ff';
      x.lineWidth = Math.max(1, 5*(1-u));
      x.beginPath();
      x.arc(f.x, f.y, r*.7, 0, 7);
      x.stroke()} else
    if(f.k == 'ring') {
      x.strokeStyle = u<.4 ? '#fff': '#feae34';
      x.lineWidth = 1.5*(1-u)+.5;
      x.beginPath();
      x.arc(f.x, f.y, f.r*(.3+u*1.4), 0, 7);
      x.stroke()} else
    tx(f.s, f.x, f.y, f.c, 8)}
  if(st == 'go') {                                  // lineas de velocidad del despegue
    const u = Math.min(1, goT/GOF);
    x.globalAlpha = Math.min(.5, u*.65);
    x.fillStyle = '#fff';
    for(let i = 0;i < 28;i++) {
      const X = (i*97+13)%W, Y = (i*53+T*760)%(H+80)-40, l = 8+(i%4)*7;
      x.fillRect(X, Y, 1, l*(1+u))}
    x.globalAlpha = 1}
  if(kd) {                                   // lineas de velocidad del duelo
    x.globalAlpha = .30;
    x.fillStyle = '#fff';
    for(let i = 0;i < 30;i++) {
      const X = (i*97+13)%W, Y = (i*53+T*900)%(H+80)-40, l = 10+(i%4)*8;
      x.fillRect(X, Y, 1, l)}
    x.globalAlpha = 1}
  if(flashT>0) {
    x.fillStyle = 'rgba(255,255,255,'+Math.min(.6, flashT*3)+')';
    x.fillRect(0, 0, W, H)}
  if(CHOQUES) {                                  // ?choques: contorno de la zona de choque de cada cosa
    const borde = (m, X, Y, rot = 0) => {
      if(!m||!m.c)return;
      x.save();
      x.translate(X, Y);
      if(rot)x.rotate(rot);
      x.drawImage(m.c, -m.hw, -m.hh, m.w, m.h);
      x.restore()};
    for(const e of en)if(e.t >= 0&&e.hp>0)borde(e.spr.m, hp2(e.x), hp2(e.y), e.rot);
    if(boss&&!boss.dying)borde(boss.spr.m, hp2(boss.x), hp2(boss.y));
    if(showP)borde(ZONAS.cabina, hp2(pl.x), hp2(pl.y));
    for(const o of it)borde(ZONAS.item[o.k], hp2(o.x), hp2(o.y));
    for(const b of pb)borde(ZONAS.balaJug, hp2(b.x), hp2(b.y), Math.atan2(b.vy, b.vx)+Math.PI/2);
    for(const b of eb)borde(ZONAS.balaEne[b.c], hp2(b.x), hp2(b.y));
  }
  x.restore()}
