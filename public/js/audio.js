/* Escuadron 1947 - audio
   Motor de musica (WebAudio) y efectos de sonido. Sin dependencias ni archivos de audio.
   Bus maestro: musica/sfx -> compresor (limiter) -> salida. Sin picos ni clipping.
   Las partituras estan en js/songs.js. */

let AC = null, E = null, musOn = true, sfxOn = true, song = null, songI = 0, nextSong = null, nextT = 0, step = 0, shotN = 0, xf = 0;
const songLog = [];
try {
  const p = JSON.parse(localStorage.getItem('esc1947set')||'null');
  if(p) {
    if(p.m !== undefined)musOn=!!p.m;
    if(p.s !== undefined)sfxOn=!!p.s}}
catch(e) {}
const saveSet = () => {
  try {
    localStorage.setItem('esc1947set', JSON.stringify({m: musOn, s: sfxOn}))}
  catch(e) {}}
;
/* La musica tiene su propio bus (mBus -> mGate -> master): silenciarla no toca los SFX (sBus -> master). */
const musGate = () => {
  if(!E || !AC)return;
  E.mGate.gain.setTargetAtTime(musOn && st != 'pause' && !document.hidden ? 1: 0, AC.currentTime, .03)};
const toggleMus = () => {
  musOn = !musOn;
  saveSet();
  musGate()};

const saveHi = () => {
  try {
    localStorage.setItem('esc1947hi', hi)}
  catch(e) {}}

/* ---------- bus ---------- */
function impulse(ctx) {
  const n = Math.floor(ctx.sampleRate*1.4), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for(let c = 0;c<2;c++) {
    const d = b.getChannelData(c);
    for(let i = 0;i<n;i++)d[i] = (Math.random()*2-1)*Math.pow(1-i/n, 2.6)}
  return b}
function mkEngine(ctx) {
  const e = {ctx, n:0};
  const C = t => { e.n++; return ctx[t]() };
  e.master = C('createGain');
  e.master.gain.value = .22;
  e.comp = C('createDynamicsCompressor');   // limiter: evita picos/clipping
  e.comp.threshold.value = -12;
  e.comp.knee.value = 10;
  e.comp.ratio.value = 8;
  e.comp.attack.value = .003;
  e.comp.release.value = .15;
  e.out = C('createGain');
  e.out.gain.value = .9;
  e.master.connect(e.comp);
  e.comp.connect(e.out);
  e.out.connect(ctx.destination);
  e.mBus = C('createGain');                // musica (crossfade)
  e.mGate = C('createGain');               // musica (mute/pausa/oculto)
  e.mBus.gain.value = 1;
  e.mGate.gain.value = 1;
  e.mBus.connect(e.mGate);
  e.mGate.connect(e.master);
  e.sBus = C('createGain');                // efectos
  e.sBus.gain.value = 1;
  e.sBus.connect(e.master);
  e.dly = C('createDelay');                // delay con feedback para las melodias
  e.dly.delayTime.value = .19;
  const dfl = C('createBiquadFilter');
  dfl.type = 'lowpass';
  dfl.frequency.value = 2600;
  const dlb = C('createGain');
  dlb.gain.value = .34;
  e.dly.connect(dfl);
  dfl.connect(dlb);
  dlb.connect(e.dly);
  e.dly.connect(e.master);
  e.rev = C('createConvolver');            // reverb por convolucion (impulso generado)
  e.rev.buffer = impulse(ctx);
  e.rev.connect(e.master);
  e.nz = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = e.nz.getChannelData(0);
  for(let i = 0;i<d.length;i++)d[i] = Math.random()*2-1;
  return e}
function initAudio() {
  if(AC) {
    AC.state == 'suspended'&&AC.resume();
    return}
  try {
    AC = new(window.AudioContext||window.webkitAudioContext)();
    E = mkEngine(AC);
    if(AC.state == 'suspended')AC.resume()}
  catch(e) {
    AC = null}}

