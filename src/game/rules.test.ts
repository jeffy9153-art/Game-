import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkVictory,
  createInitialPlayerState,
  createInitialPocongState,
  generateRoadObstacles,
  getDistanceRemaining,
  getProgressRatio,
  getThreatLevel,
  hasPassableCorridor,
  isPlayerLookingAway,
  resolvePlayerObstacles,
  stepPlayer,
  stepPocong,
} from './rules';
import { DEFAULT_CONFIG, InputState } from './types';

function emptyInput(): InputState {
  return {
    moveForward: 0,
    moveRight: 0,
    sprintHeld: false,
    lookBackHeld: false,
    turnDelta: 0,
    pitchDelta: 0,
  };
}

test('generated road layout always keeps a passable corridor >= 1.9m wide', () => {
  const obstacles = generateRoadObstacles(DEFAULT_CONFIG);
  assert.ok(obstacles.length >= 15, 'should populate road with varied obstacles');
  assert.equal(hasPassableCorridor(obstacles, DEFAULT_CONFIG, 1.9), true);
});

test('solid obstacle collision pushes player out and never traps inside box', () => {
  const obstacles = [
    {
      id: 'test-car',
      kind: 'car' as const,
      x: 0,
      z: -10,
      width: 2.0,
      depth: 4.0,
      rotY: 0,
      isSolid: true,
    },
  ];
  const res = resolvePlayerObstacles(0.2, -10, obstacles, DEFAULT_CONFIG);
  assert.equal(res.hitSolid, true);
  const insideX = Math.abs(res.x) < 1.0 + DEFAULT_CONFIG.playerRadius - 0.01;
  const insideZ = Math.abs(res.z - -10) < 2.0 + DEFAULT_CONFIG.playerRadius - 0.01;
  assert.equal(insideX && insideZ, false);
});

test('player clamps inside road shoulder bounds', () => {
  const resLeft = resolvePlayerObstacles(-20, -10, [], DEFAULT_CONFIG);
  const resRight = resolvePlayerObstacles(20, -10, [], DEFAULT_CONFIG);
  assert.ok(resLeft.x >= -DEFAULT_CONFIG.walkHalfWidth + DEFAULT_CONFIG.playerRadius - 0.001);
  assert.ok(resRight.x <= DEFAULT_CONFIG.walkHalfWidth - DEFAULT_CONFIG.playerRadius + 0.001);
});

test('stamina drains while sprinting, triggers exhaustion, and recovers with hysteresis', () => {
  const player = createInitialPlayerState();
  const sprintInput: InputState = { ...emptyInput(), moveForward: 1, sprintHeld: true };

  // Drain completely until exhaustion triggers
  for (let i = 0; i < 120; i++) {
    stepPlayer(player, sprintInput, [], 0.05, DEFAULT_CONFIG);
    if (player.exhausted) break;
  }
  assert.equal(player.stamina, 0);
  assert.equal(player.exhausted, true);
  assert.equal(player.isSprinting, false);

  // Stop sprinting and check recovery hysteresis
  const restInput = emptyInput();
  stepPlayer(player, restInput, [], 0.5, DEFAULT_CONFIG);
  assert.ok(player.stamina > 0 && player.stamina < DEFAULT_CONFIG.exhaustRecoverThreshold);
  assert.equal(player.exhausted, true, 'should stay exhausted until above threshold');

  for (let i = 0; i < 40; i++) {
    stepPlayer(player, restInput, [], 0.05, DEFAULT_CONFIG);
  }
  assert.equal(player.exhausted, false, 'should recover once stamina exceeds threshold');
});

test('Pocong chases player, hops vertically, and speeds up as player progresses', () => {
  const player = createInitialPlayerState();
  const pocong = createInitialPocongState();
  const startDist = Math.hypot(player.x - pocong.x, player.z - pocong.z);

  let sawAirborne = false;
  for (let i = 0; i < 80; i++) {
    stepPocong(pocong, player, 0.05, DEFAULT_CONFIG, false);
    if (pocong.y > 0.1) sawAirborne = true;
  }
  const endDist = Math.hypot(player.x - pocong.x, player.z - pocong.z);
  assert.equal(sawAirborne, true, 'Pocong must hop off the ground');
  assert.ok(endDist < startDist, 'Pocong should close distance toward stationary player');

  const earlySpeed = pocong.speedMultiplier;
  player.z = -180;
  stepPocong(pocong, player, 0.05, DEFAULT_CONFIG, false);
  assert.ok(pocong.speedMultiplier > earlySpeed, 'Pocong speed multiplier should increase with progress');
});

test('Pocong teleports closer when player looks away for extended time', () => {
  const player = createInitialPlayerState(); // yaw=0 faces -Z
  const pocong = createInitialPocongState();
  pocong.z = 34; // far behind player
  pocong.teleportCooldown = 0;

  assert.equal(isPlayerLookingAway(player, pocong), true);

  let teleported = false;
  for (let i = 0; i < 100; i++) {
    stepPocong(pocong, player, 0.05, DEFAULT_CONFIG, true);
    if (pocong.teleportedEvent) {
      teleported = true;
      break;
    }
  }
  assert.equal(teleported, true, 'Pocong should blink closer when player looks away');
  assert.ok(Math.abs(pocong.z - player.z) < 20, 'Pocong should appear closer behind player');
});

test('Pocong catch triggers loss and reaching safe house triggers victory', () => {
  const player = createInitialPlayerState();
  const pocong = createInitialPocongState();
  pocong.x = player.x;
  pocong.z = player.z + 0.8;

  const chaseResult = stepPocong(pocong, player, 0.05, DEFAULT_CONFIG, false);
  assert.equal(chaseResult.caught, true);

  player.z = -100;
  assert.equal(checkVictory(player, DEFAULT_CONFIG), false);
  assert.ok(getProgressRatio(player.z, DEFAULT_CONFIG) > 0.4);
  assert.ok(getDistanceRemaining(player.z, DEFAULT_CONFIG) > 100);

  player.z = -DEFAULT_CONFIG.roadLength + 3;
  assert.equal(checkVictory(player, DEFAULT_CONFIG), true);
  assert.equal(getDistanceRemaining(player.z, DEFAULT_CONFIG), 0);
  assert.equal(getThreatLevel(35), 0);
  assert.equal(getThreatLevel(2), 1);
});
