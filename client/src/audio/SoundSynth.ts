import type { CosmeticRarity } from '@shared/cosmetics';
import type { CombatEventKind } from '@shared/protocol';

const STORAGE_MUTED_KEY = 'party_animals_muted';

/**
 * Procedural Web Audio Synthesizer for comical Party Animals sound effects:
 * - Soft rubber plush squish (软胶噗叽声)
 * - Airy punch/dropkick whoosh (挥拳破空)
 * - Cast-iron frying pan metallic CLANG (平底锅清脆当当声)
 * - Tactile Blue-Switch mechanical keyboard click-clack (青轴键盘声)
 * - High-voltage electric taser buzz (电击滋滋声)
 * - Water splash plop (落水声) & Crowd cheer fanfare (欢呼声)
 * - 3D Gacha mechanical crank & capsule reveal chimes!
 */
export class SoundSynth {
  private ctx: AudioContext | null = null;
  public muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(STORAGE_MUTED_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_MUTED_KEY, this.muted ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    return this.muted;
  }

  playUiSfx(
    kind: 'click' | 'random' | 'purchase' | 'gacha_crank' | 'gacha_reveal',
    rarity: CosmeticRarity = 'common'
  ): void {
    this.unlock();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (kind === 'click') {
      this.playPop(now, 440, 680, 0.065, 'sine', 0.14);
    } else if (kind === 'purchase') {
      // Crisp cash-register coin ding + celebratory rarity triad!
      this.playPop(now, 988, 1020, 0.12, 'sine', 0.2);
      this.playPop(now + 0.065, 1318, 1340, 0.22, 'triangle', 0.22);
      if (rarity === 'epic' || rarity === 'legendary') {
        this.playPop(now + 0.14, 1568, 1600, 0.26, 'sine', 0.22);
      }
      if (rarity === 'legendary') {
        this.playPop(now + 0.21, 2093, 2110, 0.3, 'triangle', 0.2);
      }
    } else if (kind === 'random') {
      // Comical cartoon boing-boing shuffle!
      this.playPop(now, 260, 740, 0.1, 'triangle', 0.2);
      this.playPop(now + 0.07, 360, 920, 0.12, 'sine', 0.2);
      this.playPop(now + 0.14, 520, 1120, 0.15, 'triangle', 0.22);
    } else if (kind === 'gacha_crank') {
      // Mechanical ratchet clicks as the 3D gacha handle turns 360°!
      for (let i = 0; i < 6; i++) {
        this.playBandNoise(now + i * 0.085, 0.032, 2600 + i * 180, 3.2, 0.18);
        this.playPop(now + i * 0.085, 320 + i * 35, 190, 0.04, 'square', 0.12);
      }
      // Capsule drop clunk
      this.playPop(now + 0.56, 220, 110, 0.12, 'triangle', 0.24);
      this.playPop(now + 0.72, 340, 580, 0.14, 'sine', 0.2);
    } else if (kind === 'gacha_reveal') {
      // Pop open + rarity celebration chord + mini cheer!
      this.playBandNoise(now, 0.06, 3600, 1.5, 0.24);
      const notes =
        rarity === 'legendary'
          ? [523, 659, 784, 1046, 1318, 1568]
          : rarity === 'epic'
            ? [523, 659, 784, 1046, 1318]
            : [523, 659, 784, 1046];
      notes.forEach((f, idx) => {
        this.playPop(now + 0.04 + idx * 0.065, f, f * 1.01, 0.26, 'triangle', 0.22);
      });
      if (rarity === 'legendary' || rarity === 'epic') {
        this.playCheer(now + 0.14, 0.75, 0.18);
      }
    }
  }