/* ---------- helpers ---------- */
function panTo(e, node, p) {
  if(p && e.ctx.createStereoPanner) {
    const pn = e.ctx.createStereoPanner();
    e.n++;
    pn.pan.value = p;
    node.connect(pn);
    pn.connect(e.mBus);
    return}
  node.connect(e.mBus)}
const mf = m => 440*2 ** ((m-69)/12);

/* ---------- efectos ---------- */
function tone(f, d, type, v, t, slide) {
  if(!E)return;
  const o = E.ctx.createOscillator(), g = E.ctx.createGain();
  E.n += 2;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20, f*slide), t+d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0008, t+d);
  o.connect(g);
  g.connect(E.sBus);
  o.start(t);
  o.stop(t+d+.02)}
function nz(d, v, t, fq) {
  if(!E)return;
  const s = E.ctx.createBufferSource(), f = E.ctx.createBiquadFilter(), g = E.ctx.createGain();
  E.n += 3;
  s.buffer = E.nz;
  f.type = 'lowpass';
  f.frequency.value = fq;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0008, t+d);
  s.connect(f);
  f.connect(g);
  g.connect(E.sBus);
  s.start(t);
  s.stop(t+d)}
function sfx(k) {
  if(!E||!sfxOn)return;
  const n = E.ctx.currentTime;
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
    case'kimpacto':                       // impacto contra el avion de Kaneda: golpe metalico
      if(n < (E.kiT || 0))break;           // las balas llegan de a pares: no apilar el golpe
      E.kiT = n+.07;
      nz(.08, .2, n, 3800);
      tone(190, .08, 'square', .08, n, .5);
      break;
    case'pow': [0, 4, 7, 12].forEach((s, i) => tone(523*2 ** (s/12), .1, 'square', .07, n+i*.06));
    break;
    case'roll': tone(260, .45, 'triangle', .14, n, 3);
    break;
    case'warn': for(let i = 0;i<4;i++)tone(700, .3, 'square', .07, n+i*.6, .6);
    break;
    case'phase': tone(520, .08, 'square', .07, n);   // aviso de fase del jefe: dos pitidos cortos
    tone(820, .12, 'square', .06, n+.11);
    break;
    case'die': nz(1.2, .45, n, 600);
    tone(420, .8, 'sawtooth', .12, n, .1);
    break
    case'secreto': {                    // presentacion del jefe secreto: zumbido grave
      tone(58, 1.8, 'sawtooth', .1, n, 1.7);
      tone(87, 1.6, 'sine', .09, n, 1.5);
      nz(1.2, .1, n, 360);
      tone(196, .45, 'square', .03, n+.55, 1.2);
      break}
    case'whoosh': {                     // paso de nivel: barrido de aire ascendente
      const s = E.ctx.createBufferSource(), f = E.ctx.createBiquadFilter(), g = E.ctx.createGain();
      E.n += 3;
      s.buffer = E.nz;
      s.loop = true;
      f.type = 'bandpass';
      f.Q.value = 1.1;
      f.frequency.setValueAtTime(280, n);
      f.frequency.exponentialRampToValueAtTime(4200, n+.45);
      g.gain.setValueAtTime(.001, n);
      g.gain.exponentialRampToValueAtTime(.26, n+.1);
      g.gain.exponentialRampToValueAtTime(.001, n+.62);
      s.connect(f);
      f.connect(g);
      g.connect(E.sBus);
      s.start(n);
      s.stop(n+.64);
      break}}}

/* ---------- instrumentos (16/32 bits) ---------- */
function vBass(e, f, t, dur, v) {                       // bajo con cuerpo (saw + sub + filtro)
  const o = e.ctx.createOscillator(), o2 = e.ctx.createOscillator(), fl = e.ctx.createBiquadFilter(), g = e.ctx.createGain();
  e.n += 4;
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
  g.connect(e.mBus);
  o.start(t);
  o2.start(t);
  o.stop(t+dur+.05);
  o2.stop(t+dur+.05)}
