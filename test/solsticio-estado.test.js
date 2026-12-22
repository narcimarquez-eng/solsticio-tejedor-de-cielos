import test from 'node:test';
import assert from 'node:assert/strict';
import {
  crearEstadoInicial,
  calcularMejoras,
  activarAfinacion,
  ajustarHoraEstado,
  esNocheEstado,
  esHoraDorada,
  estanPuentesLavaSolidos,
  recogerFragmento,
  despertarSantuario,
  rotarHeliostato,
  resolverCadenaHeliostatos,
  activarResonador,
  cruzarAnilloViento,
  destruirMonolito,
  avanzarJefe,
  serializarEstado,
  deserializarEstado,
  avanzarTemporizadores
} from '../juego/estado.js';

test('estado inicial y ciclos día/noche/hora dorada', () => {
  const e = crearEstadoInicial();
  assert.equal(e.mapaActual, 'archipielago');
  assert.equal(e.portalAbierto, false);
  assert.equal(esHoraDorada(16.4), true);
  assert.equal(esNocheEstado(16.4), false);
  assert.equal(esNocheEstado(22.5), true);
  assert.equal(esHoraDorada(22.5), false);
  ajustarHoraEstado(e, 26.5);
  assert.equal(e.hora, 2.5);
});

test('alquimia climática y enfriamiento de puentes de basalto', () => {
  const e = crearEstadoInicial();
  assert.equal(estanPuentesLavaSolidos(e), false);
  activarAfinacion(e, 'tormenta');
  assert.equal(e.clima, 'tormenta');
  assert.equal(estanPuentesLavaSolidos(e), true);
  activarAfinacion(e, 'sol');
  assert.equal(e.clima, 'despejado');
  assert.equal(estanPuentesLavaSolidos(e), true); // se mantiene frío 18s
  avanzarTemporizadores(e, 20);
  assert.equal(estanPuentesLavaSolidos(e), false);
});

test('solucionador geométrico de heliostatos', () => {
  const p1 = { x: 0, y: 0, z: 0 };
  const p2 = { x: 10, y: 0, z: 0 }; // rumbo +90°
  const p3 = { x: 10, y: 0, z: 10 }; // rumbo 0°
  const pilar = { x: 0, y: 0, z: 10 }; // rumbo 270°
  const espejos = [
    { pos: p1, angulo: 90 },
    { pos: p2, angulo: 0 },
    { pos: p3, angulo: 270 }
  ];
  const rOk = resolverCadenaHeliostatos(espejos, 16.4, pilar);
  assert.equal(rOk.ok, true);
  assert.equal(rOk.segmentos.length, 3);

  const rNoche = resolverCadenaHeliostatos(espejos, 23, pilar);
  assert.equal(rNoche.ok, false);
  assert.equal(rNoche.motivo, 'noche');

  espejos[1].angulo = 120;
  const rDes = resolverCadenaHeliostatos(espejos, 16.4, pilar);
  assert.equal(rDes.ok, false);
  assert.deepEqual(rDes.espejosAlineados, [true, false, true]);

  const e = crearEstadoInicial();
  e.heliostatos[0] = 75;
  const snap = rotarHeliostato(e, 0, 12, 90);
  assert.equal(snap, 90);
});

test('fragmentos de estrella y mejoras progresivas de vuelo/sonar', () => {
  const e = crearEstadoInicial();
  const base = calcularMejoras(0);
  assert.equal(base.nivel, 0);
  recogerFragmento(e, 'f1');
  recogerFragmento(e, 'f1'); // duplicado ignorado
  assert.equal(e.fragmentos.length, 1);
  recogerFragmento(e, 'f2');
  const r3 = recogerFragmento(e, 'f3');
  assert.equal(r3.mejoras.nivel, 1);
  assert.ok(r3.mejoras.multiplicadorVelocidadVuelo > base.multiplicadorVelocidadVuelo);
  assert.ok(r3.mejoras.radioSonar > base.radioSonar);
});

test('progresión de 4 santuarios, resonadores nocturnos, anillos y monolitos', () => {
  const e = crearEstadoInicial();
  e.hora = 12;
  assert.equal(activarResonador(e, 0).ok, false);
  e.hora = 22.5;
  assert.equal(activarResonador(e, 0).ok, true);
  assert.equal(activarResonador(e, 1).ok, true);
  assert.equal(activarResonador(e, 2).todosActivos, true);

  for (let i = 0; i < 4; i++) assert.equal(cruzarAnilloViento(e, i).completo, false);
  assert.equal(cruzarAnilloViento(e, 4).completo, true);

  assert.equal(destruirMonolito(e, 0).todosDestruidos, false);
  assert.equal(destruirMonolito(e, 1).todosDestruidos, false);
  assert.equal(destruirMonolito(e, 2).todosDestruidos, true);

  despertarSantuario(e, 'sol');
  despertarSantuario(e, 'marea');
  despertarSantuario(e, 'viento');
  assert.equal(e.portalAbierto, false);
  despertarSantuario(e, 'tormenta');
  assert.equal(e.portalAbierto, true);
});

test('máquina de estados de 3 fases de Aurelión', () => {
  const e = crearEstadoInicial();
  assert.equal(avanzarJefe(e, 'dano_fase1', 20).cambio, false); // escudo activo
  avanzarJefe(e, 'prisma_cargado', 0);
  assert.equal(avanzarJefe(e, 'prisma_cargado', 1).evento, 'escudo_roto');
  assert.equal(e.jefe.escudoSolar, false);
  assert.equal(avanzarJefe(e, 'dano_fase1', 25).evento, 'fase_2');
  assert.equal(e.jefe.fase, 2);

  avanzarJefe(e, 'nucleo_roto', 0);
  avanzarJefe(e, 'nucleo_roto', 1);
  avanzarJefe(e, 'nucleo_roto', 2);
  assert.equal(avanzarJefe(e, 'nucleo_roto', 3).evento, 'fase_3');
  assert.equal(e.jefe.fase, 3);
  assert.equal(avanzarJefe(e, 'resonar_victoria').derrotado, true);
});

test('serialización y deserialización segura', () => {
  const e = crearEstadoInicial();
  despertarSantuario(e, 'sol');
  recogerFragmento(e, 'frag_0');
  ajustarHoraEstado(e, 21.3);
  const texto = serializarEstado(e);
  const rec = deserializarEstado(texto);
  assert.equal(rec.santuarios.sol, true);
  assert.deepEqual(rec.fragmentos, ['frag_0']);
  assert.equal(rec.hora, 21.3);
  assert.equal(deserializarEstado('no-json'), null);
});
