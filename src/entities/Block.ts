import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { BlockMaterialType, Vec3 } from '../core/types';
import { BLOCK_MATERIALS } from '../physics/materials';

export interface ActiveBlock {
  id: string;
  material: BlockMaterialType;
  size: Vec3;
  hp: number;
  maxHp: number;
  alive: boolean;
  damaged: boolean;
  mesh: THREE.Mesh;
  meshMat: THREE.MeshStandardMaterial;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
}

const textureCache = new Map<string, THREE.CanvasTexture>();

function drawCrackOverlay(ctx: CanvasRenderingContext2D, strokeColor: string): void {
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 16);
  ctx.lineTo(54, 48);
  ctx.lineTo(42, 76);
  ctx.lineTo(74, 112);
  ctx.moveTo(54, 48);
  ctx.lineTo(96, 36);
  ctx.moveTo(42, 76);
  ctx.lineTo(14, 92);
  ctx.moveTo(64, 68);
  ctx.lineTo(108, 86);
  ctx.stroke();
}

export function getBlockTexture(material: BlockMaterialType, cracked = false): THREE.CanvasTexture {
  const key = `${material}_${cracked ? 'cracked' : 'intact'}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  if (material === 'wood') {
    ctx.fillStyle = cracked ? '#bf7f3f' : '#d49553';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#a86a2e';
    ctx.lineWidth = 4;
    for (let y = 12; y < 128; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(42, y - 4, 86, y + 4, 128, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#854e1f';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    if (cracked) drawCrackOverlay(ctx, '#451a03');
  } else if (material === 'stone') {
    ctx.fillStyle = cracked ? '#737d8d' : '#8b95a5';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = cracked ? '#636c7a' : '#7b8594';
    ctx.fillRect(8, 8, 52, 52);
    ctx.fillRect(68, 68, 52, 52);
    ctx.strokeStyle = '#525b69';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 122, 122);
    if (cracked) drawCrackOverlay(ctx, '#1e293b');
  } else if (material === 'glass') {
    ctx.fillStyle = cracked ? '#93c5fd' : '#7dd3fc';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(18, 110);
    ctx.lineTo(110, 18);
    ctx.moveTo(18, 66);
    ctx.lineTo(66, 18);
    ctx.stroke();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    if (cracked) drawCrackOverlay(ctx, '#ffffff');
  } else {
    // TNT Crate
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 118, 118);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(14, 38, 100, 52);
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', 64, 66);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function createBlockMesh(
  material: BlockMaterialType,
  size: Vec3,
): { mesh: THREE.Mesh; meshMat: THREE.MeshStandardMaterial } {
  const spec = BLOCK_MATERIALS[material];
  const geo = new THREE.BoxGeometry(size.x, size.y, size.z);
  const meshMat = new THREE.MeshStandardMaterial({
    map: getBlockTexture(material, false),
    color: 0xffffff,
    roughness: spec.roughness,
    metalness: spec.metalness,
    transparent: spec.opacity < 1,
    opacity: spec.opacity,
  });

  const mesh = new THREE.Mesh(geo, meshMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, meshMat };
}

export function applyBlockDamagedVisual(block: ActiveBlock): void {
  if (block.damaged) return;
  block.damaged = true;
  block.meshMat.map = getBlockTexture(block.material, true);
  block.meshMat.needsUpdate = true;
}
