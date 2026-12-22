// Mapa 1: «El Archipiélago del Solsticio» — capa jugable anclada por _bpId a los POIs del Blueprint.
// Integra los 4 Santuarios Elementales (Sol, Marea, Viento, Tempestad), 12 Fragmentos de Estrella,
// el Observatorio del Solsticio con sus 4 anillos celestiales, el Portal al Umbral,
// puentes lunares nocturnos, puentes de basalto enfriados por la lluvia, heliostatos reflectantes,
// resonadores de eco, el Ciervo de Luz, pararrayos vivos, térmicas y anillos aéreos.
import * as THREE from 'three';
import { pbrLatonCeleste, pbrMarmolTallado, pbrObsidianaCorrupta } from './pbr-procedural.js';
import {
  crearMatHazSolar, crearMatTermica, crearMatPuenteLunar,
  crearMatPortalSolsticio, crearMatLavaBasalto
} from './shaders.js';
import {
  resolverCadenaHeliostatos, rotarHeliostato, activarResonador,
  cruzarAnilloViento, destruirMonolito, recogerFragmento,
  despertarSantuario, estanPuentesLavaSolidos, factorNoche, esNocheEstado
} from './estado.js';

export class MapaArchipielago {
  constructor(o) {
    this.E = o.E;
    this.esc = o.esc;
    this.scene = o.scene;
    this.escena = o.escena;
    this.estado = o.estado;
    this.prota = o.prota;
    this.vfx = o.vfx;
    this.audio = o.audio;
    this.clima = o.clima;
    this.alAviso = o.alAviso || (() => {});
    this.alSantuario = o.alSantuario || (() => {});
    this.alEntrarPortal = o.alEntrarPortal || (() => {});
    this.alFragmento = o.alFragmento || (() => {});

    this.grupo = new THREE.Group();
    this.grupo.name = 'mapa1-archipielago';
    this.scene.add(this.grupo);

    this.t = 0;
    this.interactuables = [];
    this.fragmentosMeshes = [];
    this.espectros = [];
    this.anillosVisuales = [];
    this.heliostatos = [];
    this.hacesSolares = [];
    this.resonadores = [];
    this.pararrayos = [];
    this.monolitos = [];
    this.puentesLunares = [];
    this.puentesLava = [];
    this.termicasVisuales = [];
    this.pilaresEstado = {};
    this._haceRayo = false;

    const mLaton = pbrLatonCeleste();
    const mMarmol = pbrMarmolTallado();
    const mObs = pbrObsidianaCorrupta();
    this.matLaton = new THREE.MeshStandardMaterial({
      map: mLaton.map, bumpMap: mLaton.bumpMap, bumpScale: 0.025,
      roughnessMap: mLaton.roughnessMap, roughness: 0.32, metalness: 0.92
    });
    this.matMarmol = new THREE.MeshStandardMaterial({
      map: mMarmol.map, bumpMap: mMarmol.bumpMap, bumpScale: 0.03,
      roughnessMap: mMarmol.roughnessMap, roughness: 0.72, metalness: 0.08
    });
    this.matObs = new THREE.MeshStandardMaterial({
      map: mObs.map, bumpMap: mObs.bumpMap, bumpScale: 0.04,
      roughnessMap: mObs.roughnessMap, emissiveMap: mObs.emissiveMap,
      emissive: new THREE.Color('#ff4824'), emissiveIntensity: 1.4, roughness: 0.55, metalness: 0.25
    });

    this._localizar();
    this._crearObservatorio();
    this._crearSantuarioSolar();
    this._crearSantuarioMarea();
    this._crearSantuarioViento();
    this._crearSantuarioTormenta();
    this._crearTermicasGlobales();
    this._crearFragmentos();
    this._conectarRayos();
    this._restaurarEstadoVisual();
  }

  _y(x, z) { return this.E.alturaEn(this.esc, x, z); }
  _poi(id, xDef, zDef) {
    const el = (this.esc.elementos || []).find(e => e.props && e.props._bpId === id);
    const x = el ? el.x : xDef;
    const z = el ? el.z : zDef;
    return { x, z, y: this._y(x, z) };
  }

  _localizar() {
    this.obsPos = this._poi('observatorio', 0, -6);
    this.spawnPos = this._poi('inicio', 0, 58);
    this.solarPos = this._poi('santuario_solar', 168, 8);
    this.lagoPos = this._poi('lago_espejo', -148, 22);
    this.molinoPos = this._poi('molino_vientos', -118, 158);
    this.calderaPos = this._poi('caldera_fumarola', 8, -162);
    this.ruinasCaldera = this._poi('ruinas_caldera', 8, -186);
    this.muellePos = this._poi('muelle_sur', 62, 84);
  }

