import * as THREE from 'three';
import type { CosmeticLoadout, SpeciesId } from '@shared/cosmetics';
import type {
  CharacterSnapshot,
  ClientToServerMessage,
  CombatEvent,
  MapDynamicSnapshot,
  MapId,
  MatchPhase,
  MutatorId,
  PlayerInputPacket,
  PropKind,
  PropSnapshot,
  RoomStateSnapshot,
  ServerToClientMessage,
  SlowMoSnapshot,
  SnapshotPacket,
  TrophyGoalZoneSnapshot,
  WelcomePacket,
} from '@shared/protocol';

interface TimedSnapshot {
  receivedAt: number;
  packet: SnapshotPacket;
}

export interface InterpolatedCharacter {
  id: string;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  leftHand: THREE.Vector3;
  rightHand: THREE.Vector3;
  snap: CharacterSnapshot;
}

export interface InterpolatedProp {
  id: string;
  kind: PropKind;
  radius: number;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  fuseRatio?: number;
  ownerId?: string;
  heldById?: string;
  attachedToId?: string;
  balloonActive?: boolean;
  ammo?: number;
  grabberCount?: number;
  coopTeamId?: number | null;
  tugOfWar?: boolean;
  points?: number;
  warnX?: number;
  warnZ?: number;
  warnProgress?: number;
  warnRadius?: number;
  isGoldenBomb?: boolean;
  shockChargeRatio?: number;
  shockSuperShot?: boolean;
}

export interface InterpolatedWorld {
  phase: MatchPhase;
  phaseTimer: number;
  gameMode: import('@shared/protocol').GameMode;
  overtimeActive: boolean;
  goldenOvertime: boolean;
  slowMo?: SlowMoSnapshot;
  goalBannerText?: string;
  trophyGoalZones?: TrophyGoalZoneSnapshot[];
  activeMutator: MutatorId;
  mapId: MapId;
  mapState?: MapDynamicSnapshot;
  spectatorCooldowns: Record<string, number>;
  spectatorStatus: Record<string, { hits: number; goldenReady: boolean }>;
  characters: InterpolatedCharacter[];
  props: InterpolatedProp[];
}

const INTERP_DELAY_MS = 58;
const MAX_SNAPSHOTS = 16;
const SESSION_TOKEN_KEY = 'party_animals_session_token';

