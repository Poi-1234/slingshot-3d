import * as THREE from 'three';
import type { AimState, BirdType, GameSettings, LevelBlueprint, Vec3 } from '../core/types';
import { BIRD_SPECS } from '../physics/materials';

const BIRD_CSS_COLOR: Record<BirdType, string> = {
  red: '#e11d48',
  yellow: '#eab308',
  blue: '#38bdf8',
  black: '#334155',
  white: '#e2e8f0',
  purple: '#8b5cf6',
};

export interface LevelProgress {
  stars: number;
  bestScore: number;
}

export interface HudCallbacks {
  onRestart: () => void;
  onSelectLevel: (levelIndex: number) => void;
  onNextLevel: () => void;
  onStartEndless: () => void;
  onOpenBuilder: () => void;
  onAudioButtonClick: () => void;
  onSettingsChanged: (settings: GameSettings) => void;
}

export class HudController {
  private readonly levelBadgeEl = document.getElementById('level-badge')!;
  private readonly levelNameEl = document.getElementById('level-name')!;
  private readonly scoreEl = document.getElementById('score-value')!;
  private readonly pigsEl = document.getElementById('pigs-value')!;
  private readonly birdQueueEl = document.getElementById('bird-queue')!;
  private readonly birdPowerTipEl = document.getElementById('bird-power-tip')!;
  private readonly powerHudEl = document.getElementById('power-hud')!;
  private readonly powerPercentEl = document.getElementById('power-percent')!;
  private readonly powerFillEl = document.getElementById('power-fill')!;
  private readonly angleYawEl = document.getElementById('angle-yaw')!;
  private readonly anglePitchEl = document.getElementById('angle-pitch')!;
  private readonly targetHintEl = document.getElementById('target-hint')!;
  private readonly bannerEl = document.getElementById('status-banner')!;
  private readonly popupLayerEl = document.getElementById('popup-layer')!;

  private readonly levelsModal = document.getElementById('levels-modal')!;
  private readonly levelGridEl = document.getElementById('level-grid')!;
  private readonly totalStarsEl = document.getElementById('total-stars-badge')!;

  private readonly settingsModal = document.getElementById('settings-modal')!;
  private readonly resultModal = document.getElementById('result-modal')!;
  private readonly resultBadge = document.getElementById('result-badge')!;
  private readonly resultTitle = document.getElementById('result-title')!;
  private readonly resultStars = document.getElementById('result-stars')!;
  private readonly resultScore = document.getElementById('result-score')!;
  private readonly resultBreakdown = document.getElementById('result-breakdown')!;
  private readonly btnResultNext = document.getElementById('btn-result-next')!;
  private readonly btnAudio = document.getElementById('btn-audio')!;
  private readonly endlessBestEl = document.getElementById('endless-best-label')!;
  private readonly controlsHelpEl = document.getElementById('controls-help')!;
  private readonly quickActionsEl = document.getElementById('quick-actions')!;

  private bannerTimeout: number | null = null;
  private settings: GameSettings;
  private readonly cb: HudCallbacks;

