// Protagonista esculpida «Lira», el Tejedor de Cielos:
// · Silueta elegante con túnica PBR de lino marfil/turquesa, capucha estilizada, visera dorada
// · Bufanda/capa fluida de múltiples segmentos que ondea según el viento y la velocidad
// · Astrolabio Vivo levitante (anillos de latón concéntricos giratorios + núcleo elemental)
// · Ala-Vela desplegable con shader iridiscente de seda solar
// · Física de a pie (MundoSDK + puentes dinámicos), planeo aerodinámico térmico y cámara en 3.ª/1.ª persona
import * as THREE from 'three';
import { pbrTunicaViajera, pbrLatonCeleste } from './pbr-procedural.js';
import { crearMatAlaVela } from './shaders.js';

const GRAVEDAD = 22;
const VEL_ANDAR = 7.4;
const VEL_CORRER = 12.6;
const VEL_SALTO = 9.8;

const COLORES_AFIN = {
  sol: '#ffd866',
  viento: '#59f2df',
  tormenta: '#82b8ff',
  eco: '#7affb8'
};

export class Protagonista {
  constructor(scene, escena, E, camara, vfx) {
    this.scene = scene;
    this.escena = escena;
    this.E = E;
    this.camara = camara;
    this.vfx = vfx;

    this.pos = new THREE.Vector3(0, 20, 58);
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI; // mirando al norte (-Z)
    this.pitch = 0.24;
    this.distCam = 8.4;
    this.primeraPersona = false;
    this.enSuelo = true;
    this.planeando = false;
    this.navegando = false;
    this.despliegueAla = 0;
    this.t = 0;
    this.cinematica = null; // { pos: Vector3, lookAt: Vector3 }
    this.plataformasDinamicas = [];
    this.termicas = [];
    this.anillosBoost = [];
    this.alAnillo = null;
    this.multiplicadorVuelo = 1;
    this.multiplicadorSustentacion = 1;
    this.brilloEstela = 0.6;
    this._tEstela = 0;
    this._coyote = 0;
    this._afinacion = 'sol';
    this._camTarget = new THREE.Vector3();
    this._camDesired = new THREE.Vector3();

    this._construirModelo();
    this.scene.add(this.raiz);
  }

