/* Escuadron 1947 - ranking (top 10 contra el Worker + D1)
   Cliente del ranking: pide ticket al empezar la partida, informa cada nivel
   completado (cola con reintento, nunca bloquea el juego), muestra la tabla de
   los 10 mejores y pide el nombre con un campo de texto real (teclado del
   celular o de la PC) cuando el puntaje entra al top 10.
   Si no hay URL configurada o no hay red, el juego funciona igual y la pantalla
   del ranking dice que no esta disponible.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const RK_MAX = 5;                 // hasta 5 caracteres (A-Z 0-9)
const RK_CAMPO = {x: 48, y: 76, w: 160, h: 32};   // campo de nombre dentro del area de juego (y: lo fija rkDibujaNombre bajo la barra de remaches)
const rkInput = document.getElementById('rkn');   // <input> real sobre el canvas
const RK_TIMEOUT = 7000;          // ms de espera maxima por pedido
const RK_TRY = 6;                 // reintentos por pedido
const RK_AUTO = 2;                 // s de espera antes de pedir el nombre solo
const RK_ZONA = 44;                // zona libre a la izquierda (boton de sonido: x 6..32)
let rkTicket = '', rkCola = [], rkOcupado = 0, rkTop = null, rkSub = 'top',
    rkEnviado = 0, rkCargando = 0, rkAviso = '', rkVolver = 'menu',
    rkGen = 0, rkNuevo = '', rkCampoOn = 0;   // rkGen: partida actual (las respuestas viejas se descartan); rkNuevo: fila recien guardada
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
      if(op.no)op.no();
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
  if(op.no)op.no();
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
function rkEnviar(nombre, puntos, kaneda, listo) {// guarda el resultado (un solo envio)
  if(!rkHay() || !rkTicket || rkEnviado)return false;
  rkEnviado = 1;
  rkEncolar({ruta: '/submit', cuerpo: () => ({ticket: rkTicket, name: nombre, score: puntos|0, kaneda: kaneda? 1: 0}),
    ok: () => { rkAviso = 'GUARDADO'; if(listo)listo()},   // listo(): la tabla se pide cuando el servidor ya guardo
    no: listo});
  return true
}

/* ---------- pantalla ---------- */
function rkAbrir() {
  rkVolver = st;
  st = 'rank';
  rkSub = 'cargando';
  rkCargando = 1;
  rkTop = null;
  rkAviso = '';
  rkNuevo = '';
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
function rkPedirNombre() {        // muestra el campo de nombre (el teclado se abre al tocarlo)
  rkSub = 'nombre';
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
function rkAutoUpd() {
  const fin = st == 'final' || st == 'win' || st == 'kdwin' || st == 'kdlose';
  const now = performance.now();       // reloj real: la espera no se estira si el cuadro va lento (dt viene capado)
  if(!fin) {rkAutoSt = ''; rkAutoT = 0; rkAutoCargando = 0; return}
  if(rkAutoSt != st) {rkAutoSt = st; rkAutoT = now; rkAutoCargando = 0}
  if(rkAutoHecho || rkEnviado || !rkHay())return;
  if(now - rkAutoT < RK_AUTO*1000)return;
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
  const n = rkInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, RK_MAX);
  if(!n)return;                    // nombre vacio: no se acepta
  rkGuardarNombre(n);
  rkSub = 'top';
  rkCargando = 1;                  // la tabla se pide cuando el servidor confirma el envio
  rkAviso = 'GUARDANDO...';
  rkNuevo = n + '|' + (score|0);   // fila a resaltar en la tabla
  if(!rkEnviar(n, score|0, kanedaWin, rkTraer))rkTraer();
}

/* ---------- teclado ---------- */
function rkUpd(dt) {
  if(rkSub == 'cargando')return;
  if(rkSub == 'nombre') {          // con el foco en el campo las teclas las maneja el input (Enter / Escape)
    if(KP.Enter) { sfx('ok'); rkAceptar() }
    else if(KP.Escape) { sfx('ok'); rkSalir() }   // cancelar: vuelve a la pantalla final
    return}
  if(KP.Enter||KP.Space||KP.KeyZ||KP.Escape||KP.Backspace) { sfx('ok'); rkSalir()}
}
/* ---------- toque ---------- */
function rkToque(X, Y) {              // el campo es un input real: el toque en el no llega al canvas
  if(rkSub != 'nombre') { rkSalir(); return}
  const SY = Y-HTOP;                   // los botones viven dentro del area de juego
  for(const b of RK_BTN) {
    if(X >= b.x-4 && X <= b.x+b.w+4 && SY >= b.y-4 && SY <= b.y+b.h+4) {
      sfx('ok');
      if(b.a == 'ok')rkAceptar();
      else rkSalir();                  // cancelar: vuelve a la pantalla final
      return}}
}

/* ---------- dibujo ---------- */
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
  const yRef = Math.min(310, H-20);             // referencia fija de la estrella: 6 px logicos de aire bajo el panel (entra con H=320)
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
  const PY = 50, PH = 222, Y0 = PY + PANEL_BORDE.sup + 11;   // 4 px de aire arriba y abajo contra el marco
  panelArte(14, PY, W-28, PH);                  // la tabla vive dentro del panel en pixel art
  tx('#', 44, Y0, '#5a6488', 8, 'right');
  tx('NOMBRE', 56, Y0, '#5a6488', 8, 'left');
  tx('PUNTAJE', W-46, Y0, '#5a6488', 8, 'right');
  x.save();                                        // las franjas de las filas se recortan al interior del panel
  x.beginPath(); x.rect(14 + PANEL_BORDE.izq, PY + PANEL_BORDE.sup, W - 28 - PANEL_BORDE.izq - PANEL_BORDE.der, PH - PANEL_BORDE.sup - PANEL_BORDE.inf); x.clip();
  for(let i = 0; i < rkTop.length; i++) {
    const r = rkTop[i], Y = Y0 + 18 + i*19, nuevo = rkNuevo && rkNuevo == r.nombre + '|' + r.puntos;
    if(nuevo) {
      x.fillStyle = 'rgba(254,174,52,.22)';
      x.fillRect(26, Y-11, W-52, 19)}
    else if(i%2) {
      x.fillStyle = 'rgba(255,255,255,.04)';
      x.fillRect(26, Y-11, W-52, 19)}
    tx(String(r.puesto), 44, Y, r.puesto == 1 || nuevo ? '#feae34': '#b8c4e0', 8, 'right');
    tx(r.nombre, 56, Y, nuevo ? '#feae34': '#fff', 8, 'left');
    tx(String(r.puntos), W-46, Y, '#9ccc65', 8, 'right');
    if(r.kaneda)rkEstrella(W-33, Y-4, '#ffe478');
  }
  x.restore();
  if(rkAviso)tx(rkAviso, W/2, H-6, rkAviso == 'GUARDADO' ? '#9ccc65': rkAviso == 'GUARDANDO...' ? '#b8c4e0': '#e43b44', 8);
  else tx('ENTER PARA VOLVER', W/2, H-6, '#5a6488', 8);
}
function rkDibujaNombre() {              // el campo de texto es el <input> #rkn (posicion y escala: rkCampo)
  const PY = 64;
  RK_CAMPO.y = PY + PANEL_BORDE.sup + 4;     // el campo real arranca bajo la barra de remaches
  panelArte(24, PY, W-48, 154);              // el campo real (#rkn) y los botones quedan dentro del panel, con 4 px de aire
  tx('TU NOMBRE', W/2, 34, '#feae34', 12);
  tx(touchMode ? 'TOCA EL CAMPO Y ESCRIBI': 'ESCRIBI TU NOMBRE', W/2, 58, '#8f96a8', 8);
  const vacio = !rkInput.value;           // nombre vacio: ACEPTAR apagado
  rkBoton(40, 116, 176, 40, 'ok', !vacio);
  tx('ACEPTAR', W/2, 140, vacio ? '#5a6488': '#feae34', 8);
  RK_BTN.push({x: 40, y: 116, w: 176, h: 40, a: 'ok'});
  rkBoton(40, 166, 176, 40, 'no', false);
  tx('CANCELAR', W/2, 190, '#b8c4e0', 8);
  RK_BTN.push({x: 40, y: 166, w: 176, h: 40, a: 'no'});
  tx(touchMode ? 'EL TECLADO ACEPTA CON LISTO': 'ENTER ACEPTA · ESC CANCELA', W/2, H-24, '#5a6488', 8);
}

