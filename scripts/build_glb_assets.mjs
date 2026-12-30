import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const OUT_DIR = path.resolve(process.cwd(), 'public', 'models');
fs.mkdirSync(OUT_DIR, { recursive: true });

/**
 * Self-contained Node.js binary glTF 2.0 (.glb) writer for Three.js Groups.
 * Bakes transforms cleanly and writes indexed PBR meshes (metallicRoughness)
 * so every asset loads natively in THREE.GLTFLoader with zero external tools.
 */
function exportGroupToGlb(root) {
  root.updateMatrixWorld(true);

  const buffers = [];
  const bufferViews = [];
  const accessors = [];
  const materials = [];
  const materialIndexMap = new Map();
  const nodes = [];
  const meshes = [];
  const rootChildren = [];

  let byteOffset = 0;

  function align4(buf) {
    const pad = (4 - (buf.byteLength % 4)) % 4;
    if (pad === 0) return buf;
    return Buffer.concat([buf, Buffer.alloc(pad)]);
  }

  function pushBufferView(rawBuf, target) {
    const aligned = align4(rawBuf);
    const viewIndex = bufferViews.length;
    const bv = {
      buffer: 0,
      byteOffset,
      byteLength: rawBuf.byteLength,
    };
    if (target) bv.target = target;
    bufferViews.push(bv);
    buffers.push(aligned);
    byteOffset += aligned.byteLength;
    return viewIndex;
  }

  function getMaterialIndex(threeMat) {
    const key = [
      threeMat.color ? threeMat.color.getHexString() : 'ffffff',
      (threeMat.roughness ?? 0.6).toFixed(2),
      (threeMat.metalness ?? 0.05).toFixed(2),
      threeMat.emissive ? threeMat.emissive.getHexString() : '000000',
      (threeMat.emissiveIntensity ?? 0).toFixed(2),
    ].join('|');

    if (materialIndexMap.has(key)) return materialIndexMap.get(key);
    const idx = materials.length;
    const c = threeMat.color ?? new THREE.Color(0xffffff);
    const em = threeMat.emissive ?? new THREE.Color(0x000000);
    const emInt = threeMat.emissiveIntensity ?? 0;

    const gltfMat = {
      pbrMetallicRoughness: {
        baseColorFactor: [c.r, c.g, c.b, threeMat.opacity ?? 1.0],
        metallicFactor: threeMat.metalness ?? 0.05,
        roughnessFactor: threeMat.roughness ?? 0.6,
      },
    };
    if (emInt > 0) {
      gltfMat.emissiveFactor = [em.r * emInt, em.g * emInt, em.b * emInt];
    }
    materials.push(gltfMat);
    materialIndexMap.set(key, idx);
    return idx;
  }

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const geom = obj.geometry.clone();
    geom.applyMatrix4(obj.matrixWorld);
    if (!geom.getAttribute('normal')) {
      geom.computeVertexNormals();
    }

    const posAttr = geom.getAttribute('position');
    const normAttr = geom.getAttribute('normal');
    const posArr = new Float32Array(posAttr.count * 3);
    const normArr = new Float32Array(normAttr.count * 3);

    const minPos = [Infinity, Infinity, Infinity];
    const maxPos = [-Infinity, -Infinity, -Infinity];

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      posArr[i * 3] = x;
      posArr[i * 3 + 1] = y;
      posArr[i * 3 + 2] = z;
      if (x < minPos[0]) minPos[0] = x;
      if (y < minPos[1]) minPos[1] = y;
      if (z < minPos[2]) minPos[2] = z;
      if (x > maxPos[0]) maxPos[0] = x;
      if (y > maxPos[1]) maxPos[1] = y;
      if (z > maxPos[2]) maxPos[2] = z;

      normArr[i * 3] = normAttr.getX(i);
      normArr[i * 3 + 1] = normAttr.getY(i);
      normArr[i * 3 + 2] = normAttr.getZ(i);
    }

    const posView = pushBufferView(Buffer.from(posArr.buffer), 34962);
    const posAcc = accessors.length;
    accessors.push({
      bufferView: posView,
      componentType: 5126,
      count: posAttr.count,
      type: 'VEC3',
      min: minPos,
      max: maxPos,
    });

    const normView = pushBufferView(Buffer.from(normArr.buffer), 34962);
    const normAcc = accessors.length;
    accessors.push({
      bufferView: normView,
      componentType: 5126,
      count: normAttr.count,
      type: 'VEC3',
    });

    const primitive = {
      attributes: {
        POSITION: posAcc,
        NORMAL: normAcc,
      },
      material: getMaterialIndex(obj.material),
    };

    const idxAttr = geom.getIndex();
    if (idxAttr) {
      const idxArr = new Uint32Array(idxAttr.count);
      for (let i = 0; i < idxAttr.count; i++) idxArr[i] = idxAttr.getX(i);
      const idxView = pushBufferView(Buffer.from(idxArr.buffer), 34963);
      const idxAcc = accessors.length;
      accessors.push({
        bufferView: idxView,
        componentType: 5125,
        count: idxAttr.count,
        type: 'SCALAR',
      });
      primitive.indices = idxAcc;
    }

    const meshIdx = meshes.length;
    meshes.push({ primitives: [primitive] });
    const nodeIdx = nodes.length;
    nodes.push({ mesh: meshIdx });
    rootChildren.push(nodeIdx);
    geom.dispose();
  });

  const binChunk = Buffer.concat(buffers);
  const gltf = {
    asset: { version: '2.0', generator: 'Slingshot3D-GLB-Builder' },
    scene: 0,
    scenes: [{ nodes: rootChildren }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binChunk.byteLength }],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonBuf.byteLength % 4)) % 4;
  if (jsonPad > 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);

  const totalLength = 12 + 8 + jsonBuf.byteLength + 8 + binChunk.byteLength;
  const header = Buffer.alloc(12);
  header.write('glTF', 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.byteLength, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // JSON

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binChunk.byteLength, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // BIN

  return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binChunk]);
}

