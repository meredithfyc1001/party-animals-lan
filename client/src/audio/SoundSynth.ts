import type { CosmeticRarity } from '@shared/cosmetics';
import type { CombatEventKind } from '@shared/protocol';

const STORAGE_MUTED_KEY = 'party_animals_muted';
const STORAGE_BGM_MUTED_KEY = 'party_animals_bgm_muted';

export type BgmMood = 'lobby' | 'fighting' | 'overtime' | 'silent';

// Musical note frequencies (C Major / Pentatonic Party Scale — warm, cheerful, never harsh!)
const NOTE_HZ: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// 1) Lobby: Relaxed tea-room slacking marimba groove (16 steps, 96 BPM eighth-notes)
const LOBBY_MELODY: (string | null)[] = [
  'E4', null, 'G4', null, 'A4', null, 'G4', 'E4',
  'D4', null, 'E4', null, 'C4', null, null, null,
  'F4', null, 'A4', null, 'G4', null, 'E4', 'D4',
  'E4', null, 'G4', 'A4', 'G4', null, null, null,
];
const LOBBY_BASS: (string | null)[] = [
  'C3', null, null, 'G3', 'A3', null, null, 'E3',
  'F3', null, null, 'C3', 'G3', null, 'D3', null,
  'F3', null, null, 'C3', 'E3', null, null, 'B3',
  'D3', null, 'G3', null, 'C3', null, 'G3', null,
];

// 2) Fighting / Podium Brawl: Comical bouncy party brawl marimba & playful bass (32 steps, 122 BPM)
const FIGHT_MELODY: (string | null)[] = [
  'C5', null, 'E5', 'G5', 'E5', null, 'D5', 'C5',
  'A4', 'C5', 'D5', null, 'C5', null, 'G4', null,
  'F4', 'A4', 'C5', null, 'D5', 'C5', 'A4', 'G4',
  'E4', 'G4', 'C5', 'D5', 'E5', null, 'D5', null,
];
const FIGHT_BASS: (string | null)[] = [
  'C3', null, 'G3', null, 'C3', null, 'G3', 'A3',
  'A3', null, 'E3', null, 'A3', null, 'E3', 'G3',
  'F3', null, 'C3', null, 'F3', null, 'G3', null,
  'C3', 'E3', 'G3', null, 'G3', null, 'D3', 'G3',
];

// 3) Overtime / Golden Overtime: +18% faster (144 BPM) energetic & urgent party sprint!
const OVERTIME_MELODY: (string | null)[] = [
  'G5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'E5',
  'C5', 'D5', 'E5', 'G5', 'E5', null, 'D5', 'C5',
  'A4', 'C5', 'D5', 'E5', 'G5', 'E5', 'D5', 'C5',
  'D5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', null,
];
const OVERTIME_BASS: (string | null)[] = [
  'C3', 'G3', 'C3', 'G3', 'A3', 'E3', 'A3', 'E3',
  'F3', 'C3', 'F3', 'C3', 'G3', 'D3', 'G3', 'B3',
  'A3', 'E3', 'A3', 'E3', 'F3', 'C3', 'F3', 'C3',
  'G3', 'D3', 'G3', 'A3', 'G3', 'D3', 'G3', 'B3',
];

