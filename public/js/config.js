/* Escuadron 1947 - configuracion
   Constantes, niveles, utilidades y ajuste del canvas a pantalla (fit / fullscreen).
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

const W = 256, cv = document.getElementById('g'), x = cv.getContext('2d'), stage = document.getElementById('stage');
let H = 320, QS = 2;
const HTOP = 29, HBOT = 27;                     // franjas del HUD (px logicos)
const CT = () => HTOP + H + HBOT;              // alto del canvas: franja sup. + juego + franja inf.
cv.width = W*QS;
cv.height = CT()*QS;
x.imageSmoothingEnabled = false;
function fit() {
  const fs=!!document.fullscreenElement, aw = innerWidth-(fs ? 0: 16), ah = innerHeight-(fs ? 0: 16), dpr = window.devicePixelRatio||1;
  const q = Math.max(1, Math.floor(Math.min(aw/W, ah/(HTOP+320+HBOT))*dpr));
  QS = q;
  H = Math.min(480, Math.max(320, Math.floor(ah*dpr/q) - HTOP - HBOT));
  cv.width = W*q;
  cv.height = CT()*q;
  x.imageSmoothingEnabled = false;
  cv.style.width = (W*q/dpr)+'px';
  cv.style.height = (CT()*q/dpr)+'px'}
addEventListener('resize', fit);
document.addEventListener('fullscreenchange', fit);
fit();
function toggleFS() {
  try {
    if(document.fullscreenElement)document.exitFullscreen();
    else {
      const p = stage.requestFullscreen();
      p&&p.catch(() => {})}
  }
  catch(e) {}}
stage.addEventListener('click', e => { if(e.target == cv || e.target == stage)cv.focus() });   // tocar el campo de nombre no roba el foco
const P = {b: '#c8d0dc', c: '#f4f8ff', d: '#7a8698', e: '#4a5568', w: '#3fa9e0', W: '#b8f0ff', r: '#e43b44', R: '#a22633', y: '#feae34', o: '#f77622', g: '#5f9e3a', h: '#9ccc65', k: '#2e5a26', s: '#a8a8b4', t: '#6d6d7a', u: '#3d3d4a', n: '#262b44', q: '#c06ac0', v: '#ffe478'};
/* ---------- niveles ---------- */
const LV = [
  {n: 'MAR DEL CORAL', sea: '#2b6cb0', s2: '#4a8fd4', s3: '#9ccff4', terr: 'reef', w: {down: 3, swoop: 3, loop: 2, side: 1.6, red: 1.6, heavy: 1.2, boat: 1.8}, boss: 'b1', len: 60},
  {n: 'ARCHIPIELAGO', sea: '#17808f', s2: '#2aa3a8', s3: '#9be8dc', terr: 'isl', w: {down: 3.1, swoop: 3.1, loop: 2.1, side: 1.9, red: 1.7, heavy: 1.2, boat: 1.9}, boss: 'b2', len: 66},
  {n: 'COSTA EN LLAMAS', sea: '#6e3550', s2: '#94485a', s3: '#f09a6a', terr: 'coast', w: {down: 3.4, swoop: 3.4, loop: 2.2, side: 2.1, red: 1.7, heavy: 1.1, boat: 1.8, aa: 1.2}, boss: 'b3', len: 70, tint: 'rgba(255,110,40,.10)'},
  {n: 'TORMENTA NOCTURNA', sea: '#121a33', s2: '#1e2a4d', s3: '#4a6290', terr: 'storm', w: {down: 3.7, swoop: 3.7, loop: 2.4, side: 2.3, red: 1.7, heavy: 1.1, boat: 1.7, ship: 1}, boss: 'b4', len: 74, tint: 'rgba(8,8,40,.38)', rain: 1},
  {n: 'LA GRAN FLOTA', sea: '#2a3f5c', s2: '#3d5878', s3: '#a8c0d8', terr: 'fleet', w: {down: 3.8, swoop: 3.8, loop: 2.5, side: 2.4, red: 1.7, heavy: 1.1, boat: 1.6, ship: 1.05, carrier: .4}, boss: 'b5', len: 78}];
const HM = [1, 1.35, 1.8, 2.35, 3];   // multiplicador de HP por nivel: pasos de 1.35x (sin saltos > 1.5x)
const FICHAS = 3;                      // creditos de la partida (cada uno da un juego de vidas)
const MAXLIVES = 5;                   // tope de vidas (extra por puntaje + item 1UP)
const CARGAS_MAX = 5;                 // tope de cargas (rizo + bomba en una sola accion)
const PWMIN = [1, 2, 3, 3, 4];         // piso de power por nivel (al continuar con ficha)
const CONT_CARGAS = 2;                 // cargas al continuar con ficha
const POW_BAJAS = 10;                  // bajas para soltar un power garantizado (rescate)
/* items que caen: duracion (s) y velocidad de caida (px/s).
   C = carga unificada (rizo+bomba), L = 1UP (muy raro), P = power, M = medalla. */
const ITEMS = {P: {ttl: 7, vy: 16}, M: {ttl: 6, vy: 16}, C: {ttl: 7, vy: 15}, L: {ttl: 9, vy: 14}};
/* duelo secreto contra Kaneda (jefe final opcional) */
const KANEDA_BASE = 350000;   // puntaje base minimo (base > KANEDA_BASE) para desbloquear el duelo
const KANEDA_HP = 220;       // vida inicial de Kaneda
const KANEDA_TIME = 90;       // duracion del duelo (s)
/* ranking: URL del Worker con la tabla de los 10 mejores (D1).
   Vacia = el juego funciona igual y el ranking dice que no esta disponible.
   En desarrollo se puede forzar con ?ranking=http://localhost:xxxx (solo hosts de desarrollo). */
const RANKING_URL = 'https://escuadron1947-ranking.sebastianechazu.workers.dev';
/* tabla de jefes: HP, fases, cadencia de disparo, velocidad de movimiento y bala base.
   Escala estricta de N1 a N5 (HP x1.4 por nivel, fases 2->2->3->3->4). */
const BOSS = {
  b1: {hp: 340, ty: 70, fases: 2, cad: 1,   mv: .55, bsp: 90,  amp: 1,   esc: 0, pat: 'rafaga + anillo'},
  b2: {hp: 530, ty: 74, fases: 2, cad: 1.12,mv: .62, bsp: 98,  amp: .92, esc: 0, pat: 'abanico + anillos + barrido'},
  b3: {hp: 845, ty: 76, fases: 3, cad: 1.24,mv: .70, bsp: 104, amp: .86, esc: 0, pat: 'abanico + torres rapidas + espiral'},
  b4: {hp: 1010,ty: 70, fases: 3, cad: 1.38,mv: .78, bsp: 112, amp: .8,  esc: 1, pat: 'molinillo + anillos + escoltas'},
  b5: {hp: 1580,ty: 84, fases: 4, cad: 1.55,mv: .88, bsp: 120, amp: .72, esc: 2, pat: 'abanico + tridente + furia final'}};
const BN = {b1: 'HALCON VERDE', b2: 'GIGANTE GRIS', b3: 'CONDOR', b4: 'ALA NEGRA', b5: 'LEVIATAN'};
const BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const SC = 36, clamp = (v, a, b) => v<a ? a: v>b ? b: v, rnd = Math.random;
function rng(s) {
  return() => {
    s = s+0x6D2B79F5|0;
    let t = Math.imul(s^s >>> 15, 1|s);
    t = t+Math.imul(t^t >>> 7, 61|t)^t;
    return((t^t >>> 14) >>> 0)/4294967296}
}
