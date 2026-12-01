/* Escuadron 1947 - entrada
   Teclado y tactil: teclas, arrastre y botones en pantalla.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const K = {}, KP = {};
let touchMode = matchMedia('(pointer:coarse)').matches, tp = null, tdx = 0;
addEventListener('keydown', e => {
  const k = e.code;
  touchMode = false;
  if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k))e.preventDefault();
  if(!K[k])KP[k] = 1;
  K[k] = 1;
  initAudio();
  if(k == 'KeyF')toggleFS();
  if(k == 'KeyM')toggleMus()
}
);
addEventListener('keyup', e => {
  K[e.code] = 0}
);
addEventListener('blur', () => {
  for(const k in K)K[k] = 0;
  if(st == 'play')pause()}
);
document.addEventListener('visibilitychange', () => {
  if(document.hidden) {
    for(const k in K)K[k] = 0;
    if(st == 'play')pause()}
}
);
/* ---------- tactil ---------- */
/* Botones en pantalla: b = [x, y, radio en unidades logicas].
   hitB garantiza una zona tactil de al menos 44 px CSS de diametro (radio 22 px)
   mas 6 px logicos de margen, en cualquier pantalla. */
const tscl = () => (cv.clientWidth||W)/W;
const hitB = (b, X, Y) => Math.hypot(X-b[0], Y-b[1]) < Math.max(b[2]+6, 22/tscl());
/* hit-test de los botones de las pantallas finales (margen tactil de 44 px CSS) */
function hitFin(X, Y) {
  const m = Math.max(6, 22/tscl());
  for(let i = 0; i < FINB.length; i++) {
    const b = FINB[i];
    if(X >= b.x-m && X <= b.x+b.w+m && Y >= b.y-m && Y <= b.y+b.h+m)return i}
  return -1}
let tBtn = null;                       // boton tactil pulsado (feedback de pulsacion)
const TB = {get roll() {
    return[26, H-58, 17]}
  , get bomb() {
    return[W-26, H-58, 17]}
  , get pause() {                      // derecha, justo bajo la franja del HUD
    return[W-19, 40, 13]}
  , get mute() {                       // izquierda, misma altura que la pausa (fijo en todas las pantallas)
    return[19, 40, 13]}};
function lp(e) {
  const r = cv.getBoundingClientRect();
  return[(e.clientX-r.left)/r.width*W, (e.clientY-r.top)/r.height*H]}
function menuY0() {
  return st == 'menu' ? 150: 140}
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  initAudio();
  if(e.pointerType != 'mouse')touchMode = true;
  const [X, Y] = lp(e);
  tBtn = null;
  if(hitB(TB.mute, X, Y)) {
    tBtn = 'mute';
    toggleMus();
    return}
  if(st == 'pause'&&touchMode&&hitB(TB.pause, X, Y)) {
    tBtn = 'pause';
    st = 'play';
    return}
  if(st == 'title') {
    KP.Enter = 1;
    if(!song)setSong('title');
    return}
  if(st == 'menu'||st == 'pause') {
    if(menuScr == 'ctrl') {
      KP.Escape = 1;
      return}
    const L = items(), y0 = menuY0(), i = Math.floor((Y-(y0-8))/20);
    if(X>30&&X<W-30&&i >= 0&&i<L.length) {
      menuI = i;
      if(L[i] == 'PANTALLA COMPLETA') {
        toggleFS();
        sfx('ok')} else
      KP.Enter = 1}
    return}
  if(st == 'over'||st == 'final'||st == 'win') {      // pantallas finales: botones grandes
    const b = hitFin(X, Y);
    if(b >= 0) {
      if(st == 'over') {
        if(b == 0)continuar();
        else terminar()} else accionFinal(b);
      return}
    KP.Enter = 1;
    return}
  if(st == 'clear') {
    KP.Enter = 1;
    return}
  if(st == 'play') {
    if(touchMode) {
      if(hitB(TB.pause, X, Y)) {
        tBtn = 'pause';
        pause();
        return}
      if(hitB(TB.roll, X, Y)) {
        tBtn = 'roll';
        KP.KeyX = 1;
        return}
      if(hitB(TB.bomb, X, Y)) {
        tBtn = 'bomb';
        KP.KeyC = 1;
        return}
    }
    if(tp == null) {
      tp = {id: e.pointerId, X, Y};
      try {
        cv.setPointerCapture(e.pointerId)}
      catch(_) {}}
  }
}
);
cv.addEventListener('pointermove', e => {
  if(!tp||e.pointerId !== tp.id)return;
  e.preventDefault();
  const [X, Y] = lp(e), dx = (X-tp.X)*1.35, dy = (Y-tp.Y)*1.35;
  tp.X = X;
  tp.Y = Y;
  if(st == 'play'&&pl.dead <= 0) {
    pl.x = clamp(pl.x+dx, 10, W-10);
    pl.y = clamp(pl.y+dy, 30, H-14);
    tdx += dx}
}
);
const tEnd = e => {
  if(tp&&e.pointerId === tp.id)tp = null};
addEventListener('pointerup', () => {tBtn = null});
addEventListener('pointercancel', () => {tBtn = null});
cv.addEventListener('pointerup', tEnd);
cv.addEventListener('pointercancel', tEnd);
document.addEventListener('touchmove', e => e.preventDefault(), {passive: false});
/* ---------- dibujo de botones ---------- */
const btnA = (name, dis) => {              // opacidad del boton segun estado
  if(tBtn == name)return {f: .62, r: .95, i: 1};        // pulsado: mas opaco
  if(dis)return {f: .24, r: .40, i: .45};               // sin recursos: apagado
  return st == 'play' ? {f: .40, r: .66, i: .70}: {f: .52, r: .80, i: .88}};
