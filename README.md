# Solsticio: El Tejedor de Cielos

> *Doblega el sol, cabalga el viento, invoca la tormenta y despierta el horizonte.*

![Pantalla de título de Solsticio: El Tejedor de Cielos](docs/capturas/01-titulo-archipielago.jpg)

**Solsticio: El Tejedor de Cielos** es una aventura 3D original en navegador construida sobre el motor **Mundos 3D** (`Three.js 0.187.0` empaquetado sin dependencias CDN). Encarnas a **Lira**, portadora del *Astrolabio Vivo*, capaz de alterar en tiempo real el ángulo del sol y la luna, desatar tormentas con rayos reales, levantar vendavales oceánicos y despertar los cuatro horizontes de un archipiélago suspendido en el mar antes de enfrentarte al coloso celeste **Aurelión, el Leviatán del Eclipse**.

---

## Galería

| Vuelo en Ala-Vela | Navegación en Esquife Solar |
| :---: | :---: |
| ![Vuelo en Ala-Vela](docs/capturas/02-vuelo-ala-vela.jpg) | ![Esquife Solar en el océano FFT](docs/capturas/03-esquife-oceano.jpg) |
| Planeo térmico con seda solar iridiscente sobre el archipiélago y la fauna salvaje | Catamarán ceremonial surcando oleaje FFT real hacia el Islote de los Vientos |

| Valle de los Espejos Solares | Cala de la Cascada Espejo (Noche) |
| :---: | :---: |
| ![Heliostatos solares alineados](docs/capturas/04-santuario-solar.jpg) | ![Cala nocturna con puentes lunares y eco](docs/capturas/05-cala-noche-lunar.jpg) |
| Tres heliostatos giratorios proyectan haces volumétricos hacia el Pilar del Alba | Puentes lunares bioluminiscentes, Ciervo de Luz y pulso de Sonar nocturno |

| Caldera del Relámpago | El Umbral de las Islas Flotantes |
| :---: | :---: |
| ![Tormenta y pararrayos en la caldera](docs/capturas/06-caldera-tormenta.jpg) | ![Arena celestial y Aurelión](docs/capturas/07-islas-flotantes-coloso.jpg) |
| Tormenta viva (`AllWeatherJS`), lluvia física y relámpagos capturables en basalto | Batalla en tres fases contra Aurelión sobre un mar de nubes doradas |

---

## Mecánicas principales

- **Alquimia Climática y Horaria en Tiempo Real:**
  - Mueve el sol y la luna con el **reloj solar** en pantalla o las teclas `T`/`G` (`X`/`Z`).
  - Cambia instantáneamente entre las 4 afinaciones del **Astrolabio Vivo** (`1`–`4`): **Sol**, **Viento**, **Tormenta** y **Eco**.
  - El clima altera físicamente el mundo: el **mar oceánico FFT** (`Ultra Water`) encrespa sus olas con el viento, la **tormenta** (`AllWeatherJS`) precipita lluvia real y rayos capturables, y la lluvia **enfría los puentes de basalto** sobre la lava de la caldera.
- **Vuelo en Ala-Vela & Navegación Oceánica:**
  - Doble toque en `Espacio` para desplegar el **Ala-Vela** con shader iridiscente, aprovechar columnas térmicas ascendentes y atravesar **Anillos de Viento** que impulsan el vuelo.
  - Pulsa `B` para invocar o desembarcar del **Esquife Solar**, un catamarán de cedro y latón con vela reactiva al viento y estela de espuma.
- **Cuatro Santuarios Elementales (Mapa 1 — *El Archipiélago del Solsticio*, 512 × 512 m):**
  1. **Valle de los Espejos Solares (Alba):** alinea 3 heliostatos en cadena durante la hora dorada para encender el pilar.
  2. **Cala de la Cascada Espejo (Marea):** bajo la luna aparecen 2 **puentes lunares bioluminiscentes** transitables y el **Ciervo de Luz**; despierta los 3 **Resonadores de Eco** con el Sonar (`Q` / `4`).
  3. **Islote de los Vientos (Céfiro):** rompe el sello del molino con Pulso de Viento y cruza los 5 anillos aéreos.
  4. **Caldera del Relámpago (Tempestad):** invoca la tormenta para enfriar la lava, captura rayos en los 3 **Pararrayos Antiguos** y destruye los 3 monolitos de plaga.
- **12 Fragmentos de Estrella:** cada 3 fragmentos mejoran permanentemente la velocidad de planeo, la sustentación térmica, el alcance del Sonar y la luminiscencia de la bufanda de Lira.
- **Mapa 2 — *El Umbral de las Islas Flotantes* y Jefe Final «Aurelión»:**
  - Al despertar los cuatro santuarios se abre el **Portal del Solsticio** en la Cumbre del Astrolabio.
  - Enfrentamiento en **3 fases** contra Aurelión (serpiente-manta celestial articulada de 18 segmentos y aletas iridiscentes sobre un mar animado de nubes doradas): fractura el escudo con **Prismas Solares**, destruye sus **4 Núcleos Dorsales** con relámpagos capturados y asciende por la hélice de anillos para purificarlo en un amanecer dorado.
