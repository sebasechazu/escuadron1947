/* Escuadron 1947 - estado y logica
   Variables de estado, arranque de nivel, menus y bucle de actualizacion.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- estado ---------- */
let hi = 0, hiDirty = 0, hiT = 0;
try {
  hi=+localStorage.getItem('esc1947hi')||0}
catch(e) {}
let st = 'title', lvl = 0, freeze = 0, score = 0, lives = 2, pw = 1, cargas = 3, T = 0, shake = 0, scroll = 0, lvT = 0, spawnT = 0, intro = null, introSeen = {}, clearT = 0, banner = null, boss = null, gid = 0, nextX = 30000, flashT = 0, edgeT = 0, islT = 0, clT = 0, goT = 0, entryT = 0, bgMul = 1, fdt = 0, upUsed = 0, powKills = 0;
const GOF = 1.25;                           // duracion del vuelo de salida entre niveles (s)
let COAST = null, DECO = [], menuI = 0, menuScr = 'main', optFrom = 'main', base = 0, lvScore = 0, lvScores = [], tally = null, dk = null, canInstall = false;
let fichas = FICHAS, contUsed = 0, contT = 0, finSel = 0, finMsg = '', recordNuevo = 0, hiIni = 0;   // creditos de la partida y pantallas finales
let stKills = 0, stShots = 0, stHits = 0, stBosses = 0, stTime = 0;   // estadisticas de la partida (imagen de compartir)
let pl = {x: W/2, y: H-40, inv: 0, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0}, pb = [], eb = [], en = [], fx = [], it = [], gr = [], cl = [], groups = {}, SEA = seaTile(LV[0]), ISL = [];
function startLevel(i) {
  lvl = i;
  const L = LV[i], r = rng(i*99+5);
  SEA = seaTile(L);
  ISL = [0, 1, 2, 3].map(() => island(60+r()*70|0, 44+r()*50|0, r, i));
  COAST = null;
  DECO = L.terr == 'reef' ? [{c: [0, 1, 2, 3, 4].map(() => reef(40+r()*60|0, 30+r()*40|0, r)), rate: 1}, {c: ISL, rate: .22}]: L.terr == 'isl' ? [{c: ISL, rate: 1.1}]:
  L.terr == 'coast' ? (COAST = coast(), [{c: ISL.slice(0, 2), rate: .25, x0: 160}]): L.terr == 'storm' ? [{c: ISL, rate: .2}]: [{c: [0, 1, 2].map(() => oil(50+r()*50|0, 30+r()*30|0, r)), rate: .8}, {c: ISL, rate: .12}];
  en = [];
  eb = [];
  pb = [];
  it = [];
  boss = null;
  lvT = 0;
  spawnT = 3;
  intro = null;
  cargas = 3;
  upUsed = 0;                  // 1UP: como maximo 1 por nivel
  powKills = 0;              // rescate de power: las bajas cuentan desde 0
  gr = [];
  groups = {};
  for(const d of DECO) {
    d.t = 1+rnd()*3;
    for(let k = 0;k<2;k++) {
      const c = d.c[rnd()*d.c.length|0], x0 = d.x0||-20;
      gr.push({c, x: x0+rnd()*(W+20-x0)-c.width/2|0, y: rnd()*H-c.height/2|0})}
  }
  banner = {a: 'NIVEL '+(i+1), b: L.n, t: 3.2};
  setSong(i);
  pl.inv = 2;
  lvScore = 0;
  score = base;
  tally = null;
  pIdx = 0}
function newGame() {
  base = 0;
  fichas = FICHAS;                          // 3 fichas: cada una da un juego de vidas
  contUsed = 0;
  contT = 0;
  finSel = 0;
  finMsg = '';
  recordNuevo = 0;
  hiIni = hi;                        // hi-score al empezar: sirve para avisar "NUEVO RECORD"
  lvScores = [];
  introSeen = {};
  stKills = stShots = stHits = stBosses = stTime = 0;   // las estadisticas se resetean por partida
  lives = 2;
  pw = 1;
  nextX = 30000;
  pl = {x: W/2, y: H-40, inv: 2, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0};
  startLevel(0);
  st = 'play';
  rkEnviado = 0;
  rkTicket = '';
  rkGen++;             // partida nueva: las respuestas en vuelo de la anterior se descartan
  rkCola = [];         // los niveles encolados antes usaban el ticket de la partida anterior
  rkAutoHecho = 0;     // la carga del nombre se puede volver a pedir en esta partida
  kanedaWin = 0;       // el flag de Kaneda es de esta partida
  rkStart()}          // ranking: pide ticket (en practica no pide nada)
