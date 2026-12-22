// Audio procedural Web Audio para «Solsticio: El Tejedor de Cielos».
// Combina la música generativa del motor (js/musica-generativa.js) con síntesis reactiva:
// viento del ala-vela según velocidad aérea, estela oceánica, pulsos solares, acordes pentatónicos
// de eco, truenos eléctricos y despertar de santuarios. Sin archivos externos.
import { MusicaGenerativa } from '../js/musica-generativa.js';

export class AudioSolsticio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musica = null;
    this.silenciado = false;
    this._listo = false;
    this._vientoGain = null;
    this._vientoFiltro = null;
    this._olasGain = null;
  }

  desbloquear() {
    if (this._listo) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.silenciado ? 0 : 0.7;
      this.master.connect(this.ctx.destination);

      // Eco suave compartido
      const eco = this.ctx.createDelay(1.0);
      eco.delayTime.value = 0.28;
      const ecoFb = this.ctx.createGain();
      ecoFb.gain.value = 0.24;
      const ecoMix = this.ctx.createGain();
      ecoMix.gain.value = 0.22;
      eco.connect(ecoFb);
      ecoFb.connect(eco);
      eco.connect(ecoMix);
      ecoMix.connect(this.master);
      this._eco = eco;

      // Música generativa del motor
      this.musica = new MusicaGenerativa(this.ctx, this.master, { eco, volumen: 0.42, semilla: 2026 });
      this.musica.poner('calma');

      // Lecho de viento continuo (ruido filtrado que reacciona a la velocidad de planeo)
      const n = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let ult = 0;
      for (let i = 0; i < n; i++) {
        const b = Math.random() * 2 - 1;
        ult = (ult + 0.04 * b) / 1.04;
        d[i] = ult * 2.8;
      }
      this._ruidoBuf = buf;

      const srcViento = this.ctx.createBufferSource();
      srcViento.buffer = buf; srcViento.loop = true;
      this._vientoFiltro = this.ctx.createBiquadFilter();
      this._vientoFiltro.type = 'bandpass';
      this._vientoFiltro.frequency.value = 320;
      this._vientoFiltro.Q.value = 0.9;
      this._vientoGain = this.ctx.createGain();
      this._vientoGain.gain.value = 0.03;
      srcViento.connect(this._vientoFiltro);
      this._vientoFiltro.connect(this._vientoGain);
      this._vientoGain.connect(this.master);
      srcViento.start();

      // Olas / estela del esquife
      const srcOlas = this.ctx.createBufferSource();
      srcOlas.buffer = buf; srcOlas.loop = true;
      const filtroOlas = this.ctx.createBiquadFilter();
      filtroOlas.type = 'lowpass';
      filtroOlas.frequency.value = 420;
      this._olasGain = this.ctx.createGain();
      this._olasGain.gain.value = 0.015;
      srcOlas.connect(filtroOlas);
      filtroOlas.connect(this._olasGain);
      this._olasGain.connect(this.master);
      srcOlas.start();

      this._listo = true;
    } catch (e) {
      /* AudioContext opcional */
    }
  }

  alternarSilencio() {
    this.silenciado = !this.silenciado;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.silenciado ? 0 : 0.7, this.ctx.currentTime, 0.08);
    }
    return this.silenciado;
  }

  ponerMusica(clima) {
    if (this.musica) this.musica.poner(clima);
  }

  actualizar({ velocidadVuelo = 0, planeando = false, navegando = false, tormenta = false } = {}) {
    if (!this._listo || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const fV = planeando ? Math.min(1, velocidadVuelo / 28) : (tormenta ? 0.55 : 0.08);
    this._vientoGain.gain.setTargetAtTime(0.025 + fV * 0.24, t, 0.14);
    this._vientoFiltro.frequency.setTargetAtTime(260 + fV * 780, t, 0.14);
    const fO = navegando ? 0.14 + Math.min(0.16, velocidadVuelo * 0.008) : (tormenta ? 0.05 : 0.012);
    this._olasGain.gain.setTargetAtTime(fO, t, 0.25);
    if (this.musica) this.musica.actualizar();
  }

  _nota(freq, dur, vol = 0.18, tipo = 'sine', destino = this.master) {
    if (!this._listo || this.silenciado || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(destino);
    o.start(t); o.stop(t + dur + 0.04);
  }

  pulsarSol() {
    this._nota(523.25, 0.55, 0.14, 'triangle', this._eco || this.master);
    this._nota(783.99, 0.65, 0.11, 'sine', this._eco || this.master);
  }

  pulsarViento() {
    if (!this._listo || this.silenciado || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this._ruidoBuf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.6;
    f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.35);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.28, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + 0.55);
  }

  sonar(idx = 0) {
    const pent = [392.0, 440.0, 523.25, 587.33, 659.25];
    const base = pent[idx % pent.length];
    this._nota(base, 1.3, 0.16, 'sine', this._eco || this.master);
    this._nota(base * 1.5, 1.1, 0.08, 'triangle', this._eco || this.master);
  }

  trueno(fuerza = 0.8) {
    if (!this._listo || this.silenciado || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this._ruidoBuf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(120, t + 1.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.45 * fuerza, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + 1.55);
    this._nota(78, 0.65, 0.25 * fuerza, 'sine');
  }

  anilloViento(n = 0) {
    const notas = [523.25, 587.33, 659.25, 783.99, 1046.5];
    this._nota(notas[n % notas.length], 0.65, 0.18, 'triangle', this._eco || this.master);
    this._nota(notas[n % notas.length] * 1.25, 0.55, 0.12, 'sine', this._eco || this.master);
  }

  fragmento() {
    [659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this._nota(f, 0.85, 0.15, 'sine', this._eco || this.master), i * 80);
    });
  }

  santuario() {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, i) => {
      setTimeout(() => this._nota(f, 2.4, 0.16, 'triangle', this._eco || this.master), i * 110);
    });
  }

  destruir() {
    if (this.musica) this.musica.detener();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