function getOrCreateSessionToken(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_TOKEN_KEY);
    if (existing && existing.trim().length >= 8) {
      return existing.trim();
    }
    const token = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    return token;
  } catch {
    return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export class NetClient {
  private ws: WebSocket | null = null;
  private snapshots: TimedSnapshot[] = [];
  private seenEventIds = new Set<number>();
  private eventQueue: CombatEvent[] = [];
  private reconnectTimer: number | null = null;
  private inputSeq = 0;

  public readonly sessionToken: string = getOrCreateSessionToken();
  public connected = false;
  public playerId: string | null = null;
  public lanUrls: string[] = [];
  public latestTick = 0;
  public roomState: RoomStateSnapshot | null = null;
  public preferredNickname = '';
  public preferredSpecies?: SpeciesId;
  public preferredLoadout?: CosmeticLoadout;

  public onWelcome?: (welcome: WelcomePacket) => void;
  public onRoomState?: (room: RoomStateSnapshot) => void;
  public onStatusChange?: (connected: boolean) => void;

  connect(
    initialNickname?: string,
    initialCosmetics?: { species: SpeciesId; loadout: CosmeticLoadout }
  ): void {
    if (initialNickname !== undefined) {
      this.preferredNickname = initialNickname;
    }
    if (initialCosmetics) {
      this.preferredSpecies = initialCosmetics.species;
      this.preferredLoadout = { ...initialCosmetics.loadout };
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(this.sessionToken)}`;

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.connected = true;
      this.onStatusChange?.(true);
      this.send({
        type: 'join',
        name: this.preferredNickname.trim(),
        species: this.preferredSpecies,
        loadout: this.preferredLoadout,
        sessionToken: this.sessionToken,
      });
    });

    ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
        if (msg.type === 'welcome') {
          this.playerId = msg.playerId;
          this.lanUrls = msg.lanUrls;
          this.roomState = msg.room;
          this.onWelcome?.(msg);
          this.onRoomState?.(msg.room);
        } else if (msg.type === 'room_state') {
          this.roomState = msg.room;
          this.onRoomState?.(msg.room);
        } else if (msg.type === 'snapshot') {
          this.latestTick = msg.tick;
          this.snapshots.push({ receivedAt: performance.now(), packet: msg });
          if (this.snapshots.length > MAX_SNAPSHOTS) {
            this.snapshots.shift();
          }
          for (const evt of msg.events) {
            if (!this.seenEventIds.has(evt.id)) {
              this.seenEventIds.add(evt.id);
              this.eventQueue.push(evt);
              if (this.eventQueue.length > 10) {
                this.eventQueue.shift();
              }
              if (this.seenEventIds.size > 400) {
                const first = this.seenEventIds.values().next().value;
                if (first !== undefined) this.seenEventIds.delete(first);
              }
            }
          }
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.addEventListener('close', () => {
      this.connected = false;
      this.onStatusChange?.(false);
      if (this.reconnectTimer === null) {
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          this.connect();
        }, 1200);
      }
    });
  }

  send(msg: ClientToServerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  sendInput(
    moveX: number,
    moveZ: number,
    aimYaw: number,
    useAimYaw: boolean,
    flags: number
  ): void {
    const pkt: PlayerInputPacket = {
      type: 'input',
      seq: ++this.inputSeq,
      moveX: Math.round(moveX * 1000) / 1000,
      moveZ: Math.round(moveZ * 1000) / 1000,
      aimYaw: Math.round(aimYaw * 1000) / 1000,
      useAimYaw,
      flags,
    };
    this.send(pkt);
  }

  drainEvents(): CombatEvent[] {
    if (this.eventQueue.length === 0) return [];
    const out = this.eventQueue;
    this.eventQueue = [];
    return out;
  }

  getInterpolatedWorld(nowMs: number): InterpolatedWorld | null {
    if (this.snapshots.length === 0) return null;

    const renderTime = nowMs - INTERP_DELAY_MS;
    let older = this.snapshots[0];
    let newer = this.snapshots[this.snapshots.length - 1];

    if (renderTime <= older.receivedAt) {
      newer = older;
    } else if (renderTime >= newer.receivedAt) {
      older = newer;
    } else {
      for (let i = 0; i < this.snapshots.length - 1; i++) {
        const a = this.snapshots[i];
        const b = this.snapshots[i + 1];
        if (renderTime >= a.receivedAt && renderTime <= b.receivedAt) {
          older = a;
          newer = b;
          break;
        }
      }
    }

    const span = newer.receivedAt - older.receivedAt;
    const alpha = span > 0.5 ? THREE.MathUtils.clamp((renderTime - older.receivedAt) / span, 0, 1) : 1;

    const olderCharMap = new Map<string, CharacterSnapshot>();
    for (const c of older.packet.characters) olderCharMap.set(c.id, c);

    const characters: InterpolatedCharacter[] = newer.packet.characters.map((cb) => {
      const ca = olderCharMap.get(cb.id) ?? cb;
      const pA = new THREE.Vector3(ca.p[0], ca.p[1], ca.p[2]);
      const pB = new THREE.Vector3(cb.p[0], cb.p[1], cb.p[2]);
      const jumpTeleport = pA.distanceToSquared(pB) > 12.0;

      const pos = jumpTeleport ? pB : pA.lerp(pB, alpha);
      const qA = new THREE.Quaternion(ca.q[0], ca.q[1], ca.q[2], ca.q[3]);
      const qB = new THREE.Quaternion(cb.q[0], cb.q[1], cb.q[2], cb.q[3]);
      const quat = jumpTeleport ? qB : qA.slerp(qB, alpha);

      const lhA = new THREE.Vector3(ca.lh[0], ca.lh[1], ca.lh[2]);
      const lhB = new THREE.Vector3(cb.lh[0], cb.lh[1], cb.lh[2]);
      const leftHand = jumpTeleport ? lhB : lhA.lerp(lhB, alpha);

      const rhA = new THREE.Vector3(ca.rh[0], ca.rh[1], ca.rh[2]);
      const rhB = new THREE.Vector3(cb.rh[0], cb.rh[1], cb.rh[2]);
      const rightHand = jumpTeleport ? rhB : rhA.lerp(rhB, alpha);

      return { id: cb.id, pos, quat, leftHand, rightHand, snap: cb };
    });

    const olderPropMap = new Map<string, PropSnapshot>();
    for (const p of older.packet.props) olderPropMap.set(p.id, p);

    const props: InterpolatedProp[] = newer.packet.props.map((pb) => {
      const pa = olderPropMap.get(pb.id) ?? pb;
      const pA = new THREE.Vector3(pa.p[0], pa.p[1], pa.p[2]);
      const pB = new THREE.Vector3(pb.p[0], pb.p[1], pb.p[2]);
      const snapTeleport = pA.distanceToSquared(pB) > 12.0;
      const pos = snapTeleport ? pB : pA.lerp(pB, alpha);
      const qA = new THREE.Quaternion(pa.q[0], pa.q[1], pa.q[2], pa.q[3]);
      const qB = new THREE.Quaternion(pb.q[0], pb.q[1], pb.q[2], pb.q[3]);
      const quat = snapTeleport ? qB : qA.slerp(qB, alpha);
      return {
        id: pb.id,
        kind: pb.kind,
        radius: pb.radius,
        pos,
        quat,
        fuseRatio: pb.fuseRatio,
        ownerId: pb.ownerId,
        heldById: pb.heldById,
        attachedToId: pb.attachedToId,
        balloonActive: pb.balloonActive,
        ammo: pb.ammo,
        grabberCount: pb.grabberCount,
        coopTeamId: pb.coopTeamId,
        tugOfWar: pb.tugOfWar,
        points: pb.points,
        warnX: pb.warnX,
        warnZ: pb.warnZ,
        warnProgress: pb.warnProgress,
        warnRadius: pb.warnRadius,
        isGoldenBomb: pb.isGoldenBomb,
        shockChargeRatio: pb.shockChargeRatio,
        shockSuperShot: pb.shockSuperShot,
      };
    });

    // Interpolate dynamic map state (Ice Floe transforms & Office Tomato Timer!)
    let mapState = newer.packet.mapState;
    const oldMs = older.packet.mapState;
    if (mapState?.brokenIce && oldMs?.brokenIce) {
      const oldFloeMap = new Map(oldMs.brokenIce.floes.map((f) => [f.id, f]));
      const lerpFloes = mapState.brokenIce.floes.map((fb) => {
        const fa = oldFloeMap.get(fb.id) ?? fb;
        const p = new THREE.Vector3(fa.p[0], fa.p[1], fa.p[2]).lerp(
          new THREE.Vector3(fb.p[0], fb.p[1], fb.p[2]),
          alpha
        );
        const q = new THREE.Quaternion(fa.q[0], fa.q[1], fa.q[2], fa.q[3]).slerp(
          new THREE.Quaternion(fb.q[0], fb.q[1], fb.q[2], fb.q[3]),
          alpha
        );
        return {
          ...fb,
          p: [p.x, p.y, p.z] as [number, number, number],
          q: [q.x, q.y, q.z, q.w] as [number, number, number, number],
        };
      });
      mapState = {
        ...mapState,
        brokenIce: { ...mapState.brokenIce, floes: lerpFloes },
      };
    } else if (mapState?.officeDesk && oldMs?.officeDesk) {
      const ta = oldMs.officeDesk.tomato;
      const tb = mapState.officeDesk.tomato;
      let tomato = tb;
      if (ta.active && tb.active) {
        const p = new THREE.Vector3(ta.p[0], ta.p[1], ta.p[2]).lerp(
          new THREE.Vector3(tb.p[0], tb.p[1], tb.p[2]),
          alpha
        );
        const q = new THREE.Quaternion(ta.q[0], ta.q[1], ta.q[2], ta.q[3]).slerp(
          new THREE.Quaternion(tb.q[0], tb.q[1], tb.q[2], tb.q[3]),
          alpha
        );
        tomato = {
          ...tb,
          p: [p.x, p.y, p.z],
          q: [q.x, q.y, q.z, q.w],
        };
      }
      mapState = {
        ...mapState,
        officeDesk: {
          ...mapState.officeDesk,
          tomato,
        },
      };
    } else if (mapState?.blackHole && oldMs?.blackHole && mapState.blackHole.phase === oldMs.blackHole.phase) {
      const ba = oldMs.blackHole;
      const bb = mapState.blackHole;
      mapState = {
        ...mapState,
        blackHole: {
          ...bb,
          phaseProgress: THREE.MathUtils.lerp(ba.phaseProgress, bb.phaseProgress, alpha),
          pullStrength: THREE.MathUtils.lerp(ba.pullStrength, bb.pullStrength, alpha),
          coreY: THREE.MathUtils.lerp(ba.coreY, bb.coreY, alpha),
          coreRadius: THREE.MathUtils.lerp(ba.coreRadius, bb.coreRadius, alpha),
        },
      };
    } else if (mapState?.submarine && oldMs?.submarine) {
      const sa = oldMs.submarine;
      const sb = mapState.submarine;
      mapState = {
        ...mapState,
        submarine: {
          ...sb,
          hullOffsetY: THREE.MathUtils.lerp(sa.hullOffsetY, sb.hullOffsetY, alpha),
          periscopeAngle: THREE.MathUtils.lerp(sa.periscopeAngle, sb.periscopeAngle, alpha),
        },
      };
    }

    // Smoothly interpolate trophy goal zones (follows drifting base floes on Broken Ice!)
    let trophyGoalZones = newer.packet.trophyGoalZones;
    const oldZones = older.packet.trophyGoalZones;
    if (trophyGoalZones && oldZones && trophyGoalZones.length === oldZones.length) {
      trophyGoalZones = trophyGoalZones.map((zb) => {
        const za = oldZones.find((z) => z.teamId === zb.teamId) ?? zb;
        return {
          ...zb,
          x: THREE.MathUtils.lerp(za.x, zb.x, alpha),
          y: THREE.MathUtils.lerp(za.y, zb.y, alpha),
          z: THREE.MathUtils.lerp(za.z, zb.z, alpha),
        };
      });
    }

    return {
      phase: newer.packet.phase,
      phaseTimer: newer.packet.phaseTimer,
      gameMode: newer.packet.gameMode ?? this.roomState?.mode ?? 'ffa',
      overtimeActive: Boolean(newer.packet.overtimeActive),
      goldenOvertime: Boolean(newer.packet.goldenOvertime),
      slowMo: newer.packet.slowMo,
      goalBannerText: newer.packet.goalBannerText,
      trophyGoalZones,
      activeMutator: newer.packet.activeMutator ?? 'none',
      mapId: newer.packet.mapId,
      mapState,
      spectatorCooldowns: newer.packet.spectatorCooldowns ?? {},
      spectatorStatus: newer.packet.spectatorStatus ?? {},
      characters,
      props,
    };
  }
}
