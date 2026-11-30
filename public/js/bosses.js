/* Escuadron 1947 - jefes
   Sprites de los jefes (aviones y alas) de los cinco niveles.
   Script clasico (sin modulos ES) para que funcione en file:// y en hosting estatico. */

function plane(w, h, engX, c1, c2, c3, acc, twin) {
  const c = S(draw(w, h, (g, m) => {
    const hw = w/2, fw = Math.max(4, Math.round(w*.075)), wy = Math.round(h*.4), wt = Math.max(7, Math.round(h*.18)), tw = Math.round(w*.24);
    m(c2, hw-tw, 0, tw, 6);
    m(c1, hw-tw+1, 0, tw-1, 4);
    m(c3, hw-tw+1, 0, tw-1, 1);
    if(twin) {
      m(c1, hw-tw, 0, 3, 11);
      m(c3, hw-tw, 0, 1, 10);
      m(acc, hw-tw, 2, 3, 3)} else
    m(acc, hw-tw+4, 1, 3, 2);
    m(c1, hw-fw, 0, fw, h-2);
    m(c2, hw-fw, 0, 1, h-2);
    m(c3, hw-fw+1, 2, 1, h-8);
    for(let j = 6;j<h-6;j += 6)m(c2, hw-fw+2, j, fw-2, 1);
    m(c1, 0, wy, hw, wt);
    m(c2, 0, wy+wt-2, hw, 2);
    m(c3, 1, wy, hw-2, 1);
    for(let i = 4;i<hw-fw;i += 7)m(c2, i, wy+1, 1, wt-3);
    m(acc, 3, wy+2, 5, 5);
    m(P.c, 5, wy+4, 1, 1);
    for(const ex of engX) {
      m(c2, ex, wy-7, 7, wt+12);
      m(c1, ex+1, wy-7, 5, wt+10);
      m(c3, ex+2, wy-6, 1, wt+8);
      m(c2, ex+1, wy-10, 5, 3);
      m(P.u, ex+2, wy+wt+4, 3, 2)}
    m(P.W, hw-fw+2, h-8, fw-2, 6);
    m(P.w, hw-fw+3, h-6, fw-3, 4);
    m(P.u, hw-fw+2, wy-8, fw-2, 4);
    m(P.W, hw-fw+3, wy-7, fw-3, 2);
    m(P.u, hw-fw-1, wy+wt+3, 1, 4)}
  ));
  const py = Math.round(h*.4)+Math.max(7, Math.round(h*.18))+6-h/2;
  c.eng = [];
  for(const ex of engX) {
    const rx = ex+3.5-w/2;
    c.eng.push([rx, py], [-rx, py])}
  return c}
function wing(w, h, c1, c2, c3, acc, engs) {
  return S(draw(w, h, (g, m) => {
    const hw = w/2, k = (h*.45)/hw;
    for(let d = 0;d<hw;d++) {
      const le = Math.round(h-2-d*k), th = Math.round(h*.5*(1-d/hw)+6), X = hw-1-d;
      m(c1, X, le-th, 1, th);
      m(c3, X, le-th, 1, 1);
      m(c2, X, le-2, 1, 2);
      if(d%6<3&&d>8)m(c2, X, le-th, 1, 2)}
    m(c1, hw-6, 4, 6, h-8);
    m(c3, hw-6, 4, 1, h-10);
    m(P.W, hw-3, h-10, 3, 4);
    for(const ex of engs) {
      const le = Math.round(h-2-(hw-1-ex)*k);
      m(P.u, ex-2, le-13, 4, 10);
      m(P.t, ex-1, le-13, 1, 9);
      m(acc, ex-2, le-15, 4, 2)}
    m(acc, hw-3, h*.35, 3, 6)}
))}
const BS1 = plane(60, 44, [12], P.g, P.k, P.h, P.y), BS2 = plane(80, 56, [9, 22], P.s, P.t, P.c, P.r), BS3 = plane(104, 68, [8, 20, 32], '#b0703e', '#6e3a22', '#e6a874', P.c, 1);
const BS4 = wing(124, 62, '#5a5a70', '#34385a', '#9a9ab4', P.q, [22, 40]), BS5 = wing(184, 100, '#8a2b3a', '#4a1a2a', '#d06060', P.y, [18, 36, 54, 72]);
for(const s of [BS1, BS2, BS3, BS4, BS5]) dmgSprites(s);   // 4 fases de dano por jefe
