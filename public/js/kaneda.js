/* Escuadron 1947 - duelo contra Kaneda
   Jefe secreto: duelo aereo contra un rival con el mismo avion del jugador
   (recoloreado en rojo) y una IA que alterna entre quedar atras (dispara) y
   ahead (zigzaguea y esquiva). Ademas: modo practica de desarrollo (?kaneda).
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- host permitido para el modo practica ---------- */
/* Funcion pura: decide si un host habilita el modo practica.
   Local (localhost, loopback, IP privada de LAN, file://) o canal preview de
   Firebase (escuadron1947-sebas--*.web.app). El sitio publico queda fuera. */
function kHost(h) {
  h = String(h == null ? '': h).toLowerCase();
  if(!h)return true;                                        // file:// (host vacio)
  if(h == 'localhost' || h == '127.0.0.1' || h == '[::1]' || h == '::1')return true;
  if(/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h))return true;
  if(/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h))return true;
  if(/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h))return true;
  if(/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(h))return true;
  if(/^169\.254\.\d{1,3}\.\d{1,3}$/.test(h))return true;
  if(/^\[?(fc|fd)[0-9a-f]{2}:/.test(h))return true;         // IPv6 ULA
  if(/^escuadron1947-sebas--[a-z0-9-]+\.web\.app$/.test(h))return true;
  return false}
const K_PRACT = kHost(location.hostname) && /[?&]kaneda(?:[=&]|$)/.test(location.search);

/* ---------- estado y constantes del duelo ---------- */
let kd = null, kanedaWin = 0;      // estado del duelo + flag "vencio a Kaneda"
const KD_MARGIN = 80;              // margen vertical: el jugador no se pega a un borde
const KD_SPD = [110, 118, 126];     // px/s de Kaneda por etapa (el jugador va a 118)
const KD_PAUSE = [.85, .72, .62];   // pausa entre rafagas (s) por etapa (siempre >= 0,6 s)
const KD_BURST = [4, 5, 5];         // pares de balas por rafaga
const KD_BINT = [.15, .13, .11];    // intervalo entre pares (s)
const KD_BSPD = 190;                // px/s de las balas (esquivables)
const KD_TA = 3.9, KD_TD = 1.8;     // segundos ahead / detras (Kaneda ahead ~52 % del tiempo)
const KD_CROSS = 1.2;            // duracion del rodeo para cambiar de lado (s)
const KD_BONUS = 100000;            // puntos por vencer a Kaneda
const plYLo = () => kd ? KD_MARGIN: 30;
const plYHi = () => kd ? H-KD_MARGIN: H-14;