- **Modo Foto Cinematográfico (`P`), Carta Ilustrada (`N`) con viaje rápido, Audio Web Audio generativo, Calidad Gráfica configurable y Controles Táctiles (`?tactil=1`).**

---

## Controles

| Tecla / Acción | Función |
| :--- | :--- |
| `W A S D` / Flechas | Moverse / gobernar el Esquife Solar |
| `Shift` | Correr / picar para ganar velocidad en planeo |
| `Espacio` | Saltar · 2.º toque en el aire despliega el **Ala-Vela** |
| `1` `2` `3` `4` | Afinación elemental: **Sol · Viento · Tormenta · Eco** |
| `Clic izquierdo` | Pulso elemental / Lanza de Rayo capturado |
| `Q` | Onda de **Eco Sonar** (110 m, dobla la hierba a su paso) |
| `T` / `G` (`X` / `Z`) | Adelantar / atrasar el sol y la luna |
| `B` | Invocar / desmontar el **Esquife Solar** |
| `E` | Interactuar (girar heliostatos, prismas, portal) |
| `N` | Abrir la **Carta de los Horizontes** (viaje rápido) |
| `P` | **Modo Foto Cinematográfico** (descarga JPEG) |
| `V` | Alternar cámara 3.ª / 1.ª persona |
| `M` | Silenciar / activar el audio |
| `Esc` | Pausa / controles / calidad gráfica |

---

## Cómo ejecutarlo localmente

```bash
npm install
npm run dev
```

Abre en tu navegador:
- **Juego:** `http://localhost:3000/`
- **Editor de mundos (Motor Mundos 3D):** `http://localhost:3000/editor.html?blueprint=mundos/archipielago-solsticio.blueprint.json`
- **Visor 3D:** `http://localhost:3000/visor.html`

### Scripts disponibles

```bash
npm run build      # Verifica sintaxis del servidor (node --check server.js)
npm test           # Ejecuta la batería de pruebas unitarias (estado y Blueprints)
npm run empaquetar # Empaqueta la web autónoma (sin CDN) en _site/
```

---

## Estructura del proyecto

```text
solsticio-tejedor-de-cielos/
├── index.html                           # Entrada principal del juego
├── editor.html / visor.html             # Herramientas del motor Mundos 3D
├── css/solsticio.css                    # Estética minimalista de prestigio (HUD, Título, Foto, Mapa)
├── juego/
│   ├── estado.js                        # Lógica pura, solver de heliostatos, 3 fases del jefe, guardado
│   ├── pbr-procedural.js                # Texturas PBR 512×512 procedurales (latón, lino, seda, mármol, obsidiana…)
│   ├── shaders.js                       # GLSL propio: Ala-Vela, haces, térmicas, puentes lunares, sonar, mar de nubes
│   ├── clima-alquimia.js                # Puente en tiempo real hacia sol, luna, oleaje FFT y tormenta AllWeatherJS
│   ├── protagonista.js                  # Lira articulada, Astrolabio Vivo, Ala-Vela y cámara
│   ├── esquife.js                       # Catamarán Esquife Solar con física de viento y oleaje
│   ├── vfx.js                           # Pool de partículas, 1 PointLight fija, rayos 3D y sonar
│   ├── audio.js                         # Audio procedural Web Audio + MusicaGenerativa
│   ├── mapa1-archipielago.js            # 4 santuarios, 12 fragmentos, Ciervo de Luz, puentes dinámicos y portal
│   ├── mapa2-coloso.js                  # Mar de nubes doradas y batalla contra Aurelión
│   ├── hud.js / mapa-pergamino.js       # HUD, brújula, reloj solar, Modo Foto y carta ilustrada
│   ├── tactil.js / calidad.js           # Controles táctiles y niveles gráficos (Auto/Baja/Media/Alta)
│   └── orquestador.js / main.js         # Bucle principal y transición limpia entre mapas
├── mundos/
│   ├── archipielago-solsticio.blueprint.json
│   └── umbral-islas-flotantes.blueprint.json
├── test/                                # Pruebas unitarias (node --test)
├── js/ assets/ glb/                     # Motor Mundos 3D y bibliotecas vendored
├── tools/empaquetar.mjs                 # Empaquetador esbuild → _site/ (sin CDN)
└── docs/capturas/                       # Capturas reales verificadas en Chromium
```

---

## Créditos y licencias

Distribuido bajo licencia **MIT** (ver [`LICENSE`](LICENSE)).

Motor y bibliotecas de terceros integradas:
- **Mundos 3D** (`narcimarquez-eng/Mundos-2.0`)
- **Three.js** (MIT)
- **AllWeatherJS** (MIT, Max Liebscher)
- **Ultra Water** (MIT)
- **WateryJS** (MIT)
- **WeedsJS** (MIT)
- **GeoloJS** (MIT)
- **KonstruktJS** (MIT)
- **animaJS** (MIT, © 2026 maxliebscher)
- **@dgreenheck/ez-tree** (MIT)
- **Poly Haven PBR & modelos CC0** (`CC0`)
