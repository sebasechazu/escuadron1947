/* Escuadron 1947 - enemigos y jefes
   Tipos de enemigo, oleadas, trayectorias y comportamiento de los jefes.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- enemigos ---------- */
const ET = {zero: {spr: ZERO, hp: 2, r: 6, sc: 100, shi: 3.2, props: [[0, 5]]}, night: {spr: NIGHT, hp: 2, r: 6, sc: 150, shi: 2.8, props: [[0, 5]]}, red: {spr: RED, hp: 3, r: 6, sc: 200, shi: 2.4, props: [[0, 5]]},
  heavy: {spr: MED, hp: 18, r: 11, sc: 800, shi: 1.3, norot: 1, props: [[-6.5, 5], [6.5, 5]]}, ship: {spr: DEST, hp: 20, r: 8, rh: 24, sc: 1000, shi: 1.7, norot: 1, ground: 1, tur: [[0, -18], [0, 21]]},
  boat: {spr: BOAT, hp: 6, r: 5, rh: 14, sc: 300, shi: 2.3, norot: 1, ground: 1, tur: [[0, -7]]},
  carrier: {spr: CARR, hp: 72, r: 21, rh: 58, sc: 5000, shi: 2.4, norot: 1, ground: 1, tur: [[-14, -71], [-8, 44], [14, -58], [8, 64]]},
  aa: {spr: AAS, hp: 8, r: 7, sc: 400, shi: 3, norot: 1, ground: 1, tur: [[0, 0]]}};
const shoreAt = y => {
  if(!COAST)return -99;
  const off = scroll%CH;
  return COAST.sh[(((y-off)%CH+CH)%CH)|0]}
;
const safeX = (m = 20) => {
  const s = shoreAt(-40);
  const a = Math.max(m, s+m+8);
  return a+rnd()*Math.max(4, W-m-a)}
;
const PATHS = {
  down: e => {
    e.x = e.sx;
    e.y=-20+e.t*e.sp}
  ,
  swoop: e => {
    e.x = e.sx+e.dir*Math.sin(e.t*1.1)*110;
    e.y=-20+e.t*e.sp}
  ,
  loop: e => {
    const a = e.t*1.15;
    e.y=-20+170*Math.sin(a*.5);
    e.x = e.sx+e.dir*60*(1-Math.cos(a))}
  ,
  side: e => {
    e.x = e.dir>0 ? -20+e.t*e.sp: W+20-e.t*e.sp;
    e.y = e.sy+e.t*22+Math.sin(e.t*3)*6}
  ,
  heavy: e => {
    e.x = e.sx+Math.sin(e.t*.7)*35;
    e.y = e.t<9 ? Math.min(64, -24+e.t*45): 64-(e.t-9)*45}
  ,
  ship: e => {
    e.x = e.sx;
    e.y=-MAR[e.type].h2-2+e.t*(SC-6);
    avoidLand(e, 0)}
  ,
  boat: e => {
    const off = e.dir*Math.sin(e.t*.6)*8;
    e.x = e.sx+off;
    e.y=-18+e.t*(SC-14);
    avoidLand(e, off)}
  ,
  land: e => {
    if(e.lx == null) {
      const s = shoreAt(-20);
      e.lx = 12+rnd()*Math.max(4, s-32)}
    e.x = e.lx;
    e.y=-20+e.t*SC}
};
/* ---------- carriles de mar ---------- */
/* Cada enemigo de mar ocupa un carril: no se solapa con otro barco vivo.
   El medio ancho (radio + vaiven) define el carril; el portaaviones reserva el suyo. */
/* carriles y geometria de las rutas de mar: son los de antes del arte nuevo, asi los barcos
   siguen exactamente las mismas rutas (el sprite nuevo es mas grande, el carril no cambia) */
const MAR = {ship: {half: 20, h2: 54, vr: 6}, boat: {half: 14, h2: 32, vr: 14}, carrier: {half: 46, h2: 122, vr: 6}, aa: {half: 16, h2: 16, vr: 0}};
const seaHalfOf = t => Math.max(ET[t].r, MAR[t].half) + (t == 'boat' ? 8: 0);
function seaBusy(X, halfW, self) {
  for(const o of en) {
    if(o === self || !o.D.ground || o.gone || o.hp <= 0)continue;
    if(Math.abs(o.sx - X) < seaHalfOf(o.type) + halfW + 3)return true}
  return false}
