// Interfaz minimalista de estudio para «Solsticio: El Tejedor de Cielos».
// · Pantalla de título sobre el mundo 3D en vivo (sin modales pesados)
// · Brújula horizontal superior + reloj solar en vivo + dial radial del Astrolabio
// · Anuncios poéticos de región/santuario + barra de Aurelión en Mapa 2
// · Modo Foto Cinematográfico (P) con controles de hora, clima, FOV y descarga JPEG
// · Menú de pausa con calidad gráfica y controles
import { OPCIONES, NIVELES } from './calidad.js';
import { contarSantuarios, TOTAL_FRAGMENTOS } from './estado.js';

export class HudSolsticio {
  constructor(contenedor, cb) {
    this.cb = cb || {};
    this.enTitulo = true;
    this.enPausa = false;
    this.enFoto = false;
    this.hudOculto = false;
    this._tAviso = 0;
    this._tBanner = 0;

    this.raiz = document.createElement('div');
    this.raiz.className = 'sol-hud-root';
    this.raiz.innerHTML = `
      <!-- Pantalla de título cinematográfica -->
      <section class="sol-titulo" id="solTitulo">
        <div class="sol-titulo-emblema">✦</div>
        <h1>SOLSTICIO</h1>
        <p class="sol-sub">EL TEJEDOR DE CIELOS</p>
        <p class="sol-lema">Doblega el sol, cabalga el viento, invoca la tormenta y despierta el horizonte.</p>
        <div class="sol-titulo-acciones">
          <button class="sol-btn primary" id="solBtnJugar">COMENZAR</button>
          <button class="sol-btn ghost" id="solBtnContinuar" style="display:none">CONTINUAR</button>
          <button class="sol-btn ghost" id="solBtnControles">CONTROLES</button>
        </div>
        <div class="sol-titulo-pie">
          <a href="editor.html" target="_blank" rel="noopener">Abrir Editor de Mundos</a>
          <span>·</span>
          <a href="visor.html" target="_blank" rel="noopener">Visor 3D</a>
        </div>
      </section>

      <!-- HUD en partida -->
      <section class="sol-hud" id="solHud" style="display:none">
        <!-- Brújula superior -->
        <div class="sol-brujula-wrap">
          <div class="sol-brujula" id="solBrujula"></div>
        </div>

        <!-- Botones rápidos arriba derecha -->
        <div class="sol-top-right">
          <div class="sol-contadores">
            <span title="Santuarios despiertos">◈ <b id="solSantuarios">0</b>/4</span>
            <span title="Fragmentos de Estrella">✦ <b id="solFragmentos">0</b>/${TOTAL_FRAGMENTOS}</span>
          </div>
          <button class="sol-chip" id="solBtnMapa" title="Carta (N)">🗺</button>
          <button class="sol-chip" id="solBtnFoto" title="Modo Foto (P)">📷</button>
          <button class="sol-chip" id="solBtnMute" title="Audio (M)">♪</button>
          <button class="sol-chip" id="solBtnPausa" title="Menú (Esc)">☰</button>
        </div>

        <!-- Reloj solar interactivo arriba izquierda -->
        <div class="sol-reloj-wrap">
          <div class="sol-reloj-label">
            <span id="solIconoHora">☀</span>
            <b id="solTextoHora">16:12</b>
          </div>
          <input type="range" id="solSliderHora" min="0" max="23.95" step="0.05" value="16.2" title="Desliza para mover el sol y la luna (o teclas T / G)" />
          <div class="sol-reloj-hint" id="solHintClima">Hora Dorada</div>
        </div>

        <!-- Barra del Coloso (solo Mapa 2) -->
        <div class="sol-jefe-wrap" id="solJefeWrap" style="display:none">
          <div class="sol-jefe-nom">AURELIÓN · <span id="solJefeFase">FASE I — ECLIPSE</span></div>
          <div class="sol-jefe-bar"><div class="sol-jefe-fill" id="solJefeFill"></div></div>
        </div>

        <!-- Banner poético de región / santuario -->
        <div class="sol-banner" id="solBanner">
          <h2 id="solBannerTit"></h2>
          <p id="solBannerSub"></p>
        </div>

        <!-- Prompt de interacción -->
        <div class="sol-prompt" id="solPrompt" style="display:none"></div>

        <!-- Aviso suave inferior -->
        <div class="sol-aviso" id="solAviso"></div>

        <!-- Dial elemental del Astrolabio abajo izquierda -->
        <div class="sol-astrolabio" id="solAstro">
          <button data-afin="sol" class="activo" title="Sol (1)"><b>1</b><span>☀</span><small>Sol</small></button>
          <button data-afin="viento" title="Viento (2)"><b>2</b><span>༄</span><small>Viento</small></button>
          <button data-afin="tormenta" title="Tormenta (3)"><b>3</b><span>⚡</span><small>Tormenta</small></button>
          <button data-afin="eco" title="Eco / Sonar (4)"><b>4</b><span>◎</span><small>Eco</small></button>
        </div>

        <!-- Indicador de modo de desplazamiento -->
        <div class="sol-modo" id="solModo"></div>

        <!-- Leyenda compacta abajo derecha -->
        <div class="sol-leyenda">
          <span><kbd>WASD</kbd> Mover</span>
          <span><kbd>Espacio</kbd> Ala-Vela</span>
          <span><kbd>Clic</kbd> Pulsar</span>
          <span><kbd>B</kbd> Esquife</span>
          <span><kbd>T/G</kbd> Sol</span>
        </div>
      </section>

      <!-- Modo Foto Cinematográfico (P) -->
      <section class="sol-foto" id="solFoto" style="display:none">
        <div class="sol-foto-panel">
          <h3>Modo Foto Cinematográfico</h3>
          <label>Hora del día <input type="range" id="fotoHora" min="0" max="23.9" step="0.05" value="16.2"></label>
          <label>FOV <input type="range" id="fotoFov" min="28" max="90" step="1" value="60"></label>
          <div class="sol-foto-btns">
            <button class="sol-btn ghost" id="fotoClimaSol">Despejado</button>
            <button class="sol-btn ghost" id="fotoClimaTormenta">Tormenta</button>
          </div>
          <div class="sol-foto-btns">
            <button class="sol-btn primary" id="fotoGuardar">Guardar JPEG</button>
            <button class="sol-btn ghost" id="fotoOcultar">Ocultar panel</button>
            <button class="sol-btn ghost" id="fotoSalir">Salir (P)</button>
          </div>
        </div>
      </section>

      <!-- Modal Pausa / Controles -->
      <section class="sol-modal" id="solPausa" style="display:none">
        <div class="sol-modal-card">
          <h3>Solsticio</h3>
          <div class="sol-calidad-row">
            <span>Calidad gráfica:</span>
            <select id="solSelectCalidad">
              ${OPCIONES.map(k => `<option value="${k}">${k === 'auto' ? 'Automática' : NIVELES[k].nombre}</option>`).join('')}
            </select>
          </div>
          <div class="sol-ctrl-grid">
            <div><kbd>W A S D</kbd><span>Desplazarse / Navegar</span></div>
            <div><kbd>Shift</kbd><span>Correr / Picar en vuelo</span></div>
            <div><kbd>Espacio</kbd><span>Saltar · 2.º toque despliega Ala-Vela</span></div>
            <div><kbd>1 2 3 4</kbd><span>Sol · Viento · Tormenta · Eco</span></div>
            <div><kbd>Clic Izq.</kbd><span>Pulso elemental / Rayo capturado</span></div>
            <div><kbd>Q</kbd><span>Onda de Eco Sonar (110 m)</span></div>
            <div><kbd>T / G</kbd><span>Adelantar / atrasar el sol y la luna</span></div>
            <div><kbd>B</kbd><span>Invocar / desmontar Esquife Solar</span></div>
            <div><kbd>E</kbd><span>Interactuar / Girar heliostato</span></div>
            <div><kbd>N</kbd><span>Carta del Archipiélago (viaje rápido)</span></div>
            <div><kbd>P</kbd><span>Modo Foto Cinematográfico</span></div>
            <div><kbd>V</kbd><span>1.ª / 3.ª persona</span></div>
          </div>
          <div class="sol-titulo-acciones">
            <button class="sol-btn primary" id="solBtnReanudar">REANUDAR</button>
            <button class="sol-btn ghost" id="solBtnReiniciar">Nueva travesía</button>
          </div>
        </div>
      </section>

      <!-- Cortina de transición entre mapas -->
      <div class="sol-cortina" id="solCortina">
        <div class="sol-cortina-txt" id="solCortinaTxt">Viajando al Umbral…</div>
      </div>

      <!-- Pantalla de Victoria -->
      <section class="sol-modal" id="solVictoria" style="display:none">
        <div class="sol-modal-card sol-victoria-card">
          <div class="sol-titulo-emblema">✦</div>
          <h3>El Solsticio Ha Despertado</h3>
          <p>Aurelión vuelve a surcar el alba dorado como guardián del cielo. El equilibrio entre el sol, la luna, el viento y la tempestad ha sido restaurado.</p>
          <p class="sol-vic-stats" id="solVicStats"></p>
          <div class="sol-titulo-acciones">
            <button class="sol-btn primary" id="solBtnExplorar">Seguir explorando</button>
            <button class="sol-btn ghost" id="solBtnVolverMapa1">Volver al Archipiélago</button>
          </div>
        </div>
      </section>
    `;
    contenedor.appendChild(this.raiz);

    // Enlaces DOM
    this.elTitulo = this.raiz.querySelector('#solTitulo');
    this.elHud = this.raiz.querySelector('#solHud');
    this.elFoto = this.raiz.querySelector('#solFoto');
    this.elPausa = this.raiz.querySelector('#solPausa');
    this.elVictoria = this.raiz.querySelector('#solVictoria');
    this.elCortina = this.raiz.querySelector('#solCortina');
    this.elPrompt = this.raiz.querySelector('#solPrompt');
    this.elAviso = this.raiz.querySelector('#solAviso');
    this.elBanner = this.raiz.querySelector('#solBanner');
    this.elBrujula = this.raiz.querySelector('#solBrujula');
    this.elSliderHora = this.raiz.querySelector('#solSliderHora');
    this.elJefeWrap = this.raiz.querySelector('#solJefeWrap');

    // Eventos
    this.raiz.querySelector('#solBtnJugar').addEventListener('click', () => this.cb.alComenzar && this.cb.alComenzar(false));
    this.raiz.querySelector('#solBtnContinuar').addEventListener('click', () => this.cb.alComenzar && this.cb.alComenzar(true));
    this.raiz.querySelector('#solBtnControles').addEventListener('click', () => this.togglePausa(true));
    this.raiz.querySelector('#solBtnReanudar').addEventListener('click', () => this.togglePausa(false));
    this.raiz.querySelector('#solBtnReiniciar').addEventListener('click', () => this.cb.alReiniciar && this.cb.alReiniciar());
    this.raiz.querySelector('#solBtnMapa').addEventListener('click', () => this.cb.alMapa && this.cb.alMapa());
    this.raiz.querySelector('#solBtnFoto').addEventListener('click', () => this.toggleFoto());
    this.raiz.querySelector('#solBtnMute').addEventListener('click', () => this.cb.alMute && this.cb.alMute());
    this.raiz.querySelector('#solBtnPausa').addEventListener('click', () => this.togglePausa());
    this.raiz.querySelector('#solBtnExplorar').addEventListener('click', () => { this.elVictoria.style.display = 'none'; });
    this.raiz.querySelector('#solBtnVolverMapa1').addEventListener('click', () => {
      this.elVictoria.style.display = 'none';
      if (this.cb.alCambiarMapa) this.cb.alCambiarMapa('archipielago');
    });

    this.elSliderHora.addEventListener('input', () => {
      if (this.cb.alHora) this.cb.alHora(parseFloat(this.elSliderHora.value));
    });

    this.raiz.querySelectorAll('#solAstro button').forEach(b => {
      b.addEventListener('click', () => {
        if (this.cb.alAfinacion) this.cb.alAfinacion(b.dataset.afin);
      });
    });

    this.raiz.querySelector('#solSelectCalidad').addEventListener('change', ev => {
      if (this.cb.alCalidad) this.cb.alCalidad(ev.target.value);
    });

    // Modo foto
    this.raiz.querySelector('#fotoHora').addEventListener('input', ev => {
      if (this.cb.alHora) this.cb.alHora(parseFloat(ev.target.value));
    });
    this.raiz.querySelector('#fotoFov').addEventListener('input', ev => {
      if (this.cb.alFov) this.cb.alFov(parseFloat(ev.target.value));
    });
    this.raiz.querySelector('#fotoClimaSol').addEventListener('click', () => this.cb.alAfinacion && this.cb.alAfinacion('sol'));
    this.raiz.querySelector('#fotoClimaTormenta').addEventListener('click', () => this.cb.alAfinacion && this.cb.alAfinacion('tormenta'));
    this.raiz.querySelector('#fotoGuardar').addEventListener('click', () => this.cb.alCaptura && this.cb.alCaptura());
    this.raiz.querySelector('#fotoOcultar').addEventListener('click', () => {
      this.hudOculto = !this.hudOculto;
      this.elFoto.querySelector('.sol-foto-panel').style.opacity = this.hudOculto ? '0.18' : '1';
    });
    this.raiz.querySelector('#fotoSalir').addEventListener('click', () => this.toggleFoto(false));
  }

