// Shaders GLSL personalizados de «Solsticio: El Tejedor de Cielos».
// Compatibles con WebGL2 y WebGL1, sin dependencias externas ni WebGPU.
import * as THREE from 'three';

export function crearMatAlaVela() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTiempo: { value: 0 },
      uVelocidad: { value: 0 },
      uDespliegue: { value: 1 },
      uColorBase: { value: new THREE.Color('#f7be59') },
      uColorBorde: { value: new THREE.Color('#38e2d8') }
    },
    vertexShader: /* glsl */`
      uniform float uTiempo;
      uniform float uVelocidad;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float aleteo = sin(uTiempo * (6.0 + uVelocidad * 0.28) + pos.x * 4.5) * (0.04 + uVelocidad * 0.005);
        pos.y += aleteo * abs(pos.x) * 0.4;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTiempo;
      uniform float uDespliegue;
      uniform vec3 uColorBase;
      uniform vec3 uColorBorde;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec3 V = normalize(cameraPosition - vPosW);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalW), V)), 2.2);
        float nervio = smoothstep(0.06, 0.0, abs(fract(vUv.x * 6.0) - 0.5));
        vec3 col = mix(uColorBase, uColorBorde, clamp(fresnel * 0.9 + vUv.y * 0.35, 0.0, 1.0));
        col += vec3(1.0, 0.9, 0.55) * nervio * 0.45;
        float pulso = 0.86 + 0.14 * sin(uTiempo * 3.0 + vUv.x * 8.0);
        float alpha = (0.72 + fresnel * 0.26) * uDespliegue * pulso;
        gl_FragColor = vec4(col * 1.2, alpha);
      }`
  });
}

export function crearMatHazSolar(color = '#ffd56a') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTiempo: { value: 0 },
      uIntensidad: { value: 1.0 },
      uColor: { value: new THREE.Color(color) }
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTiempo;
      uniform float uIntensidad;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec3 V = normalize(cameraPosition - vPosW);
        float eje = pow(max(0.0, abs(dot(normalize(vNormalW), V))), 1.3);
        float flujo = 0.72 + 0.28 * sin(vUv.y * 28.0 - uTiempo * 5.0);
        float borde = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float a = eje * flujo * borde * 0.85 * uIntensidad;
        gl_FragColor = vec4(uColor * (1.5 + 0.5 * eje), a);
      }`
  });
}

export function crearMatTermica() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTiempo: { value: 0 },
      uFuerza: { value: 1.0 },
      uColor: { value: new THREE.Color('#ffe088') }
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTiempo;
      uniform float uFuerza;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float espiral1 = smoothstep(0.86, 0.99, sin(vUv.x * 18.8495 + vUv.y * 22.0 - uTiempo * 4.8));
        float espiral2 = smoothstep(0.89, 0.995, sin(vUv.x * 12.5663 - vUv.y * 16.0 - uTiempo * 3.6));
        float fadeY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float halo = (0.015 + espiral1 * 0.22 + espiral2 * 0.16) * fadeY * uFuerza;
        vec3 col = mix(uColor, vec3(0.68, 0.97, 1.0), espiral2 * 0.45);
        gl_FragColor = vec4(col, halo);
      }`
  });
}

export function crearMatPuenteLunar() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTiempo: { value: 0 },
      uVisibilidad: { value: 0 },
      uColorA: { value: new THREE.Color('#66d9ff') },
      uColorB: { value: new THREE.Color('#d2efff') }
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTiempo;
      uniform float uVisibilidad;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 g = vUv * vec2(10.0, 3.0);
        vec2 f = fract(g) - 0.5;
        float estrella = smoothstep(0.14, 0.02, length(f)) * step(0.45, hash(floor(g)));
        float borde = smoothstep(0.32, 0.49, abs(vUv.y - 0.5));
        float runas = smoothstep(0.06, 0.0, abs(fract(vUv.x * 16.0 - uTiempo * 0.25) - 0.5)) * 0.35;
        float pulso = 0.8 + 0.2 * sin(uTiempo * 2.2 + vUv.x * 10.0);
        vec3 col = mix(uColorA, uColorB, clamp(estrella + borde, 0.0, 1.0));
        float a = clamp((0.36 + borde * 0.55 + estrella * 0.65 + runas) * pulso, 0.0, 1.0) * uVisibilidad;
        if (a < 0.02) discard;
        gl_FragColor = vec4(col * 1.35, a);
      }`
  });
}

export function crearMatOndaSonar() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uProgreso: { value: 0 },
      uColor: { value: new THREE.Color('#4de6ff') }
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uProgreso;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float anillo = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float alfa = anillo * (1.0 - uProgreso) * (1.0 - uProgreso * 0.6) * 0.9;
        gl_FragColor = vec4(uColor * 1.8, alfa);
      }`
  });
}