/* ---------- esquive suave de los barcos ---------- */
/* Los barcos navegan solo sobre agua. Ya no saltan de lado: miran hacia adelante (el mundo baja dy px sobre el casco)
   y desvian con anticipacion hacia el lado libre mas cercano, con una deriva lateral acotada. */
const VEV = 26;                              // px logicos/s de deriva lateral maxima: se ve como un giro, nunca como un salto
const OJO = [0, 20, 40, 60];                 // mirada hacia adelante: px de mundo que bajan sobre el casco
const hullCells = (spr, paso) => {           // celdas del casco dibujado (mascara de alfa), relativas al centro
  const m = spr.m, k = 'cells'+paso;
  if(!m[k]) {
    const c = [];
    for(let j = 0;j<m.h;j += paso)for(let i = 0;i<m.w;i += paso)if(m.b[j*m.w+i])c.push(i+.5-m.hw, j+.5-m.hh);
    m[k] = c}
  return m[k]};
const CASCO = (e, x, dy, paso = 2) => {      // ¿el casco toca tierra si el mundo ya bajo dy px?
  const c = hullCells(e.spr, paso);
  for(let k = 0;k<c.length;k += 2)if(landAt(x+c[k], e.y+c[k+1]-dy))return true;
  return false};
const carrilLibre = (e, x, paso = 2) => OJO.every(dy => !CASCO(e, x, dy, paso));
function seaX(type, m = 20) {                // carril de mar: libre ahora y en la mirada hacia adelante
  const half = seaHalfOf(type), va = type == 'boat' ? 8: 0, e = {type, spr: ET[type].spr, y: -MAR[type].h2-2};
  const ok = X => !landAt(X, 8) && !landAt(X, 24) && !landAt(X, -6) && !seaBusy(X, half) && carrilLibre(e, X) && (!va || (carrilLibre(e, X-va) && carrilLibre(e, X+va)));
  for(let i = 0; i < 48; i++) {
    const X = m+rnd()*(W-2*m);
    if(ok(X))return X}
  for(let X = m; X <= W-m; X += 2)if(ok(X))return X;
  return -1}
function avoidLand(e, off) {
  if(e.t <= 0)return;
  if(e.y+MAR[e.type].h2 <= 0)return;
  const dt = e.pt == null ? 0 : Math.min(.1, e.t-e.pt);
  e.pt = e.t;
  if(e.ax == null) { e.ax = 0; e.at = 0 }
  const half = seaHalfOf(e.type), base = e.sx+off;
  if(!carrilLibre(e, base+e.ax)) {                       // hay tierra adelante: buscar el lado libre mas cercano
    let tgt = null;
    for(let d = 2; d <= 90 && tgt == null; d += 2)for(const s of [d, -d]) {
      const x = base+e.ax+s;
      if(x < 6 || x > W-6 || seaBusy(x, half, e))continue;
      if(carrilLibre(e, x, 4) && carrilLibre(e, x)) { tgt = s; break }}
    if(tgt == null) {
      if(CASCO(e, base+e.ax, 0))e.gone = 1;              // sin salida: ultimo recurso
      e.x = base+e.ax;
      return}
    e.at = e.ax+tgt}
  if(e.at !== e.ax && dt > 0) {
    const nx = e.ax + Math.min(1, VEV*dt)*(e.at > e.ax ? 1: -1);   // nunca mas de 1 logico por cuadro
    if(!CASCO(e, base+nx, 0) && !CASCO(e, base+nx, 20))e.ax = nx;
    else if(CASCO(e, base+e.ax, 0)) { e.gone = 1; e.x = base+e.ax; return }   // encerrado: ultimo recurso
  }
  e.x = base+e.ax}
const waterX = (m = 20) => {
  for(let i = 0; i < 30; i++) {
    const x = m+rnd()*(W-2*m);
    if(!landAt(x, 8) && !landAt(x, 24) && !landAt(x, -6))return x}
  for(let x = m; x <= W-m; x += 2)if(!landAt(x, 8))return x;
  return W/2};
function add(type, p, o, delay = 0, g = 0) {
  const D = ET[type], e = Object.assign({type, D, spr: D.spr, hp: Math.max(1, Math.round(D.hp*HM[lvl])), p, t: -delay, x: -99, y: -99, rot: 0, fl: 0, sh: D.ground ? D.shi*(.4+rnd()*.6): .35+rnd()*.8, g, sp: 80, dir: 1}, o);
  e.max = e.hp;                          // HP inicial: base de las 4 fases de dano
  e.turN = D.tur ? (type == 'ship' && lvl < 3 ? 1: D.tur.length): 0;   // el destructor debuta con 1 torre
  en.push(e);
  return e}
