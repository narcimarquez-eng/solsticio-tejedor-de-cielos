// Orquestador principal de «Solsticio: El Tejedor de Cielos».
// Une el runtime del motor Mundos 3D (js/runtime.js) con el estado puro, la alquimia climática,
// Lira, el Esquife Solar, los 2 mapas (Archipiélago y Umbral de las Islas Flotantes),
// el audio generativo, el HUD, el mapa de pergamino y la transición limpia entre mapas.
import * as THREE from 'three';
import {
  crearEstadoInicial, cargarPartida, guardarPartida, borrarPartida,
  avanzarTemporizadores, MAPAS, REGIONES_ARCHIPIELAGO, calcularMejoras, factorNoche
} from './estado.js';
import { AudioSolsticio } from './audio.js';
import { VFXSolsticio } from './vfx.js';
import { ClimaAlquimia } from './clima-alquimia.js';
import { Protagonista } from './protagonista.js';
import { EsquifeSolar } from './esquife.js';
import { MapaArchipielago } from './mapa1-archipielago.js';
import { MapaColoso } from './mapa2-coloso.js';
import { HudSolsticio } from './hud.js';
import { MapaPergamino } from './mapa-pergamino.js';
import { ControlesTactiles, esTactil } from './tactil.js';
import { leerPreferencia, guardarPreferencia, resolverCalidad, aplicarCalidad } from './calidad.js';

export class JuegoSolsticio {
  constructor(mundo, contenedor) {
    this.mundo = mundo;
    this.contenedor = contenedor;
    this.E = mundo.E;
    this.escena = mundo.escena;
    this.scene = mundo.scene;
    this.camara = mundo.camara;
    this.renderer = mundo.renderer;

    this.estado = crearEstadoInicial();
    this.audio = new AudioSolsticio();
    this.vfx = null;
    this.clima = null;
    this.prota = null;
    this.esquife = null;
    this.mapa = null;
    this.activo = false;
    this.enTransicion = false;
    this._tAutoGuardado = 0;
    this._tOrbitaTitulo = 0;
    this._regionActual = '';
    this._interactuableCerca = null;
    this._arrastrando = false;

    this.entrada = {
      adelante: false, atras: false, izquierda: false, derecha: false,
      correr: false, adelantarSol: false, atrasarSol: false,
      saltoReciente: false, joyX: 0, joyY: 0
    };

    const pref = leerPreferencia();
    this.nivelCalidad = resolverCalidad(pref, esTactil());
    this.hud = new HudSolsticio(contenedor, {
      alComenzar: (continuar) => this.comenzar(continuar),
      alReiniciar: () => this.reiniciar(),
      alAfinacion: (id) => this.seleccionarAfinacion(id),
      alHora: (h) => this.clima && this.clima.ajustarHora(h),
      alFov: (f) => { this.camara.fov = f; this.camara.updateProjectionMatrix(); },
      alMapa: () => this.toggleMapa(),
      alMute: () => this.audio.alternarSilencio(),
      alPausa: (p) => { if (p && document.pointerLockElement) document.exitPointerLock(); },
      alFoto: (f) => { if (f && document.pointerLockElement) document.exitPointerLock(); },
      alCaptura: () => this.descargarCaptura(),
      alCalidad: (c) => {
        guardarPreferencia(c);
        this.nivelCalidad = resolverCalidad(c, esTactil());
        aplicarCalidad(this.escena, this.nivelCalidad);
      },
      alCambiarMapa: (id) => this.cambiarMapa(id)
    });
    this.hud.setCalidadSelect(pref);
    this.hud.mostrarContinuar(!!cargarPartida());

    this.mapaPergamino = new MapaPergamino(contenedor, {
      alViajar: (m) => {
        if (this.prota) {
          this.prota.navegando = false;
          if (this.esquife) this.esquife.montado = false;
          this.prota.teletransportar(m.x, m.z + 8, Math.PI, 0.2);
          this.hud.aviso(`Viaje rápido: ${m.label}`);
        }
      },
      alCerrar: () => {}
    });

    this.tactil = new ControlesTactiles(contenedor, this.entrada, {
      accion: () => this._accionPrincipal(),
      eco: () => this.mapa && this.mapa.ejecutarSonar(),
      interactuar: () => this._interactuar()
    });

    this._instalarEventos();
  }

