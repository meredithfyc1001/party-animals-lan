import * as THREE from 'three';
import { InputFlags, type ControlScheme, type EmoteId } from '@shared/protocol';

export interface SampledInput {
  moveX: number;
  moveZ: number;
  aimYaw: number;
  useAimYaw: boolean;
  flags: number;
}

/**
 * Dual-mode Input Manager per GDD v1.1:
 * 1. Mouse + Keyboard Mode (Steam Party Animals feel):
 *    - WASD: Move, Shift: Sprint, Space: Jump/Climb/Struggle
 *    - Left Click: Punch / Hold while grabbing to Lift+Throw
 *    - Right Click (hold): Grab / Lift / Ledge Climb
 *    - E or Mouse Side Button: Dropkick (airborne/sprint) or Kick
 *    - Q or Middle Click: Headbutt
 *    - Ctrl or C: Forward Roll
 *    - Mouse pointer aims facing direction on arena plane
 * 2. Pure Keyboard Mode:
 *    - WASD + Shift + Space + J (Punch/Throw) + K (Kick/Dropkick) + L (Headbutt) + U (Roll) + I (Grab/Climb)
 * Also supports standard Gamepad API controllers seamlessly.
 */
export class InputManager {
  private keys = new Set<string>();
  private mouseButtons = new Set<number>();
  private mouseNdc = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private hitPoint = new THREE.Vector3();
  private lastAimYaw = 0;
  private hasMouseMoved = false;

  public scheme: ControlScheme = 'mouse-keyboard';
  public onInteraction?: () => void;
  public onSpectatorFire?: () => void;
  public onSpectatorSelectItem?: (index: 0 | 1 | 2) => void;
  public onEmote?: (emoteId: EmoteId) => void;
  public isSpectatorMode = false;
  public inputSuppressed = false;
  public emoteSuppressed = true;

