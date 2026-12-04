# Concepto visual - 3 direcciones de estilo

Generadas con la herramienta de imagenes de MiniMax, expuesta via el Connector **Matrix**:

- **Herramienta / modelo**: `mcode-tools connector call connector__matrix__generate_image`
  (MiniMax Matrix, endpoint de generacion de imagen `image-generation-h3-generations`; el schema de la herramienta no expone un nombre de modelo mas especifico).
- **Parametros**: `area: 2K`, `output_format: png`, `aspect_ratio` 1:1 (sprites), 3:4 (retratos), 9:16 (escenas).
- **Como regenerar**: copiar el bloque `requests` del intento final y volver a correr
  `mcode-tools connector call connector__matrix__generate_image --args-file <archivo.json>`.
- **Requests crudos de esta corrida**: `req-A.json`, `req-B.json`, `req-B2.json`, `req-C.json`, `req-fix.json`, `req-fix2.json` (temporales del agente, ya eliminados; el prompt exacto de cada intento esta completo mas abajo).

**Vista cenital obligatoria**: todos los prompts dicen explicitamente *bird-eye, camera perpendicular to the ground, no perspective, no side view*; los enemigos agregan *nose pointing straight DOWN*, con el disco de helice abajo y el estabilizador horizontal arriba.

---

## A-jugador.png

**Intentos: 1**

