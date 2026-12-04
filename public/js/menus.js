/* Escuadron 1947 - menus
   Menus: navegacion, opciones y pantalla de pausa.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- menus ---------- */
function pause() {
  st = 'pause';
  menuScr = 'pause';
  menuI = 0;
  tp = null;                    // al pausar se sueltan los dedos: el disparo no queda pegado
  tBtn = null}
function items() {
  if(menuScr == 'main')return['COMENZAR', 'CONTROLES', 'OPCIONES', 'MEJORES 10'].concat(canInstall ? ['INSTALAR EN PC']: []);
  if(menuScr == 'opts')return['MUSICA '+(musOn ? 'SI': 'NO'), 'SONIDO '+(sfxOn ? 'SI': 'NO'), 'EFECTOS: '+(fxAltos ? 'ALTOS': 'BAJOS'), 'PANTALLA COMPLETA', 'VOLVER'];
  if(menuScr == 'ctrl')return['VOLVER'];
  return['CONTINUAR', 'OPCIONES', 'SALIR AL MENU']}
function goBack() {
  sfx('sel');
  if(menuScr == 'opts') {
    menuScr = optFrom;
    menuI = 0} else
  if(menuScr == 'ctrl') {
    menuScr = 'main';
    menuI = 1} else
  if(menuScr == 'pause')st = 'play';
  else st = 'title'}
async function install() {
  try {
    await dk.install.request()}
  catch(e) {}try {
    canInstall = (await dk.install.state()) == 'available'}
  catch(e) {}menuI = 0}
function menuUpd() {
  const L = items();
  if(KP.ArrowUp||KP.KeyW) {
    menuI = (menuI+L.length-1)%L.length;
    sfx('sel')}
  if(KP.ArrowDown||KP.KeyS) {
    menuI = (menuI+1)%L.length;
    sfx('sel')}
  if(KP.Enter||KP.Space||KP.KeyZ) {
    const it = L[menuI];
    sfx('ok');
    if(it == 'COMENZAR')newGame();
    else if(it == 'CONTROLES') {
      menuScr = 'ctrl';
      menuI = 0} else
    if(it == 'OPCIONES') {
      optFrom = menuScr;
      menuScr = 'opts';
      menuI = 0} else
    if(it == 'INSTALAR EN PC')install();
    else if(it == 'MEJORES 10')rkAbrir();
    else if(it.startsWith('MUSICA'))toggleMus(); else
    if(it.startsWith('SONIDO')) {
      sfxOn=!sfxOn;
      saveSet()} else
    if(it.startsWith('EFECTOS'))fxSet(!fxAltos); else
    if(it == 'PANTALLA COMPLETA')toggleFS();
    else if(it == 'VOLVER')goBack();
    else if(it == 'CONTINUAR')st = 'play';
    else if(it == 'SALIR AL MENU') {
      st = 'menu';
      menuScr = 'main';
      menuI = 0;
      en = [];
      eb = [];
      boss = null;
      kdExit();          // salir del duelo limpia todo (bgMul, flags)
      setSong('title')}
  } else
  if(KP.Escape||KP.Backspace)goBack()}
