// Texturas PBR procedurales (512×512 en canvas, cacheadas) para que protagonistas, esquife,
// astrolabio, heliostatos, monolitos corruptos y el coloso Aurelión tengan acabado de estudio
// sin depender de descargas externas ni CDN.
import * as THREE from 'three';

const cache = new Map();

function azar(sem) {
  let s = (sem >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lienzo(tam = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = tam;
  return [c, c.getContext('2d')];
}

function aTextura(canvas, { srgb = false, repX = 1, repY = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function construirSet(clave, generador, opciones = {}) {
  if (cache.has(clave)) return cache.get(clave);
  const tam = opciones.tam || 512;
  const [cMap, ctxMap] = lienzo(tam);
  const [cBump, ctxBump] = lienzo(tam);
  const [cRough, ctxRough] = lienzo(tam);
  const [cEm, ctxEm] = opciones.emissive ? lienzo(tam) : [null, null];

  generador({ tam, ctxMap, ctxBump, ctxRough, ctxEm, rng: azar(opciones.semilla || 1337) });

  const set = {
    map: aTextura(cMap, { srgb: true, repX: opciones.repX || 1, repY: opciones.repY || 1 }),
    bumpMap: aTextura(cBump, { srgb: false, repX: opciones.repX || 1, repY: opciones.repY || 1 }),
    roughnessMap: aTextura(cRough, { srgb: false, repX: opciones.repX || 1, repY: opciones.repY || 1 }),
    emissiveMap: cEm ? aTextura(cEm, { srgb: true, repX: opciones.repX || 1, repY: opciones.repY || 1 }) : null
  };
  cache.set(clave, set);
  return set;
}

export function pbrLatonCeleste() {
  return construirSet('latonCeleste', ({ tam, ctxMap, ctxBump, ctxRough, rng }) => {
    const g = ctxMap.createLinearGradient(0, 0, tam, tam);
    g.addColorStop(0, '#c89b44');
    g.addColorStop(0.5, '#f0cc75');
    g.addColorStop(1, '#9f752b');
    ctxMap.fillStyle = g; ctxMap.fillRect(0, 0, tam, tam);
    ctxBump.fillStyle = '#888'; ctxBump.fillRect(0, 0, tam, tam);
    ctxRough.fillStyle = '#484848'; ctxRough.fillRect(0, 0, tam, tam);

    // Cepillado metálico y pátina fina
    for (let i = 0; i < 420; i++) {
      const y = rng() * tam;
      const a = 0.04 + rng() * 0.08;
      ctxMap.strokeStyle = rng() > 0.5 ? `rgba(255,240,185,${a})` : `rgba(80,55,15,${a})`;
      ctxMap.beginPath(); ctxMap.moveTo(0, y); ctxMap.lineTo(tam, y + (rng() - 0.5) * 4); ctxMap.stroke();
      ctxRough.strokeStyle = `rgba(${60 + Math.floor(rng() * 70)},${60 + Math.floor(rng() * 70)},${60 + Math.floor(rng() * 70)},0.25)`;
      ctxRough.beginPath(); ctxRough.moveTo(0, y); ctxRough.lineTo(tam, y); ctxRough.stroke();
    }
    // Filigrana astrolábica grabada
    ctxMap.strokeStyle = '#6c4d19'; ctxMap.lineWidth = 3;
    ctxBump.strokeStyle = '#202020'; ctxBump.lineWidth = 4;
    ctxRough.strokeStyle = '#b0b0b0'; ctxRough.lineWidth = 4;
    for (let y = 64; y < tam; y += 128) {
      for (const ctx of [ctxMap, ctxBump, ctxRough]) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(tam, y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, y + 18); ctx.lineTo(tam, y + 18); ctx.stroke();
      }
      for (let x = 24; x < tam; x += 48) {
        ctxMap.beginPath(); ctxMap.arc(x, y + 9, 5, 0, Math.PI * 2); ctxMap.stroke();
        ctxBump.beginPath(); ctxBump.arc(x, y + 9, 5, 0, Math.PI * 2); ctxBump.stroke();
      }
    }
  }, { semilla: 101 });
}

export function pbrTunicaViajera() {
  return construirSet('tunicaViajera', ({ tam, ctxMap, ctxBump, ctxRough, rng }) => {
    ctxMap.fillStyle = '#efe4cf'; ctxMap.fillRect(0, 0, tam, tam);
    ctxBump.fillStyle = '#808080'; ctxBump.fillRect(0, 0, tam, tam);
    ctxRough.fillStyle = '#d2d2d2'; ctxRough.fillRect(0, 0, tam, tam);

    // Trama de lino tejida
    for (let i = 0; i < tam; i += 4) {
      const a = 0.06 + rng() * 0.06;
      ctxMap.fillStyle = `rgba(110,88,60,${a})`;
      ctxMap.fillRect(i, 0, 1.5, tam);
      ctxMap.fillRect(0, i, tam, 1.5);
      ctxBump.fillStyle = i % 8 === 0 ? 'rgba(200,200,200,0.35)' : 'rgba(60,60,60,0.35)';
      ctxBump.fillRect(i, 0, 2, tam);
      ctxBump.fillRect(0, i, tam, 2);
    }
    // Franjas geométricas turquesa oscuro y oro en el bajo
    const bandaY = tam * 0.72;
    ctxMap.fillStyle = '#194d58'; ctxMap.fillRect(0, bandaY, tam, tam * 0.22);
    ctxMap.fillStyle = '#dfa944'; ctxMap.fillRect(0, bandaY, tam, 8);
    ctxMap.fillRect(0, bandaY + tam * 0.22 - 8, tam, 8);
    for (let x = 0; x < tam; x += 48) {
      ctxMap.strokeStyle = '#f2ca6b'; ctxMap.lineWidth = 4;
      ctxMap.beginPath();
      ctxMap.moveTo(x, bandaY + 56);
      ctxMap.lineTo(x + 24, bandaY + 20);
      ctxMap.lineTo(x + 48, bandaY + 56);
      ctxMap.lineTo(x + 24, bandaY + 92);
      ctxMap.closePath(); ctxMap.stroke();
      ctxRough.fillStyle = '#555'; ctxRough.fillRect(x + 12, bandaY + 28, 24, 24);
    }
  }, { semilla: 202 });
}

export function pbrSedaSolar() {
  return construirSet('sedaSolar', ({ tam, ctxMap, ctxBump, ctxRough }) => {
    const g = ctxMap.createLinearGradient(0, 0, tam, tam);
    g.addColorStop(0, '#f5c25b');
    g.addColorStop(0.55, '#e89d4c');
    g.addColorStop(1, '#268a96');
    ctxMap.fillStyle = g; ctxMap.fillRect(0, 0, tam, tam);
    ctxBump.fillStyle = '#808080'; ctxBump.fillRect(0, 0, tam, tam);
    ctxRough.fillStyle = '#888888'; ctxRough.fillRect(0, 0, tam, tam);

    ctxMap.strokeStyle = 'rgba(255,244,200,0.45)'; ctxMap.lineWidth = 3;
    ctxBump.strokeStyle = '#d0d0d0'; ctxBump.lineWidth = 4;
    for (let x = 32; x < tam; x += 64) {
      ctxMap.beginPath(); ctxMap.moveTo(x, 0); ctxMap.lineTo(x * 0.7 + 40, tam); ctxMap.stroke();
      ctxBump.beginPath(); ctxBump.moveTo(x, 0); ctxBump.lineTo(x * 0.7 + 40, tam); ctxBump.stroke();
    }
    ctxMap.strokeStyle = 'rgba(255,232,155,0.85)'; ctxMap.lineWidth = 5;
    ctxMap.beginPath(); ctxMap.arc(tam * 0.5, tam * 0.45, 92, 0, Math.PI * 2); ctxMap.stroke();
    ctxMap.beginPath(); ctxMap.arc(tam * 0.5, tam * 0.45, 58, 0, Math.PI * 2); ctxMap.stroke();
  }, { semilla: 303 });
}

export function pbrMarmolTallado() {
  return construirSet('marmolTallado', ({ tam, ctxMap, ctxBump, ctxRough, rng }) => {
    ctxMap.fillStyle = '#d9cfb8'; ctxMap.fillRect(0, 0, tam, tam);
    ctxBump.fillStyle = '#909090'; ctxBump.fillRect(0, 0, tam, tam);
    ctxRough.fillStyle = '#a0a0a0'; ctxRough.fillRect(0, 0, tam, tam);

    // Vetas cálidas
    for (let v = 0; v < 26; v++) {
      let x = rng() * tam, y = 0;
      ctxMap.strokeStyle = `rgba(${150 + Math.floor(rng() * 40)},${132 + Math.floor(rng() * 35)},${102 + Math.floor(rng() * 30)},${0.18 + rng() * 0.22})`;
      ctxMap.lineWidth = 1.5 + rng() * 5;
      ctxMap.beginPath(); ctxMap.moveTo(x, y);
      for (let s = 0; s < 12; s++) {
        x += (rng() - 0.5) * 70;
        y += tam / 11;
        ctxMap.lineTo(x, y);
      }
      ctxMap.stroke();
    }
    // Juntas de sillares e incrustación dorada
    ctxMap.strokeStyle = '#948369'; ctxMap.lineWidth = 5;
    ctxBump.strokeStyle = '#262626'; ctxBump.lineWidth = 7;
    for (let y = 0; y <= tam; y += 128) {
      ctxMap.beginPath(); ctxMap.moveTo(0, y); ctxMap.lineTo(tam, y); ctxMap.stroke();
      ctxBump.beginPath(); ctxBump.moveTo(0, y); ctxBump.lineTo(tam, y); ctxBump.stroke();
    }
    ctxMap.strokeStyle = 'rgba(224,180,82,0.55)'; ctxMap.lineWidth = 3;
    ctxMap.strokeRect(24, 24, tam - 48, tam - 48);
  }, { semilla: 404, repX: 1, repY: 1 });
}

export function pbrObsidianaCorrupta() {
  return construirSet('obsidianaCorrupta', ({ tam, ctxMap, ctxBump, ctxRough, ctxEm, rng }) => {
    ctxMap.fillStyle = '#18141f'; ctxMap.fillRect(0, 0, tam, tam);
    ctxBump.fillStyle = '#606060'; ctxBump.fillRect(0, 0, tam, tam);
    ctxRough.fillStyle = '#5a5a5a'; ctxRough.fillRect(0, 0, tam, tam);
    ctxEm.fillStyle = '#000000'; ctxEm.fillRect(0, 0, tam, tam);

    // Facetas de basalto
    for (let i = 0; i < 65; i++) {
      const cx = rng() * tam, cy = rng() * tam, r = 18 + rng() * 52;
      ctxMap.fillStyle = `rgba(${28 + Math.floor(rng() * 24)},${22 + Math.floor(rng() * 22)},${38 + Math.floor(rng() * 28)},0.45)`;
      ctxMap.beginPath(); ctxMap.arc(cx, cy, r, 0, Math.PI * 2); ctxMap.fill();
      ctxRough.fillStyle = `rgba(${70 + Math.floor(rng() * 80)},${70 + Math.floor(rng() * 80)},${70 + Math.floor(rng() * 80)},0.4)`;
      ctxRough.beginPath(); ctxRough.arc(cx, cy, r, 0, Math.PI * 2); ctxRough.fill();
    }
    // Grietas incandescentes ámbar-carmesí
    for (let k = 0; k < 14; k++) {
      let x = rng() * tam, y = rng() * tam;
      ctxBump.strokeStyle = '#101010'; ctxBump.lineWidth = 6;
      ctxEm.strokeStyle = k % 2 === 0 ? '#ff5524' : '#ff2f6a'; ctxEm.lineWidth = 4;
      ctxMap.strokeStyle = '#ff6d36'; ctxMap.lineWidth = 2;
      for (const ctx of [ctxBump, ctxEm, ctxMap]) {
        ctx.beginPath(); ctx.moveTo(x, y);
      }
      for (let s = 0; s < 6; s++) {
        x += (rng() - 0.5) * 90; y += (rng() - 0.5) * 90;
        for (const ctx of [ctxBump, ctxEm, ctxMap]) ctx.lineTo(x, y);
      }
      for (const ctx of [ctxBump, ctxEm, ctxMap]) ctx.stroke();
    }
  }, { semilla: 505, emissive: true });
}

export function pbrMaderaEsquife() {
  return construirSet('maderaEsquife', ({ tam, ctxMap, ctxBump, ctxRough, rng }) => {
    ctxMap.fillStyle = '#6c4327'; ctxMap.fillRect(0, 0, tam, tam);
    ctxBump.fillStyle = '#888888'; ctxBump.fillRect(0, 0, tam, tam);
    ctxRough.fillStyle = '#9c9c9c'; ctxRough.fillRect(0, 0, tam, tam);

    const tablones = 8, alto = tam / tablones;
    for (let p = 0; p < tablones; p++) {
      const y0 = p * alto;
      const tono = Math.floor((rng() - 0.5) * 26);
      ctxMap.fillStyle = `rgb(${112 + tono},${68 + Math.floor(tono * 0.7)},${38 + Math.floor(tono * 0.5)})`;
      ctxMap.fillRect(0, y0 + 2, tam, alto - 4);
      for (let v = 0; v < 22; v++) {
        const y = y0 + 4 + rng() * (alto - 8);
        ctxMap.strokeStyle = `rgba(52,28,14,${0.18 + rng() * 0.16})`;
        ctxMap.beginPath(); ctxMap.moveTo(0, y); ctxMap.lineTo(tam, y + (rng() - 0.5) * 6); ctxMap.stroke();
      }
      ctxBump.fillStyle = '#181818'; ctxBump.fillRect(0, y0, tam, 3);
      // Remaches de latón
      ctxMap.fillStyle = '#deb157';
      ctxRough.fillStyle = '#404040';
      for (let rx = 24; rx < tam; rx += 128) {
        ctxMap.beginPath(); ctxMap.arc(rx, y0 + alto * 0.5, 4, 0, Math.PI * 2); ctxMap.fill();
        ctxRough.beginPath(); ctxRough.arc(rx, y0 + alto * 0.5, 4, 0, Math.PI * 2); ctxRough.fill();
      }
    }
  }, { semilla: 606 });
}

export function pbrEscamasAurelion() {
  return construirSet('escamasAurelion', ({ tam, ctxMap, ctxBump, ctxRough, ctxEm }) => {
    ctxMap.fillStyle = '#1d1930'; ctxMap.fillRect(0, 0, tam, tam);
    ctxBump.fillStyle = '#404040'; ctxBump.fillRect(0, 0, tam, tam);
    ctxRough.fillStyle = '#606060'; ctxRough.fillRect(0, 0, tam, tam);
    ctxEm.fillStyle = '#000000'; ctxEm.fillRect(0, 0, tam, tam);

    const stepX = 64, stepY = 54;
    for (let row = -1; row < tam / stepY + 2; row++) {
      for (let col = -1; col < tam / stepX + 2; col++) {
        const cx = col * stepX + (row % 2 === 0 ? 0 : stepX * 0.5);
        const cy = row * stepY;
        const grad = ctxMap.createRadialGradient(cx, cy - 8, 6, cx, cy, 38);
        grad.addColorStop(0, '#5a4388');
        grad.addColorStop(0.7, '#292046');
        grad.addColorStop(1, '#d8aa4e');
        ctxMap.fillStyle = grad;
        ctxMap.beginPath(); ctxMap.arc(cx, cy, 34, 0, Math.PI * 2); ctxMap.fill();
        ctxMap.strokeStyle = '#e5bd61'; ctxMap.lineWidth = 2.5; ctxMap.stroke();

        ctxBump.fillStyle = '#d4d4d4';
        ctxBump.beginPath(); ctxBump.arc(cx, cy - 4, 29, 0, Math.PI * 2); ctxBump.fill();
        ctxEm.strokeStyle = '#6d44b8'; ctxEm.lineWidth = 2;
        ctxEm.beginPath(); ctxEm.arc(cx, cy, 32, 0.15 * Math.PI, 0.85 * Math.PI); ctxEm.stroke();
      }
    }
  }, { semilla: 707, emissive: true });
}
