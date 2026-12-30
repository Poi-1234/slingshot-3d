import * as THREE from 'three';
import type { BiomeTheme } from '../core/types';

interface BiomePalette {
  skyTop: number;
  skyHorizon: number;
  fog: number;
  hemiSky: number;
  hemiGround: number;
  sunColor: number;
  sunIntensity: number;
  topColor: number;
  dirtColor: number;
  rockColor: number;
  padColor: number;
  treePrimary: number;
  treeSecondary: number;
  cloudColor: number;
  particleColor: number;
  particleVelY: number;
  isVolcano?: boolean;
}

const BIOME_PALETTES: Record<BiomeTheme, BiomePalette> = {
  meadow: {
    skyTop: 0x2b8be3,
    skyHorizon: 0xbbe6ff,
    fog: 0xaadfff,
    hemiSky: 0xdff5ff,
    hemiGround: 0x4d7c41,
    sunColor: 0xfff5dc,
    sunIntensity: 1.55,
    topColor: 0x5cb85c,
    dirtColor: 0x8b5a3c,
    rockColor: 0x6b7280,
    padColor: 0xc2b280,
    treePrimary: 0x3b9a43,
    treeSecondary: 0x2f7d36,
    cloudColor: 0xffffff,
    particleColor: 0xfef9c3,
    particleVelY: 0.35,
  },
  desert: {
    skyTop: 0xd97736,
    skyHorizon: 0xfde2b8,
    fog: 0xfad7ad,
    hemiSky: 0xfff1d6,
    hemiGround: 0xb45309,
    sunColor: 0xffe4b5,
    sunIntensity: 1.72,
    topColor: 0xe6b86a,
    dirtColor: 0xb86b35,
    rockColor: 0x9a4c2a,
    padColor: 0xd6c39c,
    treePrimary: 0x4d8b55,
    treeSecondary: 0x3f7847,
    cloudColor: 0xfff5e4,
    particleColor: 0xfde68a,
    particleVelY: 0.15,
  },
  frost: {
    skyTop: 0x3b6db5,
    skyHorizon: 0xdbeeff,
    fog: 0xc6dff8,
    hemiSky: 0xe8f4ff,
    hemiGround: 0x64748b,
    sunColor: 0xe0f2fe,
    sunIntensity: 1.48,
    topColor: 0xe2f1fb,
    dirtColor: 0x94a3b8,
    rockColor: 0x475569,
    padColor: 0xbcd4e6,
    treePrimary: 0x3b7a8c,
    treeSecondary: 0xdbeafe,
    cloudColor: 0xf0f9ff,
    particleColor: 0xffffff,
    particleVelY: -1.8,
  },
  volcano: {
    skyTop: 0x1c0b1e,
    skyHorizon: 0x7c2d12,
    fog: 0x5c2228,
    hemiSky: 0xfca5a5,
    hemiGround: 0x450a0a,
    sunColor: 0xfb923c,
    sunIntensity: 1.68,
    topColor: 0x3f3f46,
    dirtColor: 0x27272a,
    rockColor: 0x18181b,
    padColor: 0x52525b,
    treePrimary: 0x7f1d1d,
    treeSecondary: 0xf97316,
    cloudColor: 0x715a66,
    particleColor: 0xfb923c,
    particleVelY: 2.1,
    isVolcano: true,
  },
};

export class Environment {
  public readonly group = new THREE.Group();
  private readonly scene: THREE.Scene;
  private readonly clouds: Array<{ mesh: THREE.Group; speed: number; wrapX: number }> = [];

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private topMat!: THREE.MeshStandardMaterial;
  private dirtMat!: THREE.MeshStandardMaterial;
  private rockMat!: THREE.MeshStandardMaterial;
  private padMat!: THREE.MeshStandardMaterial;
  private leafMat1!: THREE.MeshStandardMaterial;
  private leafMat2!: THREE.MeshStandardMaterial;
  private cloudMat!: THREE.MeshStandardMaterial;
  private skyMat!: THREE.ShaderMaterial;
  private lavaGroup = new THREE.Group();

  // Ambient biome particles (pollen, desert motes, snow, volcano embers)
  private ambientPoints!: THREE.Points;
  private ambientMat!: THREE.PointsMaterial;
  private ambientPositions!: Float32Array;
  private ambientVelY = 0.35;
  private elapsed = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.setupSkyDome();
    this.setupLighting(scene);
    this.buildFloatingIsland();
    this.buildSlingshotDeck();
    this.buildDecorations();
    this.buildClouds();
    this.buildLavaAccents();
    this.buildAmbientParticles();

