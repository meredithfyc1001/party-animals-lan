import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ARENA_HALF_SIZE,
  FIXED_DT,
  PHYSICS_HZ,
  SERVER_PORT,
  SNAPSHOT_HZ,
  SNAPSHOT_INTERVAL_TICKS,
} from '../shared/constants.js';
import type {
  ClientToServerMessage,
  RoomStatePacket,
  SnapshotPacket,
  WelcomePacket,
} from '../shared/protocol.js';
import { PhysicsWorld } from './PhysicsWorld.js';
import { BotController } from './BotController.js';
import { RoomManager } from './RoomManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Locate built client dist folder (works both under tsx in /server and compiled in /dist/server/server)
function resolveClientDistDir(): string {
  const candidates = [
    path.resolve(__dirname, '../../client'),
    path.resolve(__dirname, '../../../dist/client'),
    path.resolve(__dirname, '../dist/client'),
    path.resolve(process.cwd(), 'dist/client'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return path.resolve(process.cwd(), 'dist/client');
}

function getLanIpv4Addresses(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const iface of Object.values(nets)) {
    if (!iface) continue;
    for (const net of iface) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
};

async function bootstrap(): Promise<void> {
  const port = Number(process.env.PORT ?? SERVER_PORT);
  const clientDistDir = resolveClientDistDir();
  const lanIps = getLanIpv4Addresses();
  const lanUrls = [
    `http://localhost:${port}`,
    ...lanIps.map((ip) => `http://${ip}:${port}`),
  ];

  // 1. Initialize Rapier3D WASM authoritative physics world, AI bots, and RoomManager
  const physics = new PhysicsWorld();
  await physics.init();

  const bots = new BotController();
  const room = new RoomManager(physics, bots, lanUrls);

  // 2. HTTP server for LAN static hosting + health endpoint
  const server = http.createServer((req, res) => {
    const urlPath = (req.url ?? '/').split('?')[0];

    if (urlPath === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          ok: true,
          phase: room.getPhase(),
          tick: physics.getTick(),
          players: physics.getAllCharacters().length,
          lanUrls,
        })
      );
      return;
    }

    const safeRel = path
      .normalize(urlPath === '/' ? '/index.html' : urlPath)
      .replace(/^(\.\.[/\\])+/, '');
    let filePath = path.join(clientDistDir, safeRel);

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      const indexFallback = path.join(clientDistDir, 'index.html');
      if (fs.existsSync(indexFallback)) {
        filePath = indexFallback;
      } else {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(
          'Party Animals LAN Physics Server is running.\nRun `npm run build` to serve production static files, or open Vite dev server at http://localhost:5173.'
        );
        return;
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });

  // 3. WebSocket gateway
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Map<WebSocket, string>();
  const activeSocketByPlayerId = new Map<string, WebSocket>();

  const broadcastRoomState = (roomState: ReturnType<RoomManager['buildRoomStateSnapshot']>) => {
    if (clients.size === 0) return;
    const pkt: RoomStatePacket = { type: 'room_state', room: roomState };
    const payload = JSON.stringify(pkt);
    for (const ws of clients.keys()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  };

  room.onRoomStateChanged = broadcastRoomState;

  wss.on('connection', (ws, req) => {
    let sessionToken: string | null = null;
    try {
      const parsedUrl = new URL(req.url ?? '/ws', 'http://localhost');
      const rawToken = parsedUrl.searchParams.get('token')?.trim();
      if (rawToken && rawToken.length <= 80) {
        sessionToken = rawToken;
      }
    } catch {
      sessionToken = null;
    }

    const { playerId, reconnected } = room.connectHumanPlayer(sessionToken);

    // If reconnecting over a stale socket before TCP close fires, detach the stale socket cleanly!
    const prevWs = activeSocketByPlayerId.get(playerId);
    if (prevWs && prevWs !== ws) {
      clients.delete(prevWs);
      try {
        prevWs.close();
      } catch {
        // Ignore
      }
    }
    clients.set(ws, playerId);
    activeSocketByPlayerId.set(playerId, ws);

    const welcome: WelcomePacket = {
      type: 'welcome',
      playerId,
      reconnected,
      tickRate: PHYSICS_HZ,
      snapshotRate: SNAPSHOT_HZ,
      arenaHalfSize: ARENA_HALF_SIZE,
      lanUrls,
      room: room.buildRoomStateSnapshot(),
    };
    ws.send(JSON.stringify(welcome));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as ClientToServerMessage;
        switch (msg.type) {
          case 'input':
            physics.setInput(playerId, {
              moveX: Number.isFinite(msg.moveX) ? msg.moveX : 0,
              moveZ: Number.isFinite(msg.moveZ) ? msg.moveZ : 0,
              aimYaw: Number.isFinite(msg.aimYaw) ? msg.aimYaw : 0,
              useAimYaw: Boolean(msg.useAimYaw),
              flags: msg.flags | 0,
            });
            break;
          case 'join':
            room.updatePlayerProfile(playerId, msg.name, msg.species, msg.loadout, msg.sessionToken);
            break;
          case 'set_spectating':
            room.setPlayerSpectating(playerId, Boolean(msg.spectating));
            break;
          case 'update_cosmetics':
            room.updatePlayerProfile(playerId, undefined, msg.species, msg.loadout);
            break;
          case 'set_ready':
            room.setPlayerReady(playerId, msg.ready);
            break;
          case 'set_team':
            room.setMemberTeam(playerId, msg.teamId, msg.targetId);
            break;
          case 'update_config':
            room.updateConfig(playerId, {
              mode: msg.mode,
              mapId: msg.mapId,
              mapSelection: msg.mapSelection,
              crownsToWin: msg.crownsToWin,
              chaosEnabled: msg.chaosEnabled,
            });
            break;
          case 'add_bot':
            room.addBot(playerId);
            break;
          case 'remove_bot':
            room.removeBot(playerId, msg.botId);
            break;
          case 'start_match':
            room.startMatch(playerId);
            break;
          case 'spectator_throw':
            if (Number.isFinite(msg.targetX) && Number.isFinite(msg.targetZ)) {
              room.handleSpectatorThrow(playerId, msg.item, msg.targetX, msg.targetZ);
            }
            break;
          case 'play_again':
            room.playAgain(playerId);
            break;
          case 'return_lobby':
            room.returnToLobby(playerId);
            break;
          case 'respawn':
            if (room.getPhase() === 'lobby') {
              physics.respawnCharacter(playerId);
            }
            break;
          case 'reset_arena':
            if (room.getPhase() === 'lobby') {
              physics.resetArena();
            }
            break;
          case 'emote':
            if (room.getPhase() !== 'lobby' && room.getPhase() !== 'podium_photo') {
              physics.triggerEmote(playerId, msg.emoteId);
            }
            break;
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      const id = clients.get(ws);
      clients.delete(ws);
      if (id && activeSocketByPlayerId.get(id) === ws) {
        activeSocketByPlayerId.delete(id);
        room.handleHumanDisconnect(id);
      }
    });
  });

  // 4. 60Hz Fixed-Timestep Server-Authoritative Physics & Match Loop
  let lastHrTime = process.hrtime.bigint();
  let accumulator = 0;

  setInterval(() => {
    const now = process.hrtime.bigint();
    const elapsedSec = Math.min(0.1, Number(now - lastHrTime) / 1e9);
    lastHrTime = now;
    accumulator += elapsedSec;

    let steps = 0;
    while (accumulator >= FIXED_DT && steps < 4) {
      room.update(FIXED_DT);
      const timeScale = room.getPhysicsTimeScale();
      bots.update(physics, FIXED_DT * timeScale, room.getPhase(), room.getMode());
      physics.step(timeScale);
      accumulator -= FIXED_DT;
      steps++;

      if (physics.getTick() % SNAPSHOT_INTERVAL_TICKS === 0 && clients.size > 0) {
        const snapshot: SnapshotPacket = {
          type: 'snapshot',
          tick: physics.getTick(),
          serverTime: Date.now(),
          phase: room.getPhase(),
          phaseTimer: Math.round(room.getPhaseTimer() * 100) / 100,
          gameMode: room.getMode(),
          overtimeActive: physics.overtimeActive,
          goldenOvertime: room.isGoldenOvertime(),
          slowMo: room.getSlowMoSnapshot(),
          goalBannerText: room.getGoalBannerText(),
          trophyGoalZones: physics.trophyHeistMode ? physics.getTrophyGoalZones() : undefined,
          activeMutator: room.getActiveMutator(),
          mapId: room.getMapId(),
          mapState: physics.buildMapDynamicSnapshot(),
          spectatorCooldowns: room.getSpectatorCooldownMap(),
          spectatorStatus: room.getSpectatorStatusMap(),
          characters: physics.buildCharacterSnapshots(),
          props: physics.buildPropSnapshots(),
          events: physics.drainEvents(),
        };
        const payload = JSON.stringify(snapshot);
        for (const ws of clients.keys()) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(payload);
          }
        }
      } else if (clients.size === 0) {
        physics.drainEvents();
      }
    }
  }, 8);

  // 5. Listen on 0.0.0.0:3000 and print all LAN IPv4 addresses clearly!
  server.listen(port, '0.0.0.0', () => {
    console.log('');
    console.log('==============================================================');
    console.log('  🐾 《摸鱼派对：工位猛兽》60Hz 权威物理服务端已启动 (V1.0 完整版)');
    console.log('==============================================================');
    console.log(`  本机访问   : http://localhost:${port}`);
    if (lanIps.length > 0) {
      for (const ip of lanIps) {
        console.log(`  同事进房 ★ : http://${ip}:${port}`);
      }
    } else {
      console.log('  同事进房   : 未检测到外部 IPv4 网卡');
    }
    console.log(`  物理帧率   : ${PHYSICS_HZ} Hz  |  快照广播 : ${SNAPSHOT_HZ} Hz`);
    console.log(`  静态托管   : ${clientDistDir}`);
    console.log('==============================================================');
    console.log('');
  });
}

bootstrap().catch((err) => {
  console.error('[Server Fatal Error]', err);
  process.exit(1);
});