function vPad(e, fs, t, dur, v, p) {                   // pad con ataque lento, detune, stereo y reverb
  const fl = e.ctx.createBiquadFilter(), g = e.ctx.createGain();
  e.n += 4;
  fl.type = 'lowpass';
  fl.frequency.value = 1500;
  fl.Q.value = .8;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+dur*.35);
  g.gain.setValueAtTime(v*.85, t+dur*.75);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  fl.connect(g);
  panTo(e, g, p);
  const rs = e.ctx.createGain();
  e.n++;
  rs.gain.value = .55;
  g.connect(rs);
  rs.connect(e.rev);
  for(const f of fs) for(const dt of [-7, 7]) {
    const o = e.ctx.createOscillator();
    e.n++;
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = dt;
    o.connect(fl);
    o.start(t);
    o.stop(t+dur+.12)}}
function vLead(e, f, t, dur, v, echo, p, wave) {       // lead FM con vibrato (square o saw)
  const o = e.ctx.createOscillator(), m = e.ctx.createOscillator(), mg = e.ctx.createGain(), g = e.ctx.createGain();
  e.n += 7;
  o.type = wave || 'square';
  o.frequency.value = f;
  m.type = 'sine';
  m.frequency.value = f*2;
  mg.gain.value = f*.8;
  m.connect(mg);
  mg.connect(o.frequency);
  const l = e.ctx.createOscillator(), lg = e.ctx.createGain();
  e.n += 2;
  l.frequency.value = 5.6;
  lg.gain.value = 9;
  l.connect(lg);
  lg.connect(o.detune);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+.022);
  g.gain.exponentialRampToValueAtTime(v*.65, t+dur*.55);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  o.connect(g);
  panTo(e, g, p);
  if(echo) {
    const ds = e.ctx.createGain();
    e.n++;
    ds.gain.value = .3;
    g.connect(ds);
    ds.connect(e.dly)}
  o.start(t);
  m.start(t);
  l.start(t);
  o.stop(t+dur+.06);
  m.stop(t+dur+.06);
  l.stop(t+dur+.06)}
function vPluck(e, f, t, v) {                          // arpegio corto (tipo marimba)
  const o = e.ctx.createOscillator(), g = e.ctx.createGain();
  e.n += 2;
  o.type = 'triangle';
  o.frequency.value = f;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+.006);
  g.gain.exponentialRampToValueAtTime(.0001, t+.24);
  o.connect(g);
  panTo(e, g, 0);
  const rs = e.ctx.createGain();
  e.n++;
  rs.gain.value = .25;
  g.connect(rs);
  rs.connect(e.rev);
  o.start(t);
  o.stop(t+.3)}
function vBell(e, f, t, dur, v, p) {                   // campana FM inarmonica
  const c = e.ctx.createOscillator(), m = e.ctx.createOscillator(), mg = e.ctx.createGain(), g = e.ctx.createGain();
  e.n += 6;
  c.type = 'sine';
  c.frequency.value = f;
  m.type = 'sine';
  m.frequency.value = f*3.51;
  mg.gain.setValueAtTime(f*2.2, t);
  mg.gain.exponentialRampToValueAtTime(f*.05, t+dur*.5);
  m.connect(mg);
  mg.connect(c.frequency);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+.006);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  c.connect(g);
  panTo(e, g, p);
  const rs = e.ctx.createGain();
  e.n++;
  rs.gain.value = .5;
  g.connect(rs);
  rs.connect(e.rev);
  c.start(t);
  m.start(t);
  c.stop(t+dur+.05);
  m.stop(t+dur+.05)}