/* ---------- sprite: el avion del jugador recoloreado en rojo ---------- */
function redPlane(c) {
  const t = mk(c.width, c.height), g = t.getContext('2d');
  g.drawImage(c, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for(let i = 0; i < d.length; i += 4) {
    if(!d[i+3])continue;
    const l = (d[i]*.3 + d[i+1]*.59 + d[i+2]*.11)/255;   // luminosidad: conserva sombras y volumen
    const cr = d[i+2] > d[i] + 25;                       // cabina (cian) -> cristal claro
    d[i] = Math.round(255*(cr ? .62 + .38*l: .16 + .84*l));
    d[i+1] = Math.round(255*(cr ? .56 + .34*l: .02 + .3*l));
    d[i+2] = Math.round(255*(cr ? .5 + .32*l: .03 + .32*l))}
  g.putImageData(im, 0, 0);
  t.sc = c.sc;
  return t}
const KDF = PF.map(f => redPlane(f));   // un frame por inclinacion (0..6)

/* ---------- arranque, fin y limpieza ---------- */
function kdSetup() {
  kd = {hp: KANEDA_HP, max: KANEDA_HP, t: KANEDA_TIME, tot: 0, ahead: 0,
    x: W/2, y: H+30, vx: 0, vy: 0,
    mode: 'detras', modeT: KD_TD, cross: 0, crossX: W/2, lagx: W/2, zig: 1,
    zigCd: 0, ph: 0, shT: 1.1, warn: 0, burst: 0, bi: 0,
    dash: 0, dashT: 0, da: 0, dashCool: 3.5, ty0: H-60, crossT: 0,
    intro: 1, over: 0, reason: ''};
  intro = {k: 'kaneda', ph: 'show', t: 0, fast: 0};
  sfx('secreto');               // sonido propio de la presentacion del jefe secreto
  bgMul = 3;
  pw = 1;                 // disparo doble basico, sin misiles
  cargas = 3;             // 3 rizos que solo esquivan
  pl = {x: W/2, y: H-KD_MARGIN-30, inv: 1.2, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
  eb = [];
  pb = [];
  it = [];
  en = [];
  fx = [];
  boss = null;
  banner = null;
  st = 'play';
  setSong(5)}
function kdStart() {           // duelo normal (desbloqueado al terminar el nivel 5)
  tally = null;
  kdSetup()}
function kdPractice() {        // modo practica: arranca el duelo desde el titulo
  startLevel(4);              // escena del nivel 5 (mar, islas, nubes)
  lvl = 4;
  lvT = 0;
  spawnT = 9999;
  pIdx = 99;
  lives = 2;              // practica: 3 aviones (el duelo normal usa las vidas con que llegas)
  kdSetup()}
function kdExit() {            // salir al menu: limpia todo (bgMul, flags, duelo)
  kd = null;
  intro = null;
  bgMul = 1;
  eb = [];
  pb = []}
function kdWin() {
  if(!kd || kd.over)return;
  kd.hp = 0;
  kd.over = 1;
  for(let i = 0;i<4;i++)boom(kd.x+(rnd()-.5)*20, kd.y+(rnd()-.5)*14, 2);
  flashT = .3;
  shake = 8;
  kanedaWin = 1;
  if(!K_PRACT) {                       // en practica no se toca el puntaje de campana
    base += KD_BONUS;
    score = base;
    if(score > hi) {
      hi = score;
      hiDirty = 1}
    recordNuevo = score > hiIni}
  st = 'kdwin';
  bgMul = 1;
  setSong('win')}
function kdLose(reason) {
  if(!kd || kd.over)return;
  kd.over = 2;
  kd.reason = reason;
  st = 'kdlose';
  bgMul = 1;
  dieBoom(pl.x, pl.y);
  pl.dead = 1.7;            // el avion desaparece: solo queda la explosion
  flashT = .12;
  shake = 7;
  setSong('over')}

/* ---------- update del duelo ---------- */
function kUpd(dt) {
  const K = kd;
  if(!K || K.over)return;
  K.tot += dt;
  if(K.intro) {                       // presentacion con el cartel del piloto
    if(intro) {
      intro.t += dt;
      if(intro.t >= INTRO_SECRET) {
        intro = null;
        K.intro = 0}}
    return}
  K.t -= dt;
  if(K.t <= 0) {
    K.t = 0;
    kdLose('SE ACABO EL TIEMPO');
    return}
  const ply = pl.y, plx = pl.x;
  if(K.y < ply)K.ahead += dt;         // tiempo con Kaneda ahead (arriba)
  /* --- etapa segun la vida --- */
  const u = K.hp/K.max, ph = u > .66 ? 0: u > .33 ? 1: 2;
  if(ph != K.ph) {
    K.ph = ph;
    sfx('phase');
    edgeT = .55;
    shake = Math.max(shake, 3);
    popup(K.x, K.y-16, 'FASE '+(ph+1), '#f77622')}
  /* --- destino --- */
  K.lagx += (plx-K.lagx)*Math.min(1, dt*1.7);   // sigue al jugador con retraso
  K.modeT -= dt;
  K.zigCd -= dt;
  let tx, ty;
  if(K.cross) {                       // rodeo: dura KD_CROSS s por el lado contrario
    K.crossT -= dt;
    if(K.crossT <= 0) {
      K.cross = 0;
      K.modeT = K.mode == 'adelante' ? KD_TA: KD_TD}
  } else if(K.modeT <= 0) {
    K.mode = K.mode == 'adelante' ? 'detras': 'adelante';
    K.cross = 1;
    K.crossT = KD_CROSS;
    K.crossX = plx < W/2 ? W-30: 30}   // el lado se elige una vez: no cambia a mitad del rodeo
  if(K.cross) {                       // primero se abre de costado, recien despues cambia de altura
    tx = K.crossX;
    ty = Math.abs(K.x-plx) > 34 ? clamp(ply + (K.mode == 'adelante' ? -70: 70), 26, H-26): K.y}
  else if(K.mode == 'detras') {
    tx = K.lagx;
    ty = clamp(ply+70, 26, H-26)}
  else {
    tx = clamp(W/2 + Math.sin(K.tot*.8)*55*K.zig, 16, W-16);
    ty = clamp(ply-70 + Math.sin(K.tot*1.6)*16, 26, H-26);   // bambolea en vertical
    for(const b of pb)                    // esquiva: si le viene una bala, cambia de zigzag
      if(K.zigCd <= 0 && !b.ms && Math.abs(b.x-K.x) < 16 && b.y > K.y && b.y-K.y < 42) {
        K.zig = -K.zig;
        K.zigCd = 1.5;      // sin esto se invertia en cada frame y temblaba
        break}}
  /* --- embestida anunciada (etapa 3) --- */
  K.dashCool -= dt;
  if(K.dash == 1) {
    K.dashT -= dt;
    if(K.dashT <= 0) {
      K.dash = 2;
      K.dashT = .42}
  } else if(!K.dash && K.ph >= 2 && K.dashCool <= 0 && !K.cross) {
    K.dash = 1;
    K.dashT = 1;      // aviso generoso: hay tiempo de salir de paso
    K.da = Math.atan2(ply-K.y, plx-K.x);
    sfx('phase')}
  /* --- movimiento --- */
  const sp = KD_SPD[K.ph]*(K.cross ? 1.7: 1);
  let vx = 0, vy = 0;
  if(K.dash == 2) {
    vx = Math.cos(K.da)*300;
    vy = Math.sin(K.da)*300;
    K.dashT -= dt;
    if(K.dashT <= 0) {
      K.dash = 0;
      K.dashCool = 4.5}
  } else {
    const dx = tx-K.x, dy = ty-K.y, d = Math.hypot(dx, dy) || 1;
    const mv = d > 1 ? Math.min(sp, d*2.6): 0, ease = Math.min(1, dt*6);   // inercia: sin giros en seco
    vx = K.vx + (dx/d*mv-K.vx)*ease;
    vy = K.vy + (dy/d*mv-K.vy)*ease}
  K.vx = vx;
  K.vy = vy;
  K.x = clamp(K.x+vx*dt, 14, W-14);
  K.y = clamp(K.y+vy*dt, 24, H-24);
  /* nunca se le tira encima: si el avion queda sobre el jugador, lo esquiva */
  if(!K.dash) {
    const sx = K.x-pl.x, sy = K.y-pl.y;
    if(Math.abs(sx) < 26 && Math.abs(sy) < 24) {   // se corre de a poco, nunca de un salto
      const push = 220*dt, dir = sx >= 0 ? 1: -1;
      if(K.x+dir*push > 14 && K.x+dir*push < W-14)K.x += dir*push;
      else K.y = clamp(K.y + (sy >= 0 ? push: -push), 24, H-24)}}
  /* --- disparo: rafagas de pares con aviso previo --- */
  if(K.warn > 0) {
    K.warn -= dt;
    if(K.warn <= 0) {
      K.burst = KD_BURST[K.ph];
      K.bi = 0}
  } else if(K.burst > 0) {
    K.bi -= dt;
    if(K.bi <= 0) {
      K.bi = KD_BINT[K.ph];
      K.burst--;
      for(const d of [-3, 3])eb.push({x: K.x+d, y: K.y-11, vx: 0, vy: -KD_BSPD, c: 0});
      sfx('shot');
      if(K.burst <= 0)K.shT = KD_PAUSE[K.ph]}
  } else {
    K.shT -= dt;
    // no dispara si esta a menos de 60 px en vertical (ni mientras embiste o cruza)
    if(K.shT <= 0 && !K.dash && !K.cross && K.y > ply+60)K.warn = .42}}

/* ---------- dibujo ---------- */
function drawKaneda() {
  const K = kd;
  if(!K || K.intro)return;
  const fi = clamp(Math.round(K.vx/20)+3, 0, 6), warn = K.warn > 0 || K.dash == 1;
  x.save();
  x.translate(hp2(K.x), hp2(K.y));
  x.imageSmoothingEnabled = true;
  x.drawImage(KDF[fi], -14, -13, 28, 26);
  if(warn) {                            // destello de aviso
    x.globalAlpha = .35+.35*Math.sin(T*34);
    x.drawImage(PFW[fi], -14, -13, 28, 26);
    x.globalAlpha = 1}
  x.imageSmoothingEnabled = false;
  x.restore();
  if(K.dash == 1) {                     // linea de aviso de la embestida
    x.globalAlpha = .45+.3*Math.sin(T*30);
    x.strokeStyle = '#e43b44';
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(hp2(K.x), hp2(K.y));
    x.lineTo(hp2(K.x+Math.cos(K.da)*130), hp2(K.y+Math.sin(K.da)*130));
    x.stroke();
    x.globalAlpha = 1}}

/* ---------- HUD del duelo ---------- */
function hudDuel() {
  const K = kd;
  x.fillStyle = 'rgba(8,10,26,.5)';
  x.fillRect(0, 0, W, 26);
  x.fillStyle = 'rgba(254,174,52,.45)';
  x.fillRect(0, 26, W, 1);
  tx('DUELO', 6, 12, '#e43b44', 8, 'left');
  tx(pad(score), 6, 22, '#fff', 8, 'left');
  const s = Math.max(0, Math.ceil(K.t));
  tx(String(s), W/2, 20, s <= 10 ? '#e43b44': '#ffe478', 16);
  if(K_PRACT)tx('PRACTICA', W-6, 12, '#7ff0ff', 8, 'right');
  // barra de vida de Kaneda (entre los botones de mute y pausa)
  const bx = 44, bw = W-88, u = Math.max(0, K.hp/K.max);
  x.fillStyle = '#14101e';
  x.fillRect(bx, 40, bw, 6);
  x.fillStyle = u > .66 ? '#e43b44': u > .33 ? '#f77622': '#feae34';
  x.fillRect(bx+1, 41, (bw-2)*u, 4);
  for(let k = 1;k < 3;k++) {
    const mx = bx+1+(bw-2)*(1-k/3);
    x.fillStyle = '#14101e';
    x.fillRect(mx, 38, 2, 10);
    x.fillStyle = '#ffe478';
    x.fillRect(mx, 39, 1, 8)}
  x.fillStyle = 'rgba(8,10,26,.7)';
  x.fillRect(W/2-30, 49, 60, 11);
  tx('KANEDA', W/2, 58, '#ffe478', 8);
  for(let i = 0;i<lives;i++)x.drawImage(MINI.hd, 4+i*22, H-42, 20, 13);   // vidas de reserva
  // rizos que quedan (abajo a la izquierda, lejos del boton tactil)
  ds(ICOACC, 12, H-16, 0, .8, .8);
  tx('x'+cargas, 24, H-12, cargas ? '#fff': '#8f96a8', 8, 'left')}

/* ---------- pantalla final del duelo ---------- */
function drawKdEnd() {
  const win = st == 'kdwin', K = kd;
  const T0 = Math.max(10, Math.round((H-284)/2)), BX = 34, BW = W-68, BH = 28;
  x.fillStyle = 'rgba(6,8,22,.78)';
  x.fillRect(0, 0, W, H);
  tx(win ? 'VENCISTE A KANEDA': 'KANEDA GANO', W/2, T0+16, win ? '#9ccc65': '#e43b44', win ? 12: 16);
  if(!win)tx('MOTIVO: '+K.reason, W/2, T0+36, '#ffe478', 8);
  panel(18, T0+46, W-36, 72);
  tx('PUNTAJE', 30, T0+66, '#b8c4e0', 8, 'left');
  tx(pad(score), W-30, T0+66, '#9ccc65', 8, 'right');
  tx(win ? 'BONO': 'CAMPANA', 30, T0+86, '#b8c4e0', 8, 'left');
  tx(win ? '+'+KD_BONUS: 'SE CONSERVA', W-30, T0+86, '#fff', 8, 'right');
  tx('TIEMPO', 30, T0+106, '#b8c4e0', 8, 'left');
  tx(Math.ceil(K.tot)+'s', W-30, T0+106, '#fff', 8, 'right');
  uiBtn(BX, T0+126, BW, BH, 'COMPARTIR', finSel == 0, '#3fa9e0');
  uiBtn(BX, T0+158, BW, BH, 'REINTENTAR', finSel == 1);
  uiBtn(BX, T0+190, BW, BH, 'RANKING', finSel == 2, '#7ff0ff');
  uiBtn(BX, T0+222, BW, BH, 'MENU', finSel == 3);
  if(K_PRACT)tx('MODO PRACTICA - NO SE GUARDA NADA', W/2, T0+262, '#7ff0ff', 8);
  else tx((touchMode ? 'TOCA UNA OPCION': 'ENTER · FLECHAS'), W/2, T0+262, '#5a6488', 8)}
