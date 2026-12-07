/* tools/muestra32.js - generadores 32 bits para la muestra ANTES/DESPUES.
   Referencia de estilo: el avion del jugador (public/js/sprites.js playerFrame).
   Reglas que se respetan: curvas (nada de rectangulos), volumen con degradados,
   luz arriba-izquierda, sombra proyectada en vez de outline(), paleta del avion.
   Cada sprite nuevo tiene el MISMO tamano de lienzo que el viejo.
   No modifica el juego: solo define window.M32 (se inyecta en la pagina). */
(function () {
  var K = 4;                                   // supersample: se dibuja a 4x y se reduce con suavizado
  function mkc(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function lg(g, x1, y1, x2, y2, st) { var q = g.createLinearGradient(x1, y1, x2, y2); for (var i = 0; i < st.length; i++) q.addColorStop(st[i][0], st[i][1]); return q; }
  function rg(g, x1, y1, r1, x2, y2, r2, st) { var q = g.createRadialGradient(x1, y1, r1, x2, y2, r2); for (var i = 0; i < st.length; i++) q.addColorStop(st[i][0], st[i][1]); return q; }
  function rect(g, w, h) { g.fill(new Path2D('M0 0h' + w + 'v' + h + 'h' + (-w) + 'z')); }
  function lcg(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function bake(w, h, fn) {                    // dibuja a K x y reduce con suavizado -> lienzo w x h
    var big = mkc(w * K, h * K), g = big.getContext('2d');
    g.scale(K, K); g.lineJoin = 'round'; g.lineCap = 'round';
    fn(g);
    var out = mkc(w, h), o = out.getContext('2d');
    o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high';
    o.drawImage(big, 0, 0, w, h);
    return out;
  }
  function drop(src, off, al) {               // sombra proyectada en 8 direcciones (como el avion)
    var out = mkc(src.width, src.height), g = out.getContext('2d');
    var d = [[-1, 0], [1, 0], [0, -1], [0, 1], [-.7, -.7], [.7, .7], [.7, -.7], [-.7, .7]];
    g.filter = 'brightness(0) opacity(' + (al || .5) + ')';
    for (var i = 0; i < d.length; i++) g.drawImage(src, d[i][0] * off, d[i][1] * off);
    g.filter = 'none';
    g.drawImage(src, 0, 0);
    return out;
  }
  function paint(src, style, op) {            // colorea una mascara de alfa (sin fillRect)
    var out = mkc(src.width, src.height), g = out.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = op || 'source-in';
    g.fillStyle = style;
    rect(g, src.width, src.height);
    return out;
  }
  function scaled(src, sx, sy) {              // copia de la mascara reescalada desde el centro
    var out = mkc(src.width, src.height), g = out.getContext('2d');
    g.translate(src.width / 2, src.height / 2); g.scale(sx, sy); g.translate(-src.width / 2, -src.height / 2);
    g.drawImage(src, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return out;
  }
  function shadowOf(src, col) {               // sombra plana del juego (sprites.js tint): MISMA forma que el sprite
    var out = mkc(src.width, src.height), g = out.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = col || 'rgba(0,0,20,.32)';
    rect(g, src.width, src.height);
    out.h2 = src.h2; out.sc = src.sc;
    return out;
  }
  /* ---------- paleta del avion ---------- */
  var PAL = {
    metal: [[0, '#f4f8fe'], [.4, '#c6cfdc'], [1, '#6e7a90']],
    cabin: [[0, '#f0fdff'], [.3, '#78d6f4'], [1, '#1a4c7c']],
    green: [[0, '#e2f3c6'], [.32, '#86c95f'], [.68, '#4b8b34'], [1, '#25501f']],
    green2: [[0, '#b7dda0'], [.4, '#5f9e3a'], [1, '#2e5a26']],
    red: '#e43b44', orange: '#f77622', gold: '#ffe478', ink: '#14101e' };

  /* ---------- 1) ZERO: caza verde 28x24 (misma caja que sprites.js ZERO) ---------- */
  function zeroBody(g) {
    var GR = PAL.green, GR2 = PAL.green2;
    // estabilizador trasero (arriba)
    g.fillStyle = lg(g, 6, 2, 21, 4, GR2);
    g.beginPath();
    g.moveTo(7.0, 2.0);
    g.quadraticCurveTo(6.4, 2.0, 6.4, 2.9);
    g.quadraticCurveTo(6.4, 4.0, 7.4, 4.0);
    g.lineTo(19.6, 4.0);
    g.quadraticCurveTo(20.6, 4.0, 20.6, 2.9);
    g.quadraticCurveTo(20.6, 2.0, 20.0, 2.0);
    g.closePath();
    g.fill();
    // ala (barril en delta, raiz en el fuselaje)
    g.fillStyle = lg(g, 2, 9, 25, 15, GR2);
    g.beginPath();
    g.moveTo(11.4, 9.2);
    g.quadraticCurveTo(6.5, 9.5, 3.2, 11.9);
    g.quadraticCurveTo(2.0, 12.8, 2.4, 13.8);
    g.quadraticCurveTo(3.0, 14.7, 5.4, 14.8);
    g.lineTo(11.4, 14.9);
    g.lineTo(15.6, 14.9);
    g.quadraticCurveTo(21.6, 14.8, 23.7, 13.8);
    g.quadraticCurveTo(24.0, 12.8, 22.8, 11.9);
    g.quadraticCurveTo(19.5, 9.5, 15.6, 9.2);
    g.closePath();
    g.fill();
    // fuselaje (morro abajo)
    g.fillStyle = lg(g, 10, 3, 18, 21, GR);
    g.beginPath();
    g.moveTo(10.9, 3.2);
    g.lineTo(16.1, 3.2);
    g.bezierCurveTo(17.2, 8.0, 17.4, 13.0, 16.9, 17.0);
    g.quadraticCurveTo(16.2, 19.8, 13.5, 21.0);
    g.quadraticCurveTo(10.8, 19.8, 10.2, 17.0);
    g.bezierCurveTo(9.8, 13.0, 9.9, 8.0, 10.9, 3.2);
    g.closePath();
    g.fill();
    // luz especular (arriba-izquierda)
    g.strokeStyle = 'rgba(255,255,255,.55)';
    g.lineWidth = .5;
    g.beginPath();
    g.moveTo(10.2, 6.5);
    g.quadraticCurveTo(9.4, 12, 10.4, 17);
    g.stroke();
    g.beginPath();
    g.moveTo(11.4, 4.2);
    g.lineTo(15.6, 4.2);
    g.stroke();
    // insignia de oro en el ala
    g.fillStyle = PAL.gold;
    g.beginPath(); g.arc(6.4, 12.6, 1.15, 0, 7); g.fill();
    g.fillStyle = '#2b4c9a';
    g.beginPath(); g.arc(6.4, 12.6, .62, 0, 7); g.fill();
    // franja de acento roja en la raiz del ala
    g.fillStyle = PAL.red;
    g.beginPath();
    g.moveTo(10.4, 9.4); g.lineTo(11.6, 9.3); g.lineTo(11.6, 15.2); g.lineTo(10.4, 15.3);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(16.6, 9.4); g.lineTo(15.4, 9.3); g.lineTo(15.4, 15.2); g.lineTo(16.6, 15.3);
    g.closePath(); g.fill();
    // motor: glow cian + llama (el prop del juego esta en (14,17) del lienzo)
    g.fillStyle = rg(g, 13.6, 17.0, .3, 13.6, 17.0, 4.0, PAL.cabin);
    g.beginPath(); g.ellipse(13.6, 17.0, 3.2, 2.3, 0, 0, 7); g.fill();
    g.fillStyle = rg(g, 13.6, 19.6, .2, 13.6, 19.6, 2.4, [[0, '#fff6d0'], [.45, PAL.gold], [1, 'rgba(247,118,34,0)']]);
    g.beginPath(); g.ellipse(13.6, 19.6, 2.0, 1.3, 0, 0, 7); g.fill();
  }
  var ZERO32 = drop(bake(28, 24, zeroBody), .4, .5);

  /* ---------- 2) BS1 HALCON VERDE 124x92 (misma caja que bosses.js BS1) ---------- */
  function bossBody(g) {
    var GR = PAL.green, GR2 = PAL.green2;
    // ala en delta (raiz en el fuselaje, punta atras) con puntas redondeadas
    g.fillStyle = lg(g, 4, 43, 120, 57, GR2);
    g.beginPath();
    g.moveTo(52, 42.8);
    g.quadraticCurveTo(30, 43.2, 14, 46.4);
    g.quadraticCurveTo(6, 48.6, 4.4, 51.6);
    g.quadraticCurveTo(3.6, 53.6, 9, 54.6);
    g.quadraticCurveTo(20, 55.0, 52, 55.0);
    g.lineTo(72, 55.0);
    g.quadraticCurveTo(104, 55.0, 115, 54.6);
    g.quadraticCurveTo(120.4, 54.4, 119.6, 51.6);
    g.quadraticCurveTo(118, 48.6, 110, 46.4);
    g.quadraticCurveTo(94, 43.2, 72, 42.8);
    g.closePath();
    g.fill();
    // estabilizadores de cola (arriba)
    g.fillStyle = lg(g, 34, 2, 90, 15, GR2);
    g.beginPath();
    g.moveTo(40, 3.5);
    g.quadraticCurveTo(62, 1.8, 84, 3.5);
    g.quadraticCurveTo(88.5, 4.6, 88, 8);
    g.quadraticCurveTo(86, 13.5, 74, 14.5);
    g.lineTo(50, 14.5);
    g.quadraticCurveTo(38, 13.5, 36, 8);
    g.quadraticCurveTo(35.5, 4.6, 40, 3.5);
    g.closePath();
    g.fill();
    // gondolas de motor (x 26..40 y 84..98, y 18..76)
    for (var s of [-1, 1]) {
      var cx = s < 0 ? 33 : 93;                    // mismas posiciones que el jefe viejo
      g.fillStyle = lg(g, cx - 6, 19, cx + 6, 73, GR);
      g.beginPath();
      g.moveTo(cx - 6, 31);
      g.quadraticCurveTo(cx - 6, 21, cx, 19.5);
      g.quadraticCurveTo(cx + 6, 21, cx + 6, 31);
      g.lineTo(cx + 6, 65);
      g.quadraticCurveTo(cx + 6, 73.5, cx, 73.5);
      g.quadraticCurveTo(cx - 6, 73.5, cx - 6, 65);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.4)';
      g.lineWidth = .8;
      g.beginPath();
      g.moveTo(cx - 4.2, 29); g.lineTo(cx - 4.2, 66);
      g.stroke();
      // tobera con glow
      g.fillStyle = rg(g, cx, 69.5, 1, cx, 69.5, 7.5, [[0, '#fff6d0'], [.4, PAL.gold], [1, 'rgba(247,118,34,0)']]);
      g.beginPath(); g.ellipse(cx, 69.5, 6, 3.8, 0, 0, 7); g.fill();
    }
    // fuselaje
    g.fillStyle = lg(g, 50, 6, 76, 90, GR);
    g.beginPath();
    g.moveTo(55, 7);
    g.quadraticCurveTo(62, 4.5, 69, 7);
    g.bezierCurveTo(71.2, 22, 71.2, 44, 70, 62);
    g.quadraticCurveTo(69, 77, 67.5, 85);
    g.quadraticCurveTo(65.5, 88.3, 62, 88.6);
    g.quadraticCurveTo(58.5, 88.3, 56.5, 85);
    g.quadraticCurveTo(55, 78, 54, 62);
    g.bezierCurveTo(52.8, 44, 52.8, 22, 55, 7);
    g.closePath();
    g.fill();
    // cabina (cian) cerca del morro
    g.fillStyle = rg(g, 58, 70, 1, 60, 74, 12, PAL.cabin);
    g.beginPath();
    g.moveTo(56.8, 62);
    g.quadraticCurveTo(62, 57, 67.2, 62);
    g.quadraticCurveTo(65.8, 74, 62, 78);
    g.quadraticCurveTo(58.2, 74, 56.8, 62);
    g.closePath();
    g.fill();
    g.strokeStyle = '#26304a';
    g.lineWidth = .8;
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)';
    g.beginPath(); g.ellipse(59.5, 64, 1.1, 2.6, -.2, 0, 7); g.fill();
    // luz y acentos
    g.strokeStyle = 'rgba(255,255,255,.45)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(56.2, 12); g.quadraticCurveTo(54.2, 40, 55.6, 58);
    g.stroke();
    g.fillStyle = PAL.red;
    g.beginPath();
    g.moveTo(54.4, 26); g.lineTo(56, 26); g.lineTo(56, 44); g.lineTo(54.4, 44);
    g.closePath(); g.fill();
    g.fillStyle = PAL.gold;
    g.beginPath(); g.arc(33, 44, 2.4, 0, 7); g.fill();
    g.fillStyle = '#2b4c9a';
    g.beginPath(); g.arc(33, 44, 1.3, 0, 7); g.fill();
  }
  var BS132 = drop(bake(124, 92, bossBody), .35, .45);

  /* ---------- 3) retrato del piloto 1 (56x56, misma caja que intro.js pilotArt) ----------
     Mas detalle que el viejo (intro.js:22): ojos con brillo, cejas, nariz, boca, orejas,
     cuello con insignia, sombras bajo casco/visera. Volumen con degradados. */
  function pilotBody(g) {
    var SKIN = '#e8b088', SKIN2 = '#b8785a', SKIN3 = '#8d5c40';
    var SUIT = '#4e6b34', SUIT2 = '#31471f', COLLAR = '#ded6bc';
    var ACC = '#5f9e3a', ACC2 = '#3d6b28';
    // 1) torso del uniforme: degradado lineal (luz arriba-izquierda)
    g.fillStyle = lg(g, 8, 36, 48, 56, [[0, '#6d8b4c'], [.3, SUIT], [.7, SUIT2], [1, '#22351a']]);
    g.beginPath();
    g.moveTo(5, 56);
    g.bezierCurveTo(7, 46, 14, 39, 21, 35.5);
    g.lineTo(35, 35.5);
    g.bezierCurveTo(42, 39, 49, 46, 51, 56);
    g.closePath();
    g.fill();
    // sombra del hombro derecho (degradado radial sobre el torso)
    g.save();
    g.beginPath();
    g.moveTo(35, 35.5);
    g.bezierCurveTo(42, 39, 49, 46, 51, 56);
    g.lineTo(37, 56);
    g.bezierCurveTo(37, 46, 36, 40, 35, 35.5);
    g.closePath();
    g.clip();
    g.fillStyle = rg(g, 44, 50, 2, 44, 50, 20, [[0, 'rgba(20,36,14,.55)'], [1, 'rgba(20,36,14,0)']]);
    rect(g, 56, 56);
    g.restore();
    // 2) camisa en V (degradado lineal) + cuello del uniforme
    g.fillStyle = lg(g, 20, 34, 36, 46, [[0, '#f4ecd4'], [.55, COLLAR], [1, '#9c9380']]);
    g.beginPath();
    g.moveTo(21.5, 35.5); g.lineTo(34.5, 35.5); g.lineTo(28, 45.5);
    g.closePath(); g.fill();
    g.fillStyle = lg(g, 14, 36, 42, 50, [[0, '#7ba054'], [.5, ACC], [1, ACC2]]);
    g.beginPath();
    g.moveTo(20.5, 35.5);
    g.quadraticCurveTo(28, 39.5, 35.5, 35.5);
    g.quadraticCurveTo(34, 40.5, 28, 46.5);
    g.quadraticCurveTo(22, 40.5, 20.5, 35.5);
    g.closePath(); g.fill();
    // 3) insignia de pecho: escudo dorado con ala (piloto de caza)
    g.fillStyle = rg(g, 39.5, 45.5, .3, 39.5, 45.5, 4.2, [[0, '#ffe478'], [.5, '#e8a72c'], [1, '#8a5a12']]);
    g.beginPath(); g.ellipse(39.5, 45.5, 3.6, 2.9, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(40,26,8,.8)'; g.lineWidth = .7;
    g.beginPath(); g.ellipse(39.5, 45.5, 3.6, 2.9, 0, 0, 7); g.stroke();
    g.fillStyle = '#2b4c9a';
    g.beginPath(); g.ellipse(39.5, 45.5, 1.7, 1.35, 0, 0, 7); g.fill();
    g.fillStyle = '#ffe478';
    g.beginPath();
    g.moveTo(33.6, 44.4); g.quadraticCurveTo(35.6, 43.2, 37.4, 44.6);
    g.quadraticCurveTo(35.8, 45.8, 33.6, 45.6); g.closePath(); g.fill();
    // 4) cuello de piel: degradado + sombra bajo el menton
    g.fillStyle = lg(g, 22, 26, 34, 40, [[0, '#f2c49c'], [.55, SKIN], [1, SKIN3]]);
    g.beginPath();
    g.moveTo(23, 26); g.lineTo(33, 26); g.lineTo(34, 38); g.lineTo(22, 38);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(120,70,48,.45)';
    g.beginPath();
    g.moveTo(23, 26); g.lineTo(33, 26); g.lineTo(33.6, 30); g.quadraticCurveTo(28, 33, 22.4, 30);
    g.closePath(); g.fill();
    // 5) cara: degradado radial (luz arriba-izquierda)
    g.fillStyle = rg(g, 24, 15, 2, 28, 20, 15, [[0, '#f6cfa8'], [.45, SKIN], [1, SKIN2]]);
    g.beginPath(); g.ellipse(28, 20, 12, 12.6, 0, 0, 7); g.fill();
    // 5b) sombra de la mandibula (lado derecho-abajo), degradado radial
    g.save();
    g.beginPath(); g.ellipse(28, 20, 12, 12.6, 0, 0, 7); g.clip();
    g.fillStyle = rg(g, 37, 26, 3, 37, 26, 13, [[0, 'rgba(120,74,52,.55)'], [1, 'rgba(120,74,52,0)']]);
    rect(g, 56, 56);
    g.restore();
    // 6) orejas (con sombra interna)
    for (var s of [-1, 1]) {
      var ex = 28 + s * 11.2;
      g.fillStyle = lg(g, ex - 2, 16, ex + 2, 26, [[0, '#f0bd93'], [1, SKIN3]]);
      g.beginPath(); g.ellipse(ex, 21.4, 2.5, 3.4, s * .18, 0, 7); g.fill();
      g.fillStyle = 'rgba(140,80,56,.55)';
      g.beginPath(); g.ellipse(ex + s * .3, 21.8, 1.1, 1.9, 0, 0, 7); g.fill();
    }
    // 7) cejas (arcos oscuros, inclinadas hacia adentro)
    g.strokeStyle = '#241c26';
    g.lineWidth = 1.5;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(20.6, 17.4); g.quadraticCurveTo(23.4, 15.8, 25.6, 17.2); g.stroke();
    g.beginPath(); g.moveTo(30.6, 17.2); g.quadraticCurveTo(33.2, 15.8, 35.6, 17.6); g.stroke();
    // 8) ojos: esclerotica + iris + brillo (el viejo solo tenia 2 pixeles de luz)
    for (var s2 of [-1, 1]) {
      var cx = 28 + s2 * 5.2;
      g.fillStyle = '#f4ece2';
      g.beginPath(); g.ellipse(cx, 20.2, 3.1, 2.1, 0, 0, 7); g.fill();
      g.fillStyle = rg(g, cx, 20.2, .2, cx, 20.2, 1.9, [[0, '#5a4a3a'], [.55, '#241c26'], [1, '#120d16']]);
      g.beginPath(); g.ellipse(cx, 20.2, 1.6, 1.85, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.beginPath(); g.ellipse(cx - .7, 19.4, .75, .6, -.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.45)';
      g.beginPath(); g.ellipse(cx + .7, 21, .45, .35, 0, 0, 7); g.fill();
      // linea de parpado (arriba)
      g.strokeStyle = 'rgba(60,40,34,.75)';
      g.lineWidth = .8;
      g.beginPath(); g.moveTo(cx - 3.1, 19.2); g.quadraticCurveTo(cx, 18.2, cx + 3.1, 19.4); g.stroke();
    }
    // 9) nariz: punta con sombra y brillo
    g.strokeStyle = 'rgba(150,92,64,.65)';
    g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(27.4, 20.6); g.quadraticCurveTo(26.9, 24.2, 27.8, 25.3); g.stroke();
    g.fillStyle = 'rgba(150,92,64,.5)';
    g.beginPath(); g.moveTo(26.6, 25.2); g.quadraticCurveTo(28.6, 26.4, 30.2, 25); g.quadraticCurveTo(28.6, 24.4, 26.6, 25.2); g.fill();
    g.fillStyle = 'rgba(255,240,220,.5)';
    g.beginPath(); g.ellipse(27.2, 23.2, .7, 1.1, .12, 0, 7); g.fill();
    // 10) boca: linea con comisuras y labio iluminado
    g.strokeStyle = '#8a3a3a';
    g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(24.4, 28.4); g.quadraticCurveTo(28, 30.2, 31.6, 28.2); g.stroke();
    g.fillStyle = 'rgba(120,58,58,.5)';
    g.beginPath(); g.ellipse(28, 29.2, 3.4, .7, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,225,200,.35)';
    g.beginPath(); g.ellipse(27.4, 27.9, 1.7, .5, -.1, 0, 7); g.fill();
    // 11) sombra bajo el casco sobre la frente (degradado lineal)
    g.save();
    g.beginPath(); g.ellipse(28, 20, 12, 12.6, 0, 0, 7); g.clip();
    g.fillStyle = lg(g, 0, 12, 0, 18, [[0, 'rgba(60,36,24,.55)'], [1, 'rgba(60,36,24,0)']]);
    rect(g, 56, 24);
    g.restore();
    // 12) casco/gorra verde (degradado lineal) con costura
    g.fillStyle = lg(g, 14, 3, 42, 16, [[0, '#8fd063'], [.45, ACC], [1, ACC2]]);
    g.beginPath();
    g.moveTo(15, 10);
    g.quadraticCurveTo(16, 3, 28, 3);
    g.quadraticCurveTo(40, 3, 41, 10);
    g.quadraticCurveTo(41, 13, 38, 13.4);
    g.lineTo(18, 13.4);
    g.quadraticCurveTo(15, 13, 15, 10);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(30,58,20,.5)';
    g.lineWidth = .7;
    g.beginPath(); g.moveTo(18.5, 4.6); g.quadraticCurveTo(28, 3.6, 37.5, 4.6); g.stroke();
    // brillo del casco
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath();
    g.moveTo(19, 6.5); g.quadraticCurveTo(24, 4.6, 30, 4.8);
    g.quadraticCurveTo(26, 6.2, 22, 7.4);
    g.closePath(); g.fill();
    // 13) cinta de las gafas (degradado lineal)
    g.fillStyle = lg(g, 12, 13, 44, 18, [[0, '#54433a'], [.6, '#3a2c26'], [1, '#1c1512']]);
    g.beginPath();
    g.moveTo(13, 13.2); g.lineTo(43, 13.2);
    g.quadraticCurveTo(43, 17.6, 40.5, 17.8);
    g.lineTo(15.5, 17.8);
    g.quadraticCurveTo(13, 17.6, 13, 13.2);
    g.closePath(); g.fill();
    // 14) lentes dorados: degradado radial + reflejo (el viejo: dos rectangulos)
    for (var s3 of [-1, 1]) {
      var lx = 28 + s3 * 7.4;
      g.fillStyle = rg(g, lx - 1.4, 18.4, .3, lx, 19.4, 5.6, [[0, '#fff8d0'], [.4, '#ffe478'], [.75, '#e0a52c'], [1, '#8a5a12']]);
      g.beginPath(); g.ellipse(lx, 19.4, 4.8, 3.0, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(30,22,16,.85)';
      g.lineWidth = .8;
      g.beginPath(); g.ellipse(lx, 19.4, 4.8, 3.0, 0, 0, 7); g.stroke();
      // el ojo se ve a traves del lente dorado (iris + brillo)
      g.fillStyle = 'rgba(34,26,36,.9)';
      g.beginPath(); g.ellipse(lx, 19.5, 1.7, 1.95, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.95)';
      g.beginPath(); g.ellipse(lx - .7, 18.8, .7, .55, -.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)';
      g.beginPath(); g.ellipse(lx - 1.7, 18.3, 1.5, .75, -.35, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.ellipse(lx + 1.8, 20.4, .8, .45, .3, 0, 7); g.fill();
    }
    // 15) patillas de las gafas (marrones, como el viejo)
    g.fillStyle = lg(g, 12, 18, 16, 22, [[0, '#4a3a2a'], [1, '#241c18']]);
    g.beginPath();
    g.moveTo(12, 18.6); g.lineTo(15.4, 18.4); g.lineTo(15.2, 21.4); g.lineTo(12.2, 21.2);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(44, 18.6); g.lineTo(40.6, 18.4); g.lineTo(40.8, 21.4); g.lineTo(43.8, 21.2);
    g.closePath(); g.fill();
  }
  var PORT32 = drop(bake(56, 56, pilotBody), .7, .45);

  /* ---------- 4) escenario: mar 128x128 con isla encima ---------- */
  var ISL_W = 46, ISL_H = 32;                  // la misma field() que usa scenery.js island()
  function islandMask(r) { return island(ISL_W, ISL_H, r, 0).hd; }   // mascara de la isla vieja
  function sea32() {
    // tile sin costuras: base plana + oleaje periodico en x (ciclos enteros sobre 128)
    return bake(128, 128, function (g) {
      // profundidad: rampas verticales simetricas (mismo color en los bordes: el tile encaja)
      g.fillStyle = lg(g, 0, 0, 0, 128, [[0, '#2c6fb4'], [.5, '#16457f'], [1, '#2c6fb4']]);
      rect(g, 128, 128);
      g.fillStyle = lg(g, 0, 0, 0, 128, [[0, 'rgba(120,205,235,.16)'], [.5, 'rgba(10,40,80,.22)'], [1, 'rgba(120,205,235,.16)']]);
      rect(g, 128, 128);
      for (var i = 0; i < 4; i++) {
        var y0 = 16 + i * 32, k = i % 2 ? 3 : 2;
        g.strokeStyle = 'rgba(190,225,255,' + (.20 - i * .03) + ')';
        g.lineWidth = 1.3;
        g.beginPath();
        for (var px = 0; px <= 128; px += 4) {
          var yy = y0 + Math.sin(px / 128 * Math.PI * 2 * k) * 5;
          if (px) g.lineTo(px, yy); else g.moveTo(px, yy);
        }
        g.stroke();
        g.strokeStyle = 'rgba(12,44,86,.18)';
        g.lineWidth = 1;
        g.beginPath();
        for (var qx = 0; qx <= 128; qx += 4) {
          var qy = y0 + 8 + Math.sin(qx / 128 * Math.PI * 2 * k + 1.1) * 4;
          if (qx) g.lineTo(qx, qy); else g.moveTo(qx, qy);
        }
        g.stroke();
      }
      // brillos de la superficie
      for (var j = 0; j < 10; j++) {
        var bx = (j * 37) % 120, by = (j * 53) % 120;
        g.strokeStyle = 'rgba(255,255,255,.22)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx + 5, by - 1.4, bx + 11, by);
        g.stroke();
      }
    });
  }
  /* isla nueva: misma forma (mascara), pero pintada encima:
     espuma en el agua, arena con degradado en la orilla, suelo verde y copas de arbol. */
  function island32(mask) {
    var w = mask.width, h = mask.height;
    var base = mkc(w, h), g = base.getContext('2d');
    // 1) espuma / borde claro en el agua alrededor de la isla (la forma entera)
    var foam = paint(mask, lg(g, 0, 0, w, h, [[0, '#f2feff'], [.45, '#c2eef8'], [1, '#8ed4ea']]), 'source-in');
    g.drawImage(foam, 0, 0);
    // 2) arena: la orilla, un poco mas chica que la espuma (deja playa visible)
    var sand = paint(scaled(mask, .97, .97), lg(g, 0, 0, w, h, [[0, '#f9edc2'], [.4, '#e6cb93'], [.75, '#c8a566'], [1, '#a5813f']]), 'source-in');
    g.drawImage(sand, 0, 0);
    // 3) suelo de selva: la vegetacion no llega a la orilla (deja playa)
    var ground = paint(scaled(mask, .88, .86), lg(g, 0, 0, w, h, [[0, '#6fbf4a'], [.4, '#47913a'], [1, '#25601f']]), 'source-in');
    g.drawImage(ground, 0, 0);
    // 4) copas de arbol: circulos con degradado radial (luz arriba-izquierda), varios tamanos y tonos
    var trees = mkc(w, h), tg = trees.getContext('2d');
    var rnd = lcg(20240147), n = 26;
    for (var i = 0; i < n; i++) {
      var cx = w * (.08 + rnd() * .84), cy = h * (.12 + rnd() * .74);
      var r = h * (.055 + rnd() * .095);
      var lite = rnd() < .5 ? '#a8dc74' : '#93cf60';
      var dark = rnd() < .5 ? '#2b6423' : '#215520';
      tg.fillStyle = rg(tg, cx - r * .38, cy - r * .42, r * .08, cx, cy, r * 1.05, [[0, lite], [.4, '#4d8f34'], [1, dark]]);
      tg.beginPath(); tg.ellipse(cx, cy, r, r * .9, 0, 0, 7); tg.fill();
      tg.fillStyle = 'rgba(255,255,255,.28)';
      tg.beginPath(); tg.ellipse(cx - r * .34, cy - r * .36, r * .3, r * .21, -.4, 0, 7); tg.fill();
      tg.fillStyle = 'rgba(12,40,14,.28)';
      tg.beginPath(); tg.ellipse(cx + r * .3, cy + r * .3, r * .42, r * .3, -.4, 0, 7); tg.fill();
    }
    // las copas se recortan a la zona de selva
    tg.globalCompositeOperation = 'destination-in';
    tg.drawImage(scaled(mask, .85, .83), 0, 0);
    tg.globalCompositeOperation = 'source-over';
    g.drawImage(trees, 0, 0);
    // 5) volumen general: luz arriba-izquierda y sombra abajo-derecha
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = rg(g, w * .3, h * .25, 2, w * .3, h * .25, w * .8, [[0, 'rgba(255,255,255,.26)'], [.6, 'rgba(255,255,255,0)'], [1, 'rgba(8,20,12,.30)']]);
    rect(g, w, h);
    g.globalCompositeOperation = 'source-over';
    return base;
  }
  function scene32(mask) {
    var c = mkc(128, 128), g = c.getContext('2d');
    g.drawImage(sea32(), 0, 0);
    // agua somera alrededor de la isla (profundidad)
    g.fillStyle = rg(g, 64, 68, 6, 64, 68, 56, [[0, 'rgba(160,230,245,.45)'], [.55, 'rgba(120,200,230,.18)'], [1, 'rgba(120,200,230,0)']]);
    rect(g, 128, 128);
    var isl = island32(mask);
    // sombra de la isla en el agua
    var sh = mkc(isl.width, isl.height), sg = sh.getContext('2d');
    sg.filter = 'brightness(0) opacity(.4)';
    sg.drawImage(isl, 3, 4);
    sg.filter = 'none';
    g.globalAlpha = .55;
    g.drawImage(sh, 20, 40);
    g.globalAlpha = 1;
    g.drawImage(isl, 18, 36);
    return c;
  }

  /* ---------- 5) menu principal: dos variantes tipograficas ---------- */
  function menuPanel(kind) {
    var W = 184, H = 102, S = 3;              // 184x102 logicos (la caja del panel viejo) x3
    var c = mkc(W * S, H * S), g = c.getContext('2d');
    g.scale(S, S);
    g.lineJoin = 'round';
    var ps2p = kind == 'a';
    var fTitle = ps2p ? '8px "Press Start 2P", monospace' : 'bold 11px system-ui, sans-serif';
    var fItem = ps2p ? '8px "Press Start 2P", monospace' : 'bold 10px system-ui, sans-serif';
    // sombra suave del panel
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 7;
    g.shadowOffsetY = 3;
    g.fillStyle = lg(g, 0, 0, 0, H, [[0, 'rgba(20,28,58,.94)'], [1, 'rgba(8,11,26,.94)']]);
    g.beginPath();
    if (g.roundRect) g.roundRect(1, 1, W - 2, H - 2, ps2p ? 2 : 4); else g.rect(1, 1, W - 2, H - 2);
    g.fill();
    g.restore();
    // borde fino
    g.strokeStyle = ps2p ? '#6e7a90' : '#8f96a8';
    g.lineWidth = 1;
    g.beginPath();
    if (g.roundRect) g.roundRect(1.5, 1.5, W - 3, H - 3, ps2p ? 2 : 4); else g.rect(1.5, 1.5, W - 3, H - 3);
    g.stroke();
    g.strokeStyle = 'rgba(254,174,52,.55)';
    g.beginPath();
    if (g.roundRect) g.roundRect(3.5, 3.5, W - 7, H - 7, ps2p ? 1 : 3); else g.rect(3.5, 3.5, W - 7, H - 7);
    g.stroke();
    // titulo (jerarquia): la variante pixelada lo parte en dos lineas
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = fTitle;
    if (ps2p) {
      g.fillStyle = '#feae34';
      g.fillText('ESCUADRON', W / 2, 16);
      g.fillStyle = '#ffe478';
      g.fillText('1947', W / 2, 26);
    } else {
      g.fillStyle = '#f4f8fe';
      g.fillText('ESCUADRÓN 1947', W / 2, 20);
      g.fillStyle = '#6e7a90';
      g.font = '7px system-ui, sans-serif';
      g.fillText('MENU PRINCIPAL', W / 2, 30);
    }
    // items
    var items = ['COMENZAR', 'CONTROLES', 'OPCIONES', 'MEJORES 10'];
    for (var i = 0; i < items.length; i++) {
      var y = (ps2p ? 44 : 48) + i * 14, sel = i == 0;
      if (sel) {
        g.fillStyle = lg(g, 8, y - 9, W - 8, y + 3, [[0, 'rgba(254,174,52,.30)'], [1, 'rgba(254,174,52,.05)']]);
        g.beginPath();
        if (g.roundRect) g.roundRect(8, y - 9, W - 16, 13, 2); else g.rect(8, y - 9, W - 16, 13);
        g.fill();
        g.strokeStyle = 'rgba(254,174,52,.5)';
        g.lineWidth = .8;
        g.stroke();
      }
      g.font = fItem;
      g.fillStyle = sel ? '#ffe478' : (ps2p ? '#b8c4e0' : '#cdd6e8');
      g.fillText(items[i], W / 2 + (ps2p ? 4 : 6), y);
    }
    return c;
  }

  /* ---------- armado de sprites para el juego (solo en memoria) ---------- */
  function localTint(src, col) {
    var t = mkc(src.width, src.height), g = t.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = col;
    rect(g, t.width, t.height);
    t.h2 = src.h2; t.sc = src.sc;
    return t;
  }
  function spriteObj(hd, w, h, eng) {
    var o = {width: w, height: h, hd: hd, eng: eng || null};
    hd.h2 = 1;
    o.__m32 = 1;
    var t = (typeof tint === 'function') ? tint : localTint;
    o.f = t(hd, '#fff');
    o.s = shadowOf(hd, 'rgba(0,0,20,.32)');     // sombra: MISMA forma que el sprite nuevo
    o.k = t(hd, '#1a0e14');
    [o.f, o.s, o.k].forEach(function (c) { c.__m32 = 1; });
    if (typeof dmgSprites === 'function') dmgSprites(o); else o.dmg = [hd, hd, hd, hd];
    o.dmg.forEach(function (c) { c.__m32 = 1; });
    return o;
  }

  window.M32 = {
    ZERO32: spriteObj(ZERO32, 14, 12, null),
    BS132: spriteObj(BS132, 62, 46, [[-14.5, 10], [14.5, 10]]),
    PORT32: PORT32,
    sea32: sea32,
    SEA32: {width: 64, height: 64, hd: sea32()},
    islandMask: islandMask,
    island32: island32,
    scene32: scene32,
    menuA: menuPanel('a'),
    menuB: menuPanel('b'),
    bake: bake, drop: drop, shadowOf: shadowOf
  };
})();