  mostrarContinuar(v) {
    this.raiz.querySelector('#solBtnContinuar').style.display = v ? 'inline-flex' : 'none';
  }

  entrarJuego() {
    this.enTitulo = false;
    this.elTitulo.style.display = 'none';
    this.elHud.style.display = 'block';
  }

  setCalidadSelect(pref) {
    this.raiz.querySelector('#solSelectCalidad').value = pref;
  }

  togglePausa(forzar = null) {
    this.enPausa = forzar != null ? forzar : !this.enPausa;
    this.elPausa.style.display = this.enPausa ? 'grid' : 'none';
    if (this.cb.alPausa) this.cb.alPausa(this.enPausa);
  }

  toggleFoto(forzar = null) {
    this.enFoto = forzar != null ? forzar : !this.enFoto;
    this.elFoto.style.display = this.enFoto ? 'block' : 'none';
    this.elHud.style.display = (!this.enTitulo && !this.enFoto) ? 'block' : 'none';
    if (this.enFoto) this.hudOculto = false;
    if (this.cb.alFoto) this.cb.alFoto(this.enFoto);
  }

  cortina(activa, texto = '') {
    if (texto) this.raiz.querySelector('#solCortinaTxt').textContent = texto;
    this.elCortina.classList.toggle('activa', !!activa);
  }

