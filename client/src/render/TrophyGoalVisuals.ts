import * as THREE from 'three';
import type { TrophyGoalZoneSnapshot } from '@shared/protocol';

function createGoalBadgeTexture(label: string, colorHex: string, subLabel: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Soft radial inner disc
  const grad = ctx.createRadialGradient(size / 2, size / 2, 24, size / 2, size / 2, size * 0.46);
  grad.addColorStop(0, `${colorHex}55`);
  grad.addColorStop(0.72, `${colorHex}33`);
  grad.addColorStop(1, `${colorHex}88`);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Outer crisp white ring
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Inner dashed ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.36, 0, Math.PI * 2);
  ctx.setLineDash([28, 18]);
  ctx.lineWidth = 10;
  ctx.strokeStyle = colorHex;
  ctx.stroke();
  ctx.restore();

  // Center text badge
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(30, 22, 42, 0.85)';
  ctx.strokeText(label, size / 2, size / 2 - 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, size / 2, size / 2 - 18);

  ctx.font = '900 32px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeText(subLabel, size / 2, size / 2 + 38);
  ctx.fillStyle = '#FFE066';
  ctx.fillText(subLabel, size / 2, size / 2 + 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlagTexture(label: string, colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 244, 116);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(label, 128, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface GoalVisualRig {
  group: THREE.Group;
  discMesh: THREE.Mesh;
  discMat: THREE.MeshBasicMaterial;
  dashedRing: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  pillarMat: THREE.MeshBasicMaterial;
  flagMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
}

/**
 * 3D Holographic Team Check-in Goal Circles + Central Trophy Spotlight Spawn Pad
 * for 【🏆 摸鱼金杯争夺战】 (Trophy Heist).
 * Completely hidden outside Trophy Heist mode so survival maps stay 100% clean!
 */
export class TrophyGoalVisuals {
  public readonly group = new THREE.Group();
  private goals: [GoalVisualRig, GoalVisualRig];
  private centerPad: THREE.Group;
  private centerBeamMat: THREE.MeshBasicMaterial;
  private centerRing: THREE.Mesh;

  constructor() {
    this.group.visible = false;

    // 1. Central Golden Trophy Spawn Spotlight Pad at (0, 0.03, 0)
    this.centerPad = new THREE.Group();
    const padDisc = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.38, 36),
      new THREE.MeshBasicMaterial({
        color: '#FFD84D',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    padDisc.rotation.x = -Math.PI / 2;
    padDisc.position.y = 0.035;
    this.centerPad.add(padDisc);

    this.centerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.48, 1.62, 16),
      new THREE.MeshBasicMaterial({
        color: '#FFF5B8',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      })
    );
    this.centerRing.rotation.x = -Math.PI / 2;
    this.centerRing.position.y = 0.04;
    this.centerPad.add(this.centerRing);

    this.centerBeamMat = new THREE.MeshBasicMaterial({
      color: '#FFE066',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.55, 6.2, 24, 1, true),
      this.centerBeamMat
    );
    beam.position.y = 3.1;
    this.centerPad.add(beam);
    this.group.add(this.centerPad);

    // 2. Red (0, -X) & Blue (1, +X) Holographic Team Goal Circles
    this.goals = [
      this.createGoalRig(0, '#FF4D5E', '红队打卡', '交杯 +2 / 袋 +1'),
      this.createGoalRig(1, '#35A7FF', '蓝队打卡', '交杯 +2 / 袋 +1'),
    ];
    this.group.add(this.goals[0].group, this.goals[1].group);
  }

  private createGoalRig(
    teamId: 0 | 1,
    colorHex: string,
    title: string,
    sub: string
  ): GoalVisualRig {
    const g = new THREE.Group();
    const outSign = teamId === 0 ? -1 : 1;

    // Ground holographic floor badge disc
    const tex = createGoalBadgeTexture(title, colorHex, sub);
    const discMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const discMesh = new THREE.Mesh(new THREE.CircleGeometry(1.68, 40), discMat);
    discMesh.rotation.x = -Math.PI / 2;
    discMesh.position.y = 0.045;
    g.add(discMesh);

    // Rotating dashed outer holographic ring segments
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const dashedRing = new THREE.Group();
    dashedRing.position.y = 0.06;
    const segCount = 12;
    for (let i = 0; i < segCount; i++) {
      const start = (i / segCount) * Math.PI * 2;
      const seg = new THREE.Mesh(
        new THREE.RingGeometry(1.76, 1.94, 4, 1, start, (Math.PI * 2) / segCount * 0.58),
        ringMat
      );
      seg.rotation.x = -Math.PI / 2;
      dashedRing.add(seg);
    }
    g.add(dashedRing);

    // Subtle glowing holographic cylinder wall rising from circle
    const pillarMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(1.72, 1.72, 1.15, 32, 1, true),
      pillarMat
    );
    wall.position.y = 0.58;
    g.add(wall);

    // Team Base Flagpole standing neatly on outer back rim
    const poleMat = new THREE.MeshStandardMaterial({
      color: '#F4F1FA',
      roughness: 0.3,
      metalness: 0.5,
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.85, 10), poleMat);
    pole.position.set(outSign * 1.55, 1.42, -1.25);
    pole.castShadow = true;
    g.add(pole);

    const flagTex = createFlagTexture(teamId === 0 ? '红队基地' : '蓝队基地', colorHex);
    const flagMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.58),
      new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide })
    );
    flagMesh.position.set(outSign * 1.55 - outSign * 0.62, 2.48, -1.25);
    g.add(flagMesh);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), beaconMat);
    beaconMesh.position.set(outSign * 1.55, 2.92, -1.25);
    g.add(beaconMesh);

    return {
      group: g,
      discMesh,
      discMat,
      dashedRing,
      ringMat,
      pillarMat,
      flagMesh,
      beaconMesh,
      beaconMat,
    };
  }

  update(
    zones: TrophyGoalZoneSnapshot[] | undefined,
    time: number,
    highlightTeamId?: number | null
  ): void {
    const active = Boolean(zones && zones.length === 2);
    this.group.visible = active;
    if (!active || !zones) return;

    // Animate central trophy spawn spotlight pad
    this.centerRing.rotation.z = time * 0.9;
    this.centerBeamMat.opacity = 0.1 + 0.06 * Math.sin(time * 3.0);

    for (const z of zones) {
      const rig = this.goals[z.teamId === 1 ? 1 : 0];
      rig.group.position.set(z.x, z.y, z.z);
      const scale = z.radius / 1.68;
      rig.discMesh.scale.setScalar(scale);
      rig.dashedRing.scale.setScalar(scale);
      rig.dashedRing.rotation.y = (z.teamId === 0 ? 1 : -1) * time * 1.1;

      const isHighlighted = highlightTeamId === z.teamId;
      const pulse = 0.5 + 0.5 * Math.sin(time * (isHighlighted ? 9.0 : 3.2));
      rig.pillarMat.opacity = isHighlighted ? 0.24 + 0.16 * pulse : 0.09 + 0.05 * pulse;
      rig.ringMat.opacity = isHighlighted ? 1.0 : 0.72 + 0.18 * pulse;
      rig.beaconMat.emissiveIntensity = isHighlighted ? 1.2 + 0.8 * pulse : 0.65 + 0.3 * pulse;
      rig.beaconMesh.scale.setScalar(isHighlighted ? 1.15 + 0.22 * pulse : 1.0);
      rig.flagMesh.rotation.y = Math.sin(time * 4.2 + z.teamId * 1.8) * 0.14;
    }
  }
}