function vStrings(e, f, t, dur, v, p) {                // cuerdas: ataque lento, vibrato, stereo
  const fl = e.ctx.createBiquadFilter(), g = e.ctx.createGain();
  e.n += 6;
  fl.type = 'lowpass';
  fl.frequency.value = 1700;
  fl.Q.value = .7;
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(v, t+dur*.28);
  g.gain.setValueAtTime(v*.9, t+dur*.7);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  fl.connect(g);
  panTo(e, g, p);
  const rs = e.ctx.createGain();
  e.n++;
  rs.gain.value = .45;
  g.connect(rs);
  rs.connect(e.rev);
  const l = e.ctx.createOscillator(), lg = e.ctx.createGain();
  e.n += 2;
  l.frequency.value = 4.6;
  lg.gain.value = 7;
  l.connect(lg);
  for(const dt of [-6, 6]) {
    const o = e.ctx.createOscillator();
    e.n++;
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = dt;
    lg.connect(o.detune);
    o.connect(fl);
    o.start(t);
    o.stop(t+dur+.1)}
  l.start(t);
  l.stop(t+dur+.1)}
function vBrass(e, f, t, dur, v, p) {                  // metales: filtro con envolvente
  const o = e.ctx.createOscillator(), fl = e.ctx.createBiquadFilter(), g = e.ctx.createGain();
  e.n += 3;
  o.type = 'sawtooth';
  o.frequency.value = f;
  fl.type = 'lowpass';
  fl.Q.value = 4;
  fl.frequency.setValueAtTime(f*2.2, t);
  fl.frequency.exponentialRampToValueAtTime(Math.min(6000, f*7), t+dur*.35);
  fl.frequency.exponentialRampToValueAtTime(Math.max(300, f*2.2), t+dur);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t+.03);
  g.gain.setValueAtTime(v*.8, t+dur*.7);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  o.connect(fl);
  fl.connect(g);
  panTo(e, g, p);
  o.start(t);
  o.stop(t+dur+.05)}
function vFlute(e, f, t, dur, v, p) {                  // flauta: vibrato suave y aire
  const o = e.ctx.createOscillator(), l = e.ctx.createOscillator(), lg = e.ctx.createGain(), g = e.ctx.createGain();
  e.n += 5;
  o.type = 'sine';
  o.frequency.value = f;
  l.type = 'sine';
  l.frequency.value = 5.2;
  lg.gain.value = 8;
  l.connect(lg);
  lg.connect(o.detune);
  g.gain.setValueAtTime(.0001, t);
  g.gain.linearRampToValueAtTime(v, t+dur*.18);
  g.gain.setValueAtTime(v*.85, t+dur*.75);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  o.connect(g);
  panTo(e, g, p);
  const rs = e.ctx.createGain();
  e.n++;
  rs.gain.value = .4;
  g.connect(rs);
  rs.connect(e.rev);
  o.start(t);
  l.start(t);
  o.stop(t+dur+.08);
  l.stop(t+dur+.08)}
function vKick(e, t, v) {
  const o = e.ctx.createOscillator(), g = e.ctx.createGain();
  e.n += 2;
  o.type = 'sine';
  o.frequency.setValueAtTime(145, t);
  o.frequency.exponentialRampToValueAtTime(44, t+.11);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0001, t+.19);
  o.connect(g);
  g.connect(e.mBus);
  o.start(t);
  o.stop(t+.22)}
function vSnare(e, t, v) {
  const s = e.ctx.createBufferSource(), f = e.ctx.createBiquadFilter(), g = e.ctx.createGain();
  e.n += 4;
  s.buffer = e.nz;
  s.loop = true;
  f.type = 'bandpass';
  f.frequency.value = 1900;
  f.Q.value = .9;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0001, t+.14);
  s.connect(f);
  f.connect(g);
  g.connect(e.mBus);
  const rs = e.ctx.createGain();
  rs.gain.value = .22;
  g.connect(rs);
  rs.connect(e.rev);
  s.start(t);
  s.stop(t+.16)}
function vHat(e, t, v, open) {
  const s = e.ctx.createBufferSource(), f = e.ctx.createBiquadFilter(), g = e.ctx.createGain();
  e.n += 3;
  s.buffer = e.nz;
  s.loop = true;
  f.type = 'highpass';
  f.frequency.value = 7200;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.0001, t+(open?.15:.045));
  s.connect(f);
  f.connect(g);
  g.connect(e.mBus);
  s.start(t);
  s.stop(t+.18)}

