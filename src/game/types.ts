export type GamePhase = 'title' | 'playing' | 'paused' | 'jumpscare' | 'gameover' | 'victory';

export type ObstacleKind = 'car' | 'angkot' | 'gerobak' | 'barrier' | 'motorcycle' | 'crates' | 'pothole';

export interface RoadObstacle {
  id: string;
  kind: ObstacleKind;
  x: number;
  z: number;
  width: number; // X extent
  depth: number; // Z extent
  rotY: number;
  isSolid: boolean; // potholes slow rather than block
}

export interface StreetlightDef {
  id: number;
  x: number;
  z: number;
  side: -1 | 1;
  flickerSpeed: number;
  flickerPhase: number;
  broken: boolean;
}

export interface HouseDef {
  id: number;
  x: number;
  z: number;
  side: -1 | 1;
  width: number;
  depth: number;
  height: number;
  hasDimLight: boolean;
  style: 0 | 1 | 2;
}

export interface PlayerState {
  x: number;
  z: number;
  yaw: number; // radians, 0 faces -Z (towards safe house)
  pitch: number; // vertical look radians
  stamina: number; // 0..100
  exhausted: boolean;
  flashlightOn: boolean;
  isSprinting: boolean;
  isMoving: boolean;
  inPothole: boolean;
  walkDistance: number;
  bobPhase: number;
  stepTimer: number;
  hitFlash: number;
  trauma: number; // 0..1 camera shake
}

export type PocongHopPhase = 'windup' | 'airborne' | 'landed';

export interface PocongState {
  x: number;
  z: number;
  y: number;
  hopPhase: PocongHopPhase;
  phaseTimer: number;
  hopStartX: number;
  hopStartZ: number;
  hopTargetX: number;
  hopTargetZ: number;
  hopDuration: number;
  hopPeakY: number;
  lookAwayTimer: number;
  teleportCooldown: number;
  speedMultiplier: number;
  lateralSign: 1 | -1;
  landedEvent: boolean; // one-shot edge for audio/dust
  teleportedEvent: boolean; // one-shot edge for audio sting
}

export interface InputState {
  moveForward: number; // -1..1
  moveRight: number; // -1..1
  sprintHeld: boolean;
  lookBackHeld: boolean;
  turnDelta: number; // accumulated radians
  pitchDelta: number; // accumulated radians
}

export interface HudSnapshot {
  phase: GamePhase;
  distanceRemaining: number; // integer meters
  progressPct: number; // 0..100
  stamina: number; // 0..100
  exhausted: boolean;
  flashlightOn: boolean;
  isSprinting: boolean;
  pocongDistance: number; // integer meters
  threatLevel: number; // 0..1
  lookingBack: boolean;
  muted: boolean;
  elapsedSec: number;
  bestTimeSec: number | null;
  bestDistanceM: number;
  scareActive: boolean;
  scareKind: 'flash' | 'shadow' | 'catch' | null;
  inPothole: boolean;
  jumpscareCount: number;
  caughtReason: string | null;
  canRevive: boolean;
}

export interface RunConfig {
  roadLength: number;
  roadHalfWidth: number;
  walkHalfWidth: number;
  playerRadius: number;
  baseWalkSpeed: number;
  sprintSpeed: number;
  exhaustedSpeed: number;
  potholeFactor: number;
  staminaDrainRate: number;
  staminaRegenRate: number;
  exhaustRecoverThreshold: number;
  catchRadius: number;
  eyeHeight: number;
  jumpscareDuration: number;
}

export const DEFAULT_CONFIG: RunConfig = {
  roadLength: 210,
  roadHalfWidth: 3.6,
  walkHalfWidth: 4.35,
  playerRadius: 0.45,
  baseWalkSpeed: 4.55,
  sprintSpeed: 7.85,
  exhaustedSpeed: 3.5,
  potholeFactor: 0.62,
  staminaDrainRate: 24,
  staminaRegenRate: 15,
  exhaustRecoverThreshold: 22,
  catchRadius: 1.45,
  eyeHeight: 1.62,
  jumpscareDuration: 1.05,
};