  constructor(initialSettings: GameSettings, cb: HudCallbacks) {
    this.settings = { ...initialSettings };
    this.cb = cb;

    this.btnAudio.addEventListener('click', () => cb.onAudioButtonClick());
    document.getElementById('btn-endless')!.addEventListener('click', () => cb.onStartEndless());
    document.getElementById('btn-builder')!.addEventListener('click', () => cb.onOpenBuilder());
    document.getElementById('btn-modal-endless')!.addEventListener('click', () => {
      this.levelsModal.classList.add('hidden');
      cb.onStartEndless();
    });
    document.getElementById('btn-modal-builder')!.addEventListener('click', () => {
      this.levelsModal.classList.add('hidden');
      cb.onOpenBuilder();
    });
    document.getElementById('btn-restart')!.addEventListener('click', () => cb.onRestart());
    document.getElementById('btn-levels')!.addEventListener('click', () => {
      this.levelsModal.classList.remove('hidden');
    });
    document.getElementById('btn-close-levels')!.addEventListener('click', () => {
      this.levelsModal.classList.add('hidden');
    });

    document.getElementById('btn-result-levels')!.addEventListener('click', () => {
      this.hideResult();
      this.levelsModal.classList.remove('hidden');
    });
    document.getElementById('btn-result-replay')!.addEventListener('click', () => {
      this.hideResult();
      cb.onRestart();
    });
    this.btnResultNext.addEventListener('click', () => {
      this.hideResult();
      cb.onNextLevel();
    });

    document.getElementById('btn-settings')!.addEventListener('click', () => {
      this.settingsModal.classList.remove('hidden');
    });
    document.getElementById('btn-close-settings')!.addEventListener('click', () => {
      this.settingsModal.classList.add('hidden');
    });

    const optInvertX = document.getElementById('opt-invert-x') as HTMLInputElement;
    const optInvertY = document.getElementById('opt-invert-y') as HTMLInputElement;
    const optFullArc = document.getElementById('opt-full-arc') as HTMLInputElement;
    const optSens = document.getElementById('opt-sensitivity') as HTMLInputElement;
    const optVol = document.getElementById('opt-volume') as HTMLInputElement;

    const pushSettings = (): void => {
      this.settings = {
        invertX: optInvertX.checked,
        invertY: optInvertY.checked,
        fullArc: optFullArc.checked,
        sensitivity: parseFloat(optSens.value),
        volume: parseFloat(optVol.value),
      };
      cb.onSettingsChanged({ ...this.settings });
    };

    optInvertX.addEventListener('change', pushSettings);
    optInvertY.addEventListener('change', pushSettings);
    optFullArc.addEventListener('change', pushSettings);
    optSens.addEventListener('input', pushSettings);
    optVol.addEventListener('input', pushSettings);
  }

  public setAudioUiState(state: 'locked' | 'running' | 'muted'): void {
    if (state === 'locked') {
      this.btnAudio.textContent = '🔇 Enable Sound';
      this.btnAudio.classList.add('audio-unlock-pulse');
    } else if (state === 'muted') {
      this.btnAudio.textContent = '🔇 Muted';
      this.btnAudio.classList.remove('audio-unlock-pulse');
    } else {
      this.btnAudio.textContent = '🔊 Sound ON';
      this.btnAudio.classList.remove('audio-unlock-pulse');
    }
  }

  public setBuilderUiActive(active: boolean): void {
    this.controlsHelpEl.classList.toggle('hidden', active);
    this.quickActionsEl.classList.toggle('hidden', active);
    document.getElementById('hud-top-left')?.classList.toggle('hidden', active);
    document.getElementById('radar-container')?.classList.toggle('hidden', active);
  }

  public setEndlessBestWave(bestWave: number): void {
    this.endlessBestEl.textContent = `Best Wave: ${bestWave} · Procedural Forts`;
  }

  public setLevelInfo(
    badgeLabel: string,
    name: string,
    score: number,
    alivePigs: number,
    totalPigs: number,
  ): void {
    this.levelBadgeEl.textContent = badgeLabel;
    this.levelNameEl.textContent = name;
    this.scoreEl.textContent = score.toLocaleString();
    this.pigsEl.textContent = `${alivePigs} / ${totalPigs}`;
  }

  public renderLevelGrid(
    levels: LevelBlueprint[],
    currentIdx: number,
    progressMap: Record<number, LevelProgress>,
  ): void {
    this.levelGridEl.innerHTML = '';
    let earnedStars = 0;

    levels.forEach((lvl, idx) => {
      const prog = progressMap[lvl.id] ?? { stars: 0, bestScore: 0 };
      earnedStars += prog.stars;

      const card = document.createElement('button');
      card.className = 'level-card-btn';
      if (idx === currentIdx) card.classList.add('current');

      card.innerHTML = `
        <div class="level-card-head">
          <span>LVL ${lvl.id}</span>
          <span class="biome-tag ${lvl.biome}">${lvl.biome}</span>
        </div>
        <div class="level-card-name">${lvl.name}</div>
        <div class="level-card-stars">${'★'.repeat(prog.stars)}${'☆'.repeat(3 - prog.stars)}</div>
        <div class="level-card-score">${prog.bestScore > 0 ? `Best: ${prog.bestScore.toLocaleString()} pts` : 'Not cleared yet'}</div>
      `;
      card.addEventListener('click', () => {
        this.levelsModal.classList.add('hidden');
        this.cb.onSelectLevel(idx);
      });
      this.levelGridEl.appendChild(card);
    });

    this.totalStarsEl.textContent = `★ ${earnedStars} / ${levels.length * 3}`;
  }

