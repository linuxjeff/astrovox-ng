/**
 * Unit tests for Empyrion-inspired Energy, Mass/Volume & CPU systems (BA / HV / SV / CV).
 * Run with: npx tsx src/game/gridSystems.test.ts
 */
import assert from 'node:assert/strict';
import {
  computeCpuEfficiency,
  computeGridStats,
  computePowerState,
  GridStatsCache,
  resolveCpuTier,
} from './gridSystems';
import { BlockId, normalizeModularDifficulty } from './types';

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

// 1. CPU Tier resolution & combat fallback (T4 -> T3 -> T2 -> T1)
runTest('CPU combat fallback: T4 intact without lower tiers, then loses 1 extender -> falls back to T3/T2/T1', () => {
  // 4x T4 intact with ZERO T2/T3 duplicated -> still unlocks T4!
  const t4Only = resolveCpuTier('CV', { 4: 4 });
  assert.equal(t4Only.activeTier, 4);
  assert.equal(t4Only.fallbackActive, false);
  assert.equal(t4Only.cpuLimit, 96000);

  // Combat destroys 1x T4 extender (3/4 remain) with 2x T3 backup installed -> falls back to T3!
  const fallbackT3 = resolveCpuTier('CV', { 4: 3, 3: 2 });
  assert.equal(fallbackT3.activeTier, 3);
  assert.equal(fallbackT3.installedHighestTier, 4);
  assert.equal(fallbackT3.fallbackActive, true);
  assert.equal(fallbackT3.cpuLimit, 48000);

  // Combat destroys 1x T3 as well (1/2 T3, 1/1 T2) -> falls back to T2!
  const fallbackT2 = resolveCpuTier('CV', { 4: 3, 3: 1, 2: 1 });
  assert.equal(fallbackT2.activeTier, 2);
  assert.equal(fallbackT2.fallbackActive, true);
  assert.equal(fallbackT2.cpuLimit, 22000);

  // No intact tier sets left -> falls back cleanly to Core T1
  const fallbackT1 = resolveCpuTier('CV', { 4: 3, 3: 1, 2: 0 });
  assert.equal(fallbackT1.activeTier, 1);
  assert.equal(fallbackT1.fallbackActive, true);
  assert.equal(fallbackT1.cpuLimit, 7800);
});

// 2. Soft-cap CPU efficiency curve + CPU toggle OFF
runTest('CPU soft-cap degrades gracefully without bricking and respects cpuEnabled=false toggle', () => {
  assert.equal(computeCpuEfficiency(2500, 3200, true), 1.0);
  const mildOver = computeCpuEfficiency(4800, 3200, true); // 150% load
  assert.ok(mildOver < 1.0 && mildOver > 0.55, `Expected mild overload efficiency ~0.63, got ${mildOver}`);

  const extremeOver = computeCpuEfficiency(999999, 3200, true);
  assert.equal(extremeOver, 0.25, 'Efficiency must never drop below operational floor 0.25');

  // Toggle CPU off -> always 100%
  assert.equal(computeCpuEfficiency(999999, 3200, false), 1.0);
});

// 3. Power states: Normal, Redline with capacitor buffering & priority shedding, and Blackout
runTest('Power states handle Normal, Redline surge buffering, priority load shedding, and Blackout', () => {
  const normal = computePowerState(80, 120, 40, 100);
  assert.equal(normal.state, 'normal');
  assert.equal(normal.thrustPowerMult, 1.0);
  assert.equal(normal.netChargeKw, 40);
  assert.equal(normal.shedGroups.length, 0);

  // Redline with empty capacitor -> progressive degradation & automatic shedding of lights/production/warp
  const redline = computePowerState(170, 100, 0, 100);
  assert.equal(redline.state, 'redline');
  assert.ok(redline.thrustPowerMult < 0.7 && redline.thrustPowerMult >= 0.28);
  assert.ok(redline.shedGroups.includes('lights'));
  assert.ok(redline.shedGroups.includes('production'));

  // Blackout when 0 generation & 0 capacitor
  const blackout = computePowerState(60, 0, 0, 100);
  assert.equal(blackout.state, 'blackout');
  assert.equal(blackout.devicePowerMult, 0);
  assert.ok(blackout.shedGroups.includes('lifeSupport'));
});

