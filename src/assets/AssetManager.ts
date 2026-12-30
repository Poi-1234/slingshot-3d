import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Loads optional sculpted .glb models from public/models/<key>.glb.
 * Returns null gracefully when a model file has not been added yet so
 * entities seamlessly use stylized procedural fallback meshes.
 */
export class AssetManager {
  private readonly loader = new GLTFLoader();
  private readonly cache = new Map<string, THREE.Group | null>();
  private readonly inFlight = new Map<string, Promise<THREE.Group | null>>();

  public async preload(keys: string[]): Promise<void> {
    const base = import.meta.env.BASE_URL;
    try {
      const res = await fetch(`${base}models/manifest.json`);
      if (res.ok) {
        const data = (await res.json()) as { models?: string[] };
        const available = new Set(data.models ?? []);
        const toLoad = keys.filter((k) => available.has(k));
        for (const k of keys) {
          if (!available.has(k)) this.cache.set(k, null);
        }
        await Promise.all(toLoad.map((k) => this.loadModel(k)));
        return;
      }
    } catch {
      // Fallback to direct probing if manifest isn't present
    }
    await Promise.all(keys.map((k) => this.loadModel(k)));
  }

  public async loadModel(key: string): Promise<THREE.Group | null> {
    if (this.cache.has(key)) {
      return this.cloneCached(key);
    }
    const existing = this.inFlight.get(key);
    if (existing) {
      await existing;
      return this.cloneCached(key);
    }

    const url = `${import.meta.env.BASE_URL}models/${key}.glb`;
    const promise = (async (): Promise<THREE.Group | null> => {
      try {
        const res = await fetch(url, { method: 'HEAD' });
        if (!res.ok) {
          this.cache.set(key, null);
          return null;
        }
        const gltf = await this.loader.loadAsync(url);
        const root = gltf.scene;
        root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        this.cache.set(key, root);
        return root;
      } catch {
        this.cache.set(key, null);
        return null;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, promise);
    await promise;
    return this.cloneCached(key);
  }

  public getCachedClone(
    key: string,
    targetSize?: number,
    fitAxis: 'height' | 'diameter' = 'diameter',
  ): THREE.Group | null {
    const clone = this.cloneCached(key);
    if (!clone) return null;
    if (targetSize && targetSize > 0) {
      const box = new THREE.Box3().setFromObject(clone);
      const size = new THREE.Vector3();
      box.getSize(size);
      const ref = fitAxis === 'height' ? size.y : Math.max(size.x, size.z);
      if (ref > 1e-4) {
        clone.scale.setScalar(targetSize / ref);
      }
    }
    return clone;
  }

  private cloneCached(key: string): THREE.Group | null {
    const template = this.cache.get(key);
    return template ? template.clone(true) : null;
  }
}
