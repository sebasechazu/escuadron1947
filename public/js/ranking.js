/* Escuadron 1947 - ranking (top 10 contra el Worker + D1)
   Cliente del ranking: pide ticket al empezar la partida, informa cada nivel
   completado (cola con reintento, nunca bloquea el juego), muestra la tabla de
   los 10 mejores y pide el nombre con un selector arcade cuando el puntaje
   entra al top 10.
   Si no hay URL configurada o no hay red, el juego funciona igual y la pantalla
   del ranking dice que no esta disponible.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const RK_ORDEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';   // caracteres del selector
const RK_MAX = 5;                 // hasta 5 caracteres (A-Z 0-9)
const RK_TIMEOUT = 7000;          // ms de espera maxima por pedido
const RK_TRY = 6;                 // reintentos por pedido
const RK_AUTO = 2;                 // s de espera antes de pedir el nombre solo
const RK_ZONA = 44;                // zona libre a la izquierda (boton de sonido: x 6..32)
let rkTicket = '', rkCola = [], rkOcupado = 0, rkTop = null, rkSub = 'top',
    rkSlots = [], rkCursor = 0, rkEnviado = 0, rkCargando = 0, rkAviso = '', rkVolver = 'menu',
    rkGen = 0, rkBloq = 0;         // rkGen: partida actual (las respuestas viejas se descartan)
let rkAutoT = 0, rkAutoSt = '', rkAutoHecho = 0, rkAutoCargando = 0;
const RK_BTN = [];                // botones del selector (se recalculan cada frame)

/* ---------- configuracion ---------- */
/* La URL del Worker vive en config.js (RANKING_URL). Vacia = sin ranking.
   ?ranking=http://localhost:1234 la reemplaza SOLO en hosts de desarrollo
   (kHost: localhost, IP privadas, file:// y canales preview). */
function rkUrl() {
  if(K_PRACT)return '';                // el modo practica no usa el ranking (ni pide ticket ni envia)
  let q = '';
  try { q = new URLSearchParams(location.search).get('ranking') || ''} catch(e) {}
  if(q && kHost(location.hostname))return q.replace(/\/+$/, '');
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname))return '';   // las pruebas locales nunca escriben en la tabla real
  const c = typeof RANKING_URL == 'string' ? RANKING_URL: '';
  return c.replace(/\/+$/, '');
}
function rkHay() { return !!rkUrl() && !K_PRACT}

/* ---------- red ---------- */
async function rkFetch(ruta, cuerpo) {
  const base = rkUrl();
  if(!base)return {ok: false, error: 'sin url'};
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), RK_TIMEOUT);
  try {
    const r = await fetch(base + ruta, {
      method: cuerpo === undefined ? 'GET': 'POST',
      headers: cuerpo === undefined ? {}: {'content-type': 'text/plain;charset=UTF-8'},
      body: cuerpo === undefined ? undefined: JSON.stringify(cuerpo),
      signal: ctrl.signal,
      cache: 'no-store'});
    const j = await r.json();
    return {ok: r.ok && !!j && j.ok !== false, status: r.status, data: j};
  } catch(e) {
    return {ok: false, error: 'red'};
  } finally {
    clearTimeout(t)}}

/* ---------- cola con reintento (nunca bloquea el juego) ---------- */
function rkEncolar(op) {
  if(!rkHay())return;
  op.gen = rkGen;
  rkCola.push(op);
  rkProcesar()}
async function rkProcesar() {
  if(rkOcupado)return;
  const op = rkCola[0];
  if(!op)return;
  if(op.gen != rkGen) {rkCola.shift(); rkProcesar(); return}    // op de una partida anterior
  if(op.esperaHasta > Date.now()) {                             // todavia falta para reintentar
    setTimeout(rkProcesar, op.esperaHasta - Date.now());
    return}
  rkOcupado = 1;
  const r = await rkFetch(op.ruta, typeof op.cuerpo == 'function' ? op.cuerpo(): op.cuerpo);
  rkOcupado = 0;
  if(op.gen != rkGen) {rkProcesar(); return}   // la partida cambio: la respuesta vieja no manda
  if(r.ok) {
    rkCola.shift();
    if(op.ok)op.ok(r.data);
    rkProcesar();
    return}
  if(r.data && r.data.error == 'muy rapido') {
    // el servidor pide esperar (faltan segundos): se reintenta y la cadena sigue viva
    op.espera = (op.espera || 0) + 1;
    if(op.espera > 20) {
      rkCola.shift();
      rkAviso = 'NO SE PUDO GUARDAR';
      rkProcesar();
      return}
    op.esperaHasta = Date.now() + (Math.max(1, r.data.faltan|0) + 1)*1000;
    rkProcesar();
    return}
  op.tries = (op.tries || 0) + 1;
  const reintentable = !r.status || r.status >= 500 || r.status == 429;
  if(reintentable && op.tries < RK_TRY) {
    setTimeout(rkProcesar, Math.min(30000, 3000*op.tries));   // espera y reintenta
    return}
  rkCola.shift();                  // se descarta: el juego sigue igual
  rkAviso = 'NO SE PUDO GUARDAR';
  rkProcesar()}

