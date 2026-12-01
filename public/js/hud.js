/* Escuadron 1947 - HUD y menus
   Marcador, paneles de pausa/victoria y pantallas de menu.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const pad = v => String(Math.floor(v)).padStart(7, '0');
const FINB = [];                            // rectangulos de los botones de las pantallas finales
function uiBtn(X, Y, w, h, label, sel, col) {
  x.fillStyle = sel ? 'rgba(254,174,52,.22)': 'rgba(8,10,26,.74)';
  x.fillRect(X, Y, w, h);
  x.strokeStyle = sel ? '#feae34': (col || '#5a6488');
  x.lineWidth = 1;
  x.strokeRect(X+.5, Y+.5, w-1, h-1);
  tx(label, X+w/2, Y+h/2+3, sel ? '#feae34': '#e8ecf5', 8);
  FINB.push({x: X, y: Y, w, h, label})}
function panel(X, Y, w, h) {
  x.fillStyle = 'rgba(8,10,26,.88)';
  x.fillRect(X, Y, w, h);
  x.strokeStyle = '#feae34';
  x.lineWidth = 1;
  x.strokeRect(X+.5, Y+.5, w-1, h-1);
  x.strokeStyle = '#a22633';
  x.strokeRect(X+2.5, Y+2.5, w-5, h-5)}
/* ---------- franja inferior del HUD ---------- */
const HB = 27;                            // alto de la franja inferior (px logicos)
const HIC = 17;                           // radio de los iconos de rizo/bomba
function hudBottom() {
  const CY = H-14;                        // centro de la fila de indicadores
  x.fillStyle = 'rgba(8,10,26,.42)';
  x.fillRect(0, H-HB, W, HB);
  x.fillStyle = 'rgba(254,174,52,.28)';
  x.fillRect(0, H-HB, W, 1);
  // vidas: mini-aviones de 20x13 (antes 10x6); con mas de 3 vidas va el numero
  if(lives > 3) {
    x.drawImage(MINI.hd, 4, CY-6, 20, 13);
    x.drawImage(MINI.hd, 26, CY-6, 20, 13);
    tx('x'+Math.min(lives, 99), 48, CY+3, '#9ccc65', 8, 'left')}
  else
  for(let i = 0;i<lives;i++)x.drawImage(MINI.hd, 4+i*22, CY-6, 20, 13);
  // power: barra segmentada (52 px) + nivel actual
  const n = pcap(), seg = Math.floor((52-(n-1))/n);
  for(let i = 0;i<n;i++) {
    x.fillStyle = '#14101e';
    x.fillRect(88+i*(seg+1), CY-5, seg, 11);
    x.fillStyle = i<pw ? (i >= 4 ? '#7ff0ff': '#feae34'): '#2b3048';
    x.fillRect(89+i*(seg+1), CY-4, seg-2, 9)}
  tx('P'+pw, 144, CY+3, pw >= 5 ? '#7ff0ff': '#feae34', 8, 'left');
  // rizo y bomba: iconos grandes con contador
  icoRoll(176, CY, HIC, '#7ff0ff');
  tx('x'+rolls, 188, CY+3, rolls > 0 ? '#fff': '#8f96a8', 8, 'left');
  tx('x'+bombs, 214, CY+3, bombs > 0 ? '#fff': '#8f96a8', 8, 'left');
  icoBomb(240, CY, HIC, '#ff8a90');
}
function hud() {
  x.fillStyle = 'rgba(8,10,26,.5)';
  x.fillRect(0, 0, W, 26);
  x.fillStyle = 'rgba(254,174,52,.45)';
  x.fillRect(0, 26, W, 1);
  x.fillStyle = 'rgba(8,10,26,.42)';
  x.fillRect(0, H-19, W, 19);
  tx('NIVEL '+(lvl+1), 6, 11, '#e43b44', 8, 'left');
  tx(pad(lvScore), 6, 21, '#fff', 8, 'left');
  tx('TOTAL', W/2, 11, '#9ccc65');
  tx(pad(score), W/2, 21);
  tx('HI', W-6, 11, '#feae34', 8, 'right');
  tx(pad(hi), W-6, 21, '#fff', 8, 'right');
  tx('FICHA x'+Math.max(0, fichas-1), W-26, 11, '#ffe478', 8, 'right');   // fichas que quedan
  if(st == 'clear'&&tally) {
    const t = tally.t, cnt = (v, a) => v*Math.min(1, Math.max(0, (t-a)/.7));
    panel(20, H/2-70, W-40, 132);
    tx(lvl<4 ? 'NIVEL '+(lvl+1)+' COMPLETADO': 'JEFE FINAL DERRIBADO', W/2, H/2-50, '#feae34', 8);
    const rows = [['PUNTOS NIVEL', tally.pts, .4], ['JEFE', tally.boss, 1.2], ['RIZOS x'+tally.rn, tally.roll, 2]];
    rows.forEach((r, i) => {
      if(t>r[2]) {
        tx(r[0], 32, H/2-26+i*16, '#b8c4e0', 8, 'left');
        tx(pad(cnt(r[1], r[2])), W-32, H/2-26+i*16, '#fff', 8, 'right')}
    }
    );
    if(t>2.9) {
      x.fillStyle = '#feae34';
      x.fillRect(32, H/2+20, W-64, 1);
      const tot = base+tally.pts+tally.boss+tally.roll;
      tx('TOTAL', 32, H/2+36, '#9ccc65', 8, 'left');
      tx(pad(base+cnt(tot-base, 2.9)), W-32, H/2+36, '#9ccc65', 8, 'right')}
    if(t>4.5&&Math.floor(T*2)%2)tx('ENTER', W/2, H/2+54, '#fff', 8)}
  hudBottom();
  if(boss) {
    const bx = 44, bw = W-88, u = Math.max(0, boss.hp/boss.max), nf = BOSS[boss.k].fases, ph = Math.max(0, boss.ph);
    const pc = ph >= nf-1 ? '#e43b44': ph >= nf-2 ? '#f77622': ph >= 1 ? '#feae34': '#9ccc65';
    x.fillStyle = '#14101e';            // barra entre los botones de mute (izq.) y pausa (der.)
    x.fillRect(bx, 40, bw, 6);
    x.fillStyle = pc;                   // el color se intensifica con la fase
    x.fillRect(bx+1, 41, (bw-2)*u, 4);
    if(boss.phF > 0) {                  // destello corto al cambiar de fase
      x.globalAlpha = Math.min(1, boss.phF/.22);
      x.fillStyle = '#fff';
      x.fillRect(bx+1, 41, (bw-2)*u, 4);
      x.globalAlpha = 1}
    for(let k = 1; k < nf; k++) {        // marcas de las fases sobre la barra
      const mx = bx+1+(bw-2)*(1-k/nf);
      x.fillStyle = '#14101e';
      x.fillRect(mx, 38, 2, 10);
      x.fillStyle = '#ffe478';
      x.fillRect(mx, 39, 1, 8)}
    x.fillStyle = 'rgba(8,10,26,.7)';
    x.fillRect(W/2-BN[boss.k].length*4-4, 49, BN[boss.k].length*8+8, 11);
    tx(BN[boss.k], W/2, 58, '#ffe478', 8);
    if(boss.phT > 0) {                 // etiqueta de fase: pequena, arriba de la barra y con fade
      x.globalAlpha = Math.min(1, boss.phT/.45);
      tx(boss.phLabel||('FASE '+(ph+1)), W/2, 36, pc, 8);
      x.globalAlpha = 1}}
  if(warnShow > 0) {                  // alerta de jefe: compacta, arriba y ~1 s (no tapa el campo)
    const bw = 132, bh = 30, bx = (W-bw)/2, by = 68;
    x.fillStyle = 'rgba(162,38,51,.82)';
    x.fillRect(bx, by, bw, bh);
    x.fillStyle = '#feae34';
    x.fillRect(bx, by, bw, 2);
    tx('ALERTA', W/2, by+15, '#fff', 10);
    tx(BN[LV[lvl].boss], W/2, by+27, '#ffe478', 8)}
  if(edgeT > 0) {                     // borde rojo pulsante: aviso de fase del jefe
    const a = Math.min(.6, edgeT*1.3)*(.45+.4*Math.sin(T*7));
    x.strokeStyle = 'rgba(228,59,68,'+a+')';
    x.lineWidth = 3;
    x.strokeRect(1.5, 1.5, W-3, H-3);
    x.strokeStyle = 'rgba(228,59,68,'+(a*.3)+')';
    x.lineWidth = 9;
    x.strokeRect(4.5, 4.5, W-9, H-9)}
  if(banner&&st != 'pause') {
    x.fillStyle = 'rgba(10,12,28,.7)';
    x.fillRect(0, H/2-34, W, 54);
    tx(banner.a, W/2, H/2-10, '#feae34', banner.a.length>12 ? 10: 16);
    if(banner.b)tx(banner.b, W/2, H/2+8, '#fff', 8)}
}
function logo(y) {
  const s = ['ESCUADRON', '1947'];
  for(const [i, c] of ['#a22633', '#f77622', '#feae34'].entries()) {
    x.font = '14px "Press Start 2P",monospace';
    x.textAlign = 'center';
    x.fillStyle = c;
    x.fillText(s[0], W/2+2-i, y+2-i);
    x.font = '34px "Press Start 2P",monospace';
    x.fillText(s[1], W/2+3-i*1.5, y+44-i*1.5)}
  x.fillStyle = '#fff';
  x.font = '34px "Press Start 2P",monospace';
  x.fillText(s[1], W/2, y+40)}
