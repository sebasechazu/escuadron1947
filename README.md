# Escuadrón 1947

Shoot'em up vertical estilo 1942: 5 niveles, jefe final, arte estilo 32 bits.
Todo el juego vive en `public/index.html` (HTML + JS + canvas, sin dependencias).

## Probar en local
```
npx serve public
```
o abrí `public/index.html` directo en el navegador.

## Publicar en Firebase Hosting
```
npm install -g firebase-tools
firebase login
firebase deploy --only hosting --project TU-ID-DE-PROYECTO
```
Queda en `https://TU-ID-DE-PROYECTO.web.app`.

## Controles
- PC: flechas/WASD mover · Z/Espacio disparar · X rizo · C bomba · P pausa · F pantalla completa · M música
- Celular: arrastrar para mover · disparo automático · botones RIZO / BOMBA / pausa