function mat(color, roughness = 0.5, metalness = 0.05, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
}

function buildSculptedBird(type) {
  const g = new THREE.Group();
  const palette = {
    red: { body: 0xe11d48, wing: 0xbe123c, belly: 0xfef3c7, beak: 0xf59e0b, brow: 0x451a03 },
    yellow: { body: 0xfacc15, wing: 0xeab308, belly: 0xfef9c3, beak: 0xf97316, brow: 0x713f12 },
    blue: { body: 0x38bdf8, wing: 0x0284c7, belly: 0xe0f2fe, beak: 0xfacc15, brow: 0x0c4a6e },
    black: { body: 0x27272a, wing: 0x18181b, belly: 0x52525b, beak: 0xf97316, brow: 0x3f3f46 },
    white: { body: 0xf8fafc, wing: 0xe2e8f0, belly: 0xfffbeb, beak: 0xf59e0b, brow: 0x78350f },
    purple: { body: 0x7c3aed, wing: 0x5b21b6, belly: 0xddd6fe, beak: 0x475569, brow: 0x38bdf8 },
  }[type];

  const bodyMat = mat(palette.body, 0.42, 0.04);
  const wingMat = mat(palette.wing, 0.48, 0.04);
  const bellyMat = mat(palette.belly, 0.68, 0.0);
  const beakMat = mat(palette.beak, 0.35, 0.06);
  const browMat = mat(palette.brow, 0.45, 0.05);
  const whiteMat = mat(0xffffff, 0.2, 0.02);
  const pupilMat = mat(0x0f172a, 0.2, 0.1);
  const footMat = mat(type === 'black' || type === 'purple' ? 0x52525b : 0xea580c, 0.55);

  const r = 0.5;
  if (type === 'yellow') {
    const body = new THREE.Mesh(new THREE.ConeGeometry(r * 1.12, r * 2.05, 16), bodyMat);
    body.position.y = 0.05;
    g.add(body);
  } else if (type === 'white') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), bodyMat);
    body.scale.set(0.96, 1.2, 0.96);
    g.add(body);
  } else {
    const body = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), bodyMat);
    body.scale.set(1.04, 0.98, 1.02);
    g.add(body);
  }

  // Sculpted belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(r * 0.72, 16, 12), bellyMat);
  belly.position.set(0, -r * 0.22, -r * 0.38);
  belly.scale.set(0.9, 0.85, 0.7);
  g.add(belly);

  // Sculpted side wings (chunky toy-diorama silhouette!)
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 12, 10), wingMat);
    wing.scale.set(0.45, 0.85, 1.15);
    wing.position.set(side * r * 0.94, -r * 0.05, r * 0.06);
    wing.rotation.z = side * 0.22;
    wing.rotation.y = side * -0.18;
    g.add(wing);

    // Cute tucked feet
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.08, r * 0.16, 4, 6), footMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(side * r * 0.26, -r * 0.92, -r * 0.05);
    g.add(foot);
  }

  // Expressive eyes facing forward (-Z)
  for (const side of [-1, 1]) {
    const eyeMat = type === 'purple' ? mat(0x7dd3fc, 0.2, 0.1, 0x38bdf8, 0.6) : whiteMat;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 12, 10), eyeMat);
    eye.position.set(side * r * 0.27, r * 0.16, -r * 0.76);
    g.add(eye);

    if (type !== 'purple') {
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 10, 8), pupilMat);
      pupil.position.set(side * r * 0.26, r * 0.16, -r * 0.94);
      g.add(pupil);
    }

    const brow = new THREE.Mesh(new THREE.BoxGeometry(r * 0.44, r * 0.12, r * 0.14), browMat);
    brow.position.set(side * r * 0.26, r * 0.36, -r * 0.82);
    brow.rotation.z = type === 'blue' || type === 'white' ? side * -0.12 : side * 0.34;
    g.add(brow);
  }

  // Two-piece sculpted beak
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(r * 0.24, r * 0.56, 8), beakMat);
  upperBeak.rotation.x = -Math.PI / 2;
  upperBeak.position.set(0, 0.0, -r * 1.06);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(r * 0.16, r * 0.34, 8), beakMat);
  lowerBeak.rotation.x = -Math.PI / 2 + 0.18;
  lowerBeak.position.set(0, -r * 0.14, -r * 0.96);
  g.add(upperBeak, lowerBeak);

  // Signature head crest or bomb fuse
  if (type === 'black') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.28, r * 0.16, 12), mat(0x3f3f46, 0.4, 0.4));
    cap.position.y = r * 0.98;
    const fuse = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.06, r * 0.34, 4, 8), mat(0xa16207, 0.85));
    fuse.position.set(0, r * 1.24, 0.06);
    fuse.rotation.x = 0.28;
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.15, 0), mat(0xfbbf24, 0.2, 0.0, 0xf97316, 0.9));
    spark.position.set(0, r * 1.48, 0.14);
    g.add(cap, fuse, spark);
  } else {
    const crest1 = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.09, r * 0.32, 4, 8), type === 'purple' ? mat(0x38bdf8, 0.3, 0.1, 0x38bdf8, 0.4) : bodyMat);
    crest1.position.set(0, r * 1.04, 0.04);
    crest1.rotation.x = 0.28;
    const crest2 = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.07, r * 0.22, 4, 8), wingMat);
    crest2.position.set(0.08, r * 0.96, 0.16);
    crest2.rotation.x = 0.52;
    g.add(crest1, crest2);
  }

  // Soft sculpted tail plume (+Z back side)
  for (const [ox, ry] of [[-0.14, -0.35], [0, 0], [0.14, 0.35]]) {
    const plume = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.075, r * 0.24, 4, 8), wingMat);
    plume.rotation.x = Math.PI / 2 - 0.24;
    plume.rotation.y = ry;
    plume.position.set(ox * r, r * 0.06, r * 0.96);
    g.add(plume);
  }

  return g;
}

