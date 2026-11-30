/* Escuadron 1947 - enemigos y jefes
   Tipos de enemigo, oleadas, trayectorias y comportamiento de los jefes.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- enemigos ---------- */
const ET = {zero: {spr: ZERO, hp: 2, r: 6, sc: 100, shi: 3.2, props: [[0, 5]]}, night: {spr: NIGHT, hp: 2, r: 6, sc: 150, shi: 2.8, props: [[0, 5]]}, red: {spr: RED, hp: 3, r: 6, sc: 200, shi: 2.4, props: [[0, 5]]},
  heavy: {spr: MED, hp: 18, r: 11, sc: 800, shi: 1.3, norot: 1, props: [[-6.5, 5], [6.5, 5]]}, ship: {spr: DEST, hp: 20, r: 8, rh: 24, sc: 1000, shi: 1.7, norot: 1, ground: 1, tur: [[0, -12], [0, 14]], wk: 26},
  boat: {spr: BOAT, hp: 6, r: 5, rh: 14, sc: 300, shi: 2.3, norot: 1, ground: 1, tur: [[0, -4]], wk: 15},
  carrier: {spr: CARR, hp: 80, r: 21, rh: 58, sc: 5000, shi: 2.4, norot: 1, ground: 1, tur: [[-15, -44], [-15, 34], [13, -36], [13, 42]], wk: 62},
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
    e.y=-e.spr.height/2-2+e.t*(SC-6);
    avoidLand(e, 0)}
  ,
  boat: e => {
    const off = e.dir*Math.sin(e.t*.6)*16;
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
/* los barcos navegan solo sobre agua: si el casco toca tierra, corrige de rumbo */
function avoidLand(e, off) {
  if(e.t <= 0)return;
  const h = e.spr.height/2;
  if(e.y+h <= 0)return;
  const pts = [e.y-h*.4, e.y, e.y+h*.4];
  if(!pts.some(y => landAt(e.x, y)))return;
  for(let d = 2; d <= 70; d += 2)for(const s of [d, -d]) {
    const x = e.sx+s;
    if(x < 6 || x > W-6)continue;
    if(!pts.some(y => landAt(x, y)) && !pts.some(y => landAt(x, y+10))) {
      e.sx = x-off;
      e.x = e.sx+off;
      return}}
  e.gone = 1}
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
    const n = 2+(rnd()*2|0), bx = waterX(30);
    for(let i = 0;i<n;i++)add('boat', 'boat', {sx: clamp(bx+(i-(n-1)/2)*24, 16, W-16), dir}, i*.6)} else
  if(k == 'ship') {
    const n = lvl < 3 ? 1: rnd()<.3+lvl*.08 ? 2: 1, bx = waterX(24);
    for(let i = 0;i<n;i++)add('ship', 'ship', {sx: bx}, i*2.4)} else
  if(k == 'carrier')add('carrier', 'ship', {sx: waterX(36)});
  else if(k == 'aa') {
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
  addScore(e.D.sc);
  boom(e.x, e.y, e.type == 'carrier' ? 3: e.D.hp>5 ? 2: 1);
  if(e.type == 'carrier')for(let i = 0;i<4;i++)boom(e.x+(rnd()-.5)*30, e.y+(rnd()-.5)*90, 1);
  if(e.g&&groups[e.g]&&++groups[e.g].k >= groups[e.g].n-1&&!groups[e.g].done) {
    groups[e.g].done = 1;
    drop(e.x, e.y, (lvl || rnd()<.45) ? 'P': 'M')} else
  if(e.type == 'heavy')drop(e.x, e.y, bombs == 0&&rnd()<.5 ? 'B': pw<pcap()&&rnd()<(lvl ? .6: .3) ? 'P': rnd()<.4 ? 'B': 'M');
  else if(e.type == 'ship')drop(e.x, e.y, rnd()<.3 ? 'B': 'M');
  else if(e.type == 'carrier') {
    drop(e.x-8, e.y, 'B');
    drop(e.x+8, e.y, 'P')} else
  if((e.type == 'aa'||e.type == 'boat')&&rnd()<.18)drop(e.x, e.y, 'M');
  else if(rnd()<.03)drop(e.x, e.y, 'M')}