/* ---------- fichas, continuar y puntaje final ---------- */
const FIN_OPTS = ['COMPARTIR', 'REINTENTAR', 'MENU'];
function continuar() {
  if(st != 'over')return;              // un doble toque no gasta dos fichas
  if(fichas <= 0) {
    terminar();
    return}
  fichas--;
  contUsed++;
  lives = 2;
  pw = PWMIN[lvl];               // el power vuelve al piso del nivel
  pl.dead = 0;
  pl.x = W/2;
  pl.y = H-40;
  pl.inv = 2.5;
  startLevel(lvl);              // reinicia el nivel actual: lvScore=0 y score=base
  cargas = CONT_CARGAS;         // ... y las cargas
  // nextX no se rebaja: las vidas extra por puntaje ya ganadas no se vuelven a ganar
  st = 'play';
  sfx('ok');
  banner = {a: 'NIVEL '+(lvl+1), b: LV[lvl].n, t: 2.4}}
function terminar() {
  st = 'final';
  finSel = 0;
  contT = 0;
  banner = null;
  recordNuevo = score > hiIni;
  saveHi();
  setSong('over');
  sfx('ok')}
function accionFinal(i) {
  sfx('ok');
  if(i == 0)compartirPuntaje();
  else if(i == 1) {
    if(K_PRACT) {          // practica: REINTENTAR repite el duelo
      kdExit();
      kdPractice();
      return}
    kdExit();
    newGame();
    st = 'play'} else
  if(i == 2) {             // ranking: tabla de los 10 mejores (y nombre si entra al top 10)
    rkAbrir();
    return} else {
    kdExit();
    st = 'menu';
    menuScr = 'main';
    menuI = 0;
    setSong('title')}}
function addScore(v) {
  lvScore += v;
  score = base+lvScore;
  if(score >= nextX) {
    nextX += 40000;
    if(lives < MAXLIVES) {      // tope de vidas: el extra por puntaje no es infinito
      lives++;
      popup(pl.x, pl.y-20, '1UP', '#9ccc65');
      sfx('pow')}}
  if(score>hi) {
    hi = score;
    hiDirty = 1}
}
/* ---------- items ---------- */
/* linea de flotacion: los items bajan despacio y quedan flotando en la mitad
   media de la pantalla (obliga a avanzar hacia arriba para recogerlos). */
const IFL = () => Math.round(Math.min(H-84, H*.55));
/* linea de flotacion de un item: la general si nace arriba; si nace en la mitad
   inferior cae igual ~24 px y flota en su propia linea (nunca pegado al borde
   de arriba ni en una zona inalcanzable). */
const iflItem = y0 => y0 < IFL() ? IFL(): Math.min(y0+24, H-16);
/* ---------- efectos ---------- */
function boom(X, Y, s = 1, jit = 8) {
  shake = Math.max(shake, s*2.5);
  sfx(s>1 ? 'big': 'boom');
  for(let i = 0;i<2+s;i++)fx.push({k: 'fb', x: X+(rnd()-.5)*jit*s, y: Y+(rnd()-.5)*jit*s, t: -i*.06, m: .42+.15*s, r: 6*s+rnd()*4, big: s >= 2});
  fx.push({k: 'ring', x: X, y: Y, t: 0, m: .3*s, r: 9*s});
  for(let i = 0;i<8*s;i++) {
    const a = rnd()*6.28, v = 25+rnd()*70*s;
    fx.push({k: 'p', x: X, y: Y, vx: Math.cos(a)*v, vy: Math.sin(a)*v, t: 0, m: .3+rnd()*.4*s, z: 1+rnd()*2*s})}
  for(let i = 0;i<3*s;i++)fx.push({k: 'sm', x: X+(rnd()-.5)*10*s, y: Y+(rnd()-.5)*10*s, vx: (rnd()-.5)*10, vy: -10-rnd()*15, t: -.15-rnd()*.2, m: 1+rnd()*.6, z: 3+rnd()*3*s, f: 0})}
