/* Escuadron 1947 - presentacion de los jefes
   Retratos pixel art de los pilotos, frases y cartel de desafio.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- datos: nave, piloto y frase ---------- */
const PILOT = {
  b1: {ship: 'HALCON VERDE', pilot: 'HALCON', line: '¿Un solo avión? Esto va a ser rápido.',
    skin: '#e8b088', skin2: '#b8785a', suit: '#4e6b34', suit2: '#31471f', collar: '#ded6bc', acc: '#5f9e3a', acc2: '#3d6b28', style: 'goggles'},
  b2: {ship: 'GIGANTE GRIS', pilot: 'MARTILLO', line: 'Nadie pasa por encima de mí.',
    skin: '#d9a882', skin2: '#a87454', suit: '#6a6a7c', suit2: '#43434f', collar: '#c8c8d4', acc: '#9a9ab4', acc2: '#5a5a70', style: 'helm'},
  b3: {ship: 'CONDOR', pilot: 'CORSARIO', line: 'La costa arde. Vos sos el próximo.',
    skin: '#e0a878', skin2: '#b07850', suit: '#7a4a2c', suit2: '#4d2d1a', collar: '#e0d8c0', acc: '#c9a227', acc2: '#2a3a66', style: 'cap'},
  b4: {ship: 'ALA NEGRA', pilot: 'NIEBLA', line: 'En la tormenta no me vas a ver venir.',
    skin: '#c9b0a8', skin2: '#9a7f7a', suit: '#2a2436', suit2: '#181422', collar: '#4a3a60', acc: '#7a4bd0', acc2: '#3a2a58', style: 'hood'},
  b5: {ship: 'LEVIATAN', pilot: 'ALMIRANTE', line: 'Hundiste mi flota. Ahora te toca a vos.',
    skin: '#e8c0a0', skin2: '#b88a68', suit: '#5a2230', suit2: '#36141e', collar: '#e0d8c0', acc: '#feae34', acc2: '#a22633', style: 'captain'},
  };
/* el jefe secreto tiene presentacion propia (no usa este formato) */
const KSEC = {line: '¡Por fin un digno oponente!'};

/* ---------- retrato pixel art (56x56) ---------- */
function pilotArt(D) {
  const c = mk(56, 56), g = c.getContext('2d');
  const R = (col, x, y, w, h) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h)};
  const sk = D.skin, sk2 = D.skin2, su = D.suit, su2 = D.suit2, ac = D.acc, ac2 = D.acc2;
  // torso: trapecio de hombros
  R(su2, 8, 52, 40, 4);
  R(su, 10, 48, 36, 4);
  R(su, 12, 44, 32, 4);
  R(su, 15, 40, 26, 4);
  R(su, 18, 37, 20, 3);
  R(su2, 8, 53, 36, 3);
  for(let i = 0; i < 6; i++)R(D.collar, 25-i, 37+i, 2+i*2, 1);   // camisa en V
  R(sk2, 23, 31, 10, 7);                                        // cuello
  // cara
  R(sk, 21, 8, 14, 2);
  R(sk, 19, 9, 18, 2);
  R(sk, 16, 11, 24, 18);
  R(sk, 18, 29, 20, 2);
  R(sk, 21, 31, 14, 2);
  R(sk2, 34, 11, 6, 19);
  R(sk2, 30, 30, 6, 2);
  R(sk2, 13, 19, 3, 6);
  R(sk2, 40, 19, 3, 6);
  R('#1c1622', 20, 20, 4, 3);          // ojos
  R('#1c1622', 32, 20, 4, 3);
  R('#fff', 20, 20, 2, 1);
  R('#fff', 32, 20, 2, 1);
  R('#241c26', 19, 18, 6, 1);          // cejas
  R('#241c26', 31, 18, 6, 1);
  R(sk2, 27, 23, 2, 4);                // nariz
  R(sk2, 25, 26, 5, 1);
  R('#8a3a3a', 24, 29, 8, 1);          // boca
  // tocado: cada piloto con una silueta propia
  if(D.style == 'goggles') {
    R(ac, 18, 4, 20, 2);
    R(ac, 15, 6, 26, 6);
    R(ac2, 15, 11, 26, 2);
    R('#2a2028', 14, 17, 28, 6);       // cinta
    R('#2a2028', 13, 18, 30, 4);
    R('#ffe478', 18, 19, 8, 4);        // lentes
    R('#ffe478', 30, 19, 8, 4);
    R('#fff8d0', 19, 19, 3, 1);
    R('#fff8d0', 31, 19, 3, 1);
    R('#3a2a18', 12, 19, 3, 2);
    R('#3a2a18', 41, 19, 3, 2)}
  else if(D.style == 'helm') {
    R(ac, 17, 5, 22, 3);
    R(ac, 14, 8, 28, 8);
    R(ac2, 13, 15, 30, 3);             // ala del casco
    R('#c8c8d4', 20, 9, 14, 1);
    R('#4a4a58', 26, 6, 3, 2);
    R('#7a2028', 30, 23, 2, 7);         // cicatriz
    R('#7a2028', 28, 24, 2, 2)}
  else if(D.style == 'cap') {
    R(ac2, 20, 5, 16, 2);
    R(ac2, 17, 7, 22, 8);              // gorra
    R('#14101e', 14, 14, 28, 3);        // visera
    R(ac, 26, 9, 5, 4);                // insignia
    R('#e8c860', 27, 10, 3, 2);
    R('#e8e0c0', 39, 2, 4, 10);         // pluma
    R('#c9b890', 40, 1, 3, 9)}
  else if(D.style == 'hood') {
    R(ac2, 13, 4, 30, 11);             // capucha
    R(ac2, 11, 12, 6, 20);
    R(ac2, 39, 12, 6, 20);
    R(ac2, 16, 32, 24, 9);             // capucha sobre los hombros
    R(ac, 14, 5, 28, 4);
    R('#c86ad0', 20, 20, 4, 2);        // brillo en los ojos
    R('#c86ad0', 32, 20, 4, 2);
    R('#7a2028', 18, 18, 6, 1)}
  else if(D.style == 'captain') {
    R(ac2, 18, 2, 20, 2);
    R(ac2, 15, 4, 26, 10);             // gorra de capitan
    R('#14101e', 11, 13, 34, 3);        // ala
    R(ac, 15, 11, 26, 3);              // galon
    R('#ffe478', 26, 4, 6, 6);         // insignia
    R('#14101e', 27, 5, 4, 4);
    R('#d8d8e0', 21, 27, 14, 5);       // barba
    R('#b0b0c0', 21, 30, 14, 2);
    R(ac, 12, 46, 4, 4)}               // boton
  return outline(shade(c))}
