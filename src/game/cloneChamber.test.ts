import assert from 'node:assert/strict';
import {
  CloneChamberRecord,
  computeCvCloneSpawnTransform,
  computeRespawnVitals,
  DEFAULT_CLONE_CHAMBER_DEF,
  PlayerSpawnBinding,
  RespawnManager,
  RespawnRequester,
} from './cloneChamber';

const manager = new RespawnManager(DEFAULT_CLONE_CHAMBER_DEF);

function makeBaseChamber(overrides: Partial<CloneChamberRecord> = {}): CloneChamberRecord {
  return {
    chamberId: 'ba:akua:10,20,30',
    structureId: 'ba:akua',
    structureClass: 'BA',
    label: 'Base Akua-442',
    planetId: 'akua',
    playfield: 'planet',
    structureExists: true,
    coreIntact: true,
    blockIntact: true,
    isPowered: true,
    batteryKwh: 42,
    powerCapacityKw: 60,
    ownerId: 'player-1',
    factionId: 'fac-alpha',
    accessMode: 'faction',
    localCoords: { x: 10, y: 20, z: 30 },
    isCellSolid: () => false,
    ...overrides,
  };
}

function makeBinding(overrides: Partial<PlayerSpawnBinding> = {}): PlayerSpawnBinding {
  return {
    playerId: 'player-1',
    chamberId: 'ba:akua:10,20,30',
    structureId: 'ba:akua',
    structureClass: 'BA',
    label: 'Base Akua-442',
    planetId: 'akua',
    localCoords: { x: 10, y: 20, z: 30 },
    boundAtMs: 1_000,
    lastUsedAtMs: 0,
    ...overrides,
  };
}

function makeRequester(overrides: Partial<RespawnRequester> = {}): RespawnRequester {
  return {
    playerId: 'player-1',
    factionId: 'fac-alpha',
    currentPlanetId: 'akua',
    currentPlayfield: 'planet',
    ...overrides,
  };
}

const CAPSULE = { x: 0, y: 12, z: 0 };
const ORBITAL_STATION = { x: 500, y: 900, z: -200 };

// Test 1: Chamber destroyed while player is away/dead -> homeLostNotice + Capsule fallback
{
  const binding = makeBinding();
  const snap = manager.evaluateRespawnOptions({
    requester: makeRequester(),
    binding,
    chambers: [], // chamber removed/destroyed
    capsuleFallbackPos: CAPSULE,
    nowMs: 50_000,
  });

  assert.ok(snap.homeLostNotice, 'Expected homeLostNotice when bound chamber is gone');
  assert.equal(snap.options[0].kind, 'home_chamber');
  assert.equal(snap.options[0].available, false);
  assert.equal(snap.options[0].state, 'damaged');
  assert.equal(snap.recommendedOptionId, 'fallback:capsule');
  console.log('✓ Test 1 passed: Destroyed chamber triggers homeLostNotice and Capsule fallback');
}

// Test 2: Base runs out of fuel/power before respawn -> marked unpowered & falls back
{
  const unpoweredBase = makeBaseChamber({
    isPowered: false,
    batteryKwh: 0,
    powerCapacityKw: 0,
  });
  const snap = manager.evaluateRespawnOptions({
    requester: makeRequester(),
    binding: makeBinding(),
    chambers: [unpoweredBase],
    capsuleFallbackPos: CAPSULE,
    nowMs: 50_000,
  });

  assert.equal(snap.options[0].available, false);
  assert.equal(snap.options[0].state, 'unpowered');
  assert.match(snap.options[0].unavailableReason ?? '', /energia|Offline/i);
  assert.equal(snap.recommendedOptionId, 'fallback:capsule');

  // When powered, Home Spawn is selected with burst cost
  const poweredSnap = manager.evaluateRespawnOptions({
    requester: makeRequester(),
    binding: makeBinding(),
    chambers: [makeBaseChamber()],
    capsuleFallbackPos: CAPSULE,
    nowMs: 50_000,
  });
  assert.equal(poweredSnap.options[0].available, true);
  assert.equal(poweredSnap.options[0].state, 'bound_ready');
  assert.equal(poweredSnap.options[0].powerBurstKwh, DEFAULT_CLONE_CHAMBER_DEF.respawnPowerCostKwh);
  assert.equal(poweredSnap.recommendedOptionId, 'home:ba:akua:10,20,30');
  console.log('✓ Test 2 passed: Power loss disables chamber and powered chamber applies burst cost');
}

// Test 3: Player kicked from owning faction -> access denied (restricted)
{
  const factionBase = makeBaseChamber({
    ownerId: 'leader-99',
    factionId: 'fac-alpha',
    accessMode: 'faction',
  });
  const kickedRequester = makeRequester({
    playerId: 'player-2',
    factionId: 'fac-rogue',
  });
  const res = manager.validateChamberForPlayer(factionBase, kickedRequester, 50_000, true);
  assert.equal(res.available, false);
  assert.equal(res.state, 'restricted');
  assert.match(res.reason ?? '', /Acesso negado/i);

  const memberRequester = makeRequester({
    playerId: 'player-2',
    factionId: 'fac-alpha',
  });
  const memberRes = manager.validateChamberForPlayer(factionBase, memberRequester, 50_000, false);
  assert.equal(memberRes.available, true);
  assert.equal(memberRes.state, 'ready');
  console.log('✓ Test 3 passed: Faction kick denies respawn while faction member is permitted');
}