// 4. High-gravity cargo overload on SV vs Zero-G orbit vs HV hover degradation vs BA
runTest('Weight/Volume & Gravity: overloaded SV cannot lift in high-G, flies in 0g, HV hover degrades, BA ignores flight', () => {
  const svBlocks: Record<number, number> = {
    [BlockId.SHIP_COCKPIT]: 1,
    [BlockId.BASE_HULL]: 14,
    [BlockId.SHIP_THRUSTER]: 2,
    [BlockId.CARGO_POD]: 2,
    [BlockId.CARGO_EXTENDER]: 2,
  };

  // Empty SV on 0.66g Kepler -> easily liftable
  const emptySv = computeGridStats({
    structureClass: 'SV',
    blockCounts: svBlocks,
    generatedPowerKw: 60,
    batteryKwh: 26,
    gravityMps2: 6.47,
  });
  assert.equal(emptySv.canLiftOff, true);
  assert.ok(emptySv.thrustToWeightRatio > 5.0);

  // Overloaded with 400 Uranium Ore (~38 tons!) on 1.4g high-gravity planet -> TWR < 1.0 -> cannot climb!
  const heavyHighGSv = computeGridStats({
    structureClass: 'SV',
    blockCounts: svBlocks,
    cargo: { [BlockId.URANIUM_ORE]: 400 },
    generatedPowerKw: 60,
    batteryKwh: 26,
    gravityMps2: 13.73, // 1.4g
  });
  assert.ok(heavyHighGSv.thrustToWeightRatio < 1.0, `Expected TWR < 1.0, got ${heavyHighGSv.thrustToWeightRatio}`);
  assert.equal(heavyHighGSv.canLiftOff, false);
  assert.equal(heavyHighGSv.climbMult, 0);
  assert.ok(heavyHighGSv.bottlenecks.some((b) => b.includes('Empuxo Vertical')));

  // Same heavy SV in Zero-G orbit -> can fly (TWR = 99), but mass slows braking/acceleration inertia
  const heavyOrbitSv = computeGridStats({
    structureClass: 'SV',
    blockCounts: svBlocks,
    cargo: { [BlockId.URANIUM_ORE]: 400 },
    generatedPowerKw: 60,
    batteryKwh: 26,
    gravityMps2: 0,
  });
  assert.equal(heavyOrbitSv.canLiftOff, true);
  assert.ok(heavyOrbitSv.brakingMult < 0.75, `Expected heavy inertia braking < 0.75, got ${heavyOrbitSv.brakingMult}`);

  // HV overloaded on 1.0g -> hover height degrades smoothly
  const heavyHv = computeGridStats({
    structureClass: 'HV',
    blockCounts: {
      [BlockId.HOVER_CORE]: 1,
      [BlockId.BASE_HULL]: 10,
      [BlockId.SHIP_THRUSTER]: 1,
      [BlockId.CARGO_POD]: 1,
    },
    cargo: { [BlockId.URANIUM_ORE]: 100 },
    generatedPowerKw: 35,
    batteryKwh: 14,
    gravityMps2: 9.81,
  });
  assert.ok(heavyHv.hoverHeightMult < 0.85, `Expected HV hover degradation, got ${heavyHv.hoverHeightMult}`);

  // BA has no flight physics, tracks CPU, power, and production speed
  const base = computeGridStats({
    structureClass: 'BA',
    blockCounts: {
      [BlockId.SOLAR_PANEL]: 4,
      [BlockId.POWER_CAPACITOR]: 2,
      [BlockId.CRAFTING_BENCH]: 2,
      [BlockId.O2_GENERATOR]: 1,
    },
    generatedPowerKw: 56,
    batteryKwh: 120,
    gravityMps2: 6.47,
  });
  assert.equal(base.canLiftOff, false);
  assert.equal(base.powerState, 'normal');
  assert.ok(base.maxBatteryKwh >= 170);
  assert.equal(base.productionSpeedMult, 1.0);
});

// 5. Signal groups (Economy mode zeros dynamic thruster kW & reduces standby CPU)
runTest('Signal Groups: Economy mode zeros thruster power draw and cuts standby CPU', () => {
  const blocks = {
    [BlockId.SHIP_CORE_LARGE]: 1,
    [BlockId.SHIP_THRUSTER]: 6,
    [BlockId.JUMP_DRIVE]: 1,
    [BlockId.O2_GENERATOR]: 2,
  };
  const active = computeGridStats({
    structureClass: 'CV',
    blockCounts: blocks,
    generatedPowerKw: 180,
    batteryKwh: 95,
    gravityMps2: 9.81,
    thrustActivity: 1.0,
    signalGroups: { thrusters: true, warp: true },
  });
  const eco = computeGridStats({
    structureClass: 'CV',
    blockCounts: blocks,
    generatedPowerKw: 180,
    batteryKwh: 95,
    gravityMps2: 9.81,
    thrustActivity: 1.0,
    signalGroups: { thrusters: false, warp: false },
  });
  assert.ok(active.dynamicThrusterKw > 0);
  assert.equal(eco.dynamicThrusterKw, 0);
  assert.equal(eco.economyModeActive, true);
  assert.ok(eco.powerDemandKw < active.powerDemandKw);
  assert.ok(eco.cpuUsed < active.cpuUsed);
});

// 6. GridStatsCache incremental debounce avoids redundant recomputation
runTest('GridStatsCache avoids redundant recomputes and debounces cargo updates', () => {
  const cache = new GridStatsCache(150);
  let calls = 0;
  const compute = () => {
    calls++;
    return computeGridStats({
      structureClass: 'SV',
      blockCounts: { [BlockId.SHIP_COCKPIT]: 1, [BlockId.SHIP_THRUSTER]: 2 },
      generatedPowerKw: 60,
      batteryKwh: 20,
      gravityMps2: 6.47,
    });
  };
  cache.getOrCompute(1000, 'ctxA', compute);
  cache.getOrCompute(1016, 'ctxA', compute);
  cache.getOrCompute(1032, 'ctxA', compute);
  assert.equal(calls, 1, 'Repeated frames with unchanged context must hit cache');

  cache.markCargoDirty(1050);
  cache.getOrCompute(1100, 'ctxA', compute); // within 150ms debounce
  assert.equal(calls, 1, 'Cargo dirty within debounce window should wait');

  cache.getOrCompute(1210, 'ctxA', compute); // after 150ms debounce
  assert.equal(calls, 2, 'Cargo dirty after debounce window should recompute once');
});

// 7. Backward compatibility for legacy saved difficulty configs
runTest('Legacy ModularDifficultyConfig safely defaults cpuEnabled, cpuLimitMult, massVolumeEnabled', () => {
  const legacyNormalized = normalizeModularDifficulty({ o2DrainMult: 1.0, wantedEnabled: true }, 'balanced');
  assert.equal(legacyNormalized.cpuEnabled, true);
  assert.equal(legacyNormalized.cpuLimitMult, 1.0);
  assert.equal(legacyNormalized.massVolumeEnabled, true);
});

console.log('ALL GRID SYSTEMS TESTS PASSED (7/7)');
