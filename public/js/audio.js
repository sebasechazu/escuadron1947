/* Escuadron 1947 - audio
   Musica sintetizada (WebAudio) y efectos de sonido.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico.
   Bus maestro: musica/sfx -> compresor (limiter) -> salida. Sin picos ni clipping. */

let AC = null, NZ = null, master, comp, out, mBus, mGate, sBus, dly, rev, musOn = true, sfxOn = true, song = null, songI = 0, nextSong = null, nextT = 0, step = 0, shotN = 0, xf = 0;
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

/* ---------- bus ---------- */
function initAudio() {
  if(AC) {
    AC.state == 'suspended'&&AC.resume();
    return}
  try {
    AC = new(window.AudioContext||window.webkitAudioContext)();
    master = AC.createGain();
    master.gain.value = .22;
    comp = AC.createDynamicsCompressor();   // limiter: evita picos/clipping
    comp.threshold.value = -12;
    comp.knee.value = 10;
    comp.ratio.value = 8;
    comp.attack.value = .003;
    comp.release.value = .15;
    out = AC.createGain();
    out.gain.value = .9;
    master.connect(comp);
    comp.connect(out);
    out.connect(AC.destination);
    mBus = AC.createGain();                // musica (crossfade)
    mGate = AC.createGain();               // musica (mute/pausa)
    mBus.gain.value = 1;
    mGate.gain.value = 1;
    mBus.connect(mGate);
    mGate.connect(master);
    sBus = AC.createGain();                // efectos
    sBus.gain.value = 1;
    sBus.connect(master);
    dly = AC.createDelay(1);               // delay con feedback para la melodía
    dly.delayTime.value = .19;
    const dfl = AC.createBiquadFilter();
    dfl.type = 'lowpass';
    dfl.frequency.value = 2600;
    const dlb = AC.createGain();
    dlb.gain.value = .34;
    dly.connect(dfl);
    dfl.connect(dlb);
    dlb.connect(dly);
    dly.connect(master);
    rev = AC.createConvolver();            // reverb por convolución (impulso generado)
    rev.buffer = impulse();
    rev.connect(master);
    NZ = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = NZ.getChannelData(0);
    for(let i = 0;i<d.length;i++)d[i] = Math.random()*2-1}
  catch(e) {
    AC = null}
}
function impulse() {
  const n = Math.floor(AC.sampleRate*1.4), b = AC.createBuffer(2, n, AC.sampleRate);
  for(let c = 0;c<2;c++) {
    const d = b.getChannelData(c);
    for(let i = 0;i<n;i++)d[i] = (Math.random()*2-1)*Math.pow(1-i/n, 2.6)}
  return b}

/* ---------- efectos ---------- */
function tone(f, d, type, v, t, slide) {
  if(!AC)return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20, f*slide), t+d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0008, t+d);
  o.connect(g);
  g.connect(sBus);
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
  g.connect(sBus);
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

/* ---------- instrumentos (16/32 bits) ---------- */
const mf = m => 440*2 ** ((m-69)/12);
function vBass(f, t, dur, v) {                       // bajo con cuerpo (saw + sub + filtro)
  const o = AC.createOscillator(), o2 = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain();
  o.type = 'sawtooth';
  o.frequency.value = f;
  o2.type = 'sine';
  o2.frequency.value = f/2;
  fl.type = 'lowpass';
  fl.Q.value = 6;
  fl.frequency.setValueAtTime(Math.min(2600, f*8), t);
  fl.frequency.exponentialRampToValueAtTime(Math.max(90, f*1.7), t+dur*.9);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+.014);
  g.gain.exponentialRampToValueAtTime(v*.5, t+dur*.4);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  o.connect(fl);
  o2.connect(fl);
  fl.connect(g);
  g.connect(mBus);
  o.start(t);
  o2.start(t);
  o.stop(t+dur+.05);
  o2.stop(t+dur+.05)}
function vPad(fs, t, dur, v) {                        // pad con ataque lento, detune y reverb
  const g = AC.createGain(), fl = AC.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 1500;
  fl.Q.value = .8;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+dur*.35);
  g.gain.setValueAtTime(v*.85, t+dur*.75);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  fl.connect(g);
  g.connect(mBus);
  const rs = AC.createGain();
  rs.gain.value = .55;
  g.connect(rs);
  rs.connect(rev);
  for(const f of fs) for(const dt of [-7, 7]) {
    const o = AC.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = dt;
    o.connect(fl);
    o.start(t);
    o.stop(t+dur+.12)}}
