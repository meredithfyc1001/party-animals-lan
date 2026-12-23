import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import RAPIER from '@dimforge/rapier3d-compat';
import {
  ARENA_HALF_SIZE,
  BLACK_HOLE_HALF_SIZE,
  OFFICE_DESK_HALF_X,
  OFFICE_DESK_HALF_Z,
  PHYSICS_HZ,
  SPECTATOR_BOUNTY_BISCUITS,
  SUBMARINE_HALF_X,
  SUBMARINE_HALF_Z,
} from '@shared/constants';
import type { CosmeticLoadout, SpeciesId } from '@shared/cosmetics';
import type { ControlScheme, MatchPhase, SpectatorItemKind } from '@shared/protocol';
import { createProceduralAnimal, type ProceduralAnimalRig } from './character/AnimalBuilder';
import { buildTestArena } from './render/ArenaBuilder';
import { setPlushTextureAnisotropy } from './render/PlushShader';
import {
  createLandingWarningRing,
  createPropVisual,
  createSpectatorReticle,
  type LandingWarningVisual,
  type PropVisual,
} from './render/PropVisuals';
import { EffectsManager } from './render/EffectsManager';
import { SoundSynth } from './audio/SoundSynth';
import { InputManager } from './input/InputManager';
import { NetClient } from './net/NetClient';
import { HudOverlay } from './ui/HudOverlay';
import { LobbyAndMatchUI } from './ui/LobbyAndMatchUI';

const STORAGE_QUALITY_KEY = 'party_animals_quality';

