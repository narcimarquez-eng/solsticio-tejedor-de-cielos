// Alquimia climática y horaria en tiempo real sobre Escena3D.
// Controla las 4 afinaciones elementales (Sol, Viento, Tormenta, Eco), el paso del día,
// el oleaje oceánico FFT, la lluvia realista de AllWeatherJS y las ventanas de captura de rayo.
import {
  activarAfinacion as activarEnEstado,
  ajustarHoraEstado,
  factorNoche,
  factorHoraDorada
} from './estado.js';

const PALETAS_GRADO = {
  sol: { calidez: 0.045, saturacion: 1.1, vignette: 0.2 },
  viento: { calidez: -0.01, saturacion: 1.08, vignette: 0.18 },
  tormenta: { calidez: -0.055, saturacion: 0.96, vignette: 0.3 },
  eco: { calidez: -0.025, saturacion: 1.14, vignette: 0.22 }
};

export class ClimaAlquimia {
  constructor(escena, estado, audio, vfx) {
    this.escena = escena;
    this.estado = estado;
    this.audio = audio;
    this.vfx = vfx;
    this._tRayo = 3.5;
    this._tPulso = 0;
    this._ultimaHoraAplicada = -999;
    this._ultimoClima = '';
    this.alRayoCerca = null; // callback(puntoRayo) para que mapa1/mapa2 conecten pararrayos
  }

  get factorNoche() { return factorNoche(this.estado.hora); }
  get factorDorada() { return factorHoraDorada(this.estado.hora); }

  sincronizarInicial() {
    this._ultimaHoraAplicada = -999;
    this._ultimoClima = '';
    this.ajustarHora(this.estado.hora, { forzar: true });
    this.activarAfinacion(this.estado.afinacion, { silencioso: true, forzar: true });
  }

  ajustarHora(nuevaHora, { forzar = false } = {}) {
    const h = ajustarHoraEstado(this.estado, nuevaHora);
    const e = this.escena;
    if (!e || !e.esc) return h;
    if (e.esc.ambiente) {
      e.esc.ambiente.luna = 1.45; // noche plateada y completamente jugable
    }
    if (forzar || Math.abs(h - this._ultimaHoraAplicada) >= 0.04) {
      this._ultimaHoraAplicada = h;
      e.setHora(h, { suave: !forzar });
    }
    return h;
  }

  activarAfinacion(id, { silencioso = false, forzar = false } = {}) {
    const res = activarEnEstado(this.estado, id);
    if (!res.ok) return res;
    const e = this.escena;
    if (e && e.esc) {
      const clave = `${this.estado.clima}:${this.estado.viento.toFixed(2)}`;
      if (forzar || clave !== this._ultimoClima) {
        this._ultimoClima = clave;
        const t = this.estado.clima;
        const it = t === 'tormenta' ? 0.92 : (id === 'viento' ? 0.45 : 0.35);
        const vn = this.estado.viento;
        if (e.esc.terreno && e.esc.terreno.agua && e.esc.terreno.agua.oceano) {
          const oc = e.esc.terreno.agua.oceano;
          oc.viento = id === 'tormenta' ? 17 : (id === 'viento' ? 15 : 6.5);
          oc.picado = id === 'tormenta' ? 1.4 : (id === 'viento' ? 1.25 : 0.72);
        }
        if (typeof e.setClima === 'function') e.setClima(t, it, vn);
        if (typeof e.actualizarOleaje === 'function') e.actualizarOleaje();
      }
    }
    this._aplicarGradacion(id);
    if (!silencioso && this.audio) {
      if (id === 'sol') this.audio.pulsarSol();
      else if (id === 'viento') this.audio.pulsarViento();
      else if (id === 'tormenta') this.audio.trueno(0.55);
      else if (id === 'eco') this.audio.sonar(0);
    }
    this._tPulso = 1.0;
    return res;
  }

  forzarTormenta() {
    this.activarAfinacion('tormenta', { forzar: true });
    this._tRayo = 1.2;
  }

  forzarAmanecerDorado() {
    this.ajustarHora(7.4, { forzar: true });
    this.activarAfinacion('sol', { forzar: true });
  }

  _aplicarGradacion(id) {
    const post = this.escena && this.escena.post;
    if (!post || !post.gradePass || !post.gradePass.uniforms) return;
    const p = PALETAS_GRADO[id] || PALETAS_GRADO.sol;
    const u = post.gradePass.uniforms;
    if (u.uCalidez) u.uCalidez.value = p.calidez;
    if (u.uSaturacion) u.uSaturacion.value = p.saturacion;
    if (u.uVignette) u.uVignette.value = p.vignette;
  }

  actualizar(dt) {
    if (this._tPulso > 0) this._tPulso = Math.max(0, this._tPulso - dt * 1.4);

    // Durante la tormenta, dispara rayos eléctricos visibles periódicos y abre ventana de captura
    if (this.estado.clima === 'tormenta') {
      this._tRayo -= dt;
      if (this._tRayo <= 0) {
        this._tRayo = 4.5 + Math.random() * 2.5;
        this.estado.ventanaRayo = 3.2;
        if (this.alRayoCerca) this.alRayoCerca();
        if (this.audio) this.audio.trueno(0.82);
      }
    }
  }
}
