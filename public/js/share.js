/* Escuadron 1947 - compartir puntaje
   Genera un poster vertical de 1080x1920 (formato estado de WhatsApp): escena
   ilustrada del nivel alcanzado, el puntaje enorme como protagonista, una sola
   linea con nivel y rango, y el link del juego. Se comparte con la Web Share
   API nivel 2 (archivos).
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
  const T = [];                                   // bloques de texto del poster (los lee tools/compartir.mjs)
  const txt = (s, X, Y, col, sz, al, blk) => {
    g.font = F(sz);
    g.textAlign = al || 'center';
    g.fillStyle = '#14101e';
    g.fillText(s, X+3, Y+3);
    g.fillStyle = col;
    g.fillText(s, X, Y);
    if(blk)T.push({b: blk, s: String(s)})};
  const mix = (a, b, t) => {
    const q = mixc(RGB(a), RGB(b), t);
    return 'rgb('+q[0]+','+q[1]+','+q[2]+')'};
  const velo = (y0, y1, a) => {                   // velo oscuro en bandas (pixel art, sin panel duro)
    const n = 16, h = (y1-y0)/n;
    for(let i = 0; i < n; i++) {
      g.globalAlpha = a*Math.sin(i/(n-1)*Math.PI);
      rect(0, y0+i*h, 1080, h+1, '#080a1a')}
    g.globalAlpha = 1};
  const HZ = 330;                                 // horizonte
  const lay = {};                                 // zonas de texto (las mide el verificador)

  /* ---------- fondo: cielo + mar del nivel ---------- */
  for(let i = 0; i < 8; i++)rect(0, i*HZ/8, 1080, HZ/8+1, mix('#0c1230', L.s3, i/7));
  const nube = (X, Y, w, h) => {
    rect(X+14, Y, w-28, h, 'rgba(235,245,255,.9)');
    rect(X, Y+h, w, h*.8, 'rgba(235,245,255,.9)');
    rect(X+26, Y-12, w-56, h, 'rgba(235,245,255,.9)')};
  nube(30, 200, 210, 40);                          // nubes lejos del titulo
  nube(850, 92, 240, 42);
  nube(380, 12, 190, 34);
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
    g.fillText(s, X, Y);
    if(!T.some(t => t.b == 'titulo'))T.push({b: 'titulo', s: 'ESCUADRON 1947'})};
  if(typeof UI != 'undefined' && UI.emblema) {        // emblema del logo, una sola vez, arriba del titulo
    g.imageSmoothingEnabled = true;
    g.drawImage(UI.emblema, 540-130, 16, 260, 97);
    g.imageSmoothingEnabled = false}
  tit('ESCUADRON', 540, 168, 48);
  tit('1947', 540, 290, 110);

  /* ---------- puntaje: el protagonista ---------- */
  velo(840, 1500, .82);
  const rk = rankOf(o.score|0);
  if(o.record) {                                    // cinta de record
    g.font = F(34);
    const w = g.measureText('¡NUEVO RECORD!').width + 56;
    rect(540-w/2, 892, w, 56, '#feae34');
    rect(540-w/2, 892, w, 6, '#fff');
    txt('¡NUEVO RECORD!', 540, 928, '#14101e', 34, 'center', 'record')}
  const PY = o.record ? 1046 : 986;                // baseline de la etiqueta
  if(o.kaneda) {                                    // sello de "vencio a Kaneda"
    g.font = F(34);
    const w = g.measureText('VENCISTE A KANEDA').width + 56;
    rect(540-w/2, PY-68, w, 52, '#e43b44');
    rect(540-w/2, PY-68, w, 6, '#ffe478');
    txt('VENCISTE A KANEDA', 540, PY-30, '#fff', 34, 'center', 'cta')}
  txt('PUNTAJE', 540, PY, '#b8c4e0', 42, 'center', 'label');
  const sc = String(o.score|0);
  let fs = 230;
  g.font = F(fs);
  while(g.measureText(sc).width > 960 && fs > 40) { fs -= 4; g.font = F(fs); }   // margen >= 40 px por lado: el puntaje nunca se corta
  g.save();
  g.translate(540, PY+230);
  g.font = F(fs);
  g.textAlign = 'center';
  g.fillStyle = '#14101e';
  g.fillText(sc, 6, 9);
  g.fillStyle = '#9ccc65';
  g.fillText(sc, 0, 0);
  g.fillStyle = 'rgba(255,255,255,.28)';
  g.fillText(sc, 0, -4);
  g.restore();
  T.push({b: 'puntaje', s: sc});
  lay.puntaje = [PY+60, PY+252];
  rect(540-140, PY+268, 280, 5, '#feae34');

  /* ---------- una sola linea: nivel y rango ---------- */
  const SY = PY+360;
  const parts = o.victoria ? [['MISION CUMPLIDA', '#ffe478'], ['· ' + rk.n, rk.c]]
                            : [['NIVEL ' + (o.nivel|0), '#ffe478'], ['· ' + L.n, '#ffffff'], ['· ' + rk.n, rk.c]];
  g.font = F(34);
  let w = 0;
  for(const p of parts)w += g.measureText(p[0]).width;
  let ss = 34;
  while(w > 1010 && ss > 18) {
    ss -= 2;
    g.font = F(ss);
    w = 0;
    for(const p of parts)w += g.measureText(p[0]).width}
  let X = 540 - w/2;
  for(const p of parts) {
    const pw = g.measureText(p[0]).width;
    g.textAlign = 'left';
    g.fillStyle = '#14101e';
    g.fillText(p[0], X+3, SY+3);
    g.fillStyle = p[1];
    g.fillText(p[0], X, SY);
    T.push({b: 'sub', s: p[0]});
    X += pw}
  g.textAlign = 'center';
  lay.sub = [SY-ss, SY+12];

  /* ---------- llamado y link ---------- */
  velo(1560, 1920, .72);
  txt('¿ME SUPERAS?', 540, 1656, '#feae34', 56, 'center', 'cta');
  rect(60, 1696, 960, 148, 'rgba(8,10,26,.92)');
  g.strokeStyle = '#3fa9e0';
  g.lineWidth = 5;
  g.strokeRect(62.5, 1698.5, 955, 143);
  const url = o.url || SHARE_URL();
  const sl = url.indexOf('://');
  if(sl >= 0)txt(url.slice(0, sl+3), 540, 1742, '#7ff0ff', 24, 'center', 'cta');
  const host = sl >= 0 ? url.slice(sl+3) : url;
  let usz = 44;
  g.font = F(usz);
  while(g.measureText(host).width > 900 && usz > 18) {
    usz -= 2;
    g.font = F(usz)}
  txt(host, 540, 1806, '#fff', usz, 'center', 'cta');
  lay.link = [1720, 1820];

  /* ---------- franja inferior ---------- */
  rect(0, 1864, 1080, 56, '#14101e');
  rect(0, 1864, 1080, 6, L.s2);
  for(let i = 0; i < 12; i++)rect(30+i*86, 1882, 56, 22, i%2 ? '#feae34': '#a22633');
  c.__textos = T;
  c.__layout = lay;
  return c}