/* ---------- secuenciador ---------- */
const RG = {a:12, l:12, c:12, g:24};
const FILL = ['k--kss-ssssssss', 'k-k-sss-sssssss'];
function mval(v, ch, sc, reg) {                        // valor de patron -> semitonos desde la raiz
  if(v == null || v == '.' || v == '-')return null;
  const c = v.charCodeAt(0);
  if(c >= 112 && c <= 118)return sc[c-112]+reg;        // p..v = grado de la escala
  const d = parseInt(v, 16);
  if(isNaN(d))return null;
  if(d < 8)return ch[d%ch.length]+reg;
  return ch[(d-8)%ch.length]+12+reg}
function schedStep(e, S, gs, t, log) {
  const tl = S.tl, bar = Math.floor(gs/16), i = gs%16;
  const B = tl[bar%tl.length], sec = B.sec, lay = sec.lay, ch = B.ch, sc = S.sc;
  const rg = S.rg || RG, vel = sec.v || 1, sp = S.sp, root = S.root;
  const pass = Math.floor(gs/(tl.length*16));
  const pick = (arr, off, vary) => {
    if(!arr || !arr.length)return null;
    const k = B.k + (off || 0) + (vary?pass:0);
    return arr[((k%arr.length)+arr.length)%arr.length]};
  const off = (sec.pat || {});
  if(lay.indexOf('b') >= 0) {
    const p = pick(S.bass, off.b);
    const v = mval(p && p[i], ch, sc, -12);
    if(v != null) {
      vBass(e, mf(root+v), t, sp*1.9, .17*vel);
      if(log)log.push({s:root+v, i:'bass'})}}
  if(i == 0 && lay.indexOf('p') >= 0) {
    const dur = sp*16*.95;
    const L = ch.filter((x, k) => k%2 == 0), R = ch.filter((x, k) => k%2 == 1);
    vPad(e, L.length?L:ch, t, dur, .028*vel, -.35);
    vPad(e, R.length?R:ch, t, dur, .028*vel, .35);
    if(log)for(const x of ch)log.push({s:root+x, i:'pad'})}
  if(lay.indexOf('a') >= 0) {
    const p = pick(S.arp, off.a, true);
    const v = mval(p && p[i], ch, sc, rg.a);
    if(v != null) {
      vPluck(e, mf(root+v), t, .045*vel);
      if(log)log.push({s:root+v, i:'arp'})}}
  if(lay.indexOf('l') >= 0) {
    const p = pick(S.lead, off.l, true);
    const v = mval(p && p[i], ch, sc, rg.l);
    if(v != null) {
      const dur = sp*2.4;
      if(S.li == 'brass')vBrass(e, mf(root+v), t, dur, .06*vel, .12);
      else if(S.li == 'flute')vFlute(e, mf(root+v), t, dur, .06*vel, -.12);
      else vLead(e, mf(root+v), t, dur, .055*vel, true, .12);
      if(log)log.push({s:root+v, i:'lead'})}}
  if(lay.indexOf('c') >= 0) {
    const p = pick(S.cnt, off.c, true);
    const v = mval(p && p[i], ch, sc, rg.c);
    if(v != null) {
      const dur = sp*3;
      if(S.ci == 'brass')vBrass(e, mf(root+v), t, dur, .04*vel, -.2);
      else vStrings(e, mf(root+v), t, dur, .04*vel, -.2);
      if(log)log.push({s:root+v, i:'cnt'})}}
  if(lay.indexOf('g') >= 0) {
    const p = pick(S.g, off.g, true);
    const v = mval(p && p[i], ch, sc, rg.g);
    if(v != null) {
      vBell(e, mf(root+v), t, sp*7, .05*vel, .3);
      if(log)log.push({s:root+v, i:'bell'})}}
  if(lay.indexOf('d') >= 0) {
    let p = pick(S.drm, off.d, true);
    const last = sec.fill && B.last;
    if(last && i >= 12)p = FILL[(pass+B.k)%2];
    const c = p && p[i];
    if(c == 'k')vKick(e, t, .5*vel);
    else if(c == 'K') {
      vKick(e, t, .5*vel);
      vKick(e, t+.06, .35*vel)}
    else if(c == 's')vSnare(e, t, .2*vel);
    else if(c == 'o') {
      vSnare(e, t, .18*vel);
      vSnare(e, t+.05, .12*vel);
      vSnare(e, t+.1, .08*vel)}}
  if(lay.indexOf('d') >= 0 && S.hh) {
    const p = pick(S.hh, off.h, true);
    const c = p && p[i];
    if(c == 'h')vHat(e, t, .045*vel, 0);
    else if(c == 'H')vHat(e, t, .04*vel, 1)}}