function drop(X, Y, k) {
  it.push({x: X, y: Y, k, t: 0})}
/* ---------- jefes ---------- */
function makeBoss(k) {
  const sp = {b1: [BS1, 420, 70], b2: [BS2, 590, 74], b3: [BS3, 830, 76], b4: [BS4, 1160, 70], b5: [BS5, 1620, 84]}[k];
  return{k, spr: sp[0], hp: sp[1], max: sp[1], ty: sp[2], x: W/2, y: -sp[0].height/2, t: 0, mt: 0, on: 0, T: [1, 1.5, 2.5], ph: 0, fl: 0, sea: 0, w: sp[0].width, h: sp[0].height, ti: 0, ts: 0, dying: 0, db: 0, sm: 0, rd: rnd()<.5 ? 1: -1, eng: sp[0].eng||null}}
const DIE = 3.2;
const BK = {b1: 3.11, b2: .665, b3: .594, b4: .286, b5: .329};   // escala de tiempos del jefe: cadencia de balas pareja entre niveles
const BT = [];
function smoke(X, Y, fire) {
  fx.push({k: 'sm', x: X+(rnd()-.5)*3, y: Y, vx: (rnd()-.5)*8, vy: -25-rnd()*15, t: 0, m: .9+rnd()*.5, z: 3+rnd()*2, f: fire})}
function escorts(t, sp) {
  const d = rnd()<.5 ? 1: -1;
  for(let i = 0;i<4;i++)add(t, 'swoop', {sx: d>0 ? 40: W-40, dir: d, sp}, i*.25)}
