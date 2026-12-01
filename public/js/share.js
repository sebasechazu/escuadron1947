/* Escuadron 1947 - compartir puntaje
   Genera un poster vertical de 1080x1920 (formato estado de WhatsApp): escena
   ilustrada del nivel alcanzado, panel de puntaje muy grande, fila de
   estadisticas con iconos, rango y el link del juego. Se comparte con la Web
   Share API nivel 2 (archivos).
   Sin dependencias, sin servidor: funciona en http/https y tambien en file:// (solo descarga).
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const SHARE_URL = () => {
  const l = location;
  if(l && (l.protocol == 'http:' || l.protocol == 'https:'))return l.origin+l.pathname;
  return 'https://escuadron1947-sebas.web.app'};
const shareText = sc => 'Hice ' + sc + ' puntos en Escuadrón 1947 — ¿Me superás? ' + SHARE_URL();
/* la fuente pixel se carga antes de que el jugador comparta (si no, el canvas sale con otra tipografia) */
if(document.fonts && document.fonts.load)for(const s of ['16px "Press Start 2P"', '24px "Press Start 2P"', '32px "Press Start 2P"', '48px "Press Start 2P"', '96px "Press Start 2P"', '230px "Press Start 2P"'])document.fonts.load(s).catch(() => {});

/* ---------- rangos ---------- */
const RANKS = [
  {n: 'RECRUTA',     min: 0,      c: '#b8c4e0'},
  {n: 'PILOTO',      min: 25000,  c: '#9ccc65'},
  {n: 'ACE',         min: 70000,  c: '#feae34'},
  {n: 'AS DEL AIRE', min: 140000, c: '#f77622'},
  {n: 'LEYENDA',     min: 300000, c: '#e43b44'}];
const rankOf = sc => {
  let r = RANKS[0];
  for(const k of RANKS)if(sc >= k.min)r = k;
  return r};
const mmss = s => {
  const m = Math.floor(s/60), q = Math.floor(s%60);
  return m + ':' + (q < 10 ? '0' : '') + q};

