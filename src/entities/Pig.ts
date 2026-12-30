import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { PigTier } from '../core/types';
import { PIG_SPECS } from '../physics/materials';
import type { AssetManager } from '../assets/AssetManager';

export interface ActivePig {
  id: string;
  tier: PigTier;
  hp: number;
  maxHp: number;
  alive: boolean;
  damaged: boolean;
  mesh: THREE.Group;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  bodyMat: THREE.MeshStandardMaterial;
  dizzyGroup: THREE.Group;
  wobblePhase: number;
}

export function createPigVisual(
  tier: PigTier,
  assets: AssetManager,
): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  dizzyGroup: THREE.Group;
} {
  const spec = PIG_SPECS[tier];
  const r = spec.radius;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: 0.48,
    metalness: 0.04,
  });

  const group = new THREE.Group();
  const custom = assets.getCachedClone(`pig_${tier}`, r * 2.1);

  if (custom) {
    group.add(custom);
  } else {
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.5 });
    const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.7 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 16), bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Snout facing +Z (looking back toward the player's slingshot!)
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.38, r * 0.24, 14), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -r * 0.04, r * 0.88);
    group.add(snout);

    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(r * 0.08, 8, 8), nostrilMat);
      nostril.position.set(side * r * 0.13, -r * 0.04, r * 1.0);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 10, 10), whiteMat);
      eye.position.set(side * r * 0.42, r * 0.18, r * 0.72);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.09, 8, 8), darkMat);
      pupil.position.set(side * r * 0.43, r * 0.18, r * 0.89);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 8, 8), bodyMat);
      ear.position.set(side * r * 0.62, r * 0.68, r * 0.05);
      ear.scale.set(1, 0.8, 0.55);

      group.add(nostril, eye, pupil, ear);
    }

    if (tier === 'helmet') {
      const helmetMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.38,
        metalness: 0.62,
      });
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(r * 1.06, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        helmetMat,
      );
      helmet.position.y = r * 0.08;
      helmet.castShadow = true;
      group.add(helmet);
    } else if (tier === 'king') {
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.25,
        metalness: 0.75,
      });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.42, r * 0.45, 7), crownMat);
      crown.position.y = r * 1.04;
      crown.castShadow = true;
      group.add(crown);
    }
  }

  // Orbiting dizzy stars shown when pig is damaged
  const dizzyGroup = new THREE.Group();
  dizzyGroup.position.y = r * 1.35;
  dizzyGroup.visible = false;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
    star.position.set(Math.cos(a) * r * 0.72, 0, Math.sin(a) * r * 0.72);
    dizzyGroup.add(star);
  }
  group.add(dizzyGroup);

  return { group, bodyMat, dizzyGroup };
}