  playEvent(kind: CombatEventKind): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    switch (kind) {
      case 'swing':
        // Airy fist / kick whoosh (挥拳破空)
        this.playWhoosh(now, 0.11, 520, 1850, 0.14);
        break;
      case 'punch':
        // Soft rubber plush squish + light slap (软胶噗叽声)
        this.playSquish(now, 240, 410, 110, 0.12, 0.24);
        this.playNoise(now, 0.055, 1350, 0.14);
        break;
      case 'crit':
        // Squeaky rubber toy BONK!
        this.playSquish(now, 480, 740, 210, 0.16, 0.3);
        this.playPop(now + 0.025, 920, 580, 0.13, 'triangle', 0.24);
        this.playNoise(now, 0.08, 2000, 0.18);
        break;
      case 'kick':
        this.playPop(now, 190, 62, 0.16, 'sawtooth', 0.22);
        this.playSquish(now + 0.01, 260, 130, 85, 0.12, 0.18);
        this.playNoise(now, 0.08, 980, 0.18);
        break;
      case 'dropkick':
        // Heavy bass POW + rubber bounce!
        this.playPop(now, 290, 46, 0.28, 'sawtooth', 0.34);
        this.playSquish(now + 0.02, 540, 160, 95, 0.18, 0.24);
        this.playNoise(now, 0.13, 1200, 0.25);
        break;
      case 'headbutt':
        this.playPop(now, 165, 55, 0.19, 'square', 0.24);
        this.playPop(now, 360, 170, 0.13, 'triangle', 0.25);
        break;
      case 'whiff':
        // Comical splat + downward cartoon slide!
        this.playSquish(now, 440, 180, 90, 0.24, 0.24);
        this.playNoise(now + 0.05, 0.09, 680, 0.15);
        break;
      case 'ko':
        // Dizzy cartoon chimes!
        this.playPop(now, 660, 880, 0.13, 'sine', 0.22);
        this.playPop(now + 0.09, 554, 740, 0.13, 'sine', 0.2);
        this.playPop(now + 0.18, 494, 659, 0.2, 'sine', 0.22);
        break;
      case 'wake':
        this.playPop(now, 320, 720, 0.15, 'triangle', 0.19);
        break;
      case 'grab':
        // Cute soft plush squish grab!
        this.playSquish(now, 250, 480, 310, 0.09, 0.18);
        break;
      case 'throw':
        this.playWhoosh(now, 0.16, 420, 2100, 0.16);
        this.playPop(now, 240, 780, 0.18, 'sine', 0.22);
        break;
      case 'climb_up':
        this.playPop(now, 360, 720, 0.12, 'triangle', 0.2);
        this.playPop(now + 0.08, 520, 880, 0.14, 'triangle', 0.2);
        break;
      case 'ringout':
        // Classic falling cartoon whistle!
        this.playPop(now, 780, 125, 0.56, 'sine', 0.25);
        break;
      case 'roll':
        this.playWhoosh(now, 0.12, 340, 1200, 0.13);
        this.playSquish(now, 180, 290, 150, 0.09, 0.12);
        break;
      case 'slip':
        this.playPop(now, 420, 1280, 0.18, 'sine', 0.25);
        this.playPop(now + 0.14, 1200, 260, 0.22, 'sine', 0.22);
        break;
      case 'explosion':
        this.playPop(now, 160, 30, 0.45, 'sawtooth', 0.36);
        this.playNoise(now, 0.4, 720, 0.34);
        break;
      case 'fish_slap':
        this.playSquish(now, 360, 520, 130, 0.16, 0.3);
        this.playBandNoise(now, 0.11, 2200, 1.4, 0.26);
        break;
      case 'spectator_throw':
        this.playWhoosh(now, 0.12, 500, 1600, 0.14);
        this.playPop(now, 260, 620, 0.14, 'sine', 0.16);
        break;
      case 'countdown':
        this.playPop(now, 587, 587, 0.11, 'triangle', 0.2);
        break;
      case 'fight':
        this.playPop(now, 523, 523, 0.16, 'triangle', 0.24);
        this.playPop(now + 0.06, 659, 659, 0.16, 'triangle', 0.24);
        this.playPop(now + 0.12, 784, 1046, 0.28, 'triangle', 0.28);
        break;
      case 'crown':
        // Victory fanfare + joyful crowd cheer (欢呼声)!
        this.playPop(now, 523, 523, 0.13, 'sine', 0.22);
        this.playPop(now + 0.1, 659, 659, 0.13, 'sine', 0.22);
        this.playPop(now + 0.2, 784, 784, 0.13, 'sine', 0.24);
        this.playPop(now + 0.3, 1046, 1046, 0.35, 'triangle', 0.26);
        this.playCheer(now + 0.16, 1.1, 0.2);
        break;
      case 'shutter':
        // Camera shutter click + crowd celebration cheer!
        this.playNoise(now, 0.045, 4200, 0.32);
        this.playNoise(now + 0.065, 0.04, 3400, 0.25);
        this.playPop(now + 0.14, 784, 1046, 0.25, 'sine', 0.22);
        this.playPop(now + 0.24, 1046, 1318, 0.36, 'triangle', 0.24);
        this.playCheer(now + 0.18, 1.25, 0.22);
        break;
      case 'ice_crack':
        this.playBandNoise(now, 0.14, 3400, 2.0, 0.26);
        this.playPop(now + 0.05, 920, 280, 0.22, 'sawtooth', 0.18);
        break;
      case 'ice_split':
        this.playPop(now, 140, 42, 0.45, 'sawtooth', 0.34);
        this.playNoise(now, 0.35, 1900, 0.3);
        break;
      case 'ice_sink':
        this.playPop(now, 320, 120, 0.3, 'triangle', 0.22);
        break;
      case 'water_splash':
        // Authentic cartoon water splash (落水噗通声): bubble plop + frothy spray!
        this.playPop(now, 380, 160, 0.09, 'sine', 0.24);
        this.playPop(now + 0.055, 220, 560, 0.14, 'sine', 0.2);
        this.playBandNoise(now + 0.02, 0.28, 1250, 0.9, 0.28);
        break;
      case 'freeze_death':
      case 'freeze_hit':
        this.playPop(now, 1180, 1760, 0.16, 'sine', 0.24);
        this.playPop(now + 0.06, 1560, 2200, 0.18, 'triangle', 0.2);
        this.playBandNoise(now, 0.14, 4200, 2.2, 0.18);
        break;
      case 'ice_shatter':
        // Crisp glass/ice crystal shatter burst!
        this.playBandNoise(now, 0.16, 5200, 1.8, 0.28);
        this.playPop(now, 1950, 820, 0.12, 'triangle', 0.22);
        this.playPop(now + 0.045, 2480, 1120, 0.13, 'sine', 0.18);
        break;
      case 'overtime':
        // Urgent exciting 60s Overtime Frenzy horn fanfare!
        this.playPop(now, 440, 587, 0.14, 'sawtooth', 0.22);
        this.playPop(now + 0.14, 587, 880, 0.2, 'sawtooth', 0.26);
        this.playPop(now + 0.3, 880, 1174, 0.3, 'triangle', 0.26);
        break;
      case 'emote':
        // Playful cartoon bubble pop-chirp!
        this.playPop(now, 460, 880, 0.09, 'sine', 0.18);
        this.playPop(now + 0.07, 680, 1140, 0.11, 'triangle', 0.16);
        break;
      case 'fan_gust':
        this.playWhoosh(now, 0.35, 320, 1050, 0.2);
        break;
      case 'coffee_scald':
        this.playBandNoise(now, 0.18, 3800, 1.6, 0.24);
        this.playPop(now, 460, 1020, 0.17, 'triangle', 0.24);
        break;
      case 'tomato_alarm':
        for (let i = 0; i < 4; i++) {
          this.playPop(now + i * 0.075, 1320, 1480, 0.06, 'square', 0.15);
        }
        break;
      case 'tomato_smash':
        this.playPop(now, 220, 58, 0.25, 'sawtooth', 0.32);
        this.playNoise(now, 0.12, 1200, 0.24);
        break;
      case 'shredder':
        this.playBandNoise(now, 0.34, 2400, 1.4, 0.28);
        this.playPop(now, 260, 110, 0.32, 'sawtooth', 0.22);
        break;
      case 'airdrop_spawn':
        this.playPop(now, 440, 660, 0.14, 'sine', 0.14);
        break;
      case 'airdrop_open':
        this.playBandNoise(now, 0.06, 3800, 1.5, 0.28);
        this.playPop(now + 0.04, 520, 980, 0.16, 'triangle', 0.22);
        break;
      case 'weapon_pickup':
        this.playPop(now, 380, 640, 0.1, 'triangle', 0.18);
        break;
      case 'keyboard_smash':
        // Crisp Blue-Switch mechanical keyboard tactile clicks + keycap rattle! (青轴键盘声)
        for (let i = 0; i < 4; i++) {
          this.playBandNoise(now + i * 0.022, 0.024, 4800 + (i % 2) * 900, 3.8, 0.26);
          this.playPop(now + i * 0.022, 2600 + i * 180, 1200, 0.022, 'square', 0.11);
        }
        this.playPop(now, 240, 68, 0.22, 'sawtooth', 0.28);
        break;
      case 'pan_clang':
        // Iconic cast-iron frying pan metallic CLANG! (平底锅清脆当当声)
        this.playMetallicPartial(now, 845, 0.44, 0.25, 'triangle');
        this.playMetallicPartial(now, 1340, 0.36, 0.21, 'sine');
        this.playMetallicPartial(now, 2085, 0.28, 0.16, 'sine');
        this.playMetallicPartial(now, 492, 0.48, 0.22, 'square');
        this.playBandNoise(now, 0.04, 3400, 2.0, 0.22);
        break;
      case 'plunger_stick':
        this.playSquish(now, 170, 640, 210, 0.16, 0.28);
        break;
      case 'plunger_pop':
        this.playPop(now, 260, 920, 0.11, 'sine', 0.26);
        break;
      case 'taser_zap':
        // High-voltage electric buzz + crackling arc! (电击滋滋声)
        for (let i = 0; i < 6; i++) {
          this.playPop(now + i * 0.036, 115 + (i % 2) * 48, 95, 0.035, 'sawtooth', 0.22);
          this.playBandNoise(now + i * 0.036, 0.03, 5200, 3.0, 0.2);
        }
        break;
      case 'americano_drink':
        this.playPop(now, 320, 520, 0.09, 'sine', 0.2);
        this.playPop(now + 0.1, 440, 660, 0.11, 'triangle', 0.22);
        this.playPop(now + 0.2, 660, 1046, 0.24, 'triangle', 0.28);
        break;
      case 'black_hole_warning':
        // Sci-fi reactor klaxon siren pulses!
        for (let i = 0; i < 4; i++) {
          this.playPop(now + i * 0.22, 880, 540, 0.17, 'sawtooth', 0.16);
          this.playPop(now + i * 0.22 + 0.06, 440, 660, 0.12, 'triangle', 0.14);
        }
        break;
      case 'black_hole_pull':
        // Deep gravitational sub-bass rumble + eerie vacuum warp sweep!
        this.playPop(now, 140, 42, 0.95, 'sawtooth', 0.28);
        this.playPop(now + 0.05, 62, 195, 0.85, 'sine', 0.24);
        this.playWhoosh(now, 0.85, 920, 160, 0.22);
        break;
      case 'black_hole_swallow':
        // Dramatic pitch-implosion gulp + sub thump!
        this.playPop(now, 960, 52, 0.42, 'sine', 0.3);
        this.playPop(now + 0.08, 420, 38, 0.36, 'sawtooth', 0.24);
        this.playBandNoise(now, 0.26, 1400, 1.8, 0.2);
        break;
      case 'black_hole_collapse':
        // Resonant shockwave release whoosh + clean sci-fi chime!
        this.playWhoosh(now, 0.42, 220, 1650, 0.24);
        this.playPop(now, 180, 64, 0.32, 'triangle', 0.26);
        this.playPop(now + 0.08, 523, 784, 0.22, 'sine', 0.16);
        break;
      case 'trophy_score':
        // Celebratory jackpot ding + fanfare chord + crowd cheer!
        this.playPop(now, 587, 587, 0.11, 'triangle', 0.26);
        this.playPop(now + 0.07, 784, 784, 0.11, 'triangle', 0.26);
        this.playPop(now + 0.14, 1046, 1046, 0.14, 'triangle', 0.28);
        this.playPop(now + 0.22, 1318, 1318, 0.38, 'sine', 0.26);
        this.playCheer(now + 0.1, 1.05, 0.22);
        break;
      case 'trophy_coop':
        // Upbeat teamwork power-up chime!
        this.playPop(now, 523, 659, 0.09, 'triangle', 0.2);
        this.playPop(now + 0.075, 659, 988, 0.14, 'triangle', 0.22);
        break;
      case 'trophy_respawn':
        // Magical golden sparkle chime!
        this.playPop(now, 784, 1174, 0.13, 'sine', 0.18);
        this.playPop(now + 0.08, 1046, 1568, 0.18, 'sine', 0.16);
        break;
      case 'golden_overtime':
        // Electrifying Golden Overtime sudden-death horn!
        this.playPop(now, 392, 587, 0.16, 'sawtooth', 0.26);
        this.playPop(now + 0.16, 587, 880, 0.18, 'sawtooth', 0.28);
        this.playPop(now + 0.32, 880, 1174, 0.38, 'triangle', 0.3);
        break;
      case 'perfect_dodge':
        // Crisp sparkling Perfect Dodge chime + airy slip whoosh!
        this.playWhoosh(now, 0.12, 800, 2600, 0.16);
        this.playPop(now, 880, 1318, 0.12, 'sine', 0.22);
        this.playPop(now + 0.055, 1318, 1760, 0.18, 'triangle', 0.2);
        break;
      case 'heavy_punch':
        // Thundering Charged Haymaker slam!
        this.playPop(now, 240, 44, 0.28, 'sawtooth', 0.34);
        this.playSquish(now + 0.015, 520, 170, 88, 0.19, 0.28);
        this.playNoise(now, 0.14, 1500, 0.26);
        break;
      case 'back_throw':
        // Dramatic over-the-shoulder wrestling throw whoosh + thump!
        this.playWhoosh(now, 0.18, 320, 1800, 0.22);
        this.playPop(now + 0.04, 210, 58, 0.22, 'triangle', 0.28);
        break;
      case 'edge_stomp':
        // Snappy downward foot stomp crunch!
        this.playPop(now, 195, 52, 0.18, 'square', 0.26);
        this.playNoise(now, 0.09, 1100, 0.24);
        break;
      case 'deflect':
        // Iconic baseball home-run metallic bat CRACK-PING!
        this.playMetallicPartial(now, 1080, 0.38, 0.28, 'triangle');
        this.playMetallicPartial(now, 1690, 0.32, 0.22, 'sine');
        this.playMetallicPartial(now, 2540, 0.22, 0.15, 'sine');
        this.playBandNoise(now, 0.05, 3800, 2.2, 0.26);
        break;
      case 'electric_chain':
        // Snappy electric puddle arc crackle!
        for (let i = 0; i < 4; i++) {
          this.playPop(now + i * 0.032, 160 + (i % 2) * 70, 105, 0.03, 'sawtooth', 0.2);
          this.playBandNoise(now + i * 0.032, 0.028, 5600, 3.4, 0.2);
        }
        break;
      case 'coffee_thaw':
        // Warm steamy hiss + cheerful ice-break pop!
        this.playBandNoise(now, 0.22, 3400, 1.4, 0.22);
        this.playPop(now + 0.04, 520, 980, 0.16, 'sine', 0.22);
        break;
      case 'boba_drink':
        // Happy bubbly boba straw slurp + healing sparkle chord!
        this.playSquish(now, 240, 620, 380, 0.11, 0.2);
        this.playPop(now + 0.09, 587, 784, 0.14, 'sine', 0.22);
        this.playPop(now + 0.16, 784, 1174, 0.22, 'triangle', 0.24);
        break;
      case 'spectator_bounty':
        // Rewarding biscuit coin ding-ding!
        this.playPop(now, 988, 988, 0.09, 'sine', 0.22);
        this.playPop(now + 0.075, 1318, 1318, 0.2, 'triangle', 0.24);
        break;
    }
  }

  private playSquish(
    startTime: number,
    f1: number,
    fPeak: number,
    fEnd: number,
    duration: number,
    volume: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f1, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, fPeak), startTime + duration * 0.35);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, fEnd), startTime + duration);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playMetallicPartial(
    startTime: number,
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.96, startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  private playWhoosh(
    startTime: number,
    duration: number,
    startHz: number,
    endHz: number,
    volume: number
  ): void {
    if (!this.ctx) return;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.8, startTime);
    filter.frequency.setValueAtTime(startHz, startTime);
    filter.frequency.exponentialRampToValueAtTime(endHz, startTime + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + duration * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(startTime);
  }

  private playCheer(startTime: number, duration: number, volume: number): void {
    if (!this.ctx) return;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    // Two formant bandpass filters emulate an excited studio crowd cheering!
    for (const [hz, q] of [
      [1150, 2.2],
      [2300, 2.8],
    ]) {
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(hz * 0.85, startTime);
      filter.frequency.linearRampToValueAtTime(hz * 1.12, startTime + duration * 0.45);
      filter.frequency.linearRampToValueAtTime(hz * 0.92, startTime + duration);
      filter.Q.setValueAtTime(q, startTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume * 0.65, startTime + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(startTime);
    }
  }

  private playPop(
    startTime: number,
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playBandNoise(
    startTime: number,
    duration: number,
    centerHz: number,
    q: number,
    volume: number
  ): void {
    if (!this.ctx) return;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerHz, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(startTime);
  }

  private playNoise(startTime: number, duration: number, cutoffHz: number, volume: number): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(startTime);
  }
}
