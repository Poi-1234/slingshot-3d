import { PHYSICS_CONFIG, type AimState, type GamePhase, type GameSettings } from '../core/types';

export interface InputCallbacks {
  getPhase: () => GamePhase;
  getSettings: () => GameSettings;
  onStartAim: (aim: AimState) => void;
  onUpdateAim: (aim: AimState) => void;
  onLaunch: (aim: AimState) => void;
  onCancelAim: () => void;
  onScoutDrag: (dx: number, dy: number) => void;
  onTriggerPowerOrSkip: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
}

/**
 * Zero-conflict mouse & keyboard controller matching locked CLAUDE.md contract:
 * - Hold RMB: grabs slingshot at 55% default tension
 * - Mouse Move while holding RMB: inverted Yaw (right -> aim left) & Pitch (down -> aim higher)
 * - Scroll Wheel (or W/S keys) while holding RMB: adjusts Pull Power [10%..100%]
 * - Release RMB: fires bird
 * - LMB or Esc while holding RMB: safely cancels shot
 * - Idle LMB + Drag: scouts around 3D fortress
 * - LMB or Space while flying/intro/settling: triggers mid-air power-up or skips
 * - R: quick restart
 */
export class InputController {
  private readonly canvas: HTMLCanvasElement;
  private readonly cb: InputCallbacks;

  private isRightDown = false;
  private isScouting = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private keysDown = new Set<string>();

  private aim: AimState = {
    yaw: 0,
    pitch: PHYSICS_CONFIG.DEFAULT_PITCH_RAD,
    power: PHYSICS_CONFIG.DEFAULT_POWER,
  };

  constructor(canvas: HTMLCanvasElement, callbacks: InputCallbacks) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.bindEvents();
  }

  public getAimState(): AimState {
    return { ...this.aim };
  }

  public resetAim(): void {
    this.isRightDown = false;
    this.isScouting = false;
    this.aim = {
      yaw: 0,
      pitch: PHYSICS_CONFIG.DEFAULT_PITCH_RAD,
      power: PHYSICS_CONFIG.DEFAULT_POWER,
    };
    this.canvas.classList.remove('aiming', 'scouting');
  }

  public update(dt: number): void {
    if (!this.isRightDown) return;
    let powerDelta = 0;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) powerDelta += 0.65 * dt;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) powerDelta -= 0.65 * dt;
    if (powerDelta !== 0) {
      this.adjustPower(powerDelta);
    }
  }

  private adjustPower(delta: number): void {
    this.aim.power = Math.min(
      PHYSICS_CONFIG.MAX_POWER,
      Math.max(PHYSICS_CONFIG.MIN_POWER, this.aim.power + delta),
    );
    this.cb.onUpdateAim({ ...this.aim });
  }

  private bindEvents(): void {
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private readonly onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    const phase = this.cb.getPhase();
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;

    // Right Mouse Button (button === 2): grab slingshot & start aiming
    if (e.button === 2) {
      if (phase === 'idle' || phase === 'intro') {
        this.isRightDown = true;
        this.isScouting = false;
        // Fresh default tension so bullseye lands cleanly on fortress right away
        this.aim.power = PHYSICS_CONFIG.DEFAULT_POWER;
        this.canvas.classList.add('aiming');
        this.canvas.classList.remove('scouting');
        this.cb.onStartAim({ ...this.aim });
      }
      return;
    }

    // Left Mouse Button (button === 0)
    if (e.button === 0) {
      if (this.isRightDown && phase === 'aiming') {
        // Safe cancel while holding RMB
        this.cancelAim();
        return;
      }

      if (phase === 'flying' || phase === 'impact' || phase === 'settling' || phase === 'intro') {
        this.cb.onTriggerPowerOrSkip();
        return;
      }

      if (phase === 'idle') {
        this.isScouting = true;
        this.canvas.classList.add('scouting');
      }
    }
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;

    if (this.isRightDown && this.cb.getPhase() === 'aiming') {
      const settings = this.cb.getSettings();
      const sens = 0.0024 * settings.sensitivity;
      // Inverted slingshot: moving mouse RIGHT pulls pouch right -> aims LEFT (-yaw)
      const yawSign = settings.invertX ? -1 : 1;
      // Inverted slingshot: moving mouse DOWN pulls pouch down -> aims HIGHER (+pitch)
      const pitchSign = settings.invertY ? 1 : -1;

      this.aim.yaw = Math.min(
        PHYSICS_CONFIG.MAX_YAW_RAD,
        Math.max(-PHYSICS_CONFIG.MAX_YAW_RAD, this.aim.yaw + dx * sens * yawSign),
      );
      this.aim.pitch = Math.min(
        PHYSICS_CONFIG.MAX_PITCH_RAD,
        Math.max(PHYSICS_CONFIG.MIN_PITCH_RAD, this.aim.pitch + dy * sens * pitchSign),
      );
      this.cb.onUpdateAim({ ...this.aim });
      return;
    }

    if (this.isScouting && this.cb.getPhase() === 'idle') {
      this.cb.onScoutDrag(dx, dy);
    }
  };

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 2 && this.isRightDown) {
      this.isRightDown = false;
      this.canvas.classList.remove('aiming');
      if (this.cb.getPhase() === 'aiming') {
        this.cb.onLaunch({ ...this.aim });
      }
      return;
    }

    if (e.button === 0 && this.isScouting) {
      this.isScouting = false;
      this.canvas.classList.remove('scouting');
    }
  };

  private readonly onWheel = (e: WheelEvent): void => {
    if (!this.isRightDown || this.cb.getPhase() !== 'aiming') return;
    e.preventDefault();
    // Scroll UP (deltaY < 0) increases pull power; Scroll DOWN decreases power
    const step = -Math.sign(e.deltaY) * 0.045;
    this.adjustPower(step);
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    this.keysDown.add(e.code);

    if (e.code === 'Escape' && this.isRightDown) {
      this.cancelAim();
      return;
    }
    if (e.code === 'KeyR' && !e.repeat) {
      this.cb.onRestart();
      return;
    }
    if (e.code === 'KeyM' && !e.repeat) {
      this.cb.onToggleMute();
      return;
    }
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      this.cb.onTriggerPowerOrSkip();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private cancelAim(): void {
    this.isRightDown = false;
    this.canvas.classList.remove('aiming');
    this.cb.onCancelAim();
  }

  public dispose(): void {
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
