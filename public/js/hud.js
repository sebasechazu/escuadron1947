/* Escuadron 1947 - HUD y menus
   Marcador, paneles de pausa/victoria y pantallas de menu.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const pad = v => String(Math.floor(v)).padStart(7, '0');
const FINB = [];                            // rectangulos de los botones de las pantallas finales
const MENU_B = [];                           // rectangulos de las filas del menu (los fija drawMenu al dibujar)
const MENU_FILA = 20;                        // alto de cada fila del menu (px logicos): dibujo y zona de toque
function uiBtn(X, Y, w, h, label, sel, col) {
  x.fillStyle = sel ? 'rgba(254,174,52,.22)': 'rgba(8,10,26,.74)';
  x.fillRect(X, Y, w, h);
  x.strokeStyle = sel ? '#feae34': (col || '#5a6488');
  x.lineWidth = 1;
  x.strokeRect(X+.5, Y+.5, w-1, h-1);
  tx(label, X+w/2, Y+h/2+3, sel ? '#feae34': '#e8ecf5', 8);
  FINB.push({x: X, y: Y+HTOP, w, h, label})}
function panel(X, Y, w, h) {
  x.fillStyle = 'rgba(8,10,26,.88)';
  x.fillRect(X, Y, w, h);
  x.strokeStyle = '#feae34';
  x.lineWidth = 1;
  x.strokeRect(X+.5, Y+.5, w-1, h-1);
  x.strokeStyle = '#a22633';
  x.strokeRect(X+2.5, Y+2.5, w-5, h-5)}
/* ---------- franjas del HUD ---------- */
/* El canvas es franja superior + area de juego (W x H) + franja inferior.
   Las franjas son opacas y el mundo va recortado al area de juego: una bala,
   un enemigo o un item nunca se mezclan con el HUD. */
/* Los marcos se arman por partes (tapas naranjas + borde de metal + divisiones + pozos oscuros) a partir
   de las columnas reales del texto: cada pozo contiene su columna con 2 px de aire por lado y las divisiones
   caen entre columnas. Se arma una sola vez por franja (nunca por frame). */
const HUDP = {                             // pozos oscuros [x0, x1) y franja [y0, y1) en px logicos
  sup: {pozos: [[10, 88], [90, 160], [162, 246]], y0: 1, y1: 27},
  inf: {pozos: [[10, 72], [76, 180], [184, 246]], y0: 2, y1: 25}};
const MARCOH = {};
function marcoHud(k) {                     // marco de la franja k ('sup' | 'inf') a 1x logico, cacheado
  if(MARCOH[k])return MARCOH[k];
  const P = HUDP[k], h = k == 'sup' ? HTOP: HBOT, c = mk(W, h), g = c.getContext('2d');
  const R = (a, b, d, e, col) => { g.fillStyle = col; g.fillRect(a, b, d-a, e-b); };
  for(let j = 0;j<h;j++)for(let i = 0;i<W;i++) {                  // metal con dither, como la maqueta
    g.fillStyle = BAY[j&3][i&3] < 6 ? '#919ea7': '#798792';
    g.fillRect(i, j, 1, 1)}
  R(0, 0, W, 1, '#d9e1e4'); R(0, h-1, W, h, '#293444');           // luz arriba, sombra abajo
  for(const [a, b] of [[0, 10], [W-10, W]]) {                     // tapas naranjas con bisel
    R(a, 0, b, h, '#f9920b');
    R(a, 0, b, 1, '#faca7a'); R(a, h-1, b, h, '#a44116');
    R(a, 1, a+1, h-1, '#ee7605'); R(b-1, 1, b, h-1, '#ac5a1f')}
  for(let n = 1;n<P.pozos.length;n++) {                           // divisiones: luz a la izquierda, sombra a la derecha
    const a = P.pozos[n-1][1], b = P.pozos[n][0];
    R(a, 1, a+1, h-1, '#d9e1e4'); R(b-1, 1, b, h-1, '#435264')}
  for(const [a, b] of P.pozos) {                                  // pozos oscuros con sombra interna
    R(a, P.y0, b, P.y1, '#0d1728');
    R(a, P.y0, b, P.y0+1, '#293444'); R(a, P.y0, a+1, P.y1, '#293444')}
  return MARCOH[k] = c}