  public renderBirdQueue(birds: BirdType[], currentIndex: number): void {
    this.birdQueueEl.innerHTML = '';
    birds.forEach((b, idx) => {
      const pip = document.createElement('div');
      pip.className = 'bird-pip';
      if (idx === currentIndex) pip.classList.add('active');
      if (idx < currentIndex) pip.classList.add('used');
      pip.style.background = BIRD_CSS_COLOR[b];
      if (b === 'white') pip.style.color = '#1e293b';
      pip.textContent = BIRD_SPECS[b].name[0];
      pip.title = `${BIRD_SPECS[b].name} — ${BIRD_SPECS[b].powerLabel}`;
      this.birdQueueEl.appendChild(pip);
    });

    if (currentIndex < birds.length) {
      const spec = BIRD_SPECS[birds[currentIndex]];
      this.birdPowerTipEl.textContent = `${spec.name} · LMB/Space: ${spec.powerLabel}`;
    } else {
      this.birdPowerTipEl.textContent = 'No birds remaining';
    }
  }

  public showAimHud(aim: AimState, hitMaterial: string | null): void {
    this.powerHudEl.classList.remove('hidden');
    const pct = Math.round(aim.power * 100);
    this.powerPercentEl.textContent = `${pct}%`;
    this.powerFillEl.style.width = `${pct}%`;
    const yawDeg = Math.round((aim.yaw * 180) / Math.PI);
    const pitchDeg = Math.round((aim.pitch * 180) / Math.PI);
    this.angleYawEl.textContent = `YAW ${yawDeg >= 0 ? '+' : ''}${yawDeg}°`;
    this.anglePitchEl.textContent = `PITCH ${pitchDeg}°`;
    this.targetHintEl.textContent = hitMaterial
      ? `TARGET: ${hitMaterial.toUpperCase()}`
      : 'SCROLL: POWER';
  }

  public hideAimHud(): void {
    this.powerHudEl.classList.add('hidden');
  }

  public showBanner(text: string, durationMs = 2000): void {
    this.bannerEl.textContent = text;
    this.bannerEl.classList.remove('hidden');
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    if (durationMs > 0) {
      this.bannerTimeout = window.setTimeout(() => {
        this.bannerEl.classList.add('hidden');
      }, durationMs);
    }
  }

  public hideBanner(): void {
    this.bannerEl.classList.add('hidden');
  }

  public spawnScorePopup(
    worldPos: Vec3,
    label: string,
    camera: THREE.Camera,
    variant: 'block' | 'pig' | 'tnt' = 'block',
  ): void {
    const projected = new THREE.Vector3(worldPos.x, worldPos.y + 0.6, worldPos.z).project(camera);
    if (projected.z > 1) return;
    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;

    const el = document.createElement('div');
    el.className = `score-popup ${variant}`;
    el.textContent = label;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.popupLayerEl.appendChild(el);
    window.setTimeout(() => el.remove(), 1150);
  }

  public showResult(
    won: boolean,
    levelName: string,
    score: number,
    stars: number,
    unusedBirds: number,
    hasNextLevel: boolean,
    nextLabel = 'Next Level →',
  ): void {
    this.resultModal.classList.remove('hidden');
    this.resultBadge.textContent = won ? 'VICTORY!' : 'OUT OF BIRDS';
    this.resultBadge.classList.toggle('fail', !won);
    this.resultTitle.textContent = won ? `${levelName} Cleared` : `Try ${levelName} Again`;
    this.resultStars.textContent = won
      ? '★'.repeat(stars) + '☆'.repeat(3 - stars)
      : '☆☆☆';
    this.resultScore.textContent = `${score.toLocaleString()} pts`;
    this.resultBreakdown.textContent = won
      ? `Unused bird bonus: +${(unusedBirds * 10000).toLocaleString()} pts (${unusedBirds} bird${unusedBirds === 1 ? '' : 's'} remaining)`
      : 'Tip: Check the Top-Right Radar or drag Left-Click to spot hidden pigs behind the fortress!';
    this.btnResultNext.textContent = nextLabel;
    this.btnResultNext.classList.toggle('hidden', !won || !hasNextLevel);
  }

  public hideResult(): void {
    this.resultModal.classList.add('hidden');
  }
}
