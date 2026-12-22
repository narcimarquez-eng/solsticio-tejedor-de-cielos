// Lógica pura de estado para «Solsticio: El Tejedor de Cielos» (sin DOM ni Three.js).
// Toda la progresión, el solucionador de heliostatos, el ciclo elemental, las fases del coloso
// y la persistencia en localStorage se prueban de forma determinista en test/solsticio-estado.test.js.

export const CLAVE_GUARDADO = 'solsticio.partida.v1';
export const VERSION_GUARDADO = 1;

export const AFINACIONES = ['sol', 'viento', 'tormenta', 'eco'];
export const SANTUARIOS = ['sol', 'marea', 'viento', 'tormenta'];
export const TOTAL_FRAGMENTOS = 12;
export const TOTAL_RESONADORES = 3;
export const TOTAL_ANILLOS_VIENTO = 5;
export const TOTAL_MONOLITOS = 3;
export const TOTAL_NUCLEOS_JEFE = 4;
export const TOLERANCIA_HELIOSTATO_GRADOS = 16;

export const MAPAS = {
  archipielago: {
    id: 'archipielago',
    nombre: 'El Archipiélago del Solsticio',
    blueprint: 'mundos/archipielago-solsticio.blueprint.json'
  },
  umbral: {
    id: 'umbral',
    nombre: 'El Umbral de las Islas Flotantes',
    blueprint: 'mundos/umbral-islas-flotantes.blueprint.json'
  }
};

