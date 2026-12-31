import {
  DEFAULT_CONFIG,
  HouseDef,
  InputState,
  PlayerState,
  PocongState,
  RoadObstacle,
  RunConfig,
  StreetlightDef,
} from './types';

/** Deterministic PRNG (Mulberry32) so level layout is identical across runs and unit tests. */
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate deterministic obstacles along the midnight village road with guaranteed passable lanes. */
export function generateRoadObstacles(config: RunConfig = DEFAULT_CONFIG): RoadObstacle[] {
  const obstacles: RoadObstacle[] = [];

  // Iconic broken-down motorcycle right beside the player spawn (clear of center lane)
  obstacles.push({
    id: 'spawn-moto',
    kind: 'motorcycle',
    x: 2.35,
    z: -3.2,
    width: 0.9,
    depth: 2.0,
    rotY: 0.25,
    isSolid: true,
  });

  // Curated escalating setpieces along the 210m road so every segment feels handcrafted
  const placements: Array<{ kind: RoadObstacle['kind']; x: number; z: number; rotY?: number }> = [
    // Opening stretch (easy, teaches dodging)
    { kind: 'pothole', x: -0.6, z: -12 },
    { kind: 'crates', x: -2.55, z: -18, rotY: 0.15 },
    { kind: 'pothole', x: 1.1, z: -26 },
    { kind: 'gerobak', x: 2.15, z: -33, rotY: -0.1 },

    // Abandoned sedan + bamboo barrier slalom
    { kind: 'car', x: -1.85, z: -45, rotY: 0.18 },
    { kind: 'pothole', x: 1.8, z: -53 },
    { kind: 'barrier', x: 2.0, z: -62, rotY: -0.05 },
    { kind: 'motorcycle', x: -2.6, z: -70, rotY: -0.45 },

    // Mid village curve with Angkot minibus
    { kind: 'pothole', x: 0.0, z: -79 },
    { kind: 'angkot', x: 1.75, z: -89, rotY: -0.22 },
    { kind: 'crates', x: -2.6, z: -96, rotY: 0.35 },
    { kind: 'pothole', x: -1.2, z: -105 },
    { kind: 'barrier', x: -1.85, z: -114, rotY: 0.08 },

    // Darker rice-field crossing
    { kind: 'gerobak', x: -2.1, z: -126, rotY: 0.22 },
    { kind: 'pothole', x: 0.85, z: -133 },
    { kind: 'car', x: 1.85, z: -144, rotY: -0.14 },
    { kind: 'pothole', x: -1.4, z: -152 },
    { kind: 'motorcycle', x: 2.55, z: -159, rotY: 0.5 },

    // Final sprint gauntlet toward the Safe House glow
    { kind: 'barrier', x: -1.9, z: -168, rotY: -0.06 },
    { kind: 'angkot', x: -1.8, z: -179, rotY: 0.15 },
    { kind: 'pothole', x: 1.45, z: -186 },
    { kind: 'crates', x: 2.55, z: -193, rotY: -0.2 },
    { kind: 'pothole', x: -0.4, z: -199 },
  ];

  placements.forEach((p, idx) => {
    const dims = getObstacleDimensions(p.kind);
    obstacles.push({
      id: `obs-${idx}-${p.kind}`,
      kind: p.kind,
      x: p.x,
      z: p.z,
      width: dims.width,
      depth: dims.depth,
      rotY: p.rotY ?? 0,
      isSolid: p.kind !== 'pothole',
    });
  });

  // Verify road isn't wider than config bounds (keep props inside asphalt/shoulder)
  for (const obs of obstacles) {
    const maxOffset = config.walkHalfWidth - obs.width * 0.4;
    if (obs.x > maxOffset) obs.x = maxOffset;
    if (obs.x < -maxOffset) obs.x = -maxOffset;
  }

  return obstacles;
}

export function getObstacleDimensions(kind: RoadObstacle['kind']): { width: number; depth: number } {
  switch (kind) {
    case 'car':
      return { width: 1.9, depth: 4.1 };
    case 'angkot':
      return { width: 2.0, depth: 4.4 };
    case 'gerobak':
      return { width: 1.5, depth: 2.4 };
    case 'barrier':
      return { width: 2.4, depth: 0.65 };
    case 'motorcycle':
      return { width: 0.9, depth: 2.0 };
    case 'crates':
      return { width: 1.4, depth: 1.4 };
    case 'pothole':
      return { width: 1.8, depth: 2.2 };
  }
}

