// Mapa 2: «El Umbral de las Islas Flotantes» — Arena celestial sobre un mar de nubes doradas
// y batalla épica en 3 fases contra «Aurelión, el Leviatán del Eclipse».
// · Fase 1: Escudo del Eclipse → carga los 2 Prismas Solares con Pulso Solar.
// · Fase 2: Tempestad viva (AllWeatherJS) → captura rayos en las 3 agujas y destruye los 4 Núcleos Dorsales.
// · Fase 3: Hélice ascendente de 4 Anillos de Viento → planea sobre Aurelión y resuena para purificarlo.
import * as THREE from 'three';
import { pbrEscamasAurelion, pbrLatonCeleste, pbrMarmolTallado } from './pbr-procedural.js';
import { crearMatMarNubes, crearMatAletaAurelion, crearMatTermica } from './shaders.js';
import { avanzarJefe, factorNoche } from './estado.js';

export class MapaColoso {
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
    this.alVictoria = o.alVictoria || (() => {});

    this.grupo = new THREE.Group();
    this.grupo.name = 'mapa2-coloso';
    this.scene.add(this.grupo);

    this.t = 0;
    this.interactuables = [];
    this.prismas = [];
    this.agujas = [];
    this.orbes = [];
    this.termicasVis = [];
    this.anillosFase3 = [];
    this.nucleos = [];
    this._tOrbe = 2.6;
    this._purificado = this.estado.jefe.derrotado ? 1 : 0;

    const mLaton = pbrLatonCeleste();
    const mMarmol = pbrMarmolTallado();
    this.matLaton = new THREE.MeshStandardMaterial({
      map: mLaton.map, bumpMap: mLaton.bumpMap, roughnessMap: mLaton.roughnessMap, roughness: 0.3, metalness: 0.92
    });
    this.matMarmol = new THREE.MeshStandardMaterial({
      map: mMarmol.map, bumpMap: mMarmol.bumpMap, roughnessMap: mMarmol.roughnessMap, roughness: 0.72
    });