function buildSculptedPig(tier) {
  const g = new THREE.Group();
  const r = 0.5;
  const skinColor = tier === 'king' ? 0x4ead38 : tier === 'helmet' ? 0x58b842 : 0x65c94d;
  const bodyMat = mat(skinColor, 0.45, 0.03);
  const snoutMat = mat(0x86efac, 0.48, 0.02);
  const darkGreen = mat(0x14532d, 0.7);
  const whiteMat = mat(0xffffff, 0.2);
  const pupilMat = mat(0x111827, 0.2);

  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), bodyMat);
  body.scale.set(1.06, 0.96, 1.0);
  g.add(body);

  // Sculpted snout facing +Z (looking toward slingshot!)
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.4, r * 0.26, 16), snoutMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -r * 0.04, r * 0.88);
  g.add(snout);

  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(r * 0.085, 10, 8), darkGreen);
    nostril.position.set(side * r * 0.13, -r * 0.04, r * 1.01);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 12, 10), whiteMat);
    eye.position.set(side * r * 0.44, r * 0.18, r * 0.72);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.09, 10, 8), pupilMat);
    pupil.position.set(side * r * 0.45, r * 0.18, r * 0.89);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 10, 8), bodyMat);
    ear.position.set(side * r * 0.64, r * 0.66, r * 0.05);
    ear.scale.set(1.0, 0.85, 0.55);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.14, r * 0.2, 8), darkGreen);
    foot.position.set(side * r * 0.38, -r * 0.9, r * 0.18);

    g.add(nostril, eye, pupil, ear, foot);
  }

  // Curly tail on back (-Z)
  const tail = new THREE.Mesh(new THREE.TorusGeometry(r * 0.13, r * 0.045, 8, 12), bodyMat);
  tail.position.set(0, -r * 0.05, -r * 1.02);
  g.add(tail);

  if (tier === 'helmet') {
    const steelMat = mat(0x64748b, 0.35, 0.65);
    const strapMat = mat(0x78350f, 0.8);
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.09, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      steelMat,
    );
    helmet.position.y = r * 0.08;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, r * 0.06, 8, 22), steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = r * 0.08;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, r * 0.05, 6, 18, Math.PI), strapMat);
    strap.rotation.z = Math.PI;
    strap.position.set(0, -r * 0.08, r * 0.18);
    g.add(helmet, rim, strap);
  } else if (tier === 'king') {
    const goldMat = mat(0xfacc15, 0.22, 0.82);
    const rubyMat = mat(0xef4444, 0.2, 0.3, 0xdc2626, 0.3);
    const sapphireMat = mat(0x38bdf8, 0.2, 0.3, 0x0284c7, 0.3);
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.44, r * 0.36, 14), goldMat);
    crownBase.position.y = r * 1.0;
    g.add(crownBase);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const prong = new THREE.Mesh(new THREE.ConeGeometry(r * 0.12, r * 0.32, 6), goldMat);
      prong.position.set(Math.sin(a) * r * 0.45, r * 1.28, Math.cos(a) * r * 0.45);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(r * 0.07, 8, 8), goldMat);
      orb.position.set(Math.sin(a) * r * 0.45, r * 1.44, Math.cos(a) * r * 0.45);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.09, 0), i % 2 === 0 ? rubyMat : sapphireMat);
      gem.position.set(Math.sin(a) * r * 0.52, r * 1.02, Math.cos(a) * r * 0.52);
      g.add(prong, orb, gem);
    }
  }

  return g;
}