function vLead(f, t, dur, v, echo) {                    // lead FM con vibrato
  const o = AC.createOscillator(), m = AC.createOscillator(), mg = AC.createGain(), g = AC.createGain();
  o.type = 'square';
  o.frequency.value = f;
  m.type = 'sine';
  m.frequency.value = f*2;
  mg.gain.value = f*.8;
  m.connect(mg);
  mg.connect(o.frequency);
  const l = AC.createOscillator(), lg = AC.createGain();
  l.frequency.value = 5.6;
  lg.gain.value = 9;
  l.connect(lg);
  lg.connect(o.detune);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+.022);
  g.gain.exponentialRampToValueAtTime(v*.65, t+dur*.55);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  o.connect(g);
  g.connect(mBus);
  if(echo) {
    const ds = AC.createGain();
    ds.gain.value = .3;
    g.connect(ds);
    ds.connect(dly)}
  o.start(t);
  m.start(t);
  l.start(t);
  o.stop(t+dur+.06);
  m.stop(t+dur+.06);
  l.stop(t+dur+.06)}
function vPluck(f, t, v) {                            // arpegio corto (tipo marimba)
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'triangle';
  o.frequency.value = f;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+.006);
  g.gain.exponentialRampToValueAtTime(.0001, t+.24);
  o.connect(g);
  g.connect(mBus);
  o.start(t);
  o.stop(t+.3)}
function vKick(t, v) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(145, t);
  o.frequency.exponentialRampToValueAtTime(44, t+.11);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0001, t+.19);
  o.connect(g);
  g.connect(mBus);
  o.start(t);
  o.stop(t+.22)}
function vSnare(t, v) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NZ;
  s.loop = true;
  f.type = 'bandpass';
  f.frequency.value = 1900;
  f.Q.value = .9;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0001, t+.14);
  s.connect(f);
  f.connect(g);
  g.connect(mBus);
  const rs = AC.createGain();
  rs.gain.value = .22;
  g.connect(rs);
  rs.connect(rev);
  s.start(t);
  s.stop(t+.16)}
function vHat(t, v, open) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NZ;
  s.loop = true;
  f.type = 'highpass';
  f.frequency.value = 7200;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0001, t+(open?.15:.045));
  s.connect(f);
  f.connect(g);
  g.connect(mBus);
  s.start(t);
  s.stop(t+.18)}

/* ---------- temas ---------- */
const PAT = s => { const a = s.split('.').map(t => t == '-' ? null : +t); while(a.length < 16)a.push(null); return a.slice(0, 16)};
/* bs/ar: indice de la nota del acorde (+3 = octava arriba) | ld: semitonos desde la raiz
   dr: k=bumbo s=redoble | hh: h=charles cerrado o=abierto */