  async iniciar() {
    this.mundo.dibujar = false;
    await this.cargarMapa('archipielago', { esTitulo: true });
    aplicarCalidad(this.escena, this.nivelCalidad);
    await this.mundo.preparar();
    this.mundo.dibujar = true;
    this.activo = true;
    this.hud.cortina(false);
  }

  async cargarMapa(id, { esTitulo = false } = {}) {
    const def = MAPAS[id] || MAPAS.archipielago;
    this.estado.mapaActual = def.id;

    // Limpiar mapa anterior sin fugas
    if (this.mapa) { this.mapa.destruir(); this.mapa = null; }
    if (this.esquife) { this.esquife.destruir(); this.esquife = null; }
    if (this.prota) { this.prota.destruir(); this.prota = null; }
    if (this.vfx) { this.vfx.destruir(); this.vfx = null; }

    await this.mundo.cargarBlueprint(def.blueprint);
    const esc = this.mundo.esc;

    this.vfx = new VFXSolsticio(this.scene, this.escena, this.E);
    this.clima = new ClimaAlquimia(this.escena, this.estado, this.audio, this.vfx);
    this.prota = new Protagonista(this.scene, this.escena, this.E, this.camara, this.vfx);
    this.prota.setAfinacion(this.estado.afinacion);
    const mej = calcularMejoras(this.estado.fragmentos.length);
    this.prota.multiplicadorVuelo = mej.multiplicadorVelocidadVuelo;
    this.prota.multiplicadorSustentacion = mej.multiplicadorSustentacion;
    this.prota.brilloEstela = mej.brilloEstela;

    if (def.id === 'archipielago') {
      this.esquife = new EsquifeSolar(this.scene, this.escena, this.E, this.vfx);
      this.esquife.pos.set(66, esc.terreno.agua ? esc.terreno.agua.nivel : 0, 96);
      this.mapa = new MapaArchipielago({
        E: this.E, esc, scene: this.scene, escena: this.escena,
        estado: this.estado, prota: this.prota, vfx: this.vfx, audio: this.audio, clima: this.clima,
        alAviso: (t) => this.hud.aviso(t),
        alSantuario: (info) => {
          this.hud.banner(info.titulo, info.portalAbierto ? '¡El Portal del Solsticio se ha abierto en el Observatorio!' : info.subtitulo, 5.2);
          guardarPartida(this.estado);
        },
        alFragmento: (r) => {
          const msg = r.mejoras.siguienteNivelEn === 0 && r.total === 12
            ? '¡Todos los Fragmentos de Estrella reunidos!'
            : `Fragmento ${r.total}/12 · Vuelo NV ${r.mejoras.nivel + 1}`;
          this.hud.aviso(msg, 3.0);
          guardarPartida(this.estado);
        },
        alEntrarPortal: () => this.cambiarMapa('umbral')
      });
      this.prota.teletransportar(this.mapa.spawnPos.x, this.mapa.spawnPos.z, Math.PI, 0.25);
      if (esTitulo) {
        this.prota.cinematica = {
          pos: new THREE.Vector3(38, 44, 108),
          lookAt: new THREE.Vector3(0, 22, -4)
        };
      }
      this.audio.ponerMusica(factorNoche(this.estado.hora) > 0.45 ? 'noche' : 'calma');
    } else {
      this.mapa = new MapaColoso({
        E: this.E, esc, scene: this.scene, escena: this.escena,
        estado: this.estado, prota: this.prota, vfx: this.vfx, audio: this.audio, clima: this.clima,
        alAviso: (t) => this.hud.aviso(t),
        alVictoria: () => {
          guardarPartida(this.estado);
          this.hud.mostrarVictoria(this.estado);
        }
      });
      this.prota.teletransportar(0, 44, Math.PI, 0.25);
      this.hud.banner('El Umbral de las Islas Flotantes', 'Aurelión, el Leviatán del Eclipse', 5.0);
    }

    if (def.id === 'umbral') {
      this.estado.cargaRayo = 0;
    }
    this.clima.sincronizarInicial();
  }

