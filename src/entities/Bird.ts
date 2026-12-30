import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { BirdType } from '../core/types';
import { BIRD_SPECS } from '../physics/materials';
import type { AssetManager } from '../assets/AssetManager';

export function createBirdVisual(type: BirdType, assets: AssetManager, radiusOverride?: number): THREE.Group {
  const spec = BIRD_SPECS[type];
  const radius = radiusOverride ?? spec.radius;
  const custom = assets.getCachedClone(`bird_${type}`, radius * 2.1);
  if (custom) return custom;

  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: 0.45,
    metalness: 0.05,
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35 });

  // Distinctive silhouette per bird type
  if (type === 'yellow') {
    const body = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.15, radius * 2.1, 10), bodyMat);
    body.castShadow = true;
    group.add(body);
  } else if (type === 'white') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 16), bodyMat);
    body.scale.set(0.95, 1.18, 0.95);
    body.castShadow = true;
    group.add(body);
  } else {
    const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 16), bodyMat);
    body.castShadow = true;
    group.add(body);
  }

  // Belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.72, 12, 10), bellyMat);
  belly.position.set(0, -radius * 0.24, -radius * 0.38);
  group.add(belly);

  // Expressive eyes facing forward (-Z downrange)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.22, 10, 10), whiteMat);
    eye.position.set(side * radius * 0.28, radius * 0.16, -radius * 0.78);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.1, 8, 8), darkMat);
    pupil.position.set(side * radius * 0.27, radius * 0.16, -radius * 0.96);

    // Fierce angled eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.42, radius * 0.1, radius * 0.12), darkMat);
    brow.position.set(side * radius * 0.26, radius * 0.36, -radius * 0.85);
    brow.rotation.z = side * 0.32;
    group.add(eye, pupil, brow);
  }

  // Beak pointing downrange (-Z)
  const beak = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.24, radius * 0.52, 6), beakMat);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, -radius * 0.04, -radius * 1.05);
  group.add(beak);

  // Signature head crest / fuse
  if (type === 'black') {
    const fuse = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.07, radius * 0.09, radius * 0.55, 8),
      darkMat,
    );
    fuse.position.set(0, radius * 1.1, 0);
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.14, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    );
    spark.position.set(0, radius * 1.4, 0);
    group.add(fuse, spark);
  } else {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.16, radius * 0.46, 6), bodyMat);
    tuft.position.set(0, radius * 1.02, radius * 0.06);
    tuft.rotation.x = 0.28;
    group.add(tuft);
  }

  // Soft stylized tail plume (+Z back side, looks clean from behind-the-fork camera)
  const tailMat = new THREE.MeshStandardMaterial({
    color: type === 'white' ? 0xd97706 : type === 'black' ? 0x374151 : spec.color,
    roughness: 0.55,
  });
  for (const [ox, ry] of [
    [-0.14, -0.35],
    [0, 0],
    [0.14, 0.35],
  ] as const) {
    const feather = new THREE.Mesh(new THREE.CapsuleGeometry(radius * 0.075, radius * 0.24, 4, 8), tailMat);
    feather.rotation.x = Math.PI / 2 - 0.25;
    feather.rotation.y = ry;
    feather.position.set(ox * radius, radius * 0.06, radius * 0.96);
    group.add(feather);
  }

  return group;
}

export function createEggVisual(): THREE.Group {
  const group = new THREE.Group();
  const eggMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    roughness: 0.35,
    metalness: 0.05,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), eggMat);
  body.scale.set(0.9, 1.25, 0.9);
  body.castShadow = true;

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 16), bandMat);
  band.rotation.x = Math.PI / 2;
  group.add(body, band);
  return group;
}

export interface ActiveBird {
  id: string;
  type: BirdType;
  mesh: THREE.Group;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  hasCollided: boolean;
  powerUsed: boolean;
  age: number;
  postImpactAge: number;
  isPrimary: boolean;
  isEgg?: boolean;
  /** Auto-detonate countdown for Black Boomer after impact */
  fuseTimer?: number;
  puffAccumulator: number;
}