  _construirModelo() {
    this.raiz = new THREE.Group();
    this.raiz.name = 'protagonista-lira';
    this.cuerpo = new THREE.Group();
    this.raiz.add(this.cuerpo);

    const tunicaSet = pbrTunicaViajera();
    const latonSet = pbrLatonCeleste();

    const matTunica = new THREE.MeshStandardMaterial({
      map: tunicaSet.map, bumpMap: tunicaSet.bumpMap, bumpScale: 0.02,
      roughnessMap: tunicaSet.roughnessMap, roughness: 0.85, metalness: 0.05
    });
    const matTeal = new THREE.MeshStandardMaterial({ color: '#164c59', roughness: 0.78, metalness: 0.1 });
    const matLaton = new THREE.MeshStandardMaterial({
      map: latonSet.map, bumpMap: latonSet.bumpMap, bumpScale: 0.02,
      roughnessMap: latonSet.roughnessMap, roughness: 0.34, metalness: 0.92
    });
    const matVisor = new THREE.MeshStandardMaterial({
      color: '#ffebb0', emissive: new THREE.Color('#ffd366'), emissiveIntensity: 1.8, roughness: 0.2, metalness: 0.7
    });
    this._matBufanda = new THREE.MeshStandardMaterial({
      color: '#e8a246', emissive: new THREE.Color('#c87620'), emissiveIntensity: 0.38, roughness: 0.68, side: THREE.DoubleSide
    });

    // Faldón/túnica acampanada
    const falda = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 0.96, 16), matTunica);
    falda.position.y = 0.54; falda.castShadow = true;
    this.cuerpo.add(falda);

    // Torso con cinturón de latón
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.56, 14), matTunica);
    torso.position.y = 1.15; torso.castShadow = true;
    this.cuerpo.add(torso);
    const cinto = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.036, 8, 20), matLaton);
    cinto.rotation.x = Math.PI / 2; cinto.position.y = 0.95;
    this.cuerpo.add(cinto);

    // Hombreras / esclavina turquesa con reborde dorado
    const capaHombros = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 16, 1, true), matTeal);
    capaHombros.position.y = 1.38; capaHombros.castShadow = true;
    this.cuerpo.add(capaHombros);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.026, 8, 20), matLaton);
    collar.rotation.x = Math.PI / 2; collar.position.y = 1.48;
    this.cuerpo.add(collar);

    // Cabeza con capucha picuda y visera luminosa
    this.cabeza = new THREE.Group();
    this.cabeza.position.y = 1.62;
    this.cuerpo.add(this.cabeza);
    const cara = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), matVisor);
    cara.position.set(0, 0.02, 0.04);
    this.cabeza.add(cara);
    const capucha = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.72), matTeal);
    capucha.rotation.x = -0.35; capucha.position.set(0, 0.06, -0.02); capucha.castShadow = true;
    this.cabeza.add(capucha);
    const punta = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 10), matTeal);
    punta.rotation.x = -1.25; punta.position.set(0, 0.14, -0.2);
    this.cabeza.add(punta);

    // Piernas y botas articuladas
    this.piernaIzq = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.38, 4, 8), matTeal);
    this.piernaIzq.position.set(-0.13, 0.32, 0);
    this.piernaDer = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.38, 4, 8), matTeal);
    this.piernaDer.position.set(0.13, 0.32, 0);
    this.cuerpo.add(this.piernaIzq, this.piernaDer);

    // Brazos articulados
    this.brazoIzq = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.42, 4, 8), matTunica);
    this.brazoIzq.position.set(-0.32, 1.24, 0);
    this.brazoDer = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.42, 4, 8), matTunica);
    this.brazoDer.position.set(0.32, 1.24, 0);
    this.cuerpo.add(this.brazoIzq, this.brazoDer);

    // Bufanda larga de energía que ondea con el viento
    const bufGeo = new THREE.PlaneGeometry(0.24, 1.85, 3, 12);
    bufGeo.translate(0, -0.925, 0);
    bufGeo.userData.base = Float32Array.from(bufGeo.attributes.position.array);
    this.bufanda = new THREE.Mesh(bufGeo, this._matBufanda);
    this.bufanda.position.set(0, 1.46, -0.18);
    this.cuerpo.add(this.bufanda);

    // Astrolabio Vivo levitante sobre el hombro/espalda
    this.astrolabio = new THREE.Group();
    this.astrolabio.position.set(0.48, 1.72, -0.18);
    this.cuerpo.add(this.astrolabio);
    this.anilloAstro1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 28), matLaton);
    this.anilloAstro2 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 8, 24), matLaton);
    this.anilloAstro2.rotation.x = Math.PI * 0.4;
    this._matNucleoAstro = new THREE.MeshStandardMaterial({
      color: '#fff4cc', emissive: new THREE.Color('#ffd866'), emissiveIntensity: 2.5, roughness: 0.1
    });
    this.nucleoAstro = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), this._matNucleoAstro);
    this.astrolabio.add(this.anilloAstro1, this.anilloAstro2, this.nucleoAstro);

    // Ala-Vela desplegable (shader seda iridiscente + varillas de latón)
    this.alaGrupo = new THREE.Group();
    this.alaGrupo.position.set(0, 1.48, -0.2);
    this.cuerpo.add(this.alaGrupo);
    this._matAla = crearMatAlaVela();
    const formaAla = new THREE.Shape();
    formaAla.moveTo(0, 0);
    formaAla.quadraticCurveTo(0.95, 0.42, 2.35, -0.15);
    formaAla.quadraticCurveTo(1.55, -0.78, 0.72, -0.58);
    formaAla.lineTo(0, -0.82);
    formaAla.quadraticCurveTo(-0.72, -0.58, -1.55, -0.78);
    formaAla.quadraticCurveTo(-2.35, -0.15, -0.95, 0.42);
    formaAla.closePath();
    const alaGeo = new THREE.ShapeGeometry(formaAla, 14);
    alaGeo.rotateX(-Math.PI * 0.46);
    const alaMesh = new THREE.Mesh(alaGeo, this._matAla);
    this.alaGrupo.add(alaMesh);

    const varillaGeo = new THREE.CylinderGeometry(0.02, 0.012, 2.35, 6);
    varillaGeo.rotateZ(Math.PI / 2);
    const vI = new THREE.Mesh(varillaGeo, matLaton); vI.position.set(-1.15, 0.05, 0.05); vI.rotation.y = 0.18;
    const vD = new THREE.Mesh(varillaGeo, matLaton); vD.position.set(1.15, 0.05, 0.05); vD.rotation.y = -0.18;
    this.alaGrupo.add(vI, vD);
    this.alaGrupo.scale.setScalar(0.001);
    this.alaGrupo.visible = false;
  }

  setAfinacion(id) {
    this._afinacion = id;
    const c = COLORES_AFIN[id] || COLORES_AFIN.sol;
    this._matNucleoAstro.emissive.set(c);
    this._matBufanda.emissive.set(c);
    this._matAla.uniforms.uColorBase.value.set(id === 'tormenta' ? '#4f9dff' : (id === 'eco' ? '#3be6a8' : '#f7be59'));
  }

  teletransportar(x, z, yaw = null, yExtra = 0.05) {
    const esc = this.escena && this.escena.esc;
    const y = (esc && this.E ? this.E.alturaEn(esc, x, z) : 20) + yExtra;
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    this.enSuelo = yExtra <= 0.6;
    this.planeando = false;
    if (yaw != null) this.yaw = yaw;
    this._sincronizarVisual(0.016, 0);
    if (!this.cinematica && !this.primeraPersona) {
      const d = this.distCam;
      const cx = this.pos.x - Math.sin(this.yaw) * Math.cos(this.pitch) * d;
      const cz = this.pos.z - Math.cos(this.yaw) * Math.cos(this.pitch) * d;
      let cy = this.pos.y + 2.3 + Math.sin(this.pitch) * d;
      if (esc && this.E) {
        const hCam = this.E.alturaEn(esc, cx, cz);
        if (cy < hCam + 1.8) cy = hCam + 1.8;
      }
      this._camDesired.set(cx, cy, cz);
      this._camTarget.set(this.pos.x, this.pos.y + 1.85, this.pos.z);
      this.camara.position.copy(this._camDesired);
      this.camara.lookAt(this._camTarget);
    }
  }

  _sueloBajo(x, z, yRef) {
    const esc = this.escena && this.escena.esc;
    let h = esc && this.E ? this.E.alturaEn(esc, x, z) : -100;
    // Revisar plataformas transitables del SDK (pasarelas, puentes KonstruktJS, etc.)
    const sdk = this.escena && this.escena.sdk;
    if (sdk && typeof sdk.sueloBajo === 'function') {
      const info = sdk.sueloBajo(x, z, yRef + 0.65, 0.45);
      if (info && Number.isFinite(info.altura)) h = Math.max(h, info.altura);
    }
    // Plataformas dinámicas (Puentes Lunares de noche, Puentes de Basalto enfriados por lluvia)
    for (let i = 0; i < this.plataformasDinamicas.length; i++) {
      const p = this.plataformasDinamicas[i];
      if (p.activa && !p.activa()) continue;
      const dx = x - p.x, dz = z - p.z;
      const lx = dx * p.cos - dz * p.sin;
      const lz = dx * p.sin + dz * p.cos;
      if (Math.abs(lx) <= p.hx + 0.35 && Math.abs(lz) <= p.hz + 0.35 && p.y <= yRef + 1.25) {
        if (p.y > h) h = p.y;
      }
    }
    return h;
  }

  actualizar(dt, entrada, { permitirMovimiento = true } = {}) {
    this.t += dt;
    if (!this.navegando && permitirMovimiento) {
      this._actualizarFisica(dt, entrada);
    }
    this._sincronizarVisual(dt, Math.hypot(this.vel.x, this.vel.z));
    this._actualizarCamara(dt);
  }

  _actualizarFisica(dt, entrada) {
    // Dirección relativa a la cámara (yaw)
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);
    const rgtX = -Math.cos(this.yaw);
    const rgtZ = Math.sin(this.yaw);
    let ix = 0, iz = 0;
    if (entrada.adelante) { ix += fwdX; iz += fwdZ; }
    if (entrada.atras) { ix -= fwdX; iz -= fwdZ; }
    if (entrada.izquierda) { ix -= rgtX; iz -= rgtZ; }
    if (entrada.derecha) { ix += rgtX; iz += rgtZ; }
    if (entrada.joyX || entrada.joyY) {
      ix += rgtX * entrada.joyX - fwdX * entrada.joyY;
      iz += rgtZ * entrada.joyX - fwdZ * entrada.joyY;
    }
    const len = Math.hypot(ix, iz);
    if (len > 0.01) { ix /= Math.max(1, len); iz /= Math.max(1, len); }

    // Salto y despliegue del Ala-Vela
    if (this.enSuelo) this._coyote = 0.16;
    else this._coyote = Math.max(0, this._coyote - dt);

    if (entrada.saltoReciente) {
      entrada.saltoReciente = false;
      if (this._coyote > 0) {
        this.vel.y = VEL_SALTO;
        this.enSuelo = false;
        this._coyote = 0;
        this.planeando = false;
      } else {
        this.planeando = !this.planeando;
      }
    }

    // Comprobar columnas térmicas ascendentes
    let fuerzaTermica = 0;
    for (let i = 0; i < this.termicas.length; i++) {
      const tm = this.termicas[i];
      if (tm.activa && !tm.activa()) continue;
      const d = Math.hypot(this.pos.x - tm.x, this.pos.z - tm.z);
      if (d <= tm.r && this.pos.y >= tm.yBase - 4 && this.pos.y <= tm.yTop) {
        fuerzaTermica = Math.max(fuerzaTermica, tm.fuerza || 13.5);
      }
    }

    // Comprobar anillos de impulso aéreo
    for (let i = 0; i < this.anillosBoost.length; i++) {
      const an = this.anillosBoost[i];
      if (an.cd && an.cd > 0) { an.cd -= dt; continue; }
      const d = Math.hypot(this.pos.x - an.x, this.pos.y + 1.0 - an.y, this.pos.z - an.z);
      if (d <= (an.r || 4.8)) {
        an.cd = 2.0;
        const boost = 24 * this.multiplicadorVuelo;
        this.vel.x = Math.sin(this.yaw) * boost;
        this.vel.z = Math.cos(this.yaw) * boost;
        this.vel.y = Math.max(this.vel.y, 9.5);
        this.planeando = true;
        if (this.alAnillo) this.alAnillo(an);
      }
    }

    if (this.planeando && !this.enSuelo) {
      const velPlan = (entrada.correr ? 26 : 18) * this.multiplicadorVuelo;
      if (len > 0.01) {
        this.vel.x += (ix * velPlan - this.vel.x) * Math.min(1, dt * 3.8);
        this.vel.z += (iz * velPlan - this.vel.z) * Math.min(1, dt * 3.8);
      } else {
        this.vel.x += (fwdX * velPlan * 0.85 - this.vel.x) * Math.min(1, dt * 2.2);
        this.vel.z += (fwdZ * velPlan * 0.85 - this.vel.z) * Math.min(1, dt * 2.2);
      }
      const descensoBase = (entrada.correr ? -6.2 : -2.1) / this.multiplicadorSustentacion;
      const objetivoVy = fuerzaTermica > 0 ? Math.min(14, fuerzaTermica) : descensoBase;
      this.vel.y += (objetivoVy - this.vel.y) * Math.min(1, dt * 3.2);
      // Estela brillante en vuelo
      this._tEstela -= dt;
      if (this._tEstela <= 0 && this.vfx) {
        this._tEstela = 0.04;
        this.vfx.estela(
          { x: this.pos.x + (Math.random() - 0.5) * 1.4, y: this.pos.y + 1.3, z: this.pos.z + (Math.random() - 0.5) * 1.4 },
          fuerzaTermica > 0 ? '#9efff0' : '#ffe082',
          { x: 0, y: 0.3, z: 0 },
          0.55 * this.brilloEstela
        );
      }
    } else {
      const velObj = entrada.correr ? VEL_CORRER : VEL_ANDAR;
      const acel = this.enSuelo ? 12 : 5;
      this.vel.x += (ix * velObj - this.vel.x) * Math.min(1, dt * acel);
      this.vel.z += (iz * velObj - this.vel.z) * Math.min(1, dt * acel);
      if (fuerzaTermica > 0) {
        this.vel.y = Math.min(12, this.vel.y + (fuerzaTermica + 10) * dt);
        this.planeando = true;
      } else {
        this.vel.y -= GRAVEDAD * dt;
      }
    }

    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.pos.z += this.vel.z * dt;

    // Colisiones con estructuras del motor
    const sdk = this.escena && this.escena.sdk;
    if (sdk && typeof sdk.resolverCapsula === 'function') {
      sdk.resolverCapsula(this.pos, this.vel, { radio: 0.45, alto: 1.75, pasoAlto: 0.9 });
    } else {
      const esc = this.escena && this.escena.esc;
      const lim = esc ? esc.terreno.tam * 0.5 - 3 : 240;
      this.pos.x = THREE.MathUtils.clamp(this.pos.x, -lim, lim);
      this.pos.z = THREE.MathUtils.clamp(this.pos.z, -lim, lim);
    }

    const hSuelo = this._sueloBajo(this.pos.x, this.pos.z, this.pos.y);
    const esc = this.escena && this.escena.esc;
    const nivelAgua = esc && esc.terreno.agua && esc.terreno.agua.activa ? esc.terreno.agua.nivel : -999;

    if (this.pos.y <= hSuelo) {
      this.pos.y = hSuelo;
      if (this.vel.y < 0) this.vel.y = 0;
      this.enSuelo = true;
      this.planeando = false;
    } else if (this.pos.y <= nivelAgua - 0.15) {
      // Flotación suave si cae al océano
      this.pos.y = nivelAgua - 0.15;
      this.vel.y = Math.max(0, this.vel.y);
      this.enSuelo = true;
      this.planeando = false;
    } else {
      this.enSuelo = false;
    }

    // Orientar el cuerpo suavemente hacia la dirección de avance
    const vH = Math.hypot(this.vel.x, this.vel.z);
    if (vH > 0.6) {
      const angObj = Math.atan2(this.vel.x, this.vel.z);
      let d = angObj - this.cuerpo.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.cuerpo.rotation.y += d * Math.min(1, dt * 10);
    }

    // Interactuar con hierba real y fauna del motor
    if (this.escena && this.enSuelo && vH > 0.5) {
      if (typeof this.escena.pisarHierba === 'function') {
        this.escena.pisarHierba('lira', this.pos, { radio: 0.55 });
      }
      if (typeof this.escena.espantarAnimales === 'function') {
        this.escena.espantarAnimales('lira', this.pos, { fuerza: entrada.correr ? 1.5 : 0.85 });
      }
    }
  }

  _sincronizarVisual(dt, vH) {
    this.raiz.position.copy(this.pos);
    this.raiz.visible = !this.primeraPersona;

    // Despliegue suave del Ala-Vela
    const objAla = this.planeando ? 1 : 0;
    this.despliegueAla += (objAla - this.despliegueAla) * Math.min(1, dt * 9);
    this.alaGrupo.visible = this.despliegueAla > 0.03;
    if (this.alaGrupo.visible) {
      this.alaGrupo.scale.set(this.despliegueAla, this.despliegueAla, this.despliegueAla);
      this._matAla.uniforms.uTiempo.value = this.t;
      this._matAla.uniforms.uVelocidad.value = vH;
      this._matAla.uniforms.uDespliegue.value = this.despliegueAla;
    }

    // Postura de vuelo / carrera / reposo
    if (this.planeando) {
      this.cuerpo.rotation.x += (0.58 - this.cuerpo.rotation.x) * Math.min(1, dt * 6);
      this.brazoIzq.rotation.z = 1.25; this.brazoDer.rotation.z = -1.25;
      this.piernaIzq.rotation.x = 0.25; this.piernaDer.rotation.x = 0.18;
    } else if (this.navegando) {
      this.cuerpo.rotation.x *= 0.85;
      this.brazoIzq.rotation.z = 0.25; this.brazoDer.rotation.z = -0.25;
      this.piernaIzq.rotation.x = -0.35; this.piernaDer.rotation.x = -0.35;
    } else {
      this.cuerpo.rotation.x *= 0.85;
      const amp = Math.min(1, vH / VEL_CORRER);
      const fase = this.t * (vH > 1 ? 11 : 2);
      this.piernaIzq.rotation.x = Math.sin(fase) * 0.65 * amp;
      this.piernaDer.rotation.x = -Math.sin(fase) * 0.65 * amp;
      this.brazoIzq.rotation.x = -Math.sin(fase) * 0.55 * amp;
      this.brazoDer.rotation.x = Math.sin(fase) * 0.55 * amp;
      this.brazoIzq.rotation.z = 0.12; this.brazoDer.rotation.z = -0.12;
    }

    // Astrolabio vivo girando
    this.anilloAstro1.rotation.y += dt * 1.4;
    this.anilloAstro1.rotation.x += dt * 0.7;
    this.anilloAstro2.rotation.z -= dt * 2.1;
    this.nucleoAstro.rotation.y += dt * 2.5;
    this.astrolabio.position.y = 1.72 + Math.sin(this.t * 2.6) * 0.08;

    // Bufanda fluida ondeando
    const g = this.bufanda.geometry;
    const pa = g.attributes.position;
    const base = g.userData.base;
    const viento = Math.max(0.35, vH / 10);
    for (let i = 0; i < pa.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2];
      const f = -by / 1.85;
      const ola = Math.sin(this.t * (5 + viento * 2.5) - f * 4.5 + bx * 3) * (0.06 + viento * 0.12) * f;
      pa.setZ(i, bz - f * f * (0.35 + viento * 0.62) + ola);
      pa.setX(i, bx + Math.sin(this.t * 3.4 - f * 3.2) * 0.06 * f);
      pa.setY(i, by + f * f * viento * 0.34);
    }
    pa.needsUpdate = true;
    g.computeVertexNormals();
  }

  _actualizarCamara(dt) {
    if (this.cinematica) {
      this.camara.position.lerp(this.cinematica.pos, Math.min(1, dt * 4));
      this._camTarget.lerp(this.cinematica.lookAt, Math.min(1, dt * 4));
      this.camara.lookAt(this._camTarget);
      return;
    }
    const vH = Math.hypot(this.vel.x, this.vel.z);
    const fovObj = this.planeando ? Math.min(76, 62 + vH * 0.52) : (this.navegando ? 68 : 60);
    this.camara.fov += (fovObj - this.camara.fov) * Math.min(1, dt * 4);
    this.camara.updateProjectionMatrix();

    if (this.primeraPersona) {
      const ojo = this._camDesired.set(this.pos.x, this.pos.y + 1.65, this.pos.z);
      this.camara.position.copy(ojo);
      const mira = this._camTarget.set(
        this.pos.x + Math.sin(this.yaw) * Math.cos(this.pitch) * 10,
        this.pos.y + 1.65 - Math.sin(this.pitch) * 10,
        this.pos.z + Math.cos(this.yaw) * Math.cos(this.pitch) * 10
      );
      this.camara.lookAt(mira);
      return;
    }

    const d = this.planeando ? this.distCam + 2.2 : (this.navegando ? this.distCam + 4.4 : this.distCam);
    const cx = this.pos.x - Math.sin(this.yaw) * Math.cos(this.pitch) * d;
    const cz = this.pos.z - Math.cos(this.yaw) * Math.cos(this.pitch) * d;
    let cy = this.pos.y + 2.3 + Math.sin(this.pitch) * d;
    const esc = this.escena && this.escena.esc;
    if (esc && this.E) {
      const hCam = this.E.alturaEn(esc, cx, cz);
      if (cy < hCam + 1.6) cy = hCam + 1.6;
    }
    this._camDesired.set(cx, cy, cz);
    this.camara.position.lerp(this._camDesired, Math.min(1, dt * 8.5));
    this._camTarget.set(this.pos.x, this.pos.y + 1.85, this.pos.z);
    this.camara.lookAt(this._camTarget);
  }

  destruir() {
    this.raiz.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.dispose) o.material.dispose();
    });
    this.scene.remove(this.raiz);
  }
}