/* ---------- partida ---------- */
function rkStart() {                       // pide ticket al empezar la partida
  if(!rkHay())return;
  if(rkTicket)return;
  rkEncolar({ruta: '/start', cuerpo: {}, ok: d => { rkTicket = (d && d.ticket) || ''}});
}
function rkNivel(n, puntos) {             // informa un nivel completado
  if(!rkHay() || !rkTicket)return;
  rkEncolar({ruta: '/level', cuerpo: () => ({ticket: rkTicket, level: n, points: puntos|0})});
}
function rkEnviar(nombre, puntos, kaneda) {// guarda el resultado (un solo envio)
  if(!rkHay() || !rkTicket || rkEnviado)return;
  rkEnviado = 1;
  rkEncolar({ruta: '/submit', cuerpo: () => ({ticket: rkTicket, name: nombre, score: puntos|0, kaneda: kaneda? 1: 0}),
    ok: () => { rkAviso = 'GUARDADO'}});
}

/* ---------- pantalla ---------- */
function rkAbrir() {
  rkVolver = st;
  st = 'rank';
  rkSub = 'cargando';
  rkCargando = 1;
  rkTop = null;
  rkAviso = '';
  rkTraer();
}
async function rkTraer() {
  const r = await rkFetch('/top');
  if(st != 'rank')return;
  rkCargando = 0;
  if(r.ok && r.data && r.data.top)rkTop = r.data.top;
  else rkTop = null;
  rkDecidir();
}
function rkDecidir() {                     // hace falta pedir nombre?
  const fin = rkVolver == 'final' || rkVolver == 'win' || rkVolver == 'kdwin' || rkVolver == 'kdlose';
  if(rkEnviado || !rkTop || !fin || !(score|0)){ rkSub = 'top'; return}   // desde el menu solo se mira la tabla
  const ult = rkTop.length < 10 ? -1: rkTop[rkTop.length-1].puntos;
  if((score|0) > ult)rkPedirNombre(); else rkSub = 'top';
}
function rkPedirNombre() {        // deja el selector listo: exige una pulsacion nueva
  rkSub = 'nombre';
  rkCursor = 0;
  const prev = rkNombreGuardado();
  rkSlots = [];
  for(let i = 0; i < RK_MAX; i++)rkSlots.push(prev[i] || 'A');
  if(!prev.length)rkSlots[0] = 'A';
  rkBloq = 1;
  rkAutoHecho = 1}
function rkNombreGuardado() {
  try { return (localStorage.getItem('esc1947name') || '').toUpperCase().replace(/[^A-Z0-9]/g, '')}
  catch(e) { return ''}}
function rkGuardarNombre(n) {
  try { localStorage.setItem('esc1947name', n)} catch(e) {}
}
function rkSalir() {
  st = rkVolver;
  rkSub = 'top';
  if(st == 'menu') { menuScr = 'main'; menuI = 0}
}
/* ---------- carga automatica del nombre (pantallas finales) ----------
   Si la partida termina y el puntaje entra al top 10, se pide el nombre solo
   y una sola vez (RK_AUTO s despues, para que el disparo apretado no la
   confirme sin querer). Cancelar devuelve a la pantalla final. */
function rkAutoUpd(dt) {
  const fin = st == 'final' || st == 'win' || st == 'kdwin' || st == 'kdlose';
  if(!fin) {rkAutoSt = ''; rkAutoT = 0; rkAutoCargando = 0; return}
  if(rkAutoSt != st) {rkAutoSt = st; rkAutoT = 0; rkAutoCargando = 0}
  if(rkAutoHecho || rkEnviado || !rkHay())return;
  rkAutoT += dt;
  if(rkAutoT < RK_AUTO)return;
  if(rkAutoCargando)return;
  rkAutoCargando = 1;
  rkFetch('/top').then(r => {
    rkAutoCargando = 0;
    rkAutoHecho = 1;                          // una sola vez por partida
    if(!r.ok || !r.data || !r.data.top)return;
    rkTop = r.data.top;
    const ult = rkTop.length < 10 ? -1: rkTop[rkTop.length-1].puntos;
    if((score|0) <= ult)return;              // no entra al top 10: no se pide nombre
    rkVolver = st;                            // cancelar vuelve a la pantalla final
    st = 'rank';
    rkPedirNombre()});
}
function rkAceptar() {
  const n = rkSlots.join('');
  rkGuardarNombre(n);
  rkEnviar(n, score|0, kanedaWin);
  rkSub = 'top';
  rkTraer();
}