export function generateStreetlights(config: RunConfig = DEFAULT_CONFIG): StreetlightDef[] {
  const rng = createRng(40499);
  const lights: StreetlightDef[] = [];
  let idx = 0;
  for (let z = 6; z >= -config.roadLength + 12; z -= 18) {
    const side: -1 | 1 = idx % 2 === 0 ? -1 : 1;
    lights.push({
      id: idx,
      x: side * (config.roadHalfWidth + 0.95),
      z,
      side,
      flickerSpeed: 1.8 + rng() * 5.2,
      flickerPhase: rng() * Math.PI * 2,
      broken: rng() < 0.36,
    });
    idx++;
  }
  return lights;
}

export function generateVillageHouses(config: RunConfig = DEFAULT_CONFIG): HouseDef[] {
  const rng = createRng(88123);
  const houses: HouseDef[] = [];
  let id = 0;

  for (let z = 8; z >= -config.roadLength + 24; z -= 22) {
    for (const side of [-1, 1] as const) {
      // Leave open rice-field vistas intermittently so it feels like a real Indonesian village
      if (rng() < 0.38) continue;
      // Avoid overlapping the final safe house zone
      if (z < -config.roadLength + 34) continue;
      const depth = 6.2 + rng() * 2.8;
      const width = 5.4 + rng() * 2.4;
      const height = 2.9 + rng() * 0.7;
      houses.push({
        id: id++,
        x: side * (config.roadHalfWidth + 5.6 + width * 0.45),
        z: z + (rng() - 0.5) * 4,
        side,
        width,
        depth,
        height,
        hasDimLight: rng() < 0.25,
        style: Math.floor(rng() * 3) as 0 | 1 | 2,
      });
    }
  }
  return houses;
}

export function createInitialPlayerState(): PlayerState {
  return {
    x: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    stamina: 100,
    exhausted: false,
    flashlightOn: true,
    isSprinting: false,
    isMoving: false,
    inPothole: false,
    walkDistance: 0,
    bobPhase: 0,
    stepTimer: 0,
    hitFlash: 0,
    trauma: 0,
  };
}

export function createInitialPocongState(): PocongState {
  return {
    x: 0.4,
    z: 19.5,
    y: 0,
    hopPhase: 'windup',
    phaseTimer: 0.25,
    hopStartX: 0.4,
    hopStartZ: 19.5,
    hopTargetX: 0.4,
    hopTargetZ: 17.5,
    hopDuration: 0.48,
    hopPeakY: 0.82,
    lookAwayTimer: 0,
    teleportCooldown: 7.5,
    speedMultiplier: 1.0,
    lateralSign: 1,
    landedEvent: false,
    teleportedEvent: false,
  };
}

/**
 * Resolve horizontal circle vs AABB obstacle collision and clamp within road shoulder bounds.
 * Returns adjusted position and whether a solid collision occurred.
 */