/* ---------- imagen ---------- */
function shareCanvas(o) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext('2d');
  const L = LV[Math.max(0, Math.min(4, (o.nivel|0)-1))];
  const F = s => s + 'px "Press Start 2P",monospace';
  const rect = (X, Y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(X, Y, w, h)};
  const txt = (s, X, Y, col, sz, al) => {
    g.font = F(sz);
    g.textAlign = al || 'center';
    g.fillStyle = '#14101e';
    g.fillText(s, X+3, Y+3);
    g.fillStyle = col;
    g.fillText(s, X, Y)};
  const mix = (a, b, t) => {
    const q = mixc(RGB(a), RGB(b), t);
    return 'rgb('+q[0]+','+q[1]+','+q[2]+')'};
  const HZ = 330;                                    // horizonte
  const PREC = o.shots > 0 ? Math.round(o.hits/o.shots*100) : 0;

  /* ---------- fondo: cielo + mar del nivel ---------- */
  for(let i = 0; i < 8; i++)rect(0, i*HZ/8, 1080, HZ/8+1, mix('#0c1230', L.s3, i/7));
  const nube = (X, Y, w, h) => {
    rect(X+14, Y, w-28, h, 'rgba(235,245,255,.9)');
    rect(X, Y+h, w, h*.8, 'rgba(235,245,255,.9)');
    rect(X+26, Y-12, w-56, h, 'rgba(235,245,255,.9)')};
  nube(70, 62, 220, 42);
  nube(620, 104, 280, 46);
  nube(360, 26, 190, 34);
  rect(0, HZ, 1080, 1920-HZ, L.sea);
  for(let j = 0; j < 52; j++) {
    const y = HZ+j*32;
    rect(0, y, 1080, 16, L.s2);
    g.globalAlpha = .45;
    rect(0, y, 1080, 16, L.sea);
    g.globalAlpha = 1}
  for(let j = 0; j < 200; j++)for(let i = 0; i < 270; i++) {
    const v = BAY[j&3][i&3];
    if(v < 8)continue;
    g.globalAlpha = .16;
    rect(i*4, HZ+j*8, 4, 8, v > 12 ? L.s3: L.s2);
    g.globalAlpha = 1}
  for(let i = 0; i < 34; i++) {                      // destellos del oleaje
    const X = (i*137)%1080, Y = HZ+((i*271)%1560), a = .14+.16*Math.abs(Math.sin(i*1.7));
    g.globalAlpha = a;
    rect(X, Y, 14, 3, '#ffffff');
    g.globalAlpha = 1}

  /* ---------- islas pixel art ---------- */
  const isla = (X, Y, w) => {
    rect(X, Y, w, 16, '#e2d29a');
    rect(X+4, Y+12, w-8, 6, '#c9b57e');
    rect(X+8, Y-8, w-16, 10, '#5f9e3a');
    rect(X+16, Y-14, 26, 8, '#4a8a2c');
    rect(X+w/2-3, Y-40, 6, 26, '#8a5a2a');
    rect(X+w/2-26, Y-46, 22, 7, '#3f7a28');
    rect(X+w/2-4, Y-52, 24, 8, '#4a8a2c');
    rect(X+w/2+6, Y-44, 22, 7, '#3f7a28');
    rect(X+w/2-2, Y-56, 6, 12, '#5f9e3a')};
  isla(40, 600, 130);
  isla(930, 560, 100);

  /* ---------- jefe silueteado al fondo (si se derrotó alguno) ---------- */
  if(o.bosses > 0) {
    const sc = BSPR[L.boss].hd, k = 400/sc.width, w = sc.width*k, h = sc.height*k;
    const t = document.createElement('canvas');
    t.width = sc.width;
    t.height = sc.height;
    const tg = t.getContext('2d');
    tg.drawImage(sc, 0, 0);
    tg.globalCompositeOperation = 'source-in';
    tg.fillStyle = '#151033';
    tg.fillRect(0, 0, t.width, t.height);
    g.globalAlpha = .8;
    g.drawImage(t, 70, HZ+54-h/2, w, h);
    g.globalAlpha = 1}

  /* ---------- explosiones y balas ---------- */
  const expl = (X, Y, k, a) => {
    g.globalAlpha = a == null ? 1: a;
    g.drawImage(EXP[2].hd, X, Y, 44*k, 44*k);
    g.globalAlpha = 1};
  expl(300, 540, 3.4, .95);
  expl(352, 496, 2.3, .85);
  expl(520, 380, 1.7, .6);
  for(let i = 0; i < 9; i++)rect(700+i*44, 300-i*26, 30, 7, i%2 ? '#ffe478': '#7ff0ff');

  /* ---------- el P-38 grande, inclinado, con estela ---------- */
  const px0 = 720, py0 = 470;
  for(let i = 0; i < 26; i++) {
    const u = i/25;
    g.globalAlpha = .55*(1-u);
    rect(px0-120*u-210*u*u, py0+140*u+130*u*u, 60-34*u, 9-5*u, '#f4f8ff');
    g.globalAlpha = 1}
  g.save();
  g.translate(px0, py0);
  g.rotate(-.45);
  g.imageSmoothingEnabled = true;
  const pp = PF[3].hd || PF[3];                 // el sprite del jugador no tiene .hd
  g.drawImage(pp, -112*2.8/2, -104*2.8/2, 112*2.8, 104*2.8);
  g.restore();
  g.imageSmoothingEnabled = false;

  /* ---------- titulo ---------- */
  const tit = (s, X, Y, sz) => {
    g.font = F(sz);
    g.textAlign = 'center';
    for(const [i, col] of ['#a22633', '#f77622', '#feae34'].entries()) {
      g.fillStyle = col;
      g.fillText(s, X+4-i*2, Y+4-i*2)}
    g.fillStyle = '#fff';
    g.fillText(s, X, Y)};
  tit('ESCUADRON', 540, 128, 70);
  tit('1947', 540, 292, 160);
  txt(L.n + (o.victoria ? ' · MISION CUMPLIDA': ' · PUNTAJE FINAL'), 540, 350, '#ffe478', 24);

  /* ---------- panel del puntaje ---------- */
  const PX = 50, PW = 980, PY = 690, PH = 660;
  rect(PX, PY, PW, PH, 'rgba(8,10,26,.93)');
  g.strokeStyle = '#feae34';
  g.lineWidth = 6;
  g.strokeRect(PX+3, PY+3, PW-6, PH-6);
  g.strokeStyle = '#a22633';
  g.lineWidth = 3;
  g.strokeRect(PX+13, PY+13, PW-26, PH-26);
  txt('PUNTAJE', 540, PY+96, '#b8c4e0', 34);

  const sc = String(o.score|0), fs = 230;            // ~200 px de alto de digito
  g.font = F(fs);
  const k = Math.min(1, (PW-120)/(sc.length*fs));
  g.save();
  g.translate(540, PY+330);
  g.scale(k, 1);
  g.font = F(fs);
  g.textAlign = 'center';
  g.fillStyle = '#14101e';
  g.fillText(sc, 6, 9);
  g.fillStyle = '#9ccc65';
  g.fillText(sc, 0, 0);
  g.fillStyle = 'rgba(255,255,255,.28)';
  g.fillText(sc, 0, -4);
  g.restore();

  rect(PX+60, PY+382, PW-120, 4, '#feae34');

  /* rango con medalla */
  const rk = rankOf(o.score|0);
  g.font = F(44);
  const rw = g.measureText(rk.n).width;
  const medalla = (X, Y) => {                  // medalla con cinta: disco + estrella
    rect(X+7, Y+28, 7, 20, '#a22633');
    rect(X+26, Y+28, 7, 20, '#a22633');
    g.fillStyle = rk.c;
    g.beginPath();
    g.arc(X+20, Y+16, 17, 0, 7);
    g.fill();
    g.fillStyle = '#ffe478';
    g.beginPath();
    g.arc(X+20, Y+16, 12, 0, 7);
    g.fill();
    g.fillStyle = rk.c;
    rect(X+18, Y+6, 4, 20, rk.c);
    rect(X+12, Y+12, 16, 4, rk.c);
    rect(X+15, Y+9, 10, 10, rk.c)};
  medalla(540-rw/2-62, PY+430);
  medalla(540+rw/2+30, PY+430);
  txt(rk.n, 540, PY+478, rk.c, 44);

  txt('HI-SCORE', PX+44, PY+560, '#b8c4e0', 26, 'left');
  txt(String(o.hi|0), PX+PW-44, PY+560, '#feae34', 34, 'right');
  const d = new Date(), mes = ['01','02','03','04','05','06','07','08','09','10','11','12'];
  txt(d.getDate()+'/'+mes[d.getMonth()]+'/'+d.getFullYear(), PX+44, PY+618, '#8f96a8', 22, 'left');
  txt('FICHAS '+(o.usadas|0)+'/'+FICHAS, PX+PW-44, PY+618, '#8f96a8', 22, 'right');

  if(o.record) {                                    // cinta de record
    rect(540-250, PY-30, 500, 56, '#feae34');
    rect(540-250, PY-30, 500, 6, '#fff');
    g.font = F(36);
    g.textAlign = 'center';
    g.fillStyle = '#14101e';
    g.fillText('¡NUEVO RECORD!', 540, PY+8)}

  /* ---------- fila de estadisticas con iconos ---------- */
  const ico = (X, Y, k) => {                        // iconos pixel art 32x32
    const R = (a, b, w, h, col) => rect(X+a, Y+b, w, h, col);
    if(k == 0) {                                   // nivel: bandera
      R(4, 2, 4, 28, '#c8d0dc');
      R(8, 2, 18, 12, '#e43b44');
      R(8, 2, 10, 5, '#fff')}
    else if(k == 1) {                              // bajas: caza
      R(12, 4, 8, 22, '#9ccc65');
      R(2, 12, 28, 6, '#5f9e3a');
      R(12, 26, 8, 4, '#feae34')}
    else if(k == 2) {                              // jefes: avion ancho
      R(14, 6, 6, 20, '#c8d0dc');
      R(0, 12, 32, 6, '#a22633');
      R(2, 18, 10, 4, '#f77622')}
    else if(k == 3) {                              // precision: mira
      R(14, 0, 4, 12, '#7ff0ff');
      R(14, 20, 4, 12, '#7ff0ff');
      R(0, 14, 12, 4, '#7ff0ff');
      R(20, 14, 12, 4, '#7ff0ff');
      R(12, 12, 8, 8, '#fff')}
    else if(k == 4) {                              // fichas: moneda
      R(8, 0, 16, 4, '#ffe478');
      R(4, 4, 24, 24, '#feae34');
      R(8, 8, 16, 16, '#ffe478');
      R(12, 12, 8, 8, '#feae34')}
    else {                                         // tiempo: reloj
      R(8, 0, 16, 4, '#c8d0dc');
      R(4, 4, 24, 24, '#c8d0dc');
      R(8, 8, 16, 16, '#14101e');
      R(14, 10, 4, 8, '#fff');
      R(16, 14, 8, 4, '#fff')}};
  const stats = [
    ['NIVEL', String(o.nivel|0)],
    ['BAJAS', String(o.kills|0)],
    ['JEFES', String(o.bosses|0)],
    ['PRECISION', PREC+'%'],
    ['FICHAS', (o.usadas|0)+'/'+FICHAS],
    ['TIEMPO', mmss(o.tiempo|0)]];
  for(let i = 0; i < stats.length; i++) {
    const cx = 12+i*172+86;
    ico(cx-16, 1400, i);
    txt(stats[i][0], cx, 1466, '#b8c4e0', 16);
    txt(stats[i][1], cx, 1518, '#fff', 32)}

  /* ---------- abajo: link y llamado ---------- */
  txt('¿ME SUPERAS?', 540, 1612, '#feae34', 46);
  rect(40, 1650, 1000, 160, 'rgba(8,10,26,.9)');
  g.strokeStyle = '#3fa9e0';
  g.lineWidth = 5;
  g.strokeRect(42.5, 1652.5, 995, 155);
  txt('JUGÁ EN', 540, 1700, '#7ff0ff', 26);
  const url = o.url || SHARE_URL();
  let usz = 34;
  g.font = F(usz);
  while(g.measureText(url).width > 940 && usz > 16) {
    usz -= 2;
    g.font = F(usz)}
  txt(url, 540, 1754, '#fff', usz);
  txt('ESCUADRON 1947 · 1947 ESCUADRON SOFT', 540, 1796, '#5a6488', 18);

  /* ---------- franja inferior ---------- */
  rect(0, 1856, 1080, 64, '#14101e');
  rect(0, 1856, 1080, 6, L.s2);
  for(let i = 0; i < 12; i++)rect(30+i*86, 1876, 56, 24, i%2 ? '#feae34': '#a22633');
  return c}