  banner(titulo, subtitulo = '', dur = 4.2) {
    this.raiz.querySelector('#solBannerTit').textContent = titulo;
    this.raiz.querySelector('#solBannerSub').textContent = subtitulo;
    this.elBanner.classList.add('visible');
    this._tBanner = dur;
  }

  aviso(texto, dur = 3.2) {
    this.elAviso.textContent = texto;
    this.elAviso.classList.add('visible');
    this._tAviso = dur;
  }

  mostrarVictoria(estado) {
    this.elVictoria.style.display = 'grid';
    this.raiz.querySelector('#solVicStats').textContent =
      `Fragmentos de Estrella: ${estado.fragmentos.length}/${TOTAL_FRAGMENTOS} · Santuarios: ${contarSantuarios(estado)}/4`;
  }

  actualizar(dt, estado, prota, marcadores = []) {
    if (this._tAviso > 0) {
      this._tAviso -= dt;
      if (this._tAviso <= 0) this.elAviso.classList.remove('visible');
    }
    if (this._tBanner > 0) {
      this._tBanner -= dt;
      if (this._tBanner <= 0) this.elBanner.classList.remove('visible');
    }
    if (this.enTitulo) return;

    // Reloj solar
    const h = ((estado.hora % 24) + 24) % 24;
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    this.raiz.querySelector('#solTextoHora').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    if (document.activeElement !== this.elSliderHora) this.elSliderHora.value = String(h);
    const esNoche = h >= 19 || h < 5.5;
    const esDorada = (h >= 6 && h <= 8.8) || (h >= 15.2 && h <= 18.2);
    this.raiz.querySelector('#solIconoHora').textContent = esNoche ? '☾' : (estado.clima === 'tormenta' ? '⚡' : '☀');
    this.raiz.querySelector('#solHintClima').textContent =
      estado.clima === 'tormenta' ? 'Tormenta Viva' : (esNoche ? 'Bajo la Luna' : (esDorada ? 'Hora Dorada' : 'Día Claro'));

    // Contadores
    this.raiz.querySelector('#solSantuarios').textContent = String(contarSantuarios(estado));
    this.raiz.querySelector('#solFragmentos').textContent = String(estado.fragmentos.length);

    // Dial Astrolabio
    this.raiz.querySelectorAll('#solAstro button').forEach(b => {
      b.classList.toggle('activo', b.dataset.afin === estado.afinacion);
    });

    // Estado de movimiento
    const elModo = this.raiz.querySelector('#solModo');
    if (prota.planeando) elModo.textContent = 'ALA-VELA · Shift para picar';
    else if (prota.navegando) elModo.textContent = 'ESQUIFE SOLAR · B para desembarcar';
    else if (estado.cargaRayo > 0.2) elModo.textContent = '⚡ RAYO CARGADO · Clic Izq. para lanzar';
    else elModo.textContent = '';

    // Barra del jefe en Mapa 2
    if (estado.mapaActual === 'umbral' && !estado.jefe.derrotado) {
      this.elJefeWrap.style.display = 'block';
      this.raiz.querySelector('#solJefeFill').style.width = `${Math.max(0, Math.min(100, estado.jefe.vida))}%`;
      const fases = {
        1: estado.jefe.escudoSolar ? 'FASE I · CARGA LOS PRISMAS' : 'FASE I · ATACA CON SOL',
        2: `FASE II · NÚCLEOS (${estado.jefe.nucleosRestantes}/4)`,
        3: 'FASE III · VUELA Y RESUENA'
      };
      this.raiz.querySelector('#solJefeFase').textContent = fases[estado.jefe.fase] || '';
    } else {
      this.elJefeWrap.style.display = 'none';
    }

    // Brújula horizontal (sin solapamiento de etiquetas)
    const yawDeg = (prota.yaw * 180) / Math.PI;
    const visibles = [];
    for (const m of marcadores) {
      const ang = (Math.atan2(m.x - prota.pos.x, m.z - prota.pos.z) * 180) / Math.PI;
      let rel = ang - yawDeg;
      while (rel > 180) rel -= 360;
      while (rel < -180) rel += 360;
      if (Math.abs(rel) <= 72) {
        const pct = 50 + (rel / 72) * 46;
        const dist = Math.round(Math.hypot(m.x - prota.pos.x, m.z - prota.pos.z));
        visibles.push({ pct, dist, m });
      }
    }
    visibles.sort((a, b) => a.dist - b.dist);
    const usados = [];
    let html = '';
    for (const v of visibles) {
      const hayCerca = usados.some(u => Math.abs(u - v.pct) < 16);
      if (!hayCerca) usados.push(v.pct);
      html += hayCerca
        ? `<span class="sol-pin" style="left:${v.pct}%;color:${v.m.color}" title="${v.m.label} ${v.dist}m">◆</span>`
        : `<span class="sol-pin" style="left:${v.pct}%;color:${v.m.color}">◆<small>${v.m.label} ${v.dist}m</small></span>`;
    }
    this.elBrujula.innerHTML = html;
  }

  setPrompt(texto) {
    if (texto) {
      this.elPrompt.textContent = texto;
      this.elPrompt.style.display = 'block';
    } else {
      this.elPrompt.style.display = 'none';
    }
  }

  destruir() {
    this.raiz.remove();
  }
}
