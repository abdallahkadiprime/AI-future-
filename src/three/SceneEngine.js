import * as THREE from 'three';
import gsap from 'gsap';
import { OCCUPATIONS } from '../data/labor.js';
import { SCENARIOS } from '../data/scenarios.js';

const N = 4200;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mulberry32(seed) {
  return function random() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fib = (i, n, r) => {
  const y = 1 - (2 * (i + 0.5)) / n;
  const q = Math.sqrt(1 - y * y);
  const a = i * 2.399963229728653;
  return [Math.cos(a) * q * r, y * r, Math.sin(a) * q * r];
};

const css = (hex) => new THREE.Color(hex);

function makeGlowTexture(inner = '#ffffff', outer = '#5ee7ff') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.18, outer);
  g.addColorStop(0.55, `${outer}66`);
  g.addColorStop(1, `${outer}00`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLabel(text, color = '#ffffff', scale = 3.4) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 144;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = '700 54px "Space Grotesk", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.fillStyle = color;
  ctx.fillText(text, c.width / 2, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale * 0.1875, 1);
  sprite.center.set(0.5, 0.5);
  return sprite;
}

function glowSprite(color, size = 4) {
  const tex = makeGlowTexture('#ffffff', color);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.85,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

function line(points, color, opacity = 0.3) {
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
}

export class SceneEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.time = 0;
    this.last = performance.now();
    this.pointer = new THREE.Vector2();
    this.pointerNorm = { x: 0, y: 0 };
    this.drag = { active: false, moved: false, lastX: 0, lastY: 0 };
    this.overviewOn = false;
    this.currentEnv = 'singularity';
    this.currentSlide = null;
    this.rotSpeed = 0.03;
    this.cameraFovTarget = 48;
    this.pulse = 0;
    this.waveMode = 'spectator';
    this.waveSpeed = 1;
    this.waveEnergy = 1;
    this.wavePhase = 0;
    this.orbitSpeed = 1;
    this.orbitFocus = -1;
    this.robotFocus = -1;
    this.pipelineStage = -1;
    this.pitchMode = 'weak';
    this.scenarioId = 'symbiotic';
    this.clickables = [];
    this.scenarioVisuals = {};
    this.starsVisible = 0.9;
    this.voidHolding = false;
    this.voidNextPulse = 2.4;
    this.voidEnergy = 0;
    this.voidData = null;
    this.neural = null;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x03050c, 1);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x03050c, 0.014);
    this.fogTarget = new THREE.Color(0x03050c);

    this.camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      140
    );
    this.camera.position.set(0, 0, 11.5);
    this.lookTarget = new THREE.Vector3(0, 0, 0);
    this.baseLook = new THREE.Vector3(0, 0, 0);

    this.world = new THREE.Group();
    this.scene.add(this.world);

    this.starSpeeds = new Float32Array(N);
    this.starBase = new Float32Array(N * 3);
    this.starTargets = new Float32Array(N * 3);
    this.starColors = new Float32Array(N * 3);
    this.starTargetColors = new Float32Array(N * 3);
    this.initStars();
    this.buildAllTargets();
    this.buildEnvironments();

    this.raycaster = new THREE.Raycaster();
    this.raycaster.params.Points.threshold = 0.2;

    this.bindEvents();
    this.setEnv('singularity', true);
    this.renderer.setAnimationLoop(() => this.tick());
  }

  /* ------------------------------------------------------------------ */
  /* Stars                                                              */
  /* ------------------------------------------------------------------ */

  initStars() {
    const geo = new THREE.BufferGeometry();
    const rand = mulberry32(42);
    for (let i = 0; i < N; i++) {
      const p = fib(i, N, 8 + rand() * 10);
      this.starBase.set(p, i * 3);
      this.starTargets.set(p, i * 3);
      this.starSpeeds[i] = 0.018 + rand() * 0.045;
      const c = new THREE.Color().setHSL(0.53 + rand() * 0.12, 0.9, 0.55 + rand() * 0.25);
      this.starColors.set([c.r, c.g, c.b], i * 3);
      this.starTargetColors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.starBase.slice(), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.starColors.slice(), 3));
    this.starMat = new THREE.PointsMaterial({
      size: 0.062,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.stars = new THREE.Points(geo, this.starMat);
    this.world.add(this.stars);
    this.starGeo = geo;
  }

  buildAllTargets() {
    this.envTargets = {};
    this.envColors = {};
    const envs = [
      'void',
      'neural',
      'singularity',
      'constellation',
      'voices',
      'matrix',
      'split',
      'scenarios',
      'wave',
      'tunnel',
      'stage',
      'orbit',
      'galaxy',
      'robotics',
    ];
    envs.forEach((env, idx) => {
      const rand = mulberry32(900 + idx * 31);
      const pos = new Float32Array(N * 3);
      const col = new Float32Array(N * 3);
      this.envTargets[env] = pos;
      this.envColors[env] = col;
      for (let i = 0; i < N; i++) {
        let x = 0;
        let y = 0;
        let z = 0;
        let hue = 0.55;
        if (env === 'neural') {
          const p = fib(i, N, 10 + rand() * 14);
          x = p[0];
          y = p[1] * 0.8;
          z = p[2];
          hue = rand() < 0.7 ? 0.54 + rand() * 0.08 : rand() < 0.88 ? 0.76 : 0.6;
        } else if (env === 'void') {
          const mode = rand();
          if (mode < 0.58) {
            // The deep field: far, wide and sparse.
            const p = fib(i, N, 12 + rand() * 14);
            x = p[0];
            y = p[1] * 0.82;
            z = p[2];
          } else if (mode < 0.88) {
            // A slow gravitational belt around the anomaly.
            const a = rand() * TAU;
            const r = 3.2 + Math.pow(rand(), 0.62) * 8.5;
            x = Math.cos(a) * r;
            y = (rand() - 0.5) * (1.4 + r * 0.13);
            z = Math.sin(a) * r * 0.72;
          } else {
            // Bright sparks caught close to the core.
            const p = fib(i, N, 2.3 + rand() * 2.8);
            x = p[0] * 0.9;
            y = p[1] * 0.72;
            z = p[2] * 0.9;
          }
          hue = rand() < 0.68 ? 0.54 + rand() * 0.08 : rand() < 0.87 ? 0.76 : 0.9;
        } else if (env === 'singularity') {
          if (rand() < 0.72) {
            const r = 2.2 + Math.pow(rand(), 0.6) * 2.8;
            [x, y, z] = fib(i, N, r);
            x += (rand() - 0.5) * 0.5;
            y += (rand() - 0.5) * 0.5;
            z += (rand() - 0.5) * 0.5;
          } else {
            const a = rand() * TAU;
            const r = 4.5 + rand() * 5.5;
            x = Math.cos(a) * r;
            y = (rand() - 0.5) * 1.1;
            z = Math.sin(a) * r;
          }
          hue = rand() < 0.55 ? 0.53 : rand() < 0.8 ? 0.88 : 0.62;
        } else if (env === 'constellation') {
          const p = fib(i, N, 7.5 + rand() * 9);
          x = p[0];
          y = p[1] * 0.7;
          z = p[2];
          hue = 0.51 + rand() * 0.1;
        } else if (env === 'voices') {
          const band = Math.floor(rand() * 6);
          x = -5.5 + band * 2.2 + (rand() - 0.5) * 0.9;
          y = (rand() - 0.5) * 7.2;
          z = -2.5 + rand() * 5;
          hue = [0.98, 0.13, 0.52, 0.26, 0.72, 0.6][band];
        } else if (env === 'matrix') {
          if (rand() < 0.86) {
            x = (Math.floor(rand() * 20) - 10) * 0.9;
            z = (Math.floor(rand() * 12) - 6) * 0.9;
            y = -3 + rand() * 0.08;
          } else {
            x = (rand() - 0.5) * 16;
            y = -2.8 + rand() * 5.4;
            z = (rand() - 0.5) * 10;
          }
          hue = 0.52 + rand() * 0.35;
        } else if (env === 'split') {
          const left = rand() < 0.5;
          x = left ? -6.6 + rand() * 4.5 : 2.1 + rand() * 4.5;
          y = -4 + rand() * 8;
          z = -3 + rand() * 6;
          hue = left ? 0.9 : 0.52;
        } else if (env === 'scenarios') {
          const corner = Math.floor(rand() * 4);
          const cx = corner % 2 === 0 ? -4.8 : 4.8;
          const cy = corner < 2 ? 2.4 : -2.5;
          const a = rand() * TAU;
          const r = Math.pow(rand(), 0.55) * 2.6;
          x = cx + Math.cos(a) * r;
          y = cy + Math.sin(a) * r;
          z = -2 + rand() * 4;
          hue = [0.9, 0.52, 0.6, 0.13][corner];
        } else if (env === 'wave') {
          x = (rand() - 0.5) * 20;
          z = (rand() - 0.5) * 11;
          y = -1.15 + rand() * 0.25;
          hue = 0.53 + rand() * 0.1;
        } else if (env === 'tunnel') {
          const a = rand() * TAU;
          const r = 3.2 + rand() * 4.5;
          x = Math.cos(a) * r;
          y = Math.sin(a) * r;
          z = -14 + rand() * 18;
          hue = rand() < 0.5 ? 0.13 : 0.53;
        } else if (env === 'stage') {
          const a = rand() * TAU;
          const r = Math.pow(rand(), 0.6) * 9;
          x = Math.cos(a) * r;
          y = 1.2 + rand() * 6.5;
          z = Math.sin(a) * r - 2;
          hue = rand() < 0.55 ? 0.52 : 0.92;
        } else if (env === 'orbit') {
          const a = rand() * TAU;
          const r = 1.1 + Math.pow(rand(), 0.65) * 8;
          x = Math.cos(a) * r;
          y = (rand() - 0.5) * 1.2;
          z = Math.sin(a) * r;
          hue = [0.52, 0.9, 0.13, 0.28][Math.floor(rand() * 4)];
        } else if (env === 'robotics') {
          const a = rand() * TAU;
          const r = 1.2 + Math.pow(rand(), 0.6) * 8;
          x = Math.cos(a) * r - 1.5;
          y = -2.2 + rand() * 6;
          z = Math.sin(a) * r;
          hue = rand() < 0.55 ? 0.08 : 0.53;
        } else if (env === 'galaxy') {
          const r = 1 + Math.pow(rand(), 0.55) * 10;
          const branch = Math.floor(rand() * 4);
          const a = r * 0.95 + branch * (TAU / 4) + (rand() - 0.5) * 0.55;
          x = Math.cos(a) * r;
          y = (rand() - 0.5) * (0.4 + r * 0.06);
          z = Math.sin(a) * r;
          hue = rand() < 0.5 ? 0.54 : rand() < 0.75 ? 0.9 : 0.62;
        }
        pos.set([x, y, z], i * 3);
        const c = new THREE.Color().setHSL(hue, 0.85, 0.52 + rand() * 0.3);
        col.set([c.r, c.g, c.b], i * 3);
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Environments                                                       */
  /* ------------------------------------------------------------------ */

  buildEnvironments() {
    this.groups = {
      void: this.buildVoid(),
      neural: this.buildNeural(),
      singularity: this.buildCore(),
      constellation: this.buildConstellation(),
      voices: this.buildVoices(),
      matrix: this.buildMatrix(),
      split: this.buildSplit(),
      scenarios: this.buildScenarios(),
      wave: this.buildWave(),
      tunnel: this.buildTunnel(),
      stage: this.buildStage(),
      orbit: this.buildOrbit(),
      galaxy: this.buildGalaxy(),
      robotics: this.buildRobotics(),
    };
    Object.values(this.groups).forEach((g) => {
      g.visible = false;
      this.world.add(g);
    });
  }

  buildCore() {
    const g = new THREE.Group();
    const rings = [];
    [
      [2.1, 0, 0x2f6bff],
      [1.62, 1, 0x5ee7ff],
      [2.55, 2, 0xff5ccf],
    ].forEach(([r, i, color]) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.018, 6, 140),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      m.rotation.x = i * 0.9 + 0.4;
      m.rotation.y = i * 0.6;
      m.userData.axis = i;
      g.add(m);
      rings.push(m);
    });
    const ico = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.02, 1),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        wireframe: true,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ico.userData = { type: 'core' };
    g.add(ico);
    this.clickables.push(ico);
    const glow = glowSprite('#5ee7ff', 9.5);
    g.add(glow);
    this.core = { rings, ico, glow };
    return g;
  }

  buildVoid() {
    const g = new THREE.Group();
    const anomaly = new THREE.Group();

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 36, 28),
      new THREE.MeshBasicMaterial({ color: 0x02040a, transparent: true, opacity: 0.98 })
    );
    anomaly.add(core);

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.62, 2),
      new THREE.MeshBasicMaterial({
        color: 0x5ee7ff,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    anomaly.add(wire);

    const lens = new THREE.Mesh(
      new THREE.RingGeometry(1.17, 1.26, 180),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    anomaly.add(lens);

    const rings = [];
    [
      [2.18, 0x5ee7ff, 0.46, 0.42, 0.15, 0.15],
      [3.08, 0xb69cff, 0.33, 0.92, 0.55, -0.12],
      [4.08, 0xff5ccf, 0.22, 1.42, -0.15, 0.09],
      [4.82, 0x9dff8a, 0.12, 0.18, 1.18, -0.07],
    ].forEach(([radius, color, opacity, rx, ry, spin]) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.012, 6, 240),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = rx;
      ring.rotation.y = ry;
      ring.userData.spin = spin;
      ring.userData.baseOpacity = opacity;
      anomaly.add(ring);
      rings.push(ring);
    });

    const glow = glowSprite('#5ee7ff', 13);
    glow.material.opacity = 0.32;
    anomaly.add(glow);
    g.add(anomaly);

    const dustCount = 4200;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    const dustBase = new Float32Array(dustCount * 3);
    const dustPhase = new Float32Array(dustCount);
    const dustSpeed = new Float32Array(dustCount);
    const rand = mulberry32(7331);

    for (let i = 0; i < dustCount; i++) {
      const i3 = i * 3;
      const mode = rand();
      let x;
      let y;
      let z;
      if (mode < 0.46) {
        const a = rand() * TAU;
        const r = 1.6 + Math.pow(rand(), 0.6) * 9.6;
        x = Math.cos(a) * r;
        y = (rand() - 0.5) * (1.4 + r * 0.12);
        z = Math.sin(a) * r;
      } else if (mode < 0.8) {
        const phi = Math.acos(2 * rand() - 1);
        const theta = rand() * TAU;
        const r = 4 + rand() * 9;
        x = Math.sin(phi) * Math.cos(theta) * r;
        y = Math.cos(phi) * r * 0.7;
        z = Math.sin(phi) * Math.sin(theta) * r;
      } else {
        const p = fib(i, dustCount, 2.3 + rand() * 2.4);
        x = p[0] * 0.92;
        y = p[1] * 0.78;
        z = p[2] * 0.92;
      }
      dustBase.set([x, y, z], i3);
      dustPos.set([x, y, z], i3);
      dustPhase[i] = rand() * TAU;
      dustSpeed[i] = (0.012 + rand() * 0.045) * (rand() < 0.5 ? -1 : 1);
      const hue = rand() < 0.7 ? 0.54 + rand() * 0.08 : rand() < 0.88 ? 0.76 : 0.9;
      const c = new THREE.Color().setHSL(hue, 0.72 + rand() * 0.24, 0.55 + rand() * 0.3);
      c.multiplyScalar(0.34 + rand() * 0.66);
      dustCol.set([c.r, c.g, c.b], i3);
    }

    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.14,
      map: makeGlowTexture('#ffffff', '#8fd8ff'),
      vertexColors: true,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    g.add(dust);

    // Subtle constellation threads woven through the deeper void.
    const threadGroup = new THREE.Group();
    const threadCount = 170;
    const threadPositions = new Float32Array(threadCount * 3);
    const threadColors = new Float32Array(threadCount * 3);
    const threadPoints = [];
    for (let i = 0; i < threadCount; i++) {
      const x = (rand() * 2 - 1) * 10.5;
      const y = (rand() * 2 - 1) * 6.2;
      const z = (rand() * 2 - 1) * 6.5;
      threadPositions.set([x, y, z], i * 3);
      const c = new THREE.Color().setHSL(0.54 + rand() * 0.07, 0.45, 0.62 + rand() * 0.25);
      c.multiplyScalar(0.4 + rand() * 0.5);
      threadColors.set([c.r, c.g, c.b], i * 3);
      threadPoints.push({ x, y, z });
    }
    const threadGeo = new THREE.BufferGeometry();
    threadGeo.setAttribute('position', new THREE.BufferAttribute(threadPositions, 3));
    threadGeo.setAttribute('color', new THREE.BufferAttribute(threadColors, 3));
    const threadPointCloud = new THREE.Points(
      threadGeo,
      new THREE.PointsMaterial({
        size: 0.09,
        map: makeGlowTexture('#ffffff', '#bfe8ff'),
        vertexColors: true,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    threadGroup.add(threadPointCloud);

    const threadSeen = new Set();
    const threadLinePositions = [];
    for (let i = 0; i < threadCount; i++) {
      const distances = [];
      for (let j = 0; j < threadCount; j++) {
        if (i === j) continue;
        const dx = threadPoints[i].x - threadPoints[j].x;
        const dy = threadPoints[i].y - threadPoints[j].y;
        const dz = threadPoints[i].z - threadPoints[j].z;
        distances.push([dx * dx + dy * dy + dz * dz, j]);
      }
      distances.sort((a, b) => a[0] - b[0]);
      distances.slice(0, 2).forEach((item) => {
        const j = item[1];
        const key = i < j ? i * 100000 + j : j * 100000 + i;
        if (threadSeen.has(key)) return;
        threadSeen.add(key);
        threadLinePositions.push(
          threadPoints[i].x,
          threadPoints[i].y,
          threadPoints[i].z,
          threadPoints[j].x,
          threadPoints[j].y,
          threadPoints[j].z
        );
      });
    }
    const threadLineGeo = new THREE.BufferGeometry();
    threadLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(threadLinePositions, 3));
    const threadLines = new THREE.LineSegments(
      threadLineGeo,
      new THREE.LineBasicMaterial({
        color: 0x9fd8f5,
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    threadGroup.add(threadLines);
    g.add(threadGroup);

    // Broad, very faint nebula washes behind the anomaly.
    [
      ['#2f6bff', 32, [-8, 4, -13], 0.11],
      ['#ff5ccf', 27, [8, -5, -15], 0.08],
      ['#5ee7ff', 25, [5, 6, -11], 0.09],
      ['#b69cff', 22, [-6, -6, -9], 0.08],
    ].forEach(([color, size, position, opacity]) => {
      const nebula = glowSprite(color, size);
      nebula.position.set(...position);
      nebula.material.opacity = opacity;
      g.add(nebula);
    });

    const ripples = [];
    [0x5ee7ff, 0xb69cff, 0xff5ccf, 0x9dff8a, 0x5ee7ff, 0xffc857].forEach((color, i) => {
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.98, 1.035, 200),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ripple.rotation.x = i % 3 === 0 ? 0.08 : i % 3 === 1 ? 0.92 : 1.45;
      ripple.rotation.z = i * 0.55;
      ripple.position.z = 0.18;
      ripple.scale.setScalar(0.001);
      ripple.userData.life = -1;
      ripple.userData.maxLife = 2.2 + i * 0.08;
      g.add(ripple);
      ripples.push(ripple);
    });

    const drones = [];
    [
      { radius: 2.8, y: 0.65, speed: 0.34, phase: 0.4, color: '#5ee7ff', scale: 1.08 },
      { radius: 3.7, y: -0.85, speed: -0.25, phase: 2.1, color: '#b69cff', scale: 0.94 },
      { radius: 4.5, y: 1.25, speed: 0.19, phase: 3.8, color: '#ffc857', scale: 0.82 },
      { radius: 5.3, y: -1.45, speed: -0.15, phase: 5.3, color: '#9dff8a', scale: 0.72 },
    ].forEach((cfg, index) => {
      const drone = new THREE.Group();

      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0x08101d, transparent: true, opacity: 0.96 })
      );
      drone.add(body);

      const shell = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.25, 1),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          wireframe: true,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      drone.add(shell);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.008, 4, 72),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI / 2;
      drone.add(ring);

      const wingGeo = new THREE.BoxGeometry(0.44, 0.018, 0.06);
      const wingMat = new THREE.MeshBasicMaterial({ color: 0x101b2d });
      const leftWing = new THREE.Mesh(wingGeo, wingMat);
      leftWing.position.x = -0.22;
      const rightWing = new THREE.Mesh(wingGeo, wingMat);
      rightWing.position.x = 0.22;
      drone.add(leftWing, rightWing);

      const eye = glowSprite(cfg.color, 0.72);
      eye.position.z = 0.18;
      drone.add(eye);

      drone.scale.setScalar(cfg.scale);
      g.add(drone);

      const trailCount = 20;
      const trailPoints = new Float32Array(trailCount * 3);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPoints, 3));
      const trail = new THREE.Line(
        trailGeo,
        new THREE.LineBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      g.add(trail);

      drones.push({
        ...cfg,
        index,
        group: drone,
        shell,
        ring,
        eye,
        trail,
        trailPoints,
        trailCount,
        trailReady: false,
        angle: cfg.phase,
      });
    });

    this.voidData = {
      anomaly,
      core,
      wire,
      lens,
      glow,
      rings,
      dust,
      dustBase,
      dustPhase,
      dustSpeed,
      ripples,
      drones,
      threadGroup,
      threadPointCloud,
      threadLines,
    };

    return g;
  }

  buildNeural() {
    const g = new THREE.Group();
    const rand = mulberry32(260226);
    const palette = [0xffffff, 0xe7f7ff, 0xd2efff, 0xb9e3ff, 0x9fd1ff, 0xc9d7ef, 0x8fb4d9];
    const nodes = [];
    const addNode = (x, y, z, color, size, bright, hub = false, clusterIndex = -1) => {
      nodes.push({
        x,
        y,
        z,
        color: new THREE.Color(color).multiplyScalar(0.36 + bright * 0.64),
        size,
        bright,
        hub,
        clusterIndex,
      });
    };

    // Loose organic knowledge clusters distributed across the viewport and
    // through several Z planes. The far clusters are deliberately dimmer.
    const clusters = [
      { x: -6.4, y: 2.2, z: -3.5, rx: 2.6, ry: 2.0, rz: 2.2, count: 74, bright: 0.72 },
      { x: -4.2, y: -2.2, z: 0.8, rx: 2.2, ry: 1.8, rz: 1.6, count: 66, bright: 0.88 },
      { x: -1.0, y: 3.4, z: -6.0, rx: 2.6, ry: 2.0, rz: 2.4, count: 62, bright: 0.5 },
      { x: 1.4, y: 0.4, z: -2.4, rx: 2.5, ry: 2.7, rz: 2.5, count: 80, bright: 0.85 },
      { x: 4.0, y: -2.6, z: 1.2, rx: 2.2, ry: 2.0, rz: 1.8, count: 60, bright: 0.92 },
      { x: 6.4, y: 2.8, z: -4.2, rx: 2.4, ry: 2.2, rz: 2.0, count: 60, bright: 0.58 },
      { x: 7.2, y: -1.2, z: -7.5, rx: 2.4, ry: 2.0, rz: 2.2, count: 45, bright: 0.36 },
      { x: -7.4, y: -3.6, z: -7.0, rx: 2.4, ry: 1.8, rz: 2.0, count: 45, bright: 0.38 },
      { x: 0.0, y: -4.2, z: -8.5, rx: 3.0, ry: 1.8, rz: 2.2, count: 50, bright: 0.34 },
      { x: 4.6, y: 4.2, z: 2.2, rx: 2.0, ry: 1.6, rz: 1.4, count: 40, bright: 0.94 },
      { x: -4.8, y: 4.6, z: 3.0, rx: 1.8, ry: 1.2, rz: 1.2, count: 32, bright: 0.9 },
      { x: -2.5, y: -4.6, z: 4.0, rx: 1.6, ry: 1.0, rz: 1.0, count: 28, bright: 0.88 },
      { x: -9.5, y: 3.5, z: -11.0, rx: 2.4, ry: 2.0, rz: 2.0, count: 34, bright: 0.28 },
      { x: 9.0, y: -3.8, z: -12.0, rx: 2.8, ry: 2.2, rz: 2.0, count: 34, bright: 0.28 },
      { x: -2.8, y: 5.8, z: -12.0, rx: 3.0, ry: 1.8, rz: 2.2, count: 32, bright: 0.3 },
      { x: 3.2, y: -6.0, z: -10.5, rx: 3.0, ry: 1.6, rz: 2.0, count: 30, bright: 0.3 },
      { x: 8.5, y: 5.0, z: 2.5, rx: 2.0, ry: 1.4, rz: 1.5, count: 24, bright: 0.85 },
    ];

    clusters.forEach((cluster, clusterIndex) => {
      for (let i = 0; i < cluster.count; i++) {
        const phi = Math.acos(2 * rand() - 1);
        const theta = rand() * TAU;
        const radius = Math.cbrt(rand()) * (0.76 + rand() * 0.3);
        const x = cluster.x + Math.sin(phi) * Math.cos(theta) * cluster.rx * radius;
        const y = cluster.y + Math.cos(phi) * cluster.ry * radius;
        const z = cluster.z + Math.sin(phi) * Math.sin(theta) * cluster.rz * radius;
        const color = palette[Math.floor(rand() * palette.length)];
        let size = 0.18 + rand() * 0.24;
        if (rand() < 0.1) size *= 2;
        addNode(x, y, z, color, size * (0.78 + cluster.bright * 0.46), cluster.bright, false, clusterIndex);
      }
    });

    // Soft knowledge hubs where attention fans converge.
    const hubDefs = [
      { x: -6.4, y: 2.2, z: -3.5, bright: 0.9 },
      { x: 1.4, y: 0.4, z: -2.4, bright: 1.0 },
      { x: 4.0, y: -2.6, z: 1.2, bright: 1.0 },
      { x: 6.4, y: 2.8, z: -4.2, bright: 0.65 },
      { x: 0.0, y: -4.2, z: -8.5, bright: 0.48 },
      { x: -4.8, y: 4.6, z: 3.0, bright: 0.95 },
    ];
    hubDefs.forEach((hub, i) => {
      let nearestCluster = 0;
      let nearestDistance = Infinity;
      clusters.forEach((cluster, ci) => {
        const dx = hub.x - cluster.x;
        const dy = hub.y - cluster.y;
        const dz = hub.z - cluster.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < nearestDistance) {
          nearestDistance = d2;
          nearestCluster = ci;
        }
      });
      addNode(
        hub.x,
        hub.y,
        hub.z,
        i % 2 === 0 ? 0xffffff : 0xd6f4ff,
        1.45 + rand() * 0.45,
        hub.bright,
        true,
        nearestCluster
      );
    });

    const nodeCount = nodes.length;
    const nodePos = new Float32Array(nodeCount * 3);
    const nodeColor = new Float32Array(nodeCount * 3);
    const nodeSize = new Float32Array(nodeCount);
    const nodeGlow = new Float32Array(nodeCount);
    nodes.forEach((node, i) => {
      nodePos.set([node.x, node.y, node.z], i * 3);
      nodeColor.set([node.color.r, node.color.g, node.color.b], i * 3);
      nodeSize[i] = node.size;
      nodeGlow[i] = 0.1;
    });

    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
    nodeGeo.setAttribute('aColor', new THREE.BufferAttribute(nodeColor, 3));
    nodeGeo.setAttribute('aSize', new THREE.BufferAttribute(nodeSize, 1));
    const nodeGlowAttr = new THREE.BufferAttribute(nodeGlow, 1);
    nodeGeo.setAttribute('aGlow', nodeGlowAttr);

    const nodeMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aGlow;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vGlow;
        void main() {
          vColor = aColor;
          vGlow = aGlow;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = min(22.0, aSize * (1.0 + aGlow * 1.15) * uPixelRatio * (150.0 / max(4.0, -mvPosition.z)));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vGlow;
        void main() {
          vec2 p = gl_PointCoord - vec2(0.5);
          float d = length(p);
          float halo = smoothstep(0.5, 0.0, d);
          float core = smoothstep(0.16, 0.0, d);
          vec3 color = vColor * (0.86 + vGlow * 0.95) + vec3(0.22) * core;
          float alpha = (halo * 0.7 + core * 0.3) * (0.42 + min(vGlow, 1.3) * 0.24);
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const nodePoints = new THREE.Points(nodeGeo, nodeMat);
    g.add(nodePoints);

    // Far, softly faded depth layer: tiny points without edges.
    const farCount = 260;
    const farPos = new Float32Array(farCount * 3);
    const farCol = new Float32Array(farCount * 3);
    for (let i = 0; i < farCount; i++) {
      farPos[i * 3] = (rand() * 2 - 1) * 11.5;
      farPos[i * 3 + 1] = (rand() * 2 - 1) * 7;
      farPos[i * 3 + 2] = -8 - rand() * 8;
      const shade = 0.18 + rand() * 0.32;
      farCol.set([shade * 0.72, shade * 0.9, shade], i * 3);
    }
    const farGeo = new THREE.BufferGeometry();
    farGeo.setAttribute('position', new THREE.BufferAttribute(farPos, 3));
    farGeo.setAttribute('color', new THREE.BufferAttribute(farCol, 3));
    const farMat = new THREE.PointsMaterial({
      size: 0.1,
      map: makeGlowTexture('#ffffff', '#cfefff'),
      vertexColors: true,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const farDust = new THREE.Points(farGeo, farMat);
    g.add(farDust);

    // Build a dense multi-tier attention graph.
    const edges = [];
    const seen = new Set();
    const addEdge = (from, to) => {
      if (from === to) return;
      const key = from < to ? from * 100000 + to : to * 100000 + from;
      if (seen.has(key)) return;
      seen.add(key);
      edges.push({ from, to });
    };

    for (let i = 0; i < nodeCount; i++) {
      const near = [];
      for (let j = 0; j < nodeCount; j++) {
        if (i === j) continue;
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dz = nodes[i].z - nodes[j].z;
        near.push([dx * dx + dy * dy + dz * dz, j]);
      }
      near.sort((a, b) => a[0] - b[0]);
      const k = nodes[i].hub ? 10 : 5;
      near.slice(0, k).forEach((item) => addEdge(i, item[1]));
      if (i % 13 === 0) addEdge(i, Math.floor(rand() * nodeCount));
    }
    for (let i = 0; i < nodeCount; i++) {
      if (!nodes[i].hub) continue;
      for (let j = 0; j < 12; j++) addEdge(i, Math.floor(rand() * nodeCount));
    }

    // Long cross-region bridges make the layered clusters read as one brain.
    let bridgeAttempts = 0;
    let bridgeTarget = 160;
    while (bridgeAttempts < 5000 && bridgeTarget > 0) {
      bridgeAttempts++;
      const a = Math.floor(rand() * nodeCount);
      const b = Math.floor(rand() * nodeCount);
      if (a === b) continue;
      if (nodes[a].clusterIndex === nodes[b].clusterIndex && !nodes[a].hub && !nodes[b].hub) continue;
      const before = edges.length;
      addEdge(a, b);
      if (edges.length > before) bridgeTarget--;
    }

    const segments = 6;
    const linePositions = new Float32Array(edges.length * segments * 6);
    const lineColors = new Float32Array(edges.length * segments * 6);
    let vertexCursor = 0;
    edges.forEach((edge) => {
      const A = nodes[edge.from];
      const B = nodes[edge.to];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const dz = B.z - A.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const mx = (A.x + B.x) * 0.5;
      const my = (A.y + B.y) * 0.5;
      const mz = (A.z + B.z) * 0.5;
      const ml = Math.sqrt(mx * mx + my * my + mz * mz) || 1;
      const bow = 0.18 + Math.min(1.45, dist * 0.115);
      edge.ax = A.x;
      edge.ay = A.y;
      edge.az = A.z;
      edge.bx = B.x;
      edge.by = B.y;
      edge.bz = B.z;
      edge.cx = mx + (mx / ml) * bow + (rand() - 0.5) * 0.2;
      edge.cy = my + (my / ml) * bow + (rand() - 0.5) * 0.26;
      edge.cz = mz + (mz / ml) * bow + (rand() - 0.5) * 0.26;
      edge.color = A.color.clone().lerp(B.color, 0.5).lerp(new THREE.Color(0xffffff), 0.24);
      const bridge = A.clusterIndex !== B.clusterIndex;
      edge.fade = Math.min(1.3, 0.18 + (A.bright + B.bright) * 0.45) * (bridge ? 0.72 : 1);
      edge.vStart = vertexCursor;
      for (let s = 0; s < segments; s++) {
        const t0 = s / segments;
        const t1 = (s + 1) / segments;
        const mt0 = 1 - t0;
        const mt1 = 1 - t1;
        const x0 = mt0 * mt0 * edge.ax + 2 * mt0 * t0 * edge.cx + t0 * t0 * edge.bx;
        const y0 = mt0 * mt0 * edge.ay + 2 * mt0 * t0 * edge.cy + t0 * t0 * edge.by;
        const z0 = mt0 * mt0 * edge.az + 2 * mt0 * t0 * edge.cz + t0 * t0 * edge.bz;
        const x1 = mt1 * mt1 * edge.ax + 2 * mt1 * t1 * edge.cx + t1 * t1 * edge.bx;
        const y1 = mt1 * mt1 * edge.ay + 2 * mt1 * t1 * edge.cy + t1 * t1 * edge.by;
        const z1 = mt1 * mt1 * edge.az + 2 * mt1 * t1 * edge.cz + t1 * t1 * edge.bz;
        linePositions[vertexCursor * 3] = x0;
        linePositions[vertexCursor * 3 + 1] = y0;
        linePositions[vertexCursor * 3 + 2] = z0;
        vertexCursor++;
        linePositions[vertexCursor * 3] = x1;
        linePositions[vertexCursor * 3 + 1] = y1;
        linePositions[vertexCursor * 3 + 2] = z1;
        vertexCursor++;
      }
    });
    for (let i = 0; i < lineColors.length; i += 3) {
      const edge = edges[Math.floor(i / (segments * 6))];
      lineColors[i] = edge.color.r * 0.14;
      lineColors[i + 1] = edge.color.g * 0.14;
      lineColors[i + 2] = edge.color.b * 0.14;
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineColorAttr = new THREE.BufferAttribute(lineColors, 3);
    lineGeo.setAttribute('color', lineColorAttr);
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const edgeLines = new THREE.LineSegments(lineGeo, lineMat);
    g.add(edgeLines);

    const edgeMid = new Float32Array(edges.length * 3);
    edges.forEach((edge, i) => {
      edgeMid[i * 3] = (edge.ax + edge.bx) * 0.5;
      edgeMid[i * 3 + 1] = (edge.ay + edge.by) * 0.5;
      edgeMid[i * 3 + 2] = (edge.az + edge.bz) * 0.5;
    });

    // Thousands of token impulses moving along the curved attention edges.
    const packetCount = 4600;
    const packetEdge = new Int32Array(packetCount);
    const packetT = new Float32Array(packetCount);
    const packetSpeed = new Float32Array(packetCount);
    const packetPos = new Float32Array(packetCount * 3);
    const packetColor = new Float32Array(packetCount * 3);
    for (let i = 0; i < packetCount; i++) {
      const edgeIndex = Math.floor(rand() * edges.length);
      const edge = edges[edgeIndex];
      packetEdge[i] = edgeIndex;
      packetT[i] = rand();
      packetSpeed[i] = 0.18 + rand() * 0.72;
      const col = edge.color.clone().lerp(new THREE.Color(0xffffff), 0.38);
      packetColor.set([col.r, col.g, col.b], i * 3);
    }
    const packetGeo = new THREE.BufferGeometry();
    packetGeo.setAttribute('position', new THREE.BufferAttribute(packetPos, 3));
    packetGeo.setAttribute('color', new THREE.BufferAttribute(packetColor, 3));
    const packetMat = new THREE.PointsMaterial({
      size: 0.055,
      map: makeGlowTexture('#ffffff', '#dff6ff'),
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const packets = new THREE.Points(packetGeo, packetMat);
    g.add(packets);

    // Expanding inference shockwaves.
    const shockwaves = [];
    [0xdff6ff, 0xbfe8ff, 0x9fd1ff].forEach((color, i) => {
      const wave = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.014, 6, 180),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false,
        })
      );
      wave.scale.setScalar(0.001);
      wave.userData.life = -1;
      wave.userData.maxLife = 2.1 + i * 0.15;
      g.add(wave);
      shockwaves.push(wave);
    });

    // Soft blooms where attention fans converge.
    const cores = [];
    nodes.filter((node) => node.hub).forEach((node, i) => {
      const glow = glowSprite(i % 2 === 0 ? '#ffffff' : '#d8f4ff', 2.6 + i * 0.25);
      glow.position.set(node.x, node.y, node.z);
      glow.material.opacity = 0.15 + (node.bright || 0.7) * 0.08;
      g.add(glow);
      cores.push({ glow, node, phase: i * 1.2 });
    });

    this.neural = {
      group: g,
      nodes,
      nodeCount,
      nodeGlow,
      nodeGlowAttr,
      nodePos,
      nodeMat,
      edges,
      edgeMid,
      segments,
      linePositions,
      lineColors,
      lineColorAttr,
      lineMat,
      edgeLines,
      packetCount,
      packetEdge,
      packetT,
      packetSpeed,
      packetGeo,
      packetColor,
      packets,
      shockwaves,
      cores,
      wave: {
        active: false,
        origin: new THREE.Vector3(),
        start: 0,
        strength: 1,
      },
      states: [
        { name: 'resting', node: 0.68, edge: 0.65, speed: 0.48, hub: 0.5, waveInterval: 11 },
        { name: 'surge', node: 1.58, edge: 1.8, speed: 2.4, hub: 1.8, waveInterval: 2.2 },
        { name: 'cluster', node: 0.95, edge: 1.0, speed: 1.1, hub: 1.1, waveInterval: 6 },
        { name: 'global', node: 1.18, edge: 1.34, speed: 1.55, hub: 1.3, waveInterval: 2.4 },
      ],
      clusterCount: clusters.length,
      stateIndex: 0,
      stateStart: 0,
      stateDuration: 7.5,
      gains: { node: 0.68, edge: 0.65, speed: 0.48, hub: 0.5 },
      focusClusters: [0, 1, 3],
      focusMix: 0,
      boost: 0,
      nextWave: 1.2,
      pointerLocal: new THREE.Vector3(),
    };

    return g;
  }

  buildConstellation() {
    const g = new THREE.Group();
    const points = [
      [-6.2, 1.5, 0],
      [-3.1, -1.7, 2],
      [0, 1.55, -1.2],
      [3.1, -1.1, 2],
      [6.2, 1.5, 0],
    ];
    const colors = ['#ffc857', '#ff5ccf', '#b69cff', '#5ee7ff', '#9dff8a'];
    g.add(line(points.map((p) => new THREE.Vector3(...p)), 0x5ee7ff, 0.35));
    this.constellationNodes = [];
    points.forEach((p, i) => {
      const node = new THREE.Group();
      node.position.set(...p);
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 22, 16),
        new THREE.MeshBasicMaterial({
          color: colors[i],
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      sphere.userData = { type: 'node', index: i };
      node.add(sphere);
      this.clickables.push(sphere);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.008, 4, 80),
        new THREE.MeshBasicMaterial({
          color: colors[i],
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.rotation.x = Math.PI / 2;
      node.add(halo);
      g.add(node);
      this.constellationNodes.push({ node, sphere, halo });
    });
    return g;
  }

  buildVoices() {
    const g = new THREE.Group();
    const heights = [5.2, 4.1, 5.7, 6.2, 4.6, 3.5];
    const colors = ['#ff6b8a', '#ffc857', '#5ee7ff', '#9dff8a', '#b69cff', '#8fb4ff'];
    this.voiceBars = [];
    heights.forEach((h, i) => {
      const x = -5.5 + i * 2.2;
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.021, 0.021, h, 6),
        new THREE.MeshBasicMaterial({
          color: colors[i],
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      bar.position.set(x, -2.7 + h / 2, 0);
      g.add(bar);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 12, 10),
        new THREE.MeshBasicMaterial({
          color: colors[i],
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.95,
        })
      );
      cap.position.set(x, -2.7 + h, 0);
      g.add(cap);
      const glow = glowSprite(colors[i], 1.4);
      glow.position.set(x, -2.7 + h, 0);
      g.add(glow);
      this.voiceBars.push({ bar, cap, glow, base: h });
    });
    const base = line(
      [new THREE.Vector3(-7, -2.7, 0), new THREE.Vector3(7, -2.7, 0)],
      0x5ee7ff,
      0.22
    );
    g.add(base);
    g.add(glowSprite('#5ee7ff', 7).translateY(-2.8));
    return g;
  }

  buildMatrix() {
    const g = new THREE.Group();
    const grid = new THREE.GridHelper(20, 20, 0x2f6bff, 0x12264c);
    grid.material.transparent = true;
    grid.material.opacity = 0.32;
    grid.position.y = -3.05;
    g.add(grid);
    const quadColors = [0x8fb4ff, 0x9dff8a, 0x8a93a8, 0xff5ccf];
    quadColors.forEach((color, i) => {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(8.4, 6),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.035,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(i % 2 === 0 ? -4.2 : 4.2, -3.03, i < 2 ? -2.1 : 2.1);
      g.add(plane);
    });
    this.matrixBeams = [];
    OCCUPATIONS.slice(0, 9).forEach((occ) => {
      const h = 0.3 + (occ.exposure / 100) * 4.8;
      const x = ((occ.exposure - 50) / 50) * 6;
      const z = clamp(occ.growth / 30, -1, 1) * 3.5;
      const beam = line(
        [new THREE.Vector3(x, -3, z), new THREE.Vector3(x, -3 + h, z)],
        css(occ.tone),
        0.18
      );
      g.add(beam);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 8),
        new THREE.MeshBasicMaterial({
          color: occ.tone,
          transparent: true,
          opacity: 0.4,
          blending: THREE.AdditiveBlending,
        })
      );
      cap.position.set(x, -3 + h, z);
      g.add(cap);
      this.matrixBeams.push({ beam, cap, base: h });
    });
    return g;
  }

  buildSplit() {
    const g = new THREE.Group();
    const left = new THREE.Group();
    const right = new THREE.Group();
    left.position.x = -6;
    right.position.x = 6;
    const mk = (parent, color, offset) => {
      for (let i = 0; i < 5; i++) {
        const w = 3.2 - i * 0.32;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(w, 0.62, 1.7),
          new THREE.MeshBasicMaterial({
            color,
            wireframe: true,
            transparent: true,
            opacity: 0.18 + i * 0.055,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        box.position.set(0, -2.2 + i * 1.03, offset);
        box.rotation.y = i * 0.06;
        parent.add(box);
      }
      parent.add(glowSprite(color, 4.4).translateY(2.8));
    };
    mk(left, '#ff5ccf', 0);
    mk(right, '#5ee7ff', 0);
    g.add(left, right);
    const divider = line(
      [new THREE.Vector3(0, -3, 0), new THREE.Vector3(0, 3, 0)],
      0x93a6c9,
      0.3
    );
    g.add(divider);
    this.split = { left, right };
    return g;
  }

  buildScenarios() {
    const g = new THREE.Group();
    const positions = {
      aristocrats: [-4.9, 2.5, -1],
      symbiotic: [4.9, 2.5, -1],
      winter: [-4.9, -2.6, -1],
      efficient: [4.9, -2.6, -1],
    };
    SCENARIOS.forEach((s) => {
      const node = new THREE.Group();
      node.position.set(...positions[s.id]);
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.25, 28, 20),
        new THREE.MeshBasicMaterial({
          color: s.tone,
          wireframe: true,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      node.add(sphere);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.008, 4, 100),
        new THREE.MeshBasicMaterial({
          color: s.tone2,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = 1.1;
      ring.rotation.y = 0.4;
      node.add(ring);
      const glow = glowSprite(s.tone, 5.2);
      node.add(glow);
      g.add(node);
      this.scenarioVisuals[s.id] = { node, sphere, ring, glow, tone: s.tone, tone2: s.tone2 };
    });
    return g;
  }

  buildWave() {
    const g = new THREE.Group();
    const cols = 150;
    const rows = 60;
    const count = cols * rows;
    this.waveCols = cols;
    this.waveRows = rows;
    this.waveCount = count;
    this.wavePos = new Float32Array(count * 3);
    this.waveColors = new Float32Array(count * 3);
    const rand = mulberry32(77);
    for (let i = 0; i < count; i++) {
      const x = ((i % cols) - cols / 2) * 0.13;
      const z = (Math.floor(i / cols) - rows / 2) * 0.21;
      this.wavePos.set([x, -1.2 + rand() * 0.1, z], i * 3);
      const c = new THREE.Color().setHSL(0.53 + rand() * 0.08, 0.9, 0.45 + rand() * 0.35);
      this.waveColors.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.wavePos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.waveColors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.058,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.wavePoints = new THREE.Points(geo, mat);
    this.waveGeo = geo;
    this.waveMat = mat;
    g.add(this.wavePoints);

    const marker = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.68, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      })
    );
    this.waveMarker = marker;
    g.add(marker);

    const horizon = line(
      [new THREE.Vector3(-12, 0.15, -6), new THREE.Vector3(12, 0.15, -6)],
      0x5ee7ff,
      0.2
    );
    g.add(horizon);
    const moon = glowSprite('#5ee7ff', 6.5);
    moon.position.set(-6.5, 4.2, -8);
    g.add(moon);
    return g;
  }

  buildTunnel() {
    const g = new THREE.Group();
    this.tunnelGates = [];
    const colors = ['#5ee7ff', '#9dff8a', '#ffc857', '#ff5ccf'];
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.2 + i * 0.18, 0.022, 6, 120),
        new THREE.MeshBasicMaterial({
          color: colors[i],
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.position.z = 1.2 - i * 3.4;
      ring.rotation.z = i * 0.4;
      g.add(ring);
      const label = makeLabel(['SPOT', 'PROTOTYPE', 'VALIDATE', 'PROVE'][i], colors[i], 2.8);
      label.position.set(0, 3.65 + i * 0.18, 1.2 - i * 3.4);
      g.add(label);
      this.tunnelGates.push({ ring, label, color: colors[i] });
    }
    const start = new THREE.Mesh(
      new THREE.TorusGeometry(3.0, 0.012, 4, 120),
      new THREE.MeshBasicMaterial({
        color: 0x93a6c9,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    start.position.z = 4.6;
    g.add(start);
    const ship = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      })
    );
    this.tunnelShip = ship;
    g.add(ship);
    return g;
  }

  buildStage() {
    const g = new THREE.Group();
    this.spotlights = [];
    [-4.2, 0, 4.2].forEach((x, i) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.1, 8, 28, 1, true),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0x5ee7ff : 0xff5ccf,
          transparent: true,
          opacity: 0.02,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      cone.position.set(x, 5.6, -2);
      g.add(cone);
      const glow = glowSprite(i === 1 ? '#5ee7ff' : '#ff5ccf', 2.4);
      glow.position.set(x, 8.8, -2);
      g.add(glow);
      this.spotlights.push({ cone, glow, base: x });
    });
    const floor = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.018, 4, 140),
      new THREE.MeshBasicMaterial({
        color: 0x5ee7ff,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    floor.rotation.x = Math.PI / 2;
    floor.position.y = -3.1;
    g.add(floor);
    const podium = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.86, 0.18, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      })
    );
    podium.position.y = -3.0;
    g.add(podium);
    this.stageFloor = floor;
    return g;
  }

  buildOrbit() {
    const g = new THREE.Group();
    const radii = [2.6, 3.9, 5.2, 6.5];
    const colors = ['#5ee7ff', '#ff5ccf', '#ffc857', '#9dff8a'];
    const names = ['Accountability', 'Empathy / negotiation', 'Taste / problem selection', 'Real-world execution'];
    this.orbitPivots = [];
    this.orbitPlanets = [];
    radii.forEach((r, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.006, 4, 160),
        new THREE.MeshBasicMaterial({
          color: colors[i],
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI / 2 + (i % 2 ? 0.18 : -0.12);
      ring.rotation.y = i * 0.25;
      g.add(ring);
      const pivot = new THREE.Group();
      pivot.rotation.x = -0.18 + i * 0.11;
      pivot.rotation.z = i * 0.08;
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 20, 14),
        new THREE.MeshBasicMaterial({
          color: colors[i],
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      planet.position.x = r;
      planet.userData = { type: 'planet', index: i };
      const lab = makeLabel(names[i], colors[i], 3.3);
      lab.position.set(0, 0.68, 0);
      planet.add(lab);
      const halo = glowSprite(colors[i], 1.6);
      planet.add(halo);
      pivot.add(planet);
      g.add(pivot);
      this.orbitPivots.push(pivot);
      this.orbitPlanets.push(planet);
      this.clickables.push(planet);
    });
    const core = glowSprite('#ffffff', 3.4);
    g.add(core);
    this.orbitCore = core;
    return g;
  }

  buildGalaxy() {
    const g = new THREE.Group();
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 30, 20),
      new THREE.MeshBasicMaterial({
        color: 0x5ee7ff,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    g.add(earth);
    const glow = glowSprite('#5ee7ff', 9);
    g.add(glow);
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.007, 4, 140),
      new THREE.MeshBasicMaterial({
        color: 0xff5ccf,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring1.rotation.x = 1.1;
    ring1.rotation.y = 0.35;
    g.add(ring1);
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(3.1, 0.006, 4, 160),
      new THREE.MeshBasicMaterial({
        color: 0x9dff8a,
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring2.rotation.x = 1.35;
    ring2.rotation.y = -0.4;
    g.add(ring2);
    this.galaxy = { earth, ring1, ring2, glow };
    return g;
  }

  buildHumanoid({ shell = '#dfe7f5', accent = '#5ee7ff', meta = false } = {}) {
    const g = new THREE.Group();
    const shellMat = new THREE.MeshBasicMaterial({
      color: shell,
      transparent: true,
      opacity: 0.9,
    });
    const darkMat = new THREE.MeshBasicMaterial({
      color: 0x0a1020,
      transparent: true,
      opacity: 0.94,
    });
    const accentMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: accent,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const add = (mesh, pos, rot) => {
      if (pos) mesh.position.set(...pos);
      if (rot) mesh.rotation.set(...rot);
      g.add(mesh);
      return mesh;
    };

    // feet + legs
    [-0.2, 0.2].forEach((x) => {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.13, 0.42), darkMat), [x, 0.08, 0.03]);
      add(new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.5, 4, 8), shellMat), [x, 0.47, 0]);
      add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 4, 24), accentMat), [x, 0.78, 0], [Math.PI / 2, 0, 0]);
    });

    // hips + torso
    add(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.32), darkMat), [0, 0.88, 0]);
    add(new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.58, 6, 14), shellMat), [0, 1.48, 0]);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.66, 0.36), wireMat), [0, 1.48, 0]);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.04), accentMat), [0, 1.58, 0.36]);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.04), darkMat), [0, 1.5, 0.345]);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.01), accentMat), [0, 1.55, 0.37]);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.34), darkMat), [0, 0.98, 0]);
    [-1, 1].forEach((side) => {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.28), shellMat), [side * 0.52, 1.98, 0]);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.3), accentMat), [side * 0.52, 2.04, 0]);
    });

    // shoulders + arms
    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(-0.5, 1.9, 0);
    armR.position.set(0.5, 1.9, 0);
    [armL, armR].forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), darkMat);
      arm.add(shoulder);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.45, 4, 8), shellMat);
      upper.position.y = -0.32;
      arm.add(upper);
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), accentMat);
      elbow.position.y = -0.6;
      arm.add(elbow);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.38, 4, 8), darkMat);
      fore.position.y = -0.87;
      arm.add(fore);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.1), shellMat);
      hand.position.y = -1.12;
      arm.add(hand);
      arm.rotation.z = side * 0.12;
      g.add(arm);
    });

    // neck + head
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 12), darkMat), [0, 2.08, 0]);
    const head = new THREE.Group();
    head.position.set(0, 2.32, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(meta ? 0.46 : 0.38, 0.4, meta ? 0.38 : 0.34), shellMat);
    head.add(skull);
    const facePlate = new THREE.Mesh(new THREE.BoxGeometry(meta ? 0.4 : 0.34, 0.22, 0.025), darkMat);
    facePlate.position.set(0, 0.01, meta ? 0.19 : 0.17);
    head.add(facePlate);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(meta ? 0.32 : 0.25, 0.075, 0.015), accentMat);
    visor.position.set(0, 0.03, meta ? 0.205 : 0.185);
    head.add(visor);
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), darkMat);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(meta ? -0.24 : -0.2, 0, 0);
    head.add(earL);
    const earR = earL.clone();
    earR.position.x *= -1;
    head.add(earR);
    head.add(new THREE.Mesh(new THREE.BoxGeometry(meta ? 0.48 : 0.4, 0.06, 0.03), wireMat));
    if (meta) {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.05, 12), accentMat);
      lens.position.set(0, 0.23, 0.04);
      head.add(lens);
      const chestScreen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.02), darkMat);
      chestScreen.position.set(0, 1.32, 0.38);
      g.add(chestScreen);
    }
    g.add(head);

    const glow = glowSprite(accent, 1.6);
    glow.position.set(0, 1.52, 0.38);
    g.add(glow);

    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 10, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.set(0, 1.35, 0);
    hit.userData = { type: 'robot' };
    g.add(hit);
    this.clickables.push(hit);

    return { group: g, head, armL, armR, glow, accent, isArm: false };
  }

  buildIndustrialArm() {
    const g = new THREE.Group();
    const metal = new THREE.MeshBasicMaterial({ color: 0xd8d2c4, transparent: true, opacity: 0.9 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x141820, transparent: true, opacity: 0.95 });
    const amber = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wire = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.2, 20), dark);
    base.position.y = 0.1;
    g.add(base);
    g.add(glowSprite('#ffc857', 2.6).translateY(0.2));
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), metal);
    shoulder.position.y = 0.45;
    g.add(shoulder);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 0.2), metal);
    upper.position.set(0.33, 0.98, 0);
    upper.rotation.z = -0.58;
    g.add(upper);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.24), wire).translateX(0.33).translateY(0.98));
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), dark);
    elbow.position.set(0.61, 1.38, 0);
    g.add(elbow);
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.16), metal);
    fore.position.set(0.88, 1.7, 0);
    fore.rotation.z = 0.78;
    g.add(fore);
    const grinder = new THREE.Group();
    grinder.position.set(1.2, 1.55, 0);
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.28, 16), dark);
    housing.rotation.x = Math.PI / 2;
    grinder.add(housing);
    const disc = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 28), amber);
    disc.rotation.x = Math.PI / 2;
    grinder.add(disc);
    g.add(grinder);
    const workpiece = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.62), new THREE.MeshBasicMaterial({
      color: 0x3a4254,
      transparent: true,
      opacity: 0.85,
    }));
    workpiece.position.set(1.35, 0.2, 0);
    g.add(workpiece);
    const forceRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.008, 4, 48),
      new THREE.MeshBasicMaterial({
        color: 0x5ee7ff,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    forceRing.position.set(1.2, 1.55, 0);
    forceRing.rotation.x = Math.PI / 2;
    g.add(forceRing);

    const sparkCount = 90;
    const sparkPos = new Float32Array(sparkCount * 3);
    const rand = mulberry32(909);
    for (let i = 0; i < sparkCount; i++) {
      sparkPos.set([1.2 + (rand() - 0.5) * 0.55, 1.5 + (rand() - 0.5) * 0.45, (rand() - 0.5) * 0.35], i * 3);
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparks = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({
        color: 0xffc857,
        size: 0.045,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    g.add(sparks);

    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 10, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.set(0.7, 1.1, 0);
    hit.userData = { type: 'robot' };
    g.add(hit);
    this.clickables.push(hit);

    return { group: g, head: null, glow: null, accent: '#ffc857', isArm: true, grinder, sparks, forceRing };
  }

  buildRobotics() {
    const g = new THREE.Group();
    const grid = new THREE.GridHelper(18, 18, 0x5a3a10, 0x1a2438);
    grid.material.transparent = true;
    grid.material.opacity = 0.24;
    grid.position.y = -2.66;
    g.add(grid);

    [-2.8, 0, 2.8].forEach((x, i) => {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.78, 0.06, 28),
        new THREE.MeshBasicMaterial({
          color: i === 2 ? 0xffc857 : 0x5ee7ff,
          transparent: true,
          opacity: 0.16,
        })
      );
      pad.position.set(x, -2.61, 0);
      g.add(pad);
    });

    const a = this.buildHumanoid({ shell: '#eef2f9', accent: '#5ee7ff' });
    a.group.position.set(-2.8, -2.55, 0);
    g.add(a.group);

    const b = this.buildHumanoid({ shell: '#cfd8e9', accent: '#b69cff', meta: true });
    b.group.position.set(0, -2.55, 0);
    b.group.scale.setScalar(0.97);
    g.add(b.group);

    const c = this.buildIndustrialArm();
    c.group.position.set(2.8, -2.55, 0);
    g.add(c.group);

    this.robots = [a, b, c];
    this.robots.forEach((r, i) => {
      r.group.traverse((o) => {
        if (o.userData?.type === 'robot') o.userData.index = i;
      });
      r.baseY = r.group.position.y;
      r.baseScale = i === 1 ? 0.97 : 1;
      r.index = i;
    });

    this.uhiRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.55, 0.018, 4, 160),
      new THREE.MeshBasicMaterial({
        color: 0xffc857,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.uhiRing.rotation.x = Math.PI / 2;
    this.uhiRing.position.y = 0.1;
    this.uhiRing.visible = false;
    g.add(this.uhiRing);
    this.uhiGlow = glowSprite('#ffc857', 10);
    this.uhiGlow.position.y = 0.4;
    this.uhiGlow.visible = false;
    g.add(this.uhiGlow);
    this.uhiLabel = makeLabel('UNIVERSAL HIGH INCOME', '#ffc857', 5.4);
    this.uhiLabel.position.set(0, 2.2, 0);
    this.uhiLabel.visible = false;
    g.add(this.uhiLabel);

    return g;
  }

  /* ------------------------------------------------------------------ */
  /* Commands                                                           */
  /* ------------------------------------------------------------------ */

  setSlide(slide, index) {
    this.currentSlide = slide;
    this.currentIndex = index;
    this.overviewOn = false;
    this.rotSpeed = slide.rot ?? 0.02;
    this.setEnv(slide.env, false);
    this.layoutEnvironment(slide.env);
    this.applyCamera(slide);
    this.world.rotation.x *= 0.4;
    this.drag.active = false;
    this.pulse = 0.7;
    this.voidHolding = false;
    this.voidEnergy = 0;
    if (slide.env === 'void') {
      this.voidNextPulse = this.time + 1.2;
      this.voidData?.ripples.forEach((ripple) => {
        ripple.userData.life = -1;
        ripple.material.opacity = 0;
        ripple.scale.setScalar(0.001);
      });
    }
    if (slide.env === 'neural' && this.neural) {
      this.neural.nextWave = this.time + 1.1;
      this.neural.wave.active = false;
      this.neural.stateIndex = 0;
      this.neural.stateStart = this.time;
      this.neural.gains = { node: 0.68, edge: 0.65, speed: 0.48, hub: 0.5 };
      this.neural.boost = 0;
      this.neural.focusMix = 0;
      this.neural.shockwaves.forEach((shockwave) => {
        shockwave.userData.life = -1;
        shockwave.material.opacity = 0;
        shockwave.scale.setScalar(0.001);
      });
    }
    if (slide.env === 'wave') {
      this.waveMode = 'spectator';
      this.waveSpeed = 1;
      this.waveEnergy = 1;
      this.wavePhase = 0;
    }
    if (slide.env === 'tunnel') this.setPipelineStage(-1);
    if (slide.env === 'stage') this.setPitchMode('weak');
    if (slide.env === 'scenarios') this.setScenario('symbiotic');
  }

  setEnv(env, initial = false) {
    this.currentEnv = env;
    Object.entries(this.groups).forEach(([name, group]) => {
      group.visible = name === env;
    });
    this.starTargets = this.envTargets[env];
    this.starTargetColors = this.envColors[env];
    this.starsVisible =
      env === 'void'
        ? 1
        : env === 'neural'
          ? 0.3
          : env === 'wave'
            ? 0.1
            : env === 'matrix'
              ? 0.38
              : env === 'voices'
                ? 0.55
                : env === 'split'
                  ? 0.45
                  : env === 'scenarios'
                    ? 0.55
                    : env === 'robotics'
                      ? 0.38
                      : 0.82;
    this.cameraFovTarget =
      env === 'void' ? 52 : env === 'neural' ? 50 : env === 'wave' ? 54 : env === 'galaxy' ? 50 : 48;
    if (!initial) {
      const fog = {
        void: '#010208',
        neural: '#010204',
        singularity: '#03050c',
        constellation: '#03050c',
        voices: '#08050c',
        matrix: '#030a12',
        split: '#06040c',
        scenarios: '#050512',
        wave: '#02070c',
        tunnel: '#050408',
        stage: '#08040b',
        orbit: '#03050c',
        galaxy: '#03050c',
        robotics: '#070608',
      }[env];
      this.fogTarget.set(fog);
    }
  }

  layoutEnvironment(env) {
    const w = window.innerWidth;
    const small = w < 1180;
    if (env === 'void' && this.groups?.void) {
      this.groups.void.position.set(0, 0, 0);
      this.groups.void.scale.setScalar(small ? 0.9 : 1.02);
    }
    if (env === 'neural' && this.groups?.neural) {
      const baseX = small ? 0.35 : 0.7;
      const baseY = small ? 0.05 : 0.1;
      const baseZ = small ? -2.4 : -3.2;
      const scale = small ? 1.28 : 1.45;
      this.groups.neural.position.set(baseX, baseY, baseZ);
      this.groups.neural.scale.setScalar(scale);
      this.groups.neural.rotation.set(-0.06, -0.18, 0);
      if (this.neural) {
        this.neural.baseScale = scale;
        this.neural.baseY = baseY;
      }
    }
    if (env === 'singularity' && this.groups?.singularity) {
      this.groups.singularity.position.set(small ? 3.35 : 3.9, small ? -0.15 : 0.1, 0);
      this.groups.singularity.scale.setScalar(small ? 0.52 : 0.82);
    }
    if (env === 'constellation' && this.groups?.constellation) {
      // On narrow viewports the DOM act rail is the map; the 3D nodes would
      // collide with the copy and controls, so keep the starfield clean.
      this.groups.constellation.visible = !small;
      this.groups.constellation.position.set(small ? 0 : 2.0, small ? 0 : -3.6, 0);
      this.groups.constellation.scale.setScalar(small ? 0.9 : 0.5);
    }
    if (env === 'voices' && this.groups?.voices) {
      this.groups.voices.position.set(0, small ? -2.6 : -1.7, 0);
      this.groups.voices.scale.setScalar(small ? 0.72 : 0.88);
    }
    if (env === 'matrix' && this.groups?.matrix) {
      this.groups.matrix.position.set(0, -3.2, 0);
      this.groups.matrix.scale.setScalar(0.9);
    }
    if (env === 'scenarios' && this.groups?.scenarios) {
      this.groups.scenarios.position.set(0, -1.5, -6);
      this.groups.scenarios.scale.setScalar(0.62);
    }
    if (env === 'tunnel' && this.groups?.tunnel) {
      this.groups.tunnel.position.set(0, -2.4, -6);
      this.groups.tunnel.scale.setScalar(0.78);
    }
    if (env === 'stage' && this.groups?.stage) {
      this.groups.stage.position.set(0, -4.2, -2);
      this.groups.stage.scale.setScalar(0.7);
    }
    if (env === 'orbit' && this.groups?.orbit) {
      this.groups.orbit.visible = !small;
      this.groups.orbit.position.set(0, -0.6, 0);
      this.groups.orbit.scale.setScalar(0.55);
    }
    if (env === 'robotics' && this.groups?.robotics) {
      this.groups.robotics.position.set(-2.0, -0.1, 0);
      this.groups.robotics.scale.setScalar(1.0);
    }
    if (env === 'galaxy' && this.groups?.galaxy) {
      this.groups.galaxy.position.set(small ? 2.4 : 2.6, small ? -1.4 : -1, 0);
      this.groups.galaxy.scale.setScalar(small ? 0.72 : 0.85);
    }
  }

  applyCamera(slide) {
    this.cameraFovTarget =
      slide.env === 'void' ? 52 : slide.env === 'neural' ? 50 : slide.env === 'wave' ? 54 : slide.env === 'galaxy' ? 50 : 48;
    const duration = this.reduced ? 0.01 : 2.1;
    gsap.to(this.camera.position, {
      x: slide.camera[0],
      y: slide.camera[1],
      z: slide.camera[2],
      duration,
      ease: 'power2.inOut',
      overwrite: true,
    });
    gsap.to(this.baseLook, {
      x: slide.look[0],
      y: slide.look[1],
      z: slide.look[2],
      duration,
      ease: 'power2.inOut',
      overwrite: true,
    });
    gsap.to(this.lookTarget, {
      x: slide.look[0],
      y: slide.look[1],
      z: slide.look[2],
      duration,
      ease: 'power2.inOut',
      overwrite: true,
    });
  }

  setOverview(on) {
    this.overviewOn = on;
    if (on) {
      gsap.to(this.camera.position, {
        x: 0,
        y: 14,
        z: 27,
        duration: this.reduced ? 0.01 : 1.4,
        ease: 'power3.inOut',
        overwrite: true,
      });
      gsap.to(this.lookTarget, {
        x: 0,
        y: 0,
        z: 0,
        duration: this.reduced ? 0.01 : 1.4,
        ease: 'power3.inOut',
        overwrite: true,
      });
      this.rotSpeed = 0.008;
    } else if (this.currentSlide) {
      this.applyCamera(this.currentSlide);
      this.rotSpeed = this.currentSlide.rot ?? 0.02;
    }
  }

  setScenario(id) {
    this.scenarioId = id;
    const selected = SCENARIOS.find((s) => s.id === id) || SCENARIOS[1];
    this.fogTarget.set(selected.scene.fog);
    this.starTargetColors = this.makeScenarioColors(selected.scene.palette);
    Object.entries(this.scenarioVisuals).forEach(([sid, v]) => {
      const active = sid === id;
      const s = SCENARIOS.find((x) => x.id === sid);
      v.sphere.material.color.set(s.tone);
      v.ring.material.color.set(s.tone2);
      v.sphere.material.opacity = active ? 0.42 : 0.1;
      v.ring.material.opacity = active ? 0.36 : 0.08;
      v.glow.material.opacity = active ? 0.58 : 0.06;
      gsap.to(v.node.scale, {
        x: active ? 1.1 : 0.9,
        y: active ? 1.1 : 0.9,
        z: active ? 1.1 : 0.9,
        duration: 0.8,
        ease: 'power2.out',
        overwrite: true,
      });
      gsap.to(v.node.rotation, {
        y: active ? 0.5 : 0,
        duration: 1.2,
        ease: 'power2.out',
        overwrite: true,
      });
    });
  }

  makeScenarioColors(palette) {
    const arr = new Float32Array(N * 3);
    const rand = mulberry32(1200 + palette.join('').length);
    for (let i = 0; i < N; i++) {
      const c = new THREE.Color(palette[Math.floor(rand() * palette.length)]);
      c.multiplyScalar(0.55 + rand() * 0.65);
      arr.set([c.r, c.g, c.b], i * 3);
    }
    return arr;
  }

  setWave(mode) {
    this.waveMode = mode;
  }

  setWaveParams({ speed, energy }) {
    if (typeof speed === 'number') this.waveSpeed = speed;
    if (typeof energy === 'number') this.waveEnergy = energy;
  }

  setOrbitSpeed(v) {
    this.orbitSpeed = v;
  }

  setOrbitFocus(index) {
    this.orbitFocus = index;
  }

  setRobotFocus(index) {
    this.robotFocus = index;
  }

  setPipelineStage(stage) {
    this.pipelineStage = stage;
    this.tunnelGates?.forEach((gate, i) => {
      const active = i <= stage;
      gate.ring.material.color.set(active ? gate.color : 0x93a6c9);
      gate.ring.material.opacity = active ? 0.8 : 0.12;
      gate.label.material.opacity = active ? 1 : 0.25;
      gsap.to(gate.ring.rotation, {
        z: active ? Math.PI : 0,
        duration: 1.4,
        ease: 'power2.out',
        overwrite: true,
      });
    });
  }

  setPitchMode(mode) {
    this.pitchMode = mode;
    const winning = mode === 'winning';
    this.spotlights?.forEach((s, i) => {
      const color = winning ? (i === 1 ? 0x9dff8a : 0x5ee7ff) : 0xff5ccf;
      s.cone.material.color.set(color);
      s.glow.material.color.set(color);
      gsap.to(s.cone.material, {
        opacity: winning ? 0.045 : 0.018,
        duration: 0.7,
        overwrite: true,
      });
    });
  }

  poke() {
    if (this.currentEnv === 'neural' && this.neural) {
      this.startNeuralWave(new THREE.Vector3(0, 0.1, 0), 1.45);
      return;
    }
    this.pulse = 1.6;
    gsap.fromTo(
      this.core?.ico?.scale ?? {},
      { x: 1.45, y: 1.45, z: 1.45 },
      { x: 1, y: 1, z: 1, duration: 1.2, ease: 'elastic.out(1, 0.35)' }
    );
  }

  startNeuralWave(origin = null, strength = 1) {
    if (!this.neural) return;
    let source = origin;
    if (!source) {
      const node = this.neural.nodes[Math.floor(Math.random() * this.neural.nodes.length)];
      source = new THREE.Vector3(node.x, node.y, node.z);
    }
    this.neural.wave.active = true;
    this.neural.wave.origin.copy(source);
    this.neural.wave.start = this.time;
    this.neural.wave.strength = strength;
    this.neural.boost = 1;
    this.neural.nextWave = this.time + 5.2;
    const shockwave =
      this.neural.shockwaves.find((item) => item.userData.life < 0) || this.neural.shockwaves[0];
    shockwave.position.copy(source);
    shockwave.scale.setScalar(0.05);
    shockwave.material.opacity = 0.3 * strength;
    shockwave.userData.life = 0;
  }

  neuralBurst(clientX, clientY) {
    if (!this.neural) return;
    const point = new THREE.Vector3(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1,
      0.5
    );
    point.unproject(this.camera);
    const direction = point.sub(this.camera.position).normalize();
    if (Math.abs(direction.z) < 0.0001) return;
    const distance = -this.camera.position.z / direction.z;
    point.copy(this.camera.position).addScaledVector(direction, distance);
    this.groups.neural.updateMatrixWorld(true);
    this.groups.neural.worldToLocal(point);
    let nearest = null;
    let best = Infinity;
    this.neural.nodes.forEach((node) => {
      const dx = node.x - point.x;
      const dy = node.y - point.y;
      const dz = node.z - point.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < best) {
        best = d2;
        nearest = node;
      }
    });
    if (nearest) this.startNeuralWave(new THREE.Vector3(nearest.x, nearest.y, nearest.z), 1.5);
  }

  voidPulse() {
    if (!this.voidData) return;
    const { ripples, wire, glow } = this.voidData;
    let ripple = ripples.find((item) => item.userData.life < 0);
    if (!ripple) {
      ripple = ripples.reduce((oldest, item) => (item.userData.life > oldest.userData.life ? item : oldest), ripples[0]);
    }
    ripple.userData.life = 0;
    ripple.scale.setScalar(0.45);
    ripple.material.opacity = 0.55;
    this.voidEnergy = 1;
    gsap.fromTo(
      wire.scale,
      { x: 1.12, y: 1.12, z: 1.12 },
      { x: 1, y: 1, z: 1, duration: 1.25, ease: 'power3.out', overwrite: true }
    );
    gsap.fromTo(
      glow.scale,
      { x: 15, y: 15, z: 1 },
      { x: 13, y: 13, z: 1, duration: 1.25, ease: 'power2.out', overwrite: true }
    );
  }

  /* ------------------------------------------------------------------ */
  /* Animation                                                          */
  /* ------------------------------------------------------------------ */

  tick() {
    const now = performance.now();
    const dt = Math.min((now - this.last) / 1000, 0.08);
    this.last = now;
    this.time += dt;
    const t = this.time;

    // Starfield morph
    const posAttr = this.starGeo.attributes.position;
    const posArr = posAttr.array;
    const colAttr = this.starGeo.attributes.color;
    const colArr = colAttr.array;
    const morph = this.reduced ? 0.5 : 1;
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      const s = Math.min(1, this.starSpeeds[i] * 60 * dt * 1.6) * morph;
      posArr[j] += (this.starTargets[j] - posArr[j]) * s;
      posArr[j + 1] += (this.starTargets[j + 1] - posArr[j + 1]) * s;
      posArr[j + 2] += (this.starTargets[j + 2] - posArr[j + 2]) * s;
      colArr[j] += (this.starTargetColors[j] - colArr[j]) * 0.04;
      colArr[j + 1] += (this.starTargetColors[j + 1] - colArr[j + 1]) * 0.04;
      colArr[j + 2] += (this.starTargetColors[j + 2] - colArr[j + 2]) * 0.04;
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.starMat.opacity += (this.starsVisible - this.starMat.opacity) * 0.05;
    this.starMat.size += ((this.currentEnv === 'void' ? 0.085 : this.currentEnv === 'wave' ? 0.05 : 0.065) - this.starMat.size) * 0.04;

    this.scene.fog.color.lerp(this.fogTarget, 0.035);
    this.world.rotation.y += dt * this.rotSpeed;
    if (!this.drag.active) this.world.rotation.x *= 0.995;

    // Camera + parallax
    const lookAmpX = this.currentEnv === 'void' ? 0.58 : 0.32;
    const lookAmpY = this.currentEnv === 'void' ? 0.4 : 0.22;
    const lookX = this.lookTarget.x + this.pointerNorm.x * lookAmpX;
    const lookY = this.lookTarget.y - this.pointerNorm.y * lookAmpY;
    this.camera.lookAt(lookX, lookY, this.lookTarget.z);
    this.camera.fov += (this.cameraFovTarget - this.camera.fov) * 0.06;
    this.camera.updateProjectionMatrix();

    // Void / deep space
    if (this.currentEnv === 'void') this.animateVoid(dt, t);

    // Neural brain / knowledge graph
    if (this.currentEnv === 'neural') this.animateNeural(dt, t);

    // Singularity
    if (this.core) {
      this.core.rings.forEach((ring, i) => {
        ring.rotation.x += dt * (0.3 + i * 0.16);
        ring.rotation.y += dt * (0.55 - i * 0.12);
        ring.rotation.z += dt * (0.12 + i * 0.05);
      });
      this.core.ico.rotation.y += dt * 0.4;
      this.core.ico.rotation.x += dt * 0.11;
      const scale = 1 + Math.sin(t * 2.2) * 0.055 + this.pulse * 0.08;
      this.core.ico.scale.setScalar(scale);
      this.core.glow.material.opacity = 0.55 + Math.sin(t * 1.8) * 0.12 + this.pulse * 0.1;
    }
    this.pulse *= 0.96;

    // Constellation
    this.constellationNodes?.forEach((n, i) => {
      n.sphere.scale.setScalar(1 + Math.sin(t * 2 + i * 1.3) * 0.16);
      n.halo.rotation.z += dt * 0.25;
      n.halo.material.opacity = 0.3 + Math.sin(t * 1.7 + i) * 0.12;
    });

    // Voices
    this.voiceBars?.forEach((v, i) => {
      const s = 0.92 + Math.sin(t * 1.2 + i * 0.9) * 0.04;
      v.bar.scale.y = s;
      v.cap.position.y = -2.7 + v.base * s;
      v.glow.position.y = v.cap.position.y;
      v.glow.material.opacity = 0.6 + Math.sin(t * 2 + i) * 0.2;
    });

    // Matrix
    this.matrixBeams?.forEach((b, i) => {
      b.cap.material.opacity = 0.55 + Math.sin(t * 1.6 + i) * 0.3;
      b.cap.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.2);
    });

    // Split
    if (this.split) {
      this.split.left.position.x = -6 + (this.reduced ? 0 : Math.sin(t * 18) * 0.035);
      this.split.left.rotation.y += dt * 0.22;
      this.split.right.rotation.y -= dt * 0.06;
    }

    // Scenarios
    if (this.groups?.scenarios?.visible) {
      Object.entries(this.scenarioVisuals).forEach(([sid, v], i) => {
        v.sphere.rotation.y += dt * (0.12 + i * 0.02);
        v.ring.rotation.z += dt * 0.1;
        const active = sid === this.scenarioId;
        v.glow.material.opacity = active
          ? 0.45 + Math.sin(t * 1.8 + i) * 0.06
          : 0.05;
      });
    }

    // Wave
    if (this.currentEnv === 'wave') this.animateWave(dt);

    // Tunnel
    if (this.groups?.tunnel?.visible) {
      this.tunnelGates?.forEach((g, i) => {
        g.ring.rotation.z += dt * (i % 2 ? -0.16 : 0.16);
        g.ring.scale.setScalar(1 + Math.sin(t * 1.5 + i) * 0.015);
      });
      if (this.tunnelShip) {
        const z = 4.6 - ((t * (this.pipelineStage >= 0 ? 3.2 : 1.3)) % 14);
        this.tunnelShip.position.set(Math.sin(t * 0.8) * 1.2, Math.cos(t * 0.6) * 0.9, z);
      }
    }

    // Stage
    if (this.groups?.stage?.visible) {
      this.spotlights?.forEach((s, i) => {
        s.cone.rotation.z = Math.sin(t * 0.5 + i) * 0.035;
        s.glow.position.x = s.base + Math.sin(t * 0.5 + i) * 0.2;
      });
      if (this.stageFloor) this.stageFloor.rotation.z += dt * 0.12;
    }

    // Orbit
    if (this.groups?.orbit?.visible) {
      this.orbitPivots?.forEach((p, i) => {
        p.rotation.y += dt * (0.18 + i * 0.055) * this.orbitSpeed;
      });
      this.orbitPlanets?.forEach((p, i) => {
        p.rotation.y += dt * 0.6;
        const focus = this.orbitFocus === i ? 1.45 : 1;
        p.scale.setScalar(focus * (1 + Math.sin(t * 2 + i) * 0.06));
      });
      if (this.orbitCore) this.orbitCore.material.opacity = 0.5 + Math.sin(t * 1.8) * 0.12;
    }

    // Robotics
    if (this.groups?.robotics?.visible) {
      this.robots?.forEach((r, i) => {
        const focus = this.robotFocus === i || this.robotFocus === 3 ? 1.04 : 1;
        r.group.scale.setScalar(r.baseScale * focus);
        r.group.position.y = r.baseY + Math.sin(t * 1.15 + i) * 0.025;
        if (r.head) {
          r.head.rotation.y = Math.sin(t * 0.55 + i) * 0.2;
          r.head.rotation.x = Math.sin(t * 0.4 + i) * 0.04;
        }
        if (r.armL) {
          r.armL.rotation.z = 0.12 + Math.sin(t * 0.9 + i) * 0.045;
          r.armR.rotation.z = -0.12 - Math.sin(t * 0.9 + i) * 0.045;
        }
        if (r.glow) {
          const active = this.robotFocus === i || this.robotFocus === 3;
          r.glow.material.color.set(this.robotFocus === 3 ? '#ffc857' : r.accent);
          r.glow.material.opacity = active ? 0.75 + Math.sin(t * 2 + i) * 0.12 : 0.35;
        }
        if (r.isArm) {
          r.grinder.rotation.z += dt * 8;
          r.sparks.rotation.y += dt * 0.6;
          r.forceRing.rotation.z += dt * 0.8;
          r.forceRing.material.opacity = 0.35 + Math.sin(t * 2) * 0.18;
        }
      });
      if (this.uhiRing) {
        const on = this.robotFocus === 3;
        this.uhiRing.visible = on;
        this.uhiGlow.visible = on;
        this.uhiLabel.visible = on;
        if (on) {
          this.uhiRing.rotation.z += dt * 0.25;
          this.uhiRing.material.opacity = 0.4 + Math.sin(t * 1.5) * 0.15;
          this.uhiGlow.material.opacity = 0.3 + Math.sin(t * 1.5) * 0.1;
          this.uhiLabel.material.opacity = 0.75 + Math.sin(t * 1.8) * 0.15;
        }
      }
    }

    // Galaxy
    if (this.galaxy) {
      this.galaxy.earth.rotation.y += dt * 0.18;
      this.galaxy.ring1.rotation.z += dt * 0.08;
      this.galaxy.ring2.rotation.z -= dt * 0.05;
      this.galaxy.glow.material.opacity = 0.55 + Math.sin(t * 1.4) * 0.1;
    }

    this.renderer.render(this.scene, this.camera);
  }

  animateNeural(dt, t) {
    const n = this.neural;
    if (!n) return;

    n.group.rotation.y += (-0.18 + this.pointerNorm.x * 0.14 - n.group.rotation.y) * 0.03;
    n.group.rotation.x += (-0.06 - this.pointerNorm.y * 0.08 - n.group.rotation.x) * 0.03;
    n.group.rotation.z += (Math.sin(t * 0.16) * 0.014 - n.group.rotation.z) * 0.02;
    const baseScale = n.baseScale || n.group.scale.x;
    n.group.scale.setScalar(baseScale * (1 + Math.sin(t * 0.24) * 0.005));
    n.group.position.y = (n.baseY || 0) + Math.sin(t * 0.2) * 0.045;
    n.group.updateMatrixWorld(true);

    if (t - n.stateStart > n.stateDuration) {
      n.stateIndex = (n.stateIndex + 1) % n.states.length;
      n.stateStart = t;
      if (n.stateIndex === 2) {
        const chosen = new Set();
        while (chosen.size < 3) chosen.add(Math.floor(Math.random() * n.clusterCount));
        n.focusClusters = [...chosen];
      }
      if (n.stateIndex === 1) {
        const hub = n.nodes.find((node) => node.hub);
        if (hub) this.startNeuralWave(new THREE.Vector3(hub.x, hub.y, hub.z), 1.12);
      }
      if (n.stateIndex === 3) {
        this.startNeuralWave(new THREE.Vector3(0, 0, 0), 1.2);
      }
    }
    const state = n.states[n.stateIndex];
    n.gains.node += (state.node - n.gains.node) * 0.035;
    n.gains.edge += (state.edge - n.gains.edge) * 0.035;
    n.gains.speed += (state.speed - n.gains.speed) * 0.035;
    n.gains.hub += (state.hub - n.gains.hub) * 0.035;
    n.focusMix += ((n.stateIndex === 2 ? 1 : 0) - n.focusMix) * 0.03;
    n.boost *= 0.972;

    const pointer = n.pointerLocal;
    pointer.set(this.pointerNorm.x * 2, -this.pointerNorm.y * 2, 0.5);
    pointer.unproject(this.camera);
    pointer.sub(this.camera.position).normalize();
    if (Math.abs(pointer.z) > 0.0001) {
      pointer.multiplyScalar(-this.camera.position.z / pointer.z).add(this.camera.position);
      n.group.worldToLocal(pointer);
    } else {
      pointer.set(0, 0, 0);
    }

    if (!n.wave.active && t > n.nextWave) {
      const candidates = n.stateIndex === 2
        ? n.nodes.filter((node) => n.focusClusters.includes(node.clusterIndex))
        : n.nodes;
      const node = candidates[Math.floor(Math.random() * candidates.length)];
      this.startNeuralWave(new THREE.Vector3(node.x, node.y, node.z), n.stateIndex === 1 ? 1.12 : 0.95);
      n.nextWave = t + state.waveInterval + Math.random() * 1.6;
      n.boost = Math.max(n.boost, 0.55);
    }

    let waveRadius = -1;
    if (n.wave.active) {
      const age = t - n.wave.start;
      waveRadius = age * 6.2;
      if (age > 2.9) {
        n.wave.active = false;
        n.nextWave = t + state.waveInterval + Math.random() * 2.2;
      }
    }

    const glows = n.nodeGlow;
    const pos = n.nodePos;
    for (let i = 0; i < n.nodeCount; i++) {
      const i3 = i * 3;
      const dx = pos[i3] - pointer.x;
      const dy = pos[i3 + 1] - pointer.y;
      const dz = pos[i3 + 2] - pointer.z;
      const cursor = Math.exp(-(dx * dx + dy * dy + dz * dz) / 5.2) * 0.62;
      let waveGlow = 0;
      if (n.wave.active) {
        const wx = pos[i3] - n.wave.origin.x;
        const wy = pos[i3 + 1] - n.wave.origin.y;
        const wz = pos[i3 + 2] - n.wave.origin.z;
        const d = Math.sqrt(wx * wx + wy * wy + wz * wz);
        const ring = Math.exp(-Math.pow((d - waveRadius) / 1.18, 2)) * 0.92;
        const after = Math.max(0, 1 - (waveRadius - d) / 5.5) * 0.13;
        waveGlow = (ring + after) * n.wave.strength;
      }
      let focus = 1;
      if (n.focusMix > 0.001) {
        const focusBase = n.focusClusters.includes(n.nodes[i].clusterIndex) ? 2.2 : 0.18;
        focus = 1 + (focusBase - 1) * n.focusMix;
      }
      let sweepGlow = 0;
      if (n.stateIndex === 3) {
        const sweepPos = ((t * 1.9) % 26) - 13;
        const sweepDelta = pos[i3] - sweepPos;
        sweepGlow = Math.exp(-(sweepDelta * sweepDelta) / 8) * 0.4;
      }
      glows[i] = Math.min(
        1.6,
        (0.055 + Math.sin(t * 1.2 + i * 0.62) * 0.02 + cursor + waveGlow) * focus * n.gains.node +
          sweepGlow +
          n.boost * 0.18
      );
    }
    n.nodeGlowAttr.needsUpdate = true;

    const segments = n.segments;
    const colors = n.lineColors;
    for (let e = 0; e < n.edges.length; e++) {
      const edge = n.edges[e];
      const ga = glows[edge.from];
      const gb = glows[edge.to];
      const base = edge.color;
      const fade = edge.fade || 1;
      for (let s = 0; s < segments; s++) {
        const mix = (s + 0.5) / segments;
        const intensity = ga * (1 - mix) + gb * mix;
        const factor = fade * (0.045 + intensity * 0.82) * n.gains.edge;
        const r = base.r * factor;
        const g = base.g * factor;
        const b = base.b * factor;
        const vertex = (edge.vStart + s * 2) * 3;
        colors[vertex] = r;
        colors[vertex + 1] = g;
        colors[vertex + 2] = b;
        colors[vertex + 3] = r;
        colors[vertex + 4] = g;
        colors[vertex + 5] = b;
      }
    }
    n.lineColorAttr.needsUpdate = true;
    n.lineMat.opacity =
      0.22 + n.gains.edge * 0.045 + Math.sin(t * 1.4) * 0.02 + (n.wave.active ? 0.09 : 0);

    const packetPos = n.packetGeo.attributes.position.array;
    for (let i = 0; i < n.packetCount; i++) {
      const edgeIndex = n.packetEdge[i];
      const edge = n.edges[edgeIndex];
      let boost = 1;
      if (n.wave.active) {
        const mx = n.edgeMid[edgeIndex * 3];
        const my = n.edgeMid[edgeIndex * 3 + 1];
        const mz = n.edgeMid[edgeIndex * 3 + 2];
        const d = Math.sqrt(
          (mx - n.wave.origin.x) ** 2 + (my - n.wave.origin.y) ** 2 + (mz - n.wave.origin.z) ** 2
        );
        boost += Math.exp(-Math.pow((d - waveRadius) / 1.7, 2)) * 1.4 * n.wave.strength;
      }
      let progress = n.packetT[i] + dt * n.packetSpeed[i] * boost * n.gains.speed;
      if (progress > 1) progress -= 1;
      n.packetT[i] = progress;
      const mt = 1 - progress;
      packetPos[i * 3] =
        mt * mt * edge.ax + 2 * mt * progress * edge.cx + progress * progress * edge.bx;
      packetPos[i * 3 + 1] =
        mt * mt * edge.ay + 2 * mt * progress * edge.cy + progress * progress * edge.by;
      packetPos[i * 3 + 2] =
        mt * mt * edge.az + 2 * mt * progress * edge.cz + progress * progress * edge.bz;
    }
    n.packetGeo.attributes.position.needsUpdate = true;
    n.packets.material.opacity =
      0.34 + n.gains.speed * 0.14 + Math.sin(t * 2.1) * 0.03 + (n.wave.active ? 0.08 : 0) + n.boost * 0.08;

    n.shockwaves.forEach((shockwave) => {
      if (shockwave.userData.life < 0) return;
      shockwave.userData.life += dt;
      const p = shockwave.userData.life / shockwave.userData.maxLife;
      if (p >= 1) {
        shockwave.userData.life = -1;
        shockwave.material.opacity = 0;
        shockwave.scale.setScalar(0.001);
        return;
      }
      shockwave.scale.setScalar(0.25 + p * 14);
      shockwave.material.opacity = Math.pow(1 - p, 1.5) * 0.3;
    });

    n.cores.forEach((core, i) => {
      const focused = n.focusMix > 0.001 && n.focusClusters.includes(core.node.clusterIndex);
      const pulse =
        0.06 +
        Math.sin(t * 1.1 + core.phase) * 0.03 +
        (n.wave.active ? 0.04 : 0) +
        n.gains.hub * 0.05 +
        (focused ? n.focusMix * 0.07 : 0);
      core.glow.material.opacity = pulse;
    });
  }

  animateVoid(dt, t) {
    const v = this.voidData;
    if (!v) return;

    if (this.voidHolding && t > this.voidNextPulse) {
      this.voidPulse();
      this.voidNextPulse = t + 0.38;
    } else if (!this.voidHolding && t > this.voidNextPulse) {
      this.voidPulse();
      this.voidNextPulse = t + 4.4;
    }

    v.anomaly.rotation.y += dt * 0.045;
    v.wire.rotation.y += dt * 0.22;
    v.wire.rotation.x += dt * 0.06;
    v.threadGroup.rotation.y += dt * 0.008;
    v.threadGroup.rotation.z += dt * 0.003;
    v.threadPointCloud.material.opacity = 0.38 + Math.sin(t * 0.7) * 0.08;
    v.threadLines.material.opacity = 0.1 + Math.sin(t * 0.55) * 0.025;
    v.core.scale.setScalar(1 + Math.sin(t * 1.1) * 0.018 + this.voidEnergy * 0.035);
    v.lens.scale.setScalar(1 + Math.sin(t * 1.4) * 0.035 + this.voidEnergy * 0.08);
    v.lens.material.opacity = 0.1 + Math.sin(t * 0.9) * 0.045 + this.voidEnergy * 0.12;
    v.glow.material.opacity = 0.26 + Math.sin(t * 1.3) * 0.06 + this.voidEnergy * 0.18;
    v.rings.forEach((ring, i) => {
      ring.rotation.z += dt * ring.userData.spin;
      ring.rotation.x += dt * (0.025 + i * 0.008);
      ring.material.opacity =
        ring.userData.baseOpacity * (0.8 + Math.sin(t * 0.8 + i) * 0.2 + this.voidEnergy * 0.35);
    });

    const attr = v.dust.geometry.attributes.position;
    const arr = attr.array;
    const px = this.pointerNorm.x * 5.4;
    const py = -this.pointerNorm.y * 3.4;
    const energy = this.voidEnergy;
    for (let i = 0; i < arr.length / 3; i++) {
      const i3 = i * 3;
      const bx = v.dustBase[i3];
      const by = v.dustBase[i3 + 1];
      const bz = v.dustBase[i3 + 2];
      const a = v.dustPhase[i] + t * v.dustSpeed[i];
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      let x = bx * cos - bz * sin;
      let z = bx * sin + bz * cos;
      let y = by + Math.sin(t * 0.32 + i * 0.63) * 0.13;
      const dx = px - x;
      const dy = py - y;
      const d2 = dx * dx + dy * dy + 5.5;
      const pull = (0.26 + energy * 0.09) / (1 + d2 * 0.028);
      x += dx * pull;
      y += dy * pull;
      const d = Math.sqrt(x * x + y * y + z * z) + 0.001;
      const push = energy * 0.16 * Math.exp(-d * 0.08);
      x += (x / d) * push;
      y += (y / d) * push;
      z += (z / d) * push;
      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    attr.needsUpdate = true;
    v.dust.material.opacity = 0.42 + Math.sin(t * 1.1) * 0.06 + energy * 0.3;

    const dronePointerX = this.pointerNorm.x * 3.4;
    const dronePointerY = -this.pointerNorm.y * 2.4;
    v.drones.forEach((drone, i) => {
      drone.angle += dt * drone.speed * (1 + energy * 0.55);
      const radius = drone.radius + Math.sin(t * 0.6 + i * 1.3) * 0.26;
      const baseX = Math.cos(drone.angle) * radius;
      const baseZ = Math.sin(drone.angle) * radius * 0.86;
      const baseY = drone.y + Math.sin(t * (0.55 + i * 0.08) + drone.phase) * 0.38;
      let x = baseX;
      let z = baseZ;
      let y = baseY;
      const dx = dronePointerX - x;
      const dy = dronePointerY - y;
      const d2 = dx * dx + dy * dy + 4;
      const pull = 0.14 / (1 + d2 * 0.04);
      x += dx * pull;
      y += dy * pull;
      const push = energy * 0.3 * (0.6 + i * 0.15);
      const d = Math.sqrt(x * x + y * y + z * z) + 0.001;
      x += (x / d) * push;
      y += (y / d) * push;
      z += (z / d) * push;
      drone.group.position.set(x, y, z);
      drone.group.rotation.y = -drone.angle + Math.PI / 2;
      drone.group.rotation.x = Math.sin(t * 0.7 + i) * 0.12 + this.pointerNorm.y * 0.2;
      drone.group.rotation.z = Math.sin(t * 0.9 + i) * 0.18 - this.pointerNorm.x * 0.25;
      drone.shell.rotation.y += dt * 0.9;
      drone.ring.rotation.z += dt * (0.9 + i * 0.2);
      drone.eye.material.opacity = 0.5 + Math.sin(t * 2 + i) * 0.2 + energy * 0.25;
      drone.eye.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.18);
      drone.trail.material.opacity = 0.34 + energy * 0.18;

      const offX = x - baseX;
      const offY = y - baseY;
      const offZ = z - baseZ;
      const trail = drone.trailPoints;
      const dir = drone.speed < 0 ? -1 : 1;
      for (let k = 0; k < drone.trailCount; k++) {
        const back = k * 0.045 * dir;
        const trailAngle = drone.angle - back;
        const trailRadius = drone.radius + Math.sin(t * 0.6 + i * 1.3 - back * 1.15) * 0.26;
        const fade = 1 - k / drone.trailCount;
        trail[k * 3] = Math.cos(trailAngle) * trailRadius + offX * fade;
        trail[k * 3 + 1] = drone.y + Math.sin(t * (0.55 + i * 0.08) + drone.phase - back * 0.95) * 0.38 + offY * fade;
        trail[k * 3 + 2] = Math.sin(trailAngle) * trailRadius * 0.86 + offZ * fade;
      }
      drone.trail.geometry.attributes.position.needsUpdate = true;
    });

    v.ripples.forEach((ripple) => {
      if (ripple.userData.life < 0) return;
      ripple.userData.life += dt;
      const p = ripple.userData.life / ripple.userData.maxLife;
      if (p >= 1) {
        ripple.userData.life = -1;
        ripple.material.opacity = 0;
        ripple.scale.setScalar(0.001);
        return;
      }
      ripple.scale.setScalar(0.45 + p * 12);
      ripple.material.opacity = Math.pow(1 - p, 1.5) * 0.55;
    });

    this.voidEnergy *= 0.975;
    if (this.voidEnergy < 0.01) this.voidEnergy = 0;
  }

  animateWave(dt) {
    const surfer = this.waveMode === 'surfer';
    const speed = this.waveSpeed;
    const energy = surfer ? this.waveEnergy * 1.15 : 0.38;
    this.wavePhase += dt * (surfer ? speed * 1.65 : 0.08);
    const wt = this.reduced ? this.time * 0.2 : this.wavePhase;
    const arr = this.waveGeo.attributes.position.array;
    const cols = this.waveCols;
    const rows = this.waveRows;
    for (let i = 0; i < this.waveCount; i++) {
      const x = ((i % cols) - cols / 2) * 0.13;
      const z = (Math.floor(i / cols) - rows / 2) * 0.21;
      const y =
        Math.sin(x * 0.7 - wt * 1.5 + z * 0.3) * energy * 0.9 +
        Math.sin(x * 1.3 - wt * 2.1) * energy * 0.3 -
        1.2;
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    this.waveGeo.attributes.position.needsUpdate = true;
    this.waveMat.size += ((surfer ? 0.08 : 0.052) - this.waveMat.size) * 0.05;
    this.cameraFovTarget = surfer ? 60 : 54;

    if (this.waveMarker) {
      if (surfer) {
        const x = Math.sin(this.time * 0.6) * 5;
        const z = 0.2;
        const y =
          Math.sin(x * 0.7 - wt * 1.5 + z * 0.3) * energy * 0.9 +
          Math.sin(x * 1.3 - wt * 2.1) * energy * 0.3 -
          1.2;
        this.waveMarker.position.set(x, y + 0.45, z);
        this.waveMarker.rotation.z = -Math.cos(x * 0.7 - wt * 1.5) * 0.55;
        this.waveMarker.rotation.x = 0;
      } else {
        this.waveMarker.position.set(-7.2, -0.75 + Math.sin(this.time * 2) * 0.05, 0.2);
        this.waveMarker.rotation.z = 0;
        this.waveMarker.rotation.x = 0.2;
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Interaction                                                        */
  /* ------------------------------------------------------------------ */

  bindEvents() {
    this.onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.layoutEnvironment(this.currentEnv);
    };
    window.addEventListener('resize', this.onResize);

    this.onPointerMove = (e) => {
      this.pointerNorm.x = e.clientX / window.innerWidth - 0.5;
      this.pointerNorm.y = e.clientY / window.innerHeight - 0.5;
      if (this.drag.active) {
        const dx = e.clientX - this.drag.lastX;
        const dy = e.clientY - this.drag.lastY;
        this.drag.lastX = e.clientX;
        this.drag.lastY = e.clientY;
        if (Math.abs(dx) + Math.abs(dy) > 2) this.drag.moved = true;
        this.world.rotation.y += dx * 0.0045;
        this.world.rotation.x = clamp(this.world.rotation.x + dy * 0.0028, -0.55, 0.55);
      }
    };
    this.onPointerDown = (e) => {
      if (e.target !== this.canvas) return;
      this.drag.active = true;
      this.drag.moved = false;
      this.drag.lastX = e.clientX;
      this.drag.lastY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
      if (this.currentEnv === 'void') {
        this.voidPulse();
        this.voidHolding = true;
        this.voidNextPulse = this.time + 0.42;
      }
    };
    this.onPointerUp = (e) => {
      if (!this.drag.active) return;
      this.drag.active = false;
      if (this.currentEnv === 'void') {
        this.voidHolding = false;
        this.voidNextPulse = this.time + 3.8;
      }
      if (this.currentEnv === 'neural' && !this.drag.moved) {
        this.neuralBurst(e.clientX, e.clientY);
      }
      if (this.drag.moved) return;
      if (e.target !== this.canvas) return;
      this.pick(e.clientX, e.clientY);
    };
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
  }

  pick(clientX, clientY) {
    this.pointer.set(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    const visibleInTree = (obj) => {
      let node = obj;
      while (node) {
        if (!node.visible) return false;
        node = node.parent;
      }
      return true;
    };
    const hit = hits.find((h) => visibleInTree(h.object));
    if (!hit) return;
    const data = hit.object.userData;
    if (data.type === 'node') {
      window.dispatchEvent(new CustomEvent('scene:node', { detail: { index: data.index } }));
    } else if (data.type === 'planet') {
      window.dispatchEvent(new CustomEvent('scene:planet', { detail: { index: data.index } }));
    } else if (data.type === 'robot') {
      window.dispatchEvent(new CustomEvent('scene:robot', { detail: { index: data.index } }));
    } else if (data.type === 'core') {
      this.poke();
      window.dispatchEvent(new CustomEvent('scene:core'));
    }
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    this.renderer.dispose();
  }
}