function wave() {
  const L = LV[lvl], g=++gid, zt = lvl ? 'night': 'zero', sx = 40+rnd()*(W-80), dir = rnd()<.5 ? 1: -1, sp = 80+lvl*8;
  const wt = L.w;
  let tot = 0;
  for(const k in wt)tot += wt[k];
  let r = rnd()*tot, k = 'down';
  for(const q in wt) {
    r -= wt[q];
    if(r <= 0) {
      k = q;
      break}
  }
  if(k == 'down') {
    const n = 3+(rnd()*3|0);
    for(let i = 0;i<n;i++)add(zt, 'down', {sx: clamp(sx, 40, W-40)+(i-(n-1)/2)*16, sp}, Math.abs(i-(n-1)/2)*.22)} else
  if(k == 'swoop')for(let i = 0;i<5;i++)add(zt, 'swoop', {sx: dir>0 ? 40: W-40, dir, sp}, i*.28);
  else if(k == 'loop')for(let i = 0;i<4;i++)add(zt, 'loop', {sx: dir>0 ? 50: W-50, dir}, i*.3);
  else if(k == 'side') {
    const sy = 30+rnd()*80;
    for(let i = 0;i<5;i++)add(zt, 'side', {dir, sy, sp: 95}, i*.25)} else
  if(k == 'red')redGroup(dir, sp);
  else if(k == 'heavy')add('heavy', 'heavy', {sx});
  else if(k == 'boat') {
    const n = 2+(rnd()*2|0);
    for(let i = 0;i<n;i++) {
      const bx = seaX('boat', 16);
      if(bx < 0)continue;
      add('boat', 'boat', {sx: bx, dir}, i*.6)}} else
  if(k == 'ship') {
    const n = lvl < 3 ? 1: rnd()<.3+lvl*.08 ? 2: 1;
    for(let i = 0;i<n;i++) {
      const bx = seaX('ship', 12);
      if(bx < 0)continue;
      add('ship', 'ship', {sx: bx}, i*2.4)}} else
  if(k == 'carrier') {
    const bx = seaX('carrier', 26);
    if(bx >= 0)add('carrier', 'ship', {sx: bx})} else
  if(k == 'aa') {
    if(COAST&&shoreAt(-20)>30)add('aa', 'land', {})}
}
function redGroup(dir, sp) {
  const g=++gid;
  groups[g] = {n: 5, k: 0};
  for(let i = 0;i<5;i++)add('red', 'swoop', {sx: dir>0 ? 40: W-40, dir, sp: sp+15}, i*.25, g)}
const PT = [9, 30, 52];
let pIdx = 0;
const angP = (X, Y) => Math.atan2(pl.y-Y, pl.x-X);
function eShot(X, Y, a, sp, c = 0) {
  if(eb.length<700)eb.push({x: X, y: Y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, c})}
function aim(X, Y, sp, n = 1, gap = .2, c = 0) {
  const a = angP(X, Y);
  for(let i = 0;i<n;i++)eShot(X, Y, a+(i-(n-1)/2)*gap, sp*(1+lvl*.08), c)}
function ring(X, Y, n, sp, off = 0, c = 1) {
  for(let i = 0;i<n;i++)eShot(X, Y, off+i*Math.PI*2/n, sp*(1+lvl*.05), c)}