export function resolvePlayerObstacles(
  x: number,
  z: number,
  obstacles: readonly RoadObstacle[],
  config: RunConfig = DEFAULT_CONFIG,
): { x: number; z: number; hitSolid: boolean; inPothole: boolean } {
  let rx = x;
  let rz = z;
  let hitSolid = false;
  let inPothole = false;
  const r = config.playerRadius;

  for (const obs of obstacles) {
    const hw = obs.width * 0.5;
    const hd = obs.depth * 0.5;
    const dx = rx - obs.x;
    const dz = rz - obs.z;

    if (!obs.isSolid) {
      if (Math.abs(dx) < hw + r * 0.4 && Math.abs(dz) < hd + r * 0.4) {
        inPothole = true;
      }
      continue;
    }

    // Closest point on AABB to circle center
    const closestX = Math.max(-hw, Math.min(hw, dx));
    const closestZ = Math.max(-hd, Math.min(hd, dz));
    const distX = dx - closestX;
    const distZ = dz - closestZ;
    const distSq = distX * distX + distZ * distZ;

    if (distSq < r * r) {
      hitSolid = true;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = r - dist;
        rx += (distX / dist) * push;
        rz += (distZ / dist) * push;
      } else {
        // Inside box center fallback: push out along shortest axis
        const penX = hw - Math.abs(dx) + r;
        const penZ = hd - Math.abs(dz) + r;
        if (penX < penZ) {
          rx += dx >= 0 ? penX : -penX;
        } else {
          rz += dz >= 0 ? penZ : -penZ;
        }
      }
    }
  }

  // Clamp to natural road shoulders so player cannot escape into void
  const limitX = config.walkHalfWidth - r;
  if (rx > limitX) rx = limitX;
  if (rx < -limitX) rx = -limitX;

  // Don't let player walk far behind spawn motorcycle area
  if (rz > 6.5) rz = 6.5;
  if (rz < -config.roadLength - 2) rz = -config.roadLength - 2;

  return { x: rx, z: rz, hitSolid, inPothole };
}

/**
 * Pure player movement, stamina, exhaustion hysteresis, and collision step.
 */
export function stepPlayer(
  player: PlayerState,
  input: InputState,
  obstacles: readonly RoadObstacle[],
  dt: number,
  config: RunConfig = DEFAULT_CONFIG,
): { stepped: boolean; collided: boolean } {
  // Update yaw & pitch
  player.yaw += input.turnDelta;
  player.pitch = Math.max(-0.55, Math.min(0.65, player.pitch + input.pitchDelta));

  // Normalize movement vector
  let f = input.moveForward;
  let r = input.moveRight;
  const mag = Math.hypot(f, r);
  if (mag > 1) {
    f /= mag;
    r /= mag;
  }

  player.isMoving = mag > 0.08;

  // Stamina and exhaustion hysteresis
  const wantsSprint = input.sprintHeld && player.isMoving && !player.exhausted;
  if (wantsSprint && player.stamina > 0) {
    player.isSprinting = true;
    player.stamina = Math.max(0, player.stamina - config.staminaDrainRate * dt);
    if (player.stamina <= 0.01) {
      player.exhausted = true;
      player.isSprinting = false;
    }
  } else {
    player.isSprinting = false;
    const regenFactor = player.isMoving ? 0.72 : 1.05;
    player.stamina = Math.min(100, player.stamina + config.staminaRegenRate * regenFactor * dt);
    if (player.exhausted && player.stamina >= config.exhaustRecoverThreshold) {
      player.exhausted = false;
    }
  }

  // Movement speed
  let speed = config.baseWalkSpeed;
  if (player.isSprinting) {
    speed = config.sprintSpeed;
  } else if (player.exhausted) {
    speed = config.exhaustedSpeed;
  }
  if (player.inPothole) {
    speed *= config.potholeFactor;
  }

  // Camera-relative horizontal basis (yaw=0 faces -Z)
  const sinY = Math.sin(player.yaw);
  const cosY = Math.cos(player.yaw);
  // Forward vector: (-sinY, -cosY), Right vector: (cosY, -sinY)
  const vx = (-sinY * f + cosY * r) * speed;
  const vz = (-cosY * f - sinY * r) * speed;

  const prevX = player.x;
  const prevZ = player.z;
  const nextX = prevX + vx * dt;
  const nextZ = prevZ + vz * dt;

  const resolved = resolvePlayerObstacles(nextX, nextZ, obstacles, config);
  player.x = resolved.x;
  player.z = resolved.z;
  player.inPothole = resolved.inPothole;

  const movedDist = Math.hypot(player.x - prevX, player.z - prevZ);
  player.walkDistance += movedDist;

  let stepped = false;
  if (movedDist > 0.002) {
    const stride = player.isSprinting ? 1.55 : 1.25;
    player.bobPhase += movedDist * (player.isSprinting ? 2.55 : 2.1);
    player.stepTimer += movedDist;
    if (player.stepTimer >= stride) {
      player.stepTimer -= stride;
      stepped = true;
    }
  } else {
    player.stepTimer = Math.min(player.stepTimer, 0.3);
  }

  // Decay trauma & hit flash
  player.trauma = Math.max(0, player.trauma - dt * 1.45);
  player.hitFlash = Math.max(0, player.hitFlash - dt * 2.5);

  if (resolved.hitSolid && movedDist < speed * dt * 0.35) {
    player.trauma = Math.min(1, player.trauma + 0.14);
  }

  return { stepped, collided: resolved.hitSolid };
}