const PORT = {};
for(const k in PILOT)PORT[k] = pilotArt(PILOT[k]);

/* ---------- jefe secreto: retrato grande (112x112, el doble que el resto) ---------- */
/* Original y propio: rostro con rasgos, casco con visor y cuello de vuelo
   con volumen (luz y sombra). Nada de bloques planos. */
function kanedaArt() {
  const c = mk(112, 112), g = c.getContext('2d');
  const R = (col, x, y, w, h) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h)};
  const SKIN = '#e6b28c', SKIN2 = '#c08a60', SKIN3 = '#96654a';
  const SUIT = '#3e5b47', SUIT2 = '#2c4434', SUIT3 = '#1d2f25', SUITL = '#55755c';
  const HLM = '#95a0ae', HLM2 = '#6d7887', HLM3 = '#4a5462';
  const VIS = '#d9a13a', VIS2 = '#a5701f', VISL = '#ffd98a';
  const COL = '#4c5665', COL2 = '#333c49', COL3 = '#616c7c';
  // traje de vuelo y hombros
  R(SUIT2, 6, 100, 100, 12);
  R(SUIT, 12, 92, 88, 12);
  R(SUITL, 20, 92, 30, 6);
  R(SUITL, 62, 92, 30, 6);
  R(SUIT3, 0, 106, 112, 6);
  // cuello de vuelo: acolchado, con volumen (canto claro, cuerpo, sombra)
  R(COL2, 22, 78, 68, 16);
  R(COL, 22, 74, 68, 12);
  R(COL3, 26, 72, 60, 4);
  R(COL2, 22, 88, 68, 6);
  R(COL2, 52, 74, 8, 18);
  R(VIS, 26, 80, 12, 5);
  R(VIS, 74, 80, 12, 5);
  // cuello de piel
  R(SKIN3, 46, 66, 20, 14);
  R(SKIN2, 48, 66, 16, 10);
  // rostro
  R(SKIN2, 38, 34, 36, 40);
  R(SKIN, 40, 32, 32, 40);
  R(SKIN, 44, 70, 24, 6);
  R(SKIN3, 66, 36, 10, 34);
  R(SKIN3, 44, 66, 24, 6);
  // casco
  R(HLM3, 30, 14, 52, 26);
  R(HLM2, 28, 10, 56, 26);
  R(HLM, 32, 8, 48, 20);
  R('#aab4c2', 38, 8, 30, 6);
  R(HLM3, 28, 34, 56, 5);
  R(HLM2, 26, 36, 12, 22);
  R(HLM2, 74, 36, 12, 22);
  R(HLM3, 30, 52, 6, 12);
  R(HLM3, 76, 52, 6, 12);
  // visor ambar (levantado sobre la frente)
  R(VIS2, 36, 24, 40, 14);
  R(VIS, 38, 26, 36, 10);
  R(VISL, 40, 27, 16, 4);
  R(HLM3, 36, 36, 40, 3);
  // rasgos del rostro
  R('#1c1622', 42, 46, 12, 3);
  R('#1c1622', 58, 46, 12, 3);
  R('#f4f8fe', 44, 50, 10, 5);
  R('#f4f8fe', 58, 50, 10, 5);
  R('#241c26', 47, 50, 4, 5);
  R('#241c26', 61, 50, 4, 5);
  R(SKIN3, 53, 54, 6, 10);
  R(SKIN2, 55, 54, 3, 9);
  R('#8a3a3a', 48, 66, 16, 3);
  R(SKIN3, 44, 74, 24, 4);
  // correa de la barbilla
  R(HLM3, 34, 54, 4, 18);
  R(HLM3, 74, 54, 4, 18);
  R(HLM3, 38, 70, 36, 3);
  return outline(shade(c))}
