import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Vec3 } from '../core/types';
import type { AssetManager } from '../assets/AssetManager';

export interface ActiveBoulder {
  id: string;
  radius: number;
  alive: boolean;
  mesh: THREE.Object3D;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
}

export interface ActiveSpringPad {
  id: string;
  position: Vec3;
  bounceVelocity: Vec3;
  mesh: THREE.Group;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  bounceAnim: number;
  cooldown: number;
}

export function createBoulderVisual(radius: number, assets: AssetManager): THREE.Object3D {
  const custom = assets.getCachedClone('prop_boulder', radius * 2.0);
  if (custom) return custom;

  const mat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.92,
    metalness: 0.08,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createSpringPadVisual(): THREE.Group {
  const group = new THREE.Group();

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.7,
    metalness: 0.4,
  });
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
    metalness: 0.65,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xbe185d,
    emissiveIntensity: 0.28,
    roughness: 0.35,
  });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.55, 0.2, 18), baseMat);
  base.position.y = 0.1;
  base.receiveShadow = true;

  const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.28, 12), coilMat);
  coil.position.y = 0.28;

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.18, 18), topMat);
  pad.position.y = 0.44;
  pad.castShadow = true;
  pad.receiveShadow = true;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 22), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.54;

  group.add(base, coil, pad, ring);
  return group;
}