/* ---------- compartir ---------- */
function dataURLtoBlob(u) {
  const b = atob(u.split(',')[1]), n = b.length, a = new Uint8Array(n);
  for(let i = 0; i < n; i++)a[i] = b.charCodeAt(i);
  return new Blob([a], {type: 'image/png'})}
function shareOpts() {
  return {score: score|0, nivel: lvl+1, record: recordNuevo, victoria: st == 'win'||kanedaWin>0, kaneda: kanedaWin}}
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
let shareFile = null, shareClave = '';
function sharePreparar() {             // deja el PNG del poster listo en memoria (al entrar a la pantalla final)
  const o = shareOpts(), k = JSON.stringify(o);
  if(shareFile && k == shareClave)return shareFile;
  shareClave = k;
  shareFile = null;
  try {
    const c = shareCanvas(o);
    shareFile = new File([dataURLtoBlob(c.toDataURL('image/png'))], 'escuadron1947.png', {type: 'image/png'})} catch(e) {}
  return shareFile}
async function compartirPuntaje() {     // se llama dentro del gesto (pointerup / tecla): navigator.share necesita activacion
  const o = shareOpts(), url = SHARE_URL(), texto = shareText(o.score);
  finMsg = '';
  const file = sharePreparar();         // ya esta generado: share se llama de inmediato, sin trabajo previo
  if(file && navigator.canShare && navigator.canShare({files: [file]})) {
    try {
      await navigator.share({files: [file], title: 'Escuadrón 1947', text: texto});
      finMsg = 'COMPARTIDO';
      return 'share'} catch(e) {
      if(e && e.name == 'AbortError') {  // el usuario cerro el dialogo: no se cae al plan B
        finMsg = 'CANCELADO';
        return 'abort'}}}
  try {
    descargarShare(o)} catch(e) {}
  if(touchMode)abrirWhatsapp(texto);
  else copiarEnlace(url);
  finMsg = touchMode ? 'PNG DESCARGADO': 'PNG DESCARGADO · ENLACE COPIADO';
  return 'fallback'}
