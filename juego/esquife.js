// Esquife Solar — catamarán ceremonial para surcar el océano FFT del Archipiélago del Solsticio.
// Cascos gemelos de cedro con remaches de latón, vela solar translúcida que se hincha con el viento,
// linterna de proa emisiva (sin PointLight extra) y física suave reactiva al viento y oleaje.
import * as THREE from 'three';
import { pbrMaderaEsquife, pbrLatonCeleste, pbrSedaSolar } from './pbr-procedural.js';

export class EsquifeSolar {
  constructor(scene, escena, E, vfx) {
    this.scene = scene;
    this.escena = escena;
    this.E = E;
    this.vfx = vfx;

    this.pos = new THREE.Vector3(64, 0, 92);
    this.yaw = 2.4;
    this.vel = 0;
    this.montado = false;
    this.t = 0;
    this._tEstela = 0;

    this._construir();
    this.scene.add(this.grupo);
  }

  _construir() {
    this.grupo = new THREE.Group();
    this.grupo.name = 'esquife-solar';

    const mMadera = pbrMaderaEsquife();
    const mLaton = pbrLatonCeleste();
    const mSeda = pbrSedaSolar();

    const matCasco = new THREE.MeshStandardMaterial({
      map: mMadera.map, bumpMap: mMadera.bumpMap, bumpScale: 0.03,
      roughnessMap: mMadera.roughnessMap, roughness: 0.72, metalness: 0.1
    });
    const matLaton = new THREE.MeshStandardMaterial({
      map: mLaton.map, bumpMap: mLaton.bumpMap, bumpScale: 0.02,
      roughnessMap: mLaton.roughnessMap, roughness: 0.34, metalness: 0.9
    });
    this._matVela = new THREE.MeshStandardMaterial({
      map: mSeda.map, emissive: new THREE.Color('#d9922f'), emissiveIntensity: 0.35,
      roughness: 0.55, metalness: 0.08, side: THREE.DoubleSide, transparent: true, opacity: 0.92
    });
    const matFarol = new THREE.MeshStandardMaterial({
      color: '#fff4c8', emissive: new THREE.Color('#ffcb55'), emissiveIntensity: 2.6, roughness: 0.1
    });

    // Cascos gemelos esbeltos
    const cascoGeo = new THREE.BoxGeometry(0.68, 0.58, 6.2, 2, 2, 8);
    const pa = cascoGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const z = pa.getZ(i) / 3.1;
      const y = pa.getY(i);
      const afin = 1 - Math.pow(Math.abs(z), 1.8) * 0.85;
      pa.setX(i, pa.getX(i) * afin * (y < 0 ? 0.65 : 1));
      if (z > 0.35) pa.setY(i, y + (z - 0.35) * 0.7);
    }
    cascoGeo.computeVertexNormals();

    const hullL = new THREE.Mesh(cascoGeo, matCasco); hullL.position.set(-1.35, 0.25, 0); hullL.castShadow = true;
    const hullR = new THREE.Mesh(cascoGeo, matCasco); hullR.position.set(1.35, 0.25, 0); hullR.castShadow = true;
    this.grupo.add(hullL, hullR);

    // Puntas de latón en las proas
    const proaGeo = new THREE.ConeGeometry(0.24, 1.05, 8);
    proaGeo.rotateX(Math.PI / 2);
    const pL = new THREE.Mesh(proaGeo, matLaton); pL.position.set(-1.35, 0.66, 3.35);
    const pR = new THREE.Mesh(proaGeo, matLaton); pR.position.set(1.35, 0.66, 3.35);
    this.grupo.add(pL, pR);

