/**
 * Empyrion-inspired Clone Chamber & Authoritative Respawn Manager for AstroVox.
 *
 * Completely decoupled from rendering and Three.js so it can run deterministically
 * on both client and authoritative multiplayer servers.
 */

import type { StructureClass } from './gridSystems';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export type CloneChamberAccessMode = 'private' | 'faction' | 'public';

export type CloneChamberVisualState =
  | 'bound_ready'
  | 'ready'
  | 'unpowered'
  | 'damaged'
  | 'obstructed'
  | 'cooldown'
  | 'restricted';

export interface CloneChamberDef {
  id: string;
  name: string;
  /** Structure classes allowed to host a functional Clone Chamber (default: BA & CV) */
  allowedGridTypes: StructureClass[];
  /** Continuous standby/active power draw (kW) */
  powerDrawKw: number;
  /** Capacitor energy burst consumed when materializing a clone (kWh) */
  respawnPowerCostKwh: number;
  /** Base cooldown between clone uses (seconds) */
  cooldownSec: number;
  /** Primary spawn offset relative to the chamber block */
  spawnOffset: Vec3Like;
  /** Fallback safe offsets tested if primary exit cell is obstructed */
  fallbackOffsets: Vec3Like[];
  /** CPU points consumed by the Clone Chamber */
  cpuCost: number;
  /** Structural mass in kg */
  massKg: number;
}