/* ---------- compartir ---------- */
function dataURLtoBlob(u) {
  const b = atob(u.split(',')[1]), n = b.length, a = new Uint8Array(n);
  for(let i = 0; i < n; i++)a[i] = b.charCodeAt(i);
  return new Blob([a], {type: 'image/png'})}
function shareOpts() {
  return {score: score|0, nivel: lvl+1, hi: hi|0, record: recordNuevo, usadas: contUsed, victoria: st == 'win',
    kills: stKills|0, bosses: stBosses|0, shots: stShots|0, hits: stHits|0, tiempo: Math.round(stTime*10)/10}}
function descargarShare(o) {
  const c = shareCanvas(o || shareOpts());
  const a = document.createElement('a');
  a.download = 'escuadron1947-' + ((o && o.score) || score) + '.png';
  a.href = c.toDataURL('image/png');
  document.body.appendChild(a);
  a.click();
  a.remove();
  return a.href}
function abrirWhatsapp(txt) {
  const t = txt || shareText(score);
  const u = 'https://wa.me/?text=' + encodeURIComponent(t);
  try {
    window.open(u, '_blank')} catch(e) {}
  return u}
async function copiarEnlace(u) {
  const t = u || SHARE_URL();
  try {
    if(navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(t);
      return true}
    const ta = document.createElement('textarea');
    ta.value = t;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    return true} catch(e) { return false}}
function compartirPuntaje() {
  const o = shareOpts(), url = SHARE_URL(), texto = shareText(o.score);
  finMsg = '';
  let file = null;
  try {
    const c = shareCanvas(o);
    file = new File([dataURLtoBlob(c.toDataURL('image/png'))], 'escuadron1947.png', {type: 'image/png'})} catch(e) {}
  if(file && navigator.canShare && navigator.canShare({files: [file]})) {
    try {
      navigator.share({files: [file], title: 'Escuadrón 1947', text: texto});
      finMsg = 'COMPARTIDO';
      return 'share'} catch(e) {
      if(e && e.name == 'AbortError') {
        finMsg = 'CANCELADO';
        return 'abort'}}}
  try {
    descargarShare(o)} catch(e) {}
  if(touchMode)abrirWhatsapp(texto);
  else copiarEnlace(url);
  finMsg = touchMode ? 'PNG DESCARGADO': 'PNG DESCARGADO · ENLACE COPIADO';
  return 'fallback'}