/* ---------- teclado ---------- */
function rkUpd(dt) {
  if(rkSub == 'cargando')return;
  if(rkSub == 'nombre') {
    if(rkBloq) {
      if(!(K.Enter||K.Space||K.KeyZ||K.Escape||K.Backspace))rkBloq = 0;
      else return}      // la tecla de confirmacion sigue apretada: espera una pulsacion nueva
    if(KP.ArrowLeft||KP.KeyA) { rkCursor = (rkCursor+RK_MAX-1)%RK_MAX; sfx('sel')}
    if(KP.ArrowRight||KP.KeyD) { rkCursor = (rkCursor+1)%RK_MAX; sfx('sel')}
    if(KP.ArrowUp||KP.KeyW) { rkLetra(1); sfx('sel')}
    if(KP.ArrowDown||KP.KeyS) { rkLetra(-1); sfx('sel')}
    if(KP.Enter||KP.Space||KP.KeyZ) { sfx('ok'); rkAceptar(); return}
    if(KP.Escape||KP.Backspace) { sfx('ok'); rkSalir()}   // cancelar: vuelve a la pantalla final
    return}
  if(KP.Enter||KP.Space||KP.KeyZ||KP.Escape||KP.Backspace) { sfx('ok'); rkSalir()}
}
function rkLetra(d) {
  const n = RK_ORDEN.length, i = RK_ORDEN.indexOf(rkSlots[rkCursor]);
  rkSlots[rkCursor] = RK_ORDEN[(Math.max(0, i) + d + n) % n];
}

/* ---------- toque ---------- */
function rkToque(X, Y) {
  if(rkSub != 'nombre') { rkSalir(); return}
  const SY = Y-HTOP;                   // el selector vive dentro del area de juego
  for(const b of RK_BTN) {
    if(X >= b.x-4 && X <= b.x+b.w+4 && SY >= b.y-4 && SY <= b.y+b.h+4) {
      sfx('sel');
      if(b.a == 'izq')rkCursor = (rkCursor+RK_MAX-1)%RK_MAX;
      else if(b.a == 'der')rkCursor = (rkCursor+1)%RK_MAX;
      else if(b.a == 'ant')rkLetra(-1);
      else if(b.a == 'sig')rkLetra(1);
      else if(b.a == 'ok') { sfx('ok'); rkAceptar(); return}
      else if(b.a == 'no') { sfx('ok'); rkSalir()}   // cancelar: vuelve a la pantalla final
      return}}
}

/* ---------- dibujo ---------- */
function triangulo(X, Y, dir, col) {      // dir: -1 izq, 1 der, -2 arriba, 2 abajo
  x.fillStyle = col;
  for(let i = 0; i < 5; i++) {
    if(dir < 0)x.fillRect(X+i, Y-i, 1, i*2+1);
    else if(dir == 1)x.fillRect(X+9-i, Y-i, 1, i*2+1);
    else if(dir == -2)x.fillRect(X+i, Y+4-i, i*2+1, 1);
    else x.fillRect(X+i, Y-4+i, i*2+1, 1)}}
function rkEstrella(X, Y, col) {            // estrella de 5 puntas centrada en X,Y (vencio a Kaneda)
  x.fillStyle = col;
  x.beginPath();
  for(let i = 0; i < 10; i++) {
    const a = i*Math.PI/5 - Math.PI/2, r = i%2 ? 2.7: 6.5;
    x.lineTo(X+Math.cos(a)*r, Y+Math.sin(a)*r)}
  x.fill()}
function rkBoton(X, Y, w, h, acc, sel) {
  x.fillStyle = sel ? 'rgba(254,174,52,.22)': 'rgba(8,10,26,.74)';
  x.fillRect(X, Y, w, h);
  x.strokeStyle = sel ? '#feae34': '#5a6488';
  x.lineWidth = 1;
  x.strokeRect(X+.5, Y+.5, w-1, h-1)}
