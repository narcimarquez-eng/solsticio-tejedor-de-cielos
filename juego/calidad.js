// Niveles de calidad gráfica de «Solsticio: El Tejedor de Cielos».
export const CLAVE_CALIDAD = 'solsticio.calidad';

export const NIVELES = {
  baja: {
    nombre: 'Baja',
    desc: 'Equipos modestos y móviles: sin sombras complejas ni hierba densa.',
    base: 'baja', perfil: 'movil', pixelRatio: 0.9, bloom: false, ssao: false, hierba: false, maxLuces: 3
  },
  media: {
    nombre: 'Media',
    desc: 'Equilibrada: sombras en cascada, hierba orgánica, oleaje FFT y bloom.',
    base: 'media', perfil: 'equilibrado', pixelRatio: 1.25, bloom: true, ssao: false, hierba: true, maxLuces: 4
  },
  alta: {
    nombre: 'Alta',
    desc: 'Cinematográfica: resolución nativa (hasta 2×), SSAO, bloom y máxima densidad.',
    base: 'media', perfil: 'cinematografico', pixelRatio: 2.0, bloom: true, ssao: true, hierba: true, maxLuces: 4
  }
};

export const OPCIONES = ['auto', 'baja', 'media', 'alta'];

export function leerPreferencia() {
  try {
    const v = localStorage.getItem(CLAVE_CALIDAD);
    return OPCIONES.includes(v) ? v : 'auto';
  } catch (e) {
    return 'auto';
  }
}

export function guardarPreferencia(pref) {
  try {
    localStorage.setItem(CLAVE_CALIDAD, OPCIONES.includes(pref) ? pref : 'auto');
  } catch (e) { /* sin almacenamiento */ }
}

export function resolverCalidad(pref, esTactil) {
  if (NIVELES[pref]) return pref;
  return esTactil ? 'baja' : 'media';
}

export function aplicarCalidad(escena, nivel) {
  const n = NIVELES[nivel] || NIVELES.media;
  if (!escena) return n;
  escena.o.maxLuces = n.maxLuces;
  escena.o.pradera = n.hierba;
  if (escena.setFotorrealismo) {
    escena.setFotorrealismo(
      { perfil: n.perfil, pixelRatio: n.pixelRatio, bloom: n.bloom, ssao: n.ssao, autoFps: false },
      { sinReconstruir: true }
    );
  }
  if (escena.pradera && escena.pradera.setVisible) escena.pradera.setVisible(n.hierba);
  return n;
}