const TH = [
 {n:'MAR DEL CORAL', bpm:150, root:45, esc:'menor (0 2 3 5 7 8 10)', inst:'bajo saw+sub filtrado, pad detune con reverb, lead FM con vibrato, arpegio, bateria marcha',
  ch:[[0,3,7],[0,3,7],[-4,0,3],[-2,2,5]],
  bs:'0.-.-.-.0.-.-.-.0.-.-.-.3.-.-.-.', ld:'12.-.15.-.19.-.17.-.15.-.12.-.10.-.14.-', ap:'0.-.-.-.2.-.-.-.1.-.-.-.2.-.-.-.', dr:'k---s---k---s---', hh:'----h---h---h-h-'},
 {n:'ARCHIPIELAGO', bpm:132, root:50, esc:'dorico (0 2 3 5 7 9 10)', inst:'pad tropical, arpegio de marimba, lead pentatonica, percusion suave',
  ch:[[0,3,7],[5,8,12],[7,10,14],[-2,2,5]],
  bs:'0.-.-.-.3.-.-.-.5.-.-.-.3.-.-.-.', ld:'12.-.14.-.17.-.19.-.17.-.14.-.12.-.10.-', ap:'0.-.1.-.2.-.1.-.0.-.1.-.2.-.1.-', dr:'k-h-s-h-k-h-s-h-', hh:'h-h-h-h-h-h-h-h-'},
 {n:'COSTA EN LLAMAS', bpm:162, root:43, esc:'frigia (0 1 3 5 7 8 10)', inst:'bajo agresivo, pad tenso, lead con 2a tensa, bateria rapida',
  ch:[[0,3,7],[1,4,8],[0,3,7],[-2,1,5]],
  bs:'0.-.1.-.0.-.-.1.-.0.-.-.1.-.0.-', ld:'12.-.13.-.15.-.12.-.10.-.12.-.15.-.13.-', ap:'0.-.2.-.1.-.2.-.0.-.2.-.1.-.2.-', dr:'k-k-s-k-k-k-s-h-', hh:'h-hh-h-h-hh-h-h-'},
 {n:'TORMENTA NOCTURNA', bpm:144, root:38, esc:'menor oscura (0 2 3 5 7 8 10)', inst:'bajo drone, pad oscuro, lead disperso, percusion rala',
  ch:[[0,3,7],[-2,1,5],[-4,0,3],[-5,-1,2]],
  bs:'0.-.-.-.-.-.-.-.0.-.-.-.-.-.-.-.', ld:'12.-.-.-.-.10.-.-.-.-.-.7.-.-.-.-', ap:'0.-.-.-.-.-.-.-.2.-.-.-.-.-.-.-.', dr:'k-------s--k----', hh:'h---h---h---h---'},
 {n:'LA GRAN FLOTA', bpm:170, root:45, esc:'menor (0 2 3 5 7 8 10)', inst:'bajo octaval, pad heroico, lead de metales, bateria de marcha acelerada',
  ch:[[0,3,7],[0,3,7],[-2,2,5],[-4,0,3]],
  bs:'0.-.3.-.0.-.-.2.-.0.-.3.-.0.-.2.-', ld:'12.-.15.-.19.-.17.-.15.-.12.-.10.-', ap:'0.-.1.-.2.-.1.-.0.-.1.-.2.-.1.-', dr:'k-k-s-k-k-k-s-s-', hh:'hhhhhhhhhhhhhhhh'},
 {n:'EL JEFE', bpm:176, root:45, esc:'menor cromatica', inst:'bajo sincopado, pad oscuro, lead cromatica, arpegio rapidisimo, bateria heavier',
  ch:[[0,3,7],[1,4,8],[0,3,7],[-2,1,4]],
  bs:'0.-.0.-.1.-.0.-.1.-.0.-.0.-.1.-', ld:'12.-.12.-.13.-.15.-.16.-.15.-.13.-.12.-', ap:'0.-.1.-.2.-.3.-.2.-.1.-.0.-.1.-', dr:'k-k-s-k-k-k-s-k-', hh:'h-h-h-h-h-h-h-h-'}];
function setSong(i) {
  const t = TH[i];
  if(!t)return;
  songI = i;
  nextSong = {n:t.n, bpm:t.bpm, root:t.root, esc:t.esc, inst:t.inst, ch:t.ch, bs:PAT(t.bs), ld:PAT(t.ld), ap:PAT(t.ap), dr:t.dr, hh:t.hh};
  if(!song || !AC) {
    song = nextSong;
    step = 0;
    nextT = 0;
    xf = 0;
    return}
  xf = 1}
function music(dt = .016) {
  if(!AC||!song)return;
  const now = AC.currentTime;
  if(xf > 0) {                                    // crossfade corto entre temas
    xf -= dt/.22;
    if(xf <= 0) {
      song = nextSong;
      step = 0;
      nextT = 0;
      xf = -1}
  } else if(xf < 0) {
    xf += dt/.3;
    if(xf >= 0)xf = 0}
  mBus.gain.value = xf > 0 ? xf : (xf < 0 ? 1+xf : 1);
  mGate.gain.setTargetAtTime(musOn && st != 'pause' ? 1 : 0, now, .05);
  const sp = 60/song.bpm/4;
  if(nextT < now)nextT = now+.05;
  while(nextT < now+.15) {
    const i = step%16, ch = song.ch[(Math.floor(step/16)%song.ch.length)], t = nextT;
    const bs = song.bs[i], ld = song.ld[i], ap = song.ap[i], dr = song.dr[i], hh = song.hh[i];
    if(musOn && st != 'pause') {
      if(bs != null)vBass(mf(song.root+ch[bs%ch.length]+(bs >= 3 ? 12: 0)-12), t, sp*1.9, .17);
      if(i == 0)vPad(ch.map(o => mf(song.root+o)), t, sp*16*.95, .045);
      if(ld != null)vLead(mf(song.root+ld+12), t, sp*2.4, .055, true);
      if(ap != null)vPluck(mf(song.root+ch[ap%ch.length]+(ap >= 3 ? 12: 0)+12), t, .045);
      if(dr == 'k')vKick(t, .5);
      else if(dr == 's')vSnare(t, .2);
      if(hh == 'h')vHat(t, .045, 0);
      else if(hh == 'o')vHat(t, .045, 1)}
    nextT += sp;
    step++}
}