export const REGIONES_ARCHIPIELAGO = [
  { id: 'observatorio', nombre: 'Cumbre del Astrolabio', sub: 'Donde convergen los cuatro horizontes', x: 0, z: 0, r: 78 },
  { id: 'solar', nombre: 'Valle de los Espejos Solares', sub: 'Alinea la luz dorada del atardecer', x: 148, z: 8, r: 68 },
  { id: 'cala', nombre: 'Cala de la Cascada Espejo', sub: 'Bajo la luna hablan los ecos del agua', x: -148, z: 22, r: 72 },
  { id: 'islote', nombre: 'Islote de los Vientos', sub: 'Cabalga las corrientes sobre el mar', x: -118, z: 160, r: 62 },
  { id: 'caldera', nombre: 'Caldera del Relámpago', sub: 'La tormenta enfría la piedra ardiente', x: 8, z: -162, r: 68 }
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap24 = h => (((Number(h) || 0) % 24) + 24) % 24;
const normDeg = d => (((Number(d) || 0) % 360) + 360) % 360;

export function diffAnguloGrados(a, b) {
  let d = normDeg(a) - normDeg(b);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function factorHoraDorada(hora) {
  const h = wrap24(hora);
  // Mañana dorada (6.2..9.4) y tarde dorada (15.0..18.2)
  const manana = Math.max(0, 1 - Math.abs(h - 7.8) / 1.8);
  const tarde = Math.max(0, 1 - Math.abs(h - 16.4) / 2.0);
  const f = Math.max(manana, tarde);
  return f * f * (3 - 2 * f);
}

export function factorNoche(hora) {
  const h = wrap24(hora);
  if (h >= 19.6 || h <= 5.2) return 1;
  if (h > 17.8 && h < 19.6) {
    const t = (h - 17.8) / 1.8;
    return t * t * (3 - 2 * t);
  }
  if (h > 5.2 && h < 6.8) {
    const t = 1 - (h - 5.2) / 1.6;
    return t * t * (3 - 2 * t);
  }
  return 0;
}

export function esNocheEstado(hora) {
  return factorNoche(hora) >= 0.45;
}

export function esHoraDorada(hora) {
  return factorHoraDorada(hora) >= 0.35;
}

export function crearJefeInicial() {
  return {
    fase: 1,
    vida: 100,
    vidaMax: 100,
    escudoSolar: true,
    prismasCargados: [false, false],
    nucleosRestantes: TOTAL_NUCLEOS_JEFE,
    nucleosRotos: [false, false, false, false],
    anillosFinales: 0,
    derrotado: false
  };
}

export function crearEstadoInicial() {
  return {
    version: VERSION_GUARDADO,
    mapaActual: 'archipielago',
    afinacion: 'sol',
    hora: 16.2,
    clima: 'despejado',
    viento: 0.42,
    lluviaEnfriamiento: 0,
    cargaRayo: 0,
    ventanaRayo: 0,
    energiaAlquimica: 100,
    santuarios: { sol: false, marea: false, viento: false, tormenta: false },
    fragmentos: [],
    heliostatos: [0, 0, 0], // ángulos en grados (ajustables en pasos de 30°)
    espectrosSolares: 2,
    resonadores: [false, false, false],
    molinoLiberado: false,
    anillosViento: [],
    monolitos: [false, false, false],
    espectrosTormenta: 2,
    faunaArmonizada: [],
    ciervoBendecido: false,
    portalAbierto: false,
    regionesDescubiertas: ['observatorio'],
    tiempoJugado: 0,
    jefe: crearJefeInicial()
  };
}

export function contarSantuarios(estado) {
  const s = (estado && estado.santuarios) || {};
  return SANTUARIOS.reduce((acc, id) => acc + (s[id] ? 1 : 0), 0);
}

export function todosSantuariosDespiertos(estado) {
  return contarSantuarios(estado) === SANTUARIOS.length;
}

export function calcularMejoras(cantidadFragmentos) {
  const n = clamp(Math.floor(Number(cantidadFragmentos) || 0), 0, TOTAL_FRAGMENTOS);
  const nivel = Math.floor(n / 3); // 0..4
  return {
    nivel,
    fragmentos: n,
    multiplicadorVelocidadVuelo: 1 + nivel * 0.14,
    multiplicadorSustentacion: 1 + nivel * 0.16,
    radioSonar: 95 + nivel * 18,
    brilloEstela: 0.55 + nivel * 0.25,
    siguienteNivelEn: nivel >= 4 ? 0 : (nivel + 1) * 3 - n
  };
}

export function activarAfinacion(estado, id) {
  if (!estado || !AFINACIONES.includes(id)) return { ok: false, motivo: 'afinacion_invalida' };
  estado.afinacion = id;
  if (id === 'sol') {
    estado.clima = 'despejado';
    estado.viento = 0.28;
  } else if (id === 'viento') {
    estado.clima = 'despejado';
    estado.viento = 0.88;
  } else if (id === 'tormenta') {
    estado.clima = 'tormenta';
    estado.viento = 0.84;
    estado.lluviaEnfriamiento = Math.max(estado.lluviaEnfriamiento || 0, 18);
  }
  return { ok: true, afinacion: id };
}

export function ajustarHoraEstado(estado, hora) {
  estado.hora = Math.round(wrap24(hora) * 100) / 100;
  return estado.hora;
}

export function avanzarTemporizadores(estado, dt) {
  const paso = Math.max(0, Number(dt) || 0);
  estado.tiempoJugado = (estado.tiempoJugado || 0) + paso;
  if (estado.clima === 'tormenta' || estado.clima === 'lluvia') {
    estado.lluviaEnfriamiento = Math.max(estado.lluviaEnfriamiento || 0, 18);
  } else if (estado.lluviaEnfriamiento > 0) {
    estado.lluviaEnfriamiento = Math.max(0, estado.lluviaEnfriamiento - paso);
  }
  if (estado.ventanaRayo > 0) {
    estado.ventanaRayo = Math.max(0, estado.ventanaRayo - paso);
  }
  if (estado.cargaRayo > 0 && estado.clima !== 'tormenta') {
    estado.cargaRayo = Math.max(0, estado.cargaRayo - paso * 0.04);
  }
  estado.energiaAlquimica = clamp((estado.energiaAlquimica || 0) + paso * 14, 0, 100);
}

export function estanPuentesLavaSolidos(estado) {
  return (estado.lluviaEnfriamiento || 0) > 0.25 || estado.clima === 'tormenta' || estado.clima === 'lluvia' || !!(estado.santuarios && estado.santuarios.tormenta);
}

export function recogerFragmento(estado, id) {
  if (!id || typeof id !== 'string') return { ok: false, motivo: 'id_invalido' };
  if (!Array.isArray(estado.fragmentos)) estado.fragmentos = [];
  if (estado.fragmentos.includes(id)) return { ok: false, yaRecogido: true, total: estado.fragmentos.length };
  estado.fragmentos.push(id);
  const mejoras = calcularMejoras(estado.fragmentos.length);
  return { ok: true, id, total: estado.fragmentos.length, mejoras };
}

export function despertarSantuario(estado, id) {
  if (!SANTUARIOS.includes(id)) return { ok: false, motivo: 'santuario_invalido' };
  const ya = !!estado.santuarios[id];
  estado.santuarios[id] = true;
  if (todosSantuariosDespiertos(estado)) {
    estado.portalAbierto = true;
  }
  return {
    ok: !ya,
    yaDespierto: ya,
    total: contarSantuarios(estado),
    portalAbierto: !!estado.portalAbierto
  };
}

export function rotarHeliostato(estado, indice, paso = 30, objetivo = null) {
  if (indice < 0 || indice >= 3) return null;
  if (!Array.isArray(estado.heliostatos)) estado.heliostatos = [0, 0, 0];
  let ang = normDeg((estado.heliostatos[indice] || 0) + paso);
  // Encaje magnético suave cerca del ángulo ideal para que resulte táctil y satisfactorio
  if (objetivo != null && Math.abs(diffAnguloGrados(ang, objetivo)) <= TOLERANCIA_HELIOSTATO_GRADOS * 0.72) {
    ang = normDeg(objetivo);
  }
  estado.heliostatos[indice] = ang;
  return ang;
}

// Solucionador geométrico puro de la cadena de 3 heliostatos solares.
// Cada espejo recibe el haz y apunta hacia el siguiente punto si su rotación `angulo`
// coincide con `anguloIdeal` (±TOLERANCIA_HELIOSTATO_GRADOS).
// Requiere que el sol esté en ventana útil (elevación baja/media diurna o factorHoraDorada >= 0.3).
export function resolverCadenaHeliostatos(espejos, hora, objetivoPilar) {
  const lista = Array.isArray(espejos) ? espejos : [];
  const fDorada = factorHoraDorada(hora);
  const fNoche = factorNoche(hora);
  const elevAprox = Math.sin(((wrap24(hora) - 6) / 12) * Math.PI) * 70;
  const activoSol = fNoche < 0.35 && elevAprox >= 7 && (fDorada >= 0.25 || elevAprox <= 42);

  const espejosAlineados = [];
  const segmentos = [];
  let cadenaViva = activoSol;

  for (let i = 0; i < lista.length; i++) {
    const e = lista[i];
    const destino = i < lista.length - 1 ? lista[i + 1].pos : objetivoPilar;
    const ideal = e.anguloIdeal != null
      ? e.anguloIdeal
      : normDeg((Math.atan2(destino.x - e.pos.x, destino.z - e.pos.z) * 180) / Math.PI);
    const diff = Math.abs(diffAnguloGrados(e.angulo, ideal));
    const alineado = diff <= TOLERANCIA_HELIOSTATO_GRADOS;
    espejosAlineados.push(alineado);

    if (cadenaViva) {
      if (alineado) {
        segmentos.push({ desde: e.pos, hasta: destino, activo: true, idx: i });
      } else {
        // Haz desviado de 14 m en la dirección real del espejo para dar feedback visual inmediato
        const rad = (normDeg(e.angulo) * Math.PI) / 180;
        const dir = { x: e.pos.x + Math.sin(rad) * 16, y: (e.pos.y || 0) + 0.2, z: e.pos.z + Math.cos(rad) * 16 };
        segmentos.push({ desde: e.pos, hasta: dir, activo: false, idx: i });
        cadenaViva = false;
      }
    }
  }

  return {
    ok: lista.length > 0 && activoSol && espejosAlineados.every(Boolean),
    activoSol,
    elevacionSol: Math.round(elevAprox * 10) / 10,
    factorDorada: Math.round(fDorada * 100) / 100,
    espejosAlineados,
    segmentos,
    motivo: !activoSol
      ? (fNoche >= 0.35 ? 'noche' : 'sol_muy_alto')
      : (espejosAlineados.every(Boolean) ? 'alineado' : 'desalineado')
  };
}

export function activarResonador(estado, indice) {
  if (!esNocheEstado(estado.hora)) {
    return { ok: false, motivo: 'requiere_noche', todosActivos: false };
  }
  if (indice < 0 || indice >= TOTAL_RESONADORES) {
    return { ok: false, motivo: 'indice_invalido', todosActivos: false };
  }
  if (!Array.isArray(estado.resonadores)) estado.resonadores = [false, false, false];
  const ya = !!estado.resonadores[indice];
  estado.resonadores[indice] = true;
  const todosActivos = estado.resonadores.every(Boolean);
  return { ok: !ya, yaActivo: ya, todosActivos, motivo: ya ? 'ya_activo' : 'activado' };
}

export function cruzarAnilloViento(estado, indice) {
  if (indice < 0 || indice >= TOTAL_ANILLOS_VIENTO) return { ok: false, motivo: 'indice_invalido' };
  if (!Array.isArray(estado.anillosViento)) estado.anillosViento = [];
  const nuevo = !estado.anillosViento.includes(indice);
  if (nuevo) estado.anillosViento.push(indice);
  const total = estado.anillosViento.length;
  return { ok: nuevo, total, completo: total >= TOTAL_ANILLOS_VIENTO };
}

export function destruirMonolito(estado, indice) {
  if (indice < 0 || indice >= TOTAL_MONOLITOS) return { ok: false, motivo: 'indice_invalido' };
  if (!Array.isArray(estado.monolitos)) estado.monolitos = [false, false, false];
  const ya = !!estado.monolitos[indice];
  estado.monolitos[indice] = true;
  const restantes = estado.monolitos.filter(v => !v).length;
  return { ok: !ya, restantes, todosDestruidos: restantes === 0 };
}

export function avanzarJefe(estado, evento, valor) {
  if (!estado.jefe) estado.jefe = crearJefeInicial();
  const j = estado.jefe;
  if (j.derrotado) return { cambio: false, fase: j.fase, derrotado: true };

  if (evento === 'prisma_cargado') {
    const idx = clamp(Math.floor(valor || 0), 0, 1);
    j.prismasCargados[idx] = true;
    if (j.escudoSolar && j.prismasCargados[0] && j.prismasCargados[1]) {
      j.escudoSolar = false;
      j.vida = Math.min(j.vida, 78);
      return { cambio: true, evento: 'escudo_roto', fase: j.fase };
    }
    return { cambio: true, evento: 'prisma_cargado', fase: j.fase };
  }

  if (evento === 'dano_fase1') {
    if (j.escudoSolar) return { cambio: false, motivo: 'escudo_activo', fase: j.fase };
    j.vida = Math.max(0, j.vida - (Number(valor) || 14));
    if (j.fase === 1 && j.vida <= 64) {
      j.fase = 2;
      j.vida = 64;
      return { cambio: true, evento: 'fase_2', fase: 2 };
    }
    return { cambio: true, evento: 'dano', fase: j.fase, vida: j.vida };
  }

  if (evento === 'nucleo_roto') {
    const idx = clamp(Math.floor(valor || 0), 0, TOTAL_NUCLEOS_JEFE - 1);
    if (j.nucleosRotos[idx]) return { cambio: false, motivo: 'ya_roto', fase: j.fase };
    j.nucleosRotos[idx] = true;
    j.nucleosRestantes = j.nucleosRotos.filter(v => !v).length;
    j.vida = Math.max(18, 22 + j.nucleosRestantes * 10);
    if (j.nucleosRestantes === 0) {
      j.fase = 3;
      j.vida = 22;
      return { cambio: true, evento: 'fase_3', fase: 3 };
    }
    return { cambio: true, evento: 'nucleo_roto', fase: j.fase, nucleosRestantes: j.nucleosRestantes };
  }

  if (evento === 'anillo_final') {
    if (j.fase !== 3) return { cambio: false, fase: j.fase };
    j.anillosFinales = Math.max(j.anillosFinales, (Number(valor) || 0) + 1);
    return { cambio: true, evento: 'anillo_final', anillosFinales: j.anillosFinales, fase: 3 };
  }

  if (evento === 'resonar_victoria') {
    if (j.fase < 3) return { cambio: false, fase: j.fase };
    j.vida = 0;
    j.derrotado = true;
    return { cambio: true, evento: 'victoria', derrotado: true, fase: 3 };
  }

  return { cambio: false, fase: j.fase };
}

export function serializarEstado(estado) {
  return JSON.stringify(estado);
}

export function deserializarEstado(texto) {
  if (!texto || typeof texto !== 'string') return null;
  try {
    const datos = JSON.parse(texto);
    if (!datos || typeof datos !== 'object') return null;
    const base = crearEstadoInicial();
    const out = Object.assign({}, base, datos);
    out.santuarios = Object.assign({}, base.santuarios, datos.santuarios || {});
    out.fragmentos = Array.isArray(datos.fragmentos) ? [...new Set(datos.fragmentos.filter(x => typeof x === 'string'))] : [];
    out.heliostatos = Array.isArray(datos.heliostatos) && datos.heliostatos.length === 3 ? datos.heliostatos.map(normDeg) : [0, 0, 0];
    out.resonadores = Array.isArray(datos.resonadores) && datos.resonadores.length === 3 ? datos.resonadores.map(Boolean) : [false, false, false];
    out.anillosViento = Array.isArray(datos.anillosViento) ? [...new Set(datos.anillosViento.filter(n => Number.isInteger(n) && n >= 0 && n < TOTAL_ANILLOS_VIENTO))] : [];
    out.monolitos = Array.isArray(datos.monolitos) && datos.monolitos.length === 3 ? datos.monolitos.map(Boolean) : [false, false, false];
    out.faunaArmonizada = Array.isArray(datos.faunaArmonizada) ? [...new Set(datos.faunaArmonizada)] : [];
    out.regionesDescubiertas = Array.isArray(datos.regionesDescubiertas) ? [...new Set(datos.regionesDescubiertas)] : ['observatorio'];
    out.hora = Math.round(wrap24(datos.hora != null ? datos.hora : base.hora) * 100) / 100;
    out.afinacion = AFINACIONES.includes(datos.afinacion) ? datos.afinacion : 'sol';
    out.mapaActual = MAPAS[datos.mapaActual] ? datos.mapaActual : 'archipielago';
    out.jefe = Object.assign(crearJefeInicial(), datos.jefe || {});
    out.portalAbierto = todosSantuariosDespiertos(out);
    return out;
  } catch (e) {
    return null;
  }
}

export function guardarPartida(estado, almacen = globalThis.localStorage) {
  try {
    almacen.setItem(CLAVE_GUARDADO, serializarEstado(estado));
    return true;
  } catch (e) {
    return false;
  }
}

export function cargarPartida(almacen = globalThis.localStorage) {
  try {
    const raw = almacen.getItem(CLAVE_GUARDADO);
    return deserializarEstado(raw);
  } catch (e) {
    return null;
  }
}

export function borrarPartida(almacen = globalThis.localStorage) {
  try {
    almacen.removeItem(CLAVE_GUARDADO);
    return true;
  } catch (e) {
    return false;
  }
}
