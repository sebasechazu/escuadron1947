/* Escuadron 1947 - arranque
   Bucle principal (requestAnimationFrame) e inicializacion.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

let last = performance.now();
function frame(now) {
  const raw = Math.min(.05, (now-last)/1000);
  last = now;
  T += raw;
  let dt = raw;
  fdt = raw;
  if(freeze>0) {
    freeze -= raw;
    dt = 0;
    fdt = raw*.55}   // hit-stop: el mundo se congela pero los efectos siguen (la explosion no queda a medias)
  try {
    update(dt);
    render();
    fxDraw()}
  catch(err) {
    console.error(err)}
  for(const k in KP)delete KP[k];
  requestAnimationFrame(frame)}
for(let i = 0;i<4;i++) {
  const c = CLD[i];
  cl.push({c, x: rnd()*W-30, y: rnd()*H, v: 60, hi: 0})}
if(document.fonts&&document.fonts.load)document.fonts.load('8px "Press Start 2P"').catch(() => {});
setSong('title');          // el tema de puerto arranca en el titulo (suena al primer gesto)
cv.focus();
zonas();                 // zonas de choque desde el alfa de los sprites actuales
cargarPiezas();          // piezas PNG a 4x: el juego no empieza hasta que estan (o fallaron)
requestAnimationFrame(frame);
(async() => {
  try {
    const d = window.claude&&await window.claude.use('desktop');
    if(!d||!d.install||d.fs)return;
    dk = d;
    canInstall = (await d.install.state()) == 'available'}
  catch(e) {}}
)();