function shoot(e) {
  const sp = 76+lvl*10;
  if(e.type == 'heavy')aim(e.x, e.y+8, sp, 3, .25);
  else if(e.turN)for(let i = 0;i<e.turN;i++){const q = e.D.tur[i]; aim(e.x+q[0], e.y+q[1], sp, 1, 0, 1)}
  else if(!e.fired||rnd()<.58+lvl*.08) {
    e.fired = 1;
    aim(e.x, e.y, sp)}
}
function kill(e) {
  stKills++;
  addScore(e.D.sc);
  boom(e.x, e.y, e.type == 'carrier' ? 3: e.D.hp>5 ? 2: 1);
  if(e.type == 'carrier')for(let i = 0;i<4;i++)boom(e.x+(rnd()-.5)*30, e.y+(rnd()-.5)*90, 1);
  if(e.g&&groups[e.g]&&++groups[e.g].k >= groups[e.g].n-1&&!groups[e.g].done) {
    groups[e.g].done = 1;
    drop(e.x, e.y, (lvl || rnd()<.45) ? 'P': 'M')} else
  if(e.type == 'heavy')drop(e.x, e.y, cargas == 0&&rnd()<.5 ? 'C': pw<pcap()&&rnd()<(lvl ? .6: .3) ? 'P': rnd()<.4 ? 'C': 'M');
  else if(e.type == 'ship')drop(e.x, e.y, rnd()<.3 ? 'C': 'M');
  else if(e.type == 'carrier') {
    drop(e.x-8, e.y, 'C');
    drop(e.x+8, e.y, 'P')} else
  if((e.type == 'aa'||e.type == 'boat')&&rnd()<.18)drop(e.x, e.y, 'M');
  else if(rnd()<.03)drop(e.x, e.y, 'M');
  drop1UP(e.x, e.y);
  rescatePow(e)}
/* rescate de power: con el power por debajo del piso del nivel (al continuar o tras
   perder una vida), cada 10 bajas sueltan un P garantizado. El contador se reinicia
   al empezar nivel y al soltar el POW. */
function rescatePow(e) {
  if(pw >= PWMIN[lvl])return;
  if(++powKills < POW_BAJAS)return;
  powKills = 0;
  drop(e.x, e.y, 'P')}
function drop(X, Y, k) {
  // nunca fuera de pantalla ni bajo el boton de accion / la franja del HUD
  const y = clamp(Y, 26, H-90);
  it.push({x: clamp(X, 14, W-14), y, fl: iflItem(y), k, t: 0, ttl: ITEMS[k].ttl, vy: ITEMS[k].vy})}
/* 1UP: item muy raro (0.8 % por enemigo abatido), maximo 1 por nivel y nunca
   con las vidas ya en el tope. */
function drop1UP(X, Y) {
  if(upUsed || lives >= MAXLIVES)return false;
  if(rnd() > .008)return false;
  upUsed = 1;
  drop(X, Y, 'L');
  return true}
/* ---------- jefes ---------- */
/* Cada jefe tiene su propia tabla (BOSS en config.js): HP, fases, cadencia,
   velocidad de bala y de movimiento. El patron principal es distinto en N4
   (molinillo) y en N5 (tridente + furia final). */
const BSPR = {b1: BS1, b2: BS2, b3: BS3, b4: BS4, b5: BS5};
function makeBoss(k) {
  const C = BOSS[k], spr = BSPR[k], k4 = spr.sc || 1, w = spr.width/k4, h = spr.height/k4;   // medidas logicas (las piezas PNG son a 4x)
  return{k, spr, hp: C.hp, max: C.hp, ty: C.ty, x: W/2, y: -h/2, t: 0, mt: 0, on: 0, T: [1, 1.5, 2.5, 3], ph: 0, phT: 0, phF: 0, fl: 0, sea: 0, w, h, ti: 0, ts: 0, dying: 0, db: 0, sm: 0, rd: rnd()<.5 ? 1: -1, eng: spr.eng||null}
}
const DIE = 3.2;
const BT = [];
function smoke(X, Y, fire) {
  fx.push({k: 'sm', x: X+(rnd()-.5)*3, y: Y, vx: (rnd()-.5)*8, vy: -25-rnd()*15, t: 0, m: .9+rnd()*.5, z: 3+rnd()*2, f: fire})}
function escorts(t, sp) {
  const d = rnd()<.5 ? 1: -1;
  for(let i = 0;i<4;i++)add(t, 'swoop', {sx: d>0 ? 40: W-40, dir: d, sp}, i*.25)}
