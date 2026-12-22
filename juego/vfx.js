// Sistema de VFX en pool para «Solsticio: El Tejedor de Cielos».
// Usa UNA sola PointLight fija reutilizable (nunca añade/quita luces en marcha para evitar
// recompilar shaders). Soporta partículas en pool, proyectiles solares, rayos 3D quebrados,
// onda de sonar de 130 m pegada al terreno (y que tumba la hierba real) y pilares de santuario.
import * as THREE from 'three';
import { crearMatOndaSonar, crearMatHazSolar } from './shaders.js';

const MAX_PARTICULAS = 420;

function texturaChispa() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,245,200,0.85)');
  g.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export class VFXSolsticio {
  constructor(scene, escena, E) {
    this.scene = scene;
    this.escena = escena;
    this.E = E;
    this.grupo = new THREE.Group();
    this.grupo.name = 'solsticio-vfx';
    this.scene.add(this.grupo);

    // Única PointLight dinámica fija (reutilizada para destellos, rayos y pulsos)
    this.luzDestello = new THREE.PointLight('#ffd87a', 0, 28, 1.5);
    this.luzDestello.position.set(0, -100, 0);
    this.grupo.add(this.luzDestello);
    this._tLuz = 0;

    // Pool de partículas
    this._pos = new Float32Array(MAX_PARTICULAS * 3);
    this._col = new Float32Array(MAX_PARTICULAS * 3);
    this._vel = new Float32Array(MAX_PARTICULAS * 3);
    this._vida = new Float32Array(MAX_PARTICULAS);
    this._vidaMax = new Float32Array(MAX_PARTICULAS);
    for (let i = 0; i < MAX_PARTICULAS; i++) this._pos[i * 3 + 1] = -9999;

    const geoP = new THREE.BufferGeometry();
    geoP.setAttribute('position', new THREE.BufferAttribute(this._pos, 3));
    geoP.setAttribute('color', new THREE.BufferAttribute(this._col, 3));
    this._matP = new THREE.PointsMaterial({
      size: 0.72,
      map: texturaChispa(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    this._pts = new THREE.Points(geoP, this._matP);
    this._pts.frustumCulled = false;
    this.grupo.add(this._pts);
    this._cursorP = 0;

    this._ondas = [];
    this._rayos = [];
    this._proyectiles = [];
    this._pilares = [];
    this._t = 0;
  }

  _flash(pos, color, intensidad = 6, dur = 0.35) {
    this.luzDestello.position.set(pos.x, pos.y + 1.2, pos.z);
    this.luzDestello.color.set(color);
    this.luzDestello.intensity = intensidad;
    this._tLuz = dur;
    this._tLuzMax = dur;
  }

  estela(pos, color = '#ffd977', vel = { x: 0, y: 1.2, z: 0 }, vida = 0.7) {
    const i = this._cursorP;
    this._cursorP = (this._cursorP + 1) % MAX_PARTICULAS;
    const c = new THREE.Color(color);
    this._pos[i * 3] = pos.x;
    this._pos[i * 3 + 1] = pos.y;
    this._pos[i * 3 + 2] = pos.z;
    this._col[i * 3] = c.r;
    this._col[i * 3 + 1] = c.g;
    this._col[i * 3 + 2] = c.b;
    this._vel[i * 3] = vel.x;
    this._vel[i * 3 + 1] = vel.y;
    this._vel[i * 3 + 2] = vel.z;
    this._vida[i] = vida;
    this._vidaMax[i] = vida;
  }

  explosion(pos, color = '#ffd86b', cantidad = 26, rapidez = 9) {
    for (let k = 0; k < cantidad; k++) {
      const a = Math.random() * Math.PI * 2;
      const e = (Math.random() - 0.15) * Math.PI * 0.7;
      const r = rapidez * (0.4 + Math.random() * 0.8);
      this.estela(
        pos,
        color,
        { x: Math.cos(a) * Math.cos(e) * r, y: Math.sin(e) * r + 1.6, z: Math.sin(a) * Math.cos(e) * r },
        0.55 + Math.random() * 0.65
      );
    }
    this._flash(pos, color, 8, 0.42);
  }

  ondaSonar(pos, radioMax = 110, color = '#4de6ff') {
    const segs = 72;
    const geo = new THREE.RingGeometry(0.84, 1.0, segs, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = crearMatOndaSonar();
    mat.uniforms.uColor.value.set(color);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y + 0.9, pos.z);
    mesh.renderOrder = 8;
    this.grupo.add(mesh);
    this._ondas.push({
      mesh, mat, cx: pos.x, cy: pos.y, cz: pos.z,
      radio: 1.5, radioMax, t: 0, dur: 1.75
    });
    this._flash(pos, color, 5, 0.55);
  }

  pulsoViento(pos, radioMax = 16) {
    this.ondaSonar(pos, radioMax, '#70ffe8');
    this.explosion(pos, '#a8fff3', 18, 12);
  }

  rayo3D(desde, hasta, color = '#9be7ff', dur = 0.45, grosor = 0.22) {
    const g = new THREE.Group();
    const pasos = 10;
    const pts = [];
    for (let i = 0; i <= pasos; i++) {
      const f = i / pasos;
      const x = THREE.MathUtils.lerp(desde.x, hasta.x, f);
      const y = THREE.MathUtils.lerp(desde.y, hasta.y, f);
      const z = THREE.MathUtils.lerp(desde.z, hasta.z, f);
      const jitter = i === 0 || i === pasos ? 0 : 2.8 * (1 - Math.abs(f - 0.5));
      pts.push(new THREE.Vector3(
        x + (Math.random() - 0.5) * jitter,
        y,
        z + (Math.random() - 0.5) * jitter
      ));
    }
    const curva = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curva, 20, grosor, 5, false);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const m = new THREE.Mesh(geo, mat);
    g.add(m);
    const matCore = new THREE.MeshBasicMaterial({
      color: '#ffffff', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false
    });
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 20, grosor * 0.45, 4, false), matCore));
    this.grupo.add(g);
    this._rayos.push({ g, mats: [mat, matCore], t: 0, dur });
    this._flash(hasta, color, 14, 0.35);
    this.explosion(hasta, color, 20, 11);
  }

  lanzarProyectil(origen, dir, { color = '#ffd966', velocidad = 46, vida = 2.6, radio = 0.48, alChocar = null } = {}) {
    const geo = new THREE.SphereGeometry(radio, 12, 10);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(origen.x, origen.y, origen.z);
    this.grupo.add(mesh);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(radio * 1.9, 10, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.add(halo);
    this._proyectiles.push({
      mesh,
      vel: new THREE.Vector3(dir.x, dir.y, dir.z).normalize().multiplyScalar(velocidad),
      color,
      t: 0,
      vida,
      alChocar
    });
    this._flash(origen, color, 6, 0.25);
  }

  crearPilarSantuario(pos, destino, color = '#ffd76a') {
    const g = new THREE.Group();
    const matV = crearMatHazSolar(color);
    const colGeo = new THREE.CylinderGeometry(1.6, 3.2, 140, 16, 1, true);
    const col = new THREE.Mesh(colGeo, matV);
    col.position.set(pos.x, pos.y + 70, pos.z);
    g.add(col);

    if (destino) {
      const a = new THREE.Vector3(pos.x, pos.y + 18, pos.z);
      const b = new THREE.Vector3(destino.x, destino.y + 22, destino.z);
      const mid = a.clone().lerp(b, 0.5);
      mid.y += 48;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const arco = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.85, 8, false), crearMatHazSolar(color));
      g.add(arco);
    }
    this.grupo.add(g);
    this._pilares.push({ g, matV });
    return g;
  }

  actualizar(dt) {
    this._t += dt;

    // Luz fija de destello
    if (this._tLuz > 0) {
      this._tLuz = Math.max(0, this._tLuz - dt);
      if (this._tLuz <= 0) this.luzDestello.intensity = 0;
      else this.luzDestello.intensity *= Math.pow(0.1, dt / Math.max(0.08, this._tLuzMax));
    }

    // Partículas en pool
    let sucio = false;
    for (let i = 0; i < MAX_PARTICULAS; i++) {
      if (this._vida[i] <= 0) continue;
      this._vida[i] -= dt;
      if (this._vida[i] <= 0) {
        this._pos[i * 3 + 1] = -9999;
      } else {
        this._pos[i * 3] += this._vel[i * 3] * dt;
        this._pos[i * 3 + 1] += this._vel[i * 3 + 1] * dt;
        this._pos[i * 3 + 2] += this._vel[i * 3 + 2] * dt;
        this._vel[i * 3 + 1] -= 2.2 * dt;
      }
      sucio = true;
    }
    if (sucio) {
      this._pts.geometry.attributes.position.needsUpdate = true;
      this._pts.geometry.attributes.color.needsUpdate = true;
    }

    // Ondas de sonar (doblan la hierba real en círculo al expandirse!)
    for (let i = this._ondas.length - 1; i >= 0; i--) {
      const o = this._ondas[i];
      o.t += dt;
      const p = Math.min(1, o.t / o.dur);
      o.radio = 2 + (o.radioMax - 2) * (1 - Math.pow(1 - p, 2.2));
      o.mesh.scale.set(o.radio, 1, o.radio);
      const yTer = this.escena && this.escena.esc && this.E
        ? this.E.alturaEn(this.escena.esc, o.cx, o.cz) : o.cy;
      o.mesh.position.y = yTer + 1.2 + p * 3.0;
      o.mat.uniforms.uProgreso.value = p;
      // Pisar la hierba en 8 puntos del frente de onda cerca del jugador
      if (this.escena && typeof this.escena.pisarHierba === 'function' && o.radio < 28) {
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          this.escena.pisarHierba(`sonar_${a}`, {
            x: o.cx + Math.cos(ang) * o.radio,
            y: yTer,
            z: o.cz + Math.sin(ang) * o.radio
          }, { radio: 1.6 });
        }
      }
      if (p >= 1) {
        this.grupo.remove(o.mesh);
        o.mesh.geometry.dispose();
        o.mat.dispose();
        this._ondas.splice(i, 1);
      }
    }

    // Rayos 3D
    for (let i = this._rayos.length - 1; i >= 0; i--) {
      const r = this._rayos[i];
      r.t += dt;
      const a = Math.max(0, 1 - r.t / r.dur);
      r.mats.forEach(m => { m.opacity = a; });
      if (r.t >= r.dur) {
        r.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        r.mats.forEach(m => m.dispose());
        this.grupo.remove(r.g);
        this._rayos.splice(i, 1);
      }
    }

    // Proyectiles
    for (let i = this._proyectiles.length - 1; i >= 0; i--) {
      const p = this._proyectiles[i];
      p.t += dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (Math.random() < 0.7) this.estela(p.mesh.position, p.color, { x: 0, y: 0.4, z: 0 }, 0.28);
      let impacta = false;
      if (p.alChocar && p.alChocar(p.mesh.position, p)) impacta = true;
      const esc = this.escena && this.escena.esc;
      if (!impacta && esc && this.E && p.mesh.position.y <= this.E.alturaEn(esc, p.mesh.position.x, p.mesh.position.z)) {
        impacta = true;
      }
      if (impacta || p.t >= p.vida) {
        this.explosion(p.mesh.position, p.color, 16, 8);
        p.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.grupo.remove(p.mesh);
        this._proyectiles.splice(i, 1);
      }
    }

    // Animar pilares de santuarios
    for (const pl of this._pilares) {
      pl.matV.uniforms.uTiempo.value = this._t;
      pl.g.traverse(o => {
        if (o.material && o.material.uniforms && o.material.uniforms.uTiempo) {
          o.material.uniforms.uTiempo.value = this._t;
        }
      });
    }
  }

  limpiarPilares() {
    for (const pl of this._pilares) {
      pl.g.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      this.grupo.remove(pl.g);
    }
    this._pilares = [];
  }

  destruir() {
    this.limpiarPilares();
    this.grupo.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.dispose) o.material.dispose();
    });
    this.scene.remove(this.grupo);
  }
}
