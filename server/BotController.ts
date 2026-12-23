import {
  BLACK_HOLE_ANCHOR_POSITIONS,
  ICE_WATER_Y,
  PODIUM_BLOCKS,
  SHOCK_BALL_OVERLOAD_TIME,
  STADIUM_HALF_X,
  SUBMARINE_TOWER_HALF_X,
  SUBMARINE_TOWER_HALF_Z,
  WEAPON_SPECS,
  isTrophyPropKind,
} from '../shared/constants.js';
import { InputFlags, type GameMode, type MatchPhase } from '../shared/protocol.js';
import type { CharacterEntity, PhysicsWorld, PropEntity } from './PhysicsWorld.js';
import { isWeaponKind } from './WeaponSystem.js';

export type BotPersonality = 'aggressive_brawler' | 'dropkick_maniac' | 'cliff_yeeter' | 'tactical_fighter';

interface BotBrain {
  id: string;
  personality: BotPersonality;
  decisionTimer: number;
  wanderAngle: number;
  attackCooldown: number;
  jumpCooldown: number;
  grabReleaseTimer: number;
  mashTick: number;
}

const PERSONALITIES: BotPersonality[] = [
  'aggressive_brawler',
  'dropkick_maniac',
  'cliff_yeeter',
  'tactical_fighter',
];

/**
 * Phase 2 Smart AI Beast Controller:
 * - Team-aware enemy chasing (FFA vs Team modes)
 * - Punch, headbutt, ground kick & airborne/sprint dropkick combos
 * - Detects KO'd / stunned opponents, grabs & hoists them overhead, carries them to nearest cliff edge, and YEETS them off!
 * - Auto-retreats when close to cliff edges & grabs ledges + mashes Space to climb back up when knocked off
 * - Enthusiastically brawls for C-spot on the 3-tier podium during the 5s photo countdown!
 */
export class BotController {
  private brains = new Map<string, BotBrain>();
  private seq = 0;

  registerBot(id: string, personality?: BotPersonality): void {
    const p = personality ?? PERSONALITIES[this.seq++ % PERSONALITIES.length];
    this.brains.set(id, {
      id,
      personality: p,
      decisionTimer: 0.3 + Math.random() * 0.6,
      wanderAngle: Math.random() * Math.PI * 2,
      attackCooldown: 0.6 + Math.random() * 0.9,
      jumpCooldown: 0.5 + Math.random() * 1.0,
      grabReleaseTimer: 0,
      mashTick: Math.floor(Math.random() * 20),
    });
  }

  unregisterBot(id: string): void {
    this.brains.delete(id);
  }

  hasBot(id: string): boolean {
    return this.brains.has(id);
  }