    this.altarY = this.E.alturaEn(this.esc, 0, 0);
    this._crearMarNubes();
    this._crearArena();
    this._crearAurelion();
    this._conectarRayos();
    this.audio.ponerMusica('jefe');
  }

  _crearMarNubes() {
    this.matNubes = crearMatMarNubes();
    const geo = new THREE.PlaneGeometry(1400, 1400, 64, 64);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this.matNubes);
    mesh.position.y = -14;
    this.grupo.add(mesh);
  }

  _crearArena() {
    // 2 Prismas Solares (Fase 1)
    [[-22, 16], [22, 16]].forEach(([x, z], idx) => {
      const y = this.E.alturaEn(this.esc, x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 2.0, 6), this.matMarmol);
      base.position.y = 1.0; base.castShadow = true;
      const matC = new THREE.MeshStandardMaterial({
        color: '#fff0bf', emissive: new THREE.Color('#ffbe4a'), emissiveIntensity: 0.65, roughness: 0.1
      });
      const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), matC);
      cristal.position.y = 3.8;
      g.add(base, cristal);
      this.grupo.add(g);
      this.prismas.push({ idx, pos: new THREE.Vector3(x, y + 3.8, z), matC, cristal });
      this.interactuables.push({
        id: `prisma_${idx}`, pos: new THREE.Vector3(x, y + 2, z), radio: 5.5,
        etiqueta: () => this.estado.jefe.prismasCargados[idx] ? 'Prisma Cargado' : 'Cargar Prisma Solar (E / Pulso Solar)',
        accion: () => this.cargarPrisma(idx)
      });
    });

    // 3 Agujas Conductoras de Rayo (Fase 2)
    [[0, -28], [-32, -8], [32, -8]].forEach(([x, z], idx) => {
      const y = this.E.alturaEn(this.esc, x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const aguja = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.9, 12, 8), this.matLaton);
      aguja.position.y = 6.0; aguja.castShadow = true;
      const matP = new THREE.MeshStandardMaterial({
        color: '#d8f4ff', emissive: new THREE.Color('#5da9ff'), emissiveIntensity: 1.0
      });
      const punta = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), matP);
      punta.position.y = 12.6;
      g.add(aguja, punta);
      this.grupo.add(g);
      this.agujas.push({ idx, pos: new THREE.Vector3(x, y + 12.6, z), matP });
    });

    // 4 Térmicas perimetrales doradas
    [[-34, 24], [34, 24], [-34, -24], [34, -24]].forEach(([x, z]) => {
      const y = this.E.alturaEn(this.esc, x, z);
      const mat = crearMatTermica();
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 3.6, 48, 16, 1, true), mat);
      mesh.position.set(x, y + 24, z);
      this.grupo.add(mesh);
      this.termicasVis.push(mat);
      this.prota.termicas.push({ x, z, r: 6.2, yBase: y, yTop: y + 54, fuerza: 15 });
    });

    // 4 Anillos ascendentes (Fase 3)
    const helice = [
      [0, 36, this.altarY + 14],
      [20, 12, this.altarY + 24],
      [0, -14, this.altarY + 34],
      [-18, 6, this.altarY + 42]
    ];
    helice.forEach(([x, z, y], idx) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.visible = false;
      const toro = new THREE.Mesh(
        new THREE.TorusGeometry(4.4, 0.3, 12, 32),
        new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: new THREE.Color('#ffd354'), emissiveIntensity: 2.2 })
      );
      g.add(toro);
      this.grupo.add(g);
      this.anillosFase3.push(g);
      this.prota.anillosBoost.push({ x, y, z, r: 5.8, idx, cd: 0, fase3: true });
    });
    this.prota.alAnillo = (an) => {
      if (this.estado.jefe.fase !== 3 || this.estado.jefe.derrotado) return;
      const r = avanzarJefe(this.estado, 'anillo_final', an.idx);
      this.audio.anilloViento(an.idx);
      if (r.anillosFinales >= 3) {
        this.alAviso('¡Estás sobre Aurelión! Pulsa Eco (4 / Clic) para purificarlo.');
      }
    };
  }

  _crearAurelion() {
    this.aurelion = new THREE.Group();
    this.aurelion.name = 'aurelion-coloso';
    this.grupo.add(this.aurelion);

    const escamas = pbrEscamasAurelion();
    this.matEscama = new THREE.MeshStandardMaterial({
      map: escamas.map, bumpMap: escamas.bumpMap, bumpScale: 0.04,
      roughnessMap: escamas.roughnessMap, emissiveMap: escamas.emissiveMap,
      emissive: new THREE.Color('#7438d9'), emissiveIntensity: 1.4, roughness: 0.4, metalness: 0.55
    });
    this.matAleta = crearMatAletaAurelion();

    // Escudo del Eclipse (Fase 1)
    this.matEscudo = new THREE.MeshBasicMaterial({
      color: '#b04cff', transparent: true, opacity: this.estado.jefe.escudoSolar ? 0.24 : 0, wireframe: true
    });
    this.escudo = new THREE.Mesh(new THREE.IcosahedronGeometry(7.2, 1), this.matEscudo);

    // 18 segmentos articulados formando una sinuosa serpiente-manta celestial continua de 40 m
    const formaAla = new THREE.Shape();
    formaAla.moveTo(0, 1.4);
    formaAla.quadraticCurveTo(3.8, 2.2, 10.6, -0.6);
    formaAla.quadraticCurveTo(6.2, -1.8, 3.0, -1.2);
    formaAla.lineTo(0, -1.8);
    formaAla.closePath();
    const alaMantaGeo = new THREE.ShapeGeometry(formaAla, 14);
    alaMantaGeo.rotateX(-Math.PI / 2);

    this.segmentos = [];
    for (let i = 0; i < 18; i++) {
      const seg = new THREE.Group();
      const f = i / 17;
      const escala = i === 0 ? 1.65 : Math.max(0.28, 1.42 * Math.pow(1 - f * 0.84, 0.72));
      const cuerpo = new THREE.Mesh(
        i === 0 ? new THREE.ConeGeometry(1.85, 5.2, 14) : new THREE.SphereGeometry(1.55, 14, 10),
        this.matEscama
      );
      if (i === 0) {
        cuerpo.rotation.x = Math.PI / 2;
        cuerpo.scale.set(1.05, 1.25, 0.85);
        // Cresta cornuda majestuosa de latón celestial
        const cuernoL = new THREE.Mesh(new THREE.ConeGeometry(0.32, 4.4, 8), this.matLaton);
        cuernoL.position.set(-1.35, 1.25, -1.4); cuernoL.rotation.set(-0.92, 0.15, 0.42);
        const cuernoR = cuernoL.clone(); cuernoR.position.x = 1.35; cuernoR.rotation.set(-0.92, -0.15, -0.42);
        const ojoMat = new THREE.MeshBasicMaterial({ color: '#ffdf78' });
        const oL = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), ojoMat); oL.position.set(-0.82, 0.48, 0.92);
        const oR = oL.clone(); oR.position.x = 0.82;
        seg.add(cuernoL, cuernoR, oL, oR, this.escudo);
      } else {
        cuerpo.scale.set(escala * 0.95, escala * 0.82, escala * 1.45);
        // Aleta dorsal luminosa dorada
        const espina = new THREE.Mesh(new THREE.ConeGeometry(0.22 * escala, 1.9 * escala, 6), this.matLaton);
        espina.position.set(0, 1.45 * escala, -0.2);
        espina.rotation.x = -0.45;
        seg.add(espina);
      }
      seg.add(cuerpo);

      // Aletas de manta/dragón esculpidas en los segmentos frontales
      if (i === 2 || i === 4 || i === 8) {
        const sAla = i === 2 ? 1.25 : (i === 4 ? 0.85 : 0.52);
        const aL = new THREE.Mesh(alaMantaGeo, this.matAleta);
        aL.scale.set(sAla, sAla, sAla * 1.45); aL.position.set(-0.7 * escala, 0.25, 0); aL.rotation.z = 0.32;
        const aR = new THREE.Mesh(alaMantaGeo, this.matAleta);
        aR.scale.set(-sAla, sAla, sAla * 1.45); aR.position.set(0.7 * escala, 0.25, 0); aR.rotation.z = -0.32;
        seg.add(aL, aR);
      }

      // 4 Núcleos Dorsales del Eclipse (objetivos de Fase 2)
      if ([2, 6, 10, 14].includes(i)) {
        const idxN = this.nucleos.length;
        const matN = new THREE.MeshStandardMaterial({
          color: '#ffb8ff', emissive: new THREE.Color('#ff388c'), emissiveIntensity: 3.0, roughness: 0.1
        });
        const nuc = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), matN);
        nuc.position.y = 2.6 * escala;
        seg.add(nuc);
        this.nucleos.push({ idx: idxN, mesh: nuc, matN, roto: this.estado.jefe.nucleosRotos[idxN] });
        if (this.estado.jefe.nucleosRotos[idxN]) nuc.visible = false;
      }

      this.aurelion.add(seg);
      this.segmentos.push(seg);
    }
  }

  _conectarRayos() {
    this.clima.alRayoCerca = () => {
      if (this.estado.jefe.fase !== 2 || this.estado.jefe.derrotado) return;
      const ag = this.agujas[Math.floor(Math.random() * this.agujas.length)];
      this.vfx.rayo3D(
        { x: ag.pos.x, y: ag.pos.y + 95, z: ag.pos.z }, ag.pos, '#9ce8ff', 0.5, 0.28
      );
      this.estado.cargaRayo = 1;
      this.alAviso('¡Rayo capturado! Dispara contra los Núcleos Dorsales de Aurelión.');
    };
  }

  cargarPrisma(idx) {
    const pr = this.prismas[idx];
    if (!pr || this.estado.jefe.prismasCargados[idx]) return;
    pr.matC.emissiveIntensity = 3.6;
    const r = avanzarJefe(this.estado, 'prisma_cargado', idx);
    this.audio.pulsarSol();
    this.vfx.rayo3D(pr.pos, this.segmentos[0].position, '#ffd866', 0.7, 0.35);
    if (r.evento === 'escudo_roto') {
      this.alAviso('¡Escudo del Eclipse fracturado! Ataca con Pulso Solar.');
    }
  }

  ejecutarAccionPrincipal(dir) {
    const origen = this.prota.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
    const j = this.estado.jefe;
    if (j.derrotado) {
      this.vfx.ondaSonar(this.prota.pos, 90, '#ffd866');
      return;
    }

    if (j.fase === 1) {
      this.audio.pulsarSol();
      this.vfx.lanzarProyectil(origen, dir, {
        color: '#ffd866', velocidad: 56, radio: 0.5,
        alChocar: (p) => {
          for (const pr of this.prismas) {
            if (p.distanceTo(pr.pos) < 4.2) { this.cargarPrisma(pr.idx); return true; }
          }
          if (!j.escudoSolar && p.distanceTo(this.segmentos[0].position) < 9) {
            const r = avanzarJefe(this.estado, 'dano_fase1', 14);
            this.vfx.explosion(p, '#ffd866', 32, 12);
            if (r.evento === 'fase_2') {
              this.clima.forzarTormenta();
              this.alAviso('FASE II: ¡Aurelión desata la Tempestad! Captura los rayos y rompe sus 4 núcleos.');
            }
            return true;
          }
          return false;
        }
      });
    } else if (j.fase === 2) {
      // Lanza de rayo hacia el núcleo intacto más cercano
      const nuc = this.nucleos.find(n => !n.roto);
      if (nuc) {
        const pNuc = new THREE.Vector3();
        nuc.mesh.getWorldPosition(pNuc);
        this.audio.trueno(0.85);
        this.vfx.rayo3D(origen, pNuc, '#9ce8ff', 0.55, 0.3);
        nuc.roto = true; nuc.mesh.visible = false;
        const r = avanzarJefe(this.estado, 'nucleo_roto', nuc.idx);
        if (r.evento === 'fase_3') {
          this.anillosFase3.forEach(a => { a.visible = true; });
          this.alAviso('FASE III: ¡Usa los Anillos Ascendentes para volar sobre Aurelión y resonar!');
        } else {
          this.alAviso(`Núcleo destruido · Restan ${r.nucleosRestantes}`);
        }
      }
    } else if (j.fase === 3) {
      // Resonancia final purificadora
      this.audio.santuario();
      this.vfx.ondaSonar(this.prota.pos, 140, '#ffd866');
      this.vfx.explosion(this.segmentos[0].position, '#ffe47a', 55, 18);
      const r = avanzarJefe(this.estado, 'resonar_victoria');
      if (r.derrotado) {
        this.anillosFase3.forEach(a => { a.visible = false; });
        this.clima.forzarAmanecerDorado();
        this.audio.ponerMusica('calma');
        this.alVictoria();
      }
    }
  }

  ejecutarSonar() {
    if (this.estado.jefe.fase === 3 && !this.estado.jefe.derrotado) {
      this.ejecutarAccionPrincipal(new THREE.Vector3(0, 1, 0));
      return;
    }
    this.audio.sonar(0);
    this.vfx.ondaSonar(this.prota.pos, 120, '#4de6ff');
  }

  actualizar(dt) {
    this.t += dt;
    const fN = factorNoche(this.estado.hora);
    this.matNubes.uniforms.uTiempo.value = this.t;
    this.matNubes.uniforms.uNoche.value = fN;
    this.matAleta.uniforms.uTiempo.value = this.t;
    this._purificado += ((this.estado.jefe.derrotado ? 1 : 0) - this._purificado) * Math.min(1, dt * 1.4);
    this.matAleta.uniforms.uPurificado.value = this._purificado;
    this.matEscama.emissive.set(this._purificado > 0.5 ? '#ffca54' : '#7438d9');
    this.matEscudo.opacity = this.estado.jefe.escudoSolar ? 0.22 + 0.08 * Math.sin(this.t * 4) : 0;

    for (const tm of this.termicasVis) tm.uniforms.uTiempo.value = this.t;
    for (const pr of this.prismas) pr.cristal.rotation.y += dt * 1.5;
    for (const an of this.anillosFase3) if (an.visible) an.rotation.z += dt * 1.4;

    // Trayectoria majestuosa en ocho / órbita del Coloso Aurelión
    const vel = this.estado.jefe.derrotado ? 0.24 : (this.estado.jefe.fase === 2 ? 0.44 : 0.32);
    const radio = this.estado.jefe.derrotado ? 48 : 34;
    const altBase = this.altarY + (this.estado.jefe.fase === 3 ? 28 : 20);
    for (let i = 0; i < this.segmentos.length; i++) {
      const s = this.t * vel - i * 0.088;
      const sx = Math.sin(s) * radio;
      const sz = Math.sin(s * 2) * (radio * 0.55);
      const sy = altBase + Math.cos(s * 1.5) * 6.5 + Math.sin(this.t * 2 + i * 0.6) * 0.8;
      const seg = this.segmentos[i];
      seg.position.set(sx, sy, sz);
      const sn = s + 0.06;
      seg.lookAt(
        Math.sin(sn) * radio,
        altBase + Math.cos(sn * 1.5) * 6.5,
        Math.sin(sn * 2) * (radio * 0.55)
      );
    }

    // Orbes de eclipse telegrafiados durante Fases 1 y 2
    if (!this.estado.jefe.derrotado && this.estado.jefe.fase < 3) {
      this._tOrbe -= dt;
      if (this._tOrbe <= 0) {
        this._tOrbe = this.estado.jefe.fase === 2 ? 3.2 : 4.6;
        const cabeza = this.segmentos[0].position;
        const dir = this.prota.pos.clone().add(new THREE.Vector3(0, 1.5, 0)).sub(cabeza).normalize();
        this.vfx.lanzarProyectil(cabeza, dir, { color: '#cf4dff', velocidad: 18, vida: 3.4, radio: 0.72 });
      }
    }

    // Rescate suave si el jugador cae al mar de nubes
    if (this.prota.pos.y < -6) {
      this.prota.teletransportar(0, 38, Math.PI, 4);
      this.alAviso('Las corrientes doradas te devuelven al Umbral.');
    }
  }

  marcadoresMapa() {
    return [{ id: 'altar', x: 0, z: 0, color: '#ffd866', label: 'Aurelión' }];
  }

  destruir() {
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