const KAN_W = 112;                   // el retrato secreto es el doble que los otros (56)
const KAN_PORT = kanedaArt();
let KAN_IMG = null;                    // retrato PNG a 4x (448x448) si cargo; si no, el de codigo
function kanRetratos() {               // silueta negra y version bajo luz roja: se arman una sola vez
  if(KAN_IMG)return KAN_IMG;
  const im = UI['retrato-kaneda'], base = im ? png4(im) : KAN_PORT;
  const red = mk(base.width, base.height), g = red.getContext('2d');
  g.drawImage(base, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(226,64,48,.62)';
  g.fillRect(0, 0, red.width, red.height);
  return KAN_IMG = {base, sil: tint(base, '#0a0710'), red}}

/* ---------- cartel ---------- */
const INTRO_SHOW = 4;                   // duracion del cartel (s)
const INTRO_SECRET = 6;                // duracion de la presentacion del jefe secreto (s)
const SEC_TYPE = 3.5;                   // la frase del jefe secreto empieza a escribirse aqui (s)
const SEC_SPAN = 2.3;                   // ... y tarda 2,3 s: ~88 ms por letra (los otros, ~67 ms)
const INTRO_CPL = 25;                   // caracteres por linea (Press Start 2P: 8 px por caracter): 200 px dejan aire dentro del panel
const INTRO_PW = W-24, INTRO_PX = 12, INTRO_PY = 58;
function wrapTx(s, cpl) {
  const out = [];
  let cur = '';
  for(const w of s.split(' ')) {
    if(!cur)cur = w;
    else if(cur.length+1+w.length <= cpl)cur += ' ' + w;
    else {
      out.push(cur);
      cur = w}}
  if(cur)out.push(cur);
  return out}
for(const k in PILOT)PILOT[k].ln = wrapTx(PILOT[k].line, INTRO_CPL);
function introRect() {
  if(intro && intro.k == 'kaneda'){const L = secretLayout(); return {x: INTRO_PX, y: L.labY, w: INTRO_PW, h: L.lineY - L.labY + 16}}
  const n = (intro ? PILOT[intro.k].ln : PILOT.b1.ln).length;
  return {x: INTRO_PX, y: INTRO_PY, w: INTRO_PW, h: 88 + n*11}}   // marco real del panel (8 arriba, 8 abajo) + 4 px de aire + retrato de 56 + 10 + frase
/* texto que se escribe letra por letra: arranca rapido y deja la frase entera
   antes de que se cierre el cartel */
function introTyped(len, t, dur) {
  const start = dur > 3 ? .4: .18, span = dur*.55;
  if(t <= start)return 0;
  return Math.min(len, Math.floor((t-start)/span*len))}
/* ---------- presentacion del jefe secreto (Kaneda) ---------- */
/* Pantalla completa a oscuras, "JEFE SECRETO", el retrato grande como silueta
   negra que se revela con una luz roja y el nombre en grande. La frase se
   escribe mas despacio que en los otros jefes. */
function secretLayout() {
  const oy = Math.round((H - 320) * .35);    // en pantallas altas el bloque baja
  const portY = 34 + oy;                    // 10 px de aire entre el rotulo, el retrato, el nombre y la frase
  return {labY: portY - 10, portY, nameY: portY + KAN_W + 30, lineY: portY + KAN_W + 46.5}}
function drawSecretIntro() {
  const t = intro.t, L = secretLayout();
  x.fillStyle = 'rgba(4,2,6,'+(Math.min(1, t/.55)*.97)+')';
  x.fillRect(0, 0, W, H);
  if(t < .3)return;
  const fl = .5 + .5*Math.sin(t*24);          // parpadeo de alerta
  x.globalAlpha = Math.min(1, (t-.3)/.25);
  tx('JEFE SECRETO', W/2, L.labY, fl > .5 ? '#e43b44': '#a22633', 8);
  x.globalAlpha = 1;
  const bx = Math.round((W - KAN_W)/2), by = L.portY;
  const q = x.createRadialGradient(bx + KAN_W/2, by + KAN_W/2, 4, bx + KAN_W/2, by + KAN_W/2, KAN_W*.9);
  q.addColorStop(0, 'rgba(158,18,28,.8)');
  q.addColorStop(.55, 'rgba(74,6,14,.5)');
  q.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = q;
  x.fillRect(bx - 40, by - 40, KAN_W + 80, KAN_W + 80);
  const R = kanRetratos();
  x.globalAlpha = Math.min(1, (t-.75)/.5);
  x.drawImage(R.sil, bx, by, KAN_W, KAN_W);   // silueta negra
  x.globalAlpha = 1;
  const rv = Math.max(0, Math.min(1, (t - 1.9)/1.5));
  if(rv > 0) {
    const cx = bx + KAN_W/2, cy = by + KAN_W/2, r = rv*KAN_W*.78;
    x.save();
    x.beginPath();
    x.arc(cx, cy, r, 0, 7);
    x.clip();
    x.drawImage(R.red, bx, by, KAN_W, KAN_W); // revelado con luz roja
    x.restore();
    x.strokeStyle = 'rgba(255,140,100,.9)';
    x.lineWidth = 1;
    x.beginPath();
    x.arc(cx, cy, r, 0, 7);
    x.stroke();
    x.strokeStyle = 'rgba(228,59,68,.35)';
    x.beginPath();
    x.arc(cx, cy, r + 3, 0, 7);
    x.stroke()}
  if(t > 3.4) {
    x.globalAlpha = Math.min(1, (t - 3.4)/.3);
    tx('KANEDA', W/2, L.nameY, '#ffe478', 20);
    x.globalAlpha = 1}
  const n = Math.max(0, Math.min(KSEC.line.length, Math.floor((t - SEC_TYPE)/SEC_SPAN*KSEC.line.length)));
  if(n > 0)tx(KSEC.line.slice(0, n), W/2, L.lineY, '#fff', 8)}
function drawIntro() {
  if(!intro||intro.ph != 'show')return;
  if(intro.k == 'kaneda')return drawSecretIntro();
  const D = PILOT[intro.k], dur = intro.fast ? INTRO_SHOW*.5: INTRO_SHOW;
  const u = Math.min(1, intro.t/.35), r = introRect(), Y = r.y-(1-u)*20;
  x.globalAlpha = Math.min(1, u*1.4);
  panelArte(r.x, Y, r.w, r.h);              // panel en pixel art de la maqueta (9 partes, marco real de panel.png)
  const RX = r.x+PANEL_BORDE.izq+4, RY = Y+PANEL_BORDE.sup+4;        // retrato con 4 px de aire contra el marco
  x.drawImage(UI['retrato-'+intro.k] || PORT[intro.k], RX, RY, 56, 56);
  const cx = RX+60+(r.w-PANEL_BORDE.der-(RX-r.x)-60)/2;               // centro del espacio a la derecha del retrato
  tx(D.ship, cx, RY+25, '#feae34', 8);                                // titulo y nombre centrados en su espacio, a 11 px
  tx('PILOTO '+D.pilot, cx, RY+36, '#9ccc65', 8);
  const s = D.line.slice(0, introTyped(D.line.length, intro.t, dur));
  wrapTx(s, INTRO_CPL).forEach((l, i) => tx(l, W/2, RY+73+i*11, '#fff', 8));   // 10 px bajo el retrato, 4 px contra el marco
  x.globalAlpha = 1}