/**
 * Compute road progress percentage (0 at start z=0, 1 at safe house z=-roadLength).
 */
export function getProgressRatio(playerZ: number, config: RunConfig = DEFAULT_CONFIG): number {
  return Math.max(0, Math.min(1, -playerZ / config.roadLength));
}

/**
 * Check whether the player is facing away from the Pocong (dot > 0 means looking away).
 */
export function isPlayerLookingAway(player: PlayerState, pocong: PocongState): boolean {
  const toPocongX = pocong.x - player.x;
  const toPocongZ = pocong.z - player.z;
  const dist = Math.hypot(toPocongX, toPocongZ);
  if (dist < 0.01) return false;
  // Player forward unit vector
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  const dot = fx * (toPocongX / dist) + fz * (toPocongZ / dist);
  return dot < -0.25; // Pocong is behind the player's viewing cone
}

/**
 * Pure Pocong chase AI step:
 * - Authentic hopping parabola (windup -> airborne hop -> land thud)
 * - Gets progressively faster as player nears the safe house
 * - Can blink/teleport closer in the fog when the player looks away for too long
 */
export function stepPocong(
  pocong: PocongState,
  player: PlayerState,
  dt: number,
  config: RunConfig = DEFAULT_CONFIG,
  allowTeleport = true,
): { caught: boolean; distance: number } {
  pocong.landedEvent = false;
  pocong.teleportedEvent = false;

  const progress = getProgressRatio(player.z, config);
  // Escalates smoothly from 1.0x at start to 1.56x near the Safe House
  pocong.speedMultiplier = 1.0 + progress * 0.56;

  const dx = player.x - pocong.x;
  const dz = player.z - pocong.z;
  const distance = Math.hypot(dx, dz);

  // Teleport / sudden appearance mechanic when player looks away
  const lookingAway = isPlayerLookingAway(player, pocong);
  pocong.teleportCooldown = Math.max(0, pocong.teleportCooldown - dt);

  if (allowTeleport && lookingAway && distance > 21 && pocong.teleportCooldown <= 0) {
    pocong.lookAwayTimer += dt;
    if (pocong.lookAwayTimer >= 3.2) {
      pocong.lookAwayTimer = 0;
      pocong.teleportCooldown = 9.5 - progress * 2.5;
      // Appear closer behind player in the fog (never unfairly right inside player!)
      const fx = -Math.sin(player.yaw);
      const fz = -Math.cos(player.yaw);
      const targetBehindDist = 11.5 - progress * 2.5;
      const sideOffset = (pocong.lateralSign * 1.45);
      pocong.lateralSign = pocong.lateralSign === 1 ? -1 : 1;
      pocong.x = Math.max(
        -config.roadHalfWidth + 0.6,
        Math.min(config.roadHalfWidth - 0.6, player.x - fx * targetBehindDist + (-fz) * sideOffset),
      );
      pocong.z = player.z - fz * targetBehindDist + fx * sideOffset;
      pocong.y = 0;
      pocong.hopPhase = 'windup';
      pocong.phaseTimer = 0.3;
      pocong.teleportedEvent = true;
    }
  } else {
    pocong.lookAwayTimer = Math.max(0, pocong.lookAwayTimer - dt * 0.8);
  }

  // Hopping state machine
  if (pocong.hopPhase === 'windup') {
    pocong.phaseTimer -= dt;
    pocong.y = 0;
    if (pocong.phaseTimer <= 0) {
      const toX = player.x - pocong.x;
      const toZ = player.z - pocong.z;
      const distNow = Math.hypot(toX, toZ) || 1;
      const nx = toX / distNow;
      const nz = toZ / distNow;

      // Slight eerie lateral weave when far, straight lunge when close
      const hopLength = Math.min(distNow, 2.55 * pocong.speedMultiplier);
      const lateralWeave = distNow > 6 ? pocong.lateralSign * 0.45 : 0;
      pocong.lateralSign = pocong.lateralSign === 1 ? -1 : 1;

      pocong.hopStartX = pocong.x;
      pocong.hopStartZ = pocong.z;
      pocong.hopTargetX = Math.max(
        -config.roadHalfWidth + 0.4,
        Math.min(config.roadHalfWidth - 0.4, pocong.x + nx * hopLength + (-nz) * lateralWeave),
      );
      pocong.hopTargetZ = pocong.z + nz * hopLength + nx * lateralWeave;
      pocong.hopDuration = Math.max(0.28, 0.48 / (0.85 + progress * 0.35));
      pocong.hopPeakY = 0.85 + Math.min(0.35, progress * 0.3);
      pocong.phaseTimer = 0;
      pocong.hopPhase = 'airborne';
    }
  } else if (pocong.hopPhase === 'airborne') {
    pocong.phaseTimer += dt;
    const t = Math.min(1, pocong.phaseTimer / pocong.hopDuration);
    pocong.x = pocong.hopStartX + (pocong.hopTargetX - pocong.hopStartX) * t;
    pocong.z = pocong.hopStartZ + (pocong.hopTargetZ - pocong.hopStartZ) * t;
    // Crisp parabolic hop arc
    pocong.y = 4 * pocong.hopPeakY * t * (1 - t);

    if (t >= 1) {
      pocong.y = 0;
      pocong.hopPhase = 'landed';
      pocong.phaseTimer = Math.max(0.08, 0.22 - progress * 0.08);
      pocong.landedEvent = true;
    }
  } else {
    pocong.phaseTimer -= dt;
    pocong.y = 0;
    if (pocong.phaseTimer <= 0) {
      pocong.hopPhase = 'windup';
      pocong.phaseTimer = Math.max(0.07, 0.19 - progress * 0.08);
    }
  }

  const finalDist = Math.hypot(player.x - pocong.x, player.z - pocong.z);
  return {
    caught: finalDist <= config.catchRadius,
    distance: finalDist,
  };
}

