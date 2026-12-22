// Mapa de pergamino ilustrado sobre el motor (js/mapa-ilustrado.js) con marcadores vivos
// y viaje rápido instantáneo hacia los santuarios despiertos.
import { dibujarMapa } from '../js/mapa-ilustrado.js';

export class MapaPergamino {
  constructor(contenedor, { alViajar, alCerrar }) {
    this.alViajar = alViajar;
    this.alCerrar = alCerrar;
    this.abierto = false;
    this._conv = null;

    this.el = document.createElement('div');
    this.el.className = 'sol-modal sol-mapa-modal';
    this.el.style.display = 'none';
    this.el.innerHTML = `
      <div class="sol-mapa-card">
        <div class="sol-mapa-head">
          <div>
            <h3>Carta de los Horizontes</h3>
            <p>Pulsa un santuario despierto para viajar al instante · Pulsa N o Esc para cerrar</p>
          </div>
          <button class="sol-btn-ico" data-cerrar>×</button>
        </div>
        <div class="sol-mapa-lienzo" id="solMapaLienzo">
          <div class="sol-mapa-marcadores" id="solMapaMarks"></div>
        </div>
      </div>
    `;
    contenedor.appendChild(this.el);
    this.el.querySelector('[data-cerrar]').addEventListener('click', () => this.cerrar());
  }

  abrir(E, esc, posJugador, marcadores = []) {
    this.abierto = true;
    this.el.style.display = 'grid';
    const lienzo = this.el.querySelector('#solMapaLienzo');
    const marcasDiv = this.el.querySelector('#solMapaMarks');
    lienzo.querySelectorAll('canvas').forEach(c => c.remove());

    try {
      const res = dibujarMapa(E, esc, { ancho: 640, centro: [0, 0], lado: esc.terreno.tam });
      res.canvas.className = 'sol-mapa-canvas';
      lienzo.insertBefore(res.canvas, marcasDiv);
      this._conv = res.aMapa;
    } catch (e) {
      this._conv = null;
    }

    marcasDiv.innerHTML = '';
    if (this._conv) {
      const tam = esc.terreno.tam || 512;
      for (const m of marcadores) {
        const uv = this._conv(m.x, m.z);
        const btn = document.createElement('button');
        btn.className = 'sol-mapa-pin';
        btn.style.left = `${(uv.u ?? uv[0] ?? 0.5) * 100}%`;
        btn.style.top = `${(uv.v ?? uv[1] ?? 0.5) * 100}%`;
        btn.style.borderColor = m.color || '#ffd866';
        btn.innerHTML = `<span class="dot" style="background:${m.color || '#ffd866'}"></span><span class="lbl">${m.label}</span>`;
        btn.addEventListener('click', () => {
          this.cerrar();
          this.alViajar(m);
        });
        marcasDiv.appendChild(btn);
      }
      if (posJugador) {
        const uv = this._conv(posJugador.x, posJugador.z);
        const yo = document.createElement('div');
        yo.className = 'sol-mapa-yo';
        yo.style.left = `${(uv.u ?? uv[0] ?? 0.5) * 100}%`;
        yo.style.top = `${(uv.v ?? uv[1] ?? 0.5) * 100}%`;
        yo.title = 'Lira';
        marcasDiv.appendChild(yo);
      }
      void tam;
    }
  }

  cerrar() {
    this.abierto = false;
    this.el.style.display = 'none';
    if (this.alCerrar) this.alCerrar();
  }

  destruir() {
    this.el.remove();
  }
}