  _crearPilar(id, pos, colorHex) {
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y, pos.z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.8, 1.4, 8), this.matMarmol);
    base.position.y = 0.7; base.castShadow = true; base.receiveShadow = true;
    const fuste = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 6.2, 8), this.matMarmol);
    fuste.position.y = 4.0; fuste.castShadow = true;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.14, 10, 28), this.matLaton);
    aro.position.y = 7.6; aro.rotation.x = Math.PI * 0.25;
    const matCristal = new THREE.MeshStandardMaterial({
      color: '#d9f0ff', emissive: new THREE.Color(colorHex), emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.3
    });
    const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), matCristal);
    cristal.position.y = 7.6;
    g.add(base, fuste, aro, cristal);
    this.grupo.add(g);
    const ref = { id, pos: new THREE.Vector3(pos.x, pos.y + 7.6, pos.z), basePos: pos, aro, cristal, matCristal, colorHex, encendido: false };
    this.pilaresEstado[id] = ref;
    return ref;
  }

  _encenderPilarVisual(id) {
    const p = this.pilaresEstado[id];
    if (!p || p.encendido) return;
    p.encendido = true;
    p.matCristal.emissiveIntensity = 3.2;
    this.vfx.crearPilarSantuario(p.basePos, this.obsPos, p.colorHex);
    const idx = ['sol', 'marea', 'viento', 'tormenta'].indexOf(id);
    if (idx >= 0 && this.anillosObsMats[idx]) {
      this.anillosObsMats[idx].emissiveIntensity = 2.6;
    }
  }

  _crearObservatorio() {
    const p = this.obsPos;
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    this.grupo.add(g);

    // 4 Monumentales Anillos Celestiales concéntricos girando sobre el Observatorio
    this.anillosObs = [];
    this.anillosObsMats = [];
    const colores = ['#ffd866', '#56e8ff', '#7affd2', '#9d8cff'];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.MeshStandardMaterial({
        color: '#f2ca70', emissive: new THREE.Color(colores[i]), emissiveIntensity: 0.25,
        roughness: 0.28, metalness: 0.92
      });
      const r = 8.5 + i * 2.2;
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(r, 0.28, 10, 56), m);
      anillo.position.y = 11.5;
      anillo.castShadow = true;
      g.add(anillo);
      this.anillosObs.push(anillo);
      this.anillosObsMats.push(m);
    }

    // Portal del Solsticio en el corazón del Observatorio
    this.matPortal = crearMatPortalSolsticio();
    this.portalMesh = new THREE.Mesh(new THREE.CircleGeometry(4.4, 36), this.matPortal);
    this.portalMesh.position.y = 5.4;
    g.add(this.portalMesh);

    const marcoPortal = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.42, 12, 36), this.matLaton);
    marcoPortal.position.y = 5.4; marcoPortal.castShadow = true;
    g.add(marcoPortal);

    this.interactuables.push({
      id: 'portal_umbral',
      pos: new THREE.Vector3(p.x, p.y + 2, p.z),
      radio: 6.5,
      etiqueta: () => this.estado.portalAbierto ? 'Cruzar el Portal del Solsticio (E)' : 'Despierta los 4 Santuarios para abrir el Portal',
      accion: () => {
        if (this.estado.portalAbierto) this.alEntrarPortal();
        else this.alAviso('Los cuatro anillos aún aguardan luz de los horizontes.');
      }
    });
  }

  _crearSantuarioSolar() {
    const pilar = this._crearPilar('sol', { x: this.solarPos.x, y: this._y(this.solarPos.x, this.solarPos.z), z: this.solarPos.z }, '#ffd866');
    const coords = [
      [this.solarPos.x - 42, this.solarPos.z - 12],
      [this.solarPos.x - 24, this.solarPos.z + 16],
      [this.solarPos.x - 12, this.solarPos.z - 12]
    ];
    const metas = [
      { x: coords[1][0], z: coords[1][1] },
      { x: coords[2][0], z: coords[2][1] },
      { x: this.solarPos.x, z: this.solarPos.z }
    ];

    for (let i = 0; i < 3; i++) {
      const [x, z] = coords[i];
      const y = this._y(x, z);
      const dest = metas[i];
      const ideal = ((Math.atan2(dest.x - x, dest.z - z) * 180) / Math.PI + 360) % 360;
      if (this.estado.heliostatos[i] === 0) {
        // Desfase inicial amigable (2 giros de 30° = 60° lejos de la solución)
        this.estado.heliostatos[i] = (ideal + (i === 1 ? 60 : 300)) % 360;
      }

      const g = new THREE.Group();
      g.position.set(x, y, z);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 2.2, 8), this.matMarmol);
      ped.position.y = 1.1; ped.castShadow = true; ped.receiveShadow = true;
      const pivote = new THREE.Group();
      pivote.position.y = 3.4;
      const marco = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.16, 10, 24), this.matLaton);
      const matEspejo = new THREE.MeshStandardMaterial({
        color: '#fff4cf', emissive: new THREE.Color('#ffbe4a'), emissiveIntensity: 0.9, roughness: 0.08, metalness: 0.95
      });
      const disco = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.14, 24), matEspejo);
      disco.rotation.x = Math.PI / 2;
      pivote.add(marco, disco);
      g.add(ped, pivote);
      this.grupo.add(g);

      const hObj = {
        idx: i, pos: new THREE.Vector3(x, y + 3.4, z),
        pivote, matEspejo, anguloIdeal: ideal,
        get angulo() { return selfEstado.heliostatos[i]; }
      };
      const selfEstado = this.estado;
      pivote.rotation.y = (selfEstado.heliostatos[i] * Math.PI) / 180;
      this.heliostatos.push(hObj);

      // Haz volumétrico de cada espejo
      const matHaz = crearMatHazSolar('#ffd866');
      const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1, 10, 1, true), matHaz);
      haz.geometry.rotateX(Math.PI / 2);
      haz.visible = false;
      this.grupo.add(haz);
      this.hacesSolares.push({ mesh: haz, mat: matHaz });

      this.interactuables.push({
        id: `heliostato_${i}`,
        pos: new THREE.Vector3(x, y + 2, z),
        radio: 4.8,
        etiqueta: () => `Girar Heliostato ${i + 1} (E o Pulso Solar)`,
        accion: () => this.rotarEspejo(i)
      });
    }
    this.pilarSolarPos = pilar.pos;

    // 2 Espectros de Calima patrullando el valle solar
    this._crearEspectro('solar', this.solarPos.x - 18, this.solarPos.z + 2, '#ffb347');
    this._crearEspectro('solar', this.solarPos.x - 32, this.solarPos.z - 6, '#ff8e53');
  }

  rotarEspejo(i) {
    const h = this.heliostatos[i];
    if (!h) return;
    const nuevo = rotarHeliostato(this.estado, i, 30, h.anguloIdeal);
    h.pivote.rotation.y = (nuevo * Math.PI) / 180;
    this.vfx.explosion(h.pos, '#ffe082', 12, 5);
    this.audio.pulsarSol();
    this._recalcularHeliostatos();
  }

  _recalcularHeliostatos() {
    const datos = this.heliostatos.map(h => ({ pos: h.pos, angulo: this.estado.heliostatos[h.idx], anguloIdeal: h.anguloIdeal }));
    const res = resolverCadenaHeliostatos(datos, this.estado.hora, this.pilarSolarPos);
    for (let i = 0; i < this.hacesSolares.length; i++) {
      const seg = res.segmentos[i];
      const hz = this.hacesSolares[i];
      if (!seg) { hz.mesh.visible = false; continue; }
      const a = new THREE.Vector3(seg.desde.x, seg.desde.y, seg.desde.z);
      const b = new THREE.Vector3(seg.hasta.x, seg.hasta.y, seg.hasta.z);
      const dist = a.distanceTo(b);
      hz.mesh.visible = true;
      hz.mesh.position.copy(a).lerp(b, 0.5);
      hz.mesh.scale.set(seg.activo ? 1.0 : 0.65, seg.activo ? 1.0 : 0.65, dist);
      hz.mesh.lookAt(b);
      hz.mat.uniforms.uIntensidad.value = seg.activo ? 1.15 : 0.45;
      this.heliostatos[i].matEspejo.emissiveIntensity = res.espejosAlineados[i] ? 2.8 : 0.85;
    }
    if (res.ok && !this.estado.santuarios.sol) {
      this._completarSantuario('sol', 'Santuario del Alba Despierto', 'La luz dorada fluye hacia el Observatorio.');
    }
    return res;
  }

  _crearSantuarioMarea() {
    const l = this.lagoPos;
    const yAgua = this.E.aguaEn ? this.E.aguaEn(this.esc, l.x, l.z) : 11.2;
    const yPuente = Math.max(yAgua, this._y(l.x, l.z)) + 0.72;
    this._crearPilar('marea', { x: l.x - 16, y: this._y(l.x - 16, l.z - 2), z: l.z - 2 }, '#56e8ff');

    // 2 Puentes Lunares bioluminiscentes (sólidos solo de noche, sobre la lámina del lago!)
    const specs = [
      { x: l.x, z: l.z - 2, largo: 30, ancho: 4.2, rot: 0 },
      { x: l.x, z: l.z + 12, largo: 24, ancho: 4.0, rot: Math.PI / 2 }
    ];
    for (const s of specs) {
      const mat = crearMatPuenteLunar();
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.largo, 0.35, s.ancho), mat);
      mesh.position.set(s.x, yPuente - 0.175, s.z);
      mesh.rotation.y = s.rot;
      this.grupo.add(mesh);
      this.puentesLunares.push({ mesh, mat, y: yPuente });
      this.prota.plataformasDinamicas.push({
        x: s.x, z: s.z, y: yPuente,
        hx: s.largo * 0.5, hz: s.ancho * 0.5,
        cos: Math.cos(-s.rot), sin: Math.sin(-s.rot),
        activa: () => esNocheEstado(this.estado.hora) || this.estado.santuarios.marea
      });
    }

    // 3 Resonadores de Eco alrededor del lago
    const posRes = [
      [l.x + 18, l.z + 8],
      [l.x - 14, l.z + 18],
      [l.x + 14, l.z - 14]
    ];
    posRes.forEach(([x, z], idx) => {
      const y = this._y(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const matC = new THREE.MeshStandardMaterial({
        color: '#88f2ff', emissive: new THREE.Color('#2bd8ff'), emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.5
      });
      const diapa = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 10, 24, Math.PI * 1.4), this.matLaton);
      diapa.position.y = 2.6; diapa.rotation.z = Math.PI * 0.8;
      const gema = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), matC);
      gema.position.y = 2.6;
      const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 1.9, 8), this.matMarmol);
      pie.position.y = 0.95;
      g.add(pie, diapa, gema);
      this.grupo.add(g);
      this.resonadores.push({ idx, pos: new THREE.Vector3(x, y + 2.6, z), gema, matC });
    });

    // Ciervo de Luz (espíritu protector de la cala que aparece al anochecer)
    this.ciervo = new THREE.Group();
    const matEsp = new THREE.MeshStandardMaterial({
      color: '#ccf8ff', emissive: new THREE.Color('#4de6ff'), emissiveIntensity: 2.2,
      transparent: true, opacity: 0.9, roughness: 0.15
    });
    const matAsta = new THREE.MeshStandardMaterial({
      color: '#fff4c8', emissive: new THREE.Color('#ffd366'), emissiveIntensity: 2.6, roughness: 0.12
    });
    const cuerpoC = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.25, 6, 12), matEsp);
    cuerpoC.rotation.x = Math.PI / 2; cuerpoC.position.y = 1.42;
    const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.92, 8), matEsp);
    cuello.position.set(0, 1.95, 0.72); cuello.rotation.x = 0.42;
    const cabezaC = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), matEsp);
    cabezaC.position.set(0, 2.38, 0.98); cabezaC.scale.set(0.85, 0.85, 1.25);
    const cola = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 6), matEsp);
    cola.position.set(0, 1.48, -0.92); cola.rotation.x = -0.9;

    // Cornamenta ramificada dorada-cian
    const construirAsta = (lado) => {
      const ag = new THREE.Group();
      ag.position.set(lado * 0.18, 2.52, 0.88);
      ag.rotation.z = lado * 0.35;
      ag.rotation.x = -0.18;
      const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.048, 0.95, 6), matAsta);
      tronco.position.y = 0.46;
      const rama1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.028, 0.52, 5), matAsta);
      rama1.position.set(lado * 0.14, 0.58, 0.12); rama1.rotation.set(0.55, 0, lado * 0.65);
      const rama2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.42, 5), matAsta);
      rama2.position.set(lado * 0.16, 0.84, -0.04); rama2.rotation.set(-0.35, 0, lado * 0.48);
      ag.add(tronco, rama1, rama2);
      return ag;
    };

    // 4 patas articuladas para trote elegante
    this.patasCiervo = [];
    const offsetsPatas = [[-0.22, 0.52], [0.22, 0.52], [-0.22, -0.56], [0.22, -0.56]];
    for (const [px, pz] of offsetsPatas) {
      const piv = new THREE.Group();
      piv.position.set(px, 1.24, pz);
      const pata = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.95, 4, 6), matEsp);
      pata.position.y = -0.56;
      piv.add(pata);
      this.ciervo.add(piv);
      this.patasCiervo.push(piv);
    }

    this.ciervo.add(cuerpoC, cuello, cabezaC, cola, construirAsta(-1), construirAsta(1));
    this.grupo.add(this.ciervo);
  }

  _crearSantuarioViento() {
    const m = this.molinoPos;
    this._crearPilar('viento', { x: m.x + 12, y: this._y(m.x + 12, m.z + 10), z: m.z + 10 }, '#7affd2');

    // Sello de sombra sobre el molino (se rompe con Pulso de Viento)
    const matLock = new THREE.MeshStandardMaterial({
      color: '#4e2466', emissive: new THREE.Color('#a44aff'), emissiveIntensity: 1.8, transparent: true, opacity: 0.75
    });
    this.molinoLock = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 1), matLock);
    this.molinoLock.position.set(m.x, m.y + 8.5, m.z);
    this.grupo.add(this.molinoLock);

    // 5 Anillos de Viento flotantes conectando el archipiélago hasta el Islote
    const rutaAnillos = [
      [-18, 92, 24],
      [-46, 114, 28],
      [-74, 134, 30],
      [-102, 148, 33],
      [-118, 178, 34]
    ];
    rutaAnillos.forEach(([x, z, y], idx) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = 0.92;
      const matA = new THREE.MeshStandardMaterial({
        color: '#b8ffea', emissive: new THREE.Color('#42f2d2'), emissiveIntensity: 1.9, roughness: 0.18, metalness: 0.8
      });
      const toro = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.28, 12, 36), matA);
      const interior = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.1, 8, 28), this.matLaton);
      g.add(toro, interior);
      this.grupo.add(g);
      this.anillosVisuales.push({ g, matA, idx });
      this.prota.anillosBoost.push({ x, y, z, r: 5.2, idx, cd: 0 });
    });

    this.prota.alAnillo = (an) => {
      const r = cruzarAnilloViento(this.estado, an.idx);
      const vis = this.anillosVisuales[an.idx];
      if (vis) vis.matA.emissive.set('#ffd866');
      this.audio.anilloViento(an.idx);
      this.vfx.explosion({ x: an.x, y: an.y, z: an.z }, '#8afff0', 22, 12);
      if (r.completo && !this.estado.santuarios.viento) {
        this._completarSantuario('viento', 'Santuario del Céfiro Despierto', 'Los vientos del islote cantan hacia el Observatorio.');
      } else {
        this.alAviso(`Anillo de Viento ${r.total}/5`);
      }
    };
  }

  _crearSantuarioTormenta() {
    const c = this.calderaPos;
    const rc = this.ruinasCaldera;
    this._crearPilar('tormenta', { x: rc.x, y: this._y(rc.x, rc.z + 6), z: rc.z + 6 }, '#9d8cff');

    // 2 Puentes de Basalto enfriados por la lluvia/tormenta
    const posPuentes = [
      { x: c.x, z: c.z - 12, largo: 6.5, ancho: 12 },
      { x: c.x + 12, z: c.z - 4, largo: 8, ancho: 6 }
    ];
    for (const bp of posPuentes) {
      const mat = crearMatLavaBasalto();
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bp.largo, 0.55, bp.ancho), mat);
      const y = this._y(bp.x, bp.z) + 0.5;
      mesh.position.set(bp.x, y, bp.z);
      this.grupo.add(mesh);
      this.puentesLava.push({ mesh, mat });
      this.prota.plataformasDinamicas.push({
        x: bp.x, z: bp.z, y: y + 0.3,
        hx: bp.largo * 0.5, hz: bp.ancho * 0.5, cos: 1, sin: 0,
        activa: () => estanPuentesLavaSolidos(this.estado)
      });
    }

    // 3 Pararrayos Antiguos (capturan rayos vivos durante la tormenta!)
    const posPar = [
      [c.x - 16, c.z + 10],
      [c.x + 18, c.z + 8],
      [c.x, c.z - 2]
    ];
    posPar.forEach(([x, z], idx) => {
      const y = this._y(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const torre = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.85, 11, 8), this.matLaton);
      torre.position.y = 5.5; torre.castShadow = true;
      const matPunta = new THREE.MeshStandardMaterial({
        color: '#cfe9ff', emissive: new THREE.Color('#5da9ff'), emissiveIntensity: 0.9, roughness: 0.1
      });
      const punta = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), matPunta);
      punta.position.y = 11.4;
      g.add(torre, punta);
      this.grupo.add(g);
      this.pararrayos.push({ idx, pos: new THREE.Vector3(x, y + 11.4, z), matPunta });
    });

    // 3 Monolitos de Plaga destruibles con Lanza de Rayo capturada
    const posMon = [
      [c.x - 14, c.z - 16],
      [c.x + 16, c.z - 16],
      [c.x, c.z - 20]
    ];
    posMon.forEach(([x, z], idx) => {
      const y = this._y(x, z);
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6.2, 6), this.matObs);
      mesh.position.set(x, y + 3.1, z); mesh.castShadow = true;
      this.grupo.add(mesh);
      this.monolitos.push({ idx, pos: new THREE.Vector3(x, y + 3.1, z), mesh, roto: false });
    });

    this._crearEspectro('tormenta', c.x - 10, c.z + 4, '#a66bff');
    this._crearEspectro('tormenta', c.x + 12, c.z - 6, '#5ca8ff');
  }

  _crearEspectro(zona, x, z, color) {
    const y = this._y(x, z) + 2.8;
    const mat = new THREE.MeshStandardMaterial({
      color: '#fff2fa', emissive: new THREE.Color(color), emissiveIntensity: 2.2, roughness: 0.2
    });
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), mat);
    mesh.position.set(x, y, z);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 8, 24), this.matLaton);
    mesh.add(aro);
    this.grupo.add(mesh);
    this.espectros.push({ zona, mesh, baseX: x, baseZ: z, vivo: true, fase: Math.random() * 6 });
  }

  _crearTermicasGlobales() {
    const defs = [
      { x: 18, z: 60, r: 5.5, h: 42 },
      { x: 74, z: 16, r: 6.0, h: 38 },
      { x: -82, z: 34, r: 6.0, h: 38 },
      { x: -94, z: 120, r: 6.5, h: 42 },
      { x: -124, z: 170, r: 6.0, h: 46 },
      { x: 4, z: -102, r: 6.5, h: 42 }
    ];
    for (const d of defs) {
      const y = Math.max(0, this._y(d.x, d.z));
      const mat = crearMatTermica();
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(d.r, d.r * 0.72, d.h, 18, 1, true), mat);
      mesh.position.set(d.x, y + d.h * 0.5, d.z);
      this.grupo.add(mesh);
      this.termicasVisuales.push({ mesh, mat });
      this.prota.termicas.push({ x: d.x, z: d.z, r: d.r + 1.5, yBase: y, yTop: y + d.h + 4, fuerza: 14 });
    }
  }

  _crearFragmentos() {
    const pos = [
      [0, 26, 9], [20, 36, 2], [-34, 34, 2],
      [118, 8, 9], [148, -16, 2.5], [168, -24, 3],
      [-148, 40, 4], [-174, 18, 3], [-120, 42, 3],
      [-96, 150, 9], [-136, 146, 11],
      [-22, -158, 3]
    ];
    pos.forEach(([x, z, alt], idx) => {
      const id = `frag_${idx}`;
      const y = this._y(x, z) + alt;
      const mat = new THREE.MeshStandardMaterial({
        color: '#fff6d0', emissive: new THREE.Color('#ffd04c'), emissiveIntensity: 2.6, roughness: 0.08, metalness: 0.6
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), mat);
      mesh.position.set(x, y, z);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 8, 24), this.matLaton);
      mesh.add(halo);
      const recogido = this.estado.fragmentos.includes(id);
      mesh.visible = !recogido;
      this.grupo.add(mesh);
      this.fragmentosMeshes.push({ id, mesh, baseY: y, recogido });
    });
  }

  _conectarRayos() {
    this.clima.alRayoCerca = () => {
      if (!this.pararrayos.length) return;
      const pr = this.pararrayos[Math.floor(Math.random() * this.pararrayos.length)];
      this.vfx.rayo3D(
        { x: pr.pos.x + (Math.random() - 0.5) * 14, y: pr.pos.y + 110, z: pr.pos.z + (Math.random() - 0.5) * 14 },
        pr.pos, '#a6ecff', 0.55, 0.28
      );
      pr.matPunta.emissiveIntensity = 4.0;
      setTimeout(() => { if (pr.matPunta) pr.matPunta.emissiveIntensity = 0.9; }, 700);
      // Si el jugador está cerca de la Caldera, captura carga eléctrica fácilmente
      if (this.prota.pos.distanceTo(pr.pos) < 58) {
        this.estado.cargaRayo = 1;
        this.alAviso('¡Rayo capturado en el Astrolabio! Pulsa clic izquierdo para lanzarlo.');
      }
    };
  }

  _restaurarEstadoVisual() {
    for (const id of Object.keys(this.estado.santuarios)) {
      if (this.estado.santuarios[id]) this._encenderPilarVisual(id);
    }
    this.monolitos.forEach(m => {
      if (this.estado.monolitos[m.idx]) { m.roto = true; m.mesh.visible = false; }
    });
    if (this.molinoLock && this.estado.molinoLiberado) this.molinoLock.visible = false;
    this.anillosVisuales.forEach(v => {
      if (this.estado.anillosViento.includes(v.idx)) v.matA.emissive.set('#ffd866');
    });
    this._recalcularHeliostatos();
  }

  _completarSantuario(id, titulo, subtitulo) {
    const res = despertarSantuario(this.estado, id);
    this._encenderPilarVisual(id);
    this.audio.santuario();
    this.vfx.explosion(this.pilaresEstado[id].pos, this.pilaresEstado[id].colorHex, 36, 14);
    this.alSantuario({ id, titulo, subtitulo, total: res.total, portalAbierto: res.portalAbierto });
  }

  // Acción principal según la afinación elemental activa (clic izquierdo o botón de acción)
  ejecutarAccionPrincipal(dir) {
    const a = this.estado.afinacion;
    const origen = this.prota.pos.clone().add(new THREE.Vector3(0, 1.5, 0));

    if (a === 'sol') {
      this.audio.pulsarSol();
      this.vfx.lanzarProyectil(origen, dir, {
        color: '#ffd866', velocidad: 52, radio: 0.45,
        alChocar: (p) => {
          for (const h of this.heliostatos) {
            if (p.distanceTo(h.pos) < 3.4) { this.rotarEspejo(h.idx); return true; }
          }
          for (const e of this.espectros) {
            if (e.vivo && p.distanceTo(e.mesh.position) < 2.8) {
              e.vivo = false; e.mesh.visible = false;
              this.vfx.explosion(e.mesh.position, '#ffd866', 24, 10);
              return true;
            }
          }
          return false;
        }
      });
    } else if (a === 'viento') {
      this.audio.pulsarViento();
      this.vfx.pulsoViento(this.prota.pos, 18);
      if (this.molinoLock && this.molinoLock.visible && this.prota.pos.distanceTo(this.molinoLock.position) < 22) {
        this.molinoLock.visible = false;
        this.estado.molinoLiberado = true;
        this.vfx.explosion(this.molinoLock.position, '#7affd2', 32, 12);
        this.alAviso('¡Molino del Islote liberado! Cabalga los 5 anillos de viento.');
      }
      this.prota.vel.x += dir.x * 14;
      this.prota.vel.z += dir.z * 14;
      this.prota.vel.y = Math.max(this.prota.vel.y, 6);
    } else if (a === 'tormenta') {
      if (this.estado.cargaRayo > 0.2) {
        this.estado.cargaRayo = Math.max(0, this.estado.cargaRayo - 0.5);
        const fin = origen.clone().addScaledVector(dir, 34);
        this.audio.trueno(0.75);
        // Auto-fijado suave hacia el monolito o espectro más cercano en la mirada
        let objetivo = fin;
        let mejorD = 36;
        for (const m of this.monolitos) {
          if (!m.roto && m.pos.distanceTo(origen) < mejorD) { mejorD = m.pos.distanceTo(origen); objetivo = m.pos; }
        }
        for (const e of this.espectros) {
          if (e.vivo && e.zona === 'tormenta' && e.mesh.position.distanceTo(origen) < mejorD) { mejorD = e.mesh.position.distanceTo(origen); objetivo = e.mesh.position; }
        }
        this.vfx.rayo3D(origen, objetivo, '#9ce8ff', 0.48, 0.24);
        for (const m of this.monolitos) {
          if (!m.roto && objetivo.distanceTo(m.pos) < 5.5) {
            m.roto = true; m.mesh.visible = false;
            const r = destruirMonolito(this.estado, m.idx);
            this.vfx.explosion(m.pos, '#a8ecff', 30, 12);
            if (r.todosDestruidos && !this.estado.santuarios.tormenta) {
              this._completarSantuario('tormenta', 'Santuario de la Tempestad Despierto', 'La caldera vuelve a resonar en armonía.');
            } else {
              this.alAviso(`Monolito destruido (${3 - r.restantes}/3)`);
            }
          }
        }
        for (const e of this.espectros) {
          if (e.vivo && objetivo.distanceTo(e.mesh.position) < 5) {
            e.vivo = false; e.mesh.visible = false;
          }
        }
      } else {
        this.clima.forzarTormenta();
        this.estado.cargaRayo = 0.85;
        this.alAviso('Tormenta invocada: ¡Astrolabio cargado con relámpago!');
      }
    } else if (a === 'eco') {
      this.ejecutarSonar();
    }
  }

  ejecutarSonar() {
    this.audio.sonar(0);
    this.vfx.ondaSonar(this.prota.pos, 110, '#4de6ff');

    // Activar resonadores cercanos de noche
    let cont = 0;
    for (const r of this.resonadores) {
      if (this.prota.pos.distanceTo(r.pos) < 34) {
        const res = activarResonador(this.estado, r.idx);
        if (res.ok) {
          r.matC.emissiveIntensity = 3.2;
          this.audio.sonar(r.idx + 1);
          this.vfx.explosion(r.pos, '#6ef2ff', 24, 10);
          cont++;
          if (res.todosActivos && !this.estado.santuarios.marea) {
            this._completarSantuario('marea', 'Santuario de la Marea Despierto', 'Los ecos lunares ascienden al Observatorio.');
          }
        } else if (res.motivo === 'requiere_noche') {
          this.alAviso('Los Resonadores de Eco solo despiertan bajo la luna.');
        }
      }
    }
    // Bendecir al Ciervo de Luz si está cerca de noche
    if (this.ciervo.visible && !this.estado.ciervoBendecido && this.prota.pos.distanceTo(this.ciervo.position) < 28) {
      this.estado.ciervoBendecido = true;
      this.vfx.explosion(this.ciervo.position, '#aaffff', 28, 10);
      this.alAviso('El Ciervo de Luz te confía su bendición astral.');
    }
    if (cont > 0) this.alAviso(`Resonadores activos: ${this.estado.resonadores.filter(Boolean).length}/3`);
  }

  actualizar(dt) {
    this.t += dt;

    // Anillos celestiales del Observatorio y Portal
    for (let i = 0; i < this.anillosObs.length; i++) {
      this.anillosObs[i].rotation.y += dt * (0.28 + i * 0.14);
      this.anillosObs[i].rotation.x += dt * (0.12 * (i % 2 === 0 ? 1 : -1));
    }
    this.matPortal.uniforms.uTiempo.value = this.t;
    this.matPortal.uniforms.uAbierto.value += ((this.estado.portalAbierto ? 1 : 0) - this.matPortal.uniforms.uAbierto.value) * Math.min(1, dt * 3);

    // Haces solares y térmicas
    for (const hz of this.hacesSolares) hz.mat.uniforms.uTiempo.value = this.t;
    for (const tm of this.termicasVisuales) tm.mat.uniforms.uTiempo.value = this.t;

    // Recalcular heliostatos si el sol cambió
    if (!this.estado.santuarios.sol) this._recalcularHeliostatos();

    // Puentes lunares (visibles de noche)
    const fN = factorNoche(this.estado.hora);
    for (const pl of this.puentesLunares) {
      pl.mat.uniforms.uTiempo.value = this.t;
      const obj = this.estado.santuarios.marea ? 0.9 : fN;
      pl.mat.uniforms.uVisibilidad.value += (obj - pl.mat.uniforms.uVisibilidad.value) * Math.min(1, dt * 3);
    }

    // Ciervo de Luz trote circular alrededor de la laguna de noche
    this.ciervo.visible = fN > 0.25 || this.estado.santuarios.marea;
    if (this.ciervo.visible) {
      const a = this.t * 0.32;
      const cx = this.lagoPos.x + Math.cos(a) * 24;
      const cz = this.lagoPos.z + Math.sin(a) * 22;
      const cy = this._y(cx, cz);
      this.ciervo.position.set(cx, cy + Math.abs(Math.sin(this.t * 4.5)) * 0.08, cz);
      this.ciervo.rotation.y = -a;
      if (this.patasCiervo && this.patasCiervo.length === 4) {
        const s = Math.sin(this.t * 4.5) * 0.45;
        this.patasCiervo[0].rotation.x = s;
        this.patasCiervo[1].rotation.x = -s;
        this.patasCiervo[2].rotation.x = -s;
        this.patasCiervo[3].rotation.x = s;
      }
      if (this.escena && typeof this.escena.pisarHierba === 'function') {
        this.escena.pisarHierba('ciervo_luz', this.ciervo.position, { radio: 0.7 });
      }
      if (Math.random() < 0.25) {
        this.vfx.estela({ x: cx, y: cy + 1.5, z: cz }, '#6cf2ff', { x: 0, y: 0.5, z: 0 }, 0.65);
      }
    }

    // Puentes de basalto enfriados por lluvia/tormenta
    const frio = estanPuentesLavaSolidos(this.estado) ? 1 : 0;
    for (const pb of this.puentesLava) {
      pb.mat.uniforms.uTiempo.value = this.t;
      pb.mat.uniforms.uEnfriado.value += (frio - pb.mat.uniforms.uEnfriado.value) * Math.min(1, dt * 2.5);
    }

    // Pilares flotantes giratorios
    for (const k of Object.keys(this.pilaresEstado)) {
      const p = this.pilaresEstado[k];
      p.cristal.rotation.y += dt * 1.4;
      p.aro.rotation.z += dt * (p.encendido ? 1.8 : 0.4);
    }

    // Molino sello
    if (this.molinoLock && this.molinoLock.visible) {
      this.molinoLock.rotation.y += dt * 1.2;
      this.molinoLock.position.y = this.molinoPos.y + 8.5 + Math.sin(this.t * 2) * 0.5;
    }

    // Anillos de viento
    for (const v of this.anillosVisuales) v.g.rotation.z += dt * 0.9;

    // Espectros
    for (const e of this.espectros) {
      if (!e.vivo) continue;
      e.fase += dt * 1.2;
      const ex = e.baseX + Math.sin(e.fase) * 6;
      const ez = e.baseZ + Math.cos(e.fase * 0.8) * 6;
      e.mesh.position.set(ex, this._y(ex, ez) + 2.6 + Math.sin(e.fase * 2) * 0.5, ez);
      e.mesh.rotation.y += dt * 2;
    }

    // Recoger Fragmentos de Estrella
    for (const f of this.fragmentosMeshes) {
      if (f.recogido) continue;
      f.mesh.rotation.y += dt * 2.1;
      f.mesh.position.y = f.baseY + Math.sin(this.t * 2.4 + f.baseY) * 0.35;
      if (this.prota.pos.distanceTo(f.mesh.position) < 3.6) {
        f.recogido = true;
        f.mesh.visible = false;
        const r = recogerFragmento(this.estado, f.id);
        if (r.ok) {
          this.prota.multiplicadorVuelo = r.mejoras.multiplicadorVelocidadVuelo;
          this.prota.multiplicadorSustentacion = r.mejoras.multiplicadorSustentacion;
          this.prota.brilloEstela = r.mejoras.brilloEstela;
          this.audio.fragmento();
          this.vfx.explosion(f.mesh.position, '#ffe074', 28, 10);
          this.alFragmento(r);
        }
      }
    }
  }

  marcadoresMapa() {
    return [
      { id: 'obs', x: this.obsPos.x, z: this.obsPos.z, color: '#ffd866', label: 'Observatorio' },
      { id: 'sol', x: this.solarPos.x, z: this.solarPos.z, color: this.estado.santuarios.sol ? '#7aff9e' : '#ffbf47', label: 'Alba' },
      { id: 'marea', x: this.lagoPos.x, z: this.lagoPos.z, color: this.estado.santuarios.marea ? '#7aff9e' : '#4ce6ff', label: 'Marea' },
      { id: 'viento', x: this.molinoPos.x, z: this.molinoPos.z, color: this.estado.santuarios.viento ? '#7aff9e' : '#7affd2', label: 'Céfiro' },
      { id: 'tormenta', x: this.calderaPos.x, z: this.calderaPos.z, color: this.estado.santuarios.tormenta ? '#7aff9e' : '#a88bff', label: 'Tempestad' }
    ];
  }

  destruir() {
    this.vfx.limpiarPilares();
    this.prota.plataformasDinamicas = [];
    this.prota.termicas = [];
    this.prota.anillosBoost = [];
    this.prota.alAnillo = null;
    this.clima.alRayoCerca = null;
    this.grupo.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.dispose) o.material.dispose();
    });
    this.scene.remove(this.grupo);
  }
}