function render() {
  x.setTransform(QS, 0, 0, QS, 0, 0);
  x.imageSmoothingEnabled = false;
  FINB.length = 0;                          // botones de las pantallas finales (se recalculan cada frame)
  world();
  if(st == 'title') {
    x.fillStyle = 'rgba(6,8,22,.45)';
    x.fillRect(0, 0, W, H);
    logo(70);
    const b = Math.sin(T*2)*4;
    x.imageSmoothingEnabled = true;
    ds(PFS[3], W/2+14, 170+b+18, 0, 2.6, 2.6);
    ds(PF[3], W/2, 170+b, 0, 2.6, 2.6);
    x.imageSmoothingEnabled = false;
    if(Math.floor(T*1.6)%2)tx(touchMode ? 'TOCA PARA JUGAR': 'PULSA ENTER', W/2, 250, '#fff', 8);
    tx('HI-SCORE '+pad(hi), W/2, 20, '#feae34', 8);
    tx('1947 ESCUADRON SOFT', W/2, 306, '#5a6488', 8);
    touchUI();
    return}
  if(st == 'menu') {
    x.fillStyle = 'rgba(6,8,22,.5)';
    x.fillRect(0, 0, W, H);
    logo(56);
    drawMenu(150);
    touchUI();
    return}
  hud();
  if(st == 'pause') {
    x.fillStyle = 'rgba(6,8,22,.6)';
    x.fillRect(0, 0, W, H);
    tx(menuScr == 'pause' ? 'PAUSA': '', W/2, 110, '#fff', 16);
    drawMenu(140)}
  if(st == 'over') {                      // pantalla CONTINUAR (quedan fichas)
    const T0 = Math.max(24, Math.round((H-232)/2)), BX = 34, BW = W-68, BH = 32;
    x.fillStyle = 'rgba(6,8,22,.74)';
    x.fillRect(0, 0, W, H);
    tx('GAME OVER', W/2, T0+16, '#e43b44', 16);
    tx('CONTINUAR?', W/2, T0+46, '#fff', 12);
    tx(fichas > 1 ? 'FICHAS: '+(fichas-1): 'ULTIMA FICHA', W/2, T0+72, '#ffe478', 8);
    tx(String(Math.max(0, Math.ceil(contT))), W/2, T0+116, contT < 4 ? '#e43b44': '#9ccc65', 28);
    uiBtn(BX, T0+140, BW, BH, 'CONTINUAR ('+(touchMode ? 'TOCA': 'ENTER')+')', true, '#3fa9e0');
    uiBtn(BX, T0+178, BW, BH, 'TERMINAR', false);
    tx('NIVEL '+(lvl+1)+' · PUNTAJE '+pad(score), W/2, T0+224, '#8f96a8', 8)}
  if(st == 'final') {                    // pantalla PUNTAJE FINAL
    const T0 = Math.max(16, Math.round((H-262)/2)), BX = 34, BW = W-68, BH = 32;
    x.fillStyle = 'rgba(6,8,22,.8)';
    x.fillRect(0, 0, W, H);
    tx('PUNTAJE FINAL', W/2, T0+14, '#feae34', 14);
    if(recordNuevo)tx('NUEVO RECORD!', W/2, T0+34, '#9ccc65', 8);
    panel(18, T0+46, W-36, 96);
    tx('NIVEL ALCANZADO', 30, T0+66, '#b8c4e0', 8, 'left');
    tx('NIVEL '+(lvl+1), W-30, T0+66, '#fff', 8, 'right');
    tx('PUNTAJE', 30, T0+86, '#b8c4e0', 8, 'left');
    tx(pad(score), W-30, T0+86, '#9ccc65', 8, 'right');
    tx('HI-SCORE', 30, T0+106, '#b8c4e0', 8, 'left');
    tx(pad(hi), W-30, T0+106, '#feae34', 8, 'right');
    tx('FICHAS USADAS', 30, T0+126, '#b8c4e0', 8, 'left');
    tx(contUsed+'/'+FICHAS, W-30, T0+126, '#fff', 8, 'right');
    uiBtn(BX, T0+152, BW, BH, 'COMPARTIR', finSel == 0, '#3fa9e0');
    uiBtn(BX, T0+190, BW, BH, 'REINTENTAR', finSel == 1);
    uiBtn(BX, T0+228, BW, BH, 'MENU', finSel == 2);
    if(finMsg)tx(finMsg, W/2, T0+278, '#7ff0ff', 8);
    tx((touchMode ? 'TOCA UNA OPCION': 'ENTER · FLECHAS'), W/2, T0+278+ (finMsg ? 14: 0), '#5a6488', 8)}
  if(st == 'win') {
    const BX = 34, BW = W-68, BH = 32;
    x.fillStyle = 'rgba(6,8,22,.6)';
    x.fillRect(0, 0, W, H);
    tx('MISION CUMPLIDA', W/2, 40, '#feae34', 12);
    if(recordNuevo)tx('NUEVO RECORD!', W/2, 60, '#9ccc65', 8);
    panel(24, 70, W-48, 96);
    for(let i = 0;i<5;i++) {
      tx('NIVEL '+(i+1), 34, 84+i*13, '#b8c4e0', 8, 'left');
      tx(pad(lvScores[i]||0), W-34, 84+i*13, '#fff', 8, 'right')}
    x.fillStyle = '#feae34';
    x.fillRect(34, 150, W-68, 1);
    tx('TOTAL', 34, 162, '#9ccc65', 8, 'left');
    tx(pad(score), W-34, 162, '#9ccc65', 8, 'right');
    uiBtn(BX, 178, BW, BH, 'COMPARTIR', finSel == 0, '#3fa9e0');
    uiBtn(BX, 216, BW, BH, 'REINTENTAR', finSel == 1);
    uiBtn(BX, 254, BW, BH, 'MENU', finSel == 2);
    if(finMsg)tx(finMsg, W/2, 304, '#7ff0ff', 8)}
  touchUI();
}
function drawMenu(y0) {
  const L = items();
  if(menuScr == 'ctrl') {
    panel(16, y0-14, W-32, 166);
    (touchMode ? [['MOVER', 'ARRASTRAR'], ['DISPARAR', 'AUTOMATICO'], ['RIZO', 'BOTON AZUL'], ['BOMBA', 'BOTON ROJO'], ['PAUSA', 'BOTON II'], ['', ''], ['', '']]: [['MOVER', 'FLECHAS/WASD'], ['DISPARAR', 'Z / ESPACIO'], ['RIZO', 'X'], ['BOMBA ESPECIAL', 'C'], ['PAUSA', 'P / ESC'], ['PANT. COMPLETA', 'F'], ['MUSICA', 'M']]).forEach((r, i) => {
      tx(r[0], 28, y0+8+i*16, '#b8c4e0', 8, 'left');
      tx(r[1], W-28, y0+8+i*16, '#fff', 8, 'right')}
    );
    tx('> VOLVER', W/2, y0+138, '#feae34', 8);
    return}
  const h = L.length*20+22;
  panel(36, y0-14, W-72, h);
  L.forEach((s, i) => {
    const sel = i == menuI;
    if(sel) {
      dimg(MINI, 52, y0+i*20-1+(Math.floor(T*6)%2));
    }
    tx(s, W/2+6, y0+6+i*20, sel ? '#feae34': '#b8c4e0', 8)}
)}