/* ---------- temas ---------- */
function setSong(k) {
  const t = songOf(k);
  if(!t)return;
  buildTL(t);
  songI = k;
  songLog.push({i:k, n:t.n});
  if(songLog.length > 80)songLog.shift();
  console.log('[song] ' + t.n);
  if(!song || !E || !AC) {
    song = t;
    step = 0;
    nextT = 0;
    xf = 0;
    return}
  nextSong = t;
  xf = 1}
function music(dt = .016) {
  if(!AC || !E || !song)return;
  const now = AC.currentTime;
  if(document.hidden) {                       // sin pestana visible: no se generan nodos
    musGate();
    return}
  if(xf > 0) {                               // crossfade corto entre temas
    xf -= dt/.22;
    if(xf <= 0) {
      song = nextSong;
      step = 0;
      nextT = 0;
      xf = -1}}
  else if(xf < 0) {
    xf += dt/.3;
    if(xf >= 0)xf = 0}
  E.mBus.gain.value = xf > 0 ? xf : (xf < 0 ? 1+xf : 1);
  musGate();
  const sp = song.sp;
  if(nextT < now)nextT = now+.05;
  if(!musOn || st == 'pause')return;    // en pausa/mute el tema queda congelado en su sitio
  while(nextT < now+.15) {
    schedStep(E, song, step, nextT);
    nextT += sp;
    step++}}

/* ---------- tonos unicos de un ciclo completo (metrica de verificacion) ---------- */
function songTones(k) {
  const S = songOf(k);
  if(!S)return [];
  buildTL(S);
  const out = new Set();
  const rg = S.rg || RG;
  const LAY = {bass:'b', arp:'a', lead:'l', cnt:'c', g:'g'};
  for(const B of S.tl) {
    const sec = B.sec;
    for(const x of B.ch)out.add(S.root+x);
    for(let i = 0;i<16;i++) {
      for(const key of ['bass','arp','lead','cnt','g']) {
        if(sec.lay.indexOf(LAY[key]) < 0)continue;
        const arr = S[key];
        if(!arr)continue;
        const off = (sec.pat || {})[key[0]] || 0;
        const p = arr[(B.k+off)%arr.length];
        const reg = key == 'bass' ? -12 : key == 'arp' ? rg.a : key == 'lead' ? rg.l : key == 'cnt' ? rg.c : rg.g;
        const v = mval(p && p[i], B.ch, S.sc, reg);
        if(v != null)out.add(S.root+v)}}}
  return [...out].sort((a, b) => a-b)}

/* ---------- render offline (para verificacion) ---------- */
async function renderSong(k, seconds) {
  const t = songOf(k);
  if(!t)return null;
  buildTL(t);
  const sr = 44100;
  const OC = new OfflineAudioContext(2, Math.floor(sr*seconds), sr);
  const e = mkEngine(OC);
  const saved = E;
  E = e;
  const notes = [];
  const total = Math.floor(seconds/t.sp);
  for(let gs = 0;gs<total;gs++)schedStep(e, t, gs, gs*t.sp+.05, notes);
  E = saved;
  const buf = await OC.startRendering();
  return {buf, notes, nodes:e.n}};