  async cambiarMapa(id) {
    if (this.enTransicion) return;
    this.enTransicion = true;
    this.hud.cortina(true, id === 'umbral' ? 'Ascendiendo al Umbral…' : 'Regresando al Archipiélago…');
    guardarPartida(this.estado);
    await new Promise(r => setTimeout(r, 420));
    this.mundo.dibujar = false;
    await this.cargarMapa(id, { esTitulo: false });
    this.prota.cinematica = null;
    await this.mundo.preparar();
    this.mundo.dibujar = true;
    this.hud.cortina(false);
    this.enTransicion = false;
  }

  async comenzar(continuar) {
    this.audio.desbloquear();
    if (continuar) {
      const guardado = cargarPartida();
      if (guardado) {
        Object.assign(this.estado, guardado);
        if (this.estado.mapaActual !== 'archipielago') {
          await this.cambiarMapa(this.estado.mapaActual);
        }
      }
    } else {
      Object.assign(this.estado, crearEstadoInicial());
    }
    this.prota.cinematica = null;
    this.hud.entrarJuego();
    this.tactil.mostrar(true);
    this.hud.banner('El Archipiélago del Solsticio', 'Despierta los cuatro horizontes', 4.5);
    if (this.clima) this.clima.sincronizarInicial();
    if (this.prota) this.prota.setAfinacion(this.estado.afinacion);
  }

  reiniciar() {
    borrarPartida();
    location.reload();
  }

  seleccionarAfinacion(id) {
    this.audio.desbloquear();
    if (!this.clima || !this.prota) return;
    this.clima.activarAfinacion(id);
    this.prota.setAfinacion(id);
    if (id === 'eco' && this.mapa && !this.hud.enTitulo) this.mapa.ejecutarSonar();
  }

  toggleMapa() {
    if (this.hud.enTitulo) return;
    if (this.mapaPergamino.abierto) {
      this.mapaPergamino.cerrar();
    } else {
      if (document.pointerLockElement) document.exitPointerLock();
      this.mapaPergamino.abrir(this.E, this.mundo.esc, this.prota.pos, this.mapa ? this.mapa.marcadoresMapa() : []);
    }
  }

  _toggleEsquife() {
    if (!this.esquife || this.estado.mapaActual !== 'archipielago') return;
    if (this.prota.navegando) {
      this.prota.navegando = false;
      this.esquife.montado = false;
      this.prota.pos.set(this.esquife.pos.x, this.esquife.pos.y + 1.4, this.esquife.pos.z);
      this.prota.vel.y = 6.5;
      this.prota.enSuelo = false;
      this.hud.aviso('Desembarcaste del Esquife Solar.');
    } else {
      const ok = this.esquife.invocarCerca(this.prota.pos, this.prota.yaw);
      if (ok) {
        this.prota.navegando = true;
        this.prota.planeando = false;
        this.esquife.montado = true;
        this.hud.aviso('Navegando en Esquife Solar · B para desembarcar.');
      }
    }
  }