function hudBottom() {
  const BY = HTOP+H, L = BY+10, CY = BY+17;   // fila de rotulos y fila de indicadores
  x.drawImage(marcoHud('inf'), 0, BY, W, HBOT);
  // vidas de reserva: avion + numero (tambien cuando es 0)
  tx('VIDAS', 12, L, '#b8c4e0', 6, 'left');     // rotulos de 6 px: dejan aire entre las dos filas
  x.drawImage(MINI.hd, 12, CY-4, 16, 10);
  tx('x'+Math.min(Math.max(0, lives), 99), 34, CY+4, lives > 0 ? '#9ccc65': '#e43b44', 8, 'left');
  // rizos que quedan: un punto celeste (color del boton) por cada uno
  tx('RIZOS', W/2, L, '#b8c4e0', 6);
  const nr = Math.max(3, cargas);
  for(let i = 0;i<nr;i++) {
    x.beginPath();
    x.arc(W/2-(nr-1)*6+i*12, CY+1, 3.5, 0, 7);
    x.fillStyle = i<cargas ? '#3fa9e0': '#2b3048';
    x.fill()}
  if(kd)return;                             // duelo: no hay power
  // power del disparo: barra segmentada
  const n = pcap(), seg = Math.floor((56-(n-1))/n), X0 = W-12-n*(seg+1)+1;
  tx('POWER', W-12, L, '#b8c4e0', 6, 'right');
  for(let i = 0;i<n;i++) {
    x.fillStyle = '#4a5270';
    x.fillRect(X0+i*(seg+1), CY-3, seg, 8);
    x.fillStyle = i<pw ? (i >= 4 ? '#7ff0ff': '#feae34'): '#171b2e';
    x.fillRect(X0+1+i*(seg+1), CY-2, seg-2, 6)}
}
function hudTop() {                       // franja superior: puntajes y barra del jefe
  x.drawImage(marcoHud('sup'), 0, 0, W, HTOP);
  const y1 = 11, y2 = 21;                 // dos filas dentro de los pozos: 2 px de aire arriba y abajo (la tinta baja 1 px por la sombra)
  const phL = boss&&boss.phT > 0 ? (boss.phLabel||('FASE '+(Math.max(0, boss.ph)+1))): '', nom = boss ? BN[boss.k]: 'NIVEL '+(lvl+1);
  const cLab = phL || 'TOTAL';
  const pon = (s, X, Y, col, al, w) => tx(s, X, Y, col, s.length*8 <= w ? 8: 6, al);   // si no entra a 8 px, a 6 px
  pon(nom, 13, y1, boss ? '#ffe478': '#e43b44', 'left', 72);       // pozo izquierdo: 72 px de contenido + 1 de sombra, con 2 px de aire por lado
  tx(pad(lvScore), 13, y2, '#fff', 8, 'left');
  pon(cLab, 125, y1, phL ? '#f77622': '#9ccc65', 'center', 64);    // pozo central: 64 px de contenido
  tx(pad(score), 125, y2);
  tx('FICHA x'+Math.max(0, fichas-1), W-13, y1, '#ffe478', 8, 'right');   // fichas que quedan
  tx('HI', W-74, y2, '#feae34', 8, 'right');               // 4 px de aire antes de los digitos
  tx(pad(hi), W-13, y2, '#fff', 8, 'right');
  if(boss) {
    const bx = 10, bw = W-20, u = Math.max(0, boss.hp/boss.max), nf = BOSS[boss.k].fases, ph = Math.max(0, boss.ph);
    const pc = ph >= nf-1 ? '#e43b44': ph >= nf-2 ? '#f77622': ph >= 1 ? '#feae34': '#9ccc65';
    x.fillStyle = '#14101e';            // barra del jefe, a todo el ancho de la franja
    x.fillRect(bx, 24, bw, 3);            // 2 px de aire bajo la segunda fila de texto
    x.fillStyle = pc;                   // el color se intensifica con la fase
    x.fillRect(bx+1, 25, (bw-2)*u, 2);
    if(boss.phF > 0) {                  // destello corto al cambiar de fase
      x.globalAlpha = Math.min(1, boss.phF/.22);
      x.fillStyle = '#fff';
      x.fillRect(bx+1, 25, (bw-2)*u, 2);
      x.globalAlpha = 1}
    for(let k = 1; k < nf; k++) {        // marcas de las fases sobre la barra
      const mx = bx+1+(bw-2)*(1-k/nf);
      x.fillStyle = '#14101e';
      x.fillRect(mx, 24, 2, 3);
      x.fillStyle = '#ffe478';
      x.fillRect(mx, 24, 1, 3)}}}