function btnDisc(b, col, o) {              // disco translucido (relleno ~40 %, borde ~66 %)
  x.globalAlpha = 1;
  x.fillStyle = 'rgba(8,11,26,'+o.f+')';
  x.beginPath();
  x.arc(b[0], b[1], b[2], 0, 7);
  x.fill();
  x.strokeStyle = 'rgba(232,236,245,'+o.r+')';
  x.lineWidth = 1;
  x.beginPath();
  x.arc(b[0], b[1], b[2]+.5, 0, 7);
  x.stroke();
  x.globalAlpha = Math.min(1, o.r+.15);
  x.strokeStyle = col;
  x.lineWidth = 2;
  x.beginPath();
  x.arc(b[0], b[1], b[2]-1.5, 0, 7);
  x.stroke();
  x.globalAlpha = 1}
function icoRoll(X, Y, r, col) {          // flecha curva = rizo
  x.strokeStyle = col;
  x.lineWidth = 2.4;
  x.lineCap = 'round';
  x.beginPath();
  x.arc(X, Y, r*.45, -1.1, 3.4);
  x.stroke();
  const a = 3.4, ax = X+Math.cos(a)*r*.45, ay = Y+Math.sin(a)*r*.45, dx = -Math.sin(a), dy = Math.cos(a);
  x.fillStyle = col;
  x.beginPath();
  x.moveTo(ax+dx*r*.26, ay+dy*r*.26);
  x.lineTo(ax-dy*r*.22, ay+dx*r*.22);
  x.lineTo(ax+dy*r*.22, ay-dx*r*.22);
  x.closePath();
  x.fill();
  x.lineCap = 'butt'}
function icoBomb(X, Y, r, col) {          // bomba con mecha
  x.fillStyle = col;
  x.beginPath();
  x.arc(X, Y, r*.36, 0, 7);
  x.fill();
  x.strokeStyle = '#ffe478';
  x.lineWidth = 1.6;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(X+r*.14, Y-r*.3);
  x.quadraticCurveTo(X+r*.38, Y-r*.62, X+r*.55, Y-r*.44);
  x.stroke();
  x.fillStyle = '#ffe478';
  x.beginPath();
  x.arc(X+r*.58, Y-r*.42, 1.8, 0, 7);
  x.fill();
  x.lineCap = 'butt'}
function icoPause(X, Y, r, play) {        // II / > (reanudar)
  x.fillStyle = '#e8ecf5';
  if(play) {
    x.beginPath();
    x.moveTo(X-r*.2, Y-r*.34);
    x.lineTo(X+r*.36, Y);
    x.lineTo(X-r*.2, Y+r*.34);
    x.closePath();
    x.fill()} else {
    x.fillRect(X-r*.26, Y-r*.34, r*.2, r*.68);
    x.fillRect(X+r*.06, Y-r*.34, r*.2, r*.68)}}
function icoMute(X, Y, r, muted) {        // altavoz (tachado si esta silenciado)
  const s = r/16;
  x.fillStyle = muted ? '#8f96a8': '#e8ecf5';
  x.fillRect(X-6*s, Y-2.5*s, 2.5*s, 5*s);
  x.beginPath();
  x.moveTo(X-3.5*s, Y-2.5*s);
  x.lineTo(X+.5*s, Y-5.5*s);
  x.lineTo(X+.5*s, Y+5.5*s);
  x.lineTo(X-3.5*s, Y+2.5*s);
  x.closePath();
  x.fill();
  if(muted) {
    x.strokeStyle = '#e43b44';
    x.lineWidth = 1.8*s;
    x.beginPath();
    x.moveTo(X-6*s, Y-5*s);
    x.lineTo(X+6*s, Y+5*s);
    x.stroke()} else {
    x.strokeStyle = '#e8ecf5';
    x.lineWidth = 1.5*s;
    for(const q of [3.4, 5.6]) {
      x.beginPath();
      x.arc(X+1*s, Y, q*s, -.85, .85);
      x.stroke()}}}
function touchUI() {
  if(touchMode&&st == 'play') {
    const r = TB.roll, o = btnA('roll', rolls <= 0);
    btnDisc(r, '#3fa9e0', o);
    x.globalAlpha = o.i;
    icoRoll(r[0], r[1]-6, r[2], '#7ff0ff');
    tx('x'+rolls, r[0], r[1]+r[2]-6, rolls > 0 ? '#fff': '#8f96a8', 8);
    x.globalAlpha = 1;
    const b = TB.bomb, o2 = btnA('bomb', bombs <= 0);
    btnDisc(b, '#e43b44', o2);
    x.globalAlpha = o2.i;
    icoBomb(b[0], b[1]-5, b[2], '#ff8a90');
    tx('x'+bombs, b[0], b[1]+b[2]-6, bombs > 0 ? '#fff': '#8f96a8', 8);
    x.globalAlpha = 1}
  if(touchMode&&(st == 'play'||st == 'pause')) {
    const p = TB.pause, o = btnA('pause', false);
    btnDisc(p, '#feae34', o);
    x.globalAlpha = o.i;
    icoPause(p[0], p[1], p[2], st == 'pause');
    x.globalAlpha = 1}
  const m = TB.mute, o = btnA('mute', false);
  btnDisc(m, musOn ? '#5f9e3a': '#e43b44', o);
  x.globalAlpha = o.i;
  icoMute(m[0], m[1], m[2], !musOn);
  x.globalAlpha = 1}