export const DEFAULT_CLONE_CHAMBER_DEF: CloneChamberDef = {
  id: 'clone_chamber_mk1',
  name: 'Câmara de Clonagem',
  allowedGridTypes: ['BA', 'CV'],
  powerDrawKw: 10,
  respawnPowerCostKwh: 6,
  cooldownSec: 10,
  spawnOffset: { x: 0, y: 0, z: 1 },
  fallbackOffsets: [
    { x: 0, y: 0, z: -1 },
    { x: 1, y: 0, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
  ],
  cpuCost: 260,
  massKg: 320,
};

export interface PlayerSpawnBinding {
  playerId: string;
  chamberId: string;
  structureId: string;
  structureClass: StructureClass;
  label: string;
  planetId: string;
  /** World block coords for BA, or ship voxel (dx, dy, dz) for CV */
  localCoords: Vec3Like;
  boundAtMs: number;
  lastUsedAtMs: number;
}

export interface StructureTransform {
  /** World origin of the structure (e.g. CV shipPos) */
  pos: Vec3Like;
  /** Yaw rotation in radians around Y axis */
  yaw: number;
  /** Mesh local offset from voxel coords (e.g. ship mesh bounds.offsetX/Y/Z) */
  boundsOffset?: Vec3Like;
}

export interface CloneChamberRecord {
  chamberId: string;
  structureId: string;
  structureClass: StructureClass;
  label: string;
  planetId: string;
  playfield: 'planet' | 'orbit';
  structureExists: boolean;
  coreIntact: boolean;
  blockIntact: boolean;
  isPowered: boolean;
  batteryKwh: number;
  powerCapacityKw: number;
  ownerId: string;
  factionId: string | null;
  accessMode: CloneChamberAccessMode;
  localCoords: Vec3Like;
  /** Provided for moving/orbiting CVs so local spawn transforms cleanly to world coords */
  structureTransform?: StructureTransform;
  /** Authoritative collision query in the same coordinate space as localCoords */
  isCellSolid: (x: number, y: number, z: number) => boolean;
  /** Optional last-used timestamp (ms) for per-chamber cooldown */
  lastUsedAtMs?: number;
}

export interface RespawnRequester {
  playerId: string;
  factionId: string | null;
  currentPlanetId: string;
  currentPlayfield: 'planet' | 'orbit';
  lastDeathPos?: Vec3Like;
}

export interface RespawnRulesConfig {
  /** Optional casual/modded override allowing HV/SV clone chambers */
  allowSmallVesselCloneChambers?: boolean;
  /** Cooldown override in seconds (defaults to def.cooldownSec) */
  cooldownSecOverride?: number;
  /** Difficulty level for vital restoration scaling */
  difficulty?: 'light' | 'balanced' | 'hard' | 'custom';
  /** Creative mode bypasses power & cooldown checks */
  isCreative?: boolean;
}

export interface CloneChamberValidationResult {
  available: boolean;
  state: CloneChamberVisualState;
  reason: string | null;
  cooldownRemainingSec: number;
  safeLocalSpawn: Vec3Like | null;
  safeWorldSpawn: Vec3Like | null;
  spawnYaw: number;
  powerBurstKwh: number;
}

export type RespawnOptionKind =
  | 'home_chamber'
  | 'other_chamber'
  | 'capsule_fallback'
  | 'orbital_fallback';

export interface RespawnOption {
  id: string;
  kind: RespawnOptionKind;
  title: string;
  subtitle: string;
  planetId: string;
  playfield: 'planet' | 'orbit';
  structureClass: StructureClass | null;
  structureId: string | null;
  chamberId: string | null;
  isHome: boolean;
  available: boolean;
  state: CloneChamberVisualState | 'fallback';
  unavailableReason: string | null;
  cooldownRemainingSec: number;
  powerBurstKwh: number;
  localSpawn: Vec3Like | null;
  worldSpawn: Vec3Like | null;
  spawnYaw: number;
}

export interface RespawnVitals {
  healthRatio: number;
  oxygenRatio: number;
  thirst: number;
  hunger: number;
  energy: number;
}

export interface RespawnEvaluationSnapshot {
  options: RespawnOption[];
  recommendedOptionId: string;
  homeLostNotice: string | null;
}

/**
 * Computes exact safe local & world spawn transform for a Clone Chamber mounted
 * on a Capital Vessel (CV) — even while the CV is moving, rotated, or in Zero-G orbit.
 */
export function computeCvCloneSpawnTransform(
  chamberVoxel: Vec3Like,
  transform: StructureTransform,
  isVoxelSolid: (dx: number, dy: number, dz: number) => boolean,
  def: CloneChamberDef = DEFAULT_CLONE_CHAMBER_DEF,
): { localShipPos: Vec3Like; worldPos: Vec3Like; yaw: number } | null {
  const candidates = [def.spawnOffset, ...def.fallbackOffsets];
  let chosenVoxel: Vec3Like | null = null;

  for (const off of candidates) {
    const tx = Math.round(chamberVoxel.x + off.x);
    const ty = Math.round(chamberVoxel.y + off.y);
    const tz = Math.round(chamberVoxel.z + off.z);
    // Capsule check: 2-block headroom (feet + head) must be clear
    if (!isVoxelSolid(tx, ty, tz) && !isVoxelSolid(tx, ty + 1, tz)) {
      chosenVoxel = { x: tx, y: ty, z: tz };
      break;
    }
  }

  if (!chosenVoxel) return null;

  const offX = transform.boundsOffset?.x ?? 0;
  const offY = transform.boundsOffset?.y ?? 0;
  const offZ = transform.boundsOffset?.z ?? 0;

  // Ship-interior local coordinates (feet centered on the chosen deck cell)
  const localShipPos: Vec3Like = {
    x: chosenVoxel.x - offX + 0.5,
    y: chosenVoxel.y - offY + 0.06,
    z: chosenVoxel.z - offZ + 0.5,
  };

  // Rotate local CV vector by ship yaw into world space
  const cosY = Math.cos(transform.yaw);
  const sinY = Math.sin(transform.yaw);
  const worldPos: Vec3Like = {
    x: transform.pos.x + localShipPos.x * cosY + localShipPos.z * sinY,
    y: transform.pos.y + localShipPos.y,
    z: transform.pos.z - localShipPos.x * sinY + localShipPos.z * cosY,
  };

  return { localShipPos, worldPos, yaw: transform.yaw };
}

/**
 * Checks primary and fallback offsets on a planetary Base (BA) grid with 2-block vertical capsule clearance.
 */
export function findSafeBaseChamberSpawn(
  chamberBlock: Vec3Like,
  isBlockSolid: (bx: number, by: number, bz: number) => boolean,
  def: CloneChamberDef = DEFAULT_CLONE_CHAMBER_DEF,
): Vec3Like | null {
  const candidates = [def.spawnOffset, ...def.fallbackOffsets];
  for (const off of candidates) {
    const bx = Math.floor(chamberBlock.x + off.x);
    const by = Math.floor(chamberBlock.y + off.y);
    const bz = Math.floor(chamberBlock.z + off.z);
    if (!isBlockSolid(bx, by, bz) && !isBlockSolid(bx, by + 1, bz)) {
      return { x: bx + 0.5, y: by + 0.08, z: bz + 0.5 };
    }
  }
  return null;
}

/**
 * Computes vital restoration ratios upon respawn according to difficulty rules.
 */
export function computeRespawnVitals(
  difficulty: 'light' | 'balanced' | 'hard' | 'custom' = 'balanced',
): RespawnVitals {
  if (difficulty === 'light') {
    return { healthRatio: 1.0, oxygenRatio: 1.0, thirst: 95, hunger: 95, energy: 100 };
  }
  if (difficulty === 'hard') {
    return { healthRatio: 0.65, oxygenRatio: 0.85, thirst: 65, hunger: 65, energy: 70 };
  }
  return { healthRatio: 0.88, oxygenRatio: 1.0, thirst: 80, hunger: 80, energy: 90 };
}

/**
 * Authoritative RespawnManager implementing the full Empyrion validation chain:
 * Grid Class -> Structure & Core -> Chamber Integrity -> Permission/Faction -> Power -> Cooldown -> Clearance -> Fallback.
 */
export class RespawnManager {
  private readonly def: CloneChamberDef;

  constructor(def: CloneChamberDef = DEFAULT_CLONE_CHAMBER_DEF) {
    this.def = def;
  }

  public getDefinition(): CloneChamberDef {
    return this.def;
  }

  public hasPermission(record: CloneChamberRecord, requester: RespawnRequester): boolean {
    if (record.accessMode === 'public') return true;
    if (record.ownerId === requester.playerId) return true;
    if (
      record.accessMode === 'faction' &&
      record.factionId !== null &&
      requester.factionId !== null &&
      record.factionId === requester.factionId
    ) {
      return true;
    }
    return false;
  }

  public validateChamberForPlayer(
    record: CloneChamberRecord,
    requester: RespawnRequester,
    nowMs: number,
    isBoundHome: boolean,
    rules: RespawnRulesConfig = {},
  ): CloneChamberValidationResult {
    const allowed = rules.allowSmallVesselCloneChambers
      ? (['BA', 'CV', 'HV', 'SV'] as StructureClass[])
      : this.def.allowedGridTypes;

    const fail = (
      state: CloneChamberVisualState,
      reason: string,
      cooldownRemainingSec = 0,
    ): CloneChamberValidationResult => ({
      available: false,
      state,
      reason,
      cooldownRemainingSec,
      safeLocalSpawn: null,
      safeWorldSpawn: null,
      spawnYaw: record.structureTransform?.yaw ?? 0,
      powerBurstKwh: rules.isCreative ? 0 : this.def.respawnPowerCostKwh,
    });

    // 1. Structure class restriction (BA & CV only by default)
    if (!allowed.includes(record.structureClass)) {
      return fail(
        'restricted',
        `Classe ${record.structureClass} não suporta Câmara de Clonagem completa (use BA ou CV).`,
      );
    }

    // 2. Structure & Core existence
    if (!record.structureExists || !record.coreIntact) {
      return fail('damaged', 'Estrutura ou núcleo destruído.');
    }

    // 3. Chamber block integrity
    if (!record.blockIntact) {
      return fail('damaged', 'Câmara de Clonagem destruída ou avariada.');
    }

    // 4. Authoritative ownership / faction permission check
    if (!this.hasPermission(record, requester)) {
      return fail('restricted', 'Acesso negado: sem permissão de proprietário ou facção.');
    }

    // 5. Energy & Power Burst integration
    const burstCost = rules.isCreative ? 0 : this.def.respawnPowerCostKwh;
    if (!rules.isCreative) {
      const hasBurstOrGen =
        record.batteryKwh >= burstCost || record.powerCapacityKw >= this.def.powerDrawKw * 2;
      if (!record.isPowered || !hasBurstOrGen) {
        return fail('unpowered', 'Estrutura sem energia ou combustível (Offline).');
      }
    }

    // 6. Optional cooldown check
    const baseCooldown =
      rules.cooldownSecOverride !== undefined
        ? rules.cooldownSecOverride
        : rules.difficulty === 'light'
          ? 0
          : rules.difficulty === 'hard'
            ? 20
            : this.def.cooldownSec;
    if (!rules.isCreative && baseCooldown > 0 && record.lastUsedAtMs && record.lastUsedAtMs > 0) {
      const elapsedSec = (nowMs - record.lastUsedAtMs) / 1000;
      if (elapsedSec < baseCooldown) {
        const rem = Math.ceil(baseCooldown - elapsedSec);
        return fail('cooldown', `Câmara em recarga (${rem}s restantes).`, rem);
      }
    }

    // 7. Spawn clearance / capsule obstruction check (world or moving CV local transform)
    if (record.structureClass === 'CV' && record.structureTransform) {
      const cvSpawn = computeCvCloneSpawnTransform(
        record.localCoords,
        record.structureTransform,
        record.isCellSolid,
        this.def,
      );
      if (!cvSpawn) {
        return fail('obstructed', 'Saída da câmara obstruída por blocos no convés.');
      }
      return {
        available: true,
        state: isBoundHome ? 'bound_ready' : 'ready',
        reason: null,
        cooldownRemainingSec: 0,
        safeLocalSpawn: cvSpawn.localShipPos,
        safeWorldSpawn: cvSpawn.worldPos,
        spawnYaw: cvSpawn.yaw,
        powerBurstKwh: burstCost,
      };
    }

    const baseSpawn = findSafeBaseChamberSpawn(record.localCoords, record.isCellSolid, this.def);
    if (!baseSpawn) {
      return fail('obstructed', 'Saída da câmara obstruída por blocos.');
    }

    return {
      available: true,
      state: isBoundHome ? 'bound_ready' : 'ready',
      reason: null,
      cooldownRemainingSec: 0,
      safeLocalSpawn: baseSpawn,
      safeWorldSpawn: baseSpawn,
      spawnYaw: 0,
      powerBurstKwh: burstCost,
    };
  }

  /**
   * Builds the full list of respawn options for the Death UI, flagging why any
   * Home Spawn or secondary chamber is unavailable and always guaranteeing a safe fallback.
   */
  public evaluateRespawnOptions(params: {
    requester: RespawnRequester;
    binding: PlayerSpawnBinding | null;
    chambers: CloneChamberRecord[];
    capsuleFallbackPos: Vec3Like;
    orbitalFallbackPos?: Vec3Like | null;
    nowMs: number;
    rules?: RespawnRulesConfig;
  }): RespawnEvaluationSnapshot {
    const {
      requester,
      binding,
      chambers,
      capsuleFallbackPos,
      orbitalFallbackPos,
      nowMs,
      rules = {},
    } = params;

    const options: RespawnOption[] = [];
    let homeLostNotice: string | null = null;
    let boundFound = false;

    const chamberMap = new Map<string, CloneChamberRecord>();
    for (const c of chambers) {
      chamberMap.set(c.chamberId, c);
    }

    // 1. Evaluate Bound Home Spawn first
    if (binding) {
      const rec = chamberMap.get(binding.chamberId);
      if (!rec) {
        homeLostNotice = `Home Spawn perdido: "${binding.label}" foi destruída ou não está mais acessível.`;
        options.push({
          id: `home:${binding.chamberId}`,
          kind: 'home_chamber',
          title: `Câmara de Clonagem — ${binding.label}`,
          subtitle: `${binding.structureClass} · Vínculo Principal (Home)`,
          planetId: binding.planetId,
          playfield: 'planet',
          structureClass: binding.structureClass,
          structureId: binding.structureId,
          chamberId: binding.chamberId,
          isHome: true,
          available: false,
          state: 'damaged',
          unavailableReason: 'Câmara destruída ou removida.',
          cooldownRemainingSec: 0,
          powerBurstKwh: rules.isCreative ? 0 : this.def.respawnPowerCostKwh,
          localSpawn: null,
          worldSpawn: null,
          spawnYaw: 0,
        });
      } else {
        boundFound = true;
        const mergedRecord: CloneChamberRecord = {
          ...rec,
          lastUsedAtMs: Math.max(rec.lastUsedAtMs ?? 0, binding.lastUsedAtMs ?? 0),
        };
        const res = this.validateChamberForPlayer(mergedRecord, requester, nowMs, true, rules);
        if (!res.available) {
          homeLostNotice = `Home Spawn indisponível (${rec.label}): ${res.reason}`;
        }
        options.push({
          id: `home:${rec.chamberId}`,
          kind: 'home_chamber',
          title: `Câmara de Clonagem — ${rec.label}`,
          subtitle: `${rec.structureClass} · ${rec.playfield === 'orbit' ? 'Em Órbita' : 'Superfície'} · Home Spawn`,
          planetId: rec.planetId,
          playfield: rec.playfield,
          structureClass: rec.structureClass,
          structureId: rec.structureId,
          chamberId: rec.chamberId,
          isHome: true,
          available: res.available,
          state: res.state,
          unavailableReason: res.reason,
          cooldownRemainingSec: res.cooldownRemainingSec,
          powerBurstKwh: res.powerBurstKwh,
          localSpawn: res.safeLocalSpawn,
          worldSpawn: res.safeWorldSpawn,
          spawnYaw: res.spawnYaw,
        });
      }
    }

    // 2. Other accessible chambers (e.g., player bound a Base, also owns a CV with Clone Chamber)
    for (const rec of chambers) {
      if (boundFound && binding && rec.chamberId === binding.chamberId) continue;
      // Only show chambers the player could plausibly use (owner/faction/public)
      if (!this.hasPermission(rec, requester)) continue;
      const res = this.validateChamberForPlayer(rec, requester, nowMs, false, rules);
      options.push({
        id: `chamber:${rec.chamberId}`,
        kind: 'other_chamber',
        title: `Câmara de Clonagem — ${rec.label}`,
        subtitle: `${rec.structureClass} · ${rec.playfield === 'orbit' ? 'Em Órbita' : 'Superfície'}`,
        planetId: rec.planetId,
        playfield: rec.playfield,
        structureClass: rec.structureClass,
        structureId: rec.structureId,
        chamberId: rec.chamberId,
        isHome: false,
        available: res.available,
        state: res.state,
        unavailableReason: res.reason,
        cooldownRemainingSec: res.cooldownRemainingSec,
        powerBurstKwh: res.powerBurstKwh,
        localSpawn: res.safeLocalSpawn,
        worldSpawn: res.safeWorldSpawn,
        spawnYaw: res.spawnYaw,
      });
    }

    // 3. Orbital Station Fallback (when dying in orbit)
    if (requester.currentPlayfield === 'orbit' && orbitalFallbackPos) {
      options.push({
        id: 'fallback:orbital',
        kind: 'orbital_fallback',
        title: 'Estação Orbital Polaris (Fallback)',
        subtitle: 'Deck pressurizado em órbita · Sempre disponível em órbita',
        planetId: requester.currentPlanetId,
        playfield: 'orbit',
        structureClass: null,
        structureId: null,
        chamberId: null,
        isHome: false,
        available: true,
        state: 'fallback',
        unavailableReason: null,
        cooldownRemainingSec: 0,
        powerBurstKwh: 0,
        localSpawn: orbitalFallbackPos,
        worldSpawn: orbitalFallbackPos,
        spawnYaw: 0,
      });
    }

    // 4. Planetary Emergency Capsule Fallback (always available!)
    options.push({
      id: 'fallback:capsule',
      kind: 'capsule_fallback',
      title: 'Cápsula de Emergência (Spawn Inicial)',
      subtitle: 'Superfície planetária · Fallback garantido',
      planetId: requester.currentPlanetId,
      playfield: 'planet',
      structureClass: null,
      structureId: null,
      chamberId: null,
      isHome: false,
      available: true,
      state: 'fallback',
      unavailableReason: null,
      cooldownRemainingSec: 0,
      powerBurstKwh: 0,
      localSpawn: capsuleFallbackPos,
      worldSpawn: capsuleFallbackPos,
      spawnYaw: 0,
    });

    const firstAvailable = options.find((o) => o.available) ?? options[options.length - 1];
    return {
      options,
      recommendedOptionId: firstAvailable.id,
      homeLostNotice,
    };
  }
}