export function checkVictory(player: PlayerState, config: RunConfig = DEFAULT_CONFIG): boolean {
  return player.z <= -config.roadLength + 4.5;
}

/**
 * Pure helper validating every Z slice along the road retains a passable gap >= minGapWidth.
 */
export function hasPassableCorridor(
  obstacles: readonly RoadObstacle[],
  config: RunConfig = DEFAULT_CONFIG,
  minGapWidth = 1.9,
): boolean {
  const minX = -config.walkHalfWidth;
  const maxX = config.walkHalfWidth;

  for (let z = 0; z >= -config.roadLength; z -= 0.5) {
    // Gather solid intervals intersecting this Z slice (inflated by playerRadius slice check)
    const blocked: Array<[number, number]> = [];
    for (const obs of obstacles) {
      if (!obs.isSolid) continue;
      if (Math.abs(z - obs.z) <= obs.depth * 0.5 + 0.1) {
        blocked.push([obs.x - obs.width * 0.5, obs.x + obs.width * 0.5]);
      }
    }
    if (blocked.length === 0) continue;
    blocked.sort((a, b) => a[0] - b[0]);

    let cursor = minX;
    let maxGap = 0;
    for (const [start, end] of blocked) {
      if (start > cursor) {
        maxGap = Math.max(maxGap, start - cursor);
      }
      cursor = Math.max(cursor, end);
    }
    maxGap = Math.max(maxGap, maxX - cursor);

    if (maxGap < minGapWidth) {
      return false;
    }
  }
  return true;
}

/** Format distance remaining cleanly as rounded integer meters. */
export function getDistanceRemaining(playerZ: number, config: RunConfig = DEFAULT_CONFIG): number {
  return Math.max(0, Math.round(config.roadLength + playerZ - 4.5));
}

/** Convert Pocong proximity to normalized tension level 0..1 for vignette & audio drone. */
export function getThreatLevel(pocongDistance: number): number {
  if (pocongDistance >= 30) return 0;
  if (pocongDistance <= 3.5) return 1;
  return 1 - (pocongDistance - 3.5) / 26.5;
}