export function crearMatMarNubes() {
  return new THREE.ShaderMaterial({
    transparent: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTiempo: { value: 0 },
      uColorSol: { value: new THREE.Color('#ffd08a') },
      uColorSombra: { value: new THREE.Color('#3b4e6f') },
      uNoche: { value: 0 }
    },
    vertexShader: /* glsl */`
      uniform float uTiempo;
      varying vec2 vUv;
      varying float vAltura;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float ruido(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * ruido(p); p *= 2.03; a *= 0.5; }
        return v;
      }
      void main() {
        vUv = uv;
        vec3 pos = position;
        float n = fbm(uv * 9.0 + vec2(uTiempo * 0.018, -uTiempo * 0.012));
        pos.y += n * 18.0 - 6.0;
        vAltura = n;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTiempo;
      uniform vec3 uColorSol;
      uniform vec3 uColorSombra;
      uniform float uNoche;
      varying vec2 vUv;
      varying float vAltura;
      void main() {
        vec2 c = vUv - 0.5;
        float dist = length(c) * 2.0;
        vec3 diaAlto = mix(vec3(0.98, 0.90, 0.78), uColorSol, 0.52);
        vec3 base = mix(uColorSombra, diaAlto, smoothstep(0.24, 0.82, vAltura));
        vec3 nocheBase = mix(vec3(0.06, 0.09, 0.18), vec3(0.22, 0.31, 0.52), smoothstep(0.25, 0.85, vAltura));
        vec3 col = mix(base, nocheBase, uNoche);
        // Bruma dorada hacia el horizonte
        vec3 horiz = mix(uColorSol, vec3(0.12, 0.18, 0.32), uNoche);
        col = mix(col, horiz, smoothstep(0.55, 1.05, dist) * 0.72);
        gl_FragColor = vec4(col, 1.0);
      }`
  });
}

export function crearMatAletaAurelion() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTiempo: { value: 0 },
      uPurificado: { value: 0 },
      uColorEclipse: { value: new THREE.Color('#b63dff') },
      uColorOro: { value: new THREE.Color('#ffd366') }
    },
    vertexShader: /* glsl */`
      uniform float uTiempo;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.y += sin(uTiempo * 3.2 - pos.x * 0.42) * 0.14 * pos.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTiempo;
      uniform float uPurificado;
      uniform vec3 uColorEclipse;
      uniform vec3 uColorOro;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uColorEclipse, uColorOro, uPurificado);
        float vena = smoothstep(0.14, 0.0, abs(fract(vUv.y * 0.8) - 0.5));
        float borde = 0.52 + 0.42 * (1.0 - clamp(length(vUv) * 0.08, 0.0, 1.0));
        float alpha = clamp((0.56 + vena * 0.32) * borde, 0.35, 0.92);
        gl_FragColor = vec4(col * (1.35 + 0.35 * sin(uTiempo * 3.2)), alpha);
      }`
  });
}

export function crearMatPortalSolsticio() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTiempo: { value: 0 },
      uAbierto: { value: 0 }
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTiempo;
      uniform float uAbierto;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float remolino = sin(a * 5.0 - r * 10.0 + uTiempo * 3.2) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.18, 0.65, 0.95), vec3(1.0, 0.85, 0.42), remolino * 0.8 + (1.0 - r) * 0.4);
        float alfa = smoothstep(1.0, 0.55, r) * (0.28 + 0.68 * remolino) * uAbierto;
        gl_FragColor = vec4(col * 1.5, alfa);
      }`
  });
}

export function crearMatLavaBasalto() {
  return new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      uTiempo: { value: 0 },
      uEnfriado: { value: 0 }
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTiempo;
      uniform float uEnfriado;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float n = noise(vUv * 8.0 + vec2(uTiempo * 0.14, -uTiempo * 0.08));
        vec3 lava = mix(vec3(0.95, 0.22, 0.04), vec3(1.0, 0.78, 0.18), smoothstep(0.35, 0.85, n));
        vec3 basalto = mix(vec3(0.11, 0.12, 0.15), vec3(0.24, 0.26, 0.30), smoothstep(0.2, 0.8, n));
        float grieta = smoothstep(0.56, 0.74, n) * (1.0 - uEnfriado * 0.82);
        vec3 col = mix(lava, basalto + vec3(0.32, 0.52, 0.72) * grieta * 0.25, uEnfriado);
        gl_FragColor = vec4(col, 1.0);
      }`
  });
}