/**
 * Procedural Web Audio Synthesizer for comical Party Animals sound effects
 * + Warm 3-state procedural Party BGM (Marimba + Plucked Bass + Light Percussion):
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
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private bgmNoiseBuf: AudioBuffer | null = null;
  private bgmSchedulerId: number | null = null;
  private bgmNextNoteTime = 0;
  private bgmStepIndex = 0;
  private bgmMood: BgmMood = 'lobby';

  public muted = false;
  public bgmMuted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(STORAGE_MUTED_KEY) === '1';
      this.bgmMuted = localStorage.getItem(STORAGE_BGM_MUTED_KEY) === '1';
    } catch {
      this.muted = false;
      this.bgmMuted = false;
    }
  }

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.initBgmBus();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.syncBgmGain();
        this.ensureBgmScheduler();
      });
    } else if (this.ctx && this.ctx.state === 'running') {
      this.syncBgmGain();
      this.ensureBgmScheduler();
    }
  }

  private initBgmBus(): void {
    if (!this.ctx || this.bgmGain) return;
    this.bgmFilter = this.ctx.createBiquadFilter();
    this.bgmFilter.type = 'lowpass';
    this.bgmFilter.frequency.value = 3400;
    this.bgmFilter.Q.value = 0.7;

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.0001;

    this.bgmFilter.connect(this.bgmGain);
    this.bgmGain.connect(this.ctx.destination);

    // Pre-build a short soft noise buffer for gentle shaker/brush percussion (zero per-step allocation!)
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * 0.06));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    this.bgmNoiseBuf = buf;
  }

  private targetBgmVolume(): number {
    if (this.muted || this.bgmMuted || this.bgmMood === 'silent') return 0;
    if (this.bgmMood === 'lobby') return 0.14;
    if (this.bgmMood === 'overtime') return 0.22;
    return 0.19;
  }

  private syncBgmGain(): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const target = this.targetBgmVolume();
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.12);
    if (this.bgmFilter) {
      const cutoff =
        this.bgmMood === 'lobby' ? 2500 : this.bgmMood === 'overtime' ? 4200 : 3400;
      this.bgmFilter.frequency.setTargetAtTime(cutoff, now, 0.2);
    }
  }

  setBgmState(mood: BgmMood): void {
    if (this.bgmMood === mood) return;
    this.bgmMood = mood;
    this.syncBgmGain();
    this.ensureBgmScheduler();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_MUTED_KEY, this.muted ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    this.syncBgmGain();
    return this.muted;
  }

  toggleBgmMute(): boolean {
    this.unlock();
    this.bgmMuted = !this.bgmMuted;
    try {
      localStorage.setItem(STORAGE_BGM_MUTED_KEY, this.bgmMuted ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    this.syncBgmGain();
    if (!this.bgmMuted) {
      this.ensureBgmScheduler();
    }
    return this.bgmMuted;
  }

  private ensureBgmScheduler(): void {
    if (!this.ctx || this.bgmSchedulerId !== null) return;
    this.bgmNextNoteTime = this.ctx.currentTime + 0.08;
    this.bgmSchedulerId = window.setInterval(() => {
      this.tickBgmScheduler();
    }, 45);
  }

  private tickBgmScheduler(): void {
    if (!this.ctx || !this.bgmFilter || this.ctx.state !== 'running') return;
    if (this.muted || this.bgmMuted || this.bgmMood === 'silent') {
      // Keep clock synced while silent so resuming never fires a burst of catch-up notes!
      this.bgmNextNoteTime = this.ctx.currentTime + 0.08;
      return;
    }

    const bpm =
      this.bgmMood === 'lobby' ? 96 : this.bgmMood === 'overtime' ? 144 : 122;
    const stepSec = 60 / bpm / 2; // Eighth-note step duration

    // If tab was backgrounded, snap schedule pointer forward cleanly
    if (this.bgmNextNoteTime < this.ctx.currentTime - 0.15) {
      this.bgmNextNoteTime = this.ctx.currentTime + 0.05;
    }

    const lookAhead = 0.14;
    while (this.bgmNextNoteTime < this.ctx.currentTime + lookAhead) {
      this.scheduleBgmStep(this.bgmStepIndex, this.bgmNextNoteTime, stepSec);
      this.bgmStepIndex = (this.bgmStepIndex + 1) % 32;
      this.bgmNextNoteTime += stepSec;
    }
  }

  private scheduleBgmStep(step: number, time: number, stepSec: number): void {
    if (!this.ctx || !this.bgmFilter) return;
    const mood = this.bgmMood;

    const melodyArr =
      mood === 'lobby' ? LOBBY_MELODY : mood === 'overtime' ? OVERTIME_MELODY : FIGHT_MELODY;
    const bassArr =
      mood === 'lobby' ? LOBBY_BASS : mood === 'overtime' ? OVERTIME_BASS : FIGHT_BASS;

    const melNote = melodyArr[step % melodyArr.length];
    const bassNote = bassArr[step % bassArr.length];

    if (melNote && NOTE_HZ[melNote]) {
      const accent = step % 4 === 0 ? 1.1 : 0.88;
      const melVol = mood === 'lobby' ? 0.24 : mood === 'overtime' ? 0.3 : 0.28;
      this.playMarimbaNote(time, NOTE_HZ[melNote], stepSec * 1.45, melVol * accent);
    }

    if (bassNote && NOTE_HZ[bassNote]) {
      const bassVol = mood === 'lobby' ? 0.26 : mood === 'overtime' ? 0.34 : 0.3;
      this.playPluckBass(time, NOTE_HZ[bassNote], stepSec * 1.35, bassVol);
    }

    // Light percussion: cozy brush in lobby, bouncy groove in fighting, tight urgent rhythm in overtime!
    if (mood === 'lobby') {
      if (step % 4 === 0) {
        this.playSoftKick(time, 0.14);
      } else if (step % 4 === 2) {
        this.playSoftShaker(time, 0.055);
      }
    } else if (mood === 'fighting') {
      if (step % 4 === 0) {
        this.playSoftKick(time, 0.24);
      }
      if (step % 4 === 2) {
        this.playSoftShaker(time, 0.11);
      } else if (step % 2 === 1) {
        this.playSoftShaker(time, 0.045);
      }
    } else if (mood === 'overtime') {
      if (step % 2 === 0) {
        this.playSoftKick(time, step % 4 === 0 ? 0.28 : 0.16);
      }
      this.playSoftShaker(time, step % 2 === 1 ? 0.13 : 0.07);
    }
  }

  private playMarimbaNote(startTime: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.bgmFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0008, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.max(0.08, dur));

    osc.connect(gain);
    gain.connect(this.bgmFilter);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);

    // Subtle wooden bar strike overtone (4x harmonic, ultra-short 28ms knock)
    const click = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    click.type = 'sine';
    click.frequency.setValueAtTime(Math.min(3600, freq * 3.98), startTime);
    clickGain.gain.setValueAtTime(vol * 0.16, startTime);
    clickGain.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.028);
    click.connect(clickGain);
    clickGain.connect(this.bgmFilter);
    click.start(startTime);
    click.stop(startTime + 0.032);
  }

  private playPluckBass(startTime: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.bgmFilter) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, startTime);
    lp.frequency.exponentialRampToValueAtTime(220, startTime + dur);

    gain.gain.setValueAtTime(0.0008, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.max(0.09, dur));

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.bgmFilter);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  private playSoftKick(startTime: number, vol: number): void {
    if (!this.ctx || !this.bgmFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, startTime);
    osc.frequency.exponentialRampToValueAtTime(46, startTime + 0.09);

    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.11);

    osc.connect(gain);
    gain.connect(this.bgmFilter);
    osc.start(startTime);
    osc.stop(startTime + 0.12);
  }

  private playSoftShaker(startTime: number, vol: number): void {
    if (!this.ctx || !this.bgmFilter || !this.bgmNoiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.bgmNoiseBuf;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2400, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.048);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.bgmFilter);
    src.start(startTime);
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
      case 'submarine_alarm':
        // Authentic resonant naval submarine sonar PING + dive klaxon!
        this.playPop(now, 1280, 1272, 0.58, 'sine', 0.28);
        this.playPop(now + 0.24, 1280, 1272, 0.42, 'sine', 0.16);
        this.playPop(now + 0.06, 260, 185, 0.38, 'sawtooth', 0.16);
        break;
      case 'steam_warning':
        // Pressurized hiss warning before missile silo steam eruption
        this.playBandNoise(now, 0.24, 3400, 1.8, 0.18);
        this.playPop(now, 740, 880, 0.12, 'triangle', 0.14);
        break;
      case 'steam_blast':
        // High-pressure white steam jet burst!
        this.playWhoosh(now, 0.44, 650, 3200, 0.3);
        this.playBandNoise(now, 0.36, 2200, 0.9, 0.28);
        this.playPop(now, 210, 75, 0.2, 'triangle', 0.22);
        break;
      case 'ball_kick':
        // Crisp bouncy arcade soccer thump!
        this.playPop(now, 210, 72, 0.14, 'triangle', 0.28);
        this.playSquish(now, 320, 480, 140, 0.1, 0.16);
        break;
      case 'ball_super_shot':
        // Blazing Dropkick Super-Shot sonic cannon boom!
        this.playPop(now, 320, 44, 0.32, 'sawtooth', 0.34);
        this.playWhoosh(now, 0.26, 480, 2900, 0.28);
        this.playPop(now + 0.04, 784, 1568, 0.18, 'triangle', 0.22);
        break;
      case 'ball_overload':
        // High-voltage Shock Ball overload explosion!
        this.playPop(now, 150, 34, 0.42, 'sawtooth', 0.36);
        for (let i = 0; i < 6; i++) {
          this.playPop(now + i * 0.032, 130 + (i % 2) * 65, 92, 0.03, 'sawtooth', 0.24);
          this.playBandNoise(now + i * 0.032, 0.03, 5200, 3.2, 0.22);
        }
        break;
      case 'goal_scored':
        // Stadium GOAL airhorn + victory fanfare + roaring crowd cheer!
        this.playPop(now, 349, 349, 0.55, 'sawtooth', 0.22);
        this.playPop(now, 440, 440, 0.55, 'sawtooth', 0.18);
        this.playPop(now + 0.1, 523, 523, 0.14, 'triangle', 0.26);
        this.playPop(now + 0.18, 659, 659, 0.14, 'triangle', 0.26);
        this.playPop(now + 0.26, 784, 1046, 0.38, 'triangle', 0.3);
        this.playCheer(now + 0.08, 1.35, 0.26);
        break;
      case 'own_goal':
        // Comical sad trombone wah-wah-waaah + laugh pop!
        this.playPop(now, 392, 370, 0.16, 'sawtooth', 0.22);
        this.playPop(now + 0.17, 370, 349, 0.16, 'sawtooth', 0.22);
        this.playPop(now + 0.34, 349, 260, 0.42, 'sawtooth', 0.24);
        this.playCheer(now + 0.12, 0.85, 0.16);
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
      case 'final_blow':
        // Dramatic cinematic Final Blow sub-drop + resonant hero chord!
        this.playPop(now, 155, 34, 0.62, 'sawtooth', 0.34);
        this.playPop(now, 92, 36, 0.72, 'sine', 0.36);
        this.playWhoosh(now, 0.38, 1200, 220, 0.22);
        this.playPop(now + 0.06, 523, 523, 0.42, 'triangle', 0.2);
        this.playPop(now + 0.14, 784, 1046, 0.54, 'sine', 0.22);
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
