/* Escuadron 1947 - PWA
   Registro del service worker y recarga automatica cuando hay version nueva.
   No corta una partida en curso: si se esta jugando, avisa y espera.
   Script clasico (no ES modules) para que no rompa el modo file://. */

(function () {
  if (location.protocol == 'file:' || !('serviceWorker' in navigator)) return;

  let pending = false;   // hay una version nueva activada
  let reloaded = false;   // esta pagina ya recargo
  let version = 'dev';    // version del service worker activo
  let toast = null;

  const jugando = () => typeof st != 'undefined' && (st == 'play' || st == 'clear');

  function mostrarAviso() {
    if (toast) return;
    toast = document.createElement('div');
    toast.id = 'pwa-toast';
    toast.innerHTML = 'NUEVA VERSION<br><b>TOCA PARA ACTUALIZAR</b>';
    toast.addEventListener('pointerdown', e => {
      e.preventDefault();
      recargar();
    });
    // dentro de #stage: en pantalla completa solo se ve ese elemento
    (document.getElementById('stage') || document.body).appendChild(toast);
  }

  function recargar() {
    if (reloaded) return;
    try {
      if (sessionStorage.getItem('esc1947-recargado-' + version)) return;
      sessionStorage.setItem('esc1947-recargado-' + version, '1');
    } catch (e) {}
    reloaded = true;
    if (toast) {
      toast.remove();
      toast = null;
    }
    location.reload();
  }

  function revisar() {
    if (!pending || reloaded) return;
    if (jugando()) {
      mostrarAviso();
      return;
    }
    recargar();
  }

  navigator.serviceWorker.register('sw.js', {scope: './'}).then(reg => {
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      const habia = !!navigator.serviceWorker.controller;
      if (!sw) return;
      sw.addEventListener('statechange', () => {
        if (sw.state == 'activated' && habia) {
          pending = true;
          revisar();
        }
      });
    });
    if (reg.waiting && navigator.serviceWorker.controller) {
      pending = true;
      revisar();
    }
    const upd = () => reg.update().catch(() => {});
    setInterval(upd, 10 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) upd();
    });
  }).catch(e => console.warn('PWA: no se pudo registrar el service worker', e));

  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data && e.data.type == 'sw:activate') {
      version = e.data.version;
      if (pending) revisar();
    }
  });

  setInterval(revisar, 1000);
})();