function spark(X, Y) {
  fx.push({k: 'p', x: X, y: Y, vx: (rnd()-.5)*60, vy: -20-rnd()*40, t: 0, m: .15, z: 2})}
function popup(X, Y, s, c) {
  fx.push({k: 'txt', x: X, y: Y, s, c, t: 0, m: 1})}
const pcol = u => u<.15 ? '#ffffff': u<.35 ? '#ffe478': u<.6 ? '#f77622': u<.8 ? '#a22633': '#55566a';
/* ---------- fondo ---------- */
function bgUpd(dt) {
  const L = LV[lvl];
  scroll += SC*dt*bgMul;
  for(const o of gr)o.y += SC*dt*bgMul;   // las islas aceleran con el fondo
  keep(gr, o => o.y<H+4);
  for(const d of DECO) {
    d.t -= dt;
    if(d.t <= 0) {
      const c = d.c[rnd()*d.c.length|0], x0 = d.x0||-20;
      gr.push({c, x: x0+rnd()*(W+20-x0)-c.width/2|0, y: -c.height});
      d.t = (3+rnd()*5)/d.rate}
  }
  for(const o of cl)o.y += o.v*dt*bgMul;
  keep(cl, o => o.y<H+10);
  clT -= dt;
  if(clT <= 0) {
    const c = CLD[rnd()*CLD.length|0];
    cl.push({c, x: rnd()*(W+20)-c.width/2|0, y: -c.height, v: 55+rnd()*30, hi: rnd()<.25});
    clT = 1.5+rnd()*2.5}
  if(L.rain&&rnd()<dt*.18)flashT = .18;
  flashT -= dt}
/* ---------- presentacion del jefe ---------- */
/* Al cumplirse el tiempo del nivel suena la alarma y todo lo que queda en pantalla
   explota en ese mismo frame (con sus puntos), calma de 1,5 s y cartel del piloto.
   Despues entra el jefe. Si el mismo jefe ya se presento (seudio con ficha), el
   cartel dura la mitad. */
const INTRO_CLEAR = 18;      // tope de seguridad del despeje (s)
const INTRO_CALM = 1.5;      // calma antes del cartel (s)
function introStart() {
  const k = LV[lvl].boss;
  intro = {k, ph: 'clear', t: 0, fast: introSeen[k] ? 1: 0};
  introSeen[k] = 1;
  /* la alarma: lo que quedo en pantalla explota ya y da sus puntos por el mismo camino
     que una baja del jugador (kill); lo que todavia no entro se descarta sin puntos */
  for(const e of en)if(e.t >= 0&&!e.gone)kill(e);
  en = [];
  eb = [];
  flashT = .2;
  sfx('warn')}
function introUpd(dt) {
  intro.t += dt;
  if(intro.ph == 'clear') {
    if(!en.length&&!eb.length) {
      intro.ph = 'calm';
      intro.t = 0}
    else if(intro.t >= INTRO_CLEAR) {   // tope: se retira lo que quede
      for(const e of en)if(e.t >= 0)boom(e.x, e.y, .5);
      en = [];
      eb = [];
      flashT = .2;
      intro.ph = 'calm';
      intro.t = 0}
    return}
  if(intro.ph == 'calm') {
    if(intro.t >= INTRO_CALM) {
      intro.ph = 'show';
      intro.t = 0}
    return}
  if(intro.t >= (intro.fast ? INTRO_SHOW*.5: INTRO_SHOW)) {
    intro = null;
    boss = makeBoss(LV[lvl].boss);
    setSong(5)}}

/* ---------- update ---------- */
const keep = (a, p) => {
  let j = 0;
  for(let i = 0;i<a.length;i++) {
    const v = a[i];
    if(p(v))a[j++] = v}
  a.length = j;
  return a}