### Intento 1 - aceptado

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
1990s arcade cartoon style, bold caricature: chunky exaggerated proportions, saturated arcade colors, thick black ink outline, cel-shaded with hard two-tone shadows, comic-book energy, simple clean shapes, strong readable silhouette, like a 1994 arcade game promo illustration. Sprite: twin-boom silver P-38 Lightning fighter, strict top-down orthographic view seen from directly above (bird's-eye, camera perpendicular to the ground, no perspective, no side view), nose pointing straight UP toward the top of the frame, both wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, twin engine nacelles on the two rear booms, propellers drawn as flat black discs seen from above. Polished silver aluminium fuselage, bold red nose cone, red wing stripes, deep blue cockpit canopy, blue wing tips. Single aircraft centered on a flat solid pale cream background, no scenery, no ground shadow, no text.
```

---

## A-caza.png

**Intentos: 1**

### Intento 1 - aceptado

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
1990s arcade cartoon style, bold caricature: chunky exaggerated proportions, saturated arcade colors, thick black ink outline, cel-shaded with hard two-tone shadows, comic-book energy, simple clean shapes, strong readable silhouette, like a 1994 arcade game promo illustration. Sprite: single-engine green Japanese Zero fighter, strict top-down orthographic view seen from directly above (bird's-eye, camera perpendicular to the ground, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, both wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, single propeller drawn as a flat black disc seen from above, dark green camouflage wings, bright green fuselage, yellow wing leading edges, red roundel on each wing. Single aircraft centered on a flat solid pale cream background, no scenery, no ground shadow, no text.
```

---

## A-jefe.png

**Intentos: 1**

### Intento 1 - aceptado

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
1990s arcade cartoon style, bold caricature: chunky exaggerated proportions, saturated arcade colors, thick black ink outline, cel-shaded with hard two-tone shadows, comic-book energy, simple clean shapes, strong readable silhouette, like a 1994 arcade game promo illustration. Boss sprite: gigantic four-engine green heavy bomber, strict top-down orthographic view seen from directly above (bird's-eye, camera perpendicular to the ground, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, all four engines visible as four flat propellers seen from above, both enormous wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, twin tail booms, dark military green fuselage with a heavy bomb belly and weathered riveted panels, menacing wide silhouette far bigger than a fighter. Single aircraft centered on a flat solid pale cream background, no scenery, no ground shadow, no text.
```

---

## A-retrato.png

**Intentos: 1**

### Intento 1 - aceptado

`aspect_ratio: 3:4 | area: 2K | output_format: png`

```
1990s arcade cartoon style, bold caricature: chunky exaggerated proportions, saturated arcade colors, thick black ink outline, cel-shaded with hard two-tone shadows, comic-book energy, simple clean shapes, strong readable silhouette, like a 1994 arcade game promo illustration. Character portrait bust of a cocky enemy ace pilot: green leather flight helmet with aviator goggles resting on top of the helmet, dark aviator sunglasses, defiant confident grin, square jaw, scar on the cheek, green flight jacket with a shearling fur collar, head and shoulders facing the viewer, plain flat pale cream background, bold black contour, saturated colors, comic villain energy, no text.
```

---

## A-escena.png

**Intentos: 3**

### Intento 1 - rechazado: las alas del jefe quedaban recortadas por el borde del encuadre

`aspect_ratio: 9:16 | area: 2K | output_format: png`

```
1990s arcade cartoon style, bold caricature: chunky exaggerated proportions, saturated arcade colors, thick black ink outline, cel-shaded with hard two-tone shadows, comic-book energy, simple clean shapes, strong readable silhouette, like a 1994 arcade game promo illustration. Vertical 9:16 video game key art, top-down view of a World War II Pacific ocean battle seen from high above: deep blue sea with stylized wave highlights, a small green jungle island with a sandy beach and a tiny airstrip in the upper middle, the silver twin-boom player fighter with a red nose in the lower center flying UP toward the top of the frame, a huge green four-engine bomber boss filling the upper part of the frame flying DOWN toward the player, two small green Zero fighters flanking the player on the left and right, yellow tracer bullet streaks, red explosion puffs, bright saturated colors, thick ink outlines, no text, no HUD.
```

### Intento 2 - rechazado: el jefe apuntaba hacia ARRIBA en vez de hacia abajo

`aspect_ratio: 9:16 | area: 2K | output_format: png`

```
1990s arcade cartoon style, bold caricature: chunky exaggerated proportions, saturated arcade colors, thick black ink outline, cel-shaded with hard two-tone shadows, comic-book energy, simple clean shapes, strong readable silhouette, like a 1994 arcade game promo illustration. Vertical 9:16 video game key art, top-down view of a World War II Pacific ocean battle seen from high above: deep blue sea with stylized wave highlights, a small green jungle island with a sandy beach and a tiny airstrip in the upper middle, the silver twin-boom player fighter with a red nose in the lower center flying UP toward the top of the frame, a huge green four-engine bomber boss in the upper area drawn COMPLETELY inside the frame with both wingtips fully visible and a margin of sea around it, not cropped by the edges, two small green Zero fighters flanking the player on the left and right, yellow tracer bullet streaks, red explosion puffs, bright saturated colors, thick ink outlines, no text, no HUD.
```

### Intento 3 - aceptado

`aspect_ratio: 9:16 | area: 2K | output_format: png`

```
1990s arcade cartoon style, bold caricature: chunky exaggerated proportions, saturated arcade colors, thick black ink outline, cel-shaded with hard two-tone shadows, comic-book energy, simple clean shapes, strong readable silhouette, like a 1994 arcade game promo illustration. Vertical 9:16 video game key art seen from DIRECTLY ABOVE, the whole frame a straight-down bird's-eye view with no horizon and no sky: deep blue sea with stylized wave highlights, a small round green jungle island seen from directly above in the upper middle (a circular island with a sandy beach ring and a tiny airstrip), the silver twin-boom player fighter with a red nose in the lower center pointing UP toward the top of the frame, a huge green four-engine bomber boss in the upper area pointing DOWN at the player with its four propeller discs at the bottom of the bomber and its twin tail booms at the very top of the frame, both of the boss's wingtips fully visible and not cropped by the frame edges, two small green Zero fighters flanking the player on the left and right pointing DOWN, yellow tracer bullet streaks, red explosion puffs, bright saturated colors, thick ink outlines, no text, no HUD.
```

---

## B-jugador.png

**Intentos: 3 (el ultimo genero 2 candidatos en una llamada; se eligio el 1)**

### Intento 1 - rechazado: salio render 3D suave, no pixel art

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
dense 32-bit pixel art sprite in the style of a late-1990s arcade shooter (Sega Saturn era): high pixel density, meticulous one-pixel detailing on panel lines, rivets, canopy frames and wing ribs, rich dithered palette with a full value range, crisp hard pixel edges with no anti-aliasing, subtle ordered dithering, strong readable silhouette. Sprite: twin-boom silver P-38 Lightning fighter, strict top-down orthographic view seen from directly above (bird's-eye, no perspective, no side view), nose pointing straight UP toward the top of the frame, both wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, twin engine nacelles on the two rear booms, propellers rendered as flat spinning black discs seen from above, silver-grey metal shading with a bold red nose cone, red wing stripes, deep blue canopy and blue wing tips. Single aircraft centered on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

### Intento 2 - rechazado: salio MONOFUSELAJE (no era un P-38 de doble fuselaje)

El prompt nombraba la doble fuselaje pero no la describia: el modelo genero un avion de un solo fuselaje con las alas pegadas al cuerpo.

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Sprite drawn on a 96x96 pixel grid: a twin-boom silver P-38 Lightning fighter, strict top-down orthographic view seen from directly above (bird's-eye, no perspective, no side view), nose pointing straight UP toward the top of the frame, both wings fully visible spread wide and perfectly symmetric left and right, every wingtip completely inside the frame with a clear margin of empty background on all four sides, twin engine nacelles on the two rear booms, propellers as flat spinning pixel discs seen from above, silver-grey metal shading in flat dithered tones, bold red nose cone, red wing stripes, deep blue canopy, blue wingtips. Single aircraft centred on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

### Intento 3 - ACEPTADO: doble fuselaje real, con hueco entre los booms

Cambio clave: se describio la FORMA de forma explicita (pod central, dos botalones paralelos separados, plano de cola que los une, hueco vacio entre ellos) y se paso como imagen de referencia la captura ampliada del jugador actual del juego (PF[3], `sprites.js:95`), que si es un P-38 de doble fuselaje.

`aspect_ratio: 1:1 | area: 2K | output_format: png | n: 2 | reference_images: [captura PF[3]]`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Sprite drawn on a 96x96 pixel grid. Picture 1 is the reference for the aircraft silhouette and proportions: reproduce exactly that twin-boom P-38 Lightning shape, seen from DIRECTLY ABOVE, camera perpendicular to the ground, no perspective, no side view. ORIENTATION IS IMPORTANT: the red nose points straight UP toward the top edge of the frame and the twin tail booms with their tail fins sit at the BOTTOM edge. THE SHAPE MUST BE A TWIN-BOOM P-38, NOT A SINGLE FUSELAGE: a small central cockpit pod between the wings; two long separate parallel tail booms, each starting at an engine nacelle on the wing and running backwards; the two booms joined at the very rear by one single horizontal tail plane with a vertical fin at the end of each boom; empty visible background between the two booms behind the cockpit pod. Both wings fully visible, spread wide and perfectly symmetric left and right, every wingtip completely inside the frame with a clear margin of empty background on all four sides, propellers as flat spinning pixel discs seen from above, silver-grey metal shading in flat dithered tones, bold red nose cone, red wing stripes, deep blue canopy and blue wingtips. Single aircraft centred on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

Verificacion con `describe_images` (los dos candidatos):

```
Candidato 1: (1) la nariz (punta roja del pod central) apunta ARRIBA. (2) dos botalones largos y paralelos hacia atras con un hueco de fondo claramente visible entre ellos detras de la cabina central. (3) los dos botalones se unen en su extremo trasero por un unico plano de cola horizontal, cada uno con su aleta vertical. (4) pixel art 2D con cuadricula visible y contornos oscuros duros (con dithering en los bordes).
Candidato 2: (1) nariz ARRIBA. (2) dos botalones paralelos separados con hueco visible. (3) unidos por un plano de cola con aleta vertical en cada botalon. (4) pixel art 2D con dithering.
```

Se guardo el **candidato 1** (el 2 tambien era de doble fuselaje, pero con las helices como barras verticales y las patillas de cola atravesando el plano de cola).

---

## B-caza.png

**Intentos: 3**

### Intento 1 - rechazado: salio render 3D suave, no pixel art

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
dense 32-bit pixel art sprite in the style of a late-1990s arcade shooter (Sega Saturn era): high pixel density, meticulous one-pixel detailing on panel lines, rivets, canopy frames and wing ribs, rich dithered palette with a full value range, crisp hard pixel edges with no anti-aliasing, subtle ordered dithering, strong readable silhouette. Sprite: single-engine green Japanese Zero fighter, strict top-down orthographic view seen from directly above (bird's-eye, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, both wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, single propeller rendered as a flat spinning black disc seen from above, dark green camo wings, bright green fuselage, yellow leading edges, red roundel on each wing. Single aircraft centered on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

### Intento 2 - rechazado: la nariz apuntaba hacia ARRIBA

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Sprite drawn on a 96x96 pixel grid: a single-engine green Japanese Zero fighter, strict top-down orthographic view seen from directly above (bird's-eye, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, both wings fully visible spread wide and perfectly symmetric left and right, every wingtip completely inside the frame with a clear margin of empty background on all four sides, single propeller as a flat spinning pixel disc seen from above, dark green camo wings in flat dithered tones, bright green fuselage, yellow leading edges, red roundel on each wing. Single aircraft centred on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

### Intento 3 - aceptado

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Sprite drawn on a 96x96 pixel grid: a single-engine green Japanese Zero fighter seen from DIRECTLY ABOVE, camera perpendicular to the ground, no perspective, no side view. ORIENTATION IS IMPORTANT: the propeller disc and its spinner sit at the BOTTOM edge of the frame and the horizontal tail stabiliser with the thin vertical tail fin sit at the TOP edge, so the nose points straight DOWN toward the bottom of the image. Both wings fully visible, spread wide and perfectly symmetric left and right, every wingtip completely inside the frame with a clear margin of empty background on all four sides, dark green camo wings in flat dithered tones, bright green fuselage, yellow leading edges, red roundel on each wing. Single aircraft centred on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

---

## B-jefe.png

**Intentos: 3**

### Intento 1 - rechazado: salio render 3D suave, no pixel art

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
dense 32-bit pixel art sprite in the style of a late-1990s arcade shooter (Sega Saturn era): high pixel density, meticulous one-pixel detailing on panel lines, rivets, canopy frames and wing ribs, rich dithered palette with a full value range, crisp hard pixel edges with no anti-aliasing, subtle ordered dithering, strong readable silhouette. Boss sprite: gigantic four-engine green heavy bomber, strict top-down orthographic view seen from directly above (bird's-eye, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, four propellers as flat spinning discs seen from above, both enormous wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, twin tail booms, dark military green with a heavy bomb belly and dense riveted panel detail. Single aircraft centered on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

### Intento 2 - rechazado: la nariz apuntaba hacia ARRIBA

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Boss sprite drawn on a 128x128 pixel grid: a gigantic four-engine green heavy bomber, strict top-down orthographic view seen from directly above (bird's-eye, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, four propellers as flat spinning pixel discs seen from above, both enormous wings fully visible spread wide and perfectly symmetric left and right, the whole aircraft completely inside the frame with a generous margin of empty background on every side and no wingtip touching or crossing the frame edges, twin tail booms, dark military green with a heavy bomb belly and dense riveted panel detail. Single aircraft centred on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

### Intento 3 - aceptado

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Boss sprite drawn on a 128x128 pixel grid: a gigantic four-engine green heavy bomber seen from DIRECTLY ABOVE, camera perpendicular to the ground, no perspective, no side view. ORIENTATION IS IMPORTANT: the four propeller discs and the blunt nose sit at the BOTTOM edge of the frame and the twin tail booms with their tail fins sit at the TOP edge, so the nose points straight DOWN toward the bottom of the image. Both enormous wings fully visible, spread wide and perfectly symmetric left and right, the whole aircraft completely inside the frame with a generous margin of empty background on every side and no wingtip touching or crossing the frame edges, dark military green with a heavy bomb belly and dense riveted panel detail. Single aircraft centred on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

---

## B-retrato.png

**Intentos: 2**

### Intento 1 - rechazado: salio ilustracion suave, no pixel art

`aspect_ratio: 3:4 | area: 2K | output_format: png`

```
dense 32-bit pixel art sprite in the style of a late-1990s arcade shooter (Sega Saturn era): high pixel density, meticulous one-pixel detailing on panel lines, rivets, canopy frames and wing ribs, rich dithered palette with a full value range, crisp hard pixel edges with no anti-aliasing, subtle ordered dithering, strong readable silhouette. Portrait bust sprite of a cocky enemy ace pilot: green leather flight helmet with goggles resting on top, dark aviator sunglasses, confident smirk, square jaw, scar on the cheek, green flight jacket with fur collar, head and shoulders facing the viewer, flat solid pale grey background, dithered skin shading, bold readable pixel silhouette, no text.
```

### Intento 2 - aceptado

`aspect_ratio: 3:4 | area: 2K | output_format: png`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Portrait bust sprite on a 64x80 pixel grid of a cocky enemy ace pilot: green leather flight helmet with goggles resting on top, dark aviator sunglasses, confident smirk, square jaw, scar on the cheek, green flight jacket with fur collar, head and shoulders facing the viewer, flat solid pale grey background, dithered skin shading, bold readable pixel silhouette, no text.
```

---

## B-escena.png

**Intentos: 3**

### Intento 1 - rechazado: salio render 3D suave, no pixel art

`aspect_ratio: 9:16 | area: 2K | output_format: png`

```
dense 32-bit pixel art sprite in the style of a late-1990s arcade shooter (Sega Saturn era): high pixel density, meticulous one-pixel detailing on panel lines, rivets, canopy frames and wing ribs, rich dithered palette with a full value range, crisp hard pixel edges with no anti-aliasing, subtle ordered dithering, strong readable silhouette. Vertical 9:16 arcade game screenshot, strict top-down view over a World War II Pacific ocean: deep blue dithered sea with pixel wave highlights, a small green jungle island with a pale beach and a tiny airstrip in the upper middle, the silver twin-boom player fighter with a red nose in the lower center flying UP toward the top of the frame, a huge green four-engine bomber boss filling the upper area flying DOWN toward the player, two small green Zero fighters flanking the player on the left and right, yellow tracer streaks, red pixel explosion puffs, crisp saturated pixels, no text, no HUD.
```

### Intento 2 - rechazado: el jefe apuntaba hacia ARRIBA

`aspect_ratio: 9:16 | area: 2K | output_format: png`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Vertical 9:16 pixel art arcade game screen on a 144x256 pixel grid, strict top-down view over a World War II Pacific ocean: deep blue dithered sea with pixel wave highlights, a small green jungle island with a pale beach and a tiny airstrip in the upper middle, the silver twin-boom player fighter with a red nose in the lower center flying UP toward the top of the frame, a huge green four-engine bomber boss in the upper area drawn COMPLETELY inside the frame with both wingtips fully visible and a margin of sea around it, not cropped by the edges, two small green Zero fighters flanking the player on the left and right, yellow tracer streaks, red pixel explosion puffs, crisp saturated pixels, no text, no HUD.
```

### Intento 3 - aceptado

`aspect_ratio: 9:16 | area: 2K | output_format: png`

```
Low-resolution 32-bit era pixel art game sprite, exactly like a 1995 arcade shooter sprite blown up: visible individual square pixels on a coarse grid, chunky aliased edges, hard near-black 1-bit outlines, no anti-aliasing, no smooth gradients, no 3D rendering, no photorealism, flat blocks of colour with hand-placed ordered dithering, a tight limited palette of about 16 colours, pixel clusters forming panel lines, rivets and canopy frames, chunky readable silhouette. Vertical 9:16 pixel art arcade game screen on a 144x256 pixel grid, seen from DIRECTLY ABOVE, the whole frame a straight-down bird's-eye view with no horizon and no sky: deep blue dithered sea with pixel wave highlights, a small round green jungle island seen from directly above in the upper middle (a circular island with a pale beach ring and a tiny airstrip), the silver twin-boom player fighter with a red nose in the lower center pointing UP toward the top of the frame, a huge green four-engine bomber boss in the upper area pointing DOWN at the player with its four propeller discs at the bottom of the bomber and its twin tail booms at the very top of the frame, both of the boss's wingtips fully visible and not cropped by the frame edges, two small green Zero fighters flanking the player on the left and right pointing DOWN, yellow tracer streaks, red pixel explosion puffs, crisp saturated pixels, no text, no HUD.
```

---

## C-jugador.png

**Intentos: 1**

### Intento 1 - aceptado

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
painted pre-rendered 3D sprite in the style of a 1990s arcade game: soft airbrushed gouache-like painted textures, metallic surfaces with specular highlights and cool blue ocean reflections, smooth volumetric shading, subtle rim light, detailed rivets, panel lines and weathering, realistic proportions but stylised and heroic, clean painted concept-art quality. Sprite: twin-boom silver P-38 Lightning fighter, strict top-down orthographic view seen from directly above (bird's-eye, camera perpendicular to the ground, no perspective, no side view), nose pointing straight UP toward the top of the frame, both wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, twin engine nacelles on the two rear booms, propellers as flat translucent spinning discs seen from above, polished aluminium metal with bright specular highlights, bold red nose cone, red wing stripes, deep blue tinted canopy glass, blue wing tips. Single aircraft centered on a flat solid pale sky-blue background, no scenery, no ground shadow, no text.
```

---

## C-caza.png

**Intentos: 1**

### Intento 1 - aceptado

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
painted pre-rendered 3D sprite in the style of a 1990s arcade game: soft airbrushed gouache-like painted textures, metallic surfaces with specular highlights and cool blue ocean reflections, smooth volumetric shading, subtle rim light, detailed rivets, panel lines and weathering, realistic proportions but stylised and heroic, clean painted concept-art quality. Sprite: single-engine green Japanese Zero fighter, strict top-down orthographic view seen from directly above (bird's-eye, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, both wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, single propeller as a flat translucent spinning disc seen from above, dark green camouflage with soft painted blending, yellow leading edges, red roundel on each wing. Single aircraft centered on a flat solid pale sky-blue background, no scenery, no ground shadow, no text.
```

---

## C-jefe.png

**Intentos: 2**

### Intento 1 - rechazado: las alas del jefe quedaban recortadas por el borde del encuadre

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
painted pre-rendered 3D sprite in the style of a 1990s arcade game: soft airbrushed gouache-like painted textures, metallic surfaces with specular highlights and cool blue ocean reflections, smooth volumetric shading, subtle rim light, detailed rivets, panel lines and weathering, realistic proportions but stylised and heroic, clean painted concept-art quality. Boss sprite: gigantic four-engine green heavy bomber, strict top-down orthographic view seen from directly above (bird's-eye, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, four propellers as flat translucent spinning discs seen from above, both enormous wings fully visible spread wide and perfectly symmetric left and right with every wing tip inside the frame, twin tail booms, dark military green metal with weathered panel detail and a heavy bomb belly. Single aircraft centered on a flat solid pale sky-blue background, no scenery, no ground shadow, no text.
```

### Intento 2 - aceptado

`aspect_ratio: 1:1 | area: 2K | output_format: png`

```
painted pre-rendered 3D sprite in the style of a 1990s arcade game: soft airbrushed gouache-like painted textures, metallic surfaces with specular highlights and cool blue ocean reflections, smooth volumetric shading, subtle rim light, detailed rivets, panel lines and weathering, realistic proportions but stylised and heroic, clean painted concept-art quality. Boss sprite: a gigantic four-engine green heavy bomber, strict top-down orthographic view seen from directly above (bird's-eye, camera perpendicular to the ground, no perspective, no side view), nose pointing straight DOWN toward the bottom of the frame, four propellers as flat translucent spinning discs seen from above, both enormous wings fully visible spread wide and perfectly symmetric left and right, the whole aircraft completely inside the frame with a generous margin of empty background on every side and no wingtip touching or crossing the frame edges, twin tail booms, dark military green metal with weathered panel detail and a heavy bomb belly. Single aircraft centered on a flat solid pale sky-blue background, no scenery, no ground shadow, no text.
```

---

## C-retrato.png

**Intentos: 1**

### Intento 1 - aceptado

`aspect_ratio: 3:4 | area: 2K | output_format: png`

```
painted pre-rendered 3D sprite in the style of a 1990s arcade game: soft airbrushed gouache-like painted textures, metallic surfaces with specular highlights and cool blue ocean reflections, smooth volumetric shading, subtle rim light, detailed rivets, panel lines and weathering, realistic proportions but stylised and heroic, clean painted concept-art quality. Portrait bust of a cocky enemy ace pilot: green leather flight helmet with goggles resting on top, dark aviator sunglasses, defiant confident smirk, square jaw, scar on the cheek, green flight jacket with a fur collar, head and shoulders facing the viewer, painted with soft brushwork and a dramatic warm key light, flat solid pale sky-blue background, no text.
```

---

## C-escena.png

**Intentos: 2**

### Intento 1 - rechazado: el jefe aparecia recortado por el borde superior

`aspect_ratio: 9:16 | area: 2K | output_format: png`

```
painted pre-rendered 3D sprite in the style of a 1990s arcade game: soft airbrushed gouache-like painted textures, metallic surfaces with specular highlights and cool blue ocean reflections, smooth volumetric shading, subtle rim light, detailed rivets, panel lines and weathering, realistic proportions but stylised and heroic, clean painted concept-art quality. Vertical 9:16 arcade game key art, strict top-down view over a World War II Pacific ocean: deep blue painted sea with soft specular wave highlights, a small green jungle island with pale sand and a tiny airstrip in the upper middle, the silver twin-boom player fighter with a red nose in the lower center flying UP toward the top of the frame, a huge green four-engine bomber boss filling the upper area flying DOWN toward the player, two small green Zero fighters flanking the player on the left and right, yellow tracer streaks, red explosion puffs, cinematic painted lighting, no text, no HUD.
```

### Intento 2 - aceptado

`aspect_ratio: 9:16 | area: 2K | output_format: png`

```
painted pre-rendered 3D sprite in the style of a 1990s arcade game: soft airbrushed gouache-like painted textures, metallic surfaces with specular highlights and cool blue ocean reflections, smooth volumetric shading, subtle rim light, detailed rivets, panel lines and weathering, realistic proportions but stylised and heroic, clean painted concept-art quality. Vertical 9:16 arcade game key art, strict top-down view over a World War II Pacific ocean: deep blue painted sea with soft specular wave highlights, a small green jungle island with pale sand and a tiny airstrip in the upper middle, the silver twin-boom player fighter with a red nose in the lower center flying UP toward the top of the frame, a huge green four-engine bomber boss in the upper area drawn COMPLETELY inside the frame with both wingtips fully visible and a margin of sea around it, not cropped by the edges, two small green Zero fighters flanking the player on the left and right, yellow tracer streaks, red explosion puffs, cinematic painted lighting, no text, no HUD.
```

---

---

## Escenario B (mar, islas, nubes) y piezas B robustas - segunda prueba

Rutas: los originales 2K/1K viven en `docs/img/concepto/originales/` (ignorada por git); en `docs/img/concepto/` quedan las copias reducidas a 512 px de lado mayor en WebP (`B-*.webp`), que son las que lee `tools/estiloB.mjs`. Los sprites 4x ya procesados salen en `docs/img/estiloB/`.

### B-caza2-*.png / B-caza3-*.png / B-caza4-*.png (ZERO mas robusto)

Intentos: 1 (B-caza2, sin referencia, `n: 2`), 2 (B-caza3, con el sprite viejo del juego como referencia, `n: 2`), 3 (B-caza4, misma referencia, prompt mas extremo, `n: 2`). Prompt del intento 2 y 3 (el 3 agrega *EXTREMELY FAT AND STUBBY* y *covers nearly ALL the area that picture 1 covers*):

```
Low-resolution 32-bit era pixel art game sprite ... (mismo prefijo de estilo B) ... Picture 1 is the reference for the aircraft outline and orientation. Draw a top-down Zero fighter with the SAME outline and orientation as picture 1 (nose pointing straight DOWN, propeller disc at the bottom edge, tail stabiliser at the top edge, same wingspan) but EXTREMELY FAT AND STUBBY, like a chubby toy: the fuselage is a very wide fat oval, the wings are short and extremely broad with a chord so huge that they almost touch the tail, the wing roots merge into the fuselage with no gap, the tail is a small compact block, there is almost no empty background inside the outline of picture 1, so the aircraft covers nearly ALL the area that picture 1 covers and never extends outside it. Bright green fuselage, dark green camo wings in flat dithered tones, thick yellow leading edges, one big red roundel on each wing. Single aircraft centred on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

`aspect_ratio: 1:1 | area: 2K | output_format: png | n: 2 | reference_images: [viejo-zero.png]`

### B-jefe2-*.png / B-jefe3-*.png / B-jefe4-*.png (jefe mas masivo y contrastado)

Mismos tres intentos que el ZERO, con `reference_images: [viejo-jefe.png]`. Prompt del intento 3:

```
Low-resolution 32-bit era pixel art game sprite ... Picture 1 is the reference for the bomber outline and orientation. Draw a top-down four-engine heavy bomber with EXACTLY the same outline and orientation as picture 1 (nose pointing straight DOWN, four propeller discs at the bottom edge, twin tail booms at the top edge, exactly the same wingspan, the wing tips and the tail must NOT extend beyond the wing tips and tail of picture 1) but MUCH THICKER INSIDE THAT OUTLINE: a very wide fat fuselage, wings with a much bigger chord that fill the empty background between the fuselage and the wings, four big engine nacelles with large propeller discs, no thin parts and no empty background gaps inside the outline, so the bomber covers nearly ALL the area that picture 1 covers while staying inside the outline of picture 1. COLOURS ARE IMPORTANT: light saturated lime green and bright emerald green body (NOT dark green, NOT olive), bright yellow leading edges, yellow engine cowl rings and small yellow lights, red and orange details on the engine nacelles and a red-orange cockpit canopy, a very thick dark near-black outline around the whole silhouette so it stands out against a blue ocean. Single aircraft centred on a flat solid pale grey background, no scenery, no ground shadow, no text.
```

### B-mar.png, B-selva.png, B-arena.png (tiles)

`aspect_ratio: 1:1 | area: 1K | output_format: png`. Prompt del mar (selva y arena analogos, cambiando la descripcion del material):

```
Low-resolution 32-bit era pixel art seamless tileable texture, exactly like a 1995 arcade shooter background blown up: visible individual square pixels on a coarse grid, hard aliased edges, no anti-aliasing, no smooth gradients, no 3D rendering, flat blocks of colour with ordered dithering, a limited palette of about 12 colours. Texture on a 64x64 pixel grid: open deep blue ocean sea surface seen from DIRECTLY ABOVE (bird's-eye, camera perpendicular to the water, no horizon, no sky, no perspective), stylized pixel wave crests in lighter turquoise, mid blue swells and darker navy depth patches, evenly distributed with no single focal point, the texture must repeat seamlessly in both directions with no visible border or seam. No islands, no boats, no foam lines at the edges, no text.
```

La repetibilidad se refuerza por codigo en `tools/estiloB.mjs` (`hacerTileable`: copia desplazada media baldosa + mezcla de bordes) y se comprueba con el mosaico 3x3 de la hoja.

### B-nube-*.png (3 nubes)

`aspect_ratio: 1:1 | area: 1K | output_format: png | n: 3`, prompt de una sola nube cenital blanca con sombreado dithered gris azulado sobre fondo gris plano; el fondo se elimina por flood fill y se recorta al contenido. Las 5 nubes del juego (`scenery.js` `CLD`) se reparten esas 3.
