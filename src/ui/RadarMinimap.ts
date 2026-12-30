import type { BlockMaterialType, RadarSnapshot } from '../core/types';

const MATERIAL_RADAR_COLOR: Record<BlockMaterialType, string> = {
  glass: '#38bdf8',
  wood: '#d49553',
  stone: '#94a3b8',
  tnt: '#ef4444',
};

/**
 * Top-Right 2D Tactical Radar Blueprint Canvas:
 * Renders overhead footprints of all fortress blocks, ALL pigs (including
 * hidden back-side pigs!), TNT crates, active flying bird, and the live
 * pulsing 3D aim target dot.
 */
export class RadarMinimap {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private pulse = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D radar canvas context');
    this.ctx = ctx;
  }

  public render(snapshot: RadarSnapshot, dt: number): void {
    this.pulse += dt * 5.0;
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Blueprint dark radar background
    ctx.fillStyle = '#091423';
    ctx.fillRect(0, 0, w, h);

    // World bounds mapped to radar: X in [-11, 11], Z in [-20, 17]
    // Top of radar = back of fortress (-Z); Bottom of radar = slingshot (+Z)
    const minX = -11.5;
    const maxX = 11.5;
    const minZ = -19.5;
    const maxZ = 16.5;

    const toX = (wx: number): number => ((wx - minX) / (maxX - minX)) * w;
    const toY = (wz: number): number => ((wz - minZ) / (maxZ - minZ)) * h;
    const scaleX = w / (maxX - minX);
    const scaleZ = h / (maxZ - minZ);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (let x = -10; x <= 10; x += 4) {
      const px = toX(x);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
    for (let z = -18; z <= 16; z += 4) {
      const py = toY(z);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    // Fortress zone outline
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(toX(-8.2), toY(-17.2), 16.4 * scaleX, 11.5 * scaleZ);
    ctx.setLineDash([]);

    // Draw fortress block footprints
    for (const b of snapshot.blocks) {
      if (!b.alive) continue;
      const bw = Math.max(4, b.w * scaleX);
      const bd = Math.max(4, b.d * scaleZ);
      const cx = toX(b.x);
      const cy = toY(b.z);

      ctx.fillStyle = MATERIAL_RADAR_COLOR[b.material];
      ctx.globalAlpha = b.material === 'tnt' ? 0.95 : 0.6;
      ctx.fillRect(cx - bw / 2, cy - bd / 2, bw, bd);
      ctx.globalAlpha = 1.0;

      if (b.material === 'tnt') {
        const glowR = 5 + Math.sin(this.pulse * 1.3) * 2;
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Draw Spring Bounce Pads (magenta/gold rings)
    for (const s of snapshot.springs) {
      const sx2 = toX(s.x);
      const sy2 = toY(s.z);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx2, sy2, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
      ctx.fill();
    }

    // Draw Rolling Boulders (heavy grey/amber circles)
    for (const b of snapshot.boulders) {
      const bx2 = toX(b.x);
      const by2 = toY(b.z);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(bx2, by2, Math.max(4.5, b.r * scaleX), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Slingshot marker at bottom + aim cone
    const sx = toX(snapshot.slingshotPos.x);
    const sy = toY(snapshot.slingshotPos.z);

    if (snapshot.isAiming) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      if (snapshot.aimHit) {
        ctx.lineTo(toX(snapshot.aimHit.x), toY(snapshot.aimHit.z));
      } else {
        ctx.lineTo(
          sx + Math.sin(snapshot.aimYaw) * 140,
          sy - Math.cos(snapshot.aimYaw) * 140,
        );
      }
      ctx.stroke();
      ctx.restore();
    }

    // Slingshot Y icon
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '700 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLING', sx, sy + 13);

    // Draw ALL living pigs on top (clearly visible even behind back walls!)
    for (const p of snapshot.pigs) {
      if (!p.alive) continue;
      const px = toX(p.x);
      const py = toY(p.z);
      const radius = p.tier === 'king' ? 6.5 : p.tier === 'helmet' ? 5.2 : 4.5;

      // Pulsing halo so hidden back-side pigs stand out unmistakably
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, radius + 2.5 + Math.sin(this.pulse) * 1.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();

      if (p.tier !== 'grunt') {
        ctx.strokeStyle = p.tier === 'king' ? '#facc15' : '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // Active flying bird blip
    if (snapshot.activeBirdPos) {
      const bx = toX(snapshot.activeBirdPos.x);
      const by = toY(snapshot.activeBirdPos.z);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Live aim impact reticle on radar
    if (snapshot.isAiming && snapshot.aimHit) {
      const ax = toX(snapshot.aimHit.x);
      const ay = toY(snapshot.aimHit.z);
      const ringR = 5.5 + Math.sin(this.pulse * 1.6) * 1.8;

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ax, ay, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ax, ay, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