/* ---------- campo de nombre: input real sobre el canvas ---------- */
rkInput.addEventListener('input', () => { // solo A-Z0-9 en mayusculas: lo mismo que guarda el servidor
  const v = rkInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, RK_MAX);
  if(v != rkInput.value)rkInput.value = v});
rkInput.addEventListener('keydown', e => {
  if(e.repeat)return;                    // la tecla que venia apretada no confirma ni cancela
  if(e.key == 'Enter') { e.preventDefault(); sfx('ok'); rkAceptar() }
  else if(e.key == 'Escape') { e.preventDefault(); sfx('ok'); rkSalir() }
});
function rkCampo() {                     // el campo sigue al canvas: posicion, escala, foco y visibilidad
  const on = st == 'rank' && rkSub == 'nombre';
  if(on) {
    const r = cv.getBoundingClientRect(), k = r.width/W, s = rkInput.style;
    s.left = (r.left + RK_CAMPO.x*k) + 'px';
    s.top = (r.top + (HTOP + RK_CAMPO.y)*k) + 'px';
    s.width = (RK_CAMPO.w*k) + 'px';
    s.height = (RK_CAMPO.h*k) + 'px';
    s.fontSize = Math.max(16, 14*k) + 'px';   // >= 16 px: iOS no hace zoom al escribir
  }
  if(on == rkCampoOn)return;
  rkCampoOn = on;
  rkInput.hidden = !on;
  if(on) {
    rkInput.value = rkNombreGuardado();
    if(!touchMode) { rkInput.focus(); rkInput.select() }   // en tactil el teclado se abre al tocar el campo
  } else cv.focus();                     // al cerrar, el foco vuelve al canvas
}