function hud() {
  if(kd) {                 // duelo: HUD propio (tiempo, vida de Kaneda, rizos)
    if(intro && intro.k == 'kaneda') {              // la presentacion secreta es a pantalla completa (como la maqueta): franjas a oscuro
      x.fillStyle = '#040206';
      x.fillRect(0, 0, W, HTOP);
      x.fillRect(0, HTOP+H, W, HBOT);
      return}
    hudDuel();
    return}
  hudTop();
  hudBottom();
  x.save();
  x.translate(0, HTOP);     // los avisos (tally, borde, cartel) viven dentro del area de juego
  if(st == 'clear'&&tally) {
    const t = tally.t, cnt = (v, a) => v*Math.min(1, Math.max(0, (t-a)/.7));
    panel(20, H/2-70, W-40, 132);
    tx(lvl<4 ? 'NIVEL '+(lvl+1)+' COMPLETADO': 'JEFE FINAL DERRIBADO', W/2, H/2-50, '#feae34', 8);
    const rows = [['PUNTOS NIVEL', tally.pts, .4], ['JEFE', tally.boss, 1.2], ['CARGAS x'+tally.rn, tally.roll, 2]];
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
  x.restore();
}
/* logo de metal como la maqueta: bisel de 3 colores + degradado de acero + brillo diagonal.
   Se genera una sola vez por texto y tamano (a 4x) y se cachea: nunca por frame. */
const METAL = {};
function metal(s, px) {
  const k = s+'@'+px;
  if(!METAL[k]) {
    const h = px+8, c = mk(W*4, h*4), g = c.getContext('2d'), cx = W*2, cy = h*2;
    g.font = (px*4)+'px "Press Start 2P",monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    ['#a22633', '#f77622', '#feae34'].forEach((col, i) => {
      g.fillStyle = col;
      g.fillText(s, cx+(2-i)*4, cy+(2-i)*4)});
    g.fillStyle = '#fff';
    g.fillText(s, cx, cy);
    g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(0, cy-px*2, 0, cy+px*2);
    gr.addColorStop(0, 'rgba(255,255,255,.95)');
    gr.addColorStop(.42, 'rgba(226,236,250,.8)');
    gr.addColorStop(.52, 'rgba(110,130,168,.85)');
    gr.addColorStop(1, 'rgba(236,242,252,.92)');
    g.fillStyle = gr;
    g.fillRect(0, 0, c.width, c.height);
    g.translate(cx, cy);
    g.rotate(-.45);
    g.fillStyle = 'rgba(255,255,255,.6)';
    g.fillRect(-px*12, -px*.4, px*24, px*.8);
    METAL[k] = c}
  return METAL[k]}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(() => { for(const k in METAL)delete METAL[k]; });   // si la fuente llego tarde, se regenera
/* marco interior real de panel.png, medido sobre la imagen (px logicos): 8 arriba (el mismo marco de metal que abajo), 8 abajo y 9 a cada lado */
const PANEL_BORDE = {sup: 8, inf: 8, izq: 9, der: 9};
function panelArte(X, Y, w, h) {             // panel de la maqueta en 9 partes (cacheado por tamano)
  const im = UI.panel;
  if(im)x.drawImage(marco9(im, w, h, PANEL_BORDE), X, Y, w, h);
  else panel(X, Y, w, h)}