async function startClient(): Promise<void> {
  // Initialize Rapier WASM module upfront per GDD architecture contract
  await RAPIER.init();

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const worldOverlay = document.getElementById('world-overlay') as HTMLElement;

  let qualityMode: 'high' | 'low' = 'high';
  try {
    if (localStorage.getItem(STORAGE_QUALITY_KEY) === 'low') {
      qualityMode = 'low';
    }
  } catch {
    qualityMode = 'high';
  }

  // 1. Three.js Renderer (preserveDrawingBuffer: true enables crisp Polaroid photo capture!)
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const maxAnisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  setPlushTextureAnisotropy(maxAnisotropy);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9BE0FF');
  scene.fog = new THREE.Fog('#BFEAFF', 38, 108);

  // PBR Studio Environment Reflection Map (PMREMGenerator + RoomEnvironment)
  // Gives 24K gold skins, golden trophies, gummy candy, clearcoat ice, oak desk & reactor steel rich specular reflections!
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.7;
  roomEnv.dispose();
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / window.innerHeight,
    0.1,
    240
  );
  camera.position.set(0, 14.4, 19.2);
  camera.lookAt(0, 0.5, 0);

  // Upgraded Three-Point + Hemisphere PBR Lighting calibrated for expanded 20m x 20m maps
  const hemiLight = new THREE.HemisphereLight('#EBF7FF', '#6F9FC8', 0.84);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFF3DA', 1.48);
  sunLight.position.set(14, 24, 15);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 72;
  const shadowExtent = 20;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.024;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#FFD2A6', 0.58);
  rimLight.position.set(-14, 11, -15);
  scene.add(rimLight);

  // Lightweight Selective Bloom Post-Processing (high threshold 0.94 so sunny surfaces NEVER wash out!)
  // Uses MSAA HalfFloat render target & OutputPass to keep edges sharp and Polaroid toDataURL crisp!
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  try {
    const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      type: THREE.HalfFloatType,
      samples: renderer.capabilities.isWebGL2 ? 4 : 0,
    });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    composer.setSize(window.innerWidth, window.innerHeight);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.18, // gentle selective glow strength
      0.36, // soft radius
      0.94 // high threshold: only bright emissives (trophy, black hole, arcs, neon, hit stars) glow!
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch {
    composer = null;
    bloomPass = null;
  }

  // 2. Build Dynamic-Theme 2K Cliffside Arena + Festive 3-Tier Podium Stage
  const arena = buildTestArena(maxAnisotropy);
  scene.add(arena.group);

  // 3D Spectator Aim Reticle
  const reticle = createSpectatorReticle();
  scene.add(reticle.group);

  // 3. Systems
  const audio = new SoundSynth();
  const effects = new EffectsManager(scene, worldOverlay);
  const input = new InputManager(canvas);
  const unlockAudio = () => audio.unlock();
  input.onInteraction = unlockAudio;
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });

  const net = new NetClient();

  let useBloom = qualityMode === 'high';
  const applyQualityMode = (mode: 'high' | 'low') => {
    qualityMode = mode;
    useBloom = mode === 'high';
    const dpr = mode === 'high' ? Math.min(window.devicePixelRatio, 2) : 1;
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);

    const shadowRes = mode === 'high' ? 2048 : 512;
    if (sunLight.shadow.mapSize.x !== shadowRes) {
      sunLight.shadow.mapSize.set(shadowRes, shadowRes);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }

    if (composer) {
      composer.setPixelRatio(dpr);
      composer.setSize(window.innerWidth, window.innerHeight);
    }
    if (bloomPass) {
      bloomPass.setSize(window.innerWidth, window.innerHeight);
    }
    renderer.setRenderTarget(null);
    arena.setQualityMode(mode);
    effects.setQualityMode(mode);

    try {
      localStorage.setItem(STORAGE_QUALITY_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };
  applyQualityMode(qualityMode);

  let currentScheme: ControlScheme = 'mouse-keyboard';
  const hud = new HudOverlay({
    initialMuted: audio.muted,
    initialBgmMuted: audio.bgmMuted,
    initialQuality: qualityMode,
    onToggleQuality: () => {
      const next: 'high' | 'low' = qualityMode === 'high' ? 'low' : 'high';
      applyQualityMode(next);
      lobbyUi.showToast(
        next === 'low'
          ? '⚡ 已热切换至【流畅画质】：跳过辉光后处理 · 1x 像素比 · 轻薄本省电稳 60FPS！'
          : '✨ 已热切换至【高清画质】：开启微辉光 · 2K 柔和阴影 · 完整环境粒子！'
      );
      return next;
    },
    onToggleScheme: () => {
      currentScheme = currentScheme === 'mouse-keyboard' ? 'keyboard-only' : 'mouse-keyboard';
      input.setScheme(currentScheme);
      return currentScheme;
    },
    onToggleBgmMute: () => {
      const muted = audio.toggleBgmMute();
      lobbyUi.showToast(muted ? '🎵 已关闭背景音乐（保留打击音效）' : '🎵 已开启派对动态背景音乐！');
      return muted;
    },
    onToggleMute: () => audio.toggleMute(),
    onReturnLobby: () => net.send({ type: 'return_lobby' }),
  });

  const spectatorTarget = new THREE.Vector3(0, 0, 0);
  const SPEC_ITEMS: SpectatorItemKind[] = ['banana', 'bomb', 'salted_fish'];

  const lobbyUi = new LobbyAndMatchUI({
    onChangeNickname: (name) => {
      net.preferredNickname = name;
      const savedCos = lobbyUi.getSavedCosmetics();
      net.send({ type: 'join', name, species: savedCos.species, loadout: savedCos.loadout });
    },
    onChangeCosmetics: (species, loadout) => {
      net.preferredSpecies = species;
      net.preferredLoadout = { ...loadout };
      net.send({ type: 'update_cosmetics', species, loadout });
    },
    onUpdateConfig: (patch) => net.send({ type: 'update_config', ...patch }),
    onAddBot: () => net.send({ type: 'add_bot' }),
    onRemoveBot: (botId) => net.send({ type: 'remove_bot', botId }),
    onSetTeam: (teamId, targetId) => net.send({ type: 'set_team', teamId, targetId }),
    onSetReady: (ready) => net.send({ type: 'set_ready', ready }),
    onSetSpectating: (spectating) => net.send({ type: 'set_spectating', spectating }),
    onStartMatch: () => net.send({ type: 'start_match' }),
    onPlayAgain: () => net.send({ type: 'play_again' }),
    onReturnLobby: () => net.send({ type: 'return_lobby' }),
    onSelectSpectatorItem: () => {},
    onPlayUiSfx: (kind, rarity) => audio.playUiSfx(kind, rarity),
  });

  input.onSpectatorSelectItem = (idx) => {
    lobbyUi.setSpectatorItem(SPEC_ITEMS[idx]);
  };
  input.onSpectatorFire = () => {
    net.send({
      type: 'spectator_throw',
      item: lobbyUi.selectedSpectatorItem,
      targetX: Math.round(spectatorTarget.x * 100) / 100,
      targetZ: Math.round(spectatorTarget.z * 100) / 100,
    });
  };
  input.onEmote = (emoteId) => {
    net.send({ type: 'emote', emoteId });
  };

  let lastPhase: MatchPhase = 'lobby';
  let pendingPhotoCapture = false;

  net.onWelcome = (welcome) => {
    const lanUrl = welcome.lanUrls.find((u) => !u.includes('localhost')) ?? welcome.lanUrls[0];
    hud.setConnectionStatus(true, lanUrl);
    if (welcome.reconnected) {
      lobbyUi.showToast('📡 45秒内无缝重连成功！已自动恢复你的原身份、队伍与皇冠！');
    }
  };
  net.onRoomState = (room) => {
    arena.setMapTheme(room.mapId);
    const isPodium = room.phase === 'podium_brawl' || room.phase === 'podium_photo';
    arena.setStageMode(isPodium ? 'podium' : room.mode === 'brawl_ball' ? 'stadium' : 'arena');

    if (room.phase !== lastPhase) {
      if (room.phase === 'lobby' || room.phase === 'round_intro' || room.phase === 'podium_brawl') {
        effects.clear();
        hud.clearKillFeed();
      }
      if (room.phase === 'podium_photo') {
        pendingPhotoCapture = true;
        effects.hitstopTimer = 0;
        effects.shakeAmount = 0;
      }
    }
    lastPhase = room.phase;

    const isHost = room.hostId === net.playerId;
    hud.setHostBackLobbyVisible(isHost && room.phase !== 'lobby' && room.phase !== 'podium_photo');
    lobbyUi.updateRoomState(room, net.playerId);
  };
  net.onStatusChange = (connected) => {
    const lanUrl = net.lanUrls.find((u) => !u.includes('localhost')) ?? net.lanUrls[0];
    hud.setConnectionStatus(connected, lanUrl);
  };

  net.connect(lobbyUi.getSavedNickname(), lobbyUi.getSavedCosmetics());

  // 4. Dynamic Entity Visual Pools
  const rigs = new Map<string, ProceduralAnimalRig>();
  const propVisuals = new Map<string, PropVisual>();
  const landingWarnings = new Map<string, LandingWarningVisual>();
  const underdogSparkTimers = new Map<string, number>();

  const ensureRig = (
    id: string,
    accentColor: string,
    species: SpeciesId,
    loadout?: CosmeticLoadout
  ): ProceduralAnimalRig => {
    let rig = rigs.get(id);
    if (rig && rig.species !== species) {
      scene.remove(
        rig.root,
        rig.leftArmMesh,
        rig.leftHandBall,
        rig.rightArmMesh,
        rig.rightHandBall,
        rig.chargeRing,
        rig.shadowBlob
      );
      rig.dispose();
      rigs.delete(id);
      rig = undefined;
    }
    if (!rig) {
      rig = createProceduralAnimal(accentColor, species, loadout);
      scene.add(
        rig.root,
        rig.leftArmMesh,
        rig.leftHandBall,
        rig.rightArmMesh,
        rig.rightHandBall,
        rig.chargeRing,
        rig.shadowBlob
      );
      rigs.set(id, rig);
    }
    return rig;
  };

  const ensurePropVisual = (
    id: string,
    kind: Parameters<typeof createPropVisual>[0],
    radius: number
  ): PropVisual => {
    let pv = propVisuals.get(id);
    if (!pv || pv.kind !== kind) {
      if (pv) {
        scene.remove(pv.root);
        pv.dispose();
      }
      pv = createPropVisual(kind, radius);
      scene.add(pv.root);
      propVisuals.set(id, pv);
    }
    return pv;
  };

  // Resize handler
  window.addEventListener('resize', () => {
    const dpr = qualityMode === 'high' ? Math.min(window.devicePixelRatio, 2) : 1;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) {
      composer.setPixelRatio(dpr);
      composer.setSize(window.innerWidth, window.innerHeight);
    }
    if (bloomPass) {
      bloomPass.setSize(window.innerWidth, window.innerHeight);
    }
  });

  // 5. Fixed 60Hz Input Upload Timer
  let localPlayerPos: THREE.Vector3 | null = null;
  window.setInterval(() => {
    if (!net.connected) return;
    const sampled = input.sample(camera, localPlayerPos);
    net.sendInput(
      sampled.moveX,
      sampled.moveZ,
      sampled.aimYaw,
      sampled.useAimYaw,
      sampled.flags
    );
  }, Math.round(1000 / PHYSICS_HZ));

  // 6. Main 60+ FPS Smooth Interpolated Render Loop
  const camTarget = new THREE.Vector3(0, 0.5, 0);
  const desiredCamTarget = new THREE.Vector3(0, 0.5, 0);
  const desiredCamPos = new THREE.Vector3(0, 14.4, 19.2);

  let lastFrameMs = performance.now();
  let fpsSmooth = 60;
  let perfUiTimer = 0;

  const animate = (nowMs: number) => {
    requestAnimationFrame(animate);

    const rawDt = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    const timeSec = nowMs / 1000;

    if (rawDt > 0.0001) {
      fpsSmooth = fpsSmooth * 0.92 + (1 / rawDt) * 0.08;
    }

    const worldState = net.getInterpolatedWorld(nowMs);
    const phase: MatchPhase = worldState?.phase ?? net.roomState?.phase ?? 'lobby';
    const phaseTimer = worldState?.phaseTimer ?? net.roomState?.phaseTimer ?? 0;

    // Sync 3-state procedural Party BGM (Lobby lounge / Fighting party / +18% Overtime sprint!)
    if (phase === 'lobby' || phase === 'podium_photo') {
      audio.setBgmState('lobby');
    } else if (
      phase === 'fighting' &&
      (worldState?.overtimeActive || worldState?.goldenOvertime)
    ) {
      audio.setBgmState('overtime');
    } else {
      audio.setBgmState('fighting');
    }

    // Drain & play combat/match events + push live Kill Feed pills!
    const events = net.drainEvents();
    for (const evt of events) {
      audio.playEvent(evt.kind);
      effects.handleEvent(evt, net.playerId);
      if (
        evt.killFeed &&
        (phase === 'fighting' || phase === 'round_end' || phase === 'podium_brawl')
      ) {
        hud.pushKillFeed(evt.killFeed);
      }
      if (evt.kind === 'spectator_bounty' && evt.attackerId && evt.attackerId === net.playerId) {
        lobbyUi.wardrobeStore.addBiscuits(SPECTATOR_BOUNTY_BISCUITS);
        lobbyUi.showToast(
          evt.label?.includes('黄金巨弹')
            ? `🌟 场外三连狙击！+${SPECTATOR_BOUNTY_BISCUITS}🍪 且下一发自动升级为超级黄金巨弹！`
            : `👻 场外精准狙击! +${SPECTATOR_BOUNTY_BISCUITS}🍪 摸鱼小饼干已入账！`
        );
      }
    }

    const slowMoActive = Boolean(worldState?.slowMo?.active);
    const slowMoScale = slowMoActive ? (worldState?.slowMo?.scale ?? 0.25) : 1.0;
    hud.setSlowMoOverlay(slowMoActive);

    // Hitstop brief freeze frames on heavy local impacts (or slow-mo scale / total freeze on podium_photo!)
    const worldDt =
      phase === 'podium_photo'
        ? 0
        : effects.hitstopTimer > 0
          ? rawDt * 0.12
          : rawDt * slowMoScale;

    if (phase !== 'podium_photo') {
      const myChar = worldState?.characters.find((c) => c.id === net.playerId);
      const highlightGoalTeam =
        worldState?.gameMode === 'trophy_heist' &&
        myChar &&
        myChar.snap.grabKind === 'prop' &&
        myChar.snap.grabTargetId &&
        worldState.props.some(
          (p) =>
            p.id === myChar.snap.grabTargetId &&
            (p.kind === 'golden_trophy' || p.kind === 'slacker_pouch')
        )
          ? myChar.snap.teamId
          : null;
      arena.update(
        timeSec,
        worldDt,
        worldState?.mapState,
        worldState?.gameMode === 'trophy_heist' ? worldState.trophyGoalZones : undefined,
        highlightGoalTeam
      );
    }

    if (worldState) {
      arena.setMapTheme(worldState.mapId);
      const isPodiumStage = phase === 'podium_brawl' || phase === 'podium_photo';
      const isStadiumStage = !isPodiumStage && worldState.gameMode === 'brawl_ball';
      if (isPodiumStage || isStadiumStage) {
        (scene.background as THREE.Color).set(isStadiumStage ? '#7DD3FC' : '#9BE0FF');
        (scene.fog as THREE.Fog).color.set(isStadiumStage ? '#BAE6FD' : '#BFEAFF');
        scene.environmentIntensity = 0.76;
        hemiLight.color.set('#F5FBFF');
        hemiLight.groundColor.set(isStadiumStage ? '#3B8A57' : '#80B8DE');
        hemiLight.intensity = 0.88;
        sunLight.intensity = 1.5;
        rimLight.color.set(isStadiumStage ? '#FFE5B4' : '#FFD6A5');
        rimLight.intensity = 0.6;
        if (bloomPass) bloomPass.strength = isStadiumStage ? 0.22 : 0.16;
      } else if (worldState.mapId === 'broken_ice') {
        (scene.background as THREE.Color).set('#B5E6FF');
        (scene.fog as THREE.Fog).color.set('#D2F1FF');
        scene.environmentIntensity = 0.76;
        hemiLight.color.set('#ECFAFF');
        hemiLight.groundColor.set('#5AA8D6');
        hemiLight.intensity = 0.84;
        sunLight.intensity = 1.42;
        rimLight.color.set('#A8E6FF');
        rimLight.intensity = 0.6;
        if (bloomPass) bloomPass.strength = 0.17;
      } else if (worldState.mapId === 'office_desk') {
        (scene.background as THREE.Color).set('#E7E0D3');
        (scene.fog as THREE.Fog).color.set('#EFE8DC');
        scene.environmentIntensity = 0.68;
        hemiLight.color.set('#FFF8EB');
        hemiLight.groundColor.set('#9E8B76');
        hemiLight.intensity = 0.82;
        sunLight.intensity = 1.45;
        rimLight.color.set('#FFD5A5');
        rimLight.intensity = 0.56;
        if (bloomPass) bloomPass.strength = 0.16;
      } else if (worldState.mapId === 'black_hole') {
        (scene.background as THREE.Color).set('#0E1326');
        (scene.fog as THREE.Fog).color.set('#141C38');
        scene.environmentIntensity = 0.88;
        hemiLight.color.set('#B9D8FF');
        hemiLight.groundColor.set('#281E4A');
        hemiLight.intensity = 0.78;
        sunLight.intensity = 1.38;
        rimLight.color.set('#C084FC');
        rimLight.intensity = 0.76;
        if (bloomPass) bloomPass.strength = 0.28;
      } else if (worldState.mapId === 'submarine') {
        (scene.background as THREE.Color).set('#4984A8');
        (scene.fog as THREE.Fog).color.set('#5C9AC0');
        scene.environmentIntensity = 0.78;
        hemiLight.color.set('#CFE9FF');
        hemiLight.groundColor.set('#163D5C');
        hemiLight.intensity = 0.86;
        sunLight.intensity = 1.42;
        rimLight.color.set('#7DD3FC');
        rimLight.intensity = 0.68;
        if (bloomPass) bloomPass.strength = 0.21;
      } else {
        (scene.background as THREE.Color).set('#9BE0FF');
        (scene.fog as THREE.Fog).color.set('#BFEAFF');
        scene.environmentIntensity = 0.68;
        hemiLight.color.set('#EBF7FF');
        hemiLight.groundColor.set('#74AED6');
        hemiLight.intensity = 0.84;
        sunLight.intensity = 1.48;
        rimLight.color.set('#FFD2A6');
        rimLight.intensity = 0.58;
        if (bloomPass) bloomPass.strength = 0.16;
      }
      arena.setStageMode(isPodiumStage ? 'podium' : isStadiumStage ? 'stadium' : 'arena');

      const seenChars = new Set<string>();
      let selfChar = null;

      for (const ch of worldState.characters) {
        seenChars.add(ch.id);
        const rig = ensureRig(ch.id, ch.snap.accentColor, ch.snap.species, ch.snap.loadout);
        rig.updateFromState(
          ch.pos,
          ch.quat,
          ch.leftHand,
          ch.rightHand,
          ch.snap,
          worldDt,
          timeSec
        );
        if (ch.id === net.playerId) {
          selfChar = ch;
        }
        // 🔥 绝境斗气 (Underdog Comeback Buff) rising ember sparks when HP <= 35% MAX_HP!
        if (phase === 'fighting' && ch.snap.action !== 'dead' && ch.snap.underdogActive) {
          const interval = 0.34;
          const prevT = (underdogSparkTimers.get(ch.id) ?? Math.random() * interval) + worldDt;
          if (prevT >= interval) {
            underdogSparkTimers.set(ch.id, 0);
            effects.spawnUnderdogSpark(ch.pos);
          } else {
            underdogSparkTimers.set(ch.id, prevT);
          }
        }
      }

      // Cleanup disconnected players / removed bots
      for (const [id, rig] of rigs.entries()) {
        if (!seenChars.has(id)) {
          scene.remove(
            rig.root,
            rig.leftArmMesh,
            rig.leftHandBall,
            rig.rightArmMesh,
            rig.rightHandBall,
            rig.chargeRing,
            rig.shadowBlob
          );
          rig.dispose();
          rigs.delete(id);
        }
      }

      // Sync dynamic props, airdrop crates, landing warning rings & all 10 wacky weapons
      const seenProps = new Set<string>();
      const seenWarnings = new Set<string>();
      for (const prop of worldState.props) {
        seenProps.add(prop.id);
        const pv = ensurePropVisual(prop.id, prop.kind, prop.radius);
        pv.root.position.copy(prop.pos);
        pv.root.quaternion.copy(prop.quat);
        pv.updateVisual(
          {
            fuseRatio: prop.fuseRatio,
            balloonActive: prop.balloonActive,
            held: Boolean(prop.heldById),
            coopTeamId: prop.coopTeamId,
            tugOfWar: prop.tugOfWar,
            grabberCount: prop.grabberCount,
            isGoldenBomb: prop.isGoldenBomb,
            shockChargeRatio: prop.shockChargeRatio,
            shockSuperShot: prop.shockSuperShot,
          },
          timeSec
        );

        // Spectator incoming projectile landing warning red/gold ring on arena deck!
        if (
          prop.warnProgress !== undefined &&
          prop.warnX !== undefined &&
          prop.warnZ !== undefined &&
          prop.warnRadius !== undefined
        ) {
          seenWarnings.add(prop.id);
          let lw = landingWarnings.get(prop.id);
          if (!lw) {
            lw = createLandingWarningRing();
            scene.add(lw.group);
            landingWarnings.set(prop.id, lw);
          }
          lw.update(
            prop.warnX,
            prop.warnZ,
            prop.warnProgress,
            prop.warnRadius,
            Boolean(prop.isGoldenBomb),
            timeSec
          );
        }
      }
      for (const [id, pv] of propVisuals.entries()) {
        if (!seenProps.has(id)) {
          scene.remove(pv.root);
          pv.dispose();
          propVisuals.delete(id);
        }
      }
      for (const [id, lw] of landingWarnings.entries()) {
        if (!seenWarnings.has(id)) {
          scene.remove(lw.group);
          lw.dispose();
          landingWarnings.delete(id);
        }
      }

      // Determine input suppression, ☕ Pure Spectator Bench, & Spectator Revenge mode
      const myRoomMember = net.roomState?.members.find((m) => m.id === net.playerId);
      const isPureSpectator = Boolean(myRoomMember?.isSpectatorOnly);
      const isTrophyHeist = worldState.gameMode === 'trophy_heist';
      const isBrawlBall = worldState.gameMode === 'brawl_ball';
      const isSpectating =
        !isPureSpectator &&
        !isTrophyHeist &&
        !isBrawlBall &&
        phase === 'fighting' &&
        Boolean(selfChar && selfChar.snap.action === 'dead');
      const specCooldown = (net.playerId ? worldState.spectatorCooldowns[net.playerId] : 0) ?? 0;

      hud.setPureSpectatorBanner(
        isPureSpectator && phase !== 'lobby' && phase !== 'podium_photo'
      );

      input.inputSuppressed =
        isPureSpectator ||
        phase === 'lobby' ||
        phase === 'round_intro' ||
        phase === 'podium_photo';
      input.isSpectatorMode = isSpectating;
      input.emoteSuppressed =
        isPureSpectator ||
        phase === 'lobby' ||
        phase === 'podium_photo' ||
        isSpectating ||
        Boolean(selfChar && selfChar.snap.action === 'dead');

      // Update 3D Spectator Aim Reticle
      reticle.group.visible = isSpectating;
      if (isSpectating) {
        const bx =
          worldState.mapId === 'office_desk'
            ? OFFICE_DESK_HALF_X - 0.35
            : worldState.mapId === 'submarine'
              ? SUBMARINE_HALF_X - 0.45
              : worldState.mapId === 'black_hole'
                ? BLACK_HOLE_HALF_SIZE - 0.35
                : ARENA_HALF_SIZE - 0.35;
        const bz =
          worldState.mapId === 'office_desk'
            ? OFFICE_DESK_HALF_Z - 0.35
            : worldState.mapId === 'submarine'
              ? SUBMARINE_HALF_Z - 0.45
              : worldState.mapId === 'black_hole'
                ? BLACK_HOLE_HALF_SIZE - 0.35
                : ARENA_HALF_SIZE - 0.35;
        input.getSpectatorAimPoint(camera, spectatorTarget, rawDt, bx, bz);
        reticle.update(spectatorTarget.x, spectatorTarget.z, specCooldown <= 0.05, timeSec);
      }

      // Dynamic Phase-Aware Camera Director (calibrated for expanded 20m x 20m / 21.6m x 17.2m maps!)
      if (slowMoActive && worldState.slowMo) {
        // 🎬 0.85s Final Blow Slow-Mo Hero Zoom-In Close-Up!
        const focusChar = worldState.slowMo.focusId
          ? worldState.characters.find(
              (c) => c.id === worldState.slowMo!.focusId && c.snap.action !== 'dead'
            )
          : undefined;
        const fx = focusChar ? focusChar.pos.x : worldState.slowMo.focusX;
        const fy = focusChar ? focusChar.pos.y : worldState.slowMo.focusY;
        const fz = focusChar ? focusChar.pos.z : worldState.slowMo.focusZ;
        localPlayerPos = selfChar?.pos ?? null;
        desiredCamTarget.set(fx, Math.max(-1.0, fy + 0.55), fz);
        desiredCamPos.set(fx + 2.3, Math.max(1.8, fy + 4.4), fz + 6.4);
      } else if (phase === 'lobby') {
        localPlayerPos = null;
        desiredCamTarget.set(0, 0.45, 0);
        desiredCamPos.set(0, 14.4, 19.2);
      } else if (phase === 'round_intro') {
        localPlayerPos = selfChar?.pos ?? null;
        // Dramatic 3-2-1-FIGHT! swooping zoom-in camera!
        const introT = THREE.MathUtils.clamp(1 - phaseTimer / 3.2, 0, 1);
        const ease = 1 - Math.pow(1 - introT, 3);
        const sweepAngle = (1 - ease) * 0.62;
        desiredCamTarget.set(
          (selfChar?.pos.x ?? 0) * 0.52 * ease,
          0.5,
          (selfChar?.pos.z ?? 0) * 0.52 * ease
        );
        desiredCamPos.set(
          desiredCamTarget.x + Math.sin(sweepAngle) * (21.5 - ease * 6.5),
          19.2 - ease * 6.4,
          desiredCamTarget.z + Math.cos(sweepAngle) * (21.5 - ease * 6.5)
        );
      } else if (phase === 'podium_brawl' || phase === 'podium_photo') {
        localPlayerPos = selfChar && selfChar.snap.action !== 'dead' ? selfChar.pos : null;
        // Crisp front-facing studio photo camera framing all 3 podium tiers & brawlers!
        desiredCamTarget.set(0, 1.35, -0.15);
        desiredCamPos.set(0, 3.85, 9.8);
      } else if (isPureSpectator || isSpectating) {
        localPlayerPos = null;
        // Full-arena overhead Spectator camera covering the entire expanded 20m+ stage!
        desiredCamTarget.set(0, 0.0, 0.25);
        desiredCamPos.set(0, 24.8, 13.6);
      } else if (selfChar && selfChar.snap.action !== 'dead') {
        // Dynamic expanded-arena combat camera: follows player closely while gently widening when rivals spread out
        localPlayerPos = selfChar.pos;
        let sumX = 0;
        let sumZ = 0;
        let aliveCount = 0;
        let maxDist = 0;
        for (const ch of worldState.characters) {
          if (ch.snap.action === 'dead') continue;
          sumX += ch.pos.x;
          sumZ += ch.pos.z;
          aliveCount++;
          if (ch.id !== selfChar.id) {
            const d = Math.hypot(ch.pos.x - selfChar.pos.x, ch.pos.z - selfChar.pos.z);
            if (d > maxDist) maxDist = d;
          }
        }
        const avgX = aliveCount > 0 ? sumX / aliveCount : selfChar.pos.x;
        const avgZ = aliveCount > 0 ? sumZ / aliveCount : selfChar.pos.z;
        // Keep focus strongly anchored on self (so aiming stays crisp) with subtle 15% framing pull toward action center
        const focusX = selfChar.pos.x * 0.64 + THREE.MathUtils.clamp(avgX - selfChar.pos.x, -3.5, 3.5) * 0.16;
        const focusZ = selfChar.pos.z * 0.64 + THREE.MathUtils.clamp(avgZ - selfChar.pos.z, -3.5, 3.5) * 0.16;
        const spreadZoom = THREE.MathUtils.clamp((maxDist - 5.5) * 0.22, 0, 2.2);

        desiredCamTarget.set(
          focusX,
          Math.max(-1.5, selfChar.pos.y * 0.35 + 0.45),
          focusZ
        );
        desiredCamPos.set(
          camTarget.x * 0.88,
          camTarget.y + 11.8 + spreadZoom * 0.95,
          camTarget.z + 14.0 + spreadZoom * 1.05
        );
      } else {
        localPlayerPos = null;
        desiredCamTarget.set(0, 0.4, 0);
        desiredCamPos.set(0, 16.5, 18.8);
      }

      if (phase === 'podium_photo') {
        camTarget.copy(desiredCamTarget);
        camera.position.copy(desiredCamPos);
      } else if (slowMoActive) {
        camTarget.lerp(desiredCamTarget, 1 - Math.exp(-9.0 * rawDt));
        camera.position.lerp(desiredCamPos, 1 - Math.exp(-7.8 * rawDt));
      } else {
        camTarget.lerp(desiredCamTarget, 1 - Math.exp(-6.5 * rawDt));
        camera.position.lerp(desiredCamPos, 1 - Math.exp(-5.5 * rawDt));
      }

      // Apply directional micro-shake offset
      if (phase !== 'podium_photo' && (effects.shakeAmount > 0.005 || effects.shakeOffset.lengthSq() > 0.0001)) {
        camera.position.add(effects.shakeOffset);
      }
      camera.lookAt(camTarget);

      const { bossIds } = lobbyUi.getMatchPointBossInfo(net.roomState);
      hud.updateSelfVitals(
        selfChar?.snap ?? null,
        currentScheme,
        phase,
        worldState.mapState,
        worldState.gameMode,
        worldState.props
      );
      hud.updateWorldTags(
        worldState.characters,
        net.playerId,
        camera,
        window.innerWidth,
        window.innerHeight,
        phase === 'lobby' || phase === 'podium_photo',
        phase === 'round_intro' || phase === 'fighting' || phase === 'round_end' ? bossIds : undefined,
        worldState.props
      );
      hud.updateProximityPrompts(
        selfChar,
        worldState.characters,
        worldState.props,
        currentScheme,
        camera,
        window.innerWidth,
        window.innerHeight,
        phase === 'lobby' || phase === 'podium_photo' || isSpectating,
        worldState.mapId,
        worldState.mapState,
        worldState.gameMode === 'trophy_heist' ? worldState.trophyGoalZones : undefined
      );
      const specStatus = net.playerId ? worldState.spectatorStatus[net.playerId] : undefined;
      lobbyUi.updateLivePhaseHud(
        phase,
        phaseTimer,
        net.roomState,
        net.playerId,
        isSpectating,
        specCooldown,
        worldState.overtimeActive,
        worldState.mapState,
        worldState.activeMutator,
        worldState.goldenOvertime,
        specStatus,
        worldState.goalBannerText
      );
    }

    effects.update(worldDt, camera, window.innerWidth, window.innerHeight, rawDt);

    perfUiTimer += rawDt;
    if (perfUiTimer >= 0.25) {
      perfUiTimer = 0;
      hud.updatePerf(fpsSmooth, net.latestTick);
    }

    // Render frame (in Low Quality or on exact Polaroid capture frame, render directly to default framebuffer so canvas.toDataURL is ALWAYS crisp & non-black!)
    const captureNow = Boolean(
      pendingPhotoCapture && net.roomState && net.roomState.phase === 'podium_photo'
    );
    if (composer && useBloom && !captureNow) {
      try {
        composer.render();
      } catch {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
      }
    } else {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }

    // Capture the crisp frozen 3D podium brawl frame right after rendering!
    if (captureNow && net.roomState) {
      pendingPhotoCapture = false;
      try {
        const dataUrl = canvas.toDataURL('image/png');
        lobbyUi.triggerShutterFlashAndPhoto(dataUrl, net.roomState);
      } catch {
        lobbyUi.triggerShutterFlashAndPhoto('', net.roomState);
      }
    }
  };

  requestAnimationFrame(animate);
}

startClient().catch((err) => {
  console.error('[Client Startup Error]', err);
});
