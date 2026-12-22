// Controles táctiles opcionales para móvil/tableta (se activan en pantallas táctiles o con ?tactil=1).
export function esTactil() {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(location.search).get('tactil') === '1') return true;
  return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
}

export class ControlesTactiles {
  constructor(contenedor, entrada, acciones) {
    this.entrada = entrada;
    this.acciones = acciones || {};
    this.activo = esTactil();
    this.el = document.createElement('div');
    this.el.className = 'sol-tactil';
    this.el.style.display = this.activo ? 'block' : 'none';
    this.el.innerHTML = `
      <div class="sol-joy" id="solJoy"><div class="sol-joy-knob" id="solJoyKnob"></div></div>
      <div class="sol-tactil-btns">
        <button data-act="salto" title="Saltar / Ala-Vela">⤒</button>
        <button data-act="accion" title="Pulsar">✦</button>
        <button data-act="eco" title="Eco Sonar">◎</button>
        <button data-act="interactuar" title="Interactuar">E</button>
      </div>
    `;
    contenedor.appendChild(this.el);

    const joy = this.el.querySelector('#solJoy');
    const knob = this.el.querySelector('#solJoyKnob');
    let jId = null, ox = 0, oy = 0;

    joy.addEventListener('pointerdown', ev => {
      jId = ev.pointerId;
      const r = joy.getBoundingClientRect();
      ox = r.left + r.width / 2;
      oy = r.top + r.height / 2;
      joy.setPointerCapture(ev.pointerId);
    });
    joy.addEventListener('pointermove', ev => {
      if (ev.pointerId !== jId) return;
      const dx = Math.max(-38, Math.min(38, ev.clientX - ox));
      const dy = Math.max(-38, Math.min(38, ev.clientY - oy));
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.entrada.joyX = dx / 38;
      this.entrada.joyY = dy / 38;
    });
    const soltar = ev => {
      if (ev.pointerId !== jId) return;
      jId = null;
      knob.style.transform = 'translate(0, 0)';
      this.entrada.joyX = 0;
      this.entrada.joyY = 0;
    };
    joy.addEventListener('pointerup', soltar);
    joy.addEventListener('pointercancel', soltar);

    this.el.querySelectorAll('button[data-act]').forEach(btn => {
      btn.addEventListener('pointerdown', ev => {
        ev.preventDefault();
        const act = btn.dataset.act;
        if (act === 'salto') this.entrada.saltoReciente = true;
        else if (this.acciones[act]) this.acciones[act]();
      });
    });
  }

  mostrar(v) {
    this.el.style.display = (this.activo && v) ? 'block' : 'none';
  }

  destruir() {
    this.el.remove();
  }
}
