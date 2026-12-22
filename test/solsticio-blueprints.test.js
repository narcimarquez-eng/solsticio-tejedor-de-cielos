import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function cargar(rel) {
  return JSON.parse(fs.readFileSync(path.join(RAIZ, rel), 'utf8'));
}

test('Blueprint 1: El Archipiélago del Solsticio cumple estructura y POIs requeridos', () => {
  const bp = cargar('mundos/archipielago-solsticio.blueprint.json');
  assert.equal(bp.size, 512);
  assert.equal(bp.water.active, true);
  assert.ok(bp.water.ocean, 'Debe activar mar oceánico FFT');
  assert.equal(bp.atmosphere.realisticWeather, true);
  assert.equal(bp.skyboxPreset, 'volumetric_clouds');
  const ids = new Set(bp.pois.map(p => p.id));
  for (const req of [
    'inicio', 'observatorio', 'arco_alba', 'muelle_sur',
    'santuario_solar', 'arco_solar', 'cascada_espejo', 'lago_espejo',
    'molino_vientos', 'torre_islote', 'caldera_fumarola', 'ruinas_caldera'
  ]) {
    assert.ok(ids.has(req), `Falta POI requerido: ${req}`);
  }
  const lago = bp.pois.find(p => p.id === 'lago_espejo');
  const casc = bp.pois.find(p => p.id === 'cascada_espejo');
  assert.equal(lago.realistic, true);
  assert.equal(lago.keepCliffs, true);
  assert.equal(casc.realistic, true);
});

test('Blueprint 2: El Umbral de las Islas Flotantes cumple estructura de arena celestial', () => {
  const bp = cargar('mundos/umbral-islas-flotantes.blueprint.json');
  assert.equal(bp.size, 320);
  assert.equal(bp.water.active, false);
  assert.equal(bp.skyboxPreset, 'pandora_golden');
  const ids = new Set(bp.pois.map(p => p.id));
  for (const req of ['inicio_cielo', 'altar_solsticio', 'arco_norte', 'arco_sur']) {
    assert.ok(ids.has(req), `Falta POI requerido: ${req}`);
  }
});