  _accionPrincipal() {
    if (this.hud.enTitulo || this.hud.enPausa || this.hud.enFoto || this.mapaPergamino.abierto || !this.mapa) return;
    this.audio.desbloquear();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camara.quaternion).normalize();
    this.mapa.ejecutarAccionPrincipal(dir);
  }

  _interactuar() {
    if (this.hud.enTitulo || this.hud.enPausa || this.mapaPergamino.abierto) return;
    if (this._interactuableCerca) {
      this.audio.desbloquear();
      this._interactuableCerca.accion();
    } else if (this.esquife && this.prota.pos.distanceTo(this.esquife.pos) < 8) {
      this._toggleEsquife();
    }
  }

  descargarCaptura() {
    try {
      this.escena.render(this.camara);
      const url = this.renderer.domElement.toDataURL('image/jpeg', 0.92);
      const a = document.createElement('a');
      a.href = url;
      a.download = `solsticio-${Date.now()}.jpg`;
      a.click();
    } catch (e) {
      this.hud.aviso('No se pudo guardar la captura en este navegador.');
    }
  }

  _instalarEventos() {
    this._onKeyDown = (ev) => {
      const k = ev.code;
      if (k === 'KeyW' || k === 'ArrowUp') this.entrada.adelante = true;
      else if (k === 'KeyS' || k === 'ArrowDown') this.entrada.atras = true;
      else if (k === 'KeyA' || k === 'ArrowLeft') this.entrada.izquierda = true;
      else if (k === 'KeyD' || k === 'ArrowRight') this.entrada.derecha = true;
      else if (k === 'ShiftLeft' || k === 'ShiftRight') this.entrada.correr = true;
      else if (k === 'Space') { this.entrada.saltoReciente = true; if (!this.hud.enTitulo) ev.preventDefault(); }
      else if (k === 'KeyT' || k === 'KeyX') this.entrada.adelantarSol = true;
      else if (k === 'KeyG' || k === 'KeyZ') this.entrada.atrasarSol = true;
      else if (k === 'Digit1') this.seleccionarAfinacion('sol');
      else if (k === 'Digit2') this.seleccionarAfinacion('viento');
      else if (k === 'Digit3') this.seleccionarAfinacion('tormenta');
      else if (k === 'Digit4') this.seleccionarAfinacion('eco');
      else if (k === 'KeyQ' && this.mapa && !this.hud.enTitulo) this.mapa.ejecutarSonar();
      else if (k === 'KeyE') this._interactuar();
      else if (k === 'KeyB' && !this.hud.enTitulo) this._toggleEsquife();
      else if (k === 'KeyN') this.toggleMapa();
      else if (k === 'KeyP' && !this.hud.enTitulo) this.hud.toggleFoto();
      else if (k === 'KeyV' && this.prota) this.prota.primeraPersona = !this.prota.primeraPersona;
      else if (k === 'KeyM') this.audio.alternarSilencio();
      else if (k === 'Escape' && !this.hud.enTitulo) {
        if (this.mapaPergamino.abierto) this.mapaPergamino.cerrar();
        else if (this.hud.enFoto) this.hud.toggleFoto(false);
        else this.hud.togglePausa();
      }
    };
    this._onKeyUp = (ev) => {
      const k = ev.code;
      if (k === 'KeyW' || k === 'ArrowUp') this.entrada.adelante = false;
      else if (k === 'KeyS' || k === 'ArrowDown') this.entrada.atras = false;
      else if (k === 'KeyA' || k === 'ArrowLeft') this.entrada.izquierda = false;
      else if (k === 'KeyD' || k === 'ArrowRight') this.entrada.derecha = false;
      else if (k === 'ShiftLeft' || k === 'ShiftRight') this.entrada.correr = false;
      else if (k === 'KeyT' || k === 'KeyX') this.entrada.adelantarSol = false;
      else if (k === 'KeyG' || k === 'KeyZ') this.entrada.atrasarSol = false;
    };
    this._onMouseMove = (ev) => {
      if (this.hud.enTitulo || this.hud.enPausa || this.mapaPergamino.abierto || !this.prota) return;
      if (document.pointerLockElement === this.renderer.domElement || this._arrastrando) {
        this.prota.yaw -= ev.movementX * 0.0032;
        this.prota.pitch = THREE.MathUtils.clamp(this.prota.pitch + ev.movementY * 0.0028, -0.35, 1.05);
      }
    };
    this._onMouseDown = (ev) => {
      if (ev.target !== this.renderer.domElement) return;
      if (this.hud.enTitulo || this.hud.enPausa || this.mapaPergamino.abierto) return;
      this.audio.desbloquear();
      if (ev.button === 0) {
        this._arrastrando = true;
        this._accionPrincipal();
      } else if (ev.button === 2) {
        this._arrastrando = true;
      }
    };
    this._onMouseUp = () => { this._arrastrando = false; };
    this._onWheel = (ev) => {
      if (!this.prota || this.hud.enTitulo) return;
      this.prota.distCam = THREE.MathUtils.clamp(this.prota.distCam + ev.deltaY * 0.006, 4.2, 16);
    };
    this._onContext = (ev) => { if (ev.target === this.renderer.domElement) ev.preventDefault(); };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    window.addEventListener('contextmenu', this._onContext);
  }

  actualizar(dt) {
    if (!this.activo || !this.prota || !this.mapa) return;

    // Órbita viva en pantalla de título
    if (this.hud.enTitulo) {
      this._tOrbitaTitulo += dt * 0.09;
      if (this.prota.cinematica) {
        const r = 104;
        this.prota.cinematica.pos.set(Math.sin(this._tOrbitaTitulo + 0.35) * r, 46, Math.cos(this._tOrbitaTitulo + 0.35) * r);
        this.prota.cinematica.lookAt.set(0, 22, -4);
      }
      this.mapa.actualizar(dt);
      this.vfx.actualizar(dt);
      this.prota.actualizar(dt, this.entrada, { permitirMovimiento: false });
      return;
    }

    if (this.hud.enPausa || this.mapaPergamino.abierto) return;

    // Adelantar / atrasar el sol con T / G
    if (this.entrada.adelantarSol) this.clima.ajustarHora(this.estado.hora + dt * 3.8);
    if (this.entrada.atrasarSol) this.clima.ajustarHora(this.estado.hora - dt * 3.8);

    avanzarTemporizadores(this.estado, dt);
    this.clima.actualizar(dt);

    // Esquife solar
    if (this.esquife) {
      this.esquife.actualizar(dt, this.entrada, this.estado.viento);
      if (this.prota.navegando) {
        this.prota.pos.set(this.esquife.pos.x, this.esquife.pos.y + 0.72, this.esquife.pos.z);
        this.prota.yaw = this.esquife.yaw;
      }
    }

    this.prota.actualizar(dt, this.entrada, { permitirMovimiento: !this.hud.enFoto && !this.prota.navegando });
    this.mapa.actualizar(dt);
    this.vfx.actualizar(dt);
    this.audio.actualizar({
      velocidadVuelo: this.prota.navegando ? Math.abs(this.esquife.vel) : this.prota.vel.length(),
      planeando: this.prota.planeando,
      navegando: this.prota.navegando,
      tormenta: this.estado.clima === 'tormenta'
    });

    // Prompt de interacción más cercano
    this._interactuableCerca = null;
    let mejorD = Infinity;
    for (const it of (this.mapa.interactuables || [])) {
      const d = this.prota.pos.distanceTo(it.pos);
      if (d <= it.radio && d < mejorD) {
        mejorD = d;
        this._interactuableCerca = it;
      }
    }
    this.hud.setPrompt(this._interactuableCerca ? this._interactuableCerca.etiqueta() : '');

    // Detectar región en Archipiélago
    if (this.estado.mapaActual === 'archipielago') {
      for (const r of REGIONES_ARCHIPIELAGO) {
        if (Math.hypot(this.prota.pos.x - r.x, this.prota.pos.z - r.z) < r.r) {
          if (this._regionActual !== r.id) {
            this._regionActual = r.id;
            if (!this.estado.regionesDescubiertas.includes(r.id)) this.estado.regionesDescubiertas.push(r.id);
            this.hud.banner(r.nombre, r.sub, 3.6);
          }
          break;
        }
      }
    }

    this.hud.actualizar(dt, this.estado, this.prota, this.mapa.marcadoresMapa());

    // Autoguardado periódico
    this._tAutoGuardado += dt;
    if (this._tAutoGuardado > 25) {
      this._tAutoGuardado = 0;
      guardarPartida(this.estado);
    }
  }

  destruir() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('contextmenu', this._onContext);
    if (this.mapa) this.mapa.destruir();
    if (this.esquife) this.esquife.destruir();
    if (this.prota) this.prota.destruir();
    if (this.vfx) this.vfx.destruir();
    this.audio.destruir();
    this.mapaPergamino.destruir();
    this.tactil.destruir();
    this.hud.destruir();
  }
}