function buildSculptedSlingshot() {
  const g = new THREE.Group();
  const woodMat = mat(0x7c4a26, 0.82, 0.03);
  const darkWood = mat(0x5c3418, 0.88, 0.02);
  const leatherMat = mat(0xb47b47, 0.86, 0.04);
  const bandCollarMat = mat(0x3f2314, 0.65, 0.1);

  // Carved tapered wooden handle
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.9, 14), woodMat);
  stem.position.y = 0.95;
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.22, 14), darkWood);
  pommel.position.y = 0.11;
  g.add(stem, pommel);

  // Leather spiral wrap bands around grip
  for (let i = 0; i < 4; i++) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.045, 8, 16), leatherMat);
    wrap.rotation.x = Math.PI / 2 + 0.12;
    wrap.position.y = 0.65 + i * 0.18;
    g.add(wrap);
  }

  // Sculpted curved U/Y fork arms
  const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.12, 8, 14), woodMat);
  saddle.rotation.z = Math.PI / 2;
  saddle.position.y = 1.92;
  g.add(saddle);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.38, 12), woodMat);
    arm.position.set(side * 0.72, 2.62, 0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.28, 12), bandCollarMat);
    collar.position.set(side * 0.72, 3.16, 0);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 12), darkWood);
    tip.position.set(side * 0.72, 3.36, 0);
    g.add(arm, collar, tip);
  }

  return g;
}

function buildSculptedBoulder() {
  const g = new THREE.Group();
  const rockMain = mat(0x64748b, 0.92, 0.08);
  const rockDark = mat(0x475569, 0.95, 0.06);
  const mossMat = mat(0x4d7c0f, 0.88, 0.02);

  const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 1), rockMain);
  g.add(core);

  // Sculpted rock ridges & moss patches
  const chunks = [
    [0.24, 0.22, 0.18, 0.22, rockDark],
    [-0.26, -0.15, 0.22, 0.24, rockDark],
    [0.12, -0.28, -0.2, 0.22, rockDark],
    [-0.18, 0.34, -0.12, 0.16, mossMat],
    [0.22, 0.3, -0.2, 0.13, mossMat],
  ];
  for (const [x, y, z, r, m] of chunks) {
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), m);
    c.position.set(x, y, z);
    g.add(c);
  }
  return g;
}

const specs = [
  ['slingshot_fork', buildSculptedSlingshot()],
  ['bird_red', buildSculptedBird('red')],
  ['bird_yellow', buildSculptedBird('yellow')],
  ['bird_blue', buildSculptedBird('blue')],
  ['bird_black', buildSculptedBird('black')],
  ['bird_white', buildSculptedBird('white')],
  ['bird_purple', buildSculptedBird('purple')],
  ['pig_grunt', buildSculptedPig('grunt')],
  ['pig_helmet', buildSculptedPig('helmet')],
  ['pig_king', buildSculptedPig('king')],
  ['prop_boulder', buildSculptedBoulder()],
];

const manifestModels = [];
for (const [name, group] of specs) {
  const glb = exportGroupToGlb(group);
  fs.writeFileSync(path.join(OUT_DIR, `${name}.glb`), glb);
  manifestModels.push(name);
}

fs.writeFileSync(
  path.join(OUT_DIR, 'manifest.json'),
  JSON.stringify({ models: manifestModels }, null, 2) + '\n',
);
console.log(`Built ${manifestModels.length} sculpted binary .glb models in public/models/`);