function bossUpd(b, dt) {
  b.t += dt;
  b.fl -= dt;
  b.phT = Math.max(0, b.phT-dt);
  b.phF = Math.max(0, b.phF-dt);
  const hp = Math.max(0, b.hp/b.max);
  b.sm -= dt;
  if(b.sm <= 0&&(hp<.6||b.dying>0)) {
    b.sm = b.dying>0?.03: hp<.3? .05: .1;
    const e = b.eng ? b.eng[rnd()<.5||hp>.3 ? 0: b.eng.length-1]: [(rnd()-.5)*b.w*.5, (rnd()-.5)*b.h*.3];
    const s = b.dying>0?.6+.4*b.dying/DIE: 1;
    smoke(b.x+e[0]*s, b.y+e[1]*s-6, hp<.3||b.dying>0)}
  if(b.dying>0) {
    b.dying -= dt;
    b.db -= dt;
    shake = Math.max(shake, 1.5);
    const u = 1-b.dying/DIE;
    b.y += (14+u*30)*dt;
    b.x += b.rd*12*dt;
    if(b.db <= 0) {
      b.db = .11;
      const s = 1-u*.4;
      boom(b.x+(rnd()-.5)*b.w*.7*s, b.y+(rnd()-.5)*b.h*.6*s, 1)}
    if(b.dying <= 0) {
      for(let i = 0;i<4;i++)boom(b.x+(rnd()-.5)*40, b.y+(rnd()-.5)*24, 3);
      flashT = .3;
      shake = 8;
      boss = null;
      st = 'clear';
      clearT = 7;
      eb = [];
      setSong('clear');
      tally = {pts: lvScore, boss: 10000*(lvl+1), roll: cargas*2000, rn: cargas, t: 0, tk: 0}}
    return}
  if(!b.on) {
    b.y += (b.ty-b.y)*Math.min(1, dt*1.6);
    if(b.ty-b.y<1.5) {
      b.y = b.ty;
      b.on = 1}
    return}
  b.mt += dt;
  const T = b.T, C = BOSS[b.k], cad = C.cad;
  T[0] -= dt*cad;
  T[1] -= dt*cad;
  T[2] -= dt*cad;
  T[3] -= dt*cad;
  b.ts -= dt*cad;
  const amp = Math.max(8, W/2-b.w/2-4)*C.amp, ease = Math.min(1, b.mt/2);
  b.x = W/2+Math.sin(b.mt*C.mv)*amp*ease;
  b.y = b.ty+Math.sin(b.mt*1.2)*7*ease;
  const nose = b.y+b.h/2-6, E = b.eng||[], f = C.fases;
  const ph = Math.min(f-1, Math.floor((1-hp)*f));   // fase actual segun la vida que le queda
  if(ph != b.ph) {
    b.ph = ph;
    T[0] = T[1] = T[2] = T[3] = .9/cad;
    eb = [];
    /* cambio de fase: se~nales discretas (nada de cartel a pantalla completa):
       destello de la barra + etiqueta pequena junto a la barra + borde rojo + sacudida suave */
    const last = ph == f-1;
    b.phT = 1.2;
    b.phF = .5;
    b.phLabel = last && b.k == 'b5' ? 'FURIA FINAL': 'FASE '+(ph+1);
    edgeT = last ? .9: .55;
    shake = Math.max(shake, last ? 5: 3);
    sfx('phase')}
  if(b.k == 'b5'&&ph == f-1&&b.dying <= 0)edgeT = Math.max(edgeT, .5);   // FURIA FINAL: borde rojo pulsante suave
  switch(b.k) {
    case'b1':                       // HALCON VERDE: rafaga dirigida y anillos
    if(T[0] <= 0) {
      aim(b.x, nose, C.bsp+lvl*4, ph ? 3: 1, .28);
      T[0] = ph ? 1.1: 1.4}
    if(ph >= 1&&T[1] <= 0) {
      ring(b.x, b.y, 8, 55, b.mt);
      T[1] = 2.6}
    break;
    case'b2':                       // GIGANTE GRIS: abanico, anillos y barrido lateral
    if(T[0] <= 0) {
      aim(b.x, nose, C.bsp+lvl*4, ph ? 7: 5, .2);
      T[0] = ph ? 1.15: 1.5}
    if(T[1] <= 0) {
      ring(b.x, b.y, ph ? 16: 12, 62, b.mt);
      T[1] = ph ? 1.9: 2.6}
    if(ph >= 1&&T[2] <= 0) {
      eShot(b.x-6, b.y+18, Math.PI/2+Math.sin(b.mt*3)*.9, 84, 1);
      eShot(b.x+6, b.y+18, Math.PI/2-Math.sin(b.mt*3)*.9, 84, 1);
      T[2] = .9}
    break;
    case'b3':                       // CONDOR: abanico, torres rapidas y espiral
    if(T[0] <= 0) {
      aim(b.x, nose, C.bsp+lvl*4, ph == 2 ? 9: ph ? 5: 7, .16);
      T[0] = ph == 2 ? 1.1: 1.4}
    if(T[1] <= 0&&E.length) {
      const e = E[b.ti++%E.length];
      aim(b.x+e[0], b.y+e[1]+4, C.bsp+6, 1, 0, 1);
      T[1] = ph == 2 ? .18: ph ? .24: .34}
    if(ph >= 1&&T[2] <= 0) {
      ring(b.x, b.y, 10, 62, b.mt);
      T[2] = ph == 2 ? 2: 2.8}
    if(ph == 2&&b.ts <= 0) {
      b.ts = .16;
      for(let i = 0;i<2;i++)eShot(b.x, b.y, b.mt*2.3+i*Math.PI, 64, 1)}
    break;
    case'b4':                       // ALA NEGRA: molinillo (espiral) + anillos + escoltas
    if(b.ts <= 0) {
      const n = ph == 0 ? 2: ph == 1 ? 2: 3;
      for(let i = 0;i<n;i++)eShot(b.x, b.y, b.mt*2.6+i*Math.PI*2/n, 66, 1);
      b.ts = ph == 0? .13: ph == 1? .12: .11}
    if(T[0] <= 0) {
      aim(b.x, nose, C.bsp+lvl*4, ph == 2 ? 5: 3, .16);
      T[0] = 1.2}
    if(ph >= 1&&T[1] <= 0) {
      ring(b.x, b.y, 14, 58, -b.mt, 0);
      T[1] = 2.4}
    if(ph == 2&&T[2] <= 0) {
      escorts('night', 112);
      T[2] = 5}
    break;
    case'b5': {const hw = b.w/2, EW = b.eng && b.eng.length ? b.eng: [[-75, 12], [75, 12], [-57, 12], [57, 12], [-39, 12], [39, 12], [-21, 12], [21, 12]];
      if(ph == 0) {                 // abanico ancho + anillos
        if(T[0] <= 0) {
          aim(b.x, nose, C.bsp+lvl*4, 9, .14);
          T[0] = 1.1}
        if(T[1] <= 0) {
          ring(b.x, b.y, 16, 60, b.mt);
          T[1] = 2.2}
      } else
      if(ph == 1) {                 // tridente: tres haces que barren el mar
        if(T[0] <= 0) {
          aim(b.x, nose, C.bsp+lvl*4, 5, .16);
          T[0] = 1.3}
        if(T[1] <= 0) {
          for(const s of [-1, 0, 1])for(const d of [-1, 1])
            eShot(b.x+s*hw*.5, b.y+10, Math.PI/2+d*.55+Math.sin(b.mt*2.4)*.5, 78, s ? 0: 1);
          T[1] = 1.4}
        if(T[2] <= 0) {
          for(const e of EW)aim(b.x+e[0], b.y+e[1], C.bsp, 1, 0, 1);
          T[2] = .3}
      } else
      if(ph == 2) {                 // doble tridente + escoltas
        if(T[0] <= 0) {
          aim(b.x, nose, C.bsp+lvl*4, 7, .15);
          T[0] = 1.15}
        if(T[1] <= 0) {
          for(const s of [-1, 1])for(const d of [-1, 1])
            eShot(b.x+s*hw*.35, b.y+8, Math.PI/2+d*.45+Math.sin(b.mt*3.1)*.45, 82, s > 0 ? 1: 0);
          T[1] = 1.1}
        if(T[2] <= 0) {
          escorts('red', 110);
          T[2] = 6}
      } else {                       // FURIA FINAL: espiral de 4 brazos + abanico + anillos + tridente
        if(b.ts <= 0) {
          for(let i = 0;i<4;i++)eShot(b.x, b.y, b.mt*3+i*Math.PI/2, 70, 1);
          b.ts = .12}
        if(T[0] <= 0) {
          aim(b.x, nose, C.bsp+lvl*6, 7, .13);
          T[0] = .85}
        if(T[1] <= 0) {
          ring(b.x, b.y, 14, 56, b.mt, 0);
          T[1] = 1.6}
        if(T[2] <= 0) {
          for(const s of [-1, 1])for(const d of [-1, 1])
            eShot(b.x+s*hw*.4, b.y+8, Math.PI/2+d*.5+Math.sin(b.mt*3.4)*.5, 86, s > 0 ? 1: 0);
          T[2] = .95}
      }
    }}
}
function killBoss() {
  stBosses++;
  boss.dying = DIE;
  boss.hp = 0;
  eb = [];
  sfx('big');
  for(const e of en)if(!e.D.ground) {
    e.hp = 0;
    boom(e.x, e.y, 1)}
}