    // Cubierta central y travesaños
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 4.1), matCasco);
    deck.position.set(0, 0.56, -0.15); deck.castShadow = true; deck.receiveShadow = true;
    this.grupo.add(deck);
    const vigaF = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8), matLaton);
    vigaF.rotation.z = Math.PI / 2; vigaF.position.set(0, 0.54, 1.45);
    const vigaT = vigaF.clone(); vigaT.position.z = -1.65;
    this.grupo.add(vigaF, vigaT);

    // Mástil y verga dorada
    const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 10), matLaton);
    mastil.position.set(0, 3.55, 0.55); mastil.castShadow = true;
    this.grupo.add(mastil);

    const velaGeo = new THREE.PlaneGeometry(3.8, 4.7, 10, 12);
    velaGeo.userData.base = Float32Array.from(velaGeo.attributes.position.array);
    this.vela = new THREE.Mesh(velaGeo, this._matVela);
    this.vela.position.set(0, 3.65, 0.65); this.vela.castShadow = true;
    this.grupo.add(this.vela);

    // Timón y farol de proa emisivo
    const timon = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 20), matLaton);
    timon.position.set(0, 1.35, -1.25);
    this.grupo.add(timon);
    const farol = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), matFarol);
    farol.position.set(0, 1.15, 2.05);
    this.grupo.add(farol);
  }

  invocarCerca(posRef, yawRef) {
    const esc = this.escena && this.escena.esc;
    if (!esc || !esc.terreno.agua || !esc.terreno.agua.activa) return false;
    // Busca agua próxima delante del jugador (o en el borde costero más cercano)
    for (let d = 5; d <= 55; d += 4) {
      const tx = posRef.x + Math.sin(yawRef) * d;
      const tz = posRef.z + Math.cos(yawRef) * d;
      if (this.E.alturaEn(esc, tx, tz) < esc.terreno.agua.nivel - 0.6) {
        this.pos.set(tx, esc.terreno.agua.nivel, tz);
        this.yaw = yawRef;
        this.vel = 0;
        return true;
      }
    }
    this.pos.set(66, esc.terreno.agua.nivel, 96);
    this.yaw = 2.4;
    this.vel = 0;
    return true;
  }

  actualizar(dt, entrada, vientoFactor = 0.4) {
    this.t += dt;
    const esc = this.escena && this.escena.esc;
    const nivel = esc && esc.terreno.agua ? esc.terreno.agua.nivel : 0;

    if (this.montado) {
      const maxVel = (entrada.correr ? 25 : 16) * (0.85 + vientoFactor * 0.6);
      let aceleracion = 0;
      if (entrada.adelante) aceleracion += 1;
      if (entrada.atras) aceleracion -= 0.55;
      if (entrada.joyY) aceleracion += -entrada.joyY;
      this.vel += (aceleracion * maxVel - this.vel) * Math.min(1, dt * 2.4);

      let giro = 0;
      if (entrada.izquierda) giro += 1;
      if (entrada.derecha) giro -= 1;
      if (entrada.joyX) giro += -entrada.joyX;
      this.yaw += giro * 1.45 * dt * (0.4 + Math.min(1, Math.abs(this.vel) / 10) * 0.6);

      const nx = this.pos.x + Math.sin(this.yaw) * this.vel * dt;
      const nz = this.pos.z + Math.cos(this.yaw) * this.vel * dt;
      const lim = esc ? esc.terreno.tam * 0.5 - 8 : 240;
      const cx = THREE.MathUtils.clamp(nx, -lim, lim);
      const cz = THREE.MathUtils.clamp(nz, -lim, lim);
      if (esc && this.E.alturaEn(esc, cx, cz) < nivel - 0.15) {
        this.pos.x = cx;
        this.pos.z = cz;
      } else {
        this.vel *= -0.15;
      }

      // Estela de espuma blanca en las popas
      this._tEstela -= dt;
      if (this._tEstela <= 0 && Math.abs(this.vel) > 2 && this.vfx) {
        this._tEstela = 0.05;
        const bx = -Math.sin(this.yaw) * 3.1, bz = -Math.cos(this.yaw) * 3.1;
        this.vfx.estela({ x: this.pos.x + bx + (Math.random() - 0.5) * 2.2, y: nivel + 0.18, z: this.pos.z + bz + (Math.random() - 0.5) * 2.2 }, '#dff8ff', { x: 0, y: 0.7, z: 0 }, 0.65);
      }
    } else {
      this.vel *= Math.pow(0.25, dt);
    }

    // Balanceo de olas
    const ola = Math.sin(this.t * 1.8 + this.pos.x * 0.08) * 0.14 * (0.7 + vientoFactor);
    this.pos.y = nivel + ola;
    this.grupo.position.copy(this.pos);
    this.grupo.rotation.y = this.yaw;
    this.grupo.rotation.x = Math.sin(this.t * 1.4) * 0.03 * (0.6 + vientoFactor);
    this.grupo.rotation.z = Math.cos(this.t * 1.65) * 0.045 * (0.6 + vientoFactor);

    // Hinchar la vela según el viento y la velocidad
    const pa = this.vela.geometry.attributes.position;
    const base = this.vela.geometry.userData.base;
    const panza = 0.35 + vientoFactor * 0.65 + Math.abs(this.vel) * 0.02;
    for (let i = 0; i < pa.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1];
      const u = bx / 1.9, v = by / 2.35;
      const curva = Math.max(0, 1 - u * u * 0.65) * Math.max(0, 1 - v * v * 0.75);
      pa.setZ(i, curva * panza + Math.sin(this.t * 4 + by) * 0.04 * vientoFactor);
    }
    pa.needsUpdate = true;
    this.vela.geometry.computeVertexNormals();
  }

  destruir() {
    this.grupo.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.dispose) o.material.dispose();
    });
    this.scene.remove(this.grupo);
  }
}
