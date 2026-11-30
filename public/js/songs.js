/* Escuadron 1947 - partituras
   Datos de los temas: acordes, secciones y patrones. Sin dependencias ni build.
   Notacion (16 pasos por compas, un caracter por semicorchea):
     .  -                : silencio
     0..7                : indice de nota del acorde del compas (0=fundamental)
     8..f                : indice del acorde una octava arriba (8=fund+12 ... f=7+12)
     p..v                : grado de la escala del tema (p=0, q=1, r=2, s=3, t=4, u=5, v=6)
   Percusion: k=bumbo, K=bumbo doble, s=redoble, o=redoble con relleno,
              h=charles cerrado, H=charles abierto
   Seccion: {n, bars, prog[], lay, pat{}, v, sh, fill}
     lay  : p=pad b=bajo l=lead a=arpegio d=bateria c=contramelodia g=campanas
     pat  : desplazamiento de patron por capa (b/l/a/c/g/d/h)
     v    : dinamica de la seccion
     sh   : transposition en semitonos de los acordes (modulacion)
     fill : redoble de bateria al final de la frase
   Los temas se cargan con buildTL() y se reproducen con el secuenciador de audio.js. */

/* ---------- acordes ---------- */
function chd(tok, sc) {
  const m = /^([b#]?)([ivIV]+)(M7|7|9|13|6)?$/.exec(tok);
  if(!m)return [0, 3, 7];
  const acc = m[1]||'', L = m[2], ext = m[3]||'';
  const d = L.toLowerCase().charCodeAt(0)-105;      // i=0 ... vii=6
  let r = sc[d%7]+(d>=7?12:0);
  if(acc == 'b')r--;
  if(acc == '#')r++;
  const maj = L == L.toUpperCase();                 // mayuscula = acorde mayor
  const t = [r, r+(maj?4:3), r+7];
  if(ext == '7')t.push(r+10);
  if(ext == 'M7')t.push(r+11);
  if(ext == '6')t.push(r+9);
  if(ext == '9')t.push(r+10, r+14);
  if(ext == '13')t.push(r+10, r+14, r+21);
  return t}

/* ---------- escalas ---------- */
const MOD = {
  min:[0, 2, 3, 5, 7, 8, 10],
  dor:[0, 2, 3, 5, 7, 9, 10],
  phr:[0, 1, 3, 5, 7, 8, 10],
  maj:[0, 2, 4, 5, 7, 9, 11],
  harm:[0, 2, 3, 5, 7, 8, 11]};

/* ---------- bancos de percusion ---------- */
const DR = {
  march:['k---s---k---s---', 'k---s---k--ks---'],
  soft:['k-------s-------', 'k-----s-s-------'],
  tribal:['k---s---k---s---', 'k---s---k-k-s---'],
  fast:['k-k-s-k-k-k-s-h-', 'k-k-s-k-k-k-s-s-'],
  sparse:['k-------s--k----', 'k-----------s---'],
  drive:['k-k-s-k-k-k-s-k-', 'k-k-s-k-k-k-s-s-'],
  heavy:['k-k-s-k-k-k-s-k-', 'k-k-s-k-kk-s-s-'],
  pulse:['k-------s-------', 'k---s---k---s---'],
  none:['................']};
const HH = {
  march:['----h---h---h-h-'],
  soft:['--h---h---h---h-'],
  eighth:['h-h-h-h-h-h-h-h-'],
  busy:['h-hh-h-h-hh-h-h-'],
  sparse:['h---h---h---h---'],
  none:['................']};

/* ---------- temas ---------- */
const TH = [
/* 0 - NIVEL 1 */
{n:'MAR DEL CORAL', bpm:150, root:45, sc:MOD.min, esc:'menor (0 2 3 5 7 8 10)',
 inst:'bajo saw+sub filtrado, pad detune con reverb, lead FM con vibrato y delay, arpegio, bateria de marcha',
 rg:{a:12, l:12, c:12, g:24}, li:'square', ci:'strings',
 bass:['0...3...0...a...', '0...2...3...a...'],
 lead:['0..a..1..a..2...', '3..b..2..b..1...', 'p...r...t...s...'],
 arp:['0a1a2a1a2a1a2a1', '0b2a1b2a1b2a1b2a'],
 cnt:['t...u...t...r...'],
 g:['8.......a.......'],
 drm:DR.march, hh:HH.march,
 sec:[
  {n:'A', bars:12, prog:['i7','VI7','III7','VII7'], lay:'pbald', v:.95},
  {n:'B', bars:12, prog:['i7','v7','VI7','VII7'], lay:'pbaldc', v:1, pat:{l:1}},
  {n:'C', bars:8, prog:['III7','VI7','ii7','V7'], lay:'pbag', v:.8},
  {n:'D', bars:12, prog:['i7','VI7','III7','V7'], lay:'pbaldc', v:1.05, pat:{l:2}}]},
/* 1 - NIVEL 2 */
{n:'ARCHIPIELAGO', bpm:132, root:50, sc:MOD.dor, esc:'dorico (0 2 3 5 7 9 10)',
 inst:'pad tropical, arpegio de marimba, lead pentatonica, contramelodia en cuerdas, percusion suave',
 rg:{a:12, l:12, c:12, g:24}, li:'flute', ci:'strings',
 bass:['0...3...0...a...', '0...1...0...2...'],
 lead:['p...s...t...r...', 'q...t...u...s...', 'r...t...u...v...'],
 arp:['0a1a2a3a2a1a2a1', '1a2a3a4a3a2a3a2'],
 cnt:['s...r...q...t...'],
 g:['8.......9.......'],
 drm:DR.tribal, hh:HH.soft,
 sec:[
  {n:'A', bars:10, prog:['i7','ii7','V7','VII7'], lay:'pbald', v:.9},
  {n:'B', bars:10, prog:['i7','v7','VI7','VII7'], lay:'pbaldc', v:1},
  {n:'C', bars:8, prog:['ii7','V7','i7','VI7'], lay:'pbag', v:.78},
  {n:'D', bars:12, prog:['i7','VII7','ii7','V7'], lay:'pbaldc', v:1.05, pat:{a:1}}]},
/* 2 - NIVEL 3 */
{n:'COSTA EN LLAMAS', bpm:162, root:43, sc:MOD.phr, esc:'frigia (0 1 3 5 7 8 10)',
 inst:'bajo agresivo con notas de paso, pad tenso, lead frigia con 2a tensa, campanas, bateria rapida',
 rg:{a:12, l:12, c:12, g:24}, li:'square', ci:'strings',
 bass:['0.0.0.3.0.0.2.1.', '0.1.0.3.0.2.1.0.'],
 lead:['0..a..1..a..2...', 'q...r...s...t...', '3..b..2..b..1...'],
 arp:['0a1b2a3a2b1a2a1', '0b2a3b2a1b2a1b2a'],
 cnt:['r...q...s...r...'],
 g:['8.......a.......'],
 drm:DR.fast, hh:HH.busy,
 sec:[
  {n:'A', bars:12, prog:['i7','v7','VI7','VII7'], lay:'pbald', v:1},
  {n:'B', bars:12, prog:['i7','II7','v7','VI7'], lay:'pbaldc', v:1.05, pat:{l:1}},
  {n:'C', bars:12, prog:['i7','III7','VI7','V7'], lay:'pbg', v:.85},
  {n:'D', bars:12, prog:['i7','II7','v7','VII7'], lay:'pbaldc', v:1.1, pat:{a:1}}]},
/* 3 - NIVEL 4 */
{n:'TORMENTA NOCTURNA', bpm:144, root:38, sc:MOD.min, esc:'menor oscura (0 2 3 5 7 8 10)',
 inst:'bajo drone, pad oscuro, lead disperso en flauta, campanas, percusion rala',
 rg:{a:12, l:12, c:12, g:24}, li:'flute', ci:'strings',
 bass:['0...............', '0.......3.......'],
 lead:['p.......s.......', 'q.......t.......', 'r...v...t...s...'],
 arp:['0...a...1...a...', '0.......b.......'],
 cnt:['t...r...q...s...'],
 g:['8...............'],
 drm:DR.sparse, hh:HH.sparse,
 sec:[
  {n:'A', bars:12, prog:['i7','iv7','VI7','VII7'], lay:'pbad', v:.9},
  {n:'B', bars:10, prog:['i7','II7','V7','i7'], lay:'pbadc', v:.95},
  {n:'C', bars:10, prog:['VI7','VII7','i7','iv7'], lay:'pbag', v:.8},
  {n:'D', bars:12, prog:['i7','V7','i7','VII7'], lay:'pbaldc', v:1, pat:{l:1}}]},
/* 4 - NIVEL 5 */
{n:'LA GRAN FLOTA', bpm:170, root:45, sc:MOD.min, esc:'menor (0 2 3 5 7 8 10)',
 inst:'bajo octaval, pad heroico, lead de metales, campanas, bateria de marcha acelerada',
 rg:{a:12, l:12, c:12, g:24}, li:'brass', ci:'strings',
 bass:['0...0...a...a...', '0...3...0...a...'],
 lead:['0..a..1..a..2...', '3..b..2..b..1...', 't...t...s...r...'],
 arp:['0a1a2a3a2a1a2a1', '8a9a8b8a9a8b8a9a'],
 cnt:['r...s...t...u...'],
 g:['8.......a.......'],
 drm:DR.drive, hh:HH.eighth,
 sec:[
  {n:'A', bars:14, prog:['i7','VI7','III7','VII7'], lay:'pbald', v:1},
  {n:'B', bars:14, prog:['i7','v7','VI7','V7'], lay:'pbaldc', v:1.05, pat:{l:1}},
  {n:'C', bars:10, prog:['III7','VI7','ii7','V7'], lay:'pbag', v:.8},
  {n:'D', bars:14, prog:['i7','VI7','III7','VII7'], lay:'pbaldc', v:1.1, pat:{a:1}}]},
/* 5 - JEFE */
{n:'EL JEFE', bpm:176, root:45, sc:MOD.harm, esc:'menor armonica (0 2 3 5 7 8 11)',
 inst:'bajo sincopado, pad oscuro, lead cromatica, arpegio rapidisimo, campanas, bateria heavier',
 rg:{a:12, l:12, c:12, g:24}, li:'square', ci:'brass',
 bass:['0..0.0...1.0...', '0.1.0.0.3.0.2.1.'],
 lead:['0.1.2.3.4.3.2.1.', 'a.b.c.b.a.9.8.7.', 'p.q.r.s.t.u.v.u.'],
 arp:['0a1b2a3a2b1a2a1', '0b2a3b2a1b2a1b2a'],
 cnt:['r...s...t...u...'],
 g:['8.......b.......'],
 drm:DR.heavy, hh:HH.busy,
 sec:[
  {n:'A', bars:14, prog:['i7','v7','VI7','V7'], lay:'pbald', v:1},
  {n:'B', bars:14, prog:['i7','II7','v7','VII7'], lay:'pbaldc', v:1.05, pat:{l:1}},
  {n:'C', bars:12, prog:['i7','iv7','VI7','V7'], lay:'pbg', v:.85},
  {n:'D', bars:14, prog:['i7','VI7','V7','i7'], lay:'pbaldc', v:1.12, pat:{a:1, l:2}}]}];

/* ---------- temas de estado ---------- */
const ST = {
/* titulo / menu */
title:{n:'PUERTO EN CALMA', bpm:84, root:45, sc:MOD.min, esc:'menor (0 2 3 5 7 8 10)',
 inst:'pad calido con reverb, arpegio lento de campanas/vibrafono, bajo suave, flauta lejana. Sin percusion fuerte',
 rg:{a:12, l:12, c:12, g:24}, li:'flute', ci:'strings',
 bass:['0.......3.......', '0.......0.......'],
 lead:['p...r...t...s...', 'q...s...t...u...'],
 arp:['0a1a2a1a2a1a2a1', '8a9a8a9a8a9a8a9a'],
 cnt:['s...r...q...t...'],
 g:['8.......9.......', 'a.......b.......'],
 drm:DR.none, hh:HH.none,
 sec:[
  {n:'A', bars:8, prog:['i7','VI7','III7','VII7'], lay:'pba', v:.8},
  {n:'B', bars:8, prog:['i7','v7','VI7','VII7'], lay:'pbag', v:.85},
  {n:'C', bars:6, prog:['III7','VI7','ii7','V7'], lay:'pg', v:.7},
  {n:'D', bars:8, prog:['i7','VI7','III7','VII7'], lay:'pbalg', v:.95}]},
/* pantalla de puntaje entre niveles */
clear:{n:'TALLY', bpm:100, root:48, sc:MOD.maj, esc:'mayor (0 2 4 5 7 9 11) con modal mixto',
 inst:'fanfarria suave de entrada, pad calido, arpegio de campanas, bajo redondo, percusion minima',
 rg:{a:12, l:12, c:12, g:24}, li:'square', ci:'flute',
 bass:['0...2...0...a...', '0...1...0...2...'],
 lead:['8...9...a...b...', 't...t...s...r...', 'p...r...t...u...'],
 arp:['0a1a2a1a2a1a2a1', '1a2a3a2a1a2a3a2'],
 cnt:['r...s...t...u...'],
 g:['8.......9.......'],
 drm:DR.pulse, hh:HH.soft,
 sec:[
  {n:'FANFARIA', bars:4, prog:['I7','IV7','V7','I7'], lay:'pal', v:1},
  {n:'A', bars:10, prog:['I7','vi7','ii7','V7'], lay:'pbald', v:.85},
  {n:'B', bars:8, prog:['IV7','iii7','vi7','ii7'], lay:'pbc', v:.8},
  {n:'C', bars:10, prog:['I7','vi7','ii7','V7'], lay:'pbaldg', v:.95}]},
/* game over */
over:{n:'FIN DEL COMBATE', bpm:72, root:43, sc:MOD.min, esc:'menor (0 2 3 5 7 8 10) sobrio',
 inst:'pad grave, cuerdas lentas, campanas espaciadas, bajo pulsante. Stinger de entrada',
 rg:{a:12, l:12, c:12, g:24}, li:'flute', ci:'strings',
 bass:['0...............', '0.......3.......'],
 lead:['p.......r.......', 'q.......s.......'],
 arp:['0.......a.......'],
 cnt:['t...r...q...s...'],
 g:['8...............'],
 drm:DR.pulse, hh:HH.none,
 sec:[
  {n:'STINGER', bars:4, prog:['i7','i7','i7','V7'], lay:'pbg', v:1},
  {n:'A', bars:8, prog:['i7','VI7','i7','V7'], lay:'pbc', v:.85},
  {n:'B', bars:6, prog:['i7','iv7','VI7','V7'], lay:'pbcg', v:.8},
  {n:'C', bars:8, prog:['i7','VI7','V7','i7'], lay:'pbcg', v:.88, pat:{c:1}}]},
/* victoria final */
win:{n:'VICTORIA', bpm:120, root:45, sc:MOD.maj, esc:'mayor (0 2 4 5 7 9 11) con modal mixto',
 inst:'fanfarria de metales, pad amplio, campanas, bajo con octava, percusion epica contenida',
 rg:{a:12, l:12, c:12, g:24}, li:'brass', ci:'strings',
 bass:['0...2...0...a...', '0...0...a...a...'],
 lead:['8...9...a...b...', 't...t...u...s...', 'p...r...t...u...'],
 arp:['0a1a2a3a2a1a2a1', '8a9a8b8a9a8b8a9a'],
 cnt:['s...r...q...t...'],
 g:['8.......b.......'],
 drm:DR.drive, hh:HH.eighth,
 sec:[
  {n:'FANFARIA', bars:6, prog:['I7','IV7','V7','I7'], lay:'palg', v:1.05},
  {n:'A', bars:10, prog:['I7','vi7','ii7','V7'], lay:'pbald', v:.95},
  {n:'B', bars:8, prog:['IV7','iii7','vi7','ii7'], lay:'pbcg', v:.9},
  {n:'C', bars:12, prog:['I7','vi7','ii7','V7'], lay:'pbaldcg', v:1.05, pat:{l:1}}]}};

/* ---------- normalizacion y linea de tiempo ---------- */
const p16 = s => (String(s).replace(/\s+/g, '')+'................').slice(0, 16);
function buildTL(S) {
  if(!S.tl) {
    for(const k of ['bass','lead','arp','cnt','g','drm','hh']) if(S[k])S[k] = S[k].map(p16);
    S.sp = 60/S.bpm/4;
    const tl = [];
    for(const sec of S.sec) {
      for(let k = 0;k<sec.bars;k++) {
        const ch = chd(sec.prog[k%sec.prog.length], S.sc);
        tl.push({sec, k, ch: sec.sh ? ch.map(x => x+sec.sh) : ch, last: k == sec.bars-1})}
    S.tl = tl}
  }
  return S.tl}
const songOf = k => typeof k == 'number'?TH[k]:ST[k];
