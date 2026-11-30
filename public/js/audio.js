/* Escuadron 1947 - audio
   Musica sintetizada y efectos de sonido (WebAudio).
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

/* ---------- audio ---------- */
let AC = null, master, NZ, musOn = true, sfxOn = true, song = null, nextT = 0, step = 0, shotN = 0;
try {
  const p = JSON.parse(localStorage.getItem('esc1947set')||'null');
  if(p) {
    if(p.m !== undefined)musOn=!!p.m;
    if(p.s !== undefined)sfxOn=!!p.s}
}
catch(e) {}
const saveSet = () => {
  try {
    localStorage.setItem('esc1947set', JSON.stringify({m: musOn, s: sfxOn}))}
  catch(e) {}}
;
const saveHi = () => {
  try {
    localStorage.setItem('esc1947hi', hi)}
  catch(e) {}}
;
function initAudio() {
  if(AC) {
    AC.state == 'suspended'&&AC.resume();
    return}
  try {
    AC = new(window.AudioContext||window.webkitAudioContext)();
    master = AC.createGain();
    master.gain.value = .22;
    master.connect(AC.destination);
    NZ = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = NZ.getChannelData(0);
    for(let i = 0;i<d.length;i++)d[i] = Math.random()*2-1}
  catch(e) {
    AC = null}
}
function tone(f, d, type, v, t, slide) {
  if(!AC)return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20, f*slide), t+d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0008, t+d);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t+d+.02)}
function nz(d, v, t, fq) {
  if(!AC)return;
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NZ;
  f.type = 'lowpass';
  f.frequency.value = fq;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0008, t+d);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t);
  s.stop(t+d)}
function sfx(k) {
  if(!AC||!sfxOn)return;
  const n = AC.currentTime;
  switch(k) {
    case'sel': tone(900, .05, 'square', .04, n);
    break;
    case'ok': tone(600, .06, 'square', .05, n);
    tone(1200, .1, 'square', .05, n+.06);
    break;
    case'up': tone(200, .7, 'sawtooth', .08, n, 4);
    nz(.6, .12, n, 3000);
    break;
    case'tick': tone(1500, .03, 'square', .03, n);
    break;
    case'shot': if(++shotN%2)tone(1300, .05, 'square', .025, n, .4);
    break;
    case'boom': nz(.3, .25, n, 1400);
    tone(170, .25, 'sine', .22, n, .3);
    break;
    case'big': nz(.9, .4, n, 800);
    tone(90, .6, 'sine', .35, n, .25);
    break;
    case'hit': tone(260, .03, 'square', .015, n);
    break;
    case'pow': [0, 4, 7, 12].forEach((s, i) => tone(523*2 ** (s/12), .1, 'square', .07, n+i*.06));
    break;
    case'roll': tone(260, .45, 'triangle', .14, n, 3);
    break;
    case'warn': for(let i = 0;i<4;i++)tone(700, .3, 'square', .07, n+i*.6, .6);
    break;
    case'die': nz(1.2, .45, n, 600);
    tone(420, .8, 'sawtooth', .12, n, .1);
    break}
}
const _ = null, SONGS = [
  {root: 57, bpm: 148, bass: [0, _, 0, 12, 0, _, 0, 12, 5, _, 5, 17, 7, _, 7, 19], lead: [12, _, _, 15, _, 17, _, 19, _, _, 17, _, 15, _, 12, _], l2: [19, _, _, 17, _, 15, _, 17, _, _, 12, _, 14, _, 15, _]},
  {root: 55, bpm: 156, bass: [0, 0, 12, 0, 3, 3, 15, 3, 5, 5, 17, 5, -2, -2, 10, -2], lead: [12, _, 10, 12, _, 15, _, 12, 17, _, 15, _, 12, 10, 7, _], l2: [7, _, 10, _, 12, _, 15, 17, 19, _, 17, 15, 12, _, 10, _]},
  {root: 52, bpm: 170, bass: [0, 0, 0, 12, 0, 0, 1, 13, 0, 0, 0, 12, -1, -1, 11, -1], lead: [12, 13, 12, _, 19, _, 18, _, 12, 13, 12, _, 24, _, 23, _], l2: [12, _, 15, _, 18, _, 15, _, 13, _, 16, _, 19, _, 22, _]}];
const mf = m => 440*2 ** ((m-69)/12);
function setSong(i) {
  song = SONGS[i];
  step = 0;
  nextT = 0}
function music() {
  if(!AC||!song)return;
  const sp = 60/song.bpm/4;
  if(nextT<AC.currentTime)nextT = AC.currentTime+.05;
  while(nextT<AC.currentTime+.15) {
    const i = step%16, L = (Math.floor(step/16)%2 ? song.l2: song.lead)[i], B = song.bass[i];
    if(musOn&&st != 'pause') {
      if(B != null)tone(mf(song.root+B-12), sp*.9, 'triangle', .2, nextT);
      if(L != null)tone(mf(song.root+L+12), sp*1.7, 'square', .045, nextT);
      if(i%4 == 0)tone(140, .12, 'sine', .25, nextT, .3);
      if(i%4 == 2)nz(.05, .05, nextT, 6000)}
    nextT += sp;
    step++}
}
