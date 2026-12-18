import {
  BLACK_HOLE_ANCHOR_POSITIONS,
  PODIUM_BLOCKS,
  WEAPON_SPECS,
} from '../shared/constants.js';
import { InputFlags, type MatchPhase } from '../shared/protocol.js';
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

  update(world: PhysicsWorld, dt: number, phase: MatchPhase): void {
    if (world.frozen || world.inputLocked) return;

    const all = world.getAllCharacters();
    const isPodium = world.getStageMode() === 'podium';
    const mapId = world.getMapId();
    const { hx: stageHX, hz: stageHZ } = world.getActiveStageBounds();
    const allProps = world.getAllProps();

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

      // 1. If knocked out, tased, or frozen -> mash Space when KO'd!
      if (bot.action === 'ko') {
        if (brain.mashTick % 14 === 0) {
          flags |= InputFlags.JUMP;
        }
        world.setInput(bot.id, { moveX: 0, moveZ: 0, aimYaw: bot.yaw, useAimYaw: false, flags });
        continue;
      }
      if (bot.action === 'tased' || bot.action === 'frozen') {
        world.setInput(bot.id, { moveX: 0, moveZ: 0, aimYaw: bot.yaw, useAimYaw: false, flags: 0 });
        continue;
      }

      // 2. Ledge rescue: if hanging on a cliff ledge, keep holding GRAB & mash JUMP rapidly to climb up!
      if (bot.grabKind === 'ledge') {
        flags |= InputFlags.GRAB;
        if (brain.mashTick % 10 === 0) {
          flags |= InputFlags.JUMP;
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

      const margin = isPodium ? 0.95 : 1.45;
      if (Math.abs(pos.x) > stageHX - margin || Math.abs(pos.z) > stageHZ - margin) {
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
          // Immediately drink Iced Americano for Hulk Buff!
          if (heldProp.kind === 'americano') {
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

        // Melee combo decisions at close range
        if (brain.attackCooldown <= 0 && dist < 1.65) {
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
