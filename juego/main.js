// Punto de entrada de «Solsticio: El Tejedor de Cielos».
// Usa únicamente la API pública de js/runtime.js (crearMundo).
import { crearMundo } from '../js/runtime.js';
import { JuegoSolsticio } from './orquestador.js';
import { leerPreferencia, resolverCalidad, NIVELES } from './calidad.js';
import { esTactil } from './tactil.js';

const aviso = document.getElementById('arranque');
const vista = document.getElementById('vista');

async function arrancar() {
  const pref = leerPreferencia();
  const nivel = resolverCalidad(pref, esTactil());
  const mundo = await crearMundo({
    contenedor: vista,
    calidad: NIVELES[nivel].base,
    pradera: NIVELES[nivel].hierba,
    resolucionDinamica: { objetivo: 55, minima: 0.72 }
  });
  const juego = new JuegoSolsticio(mundo, document.body);
  mundo.alFotograma(dt => juego.actualizar(dt));
  await juego.iniciar();
  if (aviso) aviso.remove();

  // API limpia de diagnóstico y pruebas automatizadas
  window.__solsticio = { mundo, juego };
}

arrancar().catch(err => {
  console.error('[Solsticio]', err);
  if (aviso) {
    aviso.classList.add('error');
    aviso.textContent = 'No se pudo iniciar Solsticio: ' + (err && err.message || err);
  }
});
