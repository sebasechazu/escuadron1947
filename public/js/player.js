/* Escuadron 1947 - jugador
   Disparo, rizo, bomba especial, dano e invulnerabilidad.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- jugador ---------- */
const PCAP = [2, 3, 4, 6, 7], pcap = () => PCAP[lvl];   // un escalon de power por nivel (curva pareja)
function fire() {
  const X = pl.x, Y = pl.y-8, B = (dx, a, d = 1) => { stShots++; pb.push({x: X+dx, y: Y, vx: Math.sin(a)*340, vy: -Math.cos(a)*340, d})};
  const m = pw >= 7 ? 1.2: 1;
  pl.mf = .05;
  B(-3, 0, m);
  B(3, 0, m);
  if(pw >= 2) {
    B(-7, -.12, m);
    B(7, .12, m)}
  if(pw >= 3) {
    B(-10, -.26, .6);
    B(10, .26, .6)}
  if(pw >= 4)B(0, 0, pw >= 8 ? 3: .8);
  if(pw >= 6) {
    B(-12, -.42, .5);
    B(12, .42, .5)}
  sfx('shot')}
function missiles(dt) {
  if(pw<5)return;
  pl.mc = (pl.mc||0)-dt;
  if(pl.mc>0)return;
  pl.mc = pw >= 7?.45: .6;
  pl.ms=-(pl.ms||1);
  const S2 = pw >= 7 ? [-1, 1]: [pl.ms];
  for(const s2 of S2) { stShots++; pb.push({x: pl.x+s2*8, y: pl.y, vx: s2*50, vy: -110, d: 1.5, ms: 1, lf: 2.2})}}
/* muerte del jugador: hit-stop corto -> explosion grande con fragmentos y humo
   -> el avion desaparece -> pausa -> reaparicion entrando desde abajo con invulnerabilidad */
function dieBoom(X, Y) {
  boom(X, Y, 4, 0);          // sin dispersion: la explosion grande queda centrada en la nave
  fx.push({k: 'ring', x: X, y: Y, t: 0, m: .55, r: 30});
  for(let i = 0; i < 24; i++) {
    const a = rnd()*6.28, v = 45+rnd()*140;
    fx.push({k: 'p', x: X+(rnd()-.5)*12, y: Y+(rnd()-.5)*12, vx: Math.cos(a)*v, vy: Math.sin(a)*v, t: 0, m: .45+rnd()*.55, z: 2+rnd()*3})}
  for(let i = 0; i < 9; i++)
    fx.push({k: 'sm', x: X+(rnd()-.5)*18, y: Y+(rnd()-.5)*18, vx: (rnd()-.5)*16, vy: -16-rnd()*28, t: -rnd()*.18, m: 1.1+rnd()*.8, z: 4+rnd()*4, f: 1})}
function die(motivo = 'TE DERRIBARON') {
  if(kd && lives <= 0) {   // duelo: sin vidas de reserva se pierde (no hay fichas)
    kdLose(motivo);
    return}
  dieBoom(pl.x, pl.y);
  sfx('die');
  pl.dead = 1.7;
  pl.sup = 0;
  pl.roll = 0;
  pl.bk = 0;
  pl.flash = 0;        // sin plano blanco: el avion desaparece y queda la explosion
  pl.mf = 0;
  pb = [];             // las balas del jugador no siguen saliendo despues del impacto
  lives--;
  flashT = .1;         // destello sutil (antes tapaba media pantalla)
  shake = Math.max(shake, 7);
  freeze = .09;        // hit-stop corto
  pw = Math.max(1, pw-1);
  cargas = 3;
  eb = []}