    scene.add(this.group);
    this.applyBiome('meadow');
  }

  private setupSkyDome(): void {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x2b8be3) },
        uHorizonColor: { value: new THREE.Color(0xbbe6ff) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y * 1.45 + 0.12, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.72));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 16), this.skyMat);
    this.group.add(dome);
  }

  private setupLighting(scene: THREE.Scene): void {
    this.hemiLight = new THREE.HemisphereLight(0xdff5ff, 0x4d7c41, 0.85);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5dc, 1.55);
    this.sunLight.position.set(22, 34, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 95;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    scene.add(this.sunLight);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rim.position.set(-20, 14, -26);
    scene.add(rim);
  }

  private buildFloatingIsland(): void {
    this.topMat = new THREE.MeshStandardMaterial({ color: 0x5cb85c, roughness: 0.9 });
    this.dirtMat = new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.95 });
    this.rockMat = new THREE.MeshStandardMaterial({
      color: 0x6b7280,
      roughness: 0.95,
      flatShading: true,
    });
    this.padMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.92 });

    const grass = new THREE.Mesh(new THREE.BoxGeometry(40, 1.6, 46), this.topMat);
    grass.position.set(0, -0.8, -1);
    grass.receiveShadow = true;
    this.group.add(grass);

    const dirt = new THREE.Mesh(new THREE.BoxGeometry(39.4, 2.2, 45.4), this.dirtMat);
    dirt.position.set(0, -2.5, -1);
    this.group.add(dirt);

    const rock = new THREE.Mesh(new THREE.ConeGeometry(27, 15, 7), this.rockMat);
    rock.rotation.x = Math.PI;
    rock.rotation.y = 0.4;
    rock.position.set(0, -10.8, -1);
    this.group.add(rock);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.14, 15.0), this.padMat);
    pad.position.set(0, 0.01, -11.0);
    pad.receiveShadow = true;
    this.group.add(pad);

    const distantSpecs = [
      { pos: [-34, -3, -24], scale: 0.45 },
      { pos: [36, 1, -30], scale: 0.52 },
      { pos: [-28, -5, 16], scale: 0.35 },
    ] as const;

    for (const spec of distantSpecs) {
      const mini = new THREE.Group();
      const top = new THREE.Mesh(new THREE.CylinderGeometry(7, 6.5, 1.4, 7), this.topMat);
      const bottom = new THREE.Mesh(new THREE.ConeGeometry(6.5, 7.5, 7), this.rockMat);
      bottom.rotation.x = Math.PI;
      bottom.position.y = -4.2;
      mini.add(top, bottom);
      mini.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      mini.scale.setScalar(spec.scale);
      this.group.add(mini);
    }
  }

  private buildSlingshotDeck(): void {
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xa46b39, roughness: 0.85 });
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.22, 12), deckMat);
    deck.position.set(0, 0.06, 14);
    deck.receiveShadow = true;
    deck.castShadow = true;
    this.group.add(deck);
  }

  private buildDecorations(): void {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.9 });
    this.leafMat1 = new THREE.MeshStandardMaterial({ color: 0x3b9a43, roughness: 0.85, flatShading: true });
    this.leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2f7d36, roughness: 0.85, flatShading: true });

    const treePositions: Array<[number, number, number]> = [
      [-15.5, 0, -18],
      [-13.5, 0, -4],
      [-16.2, 0, 9],
      [15.5, 0, -17],
      [14.2, 0, -2],
      [16.0, 0, 10],
      [-9.5, 0, -20.5],
      [10.2, 0, -20.2],
    ];

    treePositions.forEach(([x, y, z], i) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6), trunkMat);
      trunk.position.y = 1.1;
      trunk.castShadow = true;

      const crown1 = new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 2.8, 7),
        i % 2 === 0 ? this.leafMat1 : this.leafMat2,
      );
      crown1.position.y = 3.0;
      crown1.castShadow = true;

      const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.1, 7), this.leafMat1);
      crown2.position.y = 4.4;
      crown2.castShadow = true;

      tree.add(trunk, crown1, crown2);
      tree.position.set(x, y, z);
      tree.scale.setScalar(0.85 + (i % 3) * 0.18);
      this.group.add(tree);
    });

    const postMat = new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.9 });
    for (const side of [-11.5, 11.5]) {
      for (let z = 12; z >= -18; z -= 6) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.28), postMat);
        post.position.set(side, 0.52, z);
        post.castShadow = true;
        this.group.add(post);
      }
    }
  }

  private buildLavaAccents(): void {
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const strips: Array<[number, number, number, number, number]> = [
      [-11.5, 0.04, -12, 1.2, 12],
      [11.5, 0.04, -12, 1.2, 12],
      [0, 0.04, -19.5, 20, 1.1],
    ];
    for (const [x, y, z, w, d] of strips) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), lavaMat);
      m.position.set(x, y, z);
      this.lavaGroup.add(m);
    }
    this.lavaGroup.visible = false;
    this.group.add(this.lavaGroup);
  }

  private buildClouds(): void {
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      flatShading: true,
    });

    const cloudConfigs = [
      { x: -24, y: 15, z: -28, s: 1.4, speed: 0.45 },
      { x: 18, y: 18, z: -36, s: 1.7, speed: 0.35 },
      { x: -8, y: 21, z: -42, s: 1.5, speed: 0.28 },
      { x: 32, y: 14, z: -12, s: 1.15, speed: 0.5 },
      { x: -34, y: 12, z: 4, s: 1.25, speed: 0.4 },
    ];

    for (const cfg of cloudConfigs) {
      const cloud = new THREE.Group();
      const puffs: Array<[number, number, number, number]> = [
        [0, 0, 0, 2.2],
        [-2.0, -0.35, 0.2, 1.6],
        [2.1, -0.25, -0.2, 1.7],
        [0.6, 0.7, -0.3, 1.45],
      ];
      for (const [px, py, pz, r] of puffs) {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), this.cloudMat);
        puff.position.set(px, py, pz);
        cloud.add(puff);
      }
      cloud.position.set(cfg.x, cfg.y, cfg.z);
      cloud.scale.setScalar(cfg.s);
      this.group.add(cloud);
      this.clouds.push({ mesh: cloud, speed: cfg.speed, wrapX: 55 });
    }
  }

  private buildAmbientParticles(): void {
    const count = 140;
    this.ambientPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.ambientPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.ambientPositions[i * 3 + 1] = 0.5 + Math.random() * 18;
      this.ambientPositions[i * 3 + 2] = -24 + Math.random() * 42;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.ambientPositions, 3));
    this.ambientMat = new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 0.26,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.ambientPoints = new THREE.Points(geo, this.ambientMat);
    this.group.add(this.ambientPoints);
  }

  public applyBiome(biome: BiomeTheme): void {
    const p = BIOME_PALETTES[biome];
    this.skyMat.uniforms.uTopColor.value.setHex(p.skyTop);
    this.skyMat.uniforms.uHorizonColor.value.setHex(p.skyHorizon);
    this.scene.fog = new THREE.Fog(p.fog, 48, 130);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;

    this.topMat.color.setHex(p.topColor);
    this.dirtMat.color.setHex(p.dirtColor);
    this.rockMat.color.setHex(p.rockColor);
    this.padMat.color.setHex(p.padColor);
    this.leafMat1.color.setHex(p.treePrimary);
    this.leafMat2.color.setHex(p.treeSecondary);
    this.cloudMat.color.setHex(p.cloudColor);
    this.ambientMat.color.setHex(p.particleColor);
    this.ambientVelY = p.particleVelY;
    this.lavaGroup.visible = Boolean(p.isVolcano);
  }

  public update(dt: number): void {
    this.elapsed += dt;
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > c.wrapX) {
        c.mesh.position.x = -c.wrapX;
      }
    }

    const posAttr = this.ambientPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const count = this.ambientPositions.length / 3;
    for (let i = 0; i < count; i++) {
      let x = this.ambientPositions[i * 3] + Math.sin(this.elapsed * 0.7 + i) * 0.35 * dt;
      let y = this.ambientPositions[i * 3 + 1] + this.ambientVelY * dt;
      if (y > 19) y = 0.6;
      if (y < 0.3) y = 18.5;
      if (x > 22) x = -22;
      if (x < -22) x = 22;
      this.ambientPositions[i * 3] = x;
      this.ambientPositions[i * 3 + 1] = y;
    }
    posAttr.needsUpdate = true;
  }
}