// Test 4: Exit obstruction check -> uses fallback offset, or rejects if completely sealed
{
  // Block placed directly in front (10, 20, 31) -> should fall back to (10, 20, 29)
  const frontBlocked = makeBaseChamber({
    isCellSolid: (x, y, z) => x === 10 && y === 20 && z === 31,
  });
  const resPartial = manager.validateChamberForPlayer(frontBlocked, makeRequester(), 50_000, true);
  assert.equal(resPartial.available, true);
  assert.deepEqual(resPartial.safeWorldSpawn, { x: 10.5, y: 20.08, z: 29.5 });

  // Headroom blocked on every offset (y === 21 solid everywhere) -> obstructed
  const ceilingBlocked = makeBaseChamber({
    isCellSolid: (_x, y, _z) => y >= 21,
  });
  const resBlocked = manager.validateChamberForPlayer(ceilingBlocked, makeRequester(), 50_000, true);
  assert.equal(resBlocked.available, false);
  assert.equal(resBlocked.state, 'obstructed');
  console.log('✓ Test 4 passed: Primary exit obstruction uses fallback offset and full blockage rejects');
}

// Test 5: Moving & rotated Capital Vessel (CV) in Zero-G orbit + Orbital Fallback
{
  const cvTransform = {
    pos: { x: 1000, y: 500, z: -400 },
    yaw: Math.PI / 2, // 90 deg rotation around Y
    boundsOffset: { x: 2, y: 1, z: 2 },
  };
  const cvSpawn = computeCvCloneSpawnTransform(
    { x: 4, y: 2, z: 3 },
    cvTransform,
    () => false,
  );
  assert.ok(cvSpawn, 'Expected valid CV clone spawn transform');
  // Primary offset (0, 0, +1) -> voxel (4, 2, 4), minus boundsOffset (2, 1, 2) + center (0.5, 0.06, 0.5) => (2.5, 1.06, 2.5)
  assert.ok(Math.abs(cvSpawn.localShipPos.x - 2.5) < 1e-6);
  assert.ok(Math.abs(cvSpawn.localShipPos.y - 1.06) < 1e-6);
  assert.ok(Math.abs(cvSpawn.localShipPos.z - 2.5) < 1e-6);
  // At yaw = PI/2: cos=0, sin=1 => worldX = 1000 + localZ = 1002.5, worldZ = -400 - localX = -402.5
  assert.ok(Math.abs(cvSpawn.worldPos.x - 1002.5) < 1e-5);
  assert.ok(Math.abs(cvSpawn.worldPos.y - 501.06) < 1e-5);
  assert.ok(Math.abs(cvSpawn.worldPos.z - -402.5) < 1e-5);

  const cvRecord = makeBaseChamber({
    chamberId: 'cv:titan:4,2,3',
    structureId: 'cv:titan',
    structureClass: 'CV',
    label: 'CV Titan',
    playfield: 'orbit',
    localCoords: { x: 4, y: 2, z: 3 },
    structureTransform: cvTransform,
  });
  const orbitSnap = manager.evaluateRespawnOptions({
    requester: makeRequester({ currentPlayfield: 'orbit' }),
    binding: makeBinding({
      chamberId: cvRecord.chamberId,
      structureId: cvRecord.structureId,
      structureClass: 'CV',
      label: cvRecord.label,
    }),
    chambers: [cvRecord],
    capsuleFallbackPos: CAPSULE,
    orbitalFallbackPos: ORBITAL_STATION,
    nowMs: 50_000,
  });

  assert.equal(orbitSnap.recommendedOptionId, 'home:cv:titan:4,2,3');
  assert.ok(orbitSnap.options.some((o) => o.kind === 'orbital_fallback' && o.available));
  console.log('✓ Test 5 passed: Moving/rotated CV spawn transform and orbital fallback verified');
}

// Test 6: HV/SV grid restriction (blocked by default, enabled via data config override)
{
  const svChamber = makeBaseChamber({
    chamberId: 'sv:dart:1,1,1',
    structureId: 'sv:dart',
    structureClass: 'SV',
    label: 'SV Dart',
  });
  const denied = manager.validateChamberForPlayer(svChamber, makeRequester(), 50_000, false);
  assert.equal(denied.available, false);
  assert.equal(denied.state, 'restricted');

  const allowed = manager.validateChamberForPlayer(svChamber, makeRequester(), 50_000, false, {
    allowSmallVesselCloneChambers: true,
  });
  assert.equal(allowed.available, true);
  assert.equal(allowed.state, 'ready');
  console.log('✓ Test 6 passed: SV/HV restriction enforced by default and configurable via rules');
}

// Test 7: Cooldown enforcement & difficulty-scaled vital restoration
{
  const coolingBase = makeBaseChamber({ lastUsedAtMs: 46_000 });
  const duringCooldown = manager.validateChamberForPlayer(coolingBase, makeRequester(), 50_000, true, {
    difficulty: 'balanced', // 10s cooldown -> 6s left
  });
  assert.equal(duringCooldown.available, false);
  assert.equal(duringCooldown.state, 'cooldown');
  assert.equal(duringCooldown.cooldownRemainingSec, 6);

  const afterCooldown = manager.validateChamberForPlayer(coolingBase, makeRequester(), 57_000, true, {
    difficulty: 'balanced',
  });
  assert.equal(afterCooldown.available, true);

  const easyVitals = computeRespawnVitals('light');
  const hardVitals = computeRespawnVitals('hard');
  assert.equal(easyVitals.healthRatio, 1.0);
  assert.ok(hardVitals.healthRatio < easyVitals.healthRatio);
  console.log('✓ Test 7 passed: Cooldown window and difficulty vital restoration verified');
}

console.log('All 7 Clone Chamber & RespawnManager unit tests passed!');