function plUpd(dt) {
  pl.flash = Math.max(0, pl.flash-dt);   // el flash se apaga siempre (antes quedaba pegado al reaparecer)
  if(pl.dead>0) {
    pl.dead -= dt;
    if(pl.dead <= 0) {
      if(lives<0) {
        if(fichas > 0) {
          st = 'over';             // quedan fichas: pantalla CONTINUAR
          contT = 10;
          finSel = 0;
          banner = null;
          setSong('over');
          recordNuevo = score > hiIni} else {
          st = 'final';             // sin fichas: PUNTAJE FINAL
          finSel = 0;
          banner = null;
          recordNuevo = score > hiIni;
          saveHi();
          setSong('over')}
        return}
      pl.x = W/2;
      pl.y = H+34;       // reaparece entrando desde abajo
      entryT = .9;
      pl.inv = 2.5;
      pl.flash = 0;
      pl.cool = 0;
      pl.mf = 0}
    return}
  if(entryT > 0) {                        // entrada al nivel: el avion baja desde abajo
    entryT -= dt;
    pl.y = Math.max(H-40, pl.y-100*dt);
    pl.x += (W/2-pl.x)*Math.min(1, dt*4);
    pl.inv = Math.max(pl.inv, .5);
    pl.bk = 0;
    return}
  let dx = (K.ArrowRight||K.KeyD ? 1: 0)-(K.ArrowLeft||K.KeyA ? 1: 0), dy = (K.ArrowDown||K.KeyS ? 1: 0)-(K.ArrowUp||K.KeyW ? 1: 0);
  if(dx&&dy) {
    dx *= .707;
    dy *= .707}
  const bankT = touchMode&&!dx ? clamp(tdx/(dt*90), -1, 1): dx;
  tdx = 0;
  const sp = st == 'clear' ? 60: 118;
  pl.x = clamp(pl.x+dx*sp*dt, 10, W-10);
  pl.y = clamp(pl.y+dy*sp*dt, plYLo(), plYHi());
  pl.bank = bankT;
  pl.bk = (pl.bk||0)+(bankT*3-(pl.bk||0))*Math.min(1, dt*6);
  pl.mf = (pl.mf||0)-dt;
  if(rnd()<.8&&st == 'play')for(const s2 of [-1, 1])fx.push({k: 'tr', x: pl.x+s2*10.8*(1-Math.abs(pl.bk||0)/3*.26), y: pl.y+1, vx: 0, vy: 150, t: 0, m: .22});
  pl.inv -= dt;
  pl.roll -= dt;
  pl.cool -= dt;
  // en tactil se dispara SOLO mientras hay un dedo apoyado en la zona de juego (tp):
  // al soltar el dedo deja de disparar (la nave sigue quieta: el_move es por arrastre).
  const firing = (K.KeyZ||K.Space||K.KeyJ||tp != null)&&pl.roll <= 0&&pl.sup <= 0&&st == 'play'&&!intro;
  if(firing&&pl.cool <= 0) {
    fire();
    pl.cool = .085}
  if(firing)missiles(dt);
  /* ACCION UNICA (rizo + bomba): una sola tecla/boton y un solo recurso (cargas).
     El avion da la voltereta (invulnerable 1 s) y suelta la bomba en el mismo
     instante; la bomba estalla con su ritmo de siempre (nova a los ~0.7 s).
     El cooldown (pl.roll / pl.sup) evita el doble gasto por doble toque. */
  if((KP.KeyX||KP.KeyK||KP.KeyC||KP.KeyL)&&cargas>0&&pl.roll <= 0&&pl.sup <= 0&&st == 'play'&&!intro) {
    pl.roll = 1;
    pl.sup = SUP;
    pl.bombed = 0;
    cargas--;
    sfx('roll')}
  if(pl.sup>0) {
    const u = 1-pl.sup/SUP;
    pl.y = Math.max(30, pl.y-(u<.27 ? 30: 0)*dt);
    if(Math.random()<.6)fx.push({k: 'p', x: pl.x+(rnd()-.5)*8, y: pl.y+10*supScale(), vx: (rnd()-.5)*10, vy: 40, t: 0, m: .3, z: 2});
    if(u >= .27&&!pl.bombed) {
      pl.bombed = 1;
      if(!kd)nova()}      // en el duelo el rizo solo esquiva: no hay bomba ni dano
    pl.sup -= dt;
    if(pl.sup <= 0)pl.inv = .6}
}
const SUP = 2.6;
function supScale() {
  if(pl.sup <= 0)return 1;
  const u = 1-pl.sup/SUP;
  return u<.27 ? 1+u/.27*.9: u<.73 ? 1.9+Math.sin(u*30)*.03: 1.9-(u-.73)/.27*.9}
function nova() {
  for(const b of eb)spark(b.x, b.y);
  eb = [];
  flashT = .35;
  shake = 8;
  sfx('big');
  fx.push({k: 'nova', x: pl.x, y: pl.y, t: 0, m: .9});
  for(const e of en)if(e.t >= 0&&e.hp>0&&e.y>-10&&e.y<H+10) {
    e.hp -= 30;
    e.fl = .1;
    if(e.hp <= 0)kill(e)}
  if(boss&&boss.on&&!boss.dying) {
    boss.hp -= Math.max(40, boss.max*.07);
    boss.fl = .1;
    if(boss.hp <= 0)killBoss()}
}
const vuln = () => pl.dead <= 0&&pl.inv <= 0&&pl.roll <= 0&&pl.sup <= 0&&st == 'play';
