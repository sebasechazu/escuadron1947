/* Escuadron 1947 - compartir puntaje
   Genera una imagen vertical de 1080x1920 (formato estado de WhatsApp) con el
   puntaje y la usa con la Web Share API nivel 2 (archivos).
   Sin dependencias, sin servidor: funciona en http/https y tambien en file:// (solo descarga).
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const SHARE_URL = () => {
  const l = location;
  if(l && (l.protocol == 'http:' || l.protocol == 'https:'))return l.origin+l.pathname;
  return 'https://escuadron1947-sebas.web.app'};
const shareText = sc => 'Hice ' + sc + ' puntos en Escuadrón 1947 — ¿Me superás? ' + SHARE_URL();
/* la fuente pixel se carga antes de que el jugador comparta (si no, el canvas sale con otra tipografia) */
if(document.fonts && document.fonts.load)for(const s of ['24px "Press Start 2P"', '36px "Press Start 2P"', '48px "Press Start 2P"', '72px "Press Start 2P"', '96px "Press Start 2P"'])document.fonts.load(s).catch(() => {});
/* ---------- imagen ---------- */
function shareCanvas(o) {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext('2d');
  const L = LV[Math.max(0, Math.min(4, (o.nivel|0)-1))];
  const F = s => s + 'px "Press Start 2P",monospace';
  const txt = (s, X, Y, col, sz, al) => {
    g.font = F(sz);
    g.textAlign = al || 'center';
    g.fillStyle = '#14101e';
    g.fillText(s, X+3, Y+3);
    g.fillStyle = col;
    g.fillText(s, X, Y)};
  /* mar pixel art: bandas con dithering */
  g.fillStyle = L.sea;
  g.fillRect(0, 0, 1080, 1920);
  for(let j = 0; j < 60; j++) {
    const y = j*32;
    g.fillStyle = j%2 ? L.s2: L.sea;
    g.globalAlpha = .45;
    g.fillRect(0, y, 1080, 16);
    g.globalAlpha = 1}
  for(let j = 0; j < 240; j++)for(let i = 0; i < 270; i++) {
    const v = BAY[j&3][i&3];
    if(v < 8)continue;
    g.fillStyle = v > 12 ? L.s3: L.s2;
    g.globalAlpha = .18;
    g.fillRect(i*4, j*8, 4, 8)}
  g.globalAlpha = 1;
  /* nubes */
  for(let i = 0; i < 7; i++) {
    const X = (i*197)%1080, Y = 120+(i*233)%1500, w = 90+(i*37)%120;
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(X, Y, w, 26);
    g.fillRect(X+18, Y-14, w*.6, 20)}
  /* titulo */
  const T = ['ESCUADRÓN', '1947'];
  for(const [i, col] of ['#a22633', '#f77622', '#feae34'].entries()) {
    g.font = F(48);
    g.textAlign = 'center';
    g.fillStyle = col;
    g.fillText(T[0], 540+3-i*2, 150+3-i*2);
    g.font = F(96);
    g.fillText(T[1], 540+4-i*3, 250+4-i*3)}
  g.font = F(96);
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  g.fillText(T[1], 540, 244);
  g.font = F(24);
  g.fillStyle = '#9ccc65';
  g.fillText(o.victoria ? 'MISIÓN CUMPLIDA': 'PUNTAJE FINAL', 540, 320);
  /* avion */
  const spr = PF[3].hd || PF[3], sw = spr.width, sh = spr.height, k = 7;
  g.imageSmoothingEnabled = false;
  g.drawImage(spr, 540-sw*k/2, 350, sw*k, sh*k);
  /* panel */
  g.fillStyle = 'rgba(8,10,26,.88)';
  g.fillRect(60, 640, 960, 760);
  g.strokeStyle = '#feae34';
  g.lineWidth = 6;
  g.strokeRect(63, 643, 954, 754);
  g.strokeStyle = '#a22633';
  g.lineWidth = 3;
  g.strokeRect(78, 658, 924, 724);
  txt('PUNTAJE', 540, 730, '#b8c4e0', 28);
  txt(String(o.score|0), 540, 840, '#9ccc65', 88);
  g.fillStyle = '#feae34';
  g.fillRect(120, 890, 840, 4);
  txt('NIVEL ALCANZADO', 540, 960, '#b8c4e0', 26);
  txt('NIVEL ' + (o.nivel|0), 540, 1020, '#fff', 44);
  txt('HI-SCORE', 540, 1110, '#b8c4e0', 26);
  txt(String(o.hi|0), 540, 1165, '#feae34', 40);
  if(o.record) {
    g.fillStyle = 'rgba(254,174,52,.22)';
    g.fillRect(200, 1210, 680, 66);
    g.strokeStyle = '#feae34';
    g.lineWidth = 3;
    g.strokeRect(203, 1213, 674, 60);
    txt('¡NUEVO RECORD!', 540, 1255, '#ffe478', 34)}
  txt('FICHAS USADAS ' + (o.usadas|0) + '/' + FICHAS, 540, 1330, '#b8c4e0', 24);
  /* fecha */
  const d = new Date(), mes = ['01','02','03','04','05','06','07','08','09','10','11','12'];
  txt(d.getDate() + '/' + mes[d.getMonth()] + '/' + d.getFullYear(), 540, 1480, '#8f96a8', 24);
  /* url del juego, bien visible */
  g.fillStyle = 'rgba(8,10,26,.8)';
  g.fillRect(40, 1560, 1000, 210);
  g.strokeStyle = '#3fa9e0';
  g.lineWidth = 4;
  g.strokeRect(43, 1563, 994, 204);
  txt('JUGÁ EN', 540, 1620, '#7ff0ff', 26);
  const url = o.url || SHARE_URL();
  g.font = F(url.length > 30 ? 22: 28);
  g.textAlign = 'center';
  g.fillStyle = '#14101e';
  g.fillText(url, 543, 1697);
  g.fillStyle = '#fff';
  g.fillText(url, 540, 1694);
  txt('ESCUADRON 1947 · 1947 ESCUADRON SOFT', 540, 1850, '#5a6488', 20);
  return c}
/* ---------- compartir ---------- */
function dataURLtoBlob(u) {
  const b = atob(u.split(',')[1]), n = b.length, a = new Uint8Array(n);
  for(let i = 0; i < n; i++)a[i] = b.charCodeAt(i);
  return new Blob([a], {type: 'image/png'})}
function shareOpts() {
  return {score: score|0, nivel: lvl+1, hi: hi|0, record: recordNuevo, usadas: contUsed, victoria: st == 'win'}}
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
      navigator.share({files: [file], title: 'Escuadrón 1947', text: texto, url});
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