function rkDibujar() {
  x.fillStyle = 'rgba(6,8,22,.9)';
  x.fillRect(0, 0, W, H);
  RK_BTN.length = 0;
  if(rkSub == 'nombre') { rkDibujaNombre(); return}
  tx('MEJORES 10', W/2, 34, '#feae34', 16);
  x.fillStyle = 'rgba(254,174,52,.45)';
  x.fillRect(RK_ZONA, 46, W-RK_ZONA*2, 1);      // la linea no pasa bajo el boton de sonido
  const yRef = Math.min(300, H-20);             // referencia fija de la estrella (entra con H=320)
  rkEstrella(W/2-72, yRef-4, '#ffe478');
  tx('VENCIO A KANEDA', W/2+8, yRef, '#ffe478', 8);
  if(rkCargando) {
    tx('CARGANDO...', W/2, H/2, '#b8c4e0', 8);
    return}
  if(!rkUrl()) {
    tx('RANKING NO DISPONIBLE', W/2, H/2-10, '#8f96a8', 8);
    tx('EL JUEGO SIGUE IGUAL', W/2, H/2+6, '#5a6488', 8);
    tx('ENTER PARA VOLVER', W/2, H-6, '#5a6488', 8);
    return}
  if(!rkTop) {
    tx('NO DISPONIBLE', W/2, H/2-10, '#e43b44', 8);
    tx('SIN CONEXION CON EL SERVIDOR', W/2, H/2+6, '#8f96a8', 8);
    tx('ENTER PARA VOLVER', W/2, H-6, '#5a6488', 8);
    return}
  if(!rkTop.length) {
    tx('TODAVIA NO HAY PUNTAJES', W/2, H/2, '#b8c4e0', 8);
    tx('ENTER PARA VOLVER', W/2, H-6, '#5a6488', 8);
    return}
  tx('#', 44, 68, '#5a6488', 8, 'right');
  tx('NOMBRE', 56, 68, '#5a6488', 8, 'left');
  tx('PUNTAJE', W-46, 68, '#5a6488', 8, 'right');
  for(let i = 0; i < rkTop.length; i++) {
    const r = rkTop[i], Y = 86 + i*21;
    if(i%2) {
      x.fillStyle = 'rgba(255,255,255,.04)';
      x.fillRect(20, Y-11, W-40, 20)}
    tx(String(r.puesto), 44, Y, r.puesto == 1 ? '#feae34': '#b8c4e0', 8, 'right');
    tx(r.nombre, 56, Y, '#fff', 8, 'left');
    tx(String(r.puntos), W-46, Y, '#9ccc65', 8, 'right');
    if(r.kaneda)rkEstrella(W-33, Y-4, '#ffe478');
  }
  if(rkAviso)tx(rkAviso, W/2, H-6, rkAviso == 'GUARDADO' ? '#9ccc65': '#e43b44', 8);
  else tx('ENTER PARA VOLVER', W/2, H-6, '#5a6488', 8);
}
function rkDibujaNombre() {
  tx('TU NOMBRE', W/2, 34, '#feae34', 12);
  tx('HASTA 5 LETRAS O DIGITOS', W/2, 54, '#8f96a8', 8);
  const x0 = 48, pw = 32, y0 = 76;
  for(let i = 0; i < RK_MAX; i++) {
    const X = x0 + i*pw, sel = i == rkCursor;
    x.fillStyle = sel ? 'rgba(254,174,52,.22)': 'rgba(8,10,26,.8)';
    x.fillRect(X, y0, 28, 32);
    x.strokeStyle = sel ? '#feae34': '#5a6488';
    x.lineWidth = 1;
    x.strokeRect(X+.5, y0+.5, 27, 31);
    tx(rkSlots[i], X+14, y0+21, sel ? '#fff': '#b8c4e0', 12);
  }
  // flechas del cursor (izquierda / derecha)
  rkBoton(24, y0+4, 18, 24, 'izq', false);
  triangulo(28, y0+16, -1, '#e8ecf5');
  RK_BTN.push({x: 24, y: y0+4, w: 18, h: 24, a: 'izq'});
  rkBoton(W-42, y0+4, 18, 24, 'der', false);
  triangulo(W-38, y0+16, 1, '#e8ecf5');
  RK_BTN.push({x: W-42, y: y0+4, w: 18, h: 24, a: 'der'});
  // letra anterior / siguiente
  tx('LETRA', W/2, 124, '#5a6488', 8);
  rkBoton(84, 132, 22, 22, 'ant', false);
  triangulo(90, 143, -1, '#e8ecf5');
  RK_BTN.push({x: 84, y: 132, w: 22, h: 22, a: 'ant'});
  rkBoton(W-106, 132, 22, 22, 'sig', false);
  triangulo(W-102, 143, 1, '#e8ecf5');
  RK_BTN.push({x: W-106, y: 132, w: 22, h: 22, a: 'sig'});
  // aceptar / cancelar
  rkBoton(58, 176, 140, 30, 'ok', true);
  tx('ACEPTAR', W/2, 196, '#feae34', 8);
  RK_BTN.push({x: 58, y: 176, w: 140, h: 30, a: 'ok'});
  rkBoton(58, 212, 140, 28, 'no', false);
  tx('CANCELAR', W/2, 231, '#b8c4e0', 8);
  RK_BTN.push({x: 58, y: 212, w: 140, h: 28, a: 'no'});
  tx(touchMode ? 'TOCA LAS FLECHAS': 'FLECHAS · ENTER ACEPTA', W/2, H-24, '#5a6488', 8);
}
