import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {
  ARENA_HALF_SIZE,
  INJURY_TIER1_HP,
  INJURY_TIER2_HP,
  OFFICE_DESK_HALF_X,
  OFFICE_DESK_HALF_Z,
  PHYSICS_HZ,
  SPECTATOR_BOUNTY_BISCUITS,
} from '@shared/constants';
import type { CosmeticLoadout, SpeciesId } from '@shared/cosmetics';
import type { ControlScheme, MatchPhase, SpectatorItemKind } from '@shared/protocol';
import { createProceduralAnimal, type ProceduralAnimalRig } from './character/AnimalBuilder';
import { buildTestArena } from './render/ArenaBuilder';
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

async function startClient(): Promise<void> {
  // Initialize Rapier WASM module upfront per GDD architecture contract
  await RAPIER.init();

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const worldOverlay = document.getElementById('world-overlay') as HTMLElement;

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
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9BE0FF');
  scene.fog = new THREE.Fog('#BFEAFF', 28, 76);

  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / window.innerHeight,
    0.1,
    180
  );
  camera.position.set(0, 12.5, 14.5);
  camera.lookAt(0, 0.5, 0);

  // Sunny Toy-Box Lighting
  const hemiLight = new THREE.HemisphereLight('#FFFDF7', '#78C2E8', 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFF5E0', 1.45);
  sunLight.position.set(11, 18, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 52;
  const shadowExtent = 12;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#FFD6A5', 0.55);
  rimLight.position.set(-10, 8, -12);
  scene.add(rimLight);

  // 2. Build Dynamic-Theme Cliffside Arena + Festive 3-Tier Podium Stage
  const arena = buildTestArena();
  scene.add(arena.group);

  // 3D Spectator Aim Reticle
  const reticle = createSpectatorReticle();
  scene.add(reticle.group);

  // 3. Systems
  const audio = new SoundSynth();
  const effects = new EffectsManager(scene, worldOverlay);
  const input = new InputManager(canvas);
  input.onInteraction = () => audio.unlock();

  const net = new NetClient();

  let currentScheme: ControlScheme = 'mouse-keyboard';
  const hud = new HudOverlay({
    initialMuted: audio.muted,
    onToggleScheme: () => {
      currentScheme = currentScheme === 'mouse-keyboard' ? 'keyboard-only' : 'mouse-keyboard';
      input.setScheme(currentScheme);
      return currentScheme;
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
  };
  net.onRoomState = (room) => {
    arena.setMapTheme(room.mapId);
    const isPodium = room.phase === 'podium_brawl' || room.phase === 'podium_photo';
    arena.setStageMode(isPodium ? 'podium' : 'arena');

    if (room.phase !== lastPhase) {
      if (room.phase === 'lobby' || room.phase === 'round_intro' || room.phase === 'podium_brawl') {
        effects.clear();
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
  const sweatTimers = new Map<string, number>();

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
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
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
  const desiredCamPos = new THREE.Vector3(0, 12.5, 14.5);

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

    // Drain & play combat/match events
    const events = net.drainEvents();
    for (const evt of events) {
      audio.playEvent(evt.kind);
      effects.handleEvent(evt, net.playerId);
      if (evt.kind === 'spectator_bounty' && evt.attackerId && evt.attackerId === net.playerId) {
        lobbyUi.wardrobeStore.addBiscuits(SPECTATOR_BOUNTY_BISCUITS);
        lobbyUi.showToast(
          evt.label?.includes('黄金巨弹')
            ? `🌟 场外三连狙击！+${SPECTATOR_BOUNTY_BISCUITS}🍪 且下一发自动升级为超级黄金巨弹！`
            : `👻 场外精准狙击! +${SPECTATOR_BOUNTY_BISCUITS}🍪 摸鱼小饼干已入账！`
        );
      }
    }

    const worldState = net.getInterpolatedWorld(nowMs);
    const phase: MatchPhase = worldState?.phase ?? net.roomState?.phase ?? 'lobby';
    const phaseTimer = worldState?.phaseTimer ?? net.roomState?.phaseTimer ?? 0;

    // Hitstop brief freeze frames on heavy local impacts (or total freeze on podium_photo!)
    const worldDt =
      phase === 'podium_photo' ? 0 : effects.hitstopTimer > 0 ? rawDt * 0.12 : rawDt;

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
      if (isPodiumStage) {
        (scene.background as THREE.Color).set('#9BE0FF');
        (scene.fog as THREE.Fog).color.set('#BFEAFF');
      } else if (worldState.mapId === 'broken_ice') {
        (scene.background as THREE.Color).set('#B5E6FF');
        (scene.fog as THREE.Fog).color.set('#D2F1FF');
      } else if (worldState.mapId === 'office_desk') {
        (scene.background as THREE.Color).set('#E7E0D3');
        (scene.fog as THREE.Fog).color.set('#EFE8DC');
      } else if (worldState.mapId === 'black_hole') {
        (scene.background as THREE.Color).set('#12182E');
        (scene.fog as THREE.Fog).color.set('#192140');
      } else {
        (scene.background as THREE.Color).set('#9BE0FF');
        (scene.fog as THREE.Fog).color.set('#BFEAFF');
      }
      arena.setStageMode(isPodiumStage ? 'podium' : 'arena');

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
        // Injured low-HP characters (HP <= 45) emit occasional cartoon sweat drops!
        if (phase === 'fighting' && ch.snap.action !== 'dead' && ch.snap.hp <= INJURY_TIER1_HP) {
          const interval = ch.snap.hp <= INJURY_TIER2_HP ? 0.45 : 0.95;
          const prevT = (sweatTimers.get(ch.id) ?? Math.random() * interval) + worldDt;
          if (prevT >= interval) {
            sweatTimers.set(ch.id, 0);
            effects.spawnSweatDrop(ch.pos);
          } else {
            sweatTimers.set(ch.id, prevT);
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

      // Determine input suppression & Spectator Revenge mode (never spectate in Trophy Heist — 3s auto-respawn!)
      const isTrophyHeist = worldState.gameMode === 'trophy_heist';
      const isSpectating =
        !isTrophyHeist && phase === 'fighting' && Boolean(selfChar && selfChar.snap.action === 'dead');
      const specCooldown = (net.playerId ? worldState.spectatorCooldowns[net.playerId] : 0) ?? 0;

      input.inputSuppressed = phase === 'lobby' || phase === 'round_intro' || phase === 'podium_photo';
      input.isSpectatorMode = isSpectating;
      input.emoteSuppressed =
        phase === 'lobby' ||
        phase === 'podium_photo' ||
        isSpectating ||
        Boolean(selfChar && selfChar.snap.action === 'dead');

      // Update 3D Spectator Aim Reticle
      reticle.group.visible = isSpectating;
      if (isSpectating) {
        const bx = worldState.mapId === 'office_desk' ? OFFICE_DESK_HALF_X - 0.35 : ARENA_HALF_SIZE - 0.35;
        const bz = worldState.mapId === 'office_desk' ? OFFICE_DESK_HALF_Z - 0.35 : ARENA_HALF_SIZE - 0.35;
        input.getSpectatorAimPoint(camera, spectatorTarget, rawDt, bx, bz);
        reticle.update(spectatorTarget.x, spectatorTarget.z, specCooldown <= 0.05, timeSec);
      }

      // Dynamic Phase-Aware Camera Director!
      if (phase === 'lobby') {
        localPlayerPos = null;
        // Comfortable stationary panoramic lobby camera (no auto-orbit)
        desiredCamTarget.set(0, 0.45, 0);
        desiredCamPos.set(0, 11.6, 15.2);
      } else if (phase === 'round_intro') {
        localPlayerPos = selfChar?.pos ?? null;
        // Dramatic 3-2-1-FIGHT! swooping zoom-in camera!
        const introT = THREE.MathUtils.clamp(1 - phaseTimer / 3.2, 0, 1);
        const ease = 1 - Math.pow(1 - introT, 3);
        const sweepAngle = (1 - ease) * 0.65;
        desiredCamTarget.set(
          (selfChar?.pos.x ?? 0) * 0.45 * ease,
          0.5,
          (selfChar?.pos.z ?? 0) * 0.45 * ease
        );
        desiredCamPos.set(
          desiredCamTarget.x + Math.sin(sweepAngle) * (17 - ease * 4.5),
          15.5 - ease * 4.8,
          desiredCamTarget.z + Math.cos(sweepAngle) * (17 - ease * 4.5)
        );
      } else if (phase === 'podium_brawl' || phase === 'podium_photo') {
        localPlayerPos = selfChar && selfChar.snap.action !== 'dead' ? selfChar.pos : null;
        // Crisp front-facing studio photo camera framing all 3 podium tiers & brawlers!
        desiredCamTarget.set(0, 1.35, -0.15);
        desiredCamPos.set(0, 3.85, 9.8);
      } else if (isSpectating) {
        localPlayerPos = null;
        // Full-arena overhead Spectator Revenge camera!
        desiredCamTarget.set(0, 0.0, 0.2);
        desiredCamPos.set(0, 18.8, 10.2);
      } else if (selfChar && selfChar.snap.action !== 'dead') {
        // Signature Phase 1 Party Animals fighting camera
        localPlayerPos = selfChar.pos;
        desiredCamTarget.set(
          selfChar.pos.x * 0.58,
          Math.max(-1.5, selfChar.pos.y * 0.35 + 0.45),
          selfChar.pos.z * 0.58
        );
        desiredCamPos.set(camTarget.x * 0.85, camTarget.y + 10.6, camTarget.z + 12.6);
      } else {
        localPlayerPos = null;
        desiredCamTarget.set(0, 0.4, 0);
        desiredCamPos.set(0, 13.5, 14.5);
      }

      if (phase === 'podium_photo') {
        camTarget.copy(desiredCamTarget);
        camera.position.copy(desiredCamPos);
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
        specStatus
      );
    }

    effects.update(worldDt, camera, window.innerWidth, window.innerHeight, rawDt);

    perfUiTimer += rawDt;
    if (perfUiTimer >= 0.25) {
      perfUiTimer = 0;
      hud.updatePerf(fpsSmooth, net.latestTick);
    }

    renderer.render(scene, camera);

    // Capture the crisp frozen 3D podium brawl frame right after rendering!
    if (pendingPhotoCapture && net.roomState && net.roomState.phase === 'podium_photo') {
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