;
function update(dt) {
  music(dt);
  shake = Math.max(0, shake-dt*12);
  edgeT = Math.max(0, edgeT-dt);
  if(hiDirty) {
    hiT -= dt;
    if(hiT <= 0) {
      hiT = 2;
      hiDirty = 0;
      saveHi()}
  }
  const st0 = st;
  rkAutoUpd();         // ranking: pide el nombre solo si el puntaje entra al top 10
  rkCampo();           // ranking: el campo de nombre sigue al canvas (posicion, escala, foco)
  if(st != st0)return;
  if(st == 'title') {
    bgUpd(dt);
    if(!listo)return;                             // todavia cargando las piezas PNG
    if(KP.Enter||KP.Space||KP.KeyZ) {
      sfx('ok');
      if(K_PRACT) {              // modo practica: del titulo directo al duelo
        kdPractice();
        return}
      st = 'menu';
      menuScr = 'main';
      menuI = 0;
      if(!song)setSong('title')}
    return}
  if(st == 'menu') {
    bgUpd(dt);
    menuUpd();
    return}
  if(st == 'rank') {                 // pantalla del ranking: la tabla o el selector de nombre
    bgUpd(dt);
    fxUpd(fdt);
    rkUpd(dt);
    return}
  if(st == 'pause') {
    if(KP.KeyP&&menuScr == 'pause')st = 'play';
    else menuUpd();
    return}
  if(st == 'over') {                 // pantalla CONTINUAR: quedan fichas
    bgUpd(dt);
    fxUpd(fdt);
    contT -= dt;
    if(contT <= 0) {
      terminar();
      return}
    if(KP.Enter||KP.Space||KP.KeyZ) {
      continuar();
      return}
    if(KP.Escape) {
      terminar();
      return}
    return}
  if(st == 'final'||st == 'win'||st == 'kdwin'||st == 'kdlose') {   // pantallas finales
    bgUpd(dt);
    fxUpd(fdt);
    sharePreparar();   // el PNG del poster queda listo en memoria: compartir no espera a generarlo
    if(st == 'win'&&rnd()<dt*3)boom(20+rnd()*(W-40), 40+rnd()*160, 1);
    if(KP.ArrowUp||KP.KeyW) {
      finSel = (finSel+FIN_OPTS.length-1)%FIN_OPTS.length;
      sfx('sel')}
    if(KP.ArrowDown||KP.KeyS) {
      finSel = (finSel+1)%FIN_OPTS.length;
      sfx('sel')}
    if(KP.Enter||KP.Space||KP.KeyZ) {
      accionFinal(finSel);
      return}
    if(KP.Escape) {
      sfx('ok');
      kdExit();
      st = 'menu';
      menuScr = 'main';
      menuI = 0;
      setSong('title');
      return}
    return}
  if(st == 'go') {                         // transicion entre niveles: el avion sale disparado hacia arriba
    goT += dt;
    bgMul = 1+Math.min(1, goT/.8)*3.2;      // parallax acelerado
    bgUpd(dt);
    fxUpd(fdt);
    const u = Math.min(1, goT/GOF);
    pl.y -= (150+800*u*u)*dt;
    pl.x += (W/2-pl.x)*Math.min(1, dt*3);
    pl.bk = 0;
    if(rnd()<.9)for(const s2 of [-1, 1])fx.push({k: 'tr', x: pl.x+s2*10.8, y: pl.y+12, vx: 0, vy: 110, t: 0, m: .55});
    if(goT >= GOF) {
      bgMul = 1;
      flashT = .3;
      startLevel(lvl+1);
      st = 'play';
      pl.x = W/2;
      pl.y = H+36;
      entryT = .95}
    return}
  if(KP.KeyP||KP.Escape) {
    pause();
    return}
  const L = LV[lvl];
  lvT += dt;
  stTime += dt;          // tiempo jugado (contador de la imagen de compartir)
  bgUpd(dt);
  if(banner&&(banner.t -= dt) <= 0)banner = null;
  if(st == 'play'&&!boss&&!kd&&pIdx<PT.length&&lvT >= PT[pIdx]&&!intro) {
    pIdx++;
    redGroup(rnd()<.5 ? 1: -1, 80+lvl*8)}
  if(st == 'play'&&!boss&&!kd) {
    if(intro)introUpd(dt);
    else if(lvT<L.len) {
      spawnT -= dt;
      if(spawnT <= 0) {
        wave();
        spawnT = Math.max(.75, 2.0-lvl*.24)*(.7+rnd()*.6)}
    } else introStart()}
  if(st == 'clear'&&tally) {
    tally.t += dt;
    if(tally.t>.6&&tally.t<4.2&&(tally.tk -= dt) <= 0) {
      tally.tk = .06;
      sfx('tick')}
    if(tally.t>4.5&&(KP.Enter||KP.Space||KP.KeyZ))clearT = 0;
    clearT -= dt;
    if(clearT <= 0) {
      lvScore += tally.boss+tally.roll;
      lvScores[lvl] = lvScore;
      base += lvScore;
      rkNivel(lvl+1, lvScore);   // ranking: informa el nivel completado
      score = base;
      if(score>hi) {
        hi = score;
        try {
          localStorage.setItem('esc1947hi', hi)}
        catch(e) {}}
      if(lvl<4) {
        st = 'go';
        goT = 0;
        en = [];
        eb = [];
        sfx('whoosh');
        return} else {
        if(base > KANEDA_BASE) {   // duelo secreto contra Kaneda
          kdStart();
          return}
        st = 'win';
        banner = null;
        tally = null;
        setSong('win')}
    }
  }
  plUpd(dt);
  if(kd)kUpd(dt);        // duelo: IA de Kaneda, tiempo y rafagas
  for(const e of en) {
    e.t += dt;
    if(e.t<0)continue;
    const ox = e.x, oy = e.y;
    PATHS[e.p](e);
    if(e.D.ground)avoidLand(e, e.x-e.sx);      // red de seguridad: el casco nunca queda sobre tierra
    if(!e.D.norot&&e.t>.03) {
      const vx = e.x-ox, vy = e.y-oy;
      if(vx||vy)e.rot = Math.atan2(vy, vx)-Math.PI/2}
    e.fl -= dt;
    if(e.y>4&&e.y<H)e.sh -= dt;
    if(e.sh <= 0&&e.y>8&&e.y<H*.72&&pl.dead <= 0&&st == 'play'&&!(intro&&intro.ph == 'clear'&&e.D.ground)) {
      shoot(e);
      e.sh = e.D.shi/(1+lvl*.15)*(.7+rnd()*.6)}
    if(e.t>1&&(e.y-(e.D.ground ? MAR[e.type].h2: 0)>H+20||e.y<-60||e.x<-50||e.x>W+50))e.gone = 1}
  if(boss)bossUpd(boss, dt);
  for(const b of pb) {
    if(b.ms) {
      b.lf -= dt;
      let tg = null, bd = 1e9;
      for(const e of en)if(e.t >= 0&&e.hp>0&&e.y>0&&e.y<H) {
        const d = (e.x-b.x) ** 2+(e.y-b.y) ** 2;
        if(d<bd) {
          bd = d;
          tg = e}
      }
      if(boss&&boss.on&&!boss.dying) {
        const d = (boss.x-b.x) ** 2+(boss.y-b.y) ** 2;
        if(d<bd)tg = boss}
      const sp = Math.min(290, Math.hypot(b.vx, b.vy)+320*dt);
      let a = Math.atan2(b.vy, b.vx);
      if(tg&&b.lf<2.05) {
        let da = Math.atan2(tg.y-b.y, tg.x-b.x)-a;
        while(da>Math.PI)da -= 6.2832;
        while(da<-Math.PI)da += 6.2832;
        a += clamp(da, -7*dt, 7*dt)}
      b.vx = Math.cos(a)*sp;
      b.vy = Math.sin(a)*sp;
      if(rnd()<.6)fx.push({k: 'sm', x: b.x, y: b.y, vx: 0, vy: 10, t: 0, m: .35, z: 1.6, f: 1})}
    b.x += b.vx*dt;
    b.y += b.vy*dt;
    if(b.y<-10||b.y>H+10||b.x<-10||b.x>W+10||b.lf<0) {
      b.gone = 1;
      continue}
    for(const e of en) {
      if(e.t<0||e.hp <= 0)continue;
      if(hitMask(ZONAS.balaJug, b.x, b.y, Math.atan2(b.vy, b.vx)+Math.PI/2, e.spr.m, e.x, e.y, e.rot)) {
        stHits++;
        e.hp -= b.d;
        e.fl = .06;
        b.gone = 1;
        sfx('hit');
        if(e.hp <= 0)kill(e);
        break}
    }
    if(!b.gone&&boss&&!boss.dying&&hitMask(ZONAS.balaJug, b.x, b.y, Math.atan2(b.vy, b.vx)+Math.PI/2, boss.spr.m, boss.x, boss.y, 0)) {
      b.gone = 1;
      spark(b.x, b.y);
      if(boss.on) {
        stHits++;
        boss.hp -= b.d;
        if(boss.fl<-.08)boss.fl = .04;
        if(boss.hp <= 0)killBoss()}
    }
    if(!b.gone&&kd&&!kd.intro&&Math.abs(b.x-kd.x)<10&&Math.abs(b.y-kd.y)<9) {
      b.gone = 1;
      stHits++;
      kd.hp -= b.d;
      spark(b.x, b.y);
      sfx('kimpacto');
      if(kd.hp <= 0)kdWin()}
  }
  keep(pb, b=>!b.gone);
  keep(en, e=>!e.gone&&e.hp>0);
  for(const b of eb) {
    b.x += b.vx*dt;
    b.y += b.vy*dt;
    if(b.x<-8||b.x>W+8||b.y<-8||b.y>H+8)b.gone = 1;
    else if(vuln()&&hitMask(ZONAS.balaEne[b.c], b.x, b.y, 0, ZONAS.cabina, pl.x, pl.y, 0)) {
      b.gone = 1;
      die()}
  }
  keep(eb, b=>!b.gone);
  if(vuln()) {
    for(const e of en)if(e.t >= 0&&!e.D.ground&&hitMask(ZONAS.cabina, pl.x, pl.y, 0, e.spr.m, e.x, e.y, e.rot)) {
      e.hp = 0;
      kill(e);
      die();
      break}
    if(boss&&!boss.sea&&!boss.dying&&pl.dead <= 0&&hitMask(ZONAS.cabina, pl.x, pl.y, 0, boss.spr.m, boss.x, boss.y, 0))die();
    if(kd&&!kd.intro&&pl.dead <= 0&&Math.abs(pl.x-kd.x)<11&&Math.abs(pl.y-kd.y)<10)die('CHOCASTE CON KANEDA')}
  for(const o of it) {
    o.t += dt;
    if(o.y < o.fl)o.y += o.vy*dt;          // caen lento y flotan en su linea
    o.x += Math.sin(o.t*3)*20*dt;
    if(o.t >= o.ttl) {                    // caduca: destello "pop" y ya no se puede recoger
      o.gone = 1;
      fx.push({k: 'ring', x: o.x, y: o.y, t: 0, m: .28, r: 7});
      continue}
    if(pl.dead <= 0&&hitMask(ZONAS.item[o.k], o.x, o.y, 0, ZONAS.jug, pl.x, pl.y, 0)) {
      o.gone = 1;
      sfx('pow');
      if(o.k == 'P') {
        if(pw<pcap()) {
          pw++;
          popup(o.x, o.y, pw == 5 ? 'MISILES': pw == pcap() ? 'POW MAX': 'POW UP', '#feae34')} else {
          addScore(2000);
          popup(o.x, o.y, '2000', '#feae34')}
      } else
      if(o.k == 'C') {                    // carga unificada (rizo + bomba)
        if(cargas<CARGAS_MAX) {
          cargas++;
          popup(o.x, o.y, 'CARGA', '#c9a6ff')} else {
          addScore(2000);
          popup(o.x, o.y, '2000', '#c9a6ff')}
      } else
      if(o.k == 'L') {                    // 1UP (item raro)
        if(lives<MAXLIVES) {
          lives++;
          popup(o.x, o.y, '1UP', '#9ccc65')} else {
          addScore(2000);
          popup(o.x, o.y, '2000', '#9ccc65')}
      } else {
        addScore(1000);
        popup(o.x, o.y, '1000', '#ffe478')}
    }
    if(o.y>H+10)o.gone = 1}
  keep(it, o=>!o.gone);
  fxUpd(fdt)}
function fxUpd(dt) {
  for(const f of fx) {
    f.t += dt;
    if(f.k == 'tr') {
      f.y += f.vy*dt;
      continue}
    if(f.k == 'p'||f.k == 'sm') {
      f.x += f.vx*dt;
      f.y += f.vy*dt;
      f.vx *= .94;
      f.vy *= .94} else
    if(f.k == 'txt')f.y -= 20*dt}
  keep(fx, f => f.t<f.m)}