function bossUpd(b, dt) {
  b.t += dt;
  b.fl -= dt;
  const hp = Math.max(0, b.hp/b.max);
  b.sm -= dt;
  if(b.sm <= 0&&(hp<.6||b.dying>0)) {
    b.sm = b.dying>0?.03: hp<.3?.05: .1;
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
      tally = {pts: lvScore, boss: 10000*(lvl+1), roll: rolls*2000, rn: rolls, t: 0, tk: 0}}
    return}
  if(!b.on) {
    b.y += (b.ty-b.y)*Math.min(1, dt*1.6);
    if(b.ty-b.y<1.5) {
      b.y = b.ty;
      b.on = 1}
    return}
  b.mt += dt;
  const T = b.T;
  const bk = BK[b.k];                 // los temporizadores del jefe corren mas rapido (o mas lento) segun nivel
  T[0] -= dt*bk;
  T[1] -= dt*bk;
  T[2] -= dt*bk;
  b.ts -= dt*bk;
  const amp = Math.max(10, W/2-b.w/2-4), ease = Math.min(1, b.mt/2);
  b.x = W/2+Math.sin(b.mt*(.6-lvl*.03))*amp*ease;
  b.y = b.ty+Math.sin(b.mt*1.2)*7*ease;
  const nose = b.y+b.h/2-6, E = b.eng||[], ph = hp>.6 ? 0: hp>.3 ? 1: 2;
  if(ph != b.ph) {
    b.ph = ph;
    T[0] = T[1] = T[2] = .9*BK[b.k];
    eb = [];
    sfx('warn');
    flashT = .15;
    if(b.k == 'b5') {
      shake = 6;
      banner = {a: ph == 1 ? 'FASE 2': 'FASE FINAL', b: '', t: 1.6}}
  }
  switch(b.k) {
    case'b1':
    if(T[0] <= 0) {
      aim(b.x, nose, 90+lvl*6, ph ? ph*2+1: 1, .25);
      T[0] = ph == 0 ? 1.1: 1.4}
    if(ph >= 1&&T[1] <= 0) {
      for(const e of E)aim(b.x+e[0], b.y+e[1]+4, 95);
      T[1] = 2}
    if(ph == 2&&T[2] <= 0) {
      ring(b.x, b.y, 8, 55, b.mt);
      T[2] = 3}
    break;
    case'b2':
    if(T[0] <= 0) {
      aim(b.x, nose, 95+lvl*6, ph ? 7: 5, .2);
      T[0] = ph == 2 ? 1.1: 1.6}
    if(T[1] <= 0) {
      for(const e of E)if(ph||Math.abs(e[0])<20)aim(b.x+e[0], b.y+e[1]+4, 110);
      T[1] = ph?.9: .8}
    if(ph >= 1&&T[2] <= 0) {
      ring(b.x, b.y, ph == 2 ? 16: 12, 62, b.mt);
      T[2] = ph == 2 ? 1.8: 2.6}
    if(ph == 2&&b.ts <= 0) {
      b.ts = .16;
      eShot(b.x-5, b.y+20, Math.PI/2+Math.sin(b.mt*3)*.9, 88, 1);
      eShot(b.x+5, b.y+20, Math.PI/2-Math.sin(b.mt*3)*.9, 88, 1)}
    break;
    case'b3':
    if(T[0] <= 0) {
      aim(b.x, nose, 100+lvl*6, ph == 2 ? 5: 7, .18);
      T[0] = 1.4}
    if(T[1] <= 0&&E.length) {
      const e = E[b.ti++%E.length];
      aim(b.x+e[0], b.y+e[1]+4, 105, 1, 0, 1);
      T[1] = ph?.22: .35}
    if(ph >= 1&&T[2] <= 0) {
      ring(b.x, b.y, 10, 62, b.mt);
      T[2] = 2.8}
    if(ph == 2&&b.ts <= 0) {
      b.ts = .2;
      for(let i = 0;i<2;i++)eShot(b.x, b.y, b.mt*2.3+i*Math.PI, 64, 1)}
    break;
    case'b4':
    if(b.ts <= 0) {
      const n = ph == 0 ? 2: ph == 1 ? 2: 3;
      for(let i = 0;i<n;i++)eShot(b.x, b.y, b.mt*2.6+i*Math.PI*2/n, 66, 1);
      b.ts = ph == 0?.12: ph == 1? .14: .1}
    if(T[0] <= 0) {
      aim(b.x, nose, 120+lvl*6, ph == 2 ? 5: 3, .16);
      T[0] = 1.2}
    if(ph >= 1&&T[1] <= 0) {
      ring(b.x, b.y, 14, 58, -b.mt, 0);
      T[1] = 2.4}
    if(ph == 2&&T[2] <= 0) {
      escorts('night', 112);
      T[2] = 4.5}
    break;
    case'b5': {const hw = b.w/2;
      if(ph == 0) {
        if(T[0] <= 0) {
          aim(b.x, nose, 100+lvl*6, 7, .2);
          T[0] = 1}
        if(T[1] <= 0) {
          for(const ex of [18, 36, 54, 72])for(const s of [-1, 1])aim(b.x+s*(hw-ex), b.y+12, 85);
          T[1] = 1.4}
        if(T[2] <= 0) {
          ring(b.x, b.y, 20, 64, b.mt);
          T[2] = 2.4}
      } else
      if(ph == 1) {
        if(b.ts <= 0) {
          for(let i = 0;i<2;i++) {
            eShot(b.x, b.y, b.mt*2+i*Math.PI/2, 62, 1);
            eShot(b.x, b.y, -b.mt*2+i*Math.PI/2+.4, 62, 0)}
          b.ts = .18}
        if(T[0] <= 0) {
          aim(b.x, nose, 130+lvl*6, 5, .16);
          T[0] = 1.3}
        if(T[2] <= 0) {
          escorts('red', 110);
          T[2] = 6}
      } else {
        if(b.ts <= 0) {
          for(let i = 0;i<3;i++)eShot(b.x, b.y, b.mt*2.8+i*2.094, 70, 1);
          b.ts = .15}
        if(T[1] <= 0) {
          ring(b.x, b.y, 12, 55, b.mt, 0);
          aim(b.x, nose, 140+lvl*6, 3, .12);
          T[1] = 1.8}
        if(T[2] <= 0) {
          escorts('red', 115);
          T[2] = 5}
      }
    }}
}
function killBoss() {
  boss.dying = DIE;
  boss.hp = 0;
  eb = [];
  sfx('big');
  for(const e of en)if(!e.D.ground) {
    e.hp = 0;
    boom(e.x, e.y, 1)}
}