  constructor(private domElement: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.add(e.code);
    this.onInteraction?.();

    if (this.isSpectatorMode && !this.inputSuppressed) {
      if (e.code === 'Digit1') this.onSpectatorSelectItem?.(0);
      else if (e.code === 'Digit2') this.onSpectatorSelectItem?.(1);
      else if (e.code === 'Digit3') this.onSpectatorSelectItem?.(2);
      else if ((e.code === 'KeyJ' || e.code === 'Space') && !e.repeat) {
        if (e.code === 'Space') e.preventDefault();
        this.onSpectatorFire?.();
      }
      return;
    }

    // Alive in-match quick emote taunts (1~4)
    if (!this.isSpectatorMode && !this.emoteSuppressed && !e.repeat) {
      if (e.code === 'Digit1') this.onEmote?.(1);
      else if (e.code === 'Digit2') this.onEmote?.(2);
      else if (e.code === 'Digit3') this.onEmote?.(3);
      else if (e.code === 'Digit4') this.onEmote?.(4);
    }

    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent): void => {
    this.mouseButtons.add(e.button);
    this.onInteraction?.();
    if (this.isSpectatorMode && !this.inputSuppressed && e.button === 0) {
      this.onSpectatorFire?.();
      return;
    }
    if (e.button === 1 || e.button === 2 || e.button === 3 || e.button === 4) {
      e.preventDefault();
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    this.mouseButtons.delete(e.button);
  };

  private onMouseMove = (e: MouseEvent): void => {
    const rect = this.domElement.getBoundingClientRect();
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.hasMouseMoved = true;
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.mouseButtons.clear();
  };

  setScheme(scheme: ControlScheme): void {
    this.scheme = scheme;
  }

  getSpectatorAimPoint(
    camera: THREE.Camera,
    currentTarget: THREE.Vector3,
    dt: number,
    boundX = 7.2,
    boundZ = 7.2
  ): THREE.Vector3 {
    // Allow both mouse aiming AND WASD/Arrow nudging for pure-keyboard players!
    let kbX = 0;
    let kbZ = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbZ += 1;

    if (kbX !== 0 || kbZ !== 0) {
      currentTarget.x = THREE.MathUtils.clamp(currentTarget.x + kbX * 9.5 * dt, -boundX, boundX);
      currentTarget.z = THREE.MathUtils.clamp(currentTarget.z + kbZ * 9.5 * dt, -boundZ, boundZ);
      return currentTarget;
    }

    if (this.hasMouseMoved) {
      this.groundPlane.constant = 0;
      this.raycaster.setFromCamera(this.mouseNdc, camera);
      if (this.raycaster.ray.intersectPlane(this.groundPlane, this.hitPoint)) {
        currentTarget.x = THREE.MathUtils.clamp(this.hitPoint.x, -boundX, boundX);
        currentTarget.z = THREE.MathUtils.clamp(this.hitPoint.z, -boundZ, boundZ);
      }
    }
    return currentTarget;
  }

  sample(camera: THREE.Camera, playerPos: THREE.Vector3 | null): SampledInput {
    if (this.inputSuppressed || this.isSpectatorMode) {
      return { moveX: 0, moveZ: 0, aimYaw: this.lastAimYaw, useAimYaw: false, flags: 0 };
    }
    let moveX = 0;
    let moveZ = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

    let flags = 0;
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) {
      flags |= InputFlags.SPRINT;
    }
    if (this.keys.has('Space')) {
      flags |= InputFlags.JUMP;
    }

    // Both keyboard shortcuts (J/K/L/U/I) AND mouse+E/Q/C shortcuts are recognized
    // so switching schemes never feels frustrating, while scheme controls mouse-aim behavior.
    const punchKey = this.keys.has('KeyJ');
    const kickKey = this.keys.has('KeyK') || this.keys.has('KeyE');
    const headbuttKey = this.keys.has('KeyL') || this.keys.has('KeyQ');
    const rollKey =
      this.keys.has('KeyU') ||
      this.keys.has('KeyC') ||
      this.keys.has('ControlLeft') ||
      this.keys.has('ControlRight');
    const grabKey = this.keys.has('KeyI');

    const mousePunch = this.scheme === 'mouse-keyboard' && this.mouseButtons.has(0);
    const mouseHeadbutt = this.scheme === 'mouse-keyboard' && this.mouseButtons.has(1);
    const mouseGrab = this.scheme === 'mouse-keyboard' && this.mouseButtons.has(2);
    const mouseKick =
      this.scheme === 'mouse-keyboard' && (this.mouseButtons.has(3) || this.mouseButtons.has(4));

    if (punchKey || mousePunch) flags |= InputFlags.PUNCH;
    if (kickKey || mouseKick) flags |= InputFlags.KICK;
    if (headbuttKey || mouseHeadbutt) flags |= InputFlags.HEADBUTT;
    if (rollKey) flags |= InputFlags.ROLL;
    if (grabKey || mouseGrab) flags |= InputFlags.GRAB;

    // Optional Gamepad API support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      if (Math.abs(pad.axes[0]) > 0.18) moveX = pad.axes[0];
      if (Math.abs(pad.axes[1]) > 0.18) moveZ = pad.axes[1];
      if (pad.buttons[0]?.pressed) flags |= InputFlags.JUMP;
      if (pad.buttons[2]?.pressed) flags |= InputFlags.PUNCH;
      if (pad.buttons[1]?.pressed) flags |= InputFlags.KICK;
      if (pad.buttons[3]?.pressed) flags |= InputFlags.HEADBUTT;
      if (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed) flags |= InputFlags.GRAB;
      if (pad.buttons[6]?.pressed) flags |= InputFlags.ROLL;
      if (pad.buttons[7]?.pressed) flags |= InputFlags.SPRINT;
    }

    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    let useAimYaw = false;
    if (this.scheme === 'mouse-keyboard' && this.hasMouseMoved && playerPos) {
      this.groundPlane.constant = -Math.max(0, playerPos.y - 0.5);
      this.raycaster.setFromCamera(this.mouseNdc, camera);
      if (this.raycaster.ray.intersectPlane(this.groundPlane, this.hitPoint)) {
        const dx = this.hitPoint.x - playerPos.x;
        const dz = this.hitPoint.z - playerPos.z;
        if (dx * dx + dz * dz > 0.16) {
          this.lastAimYaw = Math.atan2(dx, dz);
          // Aim toward cursor when attacking/grabbing, or smoothly steer while walking
          const isCombatActive =
            (flags & (InputFlags.PUNCH | InputFlags.KICK | InputFlags.HEADBUTT | InputFlags.GRAB)) !== 0;
          useAimYaw = isCombatActive || len < 0.12;
        }
      }
    }

    return {
      moveX,
      moveZ,
      aimYaw: this.lastAimYaw,
      useAimYaw,
      flags,
    };
  }
}
