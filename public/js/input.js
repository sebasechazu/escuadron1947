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
  if(k == 'KeyM') {
    musOn=!musOn;
    saveSet()}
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
const TB = {get roll() {
    return[26, H-44, 15]}
  , get bomb() {
    return[W-26, H-44, 15]}
  , pause: [W-14, 44, 10]};
const hitB = (b, X, Y) => Math.hypot(X-b[0], Y-b[1])<b[2]+6;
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
  if(st == 'over'||st == 'win'||st == 'clear') {
    KP.Enter = 1;
    return}
  if(st == 'play') {
    if(touchMode) {
      if(hitB(TB.pause, X, Y)) {
        pause();
        return}
      if(hitB(TB.roll, X, Y)) {
        KP.KeyX = 1;
        return}
      if(hitB(TB.bomb, X, Y)) {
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
  if(tp&&e.pointerId === tp.id)tp = null}
;
cv.addEventListener('pointerup', tEnd);
cv.addEventListener('pointercancel', tEnd);
document.addEventListener('touchmove', e => e.preventDefault(), {passive: false});
function touchUI() {
  if(!touchMode||st != 'play')return;
  for(const [k, b, lab, col, n] of [['roll', TB.roll, 'RIZO', '#3fa9e0', rolls], ['bomb', TB.bomb, 'BOMBA', '#e43b44', bombs]]) {
    x.globalAlpha = n>0?.55: .22;
    x.fillStyle = '#0a0d1c';
    x.beginPath();
    x.arc(b[0], b[1], b[2], 0, 7);
    x.fill();
    x.strokeStyle = col;
    x.lineWidth = 1.5;
    x.beginPath();
    x.arc(b[0], b[1], b[2]-1, 0, 7);
    x.stroke();
    x.globalAlpha = n>0 ? 1: .4;
    tx(lab, b[0], b[1]+2, '#fff', lab.length>4 ? 6: 7);
    tx('x'+n, b[0], b[1]+11, col, 6);
    x.globalAlpha = 1}
  const b = TB.pause;
  x.globalAlpha = .55;
  x.fillStyle = '#0a0d1c';
  x.beginPath();
  x.arc(b[0], b[1], b[2], 0, 7);
  x.fill();
  x.globalAlpha = 1;
  x.fillStyle = '#fff';
  x.fillRect(b[0]-3.5, b[1]-4, 2.5, 8);
  x.fillRect(b[0]+1, b[1]-4, 2.5, 8)}