function render() {
  x.setTransform(QS, 0, 0, QS, 0, 0);
  x.imageSmoothingEnabled = false;
  FINB.length = 0;                          // botones de las pantallas finales (se recalculan cada frame)
  MENU_B.length = 0;                         // filas del menu (idem)
  world();
  if(st == 'title') {
    x.save();
    x.translate(0, HTOP);
    x.fillStyle = 'rgba(6,8,22,.45)';
    x.fillRect(0, 0, W, H);
    const T0 = 30+Math.max(0, H-268)/2, b = Math.sin(T*2)*4;   // bloque de logo centrado entre el HI-SCORE y el avion
    if(UI.emblema)x.drawImage(UI.emblema, W/2-64, T0, 128, 48);
    x.drawImage(metal('ESCUADRON', 22), 0, T0+54, W, 30);
    x.drawImage(metal('1947', 40), 0, T0+84, W, 48);
    x.imageSmoothingEnabled = true;
    ds(PFS[3], W/2+14, H-78+b+18, 0, 2, 2);
    ds(PF[3], W/2, H-78+b, 0, 2, 2);
    x.imageSmoothingEnabled = false;
    if(!listo)tx('CARGANDO...', W/2, H-40, '#b8c4e0', 8);
    else if(Math.floor(T*1.6)%2)tx(touchMode ? 'TOCA PARA JUGAR': 'PULSA ENTER', W/2, H-40, '#fff', 8);
    tx('HI-SCORE '+pad(hi), W/2, 20, '#feae34', 8);
    tx('1947 ESCUADRON SOFT', W/2, H-14, '#5a6488', 8);
    x.restore();
    touchUI();
    return}
  if(st == 'menu') {
    x.save();
    x.translate(0, HTOP);
    x.fillStyle = 'rgba(6,8,22,.5)';
    x.fillRect(0, 0, W, H);
    if(UI.emblema)x.drawImage(UI.emblema, W/2-64, 14, 128, 48);
    x.drawImage(metal('ESCUADRON', 16), 0, 66, W, 24);
    x.drawImage(metal('1947', 28), 0, 88, W, 36);
    drawMenu(150);
    x.restore();
    touchUI();
    return}
  if(st == 'rank') {                  // pantalla del ranking
    x.save();
    x.translate(0, HTOP);
    rkDibujar();
    x.restore();
    touchUI();
    return}
  hud();
  if(st == 'pause') {
    x.save();
    x.translate(0, HTOP);
    x.fillStyle = 'rgba(6,8,22,.6)';
    x.fillRect(0, 0, W, H);
    tx(menuScr == 'pause' ? 'PAUSA': '', W/2, 110, '#fff', 16);
    drawMenu(140);
    x.restore()}
  if(st == 'over') {                      // pantalla CONTINUAR (quedan fichas)
    const T0 = Math.max(24, Math.round((H-248)/2)), BH = 30, AIRE = 4;
    const PX = 14, PW = W-28, PY = T0+132, PH = PANEL_BORDE.sup+PANEL_BORDE.inf+AIRE*2+BH*2+6;   // barra de remaches, aire, dos botones y 6 px entre ellos
    const BX = PX+PANEL_BORDE.izq+AIRE, BW = PW-PANEL_BORDE.izq-PANEL_BORDE.der-AIRE*2;
    x.save();
    x.translate(0, HTOP);
    x.fillStyle = 'rgba(6,8,22,.74)';
    x.fillRect(0, 0, W, H);
    tx('GAME OVER', W/2, T0+16, '#e43b44', 16);
    tx('CONTINUAR?', W/2, T0+46, '#fff', 12);
    tx(fichas > 1 ? 'FICHAS: '+(fichas-1): 'ULTIMA FICHA', W/2, T0+72, '#ffe478', 8);
    tx(String(Math.max(0, Math.ceil(contT))), W/2, T0+116, contT < 4 ? '#e43b44': '#9ccc65', 28);
    panelArte(PX, PY, PW, PH);
    uiBtn(BX, PY+PANEL_BORDE.sup+AIRE, BW, BH, 'CONTINUAR ('+(touchMode ? 'TOCA': 'ENTER')+')', true);
    uiBtn(BX, PY+PANEL_BORDE.sup+AIRE+BH+6, BW, BH, 'TERMINAR', false);
    tx('NIVEL '+(lvl+1)+' · PUNTAJE '+pad(score), W/2, PY+PH+13, '#8f96a8', 8);   // 6 px de aire bajo el panel
    x.restore()}
  if(st == 'final') {                    // pantalla PUNTAJE FINAL
    const T0 = Math.max(8, Math.round((H-304)/2)), BX = 34, BW = W-68, BH = 28;
    x.save();
    x.translate(0, HTOP);
    x.fillStyle = 'rgba(6,8,22,.8)';
    x.fillRect(0, 0, W, H);
    tx('PUNTAJE FINAL', W/2, T0+14, '#feae34', 14);
    if(recordNuevo)tx('NUEVO RECORD!', W/2, T0+34, '#9ccc65', 8);
    const PY = T0+44, Y0 = PY + PANEL_BORDE.sup + 11;     // las 4 filas quedan centradas: 4 px de aire arriba y abajo
    panelArte(14, PY, W-28, 93);
    tx('NIVEL ALCANZADO', 30, Y0, '#b8c4e0', 8, 'left');
    tx('NIVEL '+(lvl+1), W-30, Y0, '#fff', 8, 'right');
    tx('PUNTAJE', 30, Y0+20, '#b8c4e0', 8, 'left');
    tx(pad(score), W-30, Y0+20, '#9ccc65', 8, 'right');
    tx('HI-SCORE', 30, Y0+40, '#b8c4e0', 8, 'left');
    tx(pad(hi), W-30, Y0+40, '#feae34', 8, 'right');
    tx('FICHAS USADAS', 30, Y0+60, '#b8c4e0', 8, 'left');
    tx(contUsed+'/'+FICHAS, W-30, Y0+60, '#fff', 8, 'right');
    uiBtn(BX, T0+142, BW, BH, 'COMPARTIR', finSel == 0, '#3fa9e0');
    uiBtn(BX, T0+174, BW, BH, 'REINTENTAR', finSel == 1);
    uiBtn(BX, T0+206, BW, BH, 'RANKING', finSel == 2, '#7ff0ff');
    uiBtn(BX, T0+238, BW, BH, 'MENU', finSel == 3);
    if(finMsg)tx(finMsg, W/2, T0+274, '#7ff0ff', 8);
    tx((touchMode ? 'TOCA UNA OPCION': 'ENTER · FLECHAS'), W/2, T0+279+ (finMsg ? 14: 0), '#5a6488', 8);   // 6 px de aire bajo el boton MENU
    x.restore()}
  if(st == 'kdwin'||st == 'kdlose') {
    x.save();
    x.translate(0, HTOP);
    drawKdEnd();
    x.restore()}
  if(st == 'win') {
    const BX = 34, BW = W-68, BH = 28;
    x.save();
    x.translate(0, HTOP);
    x.fillStyle = 'rgba(6,8,22,.6)';
    x.fillRect(0, 0, W, H);
    tx('MISION CUMPLIDA', W/2, 34, '#feae34', 12);
    if(recordNuevo)tx('NUEVO RECORD!', W/2, 50, '#9ccc65', 8);
    const PY = 54, Y0 = PY + PANEL_BORDE.sup + 11;     // 4 px de aire arriba y abajo contra el marco
    panelArte(14, PY, W-28, 104);
    for(let i = 0;i<5;i++) {
      tx('NIVEL '+(i+1), 34, Y0+i*12, '#b8c4e0', 8, 'left');
      tx(pad(lvScores[i]||0), W-34, Y0+i*12, '#fff', 8, 'right')}
    x.fillStyle = '#feae34';
    x.fillRect(34, Y0+59, W-68, 1);
    tx('TOTAL', 34, Y0+71, '#9ccc65', 8, 'left');
    tx(pad(score), W-34, Y0+71, '#9ccc65', 8, 'right');
    uiBtn(BX, 162, BW, BH, 'COMPARTIR', finSel == 0, '#3fa9e0');
    uiBtn(BX, 194, BW, BH, 'REINTENTAR', finSel == 1);
    uiBtn(BX, 226, BW, BH, 'RANKING', finSel == 2, '#7ff0ff');
    uiBtn(BX, 258, BW, BH, 'MENU', finSel == 3);
    if(finMsg)tx(finMsg, W/2, 294, '#7ff0ff', 8);
    x.restore()}
  touchUI();
}
function drawMenu(y0) {
  const L = items();
  if(menuScr == 'ctrl') {
    const Y0 = y0-26+PANEL_BORDE.sup+11;               // 4 px de aire bajo la barra de remaches
    panelArte(12, y0-26, W-24, 162);              // 4 px de aire arriba y abajo contra el marco
    (touchMode ? [['MOVER', 'DEDO APOYADO'], ['RIZO + BOMBA', 'BOTON UNICO'], ['PAUSA', 'BOTON II'], ['SILENCIAR', 'ALTAVOZ'], ['', ''], ['', ''], ['', '']]: [['MOVER', 'FLECHAS/WASD'], ['DISPARAR', 'Z / ESPACIO'], ['RIZO + BOMBA', 'X / C'], ['PAUSA', 'P / ESC'], ['PANT. COMPLETA', 'F'], ['MUSICA', 'M']]).forEach((r, i) => {
      tx(r[0], 28, Y0+i*16, '#b8c4e0', 8, 'left');
      tx(r[1], W-28, Y0+i*16, '#fff', 8, 'right')}
    );
    tx('> VOLVER', W/2, y0+122, '#feae34', 8);
    return}
  const h = L.length*MENU_FILA+13, Y0 = y0-26+PANEL_BORDE.sup+11;   // 4 px de aire arriba y abajo contra el marco
  panelArte(30, y0-26, W-60, h);
  L.forEach((s, i) => {
    const sel = i == menuI;
    if(sel) {                                // cursor: el P-38 de la maqueta
      x.imageSmoothingEnabled = true;
      x.drawImage(PF[3].hd, 50, y0+i*MENU_FILA-20+(Math.floor(T*6)%2), 14, 13);
      x.imageSmoothingEnabled = false;
    }
    tx(s, W/2+6, Y0+i*MENU_FILA, sel ? '#feae34': '#b8c4e0', 8);
    MENU_B.push({x: 30, y: HTOP+y0-26+PANEL_BORDE.sup+i*MENU_FILA, w: W-60, h: MENU_FILA})}   // la fila dibujada es la zona de toque
)}
