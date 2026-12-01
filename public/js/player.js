/* Escuadron 1947 - jugador
   Disparo, rizo, bomba especial, dano e invulnerabilidad.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- jugador ---------- */
const PCAP = [2, 3, 4, 6, 7], pcap = () => PCAP[lvl];   // un escalon de power por nivel (curva pareja)
function fire() {
  const X = pl.x, Y = pl.y-8, B = (dx, a, d = 1) => pb.push({x: X+dx, y: Y, vx: Math.sin(a)*340, vy: -Math.cos(a)*340, d});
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
  for(const s2 of S2)pb.push({x: pl.x+s2*8, y: pl.y, vx: s2*50, vy: -110, d: 1.5, ms: 1, lf: 2.2})}
function die() {
  boom(pl.x, pl.y, 3);
  sfx('die');
  pl.dead = 1.8;
  pl.sup = 0;
  pl.roll = 0;
  pl.bk = 0;
  pl.flash = .16;
  lives--;
  flashT = .35;
  shake = Math.max(shake, 7);
  freeze = .11;
  pw = Math.max(1, pw-1);
  rolls = 3;
  eb = []}
function plUpd(dt) {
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
      pl.y = H-40;
      pl.inv = 2.5}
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
  pl.y = clamp(pl.y+dy*sp*dt, 30, H-14);
  pl.bank = bankT;
  pl.bk = (pl.bk||0)+(bankT*3-(pl.bk||0))*Math.min(1, dt*6);
  pl.mf = (pl.mf||0)-dt;
  if(rnd()<.8&&st == 'play')for(const s2 of [-1, 1])fx.push({k: 'tr', x: pl.x+s2*10.8*(1-Math.abs(pl.bk||0)/3*.26), y: pl.y+1, vx: 0, vy: 150, t: 0, m: .22});
  pl.inv -= dt;
  pl.roll -= dt;
  pl.cool -= dt;
  pl.flash = Math.max(0, pl.flash-dt);
  const firing = (K.KeyZ||K.Space||K.KeyJ||touchMode)&&pl.roll <= 0&&pl.sup <= 0&&st == 'play';
  if(firing&&pl.cool <= 0) {
    fire();
    pl.cool = .085}
  if(firing)missiles(dt);
  if((KP.KeyX||KP.KeyK)&&rolls>0&&pl.roll <= 0&&pl.sup <= 0&&st == 'play') {
    pl.roll = 1;
    rolls--;
    sfx('roll')}
  if((KP.KeyC||KP.KeyL)&&bombs>0&&pl.sup <= 0&&pl.roll <= 0&&st == 'play') {
    pl.sup = SUP;
    pl.bombed = 0;
    bombs--;
    sfx('up')}
  if(pl.sup>0) {
    const u = 1-pl.sup/SUP;
    pl.y = Math.max(30, pl.y-(u<.27 ? 30: 0)*dt);
    if(Math.random()<.6)fx.push({k: 'p', x: pl.x+(rnd()-.5)*8, y: pl.y+10*supScale(), vx: (rnd()-.5)*10, vy: 40, t: 0, m: .3, z: 2});
    if(u >= .27&&!pl.bombed) {
      pl.bombed = 1;
      nova()}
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