  update(world: PhysicsWorld, dt: number, phase: MatchPhase, mode: GameMode = 'ffa'): void {
    if (world.frozen || world.inputLocked) return;

    const all = world.getAllCharacters();
    const isPodium = world.getStageMode() === 'podium';
    const isStadium = world.getStageMode() === 'stadium';
    const isBrawlBall = mode === 'brawl_ball' && isStadium && world.brawlBallMode;
    const isTrophyHeist = mode === 'trophy_heist' && !isPodium && !isStadium && world.trophyHeistMode;
    const goalZones = isTrophyHeist ? world.getTrophyGoalZones() : [];
    const mapId = world.getMapId();
    const { hx: stageHX, hz: stageHZ } = world.getActiveStageBounds();
    const allProps = world.getAllProps();

    // Brawl Ball: dynamically pick 1 AI Goalkeeper per team (closest AI to own goal)!
    const keeperByTeam = new Map<number, string>();
    if (isBrawlBall && phase === 'fighting') {
      for (const tid of [0, 1]) {
        const myGoalX = tid === 0 ? -STADIUM_HALF_X : STADIUM_HALF_X;
        const teamBots = all.filter((c) => c.isBot && c.action !== 'dead' && c.teamId === tid);
        if (teamBots.length >= 2) {
          teamBots.sort(
            (a, b) =>
              Math.abs(a.body.translation().x - myGoalX) - Math.abs(b.body.translation().x - myGoalX)
          );
          keeperByTeam.set(tid, teamBots[0].id);
        }
      }
    }

    for (const brain of this.brains.values()) {
      const bot = world.getCharacter(brain.id);
      if (!bot || bot.action === 'dead') continue;

      brain.decisionTimer -= dt;
      brain.attackCooldown = Math.max(0, brain.attackCooldown - dt);
      brain.jumpCooldown = Math.max(0, brain.jumpCooldown - dt);
      brain.grabReleaseTimer = Math.max(0, brain.grabReleaseTimer - dt);
      brain.mashTick++;

      const pos = bot.body.translation();
      let moveX = 0;
      let moveZ = 0;
      let flags = 0;
      let aimYaw = bot.yaw;
      let useAimYaw = false;

      // 1. If knocked out, tased, or frozen -> mash PUNCH (quiet left click) to recover faster!
      if (bot.action === 'ko' || bot.action === 'tased' || bot.action === 'frozen') {
        if (brain.mashTick % 14 === 0) {
          flags |= InputFlags.PUNCH;
        }
        world.setInput(bot.id, { moveX: 0, moveZ: 0, aimYaw: bot.yaw, useAimYaw: false, flags });
        continue;
      }

      // 2. Ledge rescue: if hanging on a cliff ledge, keep holding GRAB & mash PUNCH rapidly to climb up!
      if (bot.grabKind === 'ledge') {
        flags |= InputFlags.GRAB;
        if (brain.mashTick % 10 === 0) {
          flags |= InputFlags.PUNCH;
        }
        world.setInput(bot.id, { moveX: 0, moveZ: 0, aimYaw: bot.yaw, useAimYaw: false, flags });
        continue;
      }

      // If falling off the rim, reach out to grab the ledge!
      const nearOuterRim =
        Math.abs(pos.x) > stageHX - 0.75 || Math.abs(pos.z) > stageHZ - 0.75;
      if (nearOuterRim && !bot.grounded && pos.y < 0.5 && pos.y > -2.1) {
        const toCenterLen = Math.max(0.01, Math.hypot(pos.x, pos.z));
        moveX = -pos.x / toCenterLen;
        moveZ = -pos.z / toCenterLen;
        flags |= InputFlags.GRAB;
        world.setInput(bot.id, {
          moveX,
          moveZ,
          aimYaw: Math.atan2(moveX, moveZ),
          useAimYaw: true,
          flags,
        });
        continue;
      }

      // 3. Lobby idle chill pacing (don't aggressively murder players in the lobby!)
      if (phase === 'lobby') {
        const safeX = stageHX - 2.2;
        const safeZ = stageHZ - 2.2;
        if (Math.abs(pos.x) > safeX || Math.abs(pos.z) > safeZ) {
          const d = Math.max(0.01, Math.hypot(pos.x, pos.z));
          moveX = (-pos.x / d) * 0.55;
          moveZ = (-pos.z / d) * 0.55;
        } else {
          if (brain.decisionTimer <= 0) {
            brain.wanderAngle += (Math.random() - 0.5) * 2.4;
            brain.decisionTimer = 1.4 + Math.random() * 2.0;
          }
          moveX = Math.sin(brain.wanderAngle) * 0.3;
          moveZ = Math.cos(brain.wanderAngle) * 0.3;
        }
        world.setInput(bot.id, {
          moveX,
          moveZ,
          aimYaw: Math.atan2(moveX || Math.sin(bot.yaw), moveZ || Math.cos(bot.yaw)),
          useAimYaw: false,
          flags: 0,
        });
        continue;
      }

      // 4. Carrying / lifting a grabbed character -> Carry KO'd opponent to nearest cliff edge & YEET!
      if (bot.grabKind === 'character' && bot.grabTargetId) {
        const grabbed = world.getCharacter(bot.grabTargetId);
        if (grabbed && (grabbed.action === 'ko' || grabbed.action === 'whiff_stun')) {
          const edge = this.nearestEdgeDirection(pos.x, pos.z, stageHX, stageHZ);
          aimYaw = Math.atan2(edge.dirX, edge.dirZ);
          useAimYaw = true;

          // Walk toward the cliff edge, stopping ~1.4m before falling off ourselves
          if (edge.distToEdge > 1.55) {
            moveX = edge.dirX * 0.9;
            moveZ = edge.dirZ * 0.9;
          } else {
            // Stand firmly facing outward!
            moveX = -edge.dirX * 0.12;
            moveZ = -edge.dirZ * 0.12;
          }

          const readyToYeet =
            (edge.distToEdge <= 2.35 && bot.throwCharge >= 0.52) ||
            bot.throwCharge >= 0.88 ||
            bot.stamina < 24;

          if (readyToYeet && bot.action === 'lift') {
            // Keep GRAB pressed and release PUNCH to fire executeThrow() cleanly!
            flags |= InputFlags.GRAB;
          } else {
            // Hold GRAB + PUNCH to hoist overhead & charge throw!
            flags |= InputFlags.GRAB | InputFlags.PUNCH;
          }

          if (!isPodium && mapId === 'office_desk') {
        const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
        moveX += av.x;
        moveZ += av.z;
      }

      world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
          continue;
        } else {
          // Grabbed target woke up or isn't KO'd -> release after brief tug so we can strike
          if (brain.grabReleaseTimer <= 0) {
            world.setInput(bot.id, { moveX: 0, moveZ: 0, aimYaw: bot.yaw, useAimYaw: false, flags: 0 });
            continue;
          }
          flags |= InputFlags.GRAB;
        }
      }

      // 5. Dynamic Map Hazard & Edge Safety Auto-Retreat!
      // 5a. Black Hole Lab Survival AI: rush to nearest Iron Chain Anchor Pillar & hold GRAB!
      if (!isPodium && mapId === 'black_hole' && world.blackHoleMap.isDangerActive()) {
        const bhPhase = world.blackHoleMap.getPhase();
        // Find nearest anchor pillar
        let bestAnchor = BLACK_HOLE_ANCHOR_POSITIONS[0];
        let bestDist = Infinity;
        for (const a of BLACK_HOLE_ANCHOR_POSITIONS) {
          const d = Math.hypot(a.x - pos.x, a.z - pos.z);
          if (d < bestDist) {
            bestDist = d;
            bestAnchor = a;
          }
        }

        // Check if an enemy is crowding right beside our anchor pillar!
        let crowdingEnemy: CharacterEntity | null = null;
        let crowdingDist = 1.45;
        for (const other of all) {
          if (!this.isEnemy(bot, other, true)) continue;
          const op = other.body.translation();
          const dToAnchor = Math.hypot(op.x - bestAnchor.x, op.z - bestAnchor.z);
          const dToMe = Math.hypot(op.x - pos.x, op.z - pos.z);
          if (dToAnchor < 1.85 && dToMe < crowdingDist) {
            crowdingDist = dToMe;
            crowdingEnemy = other;
          }
        }

        if (bot.grabKind === 'anchor') {
          // Hold tight onto the pillar! Occasionally headbutt a rival crowding the same pillar
          // when we have plenty of stamina & safe timing so they get sucked into the black hole!
          if (
            crowdingEnemy &&
            brain.attackCooldown <= 0 &&
            bot.stamina > 55 &&
            (bhPhase === 'warning' || world.blackHoleMap.getPhaseRemaining() < 2.2) &&
            Math.random() < 0.08
          ) {
            const ep = crowdingEnemy.body.translation();
            aimYaw = Math.atan2(ep.x - pos.x, ep.z - pos.z);
            useAimYaw = true;
            flags |= InputFlags.HEADBUTT;
            brain.attackCooldown = 1.6;
          } else {
            flags |= InputFlags.GRAB;
          }
          world.setInput(bot.id, { moveX: 0, moveZ: 0, aimYaw, useAimYaw, flags });
          continue;
        }

        // Not yet holding an anchor -> sprint straight to the nearest iron chain pillar!
        const dx = bestAnchor.x - pos.x;
        const dz = bestAnchor.z - pos.z;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        moveX = dx / d;
        moveZ = dz / d;
        aimYaw = Math.atan2(moveX, moveZ);
        useAimYaw = true;

        if (d <= 1.62) {
          // Right beside the pillar: if an enemy is hogging it, cheeky headbutt/punch ambush ~22% of the time, else GRAB immediately!
          if (
            crowdingEnemy &&
            brain.attackCooldown <= 0 &&
            bot.stamina > 45 &&
            Math.random() < 0.22
          ) {
            const ep = crowdingEnemy.body.translation();
            aimYaw = Math.atan2(ep.x - pos.x, ep.z - pos.z);
            flags |= Math.random() < 0.65 ? InputFlags.HEADBUTT : InputFlags.PUNCH;
            brain.attackCooldown = 1.5;
          } else {
            flags |= InputFlags.GRAB;
          }
        } else if (d > 1.75 && bot.stamina > 30) {
          flags |= InputFlags.SPRINT;
        }

        world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
        continue;
      }

      if (!isPodium && mapId === 'broken_ice' && world.brokenIceMap.isPositionDangerous(pos.x, pos.z)) {
        const safe = world.brokenIceMap.getSafeReturnTarget();
        const dx = safe.x - pos.x;
        const dz = safe.z - pos.z;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        moveX = dx / d;
        moveZ = dz / d;
        flags |= InputFlags.SPRINT;
        if (!bot.grounded && pos.y < 0.2 && pos.y > -1.8) {
          flags |= InputFlags.GRAB;
          if (pos.y < ICE_WATER_Y + 0.35 && brain.mashTick % 18 === 0) {
            flags |= InputFlags.PUNCH;
          }
        }
        world.setInput(bot.id, {
          moveX,
          moveZ,
          aimYaw: Math.atan2(moveX, moveZ),
          useAimYaw: true,
          flags,
        });
        continue;
      }

      // 5a-2. Submarine Deck Survival AI: when water rises (diveStage >= 1), climb onto central Conning Tower via ±X ramps!
      if (
        !isPodium &&
        !isTrophyHeist &&
        mapId === 'submarine' &&
        world.submarineMap.getDiveStage() >= 1
      ) {
        const towerTopY = world.submarineMap.getTowerTopY();
        const onTower =
          Math.abs(pos.x) <= SUBMARINE_TOWER_HALF_X - 0.15 &&
          Math.abs(pos.z) <= SUBMARINE_TOWER_HALF_Z - 0.15 &&
          pos.y >= towerTopY - 0.15;
        if (!onTower) {
          // Route smoothly to the nearest side ramp entry (±5.8, z=0), then run straight up onto (0, 0)!
          const side = pos.x >= 0 ? 1 : -1;
          const alignedForRamp = Math.abs(pos.z) < 1.15 && Math.abs(pos.x) >= SUBMARINE_TOWER_HALF_X - 0.2;
          const targetX = alignedForRamp ? 0 : side * 5.85;
          const targetZ = 0;
          const dx = targetX - pos.x;
          const dz = targetZ - pos.z;
          const d = Math.max(0.01, Math.hypot(dx, dz));
          const av = world.submarineMap.getSteamAvoidanceVector(pos.x, pos.z);
          moveX = dx / d + av.x * 0.45;
          moveZ = dz / d + av.z * 0.45;
          flags |= InputFlags.SPRINT;
          if (
            bot.grounded &&
            brain.jumpCooldown <= 0 &&
            Math.abs(pos.x) > 2.2 &&
            Math.abs(pos.x) < 5.6 &&
            Math.abs(pos.z) < 1.3
          ) {
            flags |= InputFlags.JUMP;
            brain.jumpCooldown = 0.85;
          }
          if (!bot.grounded && pos.y < towerTopY + 0.3) {
            flags |= InputFlags.GRAB;
          }
          world.setInput(bot.id, {
            moveX,
            moveZ,
            aimYaw: Math.atan2(moveX, moveZ),
            useAimYaw: true,
            flags,
          });
          continue;
        }
      }

      const isCarryingTrophy =
        isTrophyHeist &&
        bot.grabKind === 'prop' &&
        Boolean(bot.grabTargetId && allProps.find((p) => p.id === bot.grabTargetId && isTrophyPropKind(p.kind)));
      const margin = isPodium ? 0.95 : isCarryingTrophy ? 0.45 : 1.45;
      if (!isCarryingTrophy && (Math.abs(pos.x) > stageHX - margin || Math.abs(pos.z) > stageHZ - margin)) {
        const toCenterLen = Math.max(0.01, Math.hypot(pos.x, pos.z));
        moveX = -pos.x / toCenterLen;
        moveZ = -pos.z / toCenterLen;
        flags |= InputFlags.SPRINT;
        world.setInput(bot.id, {
          moveX,
          moveZ,
          aimYaw: Math.atan2(moveX, moveZ),
          useAimYaw: true,
          flags,
        });
        continue;
      }

      // 5b. Phase 3: Active Weapon Usage AI!
      if (!isPodium && bot.heldWeaponId) {
        const heldProp = allProps.find((p) => p.id === bot.heldWeaponId);
        if (heldProp && isWeaponKind(heldProp.kind)) {
          // Immediately drink Iced Americano or Slacker Boba Tea!
          if (heldProp.kind === 'americano' || heldProp.kind === 'boba_tea') {
            world.setInput(bot.id, { moveX: 0, moveZ: 0, aimYaw: bot.yaw, useAimYaw: false, flags: InputFlags.PUNCH });
            continue;
          }
          // Plunger stuck to a victim -> drag them straight toward the nearest edge!
          if (heldProp.kind === 'plunger' && bot.plungerVictimId) {
            const edge = this.nearestEdgeDirection(pos.x, pos.z, stageHX, stageHZ);
            moveX = edge.distToEdge > 1.7 ? edge.dirX * 0.9 : -edge.dirX * 0.1;
            moveZ = edge.distToEdge > 1.7 ? edge.dirZ * 0.9 : -edge.dirZ * 0.1;
            world.setInput(bot.id, {
              moveX,
              moveZ,
              aimYaw: Math.atan2(edge.dirX, edge.dirZ),
              useAimYaw: true,
              flags: edge.distToEdge < 2.2 && brain.attackCooldown <= 0 ? InputFlags.PUNCH : 0,
            });
            continue;
          }
          const enemy = this.pickTarget(bot, all, true);
          if (enemy) {
            const ep = enemy.body.translation();
            const dx = ep.x - pos.x;
            const dz = ep.z - pos.z;
            const dist = Math.hypot(dx, dz);
            const dirX = dist > 0.01 ? dx / dist : 0;
            const dirZ = dist > 0.01 ? dz / dist : 1;
            aimYaw = Math.atan2(dirX, dirZ);
            useAimYaw = true;

            const spec = WEAPON_SPECS[heldProp.kind];
            if (heldProp.kind === 'bomb' || heldProp.kind === 'banana') {
              // Toss bomb/banana toward enemy quickly!
              moveX = dirX * 0.4;
              moveZ = dirZ * 0.4;
              flags |= InputFlags.PUNCH;
              brain.attackCooldown = 0.5;
              world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
              continue;
            }
            if (spec.category === 'ranged') {
              if (dist < 8.5 && brain.attackCooldown <= 0) {
                flags |= InputFlags.PUNCH;
                brain.attackCooldown = 0.95;
              } else {
                moveX = dirX * 0.7;
                moveZ = dirZ * 0.7;
              }
              world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
              continue;
            }
            // Melee weapon (keyboard, pan, plunger, fish)
            if (dist < spec.range + 0.25 && brain.attackCooldown <= 0) {
              flags |= InputFlags.PUNCH;
              brain.attackCooldown = spec.cooldown + 0.12;
            }
            moveX = dirX * (dist > 1.4 ? 0.92 : 0.4);
            moveZ = dirZ * (dist > 1.4 ? 0.92 : 0.4);
            if (!isPodium && mapId === 'office_desk') {
              const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
              moveX += av.x;
              moveZ += av.z;
            }
            world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
            continue;
          }
        }
      }

      // 5.8. Beast Brawl Ball Smart Soccer AI (Goalkeeper + Strikers + 1.8s Anti-Overload Pass/Shot!)
      if (isBrawlBall && phase === 'fighting') {
        const ball = world.getShockBall();
        if (ball) {
          const myTeam: 0 | 1 = bot.teamId === 1 ? 1 : 0;
          const attackDirX = myTeam === 0 ? 1 : -1;
          const enemyGoalX = attackDirX * STADIUM_HALF_X;
          const myGoalX = -attackDirX * STADIUM_HALF_X;
          const bp = ball.body.translation();
          const isKeeper = keeperByTeam.get(myTeam) === bot.id;

          // A. Already carrying the Shock Ball -> sprint toward enemy goal, throw by 1.8s (or close to goal) to prevent 3.5s overload!
          if (bot.grabKind === 'prop' && bot.grabTargetId === ball.id) {
            const gx = enemyGoalX - pos.x;
            const gz = (Math.sin(brain.mashTick * 0.05) * 1.1) - pos.z;
            const gDist = Math.max(0.05, Math.hypot(gx, gz));
            const dirX = gx / gDist;
            const dirZ = gz / gDist;
            moveX = dirX;
            moveZ = dirZ;
            aimYaw = Math.atan2(dirX, dirZ);
            useAimYaw = true;

            const shouldShoot =
              ball.shockHoldTimer >= Math.min(1.8, SHOCK_BALL_OVERLOAD_TIME * 0.52) ||
              gDist < 6.4;

            if (shouldShoot) {
              if (bot.action === 'lift' && bot.throwCharge >= 0.45) {
                // Release PUNCH while holding GRAB to execute throw cleanly!
                flags |= InputFlags.GRAB;
              } else {
                flags |= InputFlags.GRAB | InputFlags.PUNCH;
              }
            } else {
              flags |= InputFlags.GRAB;
              if (bot.stamina > 25) flags |= InputFlags.SPRINT;
            }
            world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
            continue;
          }

          // B. Check if an enemy is carrying the Shock Ball -> intercept & knock loose!
          const ballCarrier = all.find(
            (c) => c.action !== 'dead' && c.grabKind === 'prop' && c.grabTargetId === ball.id
          );
          if (ballCarrier && ballCarrier.teamId !== myTeam && !isKeeper) {
            const cp = ballCarrier.body.translation();
            const dx = cp.x - pos.x;
            const dz = cp.z - pos.z;
            const dist = Math.max(0.05, Math.hypot(dx, dz));
            moveX = dx / dist;
            moveZ = dz / dist;
            aimYaw = Math.atan2(moveX, moveZ);
            useAimYaw = true;
            if (dist > 2.2 && dist < 4.5 && bot.grounded && bot.stamina > 30 && brain.attackCooldown <= 0) {
              flags |= InputFlags.SPRINT | InputFlags.KICK;
              brain.attackCooldown = 1.25;
            } else if (dist <= 1.65 && brain.attackCooldown <= 0) {
              flags |= Math.random() < 0.5 ? InputFlags.HEADBUTT : InputFlags.PUNCH;
              brain.attackCooldown = 0.52;
            } else if (dist > 1.8 && bot.stamina > 24) {
              flags |= InputFlags.SPRINT;
            }
            world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
            continue;
          }

          // C. Goalkeeper AI: guard goal mouth & rush out to clear danger!
          if (isKeeper) {
            const ballDistToMyGoal = Math.hypot(bp.x - myGoalX, bp.z);
            if (ballDistToMyGoal < 5.6) {
              // Rush out and clear/boot the ball toward enemy half!
              const dx = bp.x - pos.x;
              const dz = bp.z - pos.z;
              const dist = Math.max(0.05, Math.hypot(dx, dz));
              moveX = dx / dist;
              moveZ = dz / dist;
              aimYaw = Math.atan2(attackDirX, (bp.z - pos.z) * 0.25);
              useAimYaw = true;
              if (dist < 1.65 && brain.attackCooldown <= 0) {
                flags |= Math.random() < 0.55 ? InputFlags.KICK : InputFlags.HEADBUTT;
                brain.attackCooldown = 0.6;
              } else if (dist > 2.2 && dist < 4.0 && bot.grounded && bot.stamina > 30 && brain.attackCooldown <= 0) {
                flags |= InputFlags.SPRINT | InputFlags.KICK;
                brain.attackCooldown = 1.3;
              } else if (bot.stamina > 25) {
                flags |= InputFlags.SPRINT;
              }
            } else {
              // Shadow ball Z cleanly right in front of goal line!
              const guardX = myGoalX + attackDirX * 1.9;
              const guardZ = Math.max(-2.0, Math.min(2.0, bp.z * 0.72));
              const dx = guardX - pos.x;
              const dz = guardZ - pos.z;
              const d = Math.hypot(dx, dz);
              if (d > 0.45) {
                moveX = dx / d;
                moveZ = dz / d;
              }
              aimYaw = Math.atan2(bp.x - pos.x, bp.z - pos.z);
              useAimYaw = true;
            }
            world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
            continue;
          }

          // D. Striker AI: line up behind ball relative to enemy goal and unleash dropkicks/kicks/throws!
          const toGoalX = enemyGoalX - bp.x;
          const toGoalZ = 0 - bp.z;
          const toGoalLen = Math.max(0.1, Math.hypot(toGoalX, toGoalZ));
          const shotDirX = toGoalX / toGoalLen;
          const shotDirZ = toGoalZ / toGoalLen;

          const behindX = bp.x - shotDirX * 0.95;
          const behindZ = bp.z - shotDirZ * 0.95;
          const dxBall = bp.x - pos.x;
          const dzBall = bp.z - pos.z;
          const distBall = Math.hypot(dxBall, dzBall);
          const alignedToShoot =
            (dxBall / Math.max(0.05, distBall)) * shotDirX +
              (dzBall / Math.max(0.05, distBall)) * shotDirZ >
            0.55;

          if (alignedToShoot && distBall < 4.2) {
            aimYaw = Math.atan2(shotDirX, shotDirZ);
            useAimYaw = true;
            moveX = dxBall / Math.max(0.05, distBall);
            moveZ = dzBall / Math.max(0.05, distBall);

            if (distBall > 2.0 && distBall < 3.9 && bot.grounded && bot.stamina > 30 && brain.attackCooldown <= 0) {
              // 🔥 Flying dropkick Super Shot toward enemy goal!
              flags |= InputFlags.SPRINT | InputFlags.KICK;
              brain.attackCooldown = 1.25;
            } else if (distBall <= 1.55 && brain.attackCooldown <= 0) {
              const r = Math.random();
              if (r < 0.22 && !ballCarrier) {
                flags |= InputFlags.GRAB;
              } else {
                flags |= r < 0.62 ? InputFlags.KICK : r < 0.85 ? InputFlags.HEADBUTT : InputFlags.PUNCH;
                brain.attackCooldown = 0.55;
              }
            } else if (bot.stamina > 22) {
              flags |= InputFlags.SPRINT;
            }
          } else {
            // Curve around behind the ball so we never kick an own goal!
            const dx = behindX - pos.x;
            const dz = behindZ - pos.z;
            const d = Math.max(0.05, Math.hypot(dx, dz));
            moveX = dx / d;
            moveZ = dz / d;
            aimYaw = Math.atan2(moveX, moveZ);
            useAimYaw = true;
            if (d > 2.2 && bot.stamina > 24) flags |= InputFlags.SPRINT;
          }

          world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
          continue;
        }
      }

      // 5.9. Special Trophy Heist AI: Coop Trophy Lifting, Scoring Dash & Dropkick Hijacking!
      if (isTrophyHeist && phase === 'fighting' && goalZones.length === 2) {
        const myTeam: 0 | 1 = bot.teamId === 1 ? 1 : 0;
        const myGoal = goalZones.find((z) => z.teamId === myTeam) ?? goalZones[0];
        const trophies = allProps.filter((p) => isTrophyPropKind(p.kind));

        // A. Already carrying a Golden Trophy or Slacker Pouch -> haul it straight home to MY GOAL!
        if (bot.grabKind === 'prop' && bot.grabTargetId) {
          const carried = allProps.find((p) => p.id === bot.grabTargetId);
          if (carried && isTrophyPropKind(carried.kind)) {
            const dx = myGoal.x - pos.x;
            const dz = myGoal.z - pos.z;
            const distGoal = Math.hypot(dx, dz);
            const dirX = distGoal > 0.05 ? dx / distGoal : myTeam === 0 ? -1 : 1;
            const dirZ = distGoal > 0.05 ? dz / distGoal : 0;
            moveX = dirX;
            moveZ = dirZ;
            aimYaw = Math.atan2(dirX, dirZ);
            useAimYaw = true;
            flags |= InputFlags.GRAB;

            const meta = world.getTrophyMeta(carried.id);
            const isCoop = meta?.coopTeamId === myTeam;
            if (bot.stamina > (isCoop ? 12 : 28)) {
              flags |= InputFlags.SPRINT;
            }
            // Jump cleanly over ice crack gap on Broken Ice when heading home!
            if (
              mapId === 'broken_ice' &&
              bot.grounded &&
              brain.jumpCooldown <= 0 &&
              Math.abs(pos.x) > 3.6 &&
              Math.abs(pos.x) < 4.7
            ) {
              flags |= InputFlags.JUMP;
              brain.jumpCooldown = 1.0;
            }
            // Slacker Pouch trick-shot lob straight into goal circle from medium range!
            if (
              carried.kind === 'slacker_pouch' &&
              distGoal > 2.4 &&
              distGoal < 4.4 &&
              bot.action !== 'lift'
            ) {
              flags |= InputFlags.PUNCH;
            } else if (carried.kind === 'slacker_pouch' && bot.action === 'lift' && bot.throwCharge > 0.55) {
              flags &= ~InputFlags.PUNCH;
            }
            if (mapId === 'office_desk') {
              const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
              moveX += av.x * 0.55;
              moveZ += av.z * 0.55;
            }
            world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
            continue;
          }
        }

        // Map trophy grabbers
        const trophyGrabbersMap = new Map<string, CharacterEntity[]>();
        for (const t of trophies) {
          trophyGrabbersMap.set(
            t.id,
            all.filter((c) => c.action !== 'dead' && c.grabKind === 'prop' && c.grabTargetId === t.id)
          );
        }

        // B. Prioritize rushing to COOP-LIFT a teammate's solo Golden Trophy!
        let coopTarget: PropEntity | null = null;
        let coopDist = Infinity;
        for (const t of trophies) {
          if (t.kind !== 'golden_trophy') continue;
          const grabbers = trophyGrabbersMap.get(t.id) ?? [];
          const allyGrabbers = grabbers.filter((g) => g.teamId === myTeam);
          if (allyGrabbers.length === 1) {
            const tp = t.body.translation();
            const myDist = Math.hypot(tp.x - pos.x, tp.z - pos.z);
            // Check if I'm the closest free teammate!
            const closerAllyExists = all.some((other) => {
              if (
                other.id === bot.id ||
                other.action === 'dead' ||
                other.teamId !== myTeam ||
                other.grabKind === 'prop' ||
                !other.isBot
              ) {
                return false;
              }
              const op = other.body.translation();
              return Math.hypot(tp.x - op.x, tp.z - op.z) < myDist - 0.35;
            });
            if (!closerAllyExists && myDist < coopDist) {
              coopDist = myDist;
              coopTarget = t;
            }
          }
        }

        if (coopTarget && bot.stamina > 18) {
          const tp = coopTarget.body.translation();
          const dx = tp.x - pos.x;
          const dz = tp.z - pos.z;
          const d = Math.max(0.01, Math.hypot(dx, dz));
          moveX = dx / d;
          moveZ = dz / d;
          aimYaw = Math.atan2(moveX, moveZ);
          useAimYaw = true;
          if (d <= 1.85) {
            flags |= InputFlags.GRAB;
          } else if (bot.stamina > 24) {
            flags |= InputFlags.SPRINT;
          }
          if (mapId === 'broken_ice' && bot.grounded && brain.jumpCooldown <= 0 && Math.abs(pos.x) > 3.6 && Math.abs(pos.x) < 4.7) {
            flags |= InputFlags.JUMP;
            brain.jumpCooldown = 1.0;
          }
          world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
          continue;
        }

        // C. Intercept an enemy carrying a Golden Trophy or Slacker Pouch with flying Dropkick / Headbutt!
        let enemyCarrier: CharacterEntity | null = null;
        let carrierDist = Infinity;
        for (const t of trophies) {
          const grabbers = trophyGrabbersMap.get(t.id) ?? [];
          for (const g of grabbers) {
            if (g.teamId !== myTeam && g.action !== 'dead') {
              const gp = g.body.translation();
              const d = Math.hypot(gp.x - pos.x, gp.z - pos.z);
              if (d < carrierDist) {
                carrierDist = d;
                enemyCarrier = g;
              }
            }
          }
        }

        if (enemyCarrier) {
          const ep = enemyCarrier.body.translation();
          const dx = ep.x - pos.x;
          const dz = ep.z - pos.z;
          const dist = Math.max(0.01, Math.hypot(dx, dz));
          const dirX = dx / dist;
          const dirZ = dz / dist;
          moveX = dirX;
          moveZ = dirZ;
          aimYaw = Math.atan2(dirX, dirZ);
          useAimYaw = true;

          if (dist > 2.3 && dist < 4.4 && bot.grounded && bot.stamina > 30 && brain.attackCooldown <= 0) {
            flags |= InputFlags.SPRINT | InputFlags.KICK;
            brain.attackCooldown = 1.35;
          } else if (dist <= 1.72 && brain.attackCooldown <= 0) {
            const r = Math.random();
            flags |= r < 0.48 ? InputFlags.HEADBUTT : r < 0.8 ? InputFlags.PUNCH : InputFlags.KICK;
            brain.attackCooldown = 0.55;
          } else if (dist > 1.8 && bot.stamina > 28) {
            flags |= InputFlags.SPRINT;
          }
          if (mapId === 'office_desk') {
            const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
            moveX += av.x * 0.5;
            moveZ += av.z * 0.5;
          }
          world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
          continue;
        }

        // D. Rush toward the best available loose trophy/pouch (preferring Golden Trophy worth +2!)
        let bestLoose: PropEntity | null = null;
        let bestScore = Infinity;
        for (const t of trophies) {
          const grabbers = trophyGrabbersMap.get(t.id) ?? [];
          const allyGrabbers = grabbers.filter((g) => g.teamId === myTeam);
          if (t.kind === 'slacker_pouch' && allyGrabbers.length >= 1) continue;
          const tp = t.body.translation();
          const d = Math.hypot(tp.x - pos.x, tp.z - pos.z);
          const score = d + (t.kind === 'slacker_pouch' ? 1.5 : 0);
          if (score < bestScore) {
            bestScore = score;
            bestLoose = t;
          }
        }
        if (bestLoose && bot.stamina > 20) {
          const tp = bestLoose.body.translation();
          const dx = tp.x - pos.x;
          const dz = tp.z - pos.z;
          const d = Math.max(0.01, Math.hypot(dx, dz));
          moveX = dx / d;
          moveZ = dz / d;
          aimYaw = Math.atan2(moveX, moveZ);
          useAimYaw = true;
          if (d <= 1.82) {
            flags |= InputFlags.GRAB;
          } else if (bot.stamina > 28) {
            flags |= InputFlags.SPRINT;
          }
          if (mapId === 'broken_ice' && bot.grounded && brain.jumpCooldown <= 0 && Math.abs(pos.x) > 3.6 && Math.abs(pos.x) < 4.7) {
            flags |= InputFlags.JUMP;
            brain.jumpCooldown = 1.0;
          }
          if (mapId === 'office_desk') {
            const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
            moveX += av.x * 0.55;
            moveZ += av.z * 0.55;
          }
          world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
          continue;
        }
      }

      // 6. Special Podium Brawl AI: Fight over the #1 Gold Podium C-spot!
      if (phase === 'podium_brawl') {
        const gold = PODIUM_BLOCKS[0];
        const target = this.pickTarget(bot, all, false); // Free-for-all chaos on podium!
        const distToGold = Math.hypot(gold.x - pos.x, gold.z - pos.z);

        if (target) {
          const tp = target.body.translation();
          const dx = tp.x - pos.x;
          const dz = tp.z - pos.z;
          const dist = Math.hypot(dx, dz);
          const dirX = dist > 0.01 ? dx / dist : 0;
          const dirZ = dist > 0.01 ? dz / dist : 1;
          aimYaw = Math.atan2(dirX, dirZ);
          useAimYaw = true;

          if (dist < 1.65) {
            moveX = dirX * 0.55;
            moveZ = dirZ * 0.55;
            if (brain.attackCooldown <= 0) {
              const r = Math.random();
              flags |= r < 0.55 ? InputFlags.PUNCH : r < 0.8 ? InputFlags.HEADBUTT : InputFlags.KICK;
              brain.attackCooldown = 0.48 + Math.random() * 0.45;
            }
          } else if (distToGold > 1.35 && pos.y < gold.height) {
            // Rush & hop onto the #1 Gold pedestal!
            const gx = (gold.x - pos.x) / Math.max(0.01, distToGold);
            const gz = (gold.z - pos.z) / Math.max(0.01, distToGold);
            moveX = gx;
            moveZ = gz;
            flags |= InputFlags.SPRINT;
            if (distToGold < 2.2 && bot.grounded && brain.jumpCooldown <= 0) {
              flags |= InputFlags.JUMP;
              brain.jumpCooldown = 0.7;
            }
          } else {
            moveX = dirX * 0.9;
            moveZ = dirZ * 0.9;
            if (dist > 2.2 && dist < 3.6 && brain.attackCooldown <= 0 && Math.random() < 0.35) {
              flags |= InputFlags.SPRINT | InputFlags.KICK;
              brain.attackCooldown = 1.2;
            }
          }
        }

        if (!isPodium && mapId === 'office_desk') {
        const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
        moveX += av.x;
        moveZ += av.z;
      }

      world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
        continue;
      }

      // 7. Standard Last Stand Combat AI
      // Check for nearby loose weapons to pick up!
      if (!bot.heldWeaponId && !isPodium) {
        let bestWpn: PropEntity | null = null;
        let bestWpnDist = 4.2;
        for (const p of allProps) {
          if (!isWeaponKind(p.kind) || p.heldById || p.attachedToId === bot.id) continue;
          if (p.kind === 'banana' && p.age > 0.3) continue; // Don't walk onto armed banana peels!
          const pp = p.body.translation();
          if (pp.y < -0.3 || pp.y > 2.2) continue;
          const d = Math.hypot(pp.x - pos.x, pp.z - pos.z);
          if (d < bestWpnDist) {
            bestWpnDist = d;
            bestWpn = p;
          }
        }
        if (bestWpn) {
          const wp = bestWpn.body.translation();
          const dx = wp.x - pos.x;
          const dz = wp.z - pos.z;
          const d = Math.max(0.01, Math.hypot(dx, dz));
          moveX = dx / d;
          moveZ = dz / d;
          aimYaw = Math.atan2(moveX, moveZ);
          useAimYaw = true;
          if (d < 1.35) {
            flags |= InputFlags.GRAB;
          } else if (d > 2.2 && bot.stamina > 30) {
            flags |= InputFlags.SPRINT;
          }
          if (mapId === 'office_desk') {
            const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
            moveX += av.x;
            moveZ += av.z;
          }
          world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
          continue;
        }
      }

      // Next check if there's a KO'd / stunned opponent nearby we can grab & throw off the cliff!
      const koEnemy = this.pickKoTarget(bot, all, stageHX - 1.0, stageHZ - 1.0);
      if (koEnemy && bot.stamina > 32) {
        const tp = koEnemy.body.translation();
        const dx = tp.x - pos.x;
        const dz = tp.z - pos.z;
        const dist = Math.hypot(dx, dz);
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 1;
        aimYaw = Math.atan2(dirX, dirZ);
        useAimYaw = true;

        if (dist > 1.1) {
          moveX = dirX;
          moveZ = dirZ;
          if (dist > 2.2) flags |= InputFlags.SPRINT;
        } else {
          moveX = dirX * 0.35;
          moveZ = dirZ * 0.35;
          flags |= InputFlags.GRAB;
          brain.grabReleaseTimer = 1.2;
        }
        if (!isPodium && mapId === 'office_desk') {
        const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
        moveX += av.x;
        moveZ += av.z;
      }

      world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
        continue;
      }

      // Otherwise hunt nearest enemy!
      const target = this.pickTarget(bot, all, true);
      if (target) {
        const tp = target.body.translation();
        const dx = tp.x - pos.x;
        const dz = tp.z - pos.z;
        const dist = Math.hypot(dx, dz);
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 1;
        aimYaw = Math.atan2(dirX, dirZ);
        useAimYaw = true;

        // Defensive roll if enemy is dropkicking right at us
        if (target.action === 'dropkick' && dist < 3.2 && bot.stamina > 30 && brain.attackCooldown <= 0.2) {
          moveX = -dirZ;
          moveZ = dirX;
          flags |= InputFlags.ROLL;
          brain.attackCooldown = 0.8;
        } else if (dist > 2.5) {
          // Chase enemy aggressively!
          moveX = dirX;
          moveZ = dirZ;
          if (dist > 3.2 && bot.stamina > 35) {
            flags |= InputFlags.SPRINT;
          }
          // Occasional mid-range flying dropkick!
          const dropkickChance =
            brain.personality === 'dropkick_maniac' ? 0.52 : brain.personality === 'aggressive_brawler' ? 0.28 : 0.18;
          if (
            brain.attackCooldown <= 0 &&
            dist > 2.4 &&
            dist < 4.3 &&
            bot.grounded &&
            bot.stamina > 32 &&
            Math.random() < dropkickChance
          ) {
            flags |= InputFlags.SPRINT | InputFlags.KICK;
            brain.attackCooldown = 1.6 + Math.random() * 1.1;
          }
        } else if (dist > 1.25) {
          // Strafe-press in close range
          const strafeSign = brain.personality === 'tactical_fighter' || brain.personality === 'cliff_yeeter' ? 1 : -1;
          moveX = dirX * 0.78 - dirZ * 0.35 * strafeSign;
          moveZ = dirZ * 0.78 + dirX * 0.35 * strafeSign;
        } else {
          moveX = dirX * 0.35;
          moveZ = dirZ * 0.35;
        }

        // Edge stomp if enemy is hanging on a ledge right below us!
        if (
          target.grabKind === 'ledge' &&
          bot.grounded &&
          dist < 1.9 &&
          brain.attackCooldown <= 0
        ) {
          flags |= InputFlags.KICK;
          brain.attackCooldown = 0.65;
        } else if (brain.attackCooldown <= 0 && dist < 1.65) {
          const r = Math.random();
          if (r < 0.58) {
            flags |= InputFlags.PUNCH;
            brain.attackCooldown = 0.42 + Math.random() * 0.35;
          } else if (r < 0.80) {
            flags |= InputFlags.HEADBUTT;
            brain.attackCooldown = 0.85 + Math.random() * 0.45;
          } else {
            flags |= InputFlags.KICK;
            brain.attackCooldown = 0.72 + Math.random() * 0.45;
          }
        }
      } else {
        // Gentle wandering if no enemies left
        if (brain.decisionTimer <= 0) {
          brain.wanderAngle += (Math.random() - 0.5) * 2.0;
          brain.decisionTimer = 1.0 + Math.random() * 1.4;
        }
        moveX = Math.sin(brain.wanderAngle) * 0.4;
        moveZ = Math.cos(brain.wanderAngle) * 0.4;
        aimYaw = Math.atan2(moveX, moveZ);
      }

      if (!isPodium && mapId === 'office_desk') {
        const av = world.officeDeskMap.getAvoidanceVector(pos.x, pos.z);
        moveX += av.x;
        moveZ += av.z;
      }

      world.setInput(bot.id, { moveX, moveZ, aimYaw, useAimYaw, flags });
    }
  }

  private nearestEdgeDirection(
    x: number,
    z: number,
    hx: number,
    hz: number
  ): { dirX: number; dirZ: number; distToEdge: number } {
    const candidates = [
      { dirX: 1, dirZ: 0, distToEdge: hx - x },
      { dirX: -1, dirZ: 0, distToEdge: hx + x },
      { dirX: 0, dirZ: 1, distToEdge: hz - z },
      { dirX: 0, dirZ: -1, distToEdge: hz + z },
    ];
    let best = candidates[0];
    for (const c of candidates) {
      if (c.distToEdge < best.distToEdge) best = c;
    }
    return best;
  }

  private isEnemy(self: CharacterEntity, other: CharacterEntity, respectTeams: boolean): boolean {
    if (other.id === self.id || other.action === 'dead') return false;
    if (respectTeams && self.teamId !== null && other.teamId !== null && self.teamId === other.teamId) {
      return false;
    }
    return true;
  }

  private pickKoTarget(
    self: CharacterEntity,
    pool: CharacterEntity[],
    safeX: number,
    safeZ: number
  ): CharacterEntity | null {
    const sp = self.body.translation();
    let best: CharacterEntity | null = null;
    let bestDist = 5.0;
    for (const c of pool) {
      if (!this.isEnemy(self, c, true)) continue;
      if (c.action !== 'ko' && c.action !== 'whiff_stun') continue;
      const cp = c.body.translation();
      if (Math.abs(cp.x) > safeX || Math.abs(cp.z) > safeZ) continue;
      const d = Math.hypot(cp.x - sp.x, cp.z - sp.z);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }

  private pickTarget(
    self: CharacterEntity,
    pool: CharacterEntity[],
    respectTeams: boolean
  ): CharacterEntity | null {
    const sp = self.body.translation();
    let best: CharacterEntity | null = null;
    let bestDist = Infinity;
    for (const c of pool) {
      if (!this.isEnemy(self, c, respectTeams)) continue;
      const cp = c.body.translation();
      const d = Math.hypot(cp.x - sp.x, cp.z - sp.z);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }
}
