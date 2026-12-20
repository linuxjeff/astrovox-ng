import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SpaceAudio } from './audio';
import {
  CloneChamberRecord,
  CloneChamberVisualState,
  computeRespawnVitals,
  DEFAULT_CLONE_CHAMBER_DEF,
  PlayerSpawnBinding,
  RespawnEvaluationSnapshot,
  RespawnManager,
} from './cloneChamber';
import {
  computeGridStats,
  DEFAULT_SIGNAL_GROUPS,
  getBlockEngineeringSpec,
  GridStats,
  GridStatsCache,
  planetGravityToMps2,
  shipClassToStructureClass,
  SIGNAL_GROUP_META,
  SignalGroupId,
  SignalGroupState,
  tallyVoxelBlocks,
} from './gridSystems';
import {
  AstronautEntity,
  CelestialSky,
  createAstronautModel,
  createCelestialSky,
  createCropVisualModel,
  createDroneModel,
  createDungeonVisualModel,
  createFarmAnimalModel,
  createHeldToolsModel,
  createModularShipMesh,
  createOrbitalSiteModel,
  createOrbitalSpaceScene,
  createOrbitalStationModel,
  createPlanetaryVillageModel,
  createPlasmaBolt,
  createPoiBeaconModel,
  createSpaceshipModel,
  createTechTombModel,
  createWindTurbineRotorMesh,
  createWreckageModel,
  CropVisualEntity,
  DungeonVisualEntity,
  FarmAnimalEntity,
  getShipVoxelBounds,
  HeldToolsEntity,
  ModularShipEntity,
  OrbitalSiteEntity,
  OrbitalSpaceScene,
  OrbitalStationEntity,
  ParticlePool,
  PlasmaBoltEntity,
  PoiBeaconEntity,
  SentinelDrone,
  SpaceshipEntity,
  TechTombEntity,
  updateCropVisualModel,
  updateFarmAnimalModel,
  VillageHubEntity,
  WindTurbineProp,
  WreckageEntity,
} from './entities';
import {
  ArtisanMachineData,
  computeProduceSellPrice,
  createDefaultFarmCalendar,
  CROP_DEFS,
  CropId,
  CropQuality,
  DAYS_PER_SEASON,
  FARM_ANIMAL_SPECS,
  FARM_PRODUCE_DEFS,
  FARM_SEASONS,
  FarmAnimalData,
  FarmAnimalSpecies,
  FarmCalendarState,
  FarmHudSnapshot,
  FarmProduceId,
  FarmProduceStack,
  getAnimalHearts,
  getCropStage,
  getFarmXpForNextLevel,
  isFertilizerSpecialId,
  isSeedSpecialId,
  makeCropKey,
  PlantedCropData,
  QUALITY_META,
  rollAnimalProduceQuality,
  rollHarvestQuality,
  rollNextWeather,
  sanitizeArtisanMachine,
  sanitizeFarmAnimal,
  sanitizeFarmCalendar,
  sanitizePlantedCrop,
  SEASON_ORDER,
  SEED_TO_CROP,
  SeedItemId,
  TargetedAnimalHud,
  TargetedCropHud,
  WEATHER_META,
} from './farming';
import { CoopClient } from './network';
import { GamepadPoller } from './gamepad';
import {
  ActiveMission,
  ALL_FACTIONS,
  clampStanding,
  createInitialStandings,
  FactionId,
  getStandingTier,
  HUMAN_FACTION_IDS,
  HumanFactionId,
  isFactionHostileToPlayer,
  MAX_ACTIVE_MISSIONS,
  MISSION_TEMPLATE_BY_ID,
  MissionObjectiveKind,
  sanitizeActiveMissions,
  sanitizeStandings,
  StandingMap,
} from './factions';
import {
  COMMODITY_BY_ID,
  getSystemMarketQuotes,
  sanitizeTradeCargo,
  STAR_ECONOMIES,
  TradeCargoMap,
} from './economy';
import {
  ARMOR_DEFS,
  ARMOR_SLOT_LABELS,
  ARMOR_SLOTS,
  ArmorBonuses,
  ArmorLoadout,
  ArmorSlot,
  computeArmorBonuses,
  createArmorPiece,
  createEmptyArmorLoadout,
  pickLootArmorDef,
  sanitizeArmorLoadout,
} from './armor';
import { createVoxelAtlas, VoxelAtlasResources } from './textures';
import {
  addItemToPlayerInventory,
  addItemToSlots,
  cloneSlots,
  countItemInSlots,
  createEmptySlots,
  deriveInventorySnapshot,
  normalizeSlots,
  quickStackMatching,
  removeItemFromSlots,
  sortSlotRange,
} from './inventory';
import {
  ActiveDungeonHud,
  ActiveToolMode,
  ANGELITA_XP_VALUE,
  armorToItemId,
  AutoSaveSummary,
  BASE_JETPACK_DURATION_SEC,
  BLOCK_DEFS,
  BlockId,
  BlockIdValue,
  blockToItemId,
  BLUEPRINTS,
  BoardedShipHud,
  ChatMessage,
  CLASSIC_GALAXY_SEED,
  computeStarDistanceLy,
  CustomBlueprint,
  DamageIndicatorHud,
  DamageIndicatorKind,
  DEFAULT_DAY_CYCLE_MINUTES,
  DEFAULT_HOTBAR,
  DEFAULT_MODULAR_DIFFICULTY,
  detectDifficultyPreset,
  DIFFICULTY_PRESETS,
  DifficultyLevel,
  DungeonStatusInfo,
  EnemyArchetype,
  GameMode,
  GamePhase,
  getActiveGalaxySeed,
  getAvailableSkillPoints,
  getInventoryItemMeta,
  getLevelBonuses,
  getLevelRankTitle,
  getPlanetDungeonsAround,
  getPlanetOrbitalSites,
  getPlanetPoisAround,
  getPlanetVillagesAround,
  getSkillBonuses,
  getTechForRecipe,
  HOTBAR_SIZE,
  HudSnapshot,
  INVENTORY_SIZE,
  InventoryItemId,
  isRecipeTechUnlocked,
  itemIdToArmor,
  itemIdToBlock,
  itemIdToSpecial,
  itemIdToWeapon,
  MapMarker,
  MarkerIconType,
  MaybeInventorySlot,
  MINING_TIERS,
  ModularDifficultyConfig,
  ModularShipData,
  NearbyBuildableShip,
  normalizeGalaxySeedLabel,
  normalizeModularDifficulty,
  O2_TANK_TIERS,
  ORBITAL_STATION_POS,
  OrbitalSiteStatusInfo,
  isValidPlanetId,
  PLANET_VILLAGES,
  PLANETS,
  PlanetId,
  PlayfieldType,
  PoiStatusInfo,
  PowerGridHud,
  PRODUCIBLE_BLOCK_IDS,
  QUALITY_SETTINGS,
  QualityPreset,
  RAW_SELL_PRICES,
  RECIPES,
  RemotePlayerInfo,
  setActiveGalaxySeed,
  SharedShipInfo,
  SHIP_CLASS_SPECS,
  SHIP_PART_BLOCKS,
  ShipInteriorPrompt,
  ShipSummaryHud,
  ShipVoxel,
  SHOP_OFFERS,
  SKILL_TREE,
  SPECIAL_ITEM_DEFS,
  specialToItemId,
  STAR_SYSTEMS,
  STORAGE_SLOT_COUNT,
  StorageContainerData,
  TECH_TREE,
  TechTombData,
  TechTombHud,
  VendorHubKind,
  VillageStatusInfo,
  WANTED_LEVEL_LABELS,
  WantedState,
  WEAPON_TIERS,
  weaponToItemId,
  xpRequiredForLevel,
} from './types';
import {
  generateProceduralWeapon,
  getWeaponDurabilityPct,
  getWeaponRepairCost,
  getWeaponScrapYield,
  MAX_ARSENAL_SIZE,
  MAX_WEAPON_REPAIRS,
  ProceduralWeapon,
  sanitizeProceduralWeapon,
  WEAPON_ARCHETYPE_META,
  WEAPON_RARITY_META,
  WeaponDropSource,
} from './weapons';
import {
  buildEcosystemSnapshot,
  computeCrossBubbleBonuses,
  type CrossBubbleBonuses,
  type EcosystemEvalInput,
} from './synergies';
import {
  buildTutorialSnapshot,
  createEmptyTutorialFlags,
  sanitizeTutorialFlags,
  TUTORIAL_QUESTS_BY_ID,
  type TutorialEvalInput,
  type TutorialFlags,
  type TutorialSnapshot,
} from './tutorials';
import { VoxelHit, VoxelWorld } from './world';
import {
  deleteSaveSlot,
  duplicateSaveSlot,
  generateSaveId,
  listSaveSummaries,
  loadSlotRecord,
  renameSaveSlot,
  SaveSlotRecord,
  saveSlotRecord,
  SAVES_INDEX_STORAGE_KEY,
} from './saveStore';

export { deleteSaveSlot, duplicateSaveSlot, renameSaveSlot };

const STORAGE_PREFIX = 'astrovox_save_v3_';
const MARKERS_STORAGE_KEY = 'astrovox_markers_v1';
const LOOTED_POIS_STORAGE_KEY = 'astrovox_looted_pois_v1';
const CLEARED_DUNGEONS_STORAGE_KEY = 'astrovox_cleared_dungeons_v1';
const EXPLORED_ORBITAL_SITES_KEY = 'astrovox_explored_orbital_sites_v1';
const AUTOSAVE_STORAGE_KEY = 'astrovox_autosave_v1';
const SHIP_STORAGE_KEY = 'astrovox_modular_ship_v1';
const CUSTOM_BLUEPRINTS_STORAGE_KEY = 'astrovox_custom_blueprints_v1';
const TOMBS_STORAGE_KEY = 'astrovox_tech_tombs_v1';
const PROGRESSION_STORAGE_KEY = 'astrovox_progression_v1';
const SETTINGS_STORAGE_KEY = 'astrovox_settings_v1';
const BASE_STORAGES_KEY = 'astrovox_base_storages_v1';
const CROPS_STORAGE_KEY = 'astrovox_planted_crops_v1';
const FARM_STATE_STORAGE_KEY = 'astrovox_farm_state_v1';
const ORBIT_ALTITUDE_Y = 54;
const ORBIT_EXIT_ALTITUDE_Y = 78;

interface AutoSavePayload {
  version: number;
  savedAt: number;
  playerName: string;
  roomCode: string;
  isOnlineRoom: boolean;
  galaxySeed?: string;
  planetId: PlanetId;
  playfield: PlayfieldType;
  gameMode: GameMode;
  difficulty: DifficultyLevel;
  modularDifficulty?: ModularDifficultyConfig;
  dayCycleMinutes: number;
  creativeFly: boolean;
  playerPos: [number, number, number];
  lastSurfacePos: [number, number, number];
  yaw: number;
  pitch: number;
  inShip: boolean;
  shipPos: [number, number, number];
  shipYaw: number;
  health: number;
  oxygen: number;
  o2TankTier: number;
  thirst: number;
  hunger: number;
  energy: number;
  activeTool: ActiveToolMode;
  miningTier: number;
  miningCharge: number;
  weaponTier: number;
  selectedSlot: number;
  slots: MaybeInventorySlot[];
  worldEpochMs: number;
  playerLevel: number;
  playerXp: number;
  credits: number;
  unlockedSkills?: string[];
  unlockedTechs?: string[];
  coalFuelSec?: number;
  uraniumFuelSec?: number;
  deuteriumWaterSec?: number;
  gridBatteryKwh?: number;
  weaponsArsenal?: ProceduralWeapon[];
  equippedWeaponId?: string | null;
  armorLoadout?: ArmorLoadout;
  plantedCrops?: PlantedCropData[];
  farmCalendar?: FarmCalendarState;
  farmAnimals?: FarmAnimalData[];
  artisanMachines?: ArtisanMachineData[];
  farmPantry?: FarmProduceStack[];
  factionStandings?: StandingMap;
  activeMissions?: ActiveMission[];
  completedMissionsCount?: number;
  visitedSystemIds?: string[];
  tradeCargo?: TradeCargoMap;
  tutorialFlags?: TutorialFlags;
  tutorialClaimedIds?: string[];
  pinnedTutorialQuestId?: string | null;
  homeSpawnBinding?: PlayerSpawnBinding | null;
}

let legacyMigrationChecked = false;

/** One-time automatic migration of a pre-existing single save into the unlimited multi-save store */
export function ensureLegacySaveMigrated(): void {
  if (legacyMigrationChecked) return;
  legacyMigrationChecked = true;
  try {
    if (localStorage.getItem(SAVES_INDEX_STORAGE_KEY) !== null) return;
    const raw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<AutoSavePayload>;
    if (!parsed || typeof parsed.savedAt !== 'number' || !parsed.planetId) return;

    const savedSeed =
      typeof parsed.galaxySeed === 'string' && parsed.galaxySeed.trim()
        ? parsed.galaxySeed.trim()
        : CLASSIC_GALAXY_SEED;
    const prevSeed = getActiveGalaxySeed().label;
    if (prevSeed !== savedSeed) setActiveGalaxySeed(savedSeed);
    if (!isValidPlanetId(parsed.planetId)) {
      if (prevSeed !== savedSeed) setActiveGalaxySeed(prevSeed);
      return;
    }
    const planetName = PLANETS[parsed.planetId]?.name ?? parsed.planetId;
    if (prevSeed !== savedSeed) setActiveGalaxySeed(prevSeed);

    const diffLevel: DifficultyLevel =
      parsed.difficulty === 'light' ||
      parsed.difficulty === 'hard' ||
      parsed.difficulty === 'custom'
        ? parsed.difficulty
        : 'balanced';
    const modularDifficulty = normalizeModularDifficulty(parsed.modularDifficulty, diffLevel);
    const playerName =
      typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName : 'Explorador';

    // Gather legacy per-planet voxel edits
    const planetEdits: Record<string, Array<[string, number]>> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        const pid = key.slice(STORAGE_PREFIX.length);
        try {
          const arr = JSON.parse(localStorage.getItem(key) || '[]');
          if (Array.isArray(arr) && arr.length > 0) planetEdits[pid] = arr;
        } catch {
          // ignore
        }
      }
    }

    let modularShip: SaveSlotRecord<AutoSavePayload>['modularShip'] = null;
    try {
      const rawShip = localStorage.getItem(SHIP_STORAGE_KEY);
      if (rawShip) {
        const s = JSON.parse(rawShip);
        if (s?.ship && Array.isArray(s.ship.blocks) && s.ship.blocks.length > 0) {
          modularShip = {
            ship: s.ship as ModularShipData,
            pos: [Number(s.pos?.[0]) || 4.5, Number(s.pos?.[1]) || 12, Number(s.pos?.[2]) || 4.5],
            yaw: typeof s.yaw === 'number' ? s.yaw : Math.PI * 0.25,
          };
        }
      }
    } catch {
      // ignore
    }

    const parseArray = <T,>(key: string): T[] => {
      try {
        const r = localStorage.getItem(key);
        if (!r) return [];
        const p = JSON.parse(r);
        return Array.isArray(p) ? (p as T[]) : [];
      } catch {
        return [];
      }
    };

    const id = 'save_legacy_1';
    const name = `${playerName} — ${parsed.gameMode === 'creative' ? 'Criativo' : 'Sobrevivência'}`.slice(0, 36);
    const summary: AutoSaveSummary = {
      id,
      name,
      createdAt: parsed.savedAt,
      savedAt: parsed.savedAt,
      planetId: parsed.planetId,
      planetName,
      playerName,
      gameMode: parsed.gameMode === 'creative' ? 'creative' : 'survival',
      difficulty: detectDifficultyPreset(modularDifficulty),
      modularDifficulty,
      playerLevel: typeof parsed.playerLevel === 'number' && parsed.playerLevel >= 1 ? parsed.playerLevel : 1,
      credits: typeof parsed.credits === 'number' && parsed.credits >= 0 ? parsed.credits : 50,
      galaxySeed: savedSeed,
    };

    const record: SaveSlotRecord<AutoSavePayload> = {
      id,
      name,
      createdAt: parsed.savedAt,
      savedAt: parsed.savedAt,
      autosave: parsed as AutoSavePayload,
      planetEdits,
      modularShip,
      storages: parseArray<StorageContainerData>(BASE_STORAGES_KEY),
      techTombs: parseArray<TechTombData>(TOMBS_STORAGE_KEY),
      markers: parseArray<MapMarker>(MARKERS_STORAGE_KEY),
      lootedPoiIds: parseArray<string>(LOOTED_POIS_STORAGE_KEY),
      clearedDungeonIds: parseArray<string>(CLEARED_DUNGEONS_STORAGE_KEY),
      exploredOrbitalSiteIds: parseArray<string>(EXPLORED_ORBITAL_SITES_KEY),
    };

    void saveSlotRecord(record, summary);
  } catch {
    // Ignore migration errors
  }
}

export function listSavedExpeditions(): AutoSaveSummary[] {
  ensureLegacySaveMigrated();
  return listSaveSummaries();
}

export function getAutoSaveSummary(): AutoSaveSummary | null {
  return listSavedExpeditions()[0] ?? null;
}

export function clearAutoSave() {
  try {
    localStorage.removeItem(AUTOSAVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

const CREATIVE_HOTBAR: BlockIdValue[] = [
  BlockId.BASE_HULL,
  BlockId.HOVER_CORE,
  BlockId.SHIP_COCKPIT,
  BlockId.SHIP_CORE_LARGE,
  BlockId.SHIP_THRUSTER,
  BlockId.JUMP_DRIVE,
  BlockId.CARGO_POD,
  BlockId.CRAFTING_BENCH,
  BlockId.STORAGE_CRATE,
];

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _colorC = new THREE.Color();

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onNetworkUpdate: (info: {
    connected: boolean;
    roomCode: string;
    players: RemotePlayerInfo[];
  }) => void;
  onChatUpdate: (messages: ChatMessage[]) => void;
  onTilePreviewsReady: (previews: Record<number, string>) => void;
  onOpenTrade?: (hub: VendorHubKind) => void;
  onOpenLevelBench?: () => void;
  onOpenCraft?: (viaBench: boolean) => void;
  onOpenStorage?: () => void;
  onOpenPowerGrid?: () => void;
  onOpenShipModal?: () => void;
  onOpenFarm?: (tab?: 'crops' | 'animals' | 'artisan' | 'shipping') => void;
}

export class AstroVoxEngine {
  private container: HTMLDivElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private quality: QualityPreset;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  private atlas: VoxelAtlasResources;
  private sky: CelestialSky;
  private world: VoxelWorld;
  private introShip: SpaceshipEntity;
  private modularShipMesh: ModularShipEntity | null = null;
  private wreckage: WreckageEntity;
  private heldTools: HeldToolsEntity;
  private particles: ParticlePool;
  private audio: SpaceAudio;
  private coop: CoopClient;

  private highlightBox: THREE.LineSegments;
  private laserLine: THREE.Line;
  private laserTimer = 0;

  // Game & player state
  private activeSaveId: string | null = null;
  private activeSaveName = 'Nova Expedição';
  private activeSaveCreatedAt = Date.now();
  private planetEditsCache = new Map<string, Array<[string, number]>>();
  private pendingPersistTimer: number | null = null;
  private phase: GamePhase = 'title';
  private gameMode: GameMode = 'survival';
  private difficulty: DifficultyLevel = 'balanced';
  private modularDifficulty: ModularDifficultyConfig = { ...DEFAULT_MODULAR_DIFFICULTY };
  private dayCycleMinutes = DEFAULT_DAY_CYCLE_MINUTES;
  private creativeFly = false;
  private lastSpaceTapMs = 0;
  private customBlueprints: CustomBlueprint[] = [];
  private lastPoiSectorKey = '';
  private lastDynamicStructPos = new THREE.Vector2(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
  private planetId: PlanetId = 'kepler';

  // Level progression, Skill Tree, Angelita Tech Unlocks & Galactic Economy
  private playerLevel = 1;
  private playerXp = 0;
  private angelitas = 0;
  private credits = 50;
  private unlockedSkills = new Set<string>();
  private unlockedTechs = new Set<string>();
  private lastDeathLevelLoss: { fromLevel: number; toLevel: number } | null = null;

  // Tech Tombs (inventory recovery on death) & Trading Hubs (Village + True Orbital Space Station)
  private playfield: PlayfieldType = 'planet';
  private orbitalSpace: OrbitalSpaceScene | null = null;
  private lastSurfacePos = new THREE.Vector3(6, 14, 6);
  private orbitalTransitionTimer = 0;
  private orbitalTransitionText: string | null = null;
  private shipWeaponCooldown = 0;
  private hoverTargetOffset = 2.2;
  // Wanted Level (0..5) for pursuing faction or pirates
  private wantedLevel = 0;
  private wantedState: WantedState = 'clear';
  private wantedFactionId: FactionId | null = null;
  private wantedTimer = 0;
  private wantedMaxTimer = 22;
  private wantedReinforceTimer = 0;
  private wantedContactTimer = 0;
  private wantedSuppressedTimer = 0;
  // 4 Human Factions (start neutral), Pirates, 80 Mission Types & NMS Galactic Trade Cargo
  private factionStandings: StandingMap = createInitialStandings();
  private galaxySeed: string = CLASSIC_GALAXY_SEED;
  private activeMissions: ActiveMission[] = [];
  private completedMissionsCount = 0;
  private visitedSystemIds = new Set<string>(['kepler_sys']);
  private tradeCargo: TradeCargoMap = {};
  private techTombs: TechTombData[] = [];
  private tombEntities = new Map<string, TechTombEntity>();
  private nearTomb: TechTombHud | null = null;
  private villageHubs = new Map<string, VillageHubEntity>();
  private orbitalStation: OrbitalStationEntity | null = null;
  private orbitalSiteVisuals: OrbitalSiteEntity[] = [];
  private exploredOrbitalSiteIds = new Set<string>();
  private spawnedOrbitalSiteGuards = new Set<string>();
  private nearOrbitalSite: HudSnapshot['nearOrbitalSite'] = null;
  private nearVendor: { kind: VendorHubKind; name: string; vendorTitle: string } | null = null;
  private nearLevelBench = false;
  private nearCraftingBench = false;
  private storages = new Map<string, StorageContainerData>();
  private openStorageKey: string | null = null;
  private playerPos = new THREE.Vector3(8.2, 13.0, 6.2);
  private playerVel = new THREE.Vector3();
  private yaw = 0.85;
  private pitch = -0.14;
  private onGround = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jetpackActive = false;
  private energyDraining = false;
  private spaceBoosterActive = false;
  private jetpackBurnout = false;

  // Crash-landing intro cutscene state
  private introTime = 0;
  private introImpacted = false;
  private introAlarmCooldown = 0;
  private introCaption: string | null = null;
  private wreckSmokeAcc = 0;
  private readonly wreckPos = new THREE.Vector3(4.5, 11.0, 4.5);

  // Modular Voxel Spaceship state (starts WITHOUT a working ship!)
  private activeShip: ModularShipData | null = null;
  private dismantledStash: {
    orbitalFuel: number;
    jumpFuel: number;
    cargo: Record<number, number>;
  } | null = null;
  private nearbyBuildableShip: NearbyBuildableShip | null = null;
  private shipPos = new THREE.Vector3(4.5, 12.0, 4.5);
  private shipYaw = Math.PI * 0.25;
  private shipPitch = 0;
  private shipRoll = 0;
  private shipVel = new THREE.Vector3();
  private remoteShipPitch = 0;
  private remoteShipRoll = 0;
  private invertShipPitchY = (() => {
    try {
      return localStorage.getItem('astrovox_invert_ship_pitch_y') === '1';
    } catch {
      return false;
    }
  })();
  private inShip = false;
  private inShipInterior = false;
  private shipLocalPos = new THREE.Vector3(0, 1.05, 0);
  private shipLocalVel = new THREE.Vector3();
  private shipOnGround = true;
  private shipInteriorPrompt: ShipInteriorPrompt | null = null;
  private shipSolidLookup = new Map<string, BlockIdValue>();
  private fuelWarningCooldown = 0;

  // Empyrion-style Engineering Systems (cached, event-driven, debounced cargo updates)
  private shipGridCache = new GridStatsCache(160);
  private baseGridCache = new GridStatsCache(250);
  private baseSignalGroups: SignalGroupState = { ...DEFAULT_SIGNAL_GROUPS };
  private cachedShipGridStats: GridStats | null = null;
  private cachedBaseGridStats: GridStats | null = null;
  private shipThrustActivity = 0;
  private shipLiftWarningCooldown = 0;
  private shipCombatExtenderHitCooldown = 0;

  // Empyrion-style Clone Chamber & Authoritative Respawn Manager
  private readonly respawnManager = new RespawnManager(DEFAULT_CLONE_CHAMBER_DEF);
  private homeSpawnBinding: PlayerSpawnBinding | null = null;
  private chamberLastUsedMap = new Map<string, number>();
  private cachedRespawnSnapshot: RespawnEvaluationSnapshot | null = null;

  // Multi-source Power & Water Grid simulation state (Solar, Wind, Hydro, Coal, Fission, Fusion)
  private coalFuelSec = 0;
  private uraniumFuelSec = 0;
  private deuteriumWaterSec = 0;
  private gridBatteryKwh = 25;
  private fissionTempC = 28;
  private windTurbineProps = new Map<string, WindTurbineProp>();
  private powerGridSnapshot: PowerGridHud = {
    context: 'base',
    solarKw: 0,
    windKw: 0,
    hydroKw: 0,
    coalKw: 0,
    fissionKw: 0,
    fusionKw: 0,
    totalGenerationKw: 0,
    totalDemandKw: 0,
    netKw: 0,
    batteryKwh: 25,
    maxBatteryKwh: 100,
    waterSupplyActive: false,
    waterPumpsCount: 0,
    windTurbinesCount: 0,
    solarPanelsCount: 0,
    coalGensCount: 0,
    fissionReactorsCount: 0,
    fusionReactorsCount: 0,
    coalFuelSec: 0,
    uraniumFuelSec: 0,
    deuteriumWaterSec: 0,
    fissionTempC: 28,
    fissionWaterCooled: false,
    coalSteamBoost: false,
    fusionIgnited: false,
    windSpeedPct: 50,
    sunEfficiencyPct: 80,
  };

  // Survival vitals & starter emergency kit (zero building/ship blocks!)
  private health = 100;
  private o2TankTier = 1; // Tanque de O2 Pequeno (60 max)
  private oxygen = 60;
  private thirst = 100;
  private hunger = 100;
  private energy = 100;
  private waterCount = 2; // Garrafas de água
  private foodCount = 2; // Rações iniciais
  private o2TankCount = 2; // Tanques de O₂ portáteis iniciais

  // Dual ship fuel cells carried by the player (starts at 0 — craft or loot!)
  private orbitalFuelCells = 0;
  private jumpFuelCells = 0;

  // Extraction Tool (starts at Tier 0 = bare hands; craft Multitool Tier 1 in C!) & Firearm state
  private activeTool: ActiveToolMode = 'miner';
  private miningTier = 0; // 0 = Mãos (Coleta Manual) -> fabrique Multiferramenta Nv. 1 em C
  private miningCharge = 100; // Célula ativa (%)
  private energyCellCount = 0; // Célula de energia reserva
  private weaponTier = 1; // Calibração de Arma Nv. 1
  private ammoCount = 0; // Munição inicial
  private weaponsArsenal: ProceduralWeapon[] = [];
  private equippedWeaponId: string | null = null;
  private armorLoadout: ArmorLoadout = createEmptyArmorLoadout();
  private fireCooldown = 0;
  private weaponRecoil = 0;
  private muzzleFlashTimer = 0;
  private projectiles: PlasmaBoltEntity[] = [];

  // Planetary & Hydroponic Crop Farming + Stardew Ranching & Artisan system
  private plantedCrops = new Map<string, PlantedCropData>();
  private cropEntities = new Map<string, CropVisualEntity>();
  private targetedCrop: TargetedCropHud | null = null;
  private cropSaveAcc = 0;
  private cropDirty = false;
  private farmCalendar: FarmCalendarState = createDefaultFarmCalendar();
  private farmAnimals = new Map<string, FarmAnimalData>();
  private farmAnimalEntities = new Map<string, FarmAnimalEntity>();
  private targetedAnimal: TargetedAnimalHud | null = null;
  private artisanMachines = new Map<string, ArtisanMachineData>();
  private farmPantry = new Map<string, FarmProduceStack>();
  private nextFarmAnimalSeq = 1;

  // Exploration POIs, Underground Dungeons & Planetary Map Markers
  private poiBeacons: PoiBeaconEntity[] = [];
  private lootedPoiIds = new Set<string>();
  private spawnedPoiGuards = new Set<string>();
  private nearLootPoi: { id: string; name: string } | null = null;
  private dungeonVisuals: DungeonVisualEntity[] = [];
  private clearedDungeonIds = new Set<string>();
  private spawnedDungeonGuards = new Set<string>();
  private activeDungeonId: string | null = null;
  private nearDungeonVault: HudSnapshot['nearDungeonVault'] = null;
  private markers: MapMarker[] = [];
  private trackedMarkerId: string | null = null;

  // Auto-save timestamp & vital sound alert cooldowns
  private lastAutoSaveAt: number | null = null;
  private o2AlertCooldown = 0;
  private thirstAlertCooldown = 0;
  private hungerAlertCooldown = 0;

  // 5-Bubble Tutorial Questline state
  private tutorialFlags: TutorialFlags = createEmptyTutorialFlags();
  private tutorialClaimedIds = new Set<string>();
  private pinnedTutorialQuestId: string | null = null;

  private selectedSlot = 0;
  private slots: MaybeInventorySlot[] = createEmptySlots(INVENTORY_SIZE);
  private hotbar: BlockIdValue[] = [...DEFAULT_HOTBAR];
  // Derived block counts synchronized from `this.slots`
  private inventory: Record<number, number> = {};

  // Mining & game feel
  private currentTarget: VoxelHit | null = null;
  private miningKey = '';
  private miningElapsed = 0;
  private tierDenyCooldown = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private statusBanner: string | null = null;
  private statusBannerTimer = 0;
  private warningCooldown = 0;
  private inWater = false;
  private isUnderwater = false;
  private canCollectWater = false;
  private waterCollectCooldown = 0;

  // Sentinel Drones (nighttime + POI/Dungeon guardians)
  private drones: SentinelDrone[] = [];
  private nextDroneId = 1;
  private droneSpawnTimer = 8;

  // Multiplayer state
  private roomCode = 'ALPHA-01';
  private playerName = 'Explorador';
  private isOnlineRoom = true;
  private connected = false;
  private remotePlayersMeta = new Map<string, RemotePlayerInfo>();
  private remoteMeshes = new Map<string, AstronautEntity>();
  private remoteLocalOffsets = new Map<string, { x: number; y: number; z: number; yaw: number }>();
  private remoteShips = new Map<
    string,
    {
      info: SharedShipInfo;
      mesh: ModularShipEntity;
      solidLookup: Map<string, BlockIdValue>;
      targetPos: THREE.Vector3;
      targetYaw: number;
      vel: THREE.Vector3;
      thrusting: boolean;
      lastPacketMs: number;
    }
  >();
  private ownShipPilotId: string | null = null;
  private ownShipPilotName: string | null = null;
  private ownShipRemoteTargetPos = new THREE.Vector3();
  private ownShipRemoteTargetYaw = 0;
  private ownShipRemoteVel = new THREE.Vector3();
  private ownShipRemoteThrusting = false;
  private ownShipRemoteLastMs = 0;
  private boardedRemoteShipId: string | null = null;
  private pilotingRemoteShipId: string | null = null;
  private remoteShipVel = new THREE.Vector3();
  private lastShipYawForInterior = 0;
  private chatMessages: ChatMessage[] = [];
  private worldEpochMs = Date.now() - 48_000;
  private serverOffsetMs = 0;

  // Inputs
  private keys = new Set<string>();
  private pointerLocked = false;
  private mouseMiningHeld = false;
  private draggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchMiningHeld = false;
  private touchJumpHeld = false;
  private gamepad = new GamepadPoller();
  private gamepadJumpPrev = false;
  private gamepadWasConnected = false;
  private gamepadMiningHeld = false;

  // Loop & performance tracking
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private hudEmitAcc = 0;
  private fpsFrames = 0;
  private fpsAcc = 0;
  private currentFps = 60;
  private titleAngle = 0.6;
  private localSaveTimer = 0;
  private combatDangerTimer = 0;
  private damageFlash = 0;
  private nextDamageIndicatorId = 1;
  private damageIndicators: Array<{
    id: number;
    kind: DamageIndicatorKind;
    sourceX: number | null;
    sourceZ: number | null;
    sourceKey?: string;
    sourceLabel?: string;
    amount: number;
    ttl: number;
    maxTtl: number;
  }> = [];

  constructor(container: HTMLDivElement, callbacks: EngineCallbacks, initialQuality: QualityPreset) {
    this.container = container;
    this.callbacks = callbacks;
    this.quality = initialQuality;
    this.audio = new SpaceAudio();

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialQuality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.applyRendererQuality();
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const existingSave = getAutoSaveSummary();
    if (existingSave?.galaxySeed) {
      this.galaxySeed = existingSave.galaxySeed;
      setActiveGalaxySeed(this.galaxySeed);
    } else {
      setActiveGalaxySeed(this.galaxySeed);
    }

    const pCfg = PLANETS[this.planetId];
    this.scene.background = new THREE.Color(pCfg.daySkyHex);
    this.fog = new THREE.FogExp2(pCfg.daySkyHex, pCfg.fogDensity);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(
      72,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      360,
    );
    this.scene.add(this.camera);

    this.heldTools = createHeldToolsModel();
    this.heldTools.root.visible = false;
    this.camera.add(this.heldTools.root);

    this.hemiLight = new THREE.HemisphereLight(pCfg.hemiSkyHex, pCfg.hemiGroundHex, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(pCfg.sunColorHex, 1.45);
    this.sunLight.position.set(45, 72, 32);
    this.sunLight.castShadow = !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 160;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.atlas = createVoxelAtlas(this.renderer.capabilities.getMaxAnisotropy());
    this.callbacks.onTilePreviewsReady(this.atlas.tilePreviews);

    this.sky = createCelestialSky(
      QUALITY_SETTINGS[this.quality].starCount,
      pCfg.ringPlanetColor,
      pCfg.ringColor,
      Boolean(STAR_SYSTEMS[pCfg.systemId]?.isBlackHole),
    );
    this.scene.add(this.sky.group);

    this.world = new VoxelWorld(
      this.planetId,
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      this.atlas.waterMaterial,
      !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows,
    );
    this.world.buildInitialChunks(0, 0, QUALITY_SETTINGS[this.quality].renderRadius);
    this.scene.add(this.world.group);

    // Load global user settings & custom Blueprints (per-expedition state loads when entering a save)
    ensureLegacySaveMigrated();
    this.loadSettingsPersistence();
    this.loadCustomBlueprints();
    // Crashed Wreckage in the impact crater (visible on title & after crash)
    this.wreckage = createWreckageModel();
    this.wreckage.group.position.copy(this.wreckPos);
    this.wreckage.group.visible = true;
    this.scene.add(this.wreckage.group);

    this.syncRegionalPois(true);
    this.rebuildWorldHubsAndTombs();

    // Cutscene crashing ship (hidden after intro; player builds their own modular voxel ship!)
    this.introShip = createSpaceshipModel();
    this.introShip.group.visible = false;
    this.scene.add(this.introShip.group);

    this.particles = new ParticlePool(120);
    this.scene.add(this.particles.mesh);

    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    this.highlightBox = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }),
    );
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    const laserGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 0, -1),
    ]);
    this.laserLine = new THREE.Line(
      laserGeo,
      new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.92 }),
    );
    this.laserLine.visible = false;
    this.laserLine.frustumCulled = false;
    this.scene.add(this.laserLine);

    this.coop = new CoopClient({
      onStatusChange: (connected, roomCode) => {
        this.connected = connected;
        this.roomCode = roomCode;
        this.emitNetworkUpdate();
      },
      onWelcome: (data) => {
        this.worldEpochMs = data.epochMs;
        this.serverOffsetMs = data.serverOffsetMs;
        this.chatMessages = data.chat;
        this.callbacks.onChatUpdate([...this.chatMessages]);

        this.clearRemotePlayers();
        this.clearRemoteShips();
        for (const p of data.players) {
          if (p.id !== data.selfId) {
            this.upsertRemotePlayer(p);
          }
        }
        for (const s of data.ships) {
          if (s.ownerId !== data.selfId) {
            this.upsertRemoteShip(s);
          } else {
            this.ownShipPilotId = s.pilotId;
            this.ownShipPilotName = s.pilotName;
          }
        }
        if (this.activeShip) {
          this.syncOwnShipUpsert();
        }
        if (data.planetId === this.planetId && data.blocks.length > 0) {
          this.world.applyBlockOverrides(data.blocks);
        }
        this.emitNetworkUpdate();
      },
      onPlanetBlocks: (planetId, blocks) => {
        if (planetId === this.planetId && blocks.length > 0) {
          this.world.applyBlockOverrides(blocks);
        }
      },
      onPlayerJoined: (player) => {
        this.upsertRemotePlayer(player);
        this.showBanner(`${player.name} entrou na missão co-op.`);
        this.emitNetworkUpdate();
      },
      onPlayerMoved: (p) => {
        const meta = this.remotePlayersMeta.get(p.id);
        if (meta) {
          Object.assign(meta, p);
          const mesh = this.remoteMeshes.get(p.id);
          if (mesh) {
            mesh.targetPos.set(p.x, p.y, p.z);
            mesh.targetYaw = p.yaw;
            mesh.jetpackActive = p.jetpack;
            mesh.inShip = p.inShip;
            mesh.group.visible = p.planetId === this.planetId && (p.playfield ?? 'planet') === this.playfield;
          }
        }
      },
      onPlayerLeft: (id) => {
        const meta = this.remotePlayersMeta.get(id);
        if (meta) this.showBanner(`${meta.name} deixou a sala.`);
        this.removeRemotePlayer(id);
        this.emitNetworkUpdate();
      },
      onBlockUpdated: (planetId, x, y, z, blockId) => {
        if (planetId === this.planetId) {
          this.world.setBlock(x, y, z, blockId as BlockIdValue, true);
        }
      },
      onShipUpserted: (ship) => {
        const ownId = this.getOwnSharedShipId();
        if (ownId && ship.id === ownId) {
          this.ownShipPilotId = ship.pilotId;
          this.ownShipPilotName = ship.pilotName;
          return;
        }
        this.upsertRemoteShip(ship);
      },
      onShipUpdated: (upd) => {
        const ownId = this.getOwnSharedShipId();
        if (ownId && upd.shipId === ownId) {
          // Another player is piloting our own ship!
          if (!this.inShip || this.pilotingRemoteShipId !== null) {
            this.ownShipRemoteTargetPos.set(upd.x, upd.y, upd.z);
            this.ownShipRemoteTargetYaw = upd.yaw;
            this.ownShipRemoteVel.set(upd.vx, upd.vy, upd.vz);
            this.ownShipRemoteThrusting = upd.thrusting;
            this.ownShipRemoteLastMs = performance.now();
            if (this.inShipInterior && !this.boardedRemoteShipId) {
              if (upd.planetId !== this.planetId || upd.playfield !== this.playfield) {
                this.followShipPlayfieldTransition(upd.planetId, upd.playfield, upd.x, upd.y, upd.z);
              }
            }
          }
          return;
        }
        const rs = this.remoteShips.get(upd.shipId);
        if (!rs) return;
        const changedSpace = rs.info.planetId !== upd.planetId || rs.info.playfield !== upd.playfield;
        rs.info.planetId = upd.planetId;
        rs.info.playfield = upd.playfield;
        rs.info.x = upd.x;
        rs.info.y = upd.y;
        rs.info.z = upd.z;
        rs.info.yaw = upd.yaw;
        rs.info.vx = upd.vx;
        rs.info.vy = upd.vy;
        rs.info.vz = upd.vz;
        rs.info.thrusting = upd.thrusting;
        if (this.pilotingRemoteShipId !== upd.shipId) {
          rs.targetPos.set(upd.x, upd.y, upd.z);
          rs.targetYaw = upd.yaw;
          rs.vel.set(upd.vx, upd.vy, upd.vz);
          rs.thrusting = upd.thrusting;
          rs.lastPacketMs = performance.now();
          if (changedSpace) {
            rs.mesh.group.position.set(upd.x, upd.y, upd.z);
            rs.mesh.group.rotation.y = upd.yaw;
          }
          if (this.inShipInterior && this.boardedRemoteShipId === upd.shipId && changedSpace) {
            this.followShipPlayfieldTransition(upd.planetId, upd.playfield, upd.x, upd.y, upd.z);
          }
        }
      },
      onShipRemoved: (shipId) => {
        if (this.boardedRemoteShipId === shipId || this.pilotingRemoteShipId === shipId) {
          this.inShip = false;
          this.inShipInterior = false;
          this.boardedRemoteShipId = null;
          this.pilotingRemoteShipId = null;
          this.shipInteriorPrompt = null;
          this.audio.setThrustIntensity(0);
          if (this.playfield === 'planet') {
            this.playerPos.y = Math.max(this.playerPos.y, this.world.getTerrainHeight(this.playerPos.x, this.playerPos.z) + 1.1);
          }
          this.showBanner('A nave compartilhada foi desmontada pelo comandante.');
          this.emitHud();
        }
        this.removeRemoteShip(shipId);
      },
      onShipPilotChanged: (shipId, pilotId, pilotName) => {
        const selfId = this.coop.getSelfId();
        const ownId = this.getOwnSharedShipId();
        if (ownId && shipId === ownId) {
          this.ownShipPilotId = pilotId;
          this.ownShipPilotName = pilotName;
          if (pilotId && pilotId !== selfId && this.inShipInterior && !this.boardedRemoteShipId) {
            this.showBanner(`${pilotName} assumiu o comando da sua nave! Você pode andar livremente pelo interior.`);
          } else if (!pilotId && this.inShipInterior && !this.boardedRemoteShipId) {
            this.showBanner('Cadeira de comando livre! Pressione F para pilotar sua nave.');
          }
          this.emitHud();
          return;
        }
        const rs = this.remoteShips.get(shipId);
        if (!rs) return;
        rs.info.pilotId = pilotId;
        rs.info.pilotName = pilotName;
        if (pilotId === selfId) {
          this.pilotingRemoteShipId = shipId;
          this.boardedRemoteShipId = shipId;
          this.inShipInterior = false;
          this.shipInteriorPrompt = null;
          this.inShip = true;
          this.yaw = rs.mesh.group.rotation.y;
          this.remoteShipVel.set(0, 0, 0);
          this.audio.playCraft();
          this.showBanner(
            `Você assumiu o comando da nave de ${rs.info.ownerName}! WASD Voar · X Andar Dentro · F Soltar`,
          );
        } else if (this.pilotingRemoteShipId === shipId) {
          this.pilotingRemoteShipId = null;
          this.inShip = false;
          this.audio.setThrustIntensity(0);
        } else if (this.inShipInterior && this.boardedRemoteShipId === shipId) {
          if (pilotId && pilotName) {
            this.showBanner(`${pilotName} assumiu o comando! Você pode caminhar pela nave enquanto voam.`);
          } else {
            this.showBanner('Cadeira de comando livre! Pressione F para pilotar ou continue explorando a bordo.');
          }
        }
        this.emitHud();
      },
      onShipPilotDenied: (_shipId, pilotName) => {
        this.audio.playTierDeny();
        this.showBanner(`${pilotName} já está pilotando esta nave! Continue caminhando a bordo (X).`);
      },
      onChatMessage: (entry) => {
        this.chatMessages = [...this.chatMessages.slice(-29), entry];
        this.callbacks.onChatUpdate(this.chatMessages);
      },
    });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();
    this.tick();
  }

  private applyRendererQuality() {
    const q = QUALITY_SETTINGS[this.quality];
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, q.maxPixelRatio));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && q.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  public setQuality(preset: QualityPreset) {
    this.quality = preset;
    this.applyRendererQuality();
    const shadows = !this.isSoftwareGl && QUALITY_SETTINGS[preset].shadows;
    this.sunLight.castShadow = shadows;
    this.world.setShadowsEnabled(shadows);
    this.world.updateAround(this.playerPos.x, this.playerPos.z, QUALITY_SETTINGS[preset].renderRadius, 6);
  }

  public getQuality(): QualityPreset {
    return this.quality;
  }

  public getAudioSettings() {
    return this.audio.getSettings();
  }

  public setMuted(muted: boolean) {
    this.audio.setMuted(muted);
  }

  public setMasterVolume(volume: number) {
    this.audio.setMasterVolume(volume);
  }

  public setMusicEnabled(enabled: boolean) {
    this.audio.setMusicEnabled(enabled);
  }

  public isMusicEnabled(): boolean {
    return this.audio.isMusicEnabled();
  }

  public setMusicVolume(volume: number) {
    this.audio.setMusicVolume(volume);
  }

  public getMusicVolume(): number {
    return this.audio.getMusicVolume();
  }

  public setSfxEnabled(enabled: boolean) {
    this.audio.setSfxEnabled(enabled);
  }

  public setSfxVolume(volume: number) {
    this.audio.setSfxVolume(volume);
  }

  public playVolumeTest() {
    this.audio.playVolumeTest();
  }

  public resetAudioDefaults() {
    this.audio.setMuted(false);
    this.audio.setMasterVolume(0.85);
    this.audio.setMusicEnabled(true);
    this.audio.setMusicVolume(0.62);
    this.audio.setSfxEnabled(true);
    this.audio.setSfxVolume(0.85);
    this.audio.playVolumeTest();
  }

  public setDayCycleMinutes(minutes: number) {
    const clamped = Math.max(2, Math.min(60, Math.round(minutes)));
    // Preserve current sun angle smoothly when changing cycle duration
    const currentTod = this.getTimeOfDay();
    this.dayCycleMinutes = clamped;
    const syncedNow = Date.now() + this.serverOffsetMs;
    const targetOffset = ((currentTod - 0.34) % 1 + 1) % 1;
    this.worldEpochMs = syncedNow - targetOffset * (this.dayCycleMinutes * 60 * 1000);
    this.saveSettingsPersistence();
    this.emitHud();
  }

  public setDifficulty(difficulty: DifficultyLevel) {
    if (difficulty === 'light' || difficulty === 'balanced' || difficulty === 'hard') {
      this.modularDifficulty = {
        ...DIFFICULTY_PRESETS[difficulty],
        permadeath: this.modularDifficulty.permadeath,
      };
    }
    this.difficulty = detectDifficultyPreset(this.modularDifficulty);
    if (!this.modularDifficulty.wantedEnabled && this.wantedLevel > 0) {
      this.resetWantedLevel();
    }
    this.saveSettingsPersistence();
    this.emitHud();
  }

  public setModularDifficulty(config: Partial<ModularDifficultyConfig>) {
    const isMidRun = this.phase === 'playing' || this.phase === 'paused';
    this.modularDifficulty = normalizeModularDifficulty(
      {
        ...this.modularDifficulty,
        ...config,
        permadeath: isMidRun
          ? this.modularDifficulty.permadeath
          : (config.permadeath ?? this.modularDifficulty.permadeath),
      },
      this.difficulty,
    );
    this.difficulty = detectDifficultyPreset(this.modularDifficulty);
    if (!this.modularDifficulty.wantedEnabled && this.wantedLevel > 0) {
      this.resetWantedLevel('Sistema de Procurado Zirax desativado nas regras modulares.');
    }
    if (this.modularDifficulty.enemyAggression === 'passive') {
      for (const d of this.drones) {
        if (!d.dungeonId && !d.orbitalSiteId) d.provoked = false;
      }
    }
    this.shipGridCache.invalidate();
    this.baseGridCache.invalidate();
    this.saveSettingsPersistence();
    this.emitHud();
  }

  private getActiveSkillBonuses() {
    return getSkillBonuses(Array.from(this.unlockedSkills));
  }

  private scaleLootCount(base: number, isCredits = false): number {
    const sb = this.getActiveSkillBonuses();
    const skillMult = isCredits ? sb.lootBonusMult * sb.creditBonusMult : sb.lootBonusMult;
    return Math.max(1, Math.round(base * this.modularDifficulty.lootMult * skillMult));
  }

  private applyEnemyDifficultyScaling(unit: SentinelDrone) {
    const scaled = Math.max(12, Math.round(unit.maxHp * this.modularDifficulty.enemyHealthMult));
    unit.maxHp = scaled;
    unit.hp = scaled;
  }

  private isInsideAnyVillageSafeZone(radius = 16): boolean {
    for (const hub of this.villageHubs.values()) {
      if (this.playerPos.distanceTo(hub.centerPos) <= radius) return true;
    }
    return false;
  }

  private clearPendingSlotPersist() {
    if (this.pendingPersistTimer !== null) {
      window.clearTimeout(this.pendingPersistTimer);
      this.pendingPersistTimer = null;
    }
  }

  private scheduleSlotPersist() {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    if (!this.activeSaveId) return;
    if (this.pendingPersistTimer !== null) return;
    this.pendingPersistTimer = window.setTimeout(() => {
      this.pendingPersistTimer = null;
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.saveFullAutoSave(true);
      }
    }, 350);
  }

  /** Reset ONLY in-memory world, exploration, ship, storages, tombs, missions, and progression for a fresh New Game (existing saves stay untouched!) */
  private resetWorldAndPersistenceForNewGame() {
    this.clearPendingSlotPersist();
    this.planetEditsCache.clear();

    // 2. Reset active combat, world props, exploration, storages, tombs, and modular ship
    this.clearDrones();
    this.clearProjectiles();
    this.wantedSuppressedTimer = 0;
    this.resetWantedLevel();

    for (const prop of this.windTurbineProps.values()) {
      this.scene.remove(prop.root);
      prop.dispose();
    }
    this.windTurbineProps.clear();

    this.activeShip = null;
    this.dismantledStash = null;
    this.nearbyBuildableShip = null;
    this.inShip = false;
    this.inShipInterior = false;
    this.boardedRemoteShipId = null;
    this.pilotingRemoteShipId = null;
    this.shipPos.set(4.5, 12.0, 4.5);
    this.shipYaw = Math.PI * 0.25;
    this.shipPitch = 0;
    this.shipRoll = 0;
    this.shipVel.set(0, 0, 0);
    this.rebuildActiveShipVisual();
    this.saveModularShipPersistence();

    this.markers = [];
    this.trackedMarkerId = null;
    this.lootedPoiIds.clear();
    this.spawnedPoiGuards.clear();
    this.nearLootPoi = null;
    this.clearedDungeonIds.clear();
    this.spawnedDungeonGuards.clear();
    this.activeDungeonId = null;
    this.nearDungeonVault = null;
    this.exploredOrbitalSiteIds.clear();
    this.saveExplorationPersistence();

    this.storages.clear();
    this.openStorageKey = null;
    this.saveStoragesPersistence();

    this.techTombs = [];
    this.saveTombsPersistence();

    // 3. Reset factions, missions, trade cargo, tutorials, power grid, jetpack, and character progression
    this.planetId = 'kepler';
    this.playfield = 'planet';
    this.factionStandings = createInitialStandings();
    this.activeMissions = [];
    this.completedMissionsCount = 0;
    this.visitedSystemIds = new Set<string>([PLANETS[this.planetId].systemId]);
    this.tradeCargo = {};
    this.tutorialFlags = createEmptyTutorialFlags();
    this.tutorialClaimedIds.clear();
    this.pinnedTutorialQuestId = null;

    this.jetpackActive = false;
    this.energyDraining = false;
    this.spaceBoosterActive = false;
    this.jetpackBurnout = false;
    this.coalFuelSec = 0;
    this.uraniumFuelSec = 0;
    this.deuteriumWaterSec = 0;
    this.gridBatteryKwh = 0;
    this.fissionTempC = 28;
    this.lastAutoSaveAt = null;
    this.homeSpawnBinding = null;
    this.chamberLastUsedMap.clear();
    this.cachedRespawnSnapshot = null;

    this.playerLevel = 1;
    this.playerXp = 0;
    this.credits = this.gameMode === 'creative' ? 9999 : 50;
    this.unlockedSkills.clear();
    this.unlockedTechs.clear();
    this.saveProgressionPersistence();

    // 4. Rebuild a pristine starter planet (Kepler) without any previously saved voxel edits
    const cfg = PLANETS[this.planetId];
    this.scene.remove(this.world.group);
    this.world.dispose();
    this.world = new VoxelWorld(
      this.planetId,
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      this.atlas.waterMaterial,
      !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows,
    );
    this.world.buildInitialChunks(0, 0, QUALITY_SETTINGS[this.quality].renderRadius);
    this.scene.add(this.world.group);

    this.scene.remove(this.sky.group);
    this.sky.dispose();
    this.sky = createCelestialSky(
      QUALITY_SETTINGS[this.quality].starCount,
      cfg.ringPlanetColor,
      cfg.ringColor,
      Boolean(STAR_SYSTEMS[cfg.systemId]?.isBlackHole),
    );
    this.scene.add(this.sky.group);

    this.syncRegionalPois(true);
    this.rebuildWorldHubsAndTombs();
    this.applyPlayfieldVisibility();
  }

  /** Start expedition in Survival (with crash-landing cutscene) or Creative Blueprint Mode */
  public startGame(options: {
    saveName?: string;
    playerName: string;
    roomCode: string;
    online: boolean;
    gameMode?: GameMode;
    difficulty?: DifficultyLevel;
    modularDifficulty?: Partial<ModularDifficultyConfig>;
    dayCycleMinutes?: number;
    galaxySeed?: string;
  }) {
    this.audio.unlock();
    this.playerName = options.playerName.trim() || 'Explorador';
    this.roomCode = options.roomCode.trim().toUpperCase() || 'ALPHA-01';
    this.isOnlineRoom = options.online;
    this.gameMode = options.gameMode ?? 'survival';
    this.activeSaveId = generateSaveId();
    this.activeSaveCreatedAt = Date.now();
    this.activeSaveName = (
      options.saveName?.trim() ||
      `${this.playerName} — ${this.gameMode === 'creative' ? 'Criativo' : 'Sobrevivência'}`
    ).slice(0, 36);
    if (options.modularDifficulty) {
      this.modularDifficulty = normalizeModularDifficulty(
        options.modularDifficulty,
        options.difficulty ?? this.difficulty,
      );
      this.difficulty = detectDifficultyPreset(this.modularDifficulty);
    } else if (options.difficulty) {
      if (options.difficulty === 'light' || options.difficulty === 'balanced' || options.difficulty === 'hard') {
        this.modularDifficulty = { ...DIFFICULTY_PRESETS[options.difficulty] };
      }
      this.difficulty = detectDifficultyPreset(this.modularDifficulty);
    }
    if (typeof options.dayCycleMinutes === 'number') {
      this.dayCycleMinutes = Math.max(2, Math.min(60, Math.round(options.dayCycleMinutes)));
    }
    // Apply chosen (or freshly rolled) galaxy-wide seed before rebuilding the starter planet & galaxy
    this.galaxySeed = normalizeGalaxySeedLabel(options.galaxySeed);
    setActiveGalaxySeed(this.galaxySeed);

    // Start fresh expedition in morning daylight (~08:10)
    this.worldEpochMs = Date.now() + this.serverOffsetMs;
    this.saveSettingsPersistence();

    // Completely reset world, exploration, ship, storages, tombs, missions, tutorials, and progression
    this.resetWorldAndPersistenceForNewGame();

    if (this.isOnlineRoom) {
      this.coop.connect(this.roomCode, this.playerName, this.planetId);
    } else {
      this.coop.disconnect();
      this.clearRemotePlayers();
      this.connected = false;
      this.emitNetworkUpdate();
    }

    if (this.gameMode === 'creative') {
      // Creative Blueprint Studio Mode: instant start, free flight, unlimited blocks & tools
      this.creativeFly = true;
      this.armorLoadout = createEmptyArmorLoadout();
      this.health = this.getMaxHealth();
      this.damageFlash = 0;
      this.damageIndicators = [];
      this.o2TankTier = 3;
      this.oxygen = this.getMaxOxygen();
      this.thirst = 100;
      this.hunger = 100;
      this.energy = 100;
      this.miningTier = 4;
      this.miningCharge = 100;
      this.weaponTier = 2;
      this.slots = createEmptySlots(INVENTORY_SIZE);
      const cStarter1 = generateProceduralWeapon({ planetId: this.planetId, source: 'starter', playerLevel: 1, seed: 10101 });
      const cStarter2 = generateProceduralWeapon({ planetId: this.planetId, source: 'dungeon', playerLevel: 3, seed: 20202, rarityBoost: 0.25 });
      const cStarter3 = generateProceduralWeapon({ planetId: this.planetId, source: 'orbital', playerLevel: 5, seed: 30303, rarityBoost: 0.45 });
      this.weaponsArsenal = [cStarter1, cStarter2, cStarter3];
      this.equippedWeaponId = cStarter2.id;
      this.slots[0] = { itemId: specialToItemId('multitool'), count: 1 };
      this.slots[1] = { itemId: weaponToItemId(cStarter2.id), count: 1 };
      for (let i = 0; i < Math.min(CREATIVE_HOTBAR.length, HOTBAR_SIZE - 2); i++) {
        this.slots[2 + i] = { itemId: blockToItemId(CREATIVE_HOTBAR[i]), count: 64 };
      }
      this.slots[9] = { itemId: specialToItemId('water'), count: 64 };
      this.slots[10] = { itemId: specialToItemId('food'), count: 64 };
      this.slots[11] = { itemId: specialToItemId('energy_cell'), count: 64 };
      this.slots[12] = { itemId: specialToItemId('ammo'), count: 64 };
      this.slots[13] = { itemId: specialToItemId('orbital_fuel'), count: 64 };
      this.slots[14] = { itemId: specialToItemId('jump_fuel'), count: 64 };
      this.slots[15] = { itemId: specialToItemId('angelita'), count: 16 };
      this.slots[16] = { itemId: specialToItemId('o2_tank'), count: 16 };
      this.slots[17] = { itemId: specialToItemId('seed_fungo'), count: 16 };
      this.slots[18] = { itemId: specialToItemId('seed_fruta'), count: 16 };
      this.slots[19] = { itemId: specialToItemId('seed_alga'), count: 16 };
      this.slots[20] = { itemId: specialToItemId('seed_angelita'), count: 16 };
      this.slots[21] = { itemId: weaponToItemId(cStarter1.id), count: 1 };
      this.slots[22] = { itemId: weaponToItemId(cStarter3.id), count: 1 };
      this.slots[23] = { itemId: armorToItemId('armor_helmet_4'), count: 1 };
      this.slots[24] = { itemId: armorToItemId('armor_chest_4'), count: 1 };
      this.slots[25] = { itemId: armorToItemId('armor_legs_4'), count: 1 };
      this.slots[26] = { itemId: armorToItemId('armor_boots_4'), count: 1 };
      this.slots[27] = { itemId: specialToItemId('farm_hoe'), count: 1 };
      this.slots[28] = { itemId: specialToItemId('watering_can'), count: 1 };
      this.slots[29] = { itemId: specialToItemId('fertilizer_speed'), count: 16 };
      this.slots[30] = { itemId: specialToItemId('fertilizer_quality'), count: 16 };
      this.slots[31] = { itemId: specialToItemId('animal_feed'), count: 32 };
      this.slots[32] = { itemId: specialToItemId('seed_parsnip'), count: 16 };
      this.slots[33] = { itemId: specialToItemId('seed_strawberry'), count: 16 };
      this.slots[34] = { itemId: specialToItemId('seed_starfruit'), count: 16 };
      this.resetFarmStateForNewGame();
      this.syncDerivedCountsFromSlots();
      this.selectedSlot = 0;
      this.syncToolFromSelectedSlot();
      this.finishCrashIntro(true);
      return;
    }

    // Survival Mode: pure emergency survival start — ONLY water, rations, and 2 portable O2 tanks!
    // Multi-tool Tier 1 must be crafted by hand (4 Basalto + 4 Regolito in C), and procedural weapons are found on planets.
    this.creativeFly = false;
    this.armorLoadout = createEmptyArmorLoadout();
    this.health = this.getMaxHealth();
    this.damageFlash = 0;
    this.damageIndicators = [];
    this.o2TankTier = 1;
    this.oxygen = this.getMaxOxygen();
    this.thirst = 100;
    this.hunger = 100;
    this.energy = 100;
    this.activeTool = 'miner';
    this.miningTier = 0;
    this.miningCharge = 100;
    this.weaponTier = 1;
    this.slots = createEmptySlots(INVENTORY_SIZE);
    this.slots[HOTBAR_SIZE] = { itemId: specialToItemId('water'), count: 2 };
    this.slots[HOTBAR_SIZE + 1] = { itemId: specialToItemId('food'), count: 2 };
    this.slots[HOTBAR_SIZE + 2] = { itemId: specialToItemId('o2_tank'), count: 2 };
    this.weaponsArsenal = [];
    this.equippedWeaponId = null;
    this.lastDeathLevelLoss = null;
    this.resetFarmStateForNewGame();
    this.syncDerivedCountsFromSlots();
    this.selectedSlot = 0;
    this.syncToolFromSelectedSlot();

    // Stage the crash-landing intro cutscene!
    this.phase = 'intro';
    this.introTime = 0;
    this.introImpacted = false;
    this.introAlarmCooldown = 0.25;
    this.introCaption = 'ALERTA CRÍTICO — Falha no reator de dobra!';
    this.wreckage.group.visible = false;
    if (this.modularShipMesh) this.modularShipMesh.group.visible = false;
    this.introShip.group.visible = true;
    this.introShip.reentryAura.visible = true;
    this.introShip.group.position.set(-34, 62, -28);

    this.callbacks.onPhaseChange('intro');
    this.emitHud();
  }

  /** Save complete expedition state into the active isolated save slot */
  public saveFullAutoSave(silent = true): boolean {
    if (this.phase !== 'playing' && this.phase !== 'paused') return false;
    this.clearPendingSlotPersist();
    try {
      if (!this.activeSaveId) {
        this.activeSaveId = generateSaveId();
        this.activeSaveCreatedAt = Date.now();
      }
      if (this.playfield === 'planet') {
        const edits = this.world.exportOverrides();
        if (edits.length > 0) {
          this.planetEditsCache.set(this.planetId, edits.slice(-3000));
        } else {
          this.planetEditsCache.delete(this.planetId);
        }
      }

      const savedAt = Date.now();
      const payload: AutoSavePayload = {
        version: 1,
        savedAt,
        playerName: this.playerName,
        roomCode: this.roomCode,
        isOnlineRoom: this.isOnlineRoom,
        galaxySeed: this.galaxySeed,
        planetId: this.planetId,
        playfield: this.playfield,
        gameMode: this.gameMode,
        difficulty: this.difficulty,
        modularDifficulty: { ...this.modularDifficulty },
        dayCycleMinutes: this.dayCycleMinutes,
        creativeFly: this.creativeFly,
        playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
        lastSurfacePos: [this.lastSurfacePos.x, this.lastSurfacePos.y, this.lastSurfacePos.z],
        yaw: this.yaw,
        pitch: this.pitch,
        inShip: this.inShip && Boolean(this.activeShip),
        shipPos: [this.shipPos.x, this.shipPos.y, this.shipPos.z],
        shipYaw: this.shipYaw,
        health: this.health,
        oxygen: this.oxygen,
        o2TankTier: this.o2TankTier,
        thirst: this.thirst,
        hunger: this.hunger,
        energy: this.energy,
        activeTool: this.activeTool,
        miningTier: this.miningTier,
        miningCharge: this.miningCharge,
        weaponTier: this.weaponTier,
        selectedSlot: this.selectedSlot,
        slots: cloneSlots(this.slots),
        worldEpochMs: this.worldEpochMs,
        playerLevel: this.playerLevel,
        playerXp: this.playerXp,
        credits: this.credits,
        unlockedSkills: Array.from(this.unlockedSkills),
        unlockedTechs: Array.from(this.unlockedTechs),
        coalFuelSec: Math.round(this.coalFuelSec),
        uraniumFuelSec: Math.round(this.uraniumFuelSec),
        deuteriumWaterSec: Math.round(this.deuteriumWaterSec),
        gridBatteryKwh: Math.round(this.gridBatteryKwh),
        weaponsArsenal: this.weaponsArsenal.map((w) => ({ ...w })),
        equippedWeaponId: this.equippedWeaponId,
        armorLoadout: sanitizeArmorLoadout(this.armorLoadout),
        plantedCrops: Array.from(this.plantedCrops.values()).map((c) => ({ ...c })),
        farmCalendar: { ...this.farmCalendar },
        farmAnimals: Array.from(this.farmAnimals.values()).map((a) => ({ ...a })),
        artisanMachines: Array.from(this.artisanMachines.values()).map((m) => ({ ...m })),
        farmPantry: Array.from(this.farmPantry.values()).map((p) => ({ ...p })),
        factionStandings: { ...this.factionStandings },
        activeMissions: this.activeMissions.map((m) => ({ ...m })),
        completedMissionsCount: this.completedMissionsCount,
        visitedSystemIds: Array.from(this.visitedSystemIds),
        tradeCargo: { ...this.tradeCargo },
        tutorialFlags: { ...this.tutorialFlags },
        tutorialClaimedIds: Array.from(this.tutorialClaimedIds),
        pinnedTutorialQuestId: this.pinnedTutorialQuestId,
        homeSpawnBinding: this.homeSpawnBinding ? { ...this.homeSpawnBinding } : null,
      };

      const planetEdits: Record<string, Array<[string, number]>> = {};
      for (const [pid, list] of this.planetEditsCache.entries()) {
        if (list.length > 0) planetEdits[pid] = list.map((e) => [e[0], e[1]]);
      }

      const record: SaveSlotRecord<AutoSavePayload> = {
        id: this.activeSaveId,
        name: this.activeSaveName,
        createdAt: this.activeSaveCreatedAt,
        savedAt,
        autosave: payload,
        planetEdits,
        modularShip: this.activeShip
          ? {
              ship: JSON.parse(JSON.stringify(this.activeShip)) as ModularShipData,
              pos: [this.shipPos.x, this.shipPos.y, this.shipPos.z],
              yaw: this.shipYaw,
            }
          : null,
        storages: Array.from(this.storages.values()).map((s) => ({
          ...s,
          slots: cloneSlots(s.slots),
        })),
        techTombs: this.techTombs.map((t) => ({
          ...t,
          slots: t.slots ? t.slots.map((slot) => ({ ...slot })) : undefined,
        })),
        markers: this.markers.map((m) => ({ ...m })),
        lootedPoiIds: Array.from(this.lootedPoiIds),
        clearedDungeonIds: Array.from(this.clearedDungeonIds),
        exploredOrbitalSiteIds: Array.from(this.exploredOrbitalSiteIds),
      };

      const summary: AutoSaveSummary = {
        id: this.activeSaveId,
        name: this.activeSaveName,
        createdAt: this.activeSaveCreatedAt,
        savedAt,
        planetId: this.planetId,
        planetName: PLANETS[this.planetId]?.name ?? this.planetId,
        playerName: this.playerName,
        gameMode: this.gameMode,
        difficulty: detectDifficultyPreset(this.modularDifficulty),
        modularDifficulty: { ...this.modularDifficulty },
        playerLevel: this.playerLevel,
        credits: this.credits,
        galaxySeed: this.galaxySeed,
      };

      void saveSlotRecord(record, summary);
      this.lastAutoSaveAt = savedAt;
      this.cropDirty = false;
      this.saveSettingsPersistence();
      if (!silent) {
        this.audio.playCraft();
        this.showBanner(`Progresso salvo em "${this.activeSaveName}"!`);
        this.emitHud();
      }
      return true;
    } catch {
      return false;
    }
  }

  /** Save the current expedition into a brand-new independent save slot (blocked in Permadeath) */
  public saveAsNewSlot(customName?: string): boolean {
    if (this.phase !== 'playing' && this.phase !== 'paused') return false;
    if (this.gameMode === 'survival' && this.modularDifficulty.permadeath) {
      this.showBanner('Morte Permanente não permite criar cópias de save.');
      return false;
    }
    const now = Date.now();
    this.activeSaveId = generateSaveId();
    this.activeSaveCreatedAt = now;
    const base = this.activeSaveName.replace(/\s*\(Cópia(?:\s+\d+)?\)$/i, '').trim() || this.playerName;
    this.activeSaveName = (customName?.trim() || `${base} (Cópia)`).slice(0, 36);
    const ok = this.saveFullAutoSave(true);
    if (ok) {
      this.audio.playCraft();
      this.showBanner(`Nova cópia salva: "${this.activeSaveName}"!`);
      this.emitHud();
    }
    return ok;
  }

  /** Restore a specific (or most recent) saved expedition directly into gameplay */
  public async continueSavedGame(options?: {
    saveId?: string;
    online?: boolean;
    roomCode?: string;
  }): Promise<boolean> {
    try {
      ensureLegacySaveMigrated();
      const targetId = options?.saveId || listSaveSummaries()[0]?.id;
      if (!targetId) return false;

      const record = await loadSlotRecord<AutoSavePayload>(targetId);
      if (!record || !record.autosave || !record.autosave.planetId) return false;
      const saved = record.autosave;

      const savedSeed =
        typeof saved.galaxySeed === 'string' && saved.galaxySeed.trim()
          ? saved.galaxySeed.trim()
          : CLASSIC_GALAXY_SEED;
      this.galaxySeed = savedSeed;
      setActiveGalaxySeed(this.galaxySeed);
      if (!isValidPlanetId(saved.planetId)) return false;

      this.clearPendingSlotPersist();
      this.activeSaveId = record.id;
      this.activeSaveName = record.name || saved.playerName || 'Expedição';
      this.activeSaveCreatedAt = record.createdAt || record.savedAt || Date.now();

      // Hydrate isolated per-save world/planet data before rebuilding terrain
      this.planetEditsCache.clear();
      if (record.planetEdits && typeof record.planetEdits === 'object') {
        for (const [pid, edits] of Object.entries(record.planetEdits)) {
          if (Array.isArray(edits) && edits.length > 0) {
            this.planetEditsCache.set(pid, edits);
          }
        }
      }

      // Hydrate isolated storages
      this.storages.clear();
      if (Array.isArray(record.storages)) {
        for (const entry of record.storages) {
          if (entry && typeof entry.key === 'string' && typeof entry.planetId === 'string') {
            this.storages.set(entry.key, {
              key: entry.key,
              planetId: entry.planetId as PlanetId,
              x: Number(entry.x) || 0,
              y: Number(entry.y) || 0,
              z: Number(entry.z) || 0,
              name: typeof entry.name === 'string' ? entry.name : 'Baú da Base',
              slots: normalizeSlots(entry.slots, STORAGE_SLOT_COUNT),
            });
          }
        }
      }

      // Hydrate isolated exploration state & tombs
      this.markers = Array.isArray(record.markers) ? record.markers.map((m) => ({ ...m })) : [];
      this.trackedMarkerId = null;
      this.lootedPoiIds = new Set(Array.isArray(record.lootedPoiIds) ? record.lootedPoiIds : []);
      this.spawnedPoiGuards.clear();
      this.nearLootPoi = null;
      this.clearedDungeonIds = new Set(Array.isArray(record.clearedDungeonIds) ? record.clearedDungeonIds : []);
      this.spawnedDungeonGuards.clear();
      this.activeDungeonId = null;
      this.nearDungeonVault = null;
      this.exploredOrbitalSiteIds = new Set(
        Array.isArray(record.exploredOrbitalSiteIds) ? record.exploredOrbitalSiteIds : [],
      );
      const nowMs = Date.now();
      this.techTombs = Array.isArray(record.techTombs)
        ? record.techTombs.filter((t) => t && (t.expiresAt === null || t.expiresAt > nowMs))
        : [];

      // Hydrate isolated modular ship
      this.activeShip = null;
      this.dismantledStash = null;
      this.nearbyBuildableShip = null;
      if (record.modularShip?.ship && Array.isArray(record.modularShip.ship.blocks) && record.modularShip.ship.blocks.length > 0) {
        this.activeShip = record.modularShip.ship;
        if (Array.isArray(record.modularShip.pos) && record.modularShip.pos.length === 3) {
          this.shipPos.set(
            Number(record.modularShip.pos[0]) || 4.5,
            Number(record.modularShip.pos[1]) || 12,
            Number(record.modularShip.pos[2]) || 4.5,
          );
        }
        if (typeof record.modularShip.yaw === 'number') this.shipYaw = record.modularShip.yaw;
      }
      this.rebuildActiveShipVisual();

      this.audio.unlock();
      this.playerName =
        typeof saved.playerName === 'string' && saved.playerName.trim() ? saved.playerName : 'Explorador';
      this.roomCode =
        (options?.roomCode ?? saved.roomCode ?? 'ALPHA-01').trim().toUpperCase() || 'ALPHA-01';
      this.isOnlineRoom = options?.online ?? Boolean(saved.isOnlineRoom);
      this.gameMode = saved.gameMode === 'creative' ? 'creative' : 'survival';
      const savedDiff: DifficultyLevel =
        saved.difficulty === 'light' || saved.difficulty === 'hard' || saved.difficulty === 'custom'
          ? saved.difficulty
          : 'balanced';
      this.modularDifficulty = normalizeModularDifficulty(saved.modularDifficulty, savedDiff);
      this.difficulty = detectDifficultyPreset(this.modularDifficulty);
      if (typeof saved.dayCycleMinutes === 'number' && saved.dayCycleMinutes >= 2 && saved.dayCycleMinutes <= 60) {
        this.dayCycleMinutes = Math.round(saved.dayCycleMinutes);
      }
      if (typeof saved.worldEpochMs === 'number' && Number.isFinite(saved.worldEpochMs)) {
        this.worldEpochMs = saved.worldEpochMs;
      }
      this.playerLevel = typeof saved.playerLevel === 'number' && saved.playerLevel >= 1 ? saved.playerLevel : 1;
      this.playerXp = typeof saved.playerXp === 'number' && saved.playerXp >= 0 ? saved.playerXp : 0;
      this.credits = typeof saved.credits === 'number' && saved.credits >= 0 ? saved.credits : 50;
      this.unlockedSkills = new Set(
        Array.isArray(saved.unlockedSkills)
          ? saved.unlockedSkills.filter((id): id is string => typeof id === 'string')
          : [],
      );
      this.unlockedTechs = new Set(
        Array.isArray(saved.unlockedTechs)
          ? saved.unlockedTechs.filter((id): id is string => typeof id === 'string')
          : [],
      );
      this.coalFuelSec = typeof saved.coalFuelSec === 'number' && saved.coalFuelSec >= 0 ? saved.coalFuelSec : 0;
      this.uraniumFuelSec = typeof saved.uraniumFuelSec === 'number' && saved.uraniumFuelSec >= 0 ? saved.uraniumFuelSec : 0;
      this.deuteriumWaterSec =
        typeof saved.deuteriumWaterSec === 'number' && saved.deuteriumWaterSec >= 0 ? saved.deuteriumWaterSec : 0;
      this.gridBatteryKwh =
        typeof saved.gridBatteryKwh === 'number' && saved.gridBatteryKwh >= 0 ? saved.gridBatteryKwh : 0;
      this.inShipInterior = false;
      this.lastDeathLevelLoss = null;

      this.armorLoadout = sanitizeArmorLoadout(saved.armorLoadout);
      this.creativeFly = this.gameMode === 'creative' ? Boolean(saved.creativeFly) : false;
      this.o2TankTier = Math.max(1, Math.min(3, Number(saved.o2TankTier) || 1));
      const rawMiningTier = Number(saved.miningTier);
      this.miningTier = Number.isFinite(rawMiningTier) ? Math.max(0, Math.min(4, Math.trunc(rawMiningTier))) : 0;
      this.weaponTier = Math.max(1, Math.min(2, Number(saved.weaponTier) || 1));
      this.health = THREE.MathUtils.clamp(Number(saved.health) || this.getMaxHealth(), 1, this.getMaxHealth());
      this.oxygen = THREE.MathUtils.clamp(Number(saved.oxygen) || this.getMaxOxygen(), 0, this.getMaxOxygen());
      this.thirst = THREE.MathUtils.clamp(Number(saved.thirst) ?? 100, 0, 100);
      this.hunger = THREE.MathUtils.clamp(Number(saved.hunger) ?? 100, 0, 100);
      this.energy = THREE.MathUtils.clamp(Number(saved.energy) ?? 100, 0, 100);
      this.miningCharge = THREE.MathUtils.clamp(Number(saved.miningCharge) ?? 100, 0, 100);
      this.activeTool = saved.activeTool === 'weapon' ? 'weapon' : 'miner';
      this.selectedSlot = Math.max(0, Math.min(HOTBAR_SIZE - 1, Number(saved.selectedSlot) || 0));

      if (Array.isArray(saved.slots)) {
        this.slots = normalizeSlots(saved.slots, INVENTORY_SIZE);
      } else {
        this.slots = createEmptySlots(INVENTORY_SIZE);
      }
      if (Array.isArray(saved.weaponsArsenal)) {
        const cleaned: ProceduralWeapon[] = [];
        for (const rawW of saved.weaponsArsenal) {
          const w = sanitizeProceduralWeapon(rawW);
          if (w && cleaned.length < MAX_ARSENAL_SIZE) cleaned.push(w);
        }
        this.weaponsArsenal = cleaned;
        this.equippedWeaponId =
          typeof saved.equippedWeaponId === 'string' && cleaned.some((w) => w.id === saved.equippedWeaponId)
            ? saved.equippedWeaponId
            : cleaned[0]?.id ?? null;
      } else {
        this.weaponsArsenal = [];
        this.equippedWeaponId = null;
      }
      this.ensureToolAndWeaponItemsInSlots();
      this.syncDerivedCountsFromSlots();
      this.syncToolFromSelectedSlot();

      // Hydrate isolated farm state
      this.plantedCrops.clear();
      if (Array.isArray(saved.plantedCrops)) {
        for (const rawC of saved.plantedCrops) {
          const cleanC = sanitizePlantedCrop(rawC);
          if (cleanC) this.plantedCrops.set(cleanC.key, cleanC);
        }
      }
      this.farmCalendar = saved.farmCalendar ? sanitizeFarmCalendar(saved.farmCalendar) : createDefaultFarmCalendar();
      this.farmAnimals.clear();
      if (Array.isArray(saved.farmAnimals)) {
        for (const rawA of saved.farmAnimals) {
          const cleanA = sanitizeFarmAnimal(rawA);
          if (cleanA) this.farmAnimals.set(cleanA.id, cleanA);
        }
      }
      this.artisanMachines.clear();
      if (Array.isArray(saved.artisanMachines)) {
        for (const rawM of saved.artisanMachines) {
          const cleanM = sanitizeArtisanMachine(rawM);
          if (cleanM) this.artisanMachines.set(cleanM.id, cleanM);
        }
      }
      this.farmPantry.clear();
      if (Array.isArray(saved.farmPantry)) {
        for (const rawP of saved.farmPantry) {
          if (
            rawP &&
            typeof rawP.produceId === 'string' &&
            rawP.produceId in FARM_PRODUCE_DEFS &&
            Number(rawP.count) > 0
          ) {
            const q: CropQuality =
              rawP.quality === 'silver' || rawP.quality === 'gold' || rawP.quality === 'iridium'
                ? rawP.quality
                : 'normal';
            this.farmPantry.set(`${rawP.produceId}:${q}`, {
              produceId: rawP.produceId as FarmProduceId,
              quality: q,
              count: Math.trunc(Number(rawP.count)),
            });
          }
        }
      }
      this.ensureStarterHomesteadKeg();
      this.factionStandings = sanitizeStandings(saved.factionStandings);
      this.activeMissions = sanitizeActiveMissions(saved.activeMissions);
      this.completedMissionsCount =
        typeof saved.completedMissionsCount === 'number' && saved.completedMissionsCount >= 0
          ? Math.floor(saved.completedMissionsCount)
          : 0;
      this.visitedSystemIds = new Set<string>(
        Array.isArray(saved.visitedSystemIds)
          ? saved.visitedSystemIds.filter((s): s is string => typeof s === 'string')
          : [PLANETS[saved.planetId].systemId],
      );
      this.visitedSystemIds.add(PLANETS[saved.planetId].systemId);
      this.tradeCargo = sanitizeTradeCargo(saved.tradeCargo);
      this.tutorialFlags = sanitizeTutorialFlags(saved.tutorialFlags);
      this.tutorialClaimedIds = new Set<string>(
        Array.isArray(saved.tutorialClaimedIds)
          ? saved.tutorialClaimedIds.filter((s): s is string => typeof s === 'string')
          : [],
      );
      this.pinnedTutorialQuestId =
        typeof saved.pinnedTutorialQuestId === 'string' ? saved.pinnedTutorialQuestId : null;
      this.homeSpawnBinding =
        saved.homeSpawnBinding &&
        typeof saved.homeSpawnBinding === 'object' &&
        typeof saved.homeSpawnBinding.chamberId === 'string'
          ? { ...saved.homeSpawnBinding }
          : null;
      this.chamberLastUsedMap.clear();
      this.cachedRespawnSnapshot = null;

      this.clearDrones();
      this.clearProjectiles();
      this.wantedSuppressedTimer = 0;
      this.resetWantedLevel();
      this.openStorageKey = null;

      const targetPlanet = saved.planetId;
      const savedPx = Array.isArray(saved.playerPos) && Number.isFinite(saved.playerPos[0]) ? saved.playerPos[0] : 8.2;
      const savedPy = Array.isArray(saved.playerPos) && Number.isFinite(saved.playerPos[1]) ? saved.playerPos[1] : 13.0;
      const savedPz = Array.isArray(saved.playerPos) && Number.isFinite(saved.playerPos[2]) ? saved.playerPos[2] : 6.2;

      // Always rebuild world cleanly from this save slot's isolated planet overrides
      this.planetId = targetPlanet;
      const cfg = PLANETS[targetPlanet];
      this.scene.remove(this.world.group);
      this.world.dispose();
      this.world = new VoxelWorld(
        targetPlanet,
        this.atlas.opaqueMaterial,
        this.atlas.transparentMaterial,
        this.atlas.waterMaterial,
        !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows,
      );
      this.loadLocalPlanetEdits(targetPlanet);
      this.world.buildInitialChunks(savedPx, savedPz, QUALITY_SETTINGS[this.quality].renderRadius);
      this.scene.add(this.world.group);

      this.scene.remove(this.sky.group);
      this.sky.dispose();
      this.sky = createCelestialSky(
        QUALITY_SETTINGS[this.quality].starCount,
        cfg.ringPlanetColor,
        cfg.ringColor,
        Boolean(STAR_SYSTEMS[cfg.systemId]?.isBlackHole),
      );
      this.scene.add(this.sky.group);

      if (Array.isArray(saved.lastSurfacePos) && saved.lastSurfacePos.length === 3) {
        this.lastSurfacePos.set(saved.lastSurfacePos[0], saved.lastSurfacePos[1], saved.lastSurfacePos[2]);
      }

      const canBeInOrbit =
        saved.playfield === 'orbit' &&
        Boolean(this.activeShip && SHIP_CLASS_SPECS[this.activeShip.shipClass].canExitAtmosphere);
      this.playfield = canBeInOrbit ? 'orbit' : 'planet';
      this.inShip = Boolean(saved.inShip && this.activeShip);
      if (canBeInOrbit && this.activeShip) this.inShip = true;

      if (Array.isArray(saved.shipPos) && saved.shipPos.length === 3) {
        this.shipPos.set(saved.shipPos[0], saved.shipPos[1], saved.shipPos[2]);
      }
      this.shipYaw = typeof saved.shipYaw === 'number' && Number.isFinite(saved.shipYaw) ? saved.shipYaw : Math.PI * 0.25;
      this.shipVel.set(0, 0, 0);

      this.playerPos.set(savedPx, savedPy, savedPz);
      this.playerVel.set(0, 0, 0);
      this.yaw = typeof saved.yaw === 'number' && Number.isFinite(saved.yaw) ? saved.yaw : 0.85;
      this.pitch = typeof saved.pitch === 'number' && Number.isFinite(saved.pitch) ? saved.pitch : -0.14;

      if (this.activeShip && this.modularShipMesh) {
        this.modularShipMesh.group.position.copy(this.shipPos);
        this.modularShipMesh.group.rotation.set(0, this.shipYaw, 0);
        this.modularShipMesh.group.visible = true;
      }

      this.introCaption = null;
      this.introShip.group.visible = false;
      this.introShip.reentryAura.visible = false;
      this.wreckage.group.visible = this.playfield === 'planet' && this.planetId === 'kepler';

      this.rebuildPlanetCropMeshes();
      this.syncRegionalPois(true);
      this.rebuildWorldHubsAndTombs();
      if (this.playfield === 'orbit') {
        this.spawnOrbitalPatrols();
      }
      this.applyPlayfieldVisibility();

      if (this.isOnlineRoom) {
        this.coop.connect(this.roomCode, this.playerName, this.planetId);
      } else {
        this.coop.disconnect();
        this.clearRemotePlayers();
        this.connected = false;
        this.emitNetworkUpdate();
      }

      this.lastAutoSaveAt = typeof saved.savedAt === 'number' ? saved.savedAt : Date.now();
      this.o2AlertCooldown = 1.5;
      this.thirstAlertCooldown = 1.5;
      this.hungerAlertCooldown = 1.5;

      this.heldTools.root.visible = !this.inShip;
      this.syncHeldToolVisuals();
      this.phase = 'playing';
      this.callbacks.onPhaseChange('playing');
      this.requestPointerLock();
      this.showBanner(`Save "${this.activeSaveName}" carregado em ${PLANETS[this.planetId].name}!`);
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public returnToTitle() {
    if (!(this.phase === 'gameover' && this.modularDifficulty.permadeath)) {
      this.saveFullAutoSave(true);
    }
    this.phase = 'title';
    this.playfield = 'planet';
    this.resetWantedLevel();
    this.applyPlayfieldVisibility();
    this.keys.clear();
    this.mouseMiningHeld = false;
    this.touchMiningHeld = false;
    this.inShip = false;
    this.audio.setThrustIntensity(0);
    this.exitPointerLock();
    this.heldTools.root.visible = false;
    this.callbacks.onPhaseChange('title');
    this.emitHud();
  }

  public toggleCreativeFly() {
    if (this.gameMode !== 'creative' || this.phase !== 'playing' || this.inShip) return;
    this.creativeFly = !this.creativeFly;
    this.playerVel.set(0, 0, 0);
    this.showBanner(
      this.creativeFly
        ? 'Voo Criativo ATIVADO (Espaço sobe · Shift desce · H ou 2x Espaço desliga).'
        : 'Voo Criativo desativado (gravidade planetária ativa).',
    );
    this.emitHud();
  }

  public skipIntro() {
    if (this.phase !== 'intro') return;
    this.finishCrashIntro(false);
  }

  private finishCrashIntro(isCreative = false) {
    this.introCaption = null;
    this.introShip.reentryAura.visible = false;
    this.introShip.group.visible = false;
    this.audio.setThrustIntensity(0);

    // Reveal the smoking crashed wreckage in the crater on Kepler-442b
    this.wreckage.group.visible = this.planetId === 'kepler';

    // Only show modular spaceship if the player has already assembled one
    if (this.activeShip && this.modularShipMesh) {
      this.modularShipMesh.group.position.copy(this.shipPos);
      this.modularShipMesh.group.rotation.set(0, this.shipYaw, 0);
      this.modularShipMesh.group.visible = true;
    }

    const startY = this.world.getTerrainHeight(8, 6) + 2;
    this.playerPos.set(8.2, Math.max(13.0, startY), 6.2);
    this.playerVel.set(0, 0, 0);
    this.yaw = 0.85;
    this.pitch = -0.14;
    this.heldTools.root.visible = true;
    this.syncHeldToolVisuals();
    this.phase = 'playing';
    this.callbacks.onPhaseChange('playing');
    this.requestPointerLock();
    this.showBanner(
      isCreative
        ? 'Modo Criativo ativo! Blocos infinitos, Voo livre (H / 2x Espaço) e Estúdio de Blueprints (N) salvos para Sobrevivência!'
        : 'Queda sobrevivida! Você começa do zero. Evolua o Extrator (C), explore sinais e Masmorras (M) e construa sua nave!',
    );
    this.saveFullAutoSave(true);
    this.emitHud();
  }

  private updateCrashIntro(dt: number) {
    this.introTime += dt;
    const impactAt = 3.85;
    const endAt = 6.4;

    if (this.introTime < impactAt) {
      const t = this.introTime / impactAt;
      const easeIn = t * t * 0.45 + t * 0.55;

      // Descending diagonal plunge toward crater (4.5, 11.2, 4.5)
      const sx = THREE.MathUtils.lerp(-36, this.wreckPos.x, easeIn);
      const sy = THREE.MathUtils.lerp(64, this.wreckPos.y + 0.8, easeIn);
      const sz = THREE.MathUtils.lerp(-30, this.wreckPos.z, easeIn);
      this.introShip.group.position.set(sx, sy, sz);

      // Nose angled into descent + turbulent spin wobble
      this.introShip.group.rotation.set(
        -0.58 + Math.sin(this.introTime * 12) * 0.08,
        Math.atan2(-40.5, -34.5) + Math.PI,
        Math.sin(this.introTime * 9.5) * 0.48,
      );

      // Pulsing orange reentry plasma cone
      const pulse = 0.85 + Math.sin(this.introTime * 28) * 0.2;
      this.introShip.reentryAura.scale.set(pulse, 1 + Math.sin(this.introTime * 20) * 0.25, pulse);

      // Fiery smoke & ember trail
      if (Math.random() < 0.85) {
        this.particles.burst(sx, sy + 0.5, sz, Math.random() < 0.55 ? '#f97316' : '#facc15', 3);
      }

      // Periodic warning klaxon + reentry roar
      this.audio.setThrustIntensity(0.9, true);
      this.introAlarmCooldown -= dt;
      if (this.introAlarmCooldown <= 0) {
        this.introAlarmCooldown = 0.9;
        this.audio.playCrashAlarm();
      }

      this.introCaption =
        this.introTime < 1.8
          ? 'ALERTA CRÍTICO — Falha no reator de dobra!'
          : 'Reentrada descontrolada na atmosfera de Kepler-442b... EJEÇÃO!';

      // Dramatic tracking camera from planetary ridge watching the ship streak down
      const camX = 16.5 - t * 3.5;
      const camY = 18.5 - t * 2.5;
      const camZ = 16.0 - t * 3.0;
      this.camera.position.set(
        camX + (Math.random() - 0.5) * t * 0.2,
        camY + (Math.random() - 0.5) * t * 0.2,
        camZ,
      );
      this.camera.lookAt(sx, sy, sz);
    } else {
      // Trigger dramatic crash impact once
      if (!this.introImpacted) {
        this.introImpacted = true;
        this.introShip.group.visible = false;
        this.introShip.reentryAura.visible = false;
        this.wreckage.group.visible = true;
        this.audio.setThrustIntensity(0);
        this.audio.playImpactBoom();
        this.shakeIntensity = 0.55;
        this.particles.burst(this.wreckPos.x, this.wreckPos.y + 1.2, this.wreckPos.z, '#f97316', 36);
        this.particles.burst(this.wreckPos.x, this.wreckPos.y + 2.0, this.wreckPos.z, '#94a3b8', 24);
        this.particles.burst(this.wreckPos.x, this.wreckPos.y + 1.5, this.wreckPos.z, '#facc15', 20);
        this.introCaption = 'Nave destruída! Sobreviva e construa uma nova nave modular para escapar.';
      }

      // Sweep camera smoothly toward the player's starting viewpoint beside the wreckage
      const postT = Math.min(1, (this.introTime - impactAt) / (endAt - impactAt));
      const smooth = postT * postT * (3 - 2 * postT);
      const sx = THREE.MathUtils.lerp(13.0, this.playerPos.x, smooth);
      const sy = THREE.MathUtils.lerp(16.0, this.playerPos.y + 1.52, smooth);
      const sz = THREE.MathUtils.lerp(13.0, this.playerPos.z, smooth);
      const shx = (Math.random() - 0.5) * this.shakeIntensity;
      const shy = (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.set(sx + shx, sy + shy, sz);
      this.camera.lookAt(this.wreckPos.x, this.wreckPos.y + 1.0, this.wreckPos.z);

      if (this.introTime >= endAt) {
        this.finishCrashIntro();
      }
    }
  }

  public resumeGame() {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.callbacks.onPhaseChange('playing');
      this.requestPointerLock();
      this.emitHud();
    }
  }

  public pauseGame() {
    if (this.phase === 'playing') {
      this.saveFullAutoSave(true);
      this.phase = 'paused';
      this.keys.clear();
      this.mouseMiningHeld = false;
      this.touchMiningHeld = false;
      this.audio.setThrustIntensity(0);
      this.exitPointerLock();
      this.callbacks.onPhaseChange('paused');
      this.emitHud();
    }
  }

  /** Build authoritative live records of all Clone Chambers on the current planet (BA) and active CV */
  private collectCloneChamberRecords(): CloneChamberRecord[] {
    const records: CloneChamberRecord[] = [];
    const ownerId = this.coop.getSelfId() || 'local_player';
    const planet = PLANETS[this.planetId];
    const basePowered =
      this.gameMode === 'creative' ||
      (this.baseSignalGroups.lifeSupport &&
        this.cachedBaseGridStats?.powerState !== 'blackout' &&
        (this.gridBatteryKwh >= DEFAULT_CLONE_CHAMBER_DEF.respawnPowerCostKwh ||
          this.powerGridSnapshot.totalGenerationKw >= DEFAULT_CLONE_CHAMBER_DEF.powerDrawKw * 2));

    // 1. Planetary Base (BA) Clone Chambers
    for (const key of this.world.cloneChambers) {
      const [bx, by, bz] = key.split(',').map(Number);
      if (!Number.isFinite(bx) || !Number.isFinite(by) || !Number.isFinite(bz)) continue;
      const intact = this.world.getBlock(bx, by, bz) === BlockId.CLONE_CHAMBER;
      const chamberId = `ba:${this.planetId}:${bx},${by},${bz}`;
      const hasLocalPowerSource =
        this.gameMode === 'creative' ||
        this.world.isNearBlockSet(this.world.solarPanels, bx, by, bz, 38) ||
        this.world.isNearBlockSet(this.world.windTurbines, bx, by, bz, 38) ||
        this.world.isNearBlockSet(this.world.waterPumps, bx, by, bz, 38) ||
        this.world.isNearBlockSet(this.world.coalGenerators, bx, by, bz, 38) ||
        this.world.isNearBlockSet(this.world.fissionReactors, bx, by, bz, 38) ||
        this.world.isNearBlockSet(this.world.fusionReactors, bx, by, bz, 38) ||
        this.world.isNearBlockSet(this.world.powerCapacitors, bx, by, bz, 38);

      records.push({
        chamberId,
        structureId: `base:${this.planetId}`,
        structureClass: 'BA',
        label: `Base ${planet.name} (X ${bx}, Z ${bz})`,
        planetId: this.planetId,
        playfield: 'planet',
        structureExists: true,
        coreIntact: true,
        blockIntact: intact,
        isPowered: hasLocalPowerSource && basePowered,
        batteryKwh: this.gridBatteryKwh,
        powerCapacityKw: this.cachedBaseGridStats?.powerCapacityKw ?? this.powerGridSnapshot.totalGenerationKw,
        ownerId,
        factionId: 'player_squad',
        accessMode: 'faction',
        localCoords: { x: bx, y: by, z: bz },
        isCellSolid: (x, y, z) => this.world.isSolidAt(x, y, z),
        lastUsedAtMs: this.chamberLastUsedMap.get(chamberId) ?? 0,
      });
    }

    // 2. Active Modular Ship (CV — or HV/SV so validation explains restriction clearly)
    if (this.activeShip && this.modularShipMesh) {
      const sClass = shipClassToStructureClass(this.activeShip.shipClass);
      const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
      const shipStats = this.getActiveShipGridStats();
      const shipSignals = this.getShipSignalGroups();
      const shipBattery = this.activeShip.batteryKwh ?? this.gridBatteryKwh;
      const shipPowered =
        this.gameMode === 'creative' ||
        (shipSignals.lifeSupport &&
          shipStats?.powerState !== 'blackout' &&
          (shipBattery >= DEFAULT_CLONE_CHAMBER_DEF.respawnPowerCostKwh ||
            (shipStats?.powerCapacityKw ?? 0) >= DEFAULT_CLONE_CHAMBER_DEF.powerDrawKw * 2));
      const bounds = this.modularShipMesh.bounds;

      for (const v of this.activeShip.blocks) {
        if (v.block !== BlockId.CLONE_CHAMBER) continue;
        const chamberId = `ship:own:${v.dx},${v.dy},${v.dz}`;
        records.push({
          chamberId,
          structureId: 'ship:own',
          structureClass: sClass,
          label: `${spec.shortName} (${this.playfield === 'orbit' ? 'Órbita' : planet.name})`,
          planetId: this.planetId,
          playfield: this.playfield,
          structureExists: true,
          coreIntact: true,
          blockIntact: true,
          isPowered: shipPowered,
          batteryKwh: shipBattery,
          powerCapacityKw: shipStats?.powerCapacityKw ?? 0,
          ownerId,
          factionId: 'player_squad',
          accessMode: 'faction',
          localCoords: { x: v.dx, y: v.dy, z: v.dz },
          structureTransform: {
            pos: { x: this.shipPos.x, y: this.shipPos.y, z: this.shipPos.z },
            yaw: this.shipYaw,
            boundsOffset: { x: bounds.offsetX, y: bounds.offsetY, z: bounds.offsetZ },
          },
          isCellSolid: (dx, dy, dz) => {
            const b = this.shipSolidLookup.get(`${dx},${dy},${dz}`);
            return b !== undefined && (BLOCK_DEFS[b]?.solid ?? false);
          },
          lastUsedAtMs: this.chamberLastUsedMap.get(chamberId) ?? 0,
        });
      }
    }

    return records;
  }

  private evaluateCurrentRespawnOptions(): RespawnEvaluationSnapshot {
    const capsuleY = this.world.getTerrainHeight(8, 6) + 2.2;
    const orbitalFallbackPos = this.orbitalStation
      ? {
          x: this.orbitalStation.dockPos.x,
          y: this.orbitalStation.deckY + 0.4,
          z: this.orbitalStation.dockPos.z,
        }
      : { x: ORBITAL_STATION_POS.x, y: ORBITAL_STATION_POS.y + 1.2, z: ORBITAL_STATION_POS.z };

    const snapshot = this.respawnManager.evaluateRespawnOptions({
      requester: {
        playerId: this.coop.getSelfId() || 'local_player',
        factionId: 'player_squad',
        currentPlanetId: this.planetId,
        currentPlayfield: this.playfield,
        lastDeathPos: { x: this.playerPos.x, y: this.playerPos.y, z: this.playerPos.z },
      },
      binding: this.homeSpawnBinding,
      chambers: this.collectCloneChamberRecords(),
      capsuleFallbackPos: { x: 8.2, y: capsuleY, z: 6.2 },
      orbitalFallbackPos,
      nowMs: Date.now(),
      rules: {
        difficulty: this.difficulty,
        isCreative: this.gameMode === 'creative',
      },
    });
    this.cachedRespawnSnapshot = snapshot;
    return snapshot;
  }

  /** Bind a planetary Base (BA) Clone Chamber as the player's active Home Spawn */
  private bindBaseCloneChamber(bx: number, by: number, bz: number): boolean {
    const chamberId = `ba:${this.planetId}:${bx},${by},${bz}`;
    const records = this.collectCloneChamberRecords();
    const rec = records.find((r) => r.chamberId === chamberId);
    if (!rec) return false;
    const res = this.respawnManager.validateChamberForPlayer(
      rec,
      {
        playerId: this.coop.getSelfId() || 'local_player',
        factionId: 'player_squad',
        currentPlanetId: this.planetId,
        currentPlayfield: this.playfield,
      },
      Date.now(),
      true,
      { difficulty: this.difficulty, isCreative: this.gameMode === 'creative' },
    );

    if (!res.available) {
      this.audio.playTierDeny();
      this.showBanner(`Câmara de Clonagem offline: ${res.reason}`);
      return true;
    }

    this.homeSpawnBinding = {
      playerId: this.coop.getSelfId() || 'local_player',
      chamberId: rec.chamberId,
      structureId: rec.structureId,
      structureClass: rec.structureClass,
      label: rec.label,
      planetId: rec.planetId,
      localCoords: { ...rec.localCoords },
      boundAtMs: Date.now(),
      lastUsedAtMs: this.chamberLastUsedMap.get(rec.chamberId) ?? 0,
    };
    this.particles.burst(bx + 0.5, by + 1.0, bz + 0.5, '#22d3ee', 24);
    this.audio.playShipComplete();
    this.showBanner(`Home Spawn vinculado: ${rec.label}! Você renascerá aqui ao morrer.`);
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  /** Bind an onboard Capital Vessel (CV) Clone Chamber as the player's active Home Spawn */
  private bindShipCloneChamber(): boolean {
    if (!this.activeShip) return false;
    const records = this.collectCloneChamberRecords().filter((r) => r.structureId === 'ship:own');
    if (records.length === 0) return false;
    const rec = records[0];
    const res = this.respawnManager.validateChamberForPlayer(
      rec,
      {
        playerId: this.coop.getSelfId() || 'local_player',
        factionId: 'player_squad',
        currentPlanetId: this.planetId,
        currentPlayfield: this.playfield,
      },
      Date.now(),
      true,
      { difficulty: this.difficulty, isCreative: this.gameMode === 'creative' },
    );

    if (!res.available) {
      this.audio.playTierDeny();
      this.showBanner(`Câmara de Clonagem indisponível: ${res.reason}`);
      return true;
    }

    this.homeSpawnBinding = {
      playerId: this.coop.getSelfId() || 'local_player',
      chamberId: rec.chamberId,
      structureId: rec.structureId,
      structureClass: rec.structureClass,
      label: rec.label,
      planetId: rec.planetId,
      localCoords: { ...rec.localCoords },
      boundAtMs: Date.now(),
      lastUsedAtMs: this.chamberLastUsedMap.get(rec.chamberId) ?? 0,
    };
    this.particles.burst(this.playerPos.x, this.playerPos.y + 1.1, this.playerPos.z, '#22d3ee', 26);
    this.audio.playShipComplete();
    this.showBanner(`Home Spawn vinculado à Nave Capital: ${rec.label}!`);
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  public respawnPlayer(preferredOptionId?: string) {
    if (this.phase !== 'gameover' || this.modularDifficulty.permadeath) return;

    // Authoritative re-validation at respawn moment (blocks stale/destroyed/unpowered exploits)
    const evalSnap = this.evaluateCurrentRespawnOptions();
    const chosen =
      (preferredOptionId ? evalSnap.options.find((o) => o.id === preferredOptionId && o.available) : null) ??
      evalSnap.options.find((o) => o.id === evalSnap.recommendedOptionId && o.available) ??
      evalSnap.options.find((o) => o.available) ??
      null;

    const vitals = computeRespawnVitals(this.difficulty);
    this.health = Math.max(20, Math.round(this.getMaxHealth() * vitals.healthRatio));
    this.damageFlash = 0;
    this.damageIndicators = [];
    this.oxygen = Math.max(20, Math.round(this.getMaxOxygen() * vitals.oxygenRatio));
    this.thirst = vitals.thirst;
    this.hunger = vitals.hunger;
    this.energy = vitals.energy;
    this.inShip = false;
    this.inShipInterior = false;
    this.boardedRemoteShipId = null;
    this.pilotingRemoteShipId = null;
    this.clearDrones();
    this.resetWantedLevel();

    let bannerText = 'Traje restaurado próximo à cápsula de emergência.';
    const nowMs = Date.now();

    if (chosen && (chosen.kind === 'home_chamber' || chosen.kind === 'other_chamber') && chosen.worldSpawn) {
      // Deduct power burst cost & apply cooldown
      if (chosen.chamberId) {
        this.chamberLastUsedMap.set(chosen.chamberId, nowMs);
        if (this.homeSpawnBinding && this.homeSpawnBinding.chamberId === chosen.chamberId) {
          this.homeSpawnBinding.lastUsedAtMs = nowMs;
        }
      }
      if (chosen.structureClass === 'CV' && this.activeShip && this.modularShipMesh && chosen.localSpawn) {
        if (this.gameMode !== 'creative' && chosen.powerBurstKwh > 0) {
          this.activeShip.batteryKwh = Math.max(0, (this.activeShip.batteryKwh ?? this.gridBatteryKwh) - chosen.powerBurstKwh);
        }
        this.playfield = chosen.playfield;
        this.applyPlayfieldVisibility();
        this.inShipInterior = true;
        this.shipLocalPos.set(chosen.localSpawn.x, chosen.localSpawn.y, chosen.localSpawn.z);
        this.shipLocalVel.set(0, 0, 0);
        this.shipOnGround = true;
        this.lastShipYawForInterior = chosen.spawnYaw;
        this.yaw = chosen.spawnYaw;
        this.pitch = -0.04;
        this.playerPos.set(chosen.worldSpawn.x, chosen.worldSpawn.y, chosen.worldSpawn.z);
        this.playerVel.set(0, 0, 0);
        this.particles.burst(chosen.worldSpawn.x, chosen.worldSpawn.y + 1.0, chosen.worldSpawn.z, '#22d3ee', 32);
        this.audio.playShipComplete();
        bannerText = `Clone materializado a bordo: ${chosen.title}${chosen.powerBurstKwh > 0 ? ` (-${chosen.powerBurstKwh} kWh)` : ''}!`;
      } else {
        if (this.gameMode !== 'creative' && chosen.powerBurstKwh > 0) {
          this.gridBatteryKwh = Math.max(0, this.gridBatteryKwh - chosen.powerBurstKwh);
        }
        this.playfield = 'planet';
        this.applyPlayfieldVisibility();
        this.playerPos.set(chosen.worldSpawn.x, chosen.worldSpawn.y, chosen.worldSpawn.z);
        this.playerVel.set(0, 0, 0);
        this.particles.burst(chosen.worldSpawn.x, chosen.worldSpawn.y + 1.0, chosen.worldSpawn.z, '#22d3ee', 32);
        this.audio.playShipComplete();
        bannerText = `Clone materializado na ${chosen.title}${chosen.powerBurstKwh > 0 ? ` (-${chosen.powerBurstKwh} kWh)` : ''}!`;
      }
    } else if (chosen && chosen.kind === 'orbital_fallback' && chosen.worldSpawn) {
      this.playfield = 'orbit';
      this.applyPlayfieldVisibility();
      this.playerPos.set(chosen.worldSpawn.x, chosen.worldSpawn.y, chosen.worldSpawn.z);
      this.playerVel.set(0, 0, 0);
      this.audio.playCraft();
      bannerText = 'Traje restaurado no deck da Estação Orbital Polaris (Fallback Orbital).';
    } else {
      this.playfield = 'planet';
      this.applyPlayfieldVisibility();
      const spawnY = this.world.getTerrainHeight(8, 6) + 2.2;
      this.playerPos.set(8.2, spawnY, 6.2);
      this.playerVel.set(0, 0, 0);
      const activeTombCount = this.techTombs.filter((t) => t.planetId === this.planetId).length;
      bannerText = evalSnap.homeLostNotice
        ? `${evalSnap.homeLostNotice} Retornando à Cápsula.`
        : activeTombCount > 0
          ? 'Traje restaurado! Seu Túmulo Tecnológico está marcado no Mapa (M) para recuperar seus itens.'
          : 'Traje restaurado próximo à cápsula de emergência.';
    }

    this.lastDeathLevelLoss = null;
    this.cachedRespawnSnapshot = null;
    this.phase = 'playing';
    this.callbacks.onPhaseChange('playing');
    this.requestPointerLock();
    this.showBanner(bannerText);
    this.saveFullAutoSave(true);
    this.emitHud();
  }

  private getArmorBonuses(): ArmorBonuses {
    return computeArmorBonuses(this.armorLoadout);
  }

  private getEcosystemEvalInput(): EcosystemEvalInput {
    const sysCfg = this.getCurrentStarSystemConfig();
    const shipClassMapped: 'hv' | 'sv' | 'cv' | null = this.activeShip
      ? this.activeShip.shipClass === 'large'
        ? 'cv'
        : this.activeShip.shipClass === 'small'
          ? 'sv'
          : 'hv'
      : null;
    const equippedArmorPieces = (['helmet', 'chest', 'legs', 'boots'] as const).reduce(
      (acc, slot) => acc + (this.armorLoadout[slot] ? 1 : 0),
      0,
    );
    const tradeCargoUnits = Object.values(this.tradeCargo).reduce(
      (acc, entry) => acc + (entry?.qty || 0),
      0,
    );
    let pantryCount = 0;
    for (const s of this.farmPantry.values()) pantryCount += s.count;

    return {
      farmLevel: this.farmCalendar.farmLevel,
      plantedCropsCount: this.plantedCrops.size,
      animalsCount: this.farmAnimals.size,
      pantryCount,
      sprinklersCount: this.world.sprinklers.size,
      kegsCount: this.artisanMachines.size,
      miningTier: this.miningTier,
      totalGenerationKw: this.powerGridSnapshot.totalGenerationKw,
      netKw: this.powerGridSnapshot.netKw,
      waterSupplyActive: this.powerGridSnapshot.waterSupplyActive,
      unlockedTechsCount: this.unlockedTechs.size,
      weaponsCount: this.weaponsArsenal.length,
      equippedArmorPieces,
      clearedDungeonsCount: this.clearedDungeonIds.size,
      playerLevel: this.playerLevel,
      standings: this.factionStandings,
      completedMissionsCount: this.completedMissionsCount,
      tradeCargoUnits,
      hasBuiltShip: Boolean(this.activeShip),
      shipClass: shipClassMapped,
      visitedSystemsCount: this.visitedSystemIds.size,
      currentSystemEconomy: sysCfg.economyId,
      currentSystemDistanceLy: computeStarDistanceLy(sysCfg, STAR_SYSTEMS.kepler_sys),
      inBlackHoleSystem: Boolean(sysCfg.isBlackHole),
    };
  }

  private getCrossBubbleBonuses(): CrossBubbleBonuses {
    return computeCrossBubbleBonuses(this.getEcosystemEvalInput());
  }

  private getTutorialEvalInput(): TutorialEvalInput {
    const equippedArmorPieces = (['helmet', 'chest', 'legs', 'boots'] as const).reduce(
      (acc, slot) => acc + (this.armorLoadout[slot] ? 1 : 0),
      0,
    );
    let armorInBagCount = 0;
    for (const s of this.slots) {
      if (s && s.count > 0 && itemIdToArmor(s.itemId)) {
        armorInBagCount += s.count;
      }
    }
    const tradeCargoUnits = Object.values(this.tradeCargo).reduce(
      (acc, entry) => acc + (entry?.qty || 0),
      0,
    );
    const bestHumanStanding = Math.max(
      this.factionStandings.federacao,
      this.factionStandings.consorcio,
      this.factionStandings.colonos,
      this.factionStandings.sindicato,
    );
    const hasFarmTool =
      countItemInSlots(this.slots, specialToItemId('farm_hoe')) > 0 ||
      countItemInSlots(this.slots, specialToItemId('watering_can')) > 0;

    let pantryItemsCount = 0;
    for (const st of this.farmPantry.values()) pantryItemsCount += st.count;

    const pg = this.powerGridSnapshot;
    const powerGeneratorsCount =
      pg.solarPanelsCount +
      pg.windTurbinesCount +
      pg.waterPumpsCount +
      pg.coalGensCount +
      pg.fissionReactorsCount +
      pg.fusionReactorsCount;

    const basaltCount = countItemInSlots(this.slots, blockToItemId(BlockId.ALIEN_ROCK));
    const regolithCount = countItemInSlots(this.slots, blockToItemId(BlockId.REGOLITH));
    const craftingBenchItemCount = countItemInSlots(this.slots, blockToItemId(BlockId.CRAFTING_BENCH));
    const shipCoreCount =
      countItemInSlots(this.slots, blockToItemId(BlockId.HOVER_CORE)) +
      countItemInSlots(this.slots, blockToItemId(BlockId.SHIP_COCKPIT)) +
      countItemInSlots(this.slots, blockToItemId(BlockId.SHIP_CORE_LARGE));
    const shipThrusterCount = countItemInSlots(this.slots, blockToItemId(BlockId.SHIP_THRUSTER));
    const orbitalFuelReady =
      this.orbitalFuelCells + (this.activeShip && this.activeShip.orbitalFuel > 0.5 ? 1 : 0);
    const jumpFuelReady =
      this.jumpFuelCells + (this.activeShip && this.activeShip.jumpFuel >= 1 ? 1 : 0);

    return {
      flags: this.tutorialFlags,
      claimedIds: Array.from(this.tutorialClaimedIds),
      pinnedQuestId: this.pinnedTutorialQuestId,
      basaltCount,
      regolithCount,
      craftingBenchItemCount,
      pantryItemsCount,
      powerGeneratorsCount,
      lootedPoisCount: this.lootedPoiIds.size,
      armorOwnedCount: equippedArmorPieces + armorInBagCount,
      angelitasCount: this.angelitas,
      shipCoreCount,
      shipThrusterCount,
      orbitalFuelReady,
      jumpFuelReady,
      farmLevel: this.farmCalendar.farmLevel,
      plantedCropsCount: this.plantedCrops.size,
      totalHarvests: this.farmCalendar.totalHarvests,
      animalsCount: this.farmAnimals.size,
      totalShippedCredits: this.farmCalendar.totalShippedCredits,
      hasFarmTool,
      miningTier: this.miningTier,
      hasCraftingBenchOnPlanet: this.world.craftingBenches.size > 0,
      totalGenerationKw: pg.totalGenerationKw,
      netKw: pg.netKw,
      weaponsCount: this.weaponsArsenal.length,
      equippedArmorPieces,
      clearedDungeonsCount: this.clearedDungeonIds.size,
      unlockedTechsCount: this.unlockedTechs.size,
      activeMissionsCount: this.activeMissions.length,
      completedMissionsCount: this.completedMissionsCount,
      bestHumanStanding,
      tradeCargoUnits,
      hasBuiltShip: Boolean(this.activeShip),
      inOrbit: this.playfield === 'orbit',
      visitedSystemsCount: this.visitedSystemIds.size,
    };
  }

  private getTutorialSnapshot(): TutorialSnapshot {
    return buildTutorialSnapshot(this.getTutorialEvalInput());
  }

  public pinTutorialQuest(questId: string | null): void {
    this.pinnedTutorialQuestId = questId;
    this.saveFullAutoSave(true);
    this.emitHud();
  }

  public claimTutorialQuest(questId: string): boolean {
    const def = TUTORIAL_QUESTS_BY_ID[questId];
    if (!def) return false;
    if (this.tutorialClaimedIds.has(questId)) return false;
    const snap = this.getTutorialSnapshot();
    const live = snap.quests.find((q) => q.def.id === questId);
    if (!live || !live.claimable) {
      this.audio.playTierDeny();
      this.showBanner(`Conclua o objetivo de "${def.title}" antes de resgatar!`);
      return false;
    }

    this.tutorialClaimedIds.add(questId);
    if (this.pinnedTutorialQuestId === questId) {
      this.pinnedTutorialQuestId = null;
    }

    const r = def.reward;
    const rewardParts: string[] = [];
    if (r.credits > 0) {
      this.credits += r.credits;
      rewardParts.push(`+${r.credits} CR`);
    }
    if (r.xp > 0) {
      this.playerXp += r.xp;
      let levelsGained = 0;
      while (this.playerXp >= xpRequiredForLevel(this.playerLevel)) {
        this.playerXp -= xpRequiredForLevel(this.playerLevel);
        this.playerLevel += 1;
        levelsGained += 1;
      }
      if (levelsGained > 0) {
        this.health = this.getMaxHealth();
        this.oxygen = this.getMaxOxygen();
      }
      rewardParts.push(`+${r.xp} XP`);
    }
    if (r.factionId && r.factionStanding) {
      this.adjustFactionStanding(r.factionId, r.factionStanding, true);
      rewardParts.push(`+${r.factionStanding} Rep. ${ALL_FACTIONS[r.factionId].shortName}`);
    }
    if (r.specialItems) {
      for (const item of r.specialItems) {
        this.addItem(specialToItemId(item.id as Parameters<typeof specialToItemId>[0]), item.count);
        rewardParts.push(item.label);
      }
    }
    if (r.blocks) {
      for (const blk of r.blocks) {
        this.addBlock(blk.blockId as BlockIdValue, blk.count);
        rewardParts.push(blk.label);
      }
    }

    this.audio.playShipComplete();
    this.particles.burst(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z, '#38bdf8', 22);
    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    this.showBanner(`Tutorial Concluído: "${def.title}"! ${rewardParts.join(' · ')}`);
    this.emitHud();
    return true;
  }

  private getMaxHealth(): number {
    return (
      getLevelBonuses(this.playerLevel).maxHealth +
      this.getActiveSkillBonuses().bonusHealth +
      this.getArmorBonuses().bonusHealth +
      this.getCrossBubbleBonuses().farmToMaxHealthBonus
    );
  }

  private getMaxOxygen(): number {
    return (
      (O2_TANK_TIERS[this.o2TankTier]?.maxOxygen ?? 60) +
      getLevelBonuses(this.playerLevel).bonusOxygen +
      this.getActiveSkillBonuses().bonusOxygen +
      this.getArmorBonuses().bonusOxygen
    );
  }

  private getMaxJetpackDurationSec(): number {
    return Number(
      (
        BASE_JETPACK_DURATION_SEC +
        getLevelBonuses(this.playerLevel).bonusJetpackSec +
        this.getActiveSkillBonuses().bonusJetpackSec +
        this.getArmorBonuses().bonusJetpackSec
      ).toFixed(1),
    );
  }

  /** Ensures every crafted multitool and owned procedural weapon exists as an inventory item */
  private ensureToolAndWeaponItemsInSlots() {
    const validWeaponIds = new Set(this.weaponsArsenal.map((w) => w.id));
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s) continue;
      const wId = itemIdToWeapon(s.itemId);
      if (wId && !validWeaponIds.has(wId)) {
        this.slots[i] = null;
      }
    }
    if (this.miningTier >= 1 && countItemInSlots(this.slots, specialToItemId('multitool')) === 0) {
      addItemToPlayerInventory(this.slots, specialToItemId('multitool'), 1);
    }
    for (const w of this.weaponsArsenal) {
      const wItem = weaponToItemId(w.id);
      if (countItemInSlots(this.slots, wItem) === 0) {
        addItemToPlayerInventory(this.slots, wItem, 1);
      }
    }
  }

  public isHoldingMultitool(): boolean {
    if (this.miningTier < 1) return false;
    const slot = this.slots[this.selectedSlot];
    return Boolean(slot && slot.itemId === specialToItemId('multitool'));
  }

  public getSelectedHotbarWeapon(): ProceduralWeapon | null {
    const slot = this.slots[this.selectedSlot];
    if (!slot) return null;
    const wId = itemIdToWeapon(slot.itemId);
    if (!wId) return null;
    return this.weaponsArsenal.find((w) => w.id === wId) ?? null;
  }

  private getEffectiveMiningTier(): number {
    if (this.gameMode === 'creative') return 4;
    return this.isHoldingMultitool() ? this.miningTier : 0;
  }

  private syncToolFromSelectedSlot() {
    const heldWeapon = this.getSelectedHotbarWeapon();
    if (heldWeapon) {
      this.activeTool = 'weapon';
      this.equippedWeaponId = heldWeapon.id;
    } else {
      this.activeTool = 'miner';
    }
    this.miningKey = '';
    this.miningElapsed = 0;
    this.syncHeldToolVisuals();
  }

  public equipArmorFromSlot(slotIndex: number): boolean {
    if (slotIndex < 0 || slotIndex >= this.slots.length) return false;
    const slot = this.slots[slotIndex];
    if (!slot) return false;
    const defId = itemIdToArmor(slot.itemId);
    if (!defId) return false;
    const def = ARMOR_DEFS[defId];
    if (!def) return false;

    const prevPiece = this.armorLoadout[def.slot];
    const newPiece = createArmorPiece(def.id);
    if (!newPiece) return false;

    this.armorLoadout[def.slot] = newPiece;
    this.slots[slotIndex] = prevPiece ? { itemId: armorToItemId(prevPiece.defId), count: 1 } : null;
    this.syncDerivedCountsFromSlots();
    this.syncToolFromSelectedSlot();
    const maxHp = this.getMaxHealth();
    const maxO2 = this.getMaxOxygen();
    this.health = Math.min(maxHp, this.health + Math.max(0, def.bonusHealth));
    this.oxygen = Math.min(maxO2, this.oxygen + Math.max(0, def.bonusOxygen));
    this.audio.playCellReload();
    const bonuses = this.getArmorBonuses();
    this.showBanner(
      `Armadura equipada: ${def.name} · Defesa Total: ${bonuses.defensePct}%${bonuses.activeSetName ? ` (Conjunto ${bonuses.activeSetName}!)` : ''}`,
    );
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  public unequipArmorSlot(slot: ArmorSlot): boolean {
    const piece = this.armorLoadout[slot];
    if (!piece) return false;
    const itemId = armorToItemId(piece.defId);
    // Prefer backpack slots first, then hotbar only if backpack is full
    const leftover = addItemToPlayerInventory(this.slots, itemId, 1);
    if (leftover > 0) {
      this.audio.playTierDeny();
      this.showBanner('Inventário cheio! Libere um espaço antes de remover a armadura.');
      return false;
    }
    this.armorLoadout[slot] = null;
    this.health = Math.min(this.getMaxHealth(), this.health);
    this.oxygen = Math.min(this.getMaxOxygen(), this.oxygen);
    this.syncDerivedCountsFromSlots();
    this.audio.playBlockPlace();
    this.showBanner(`${ARMOR_SLOT_LABELS[slot]} removido para o inventário.`);
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  public repairArmorSlot(slot: ArmorSlot): boolean {
    const piece = this.armorLoadout[slot];
    if (!piece) return false;
    const def = ARMOR_DEFS[piece.defId];
    if (!def) return false;
    if (piece.durability >= piece.maxDurability) {
      this.showBanner(`${def.name} já está com 100% de integridade.`);
      return false;
    }
    const repairMult = this.getCrossBubbleBonuses().powerRepairDiscountMult;
    const reqTi = def.repairTitanium > 0 ? Math.max(1, Math.round(def.repairTitanium * repairMult)) : 0;
    const reqCr = def.repairCrystal > 0 ? Math.max(1, Math.round(def.repairCrystal * repairMult)) : 0;
    if (this.gameMode !== 'creative') {
      const hasTi = (this.inventory[BlockId.TITANIUM_ORE] || 0) >= reqTi;
      const hasCr = (this.inventory[BlockId.ENERGY_CRYSTAL] || 0) >= reqCr;
      if (!hasTi || !hasCr) {
        this.audio.playTierDeny();
        this.showBanner(
          `Faltam recursos para reparar ${def.name}: precisa ${reqTi} Titânio${reqCr > 0 ? ` + ${reqCr} Cristal` : ''}.`,
        );
        return false;
      }
      if (reqTi > 0) this.removeBlock(BlockId.TITANIUM_ORE, reqTi);
      if (reqCr > 0) this.removeBlock(BlockId.ENERGY_CRYSTAL, reqCr);
    }
    piece.durability = piece.maxDurability;
    this.audio.playCellReload();
    this.showBanner(
      repairMult < 1
        ? `${def.name} reparada para 100%! (Oficina Energizada: -25% custo)`
        : `${def.name} reparada para 100%!`,
    );
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  private syncDerivedCountsFromSlots() {
    const derived = deriveInventorySnapshot(this.slots);
    this.inventory = derived.inventory;
    this.waterCount = derived.waterCount;
    this.foodCount = derived.foodCount;
    this.o2TankCount = derived.o2TankCount;
    this.ammoCount = derived.ammoCount;
    this.energyCellCount = derived.energyCellCount;
    this.orbitalFuelCells = derived.orbitalFuelCells;
    this.jumpFuelCells = derived.jumpFuelCells;
    this.angelitas = derived.angelitas;
    this.hotbar = derived.hotbarBlocks;
  }

  private addItem(itemId: InventoryItemId, count: number): number {
    const leftover = addItemToPlayerInventory(this.slots, itemId, count);
    this.syncDerivedCountsFromSlots();
    return leftover;
  }

  private removeItem(itemId: InventoryItemId, count: number, preferredSlot?: number): number {
    const removed = removeItemFromSlots(this.slots, itemId, count, preferredSlot);
    this.syncDerivedCountsFromSlots();
    return removed;
  }

  private addBlock(blockId: BlockIdValue, count: number): number {
    return this.addItem(blockToItemId(blockId), count);
  }

  private removeBlock(blockId: BlockIdValue, count: number, preferredSlot?: number): number {
    return this.removeItem(blockToItemId(blockId), count, preferredSlot);
  }

  private countBlock(blockId: BlockIdValue): number {
    return countItemInSlots(this.slots, blockToItemId(blockId));
  }

  public isNearCraftingBench(): boolean {
    if (this.gameMode === 'creative') return true;
    const interiorCtx = this.getInteriorShipContext();
    if (this.inShipInterior && interiorCtx?.hasCraftingBench) return true;
    if (this.isNearOwnShip() && this.activeShip?.hasCraftingBench) return true;
    const nearRem = this.findNearestRemoteShip(6.5);
    if (nearRem?.info.hasCraftingBench) return true;
    if (this.playfield === 'orbit') {
      return Boolean(this.orbitalStation && this.playerPos.distanceTo(this.orbitalStation.dockPos) <= 28);
    }
    if (this.currentTarget?.blockId === BlockId.CRAFTING_BENCH) return true;
    if (
      this.world.isNearBlockSet(
        this.world.craftingBenches,
        this.playerPos.x,
        this.playerPos.y,
        this.playerPos.z,
        6.5,
      )
    ) {
      return true;
    }
    if (this.isInsideAnyVillageSafeZone(16)) return true;
    return false;
  }

  public setInventorySlots(nextSlots: MaybeInventorySlot[]) {
    this.slots = normalizeSlots(nextSlots, INVENTORY_SIZE);
    this.syncDerivedCountsFromSlots();
    this.syncToolFromSelectedSlot();
    this.emitHud();
  }

  public sortPlayerInventory() {
    // Consolidate & sort backpack (9..35) without rearranging the player's hotbar (0..8)
    sortSlotRange(this.slots, HOTBAR_SIZE, INVENTORY_SIZE);
    this.syncDerivedCountsFromSlots();
    this.audio.playBlockPlace();
    this.emitHud();
  }

  public getStorageKey(planetId: PlanetId, x: number, y: number, z: number): string {
    return `${planetId}:${x},${y},${z}`;
  }

  private getOrCreateStorage(planetId: PlanetId, x: number, y: number, z: number): StorageContainerData {
    const key = this.getStorageKey(planetId, x, y, z);
    let container = this.storages.get(key);
    if (!container) {
      container = {
        key,
        planetId,
        x,
        y,
        z,
        name: `Baú da Base (${x}, ${z})`,
        slots: createEmptySlots(STORAGE_SLOT_COUNT),
      };
      this.storages.set(key, container);
      this.saveStoragesPersistence();
    }
    return container;
  }

  public openStorageAt(x: number, y: number, z: number): boolean {
    if (this.phase !== 'playing') return false;
    const container = this.getOrCreateStorage(this.planetId, x, y, z);
    this.openStorageKey = container.key;
    this.exitPointerLock();
    this.audio.playLootOpen();
    this.callbacks.onOpenStorage?.();
    this.emitHud();
    return true;
  }

  public closeOpenStorage() {
    this.openStorageKey = null;
    this.emitHud();
  }

  public updateStorageAndInventory(
    storageKey: string,
    nextStorageSlots: MaybeInventorySlot[],
    nextPlayerSlots: MaybeInventorySlot[],
  ) {
    const container = this.storages.get(storageKey);
    if (!container) return;
    container.slots = normalizeSlots(nextStorageSlots, STORAGE_SLOT_COUNT);
    this.slots = normalizeSlots(nextPlayerSlots, INVENTORY_SIZE);
    this.syncDerivedCountsFromSlots();
    this.saveStoragesPersistence();
    this.emitHud();
  }

  public renameStorage(storageKey: string, name: string) {
    const container = this.storages.get(storageKey);
    if (!container) return;
    const trimmed = name.trim().slice(0, 28);
    if (!trimmed) return;
    container.name = trimmed;
    this.saveStoragesPersistence();
    this.emitHud();
  }

  public sortStorage(storageKey: string) {
    const container = this.storages.get(storageKey);
    if (!container) return;
    sortSlotRange(container.slots, 0, STORAGE_SLOT_COUNT);
    this.saveStoragesPersistence();
    this.audio.playBlockPlace();
    this.emitHud();
  }

  public quickStackToStorage(storageKey: string): number {
    const container = this.storages.get(storageKey);
    if (!container) return 0;
    const moved = quickStackMatching(this.slots, HOTBAR_SIZE, INVENTORY_SIZE, container.slots);
    if (moved > 0) {
      this.syncDerivedCountsFromSlots();
      this.saveStoragesPersistence();
      this.audio.playLootOpen();
      this.showBanner(`${moved} item(ns) empilhado(s) automaticamente no ${container.name}!`);
      this.emitHud();
    } else {
      this.showBanner('Nenhum item igual da mochila para empilhar neste baú.');
    }
    return moved;
  }

  private loadStoragesPersistence() {
    try {
      const raw = localStorage.getItem(BASE_STORAGES_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      this.storages.clear();
      for (const entry of parsed) {
        if (entry && typeof entry.key === 'string' && typeof entry.planetId === 'string') {
          this.storages.set(entry.key, {
            key: entry.key,
            planetId: entry.planetId as PlanetId,
            x: Number(entry.x) || 0,
            y: Number(entry.y) || 0,
            z: Number(entry.z) || 0,
            name: typeof entry.name === 'string' ? entry.name : 'Baú da Base',
            slots: normalizeSlots(entry.slots, STORAGE_SLOT_COUNT),
          });
        }
      }
    } catch {
      // Ignore corrupt storage data
    }
  }

  private saveStoragesPersistence() {
    this.scheduleSlotPersist();
  }

  /** Level Bench: Convert Angelita items from inventory into Player XP and level up! */
  public convertAngelitasToXp(count: number): boolean {
    if (this.phase !== 'playing') return false;
    const available = countItemInSlots(this.slots, specialToItemId('angelita'));
    const toUse = Math.min(Math.max(1, Math.floor(count)), available);
    if (toUse <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Você não tem Angelitas no inventário! Derrote Drones, abra Caixas ou retire de um Baú.');
      return false;
    }

    this.removeItem(specialToItemId('angelita'), toUse);
    const gainedXp = toUse * ANGELITA_XP_VALUE;
    this.playerXp += gainedXp;

    let levelsGained = 0;
    while (this.playerXp >= xpRequiredForLevel(this.playerLevel)) {
      this.playerXp -= xpRequiredForLevel(this.playerLevel);
      this.playerLevel += 1;
      levelsGained += 1;
    }

    if (levelsGained > 0) {
      this.health = this.getMaxHealth();
      this.oxygen = this.getMaxOxygen();
      this.audio.playCraft();
      this.particles.burst(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z, '#e879f9', 26);
      this.particles.burst(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z, '#facc15', 18);
      this.showBanner(
        `SUBIU PARA O NÍVEL ${this.playerLevel} (${getLevelRankTitle(this.playerLevel)})! Vida Máx ${this.getMaxHealth()} · O₂ Máx ${this.getMaxOxygen()} · Jetpack ${this.getMaxJetpackDurationSec().toFixed(1)}s!`,
      );
    } else {
      this.audio.playLootOpen();
      this.showBanner(
        `+${gainedXp} XP obtidos de ${toUse} Angelita(s)! (${this.playerXp}/${xpRequiredForLevel(this.playerLevel)} XP)`,
      );
    }

    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    const ownId = this.getOwnSharedShipId();
    if (this.isOnlineRoom && this.connected && ownId && !this.pilotingRemoteShipId) {
      this.coop.sendShipUpdate(
        {
          shipId: ownId,
          planetId: this.planetId,
          playfield: this.playfield,
          x: this.shipPos.x,
          y: this.shipPos.y,
          z: this.shipPos.z,
          yaw: this.shipYaw,
          vx: this.shipVel.x,
          vy: this.shipVel.y,
          vz: this.shipVel.z,
          thrusting: true,
        },
        true,
      );
    }
    this.emitHud();
    return true;
  }

  /** Skill Tree: Unlock a skill node using available Skill Points earned by leveling up */
  public unlockSkill(skillId: string): boolean {
    if (this.phase !== 'playing') return false;
    const node = SKILL_TREE.find((s) => s.id === skillId);
    if (!node) return false;
    if (this.unlockedSkills.has(node.id)) return false;

    if (node.requiresSkillId && !this.unlockedSkills.has(node.requiresSkillId)) {
      const req = SKILL_TREE.find((s) => s.id === node.requiresSkillId);
      this.audio.playTierDeny();
      this.showBanner(`Desbloqueie primeiro a habilidade "${req?.name ?? node.requiresSkillId}".`);
      return false;
    }

    const isCreative = this.gameMode === 'creative';
    if (!isCreative && this.playerLevel < node.minLevel) {
      this.audio.playTierDeny();
      this.showBanner(`Habilidade "${node.name}" exige Nível ${node.minLevel}.`);
      return false;
    }

    const availablePts = getAvailableSkillPoints(this.playerLevel, Array.from(this.unlockedSkills));
    if (!isCreative && availablePts < node.pointCost) {
      this.audio.playTierDeny();
      this.showBanner('Sem Pontos de Habilidade! Converta Angelitas em XP para subir de nível.');
      return false;
    }

    this.unlockedSkills.add(node.id);
    this.health = Math.min(this.getMaxHealth(), this.health + (node.id === 'surv_exosuit' ? 35 : 0));
    this.oxygen = Math.min(this.getMaxOxygen(), this.oxygen + (node.id === 'surv_lungs' ? 20 : 0));
    this.audio.playShipComplete();
    this.particles.burst(this.playerPos.x, this.playerPos.y + 1.3, this.playerPos.z, '#38bdf8', 22);
    this.showBanner(`Habilidade desbloqueada: ${node.name} (${node.effectSummary})!`);
    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    const ownId = this.getOwnSharedShipId();
    if (this.isOnlineRoom && this.connected && ownId && !this.pilotingRemoteShipId && this.activeShip) {
      this.coop.sendShipUpdate(
        {
          shipId: ownId,
          planetId: this.planetId,
          playfield: this.playfield,
          x: this.shipPos.x,
          y: this.shipPos.y,
          z: this.shipPos.z,
          yaw: this.shipYaw,
          vx: this.shipVel.x,
          vy: this.shipVel.y,
          vz: this.shipVel.z,
          thrusting: this.inShip,
        },
        true,
      );
    }
    this.emitHud();
    return true;
  }

  /** Skill Tree: Reset unlocked skills and refund all spent skill points */
  public resetSkills(): boolean {
    if (this.phase !== 'playing' || this.unlockedSkills.size === 0) return false;
    this.unlockedSkills.clear();
    this.health = Math.min(this.health, this.getMaxHealth());
    this.oxygen = Math.min(this.oxygen, this.getMaxOxygen());
    this.audio.playLootOpen();
    this.showBanner('Árvore de Habilidades resetada! Todos os seus pontos voltaram a ficar disponíveis.');
    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  /** Tech Tree: Research and unlock a crafting technology using Angelitas */
  public unlockTech(techId: string): boolean {
    if (this.phase !== 'playing') return false;
    const node = TECH_TREE.find((t) => t.id === techId);
    if (!node) return false;
    if (this.unlockedTechs.has(node.id)) return false;

    for (const reqId of node.requiresTechIds) {
      if (!this.unlockedTechs.has(reqId)) {
        const req = TECH_TREE.find((t) => t.id === reqId);
        this.audio.playTierDeny();
        this.showBanner(`Pesquise primeiro a tecnologia "${req?.name ?? reqId}".`);
        return false;
      }
    }

    const isCreative = this.gameMode === 'creative';
    if (!isCreative) {
      const available = countItemInSlots(this.slots, specialToItemId('angelita'));
      if (available < node.angelitaCost) {
        this.audio.playTierDeny();
        this.showBanner(
          `Angelitas insuficientes para "${node.name}"! Precisa de ${node.angelitaCost} Angelitas (você tem ${available}).`,
        );
        return false;
      }
      this.removeItem(specialToItemId('angelita'), node.angelitaCost);
    }

    this.unlockedTechs.add(node.id);
    this.audio.playShipComplete();
    this.particles.burst(this.playerPos.x, this.playerPos.y + 1.3, this.playerPos.z, '#e879f9', 26);
    this.showBanner(`Tecnologia pesquisada: ${node.name}! Receitas liberadas na Bancada de Fabricação (C).`);
    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  /** Galactic Economy: Buy item from Village or Orbital Vendor */
  public buyShopOffer(offerId: string): boolean {
    if (this.phase !== 'playing') return false;
    const offer = SHOP_OFFERS.find((o) => o.id === offerId);
    if (!offer) return false;

    const isCreative = this.gameMode === 'creative';
    if (!isCreative && this.credits < offer.price) {
      this.audio.playTierDeny();
      this.showBanner(`Créditos insuficientes! Precisa de ${offer.price} CR (você tem ${this.credits} CR).`);
      return false;
    }

    const itemId: InventoryItemId | null = offer.outputBlock
      ? blockToItemId(offer.outputBlock)
      : offer.outputConsumable
        ? specialToItemId(offer.outputConsumable)
        : offer.outputAngelitas
          ? specialToItemId('angelita')
          : null;
    const qty = offer.outputAngelitas ?? offer.outputCount;
    if (!itemId) return false;

    // Verify space in Minecraft 36-slot inventory before charging
    const testSlots = cloneSlots(this.slots);
    if (addItemToPlayerInventory(testSlots, itemId, qty) > 0) {
      this.audio.playTierDeny();
      this.showBanner('Inventário cheio! Guarde itens em um Baú de Armazenamento antes de comprar.');
      return false;
    }

    if (!isCreative) {
      this.credits -= offer.price;
    }
    this.addItem(itemId, qty);

    this.audio.playCraft();
    this.saveProgressionPersistence();
    this.showBanner(
      isCreative
        ? `Comprado grátis (Criativo): ${offer.name} ×${qty}!`
        : `Comprado: ${offer.name} ×${qty} por ${offer.price} CR!`,
    );
    this.emitHud();
    return true;
  }

  /**
   * Galactic Economy: Sell raw mined minerals ONLY.
   * Items producible by the player are strictly SOLD by vendors, never bought from the player!
   */
  public sellRawResource(blockId: BlockIdValue, amount: number): boolean {
    if (this.phase !== 'playing') return false;
    if (PRODUCIBLE_BLOCK_IDS.has(blockId) || !RAW_SELL_PRICES[blockId]) {
      this.audio.playTierDeny();
      this.showBanner('Vendedores apenas vendem itens produzíveis — eles só compram minérios brutos extraídos.');
      return false;
    }

    const owned = this.inventory[blockId] || 0;
    const qty = Math.min(Math.max(1, Math.floor(amount)), owned);
    if (qty <= 0) return false;

    const unitPrice = RAW_SELL_PRICES[blockId];
    const earned = qty * unitPrice;
    this.removeBlock(blockId, qty);
    this.credits += earned;
    this.audio.playLootOpen();
    this.saveProgressionPersistence();
    this.showBanner(`Vendeu ${qty}× ${BLOCK_DEFS[blockId]?.shortName} por +${earned} CR!`);
    this.emitHud();
    return true;
  }

  /** Recover all items (including Angelitas!) sealed inside the nearest Tech Tomb */
  public recoverNearestTomb(): boolean {
    if (this.phase !== 'playing' || !this.nearTomb) return false;
    const idx = this.techTombs.findIndex((t) => t.id === this.nearTomb?.id);
    if (idx === -1) return false;
    const tomb = this.techTombs[idx];

    const leftoverSlots: MaybeInventorySlot[] = [];

    if (Array.isArray(tomb.slots) && tomb.slots.length > 0) {
      for (const s of tomb.slots) {
        if (!s || s.count <= 0) continue;
        const leftover = this.addItem(s.itemId, s.count);
        if (leftover > 0) {
          leftoverSlots.push({ itemId: s.itemId, count: leftover });
        }
      }
    } else {
      // Legacy tomb migration
      for (const [bStr, count] of Object.entries(tomb.inventory)) {
        const bId = Number(bStr) as BlockIdValue;
        if (count > 0) {
          const leftover = this.addBlock(bId, count);
          if (leftover > 0) leftoverSlots.push({ itemId: blockToItemId(bId), count: leftover });
        }
      }
      const specials: Array<[InventoryItemId, number]> = [
        [specialToItemId('water'), tomb.waterCount],
        [specialToItemId('food'), tomb.foodCount],
        [specialToItemId('ammo'), tomb.ammoCount],
        [specialToItemId('energy_cell'), tomb.energyCellCount],
        [specialToItemId('orbital_fuel'), tomb.orbitalFuelCells],
        [specialToItemId('jump_fuel'), tomb.jumpFuelCells],
        [specialToItemId('angelita'), tomb.angelitas],
      ];
      for (const [itemId, count] of specials) {
        if (count > 0) {
          const leftover = this.addItem(itemId, count);
          if (leftover > 0) leftoverSlots.push({ itemId, count: leftover });
        }
      }
    }

    this.credits += tomb.credits;
    tomb.credits = 0;

    if (leftoverSlots.length > 0) {
      // Keep remaining items safely inside the tomb if inventory filled up!
      const derived = deriveInventorySnapshot(leftoverSlots);
      tomb.slots = leftoverSlots.filter((s): s is NonNullable<MaybeInventorySlot> => Boolean(s));
      tomb.inventory = derived.inventory;
      tomb.waterCount = derived.waterCount;
      tomb.foodCount = derived.foodCount;
      tomb.ammoCount = derived.ammoCount;
      tomb.energyCellCount = derived.energyCellCount;
      tomb.orbitalFuelCells = derived.orbitalFuelCells;
      tomb.jumpFuelCells = derived.jumpFuelCells;
      tomb.angelitas = derived.angelitas;
      this.audio.playLootOpen();
      this.saveTombsPersistence();
      this.saveProgressionPersistence();
      this.showBanner('Parte dos itens recuperada! Libere espaço no inventário (I) ou guarde em um Baú para pegar o resto.');
      this.emitHud();
      return true;
    }

    const entity = this.tombEntities.get(tomb.id);
    if (entity) {
      this.particles.burst(entity.worldPos.x, entity.worldPos.y + 0.6, entity.worldPos.z, '#38bdf8', 26);
      this.scene.remove(entity.group);
      entity.dispose();
      this.tombEntities.delete(tomb.id);
    }

    this.techTombs.splice(idx, 1);
    this.nearTomb = null;
    this.audio.playLootOpen();
    this.saveTombsPersistence();
    this.saveProgressionPersistence();
    this.showBanner('Túmulo Tecnológico recuperado! Todos os itens e Angelitas voltaram para seu inventário.');
    this.emitHud();
    return true;
  }

  private createTechTombAtDeath() {
    if (this.modularDifficulty.deathPenalty === 'keep') {
      this.showBanner('Regra Modular: Você manteve todos os itens e créditos ao ser abatido!');
      return;
    }

    const carriedStacks = this.slots.filter((s): s is NonNullable<MaybeInventorySlot> => Boolean(s && s.count > 0));
    const totalSlotItems = carriedStacks.reduce((sum, s) => sum + s.count, 0);
    if (totalSlotItems + this.credits <= 0) return;

    const tx = this.playfield === 'orbit' ? Math.round(this.lastSurfacePos.x) : Math.round(this.playerPos.x);
    const tz = this.playfield === 'orbit' ? Math.round(this.lastSurfacePos.z) : Math.round(this.playerPos.z);
    const ty = this.world.getTerrainHeight(tx, tz) + 1;

    const tombDurationMs =
      this.modularDifficulty.deathPenalty === 'tomb_timed' ? 24 * 60 * 1000 : null;
    const now = Date.now();
    const derived = deriveInventorySnapshot(this.slots);
    const tomb: TechTombData = {
      id: `tomb_${now}_${Math.random().toString(36).slice(2, 6)}`,
      planetId: this.planetId,
      x: tx,
      y: ty,
      z: tz,
      createdAt: now,
      expiresAt: tombDurationMs !== null ? now + tombDurationMs : null,
      slots: carriedStacks.map((s) => ({ itemId: s.itemId, count: s.count })),
      inventory: derived.inventory,
      waterCount: derived.waterCount,
      foodCount: derived.foodCount,
      ammoCount: derived.ammoCount,
      energyCellCount: derived.energyCellCount,
      orbitalFuelCells: derived.orbitalFuelCells,
      jumpFuelCells: derived.jumpFuelCells,
      angelitas: derived.angelitas,
      credits: this.credits,
    };

    // Seal all carried inventory slots (blocks, consumables & Angelitas!) inside the Tech Tomb!
    this.slots = createEmptySlots(INVENTORY_SIZE);
    this.credits = 0;
    this.syncDerivedCountsFromSlots();

    this.techTombs.push(tomb);
    const entity = createTechTombModel(tomb.id, tomb.x + 0.5, tomb.y, tomb.z + 0.5, tomb.expiresAt !== null);
    this.scene.add(entity.group);
    this.tombEntities.set(tomb.id, entity);
    this.saveTombsPersistence();
    this.saveProgressionPersistence();
  }

  private syncHeldToolVisuals() {
    const holdingMt = this.isHoldingMultitool();
    const heldWeapon = this.getSelectedHotbarWeapon();
    this.heldTools.minerGroup.visible = holdingMt;
    this.heldTools.weaponGroup.visible = Boolean(heldWeapon);

    const mInfo = MINING_TIERS[this.miningTier] || MINING_TIERS[0];
    this.heldTools.minerGlowMat.color.set(mInfo.color);
    this.heldTools.minerGlowMat.emissive.set(mInfo.color);

    if (this.miningCharge <= 18) {
      this.heldTools.minerCellMat.color.setHex(0xef4444);
      this.heldTools.minerCellMat.emissive.setHex(0xdc2626);
    } else {
      this.heldTools.minerCellMat.color.setHex(0x34d399);
      this.heldTools.minerCellMat.emissive.setHex(0x10b981);
    }

    const eqWeapon = heldWeapon ?? this.getEquippedWeapon();
    if (eqWeapon) {
      const broken = eqWeapon.durability <= 0;
      const coilHex = broken ? '#475569' : eqWeapon.boltColor;
      this.heldTools.weaponCoilMat.color.set(coilHex);
      this.heldTools.weaponCoilMat.emissive.set(coilHex);
      this.heldTools.weaponCoilMat.emissiveIntensity = broken ? 0.1 : 1.05;
      const [bx, by, bz] = WEAPON_ARCHETYPE_META[eqWeapon.archetype].barrelScale;
      this.heldTools.weaponBarrel.scale.set(bx, by, bz);
    } else {
      const wInfo = WEAPON_TIERS[this.weaponTier] || WEAPON_TIERS[1];
      this.heldTools.weaponCoilMat.color.set(wInfo.color);
      this.heldTools.weaponCoilMat.emissive.set(wInfo.color);
      this.heldTools.weaponBarrel.scale.set(1, this.weaponTier >= 2 ? 1.45 : 1.0, 1);
    }
  }

  public getEquippedWeapon(): ProceduralWeapon | null {
    const hotbarWeapon = this.getSelectedHotbarWeapon();
    if (hotbarWeapon) return hotbarWeapon;
    if (this.weaponsArsenal.length === 0) return null;
    if (this.equippedWeaponId) {
      const found = this.weaponsArsenal.find((w) => w.id === this.equippedWeaponId);
      if (found) return found;
    }
    this.equippedWeaponId = this.weaponsArsenal[0].id;
    return this.weaponsArsenal[0];
  }

  private grantProceduralWeapon(source: WeaponDropSource, rarityBoost = 0): ProceduralWeapon | null {
    const galaxyBoost = this.getCrossBubbleBonuses().galaxyLootRarityBoost;
    const weapon = generateProceduralWeapon({
      planetId: this.planetId,
      source,
      playerLevel: this.playerLevel,
      rarityBoost: rarityBoost + galaxyBoost,
    });
    if (this.weaponsArsenal.length >= MAX_ARSENAL_SIZE) {
      // Auto-scrap incoming weapon if arsenal is full so player still gains resources
      const scrap = getWeaponScrapYield(weapon);
      this.addBlock(BlockId.TITANIUM_ORE, scrap.titanium);
      this.addBlock(BlockId.ENERGY_CRYSTAL, scrap.crystal);
      this.credits += scrap.credits;
      return null;
    }
    this.weaponsArsenal.unshift(weapon);
    const wItem = weaponToItemId(weapon.id);
    // Weapons go directly into the hotbar if a free slot is available, otherwise into the backpack
    addItemToPlayerInventory(this.slots, wItem, 1);
    this.syncDerivedCountsFromSlots();
    const cur = this.getEquippedWeapon();
    if (!cur || cur.durability <= 0) {
      this.equippedWeaponId = weapon.id;
    }
    this.syncToolFromSelectedSlot();
    this.recordMissionProgress('loot_weapon', 1);
    return weapon;
  }

  public equipWeapon(weaponId: string): boolean {
    const target = this.weaponsArsenal.find((w) => w.id === weaponId);
    if (!target) return false;
    const wItem = weaponToItemId(target.id);

    // Put the weapon on the hotbar (or select it if already on the hotbar)
    let hotbarIdx = this.slots.findIndex((s, i) => i < HOTBAR_SIZE && s?.itemId === wItem);
    if (hotbarIdx === -1) {
      const bagIdx = this.slots.findIndex((s, i) => i >= HOTBAR_SIZE && s?.itemId === wItem);
      const emptyHotbar = this.slots.findIndex((s, i) => i < HOTBAR_SIZE && !s);
      if (bagIdx !== -1) {
        const dstIdx = emptyHotbar !== -1 ? emptyHotbar : this.selectedSlot;
        const tmp = this.slots[dstIdx];
        this.slots[dstIdx] = this.slots[bagIdx];
        this.slots[bagIdx] = tmp;
        hotbarIdx = dstIdx;
      } else {
        const dstIdx = emptyHotbar !== -1 ? emptyHotbar : this.selectedSlot;
        const displaced = this.slots[dstIdx];
        if (displaced) {
          addItemToSlots(this.slots, displaced.itemId, displaced.count, HOTBAR_SIZE, INVENTORY_SIZE);
        }
        this.slots[dstIdx] = { itemId: wItem, count: 1 };
        hotbarIdx = dstIdx;
      }
      this.syncDerivedCountsFromSlots();
    }

    this.selectedSlot = hotbarIdx;
    this.equippedWeaponId = target.id;
    this.syncToolFromSelectedSlot();
    const pct = getWeaponDurabilityPct(target);
    this.showBanner(
      `Na Barra (Slot ${hotbarIdx + 1}): ${target.name} (${WEAPON_RARITY_META[target.rarity].label} · ${pct}% · ${MAX_WEAPON_REPAIRS - target.repairsUsed}/3 consertos)`,
    );
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  public cycleEquippedWeapon(): boolean {
    const hotbarWeapons: number[] = [];
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const s = this.slots[i];
      if (s && itemIdToWeapon(s.itemId)) hotbarWeapons.push(i);
    }
    if (hotbarWeapons.length === 0) return false;
    const curPos = hotbarWeapons.indexOf(this.selectedSlot);
    const nextSlot = hotbarWeapons[(curPos + 1) % hotbarWeapons.length];
    this.selectHotbarSlot(nextSlot);
    return true;
  }

  public repairWeapon(weaponId: string): boolean {
    const w = this.weaponsArsenal.find((item) => item.id === weaponId);
    if (!w) return false;
    if (w.repairsUsed >= w.maxRepairs) {
      this.audio.playTierDeny();
      this.showBanner(
        `${w.name} atingiu o limite máximo de ${w.maxRepairs} consertos! Desmonte por recursos no Arsenal (K).`,
      );
      return false;
    }
    if (w.durability >= w.maxDurability) {
      this.showBanner(`${w.name} já está com 100% de durabilidade.`);
      return false;
    }
    const cost = getWeaponRepairCost(w);
    const repairMult = this.getCrossBubbleBonuses().powerRepairDiscountMult;
    const reqTi = cost.titanium > 0 ? Math.max(1, Math.round(cost.titanium * repairMult)) : 0;
    const reqCr = cost.crystal > 0 ? Math.max(1, Math.round(cost.crystal * repairMult)) : 0;
    if (this.gameMode !== 'creative') {
      const hasTi = (this.inventory[cost.titaniumBlock] || 0) >= reqTi;
      const hasCr = (this.inventory[cost.crystalBlock] || 0) >= reqCr;
      if (!hasTi || !hasCr) {
        this.audio.playTierDeny();
        this.showBanner(
          `Recursos insuficientes para consertar ${w.name}: precisa ${reqTi} Titânio e ${reqCr} Cristal de Energia.`,
        );
        return false;
      }
      if (reqTi > 0) this.removeBlock(cost.titaniumBlock, reqTi);
      if (reqCr > 0) this.removeBlock(cost.crystalBlock, reqCr);
    }

    w.durability = w.maxDurability;
    w.repairsUsed = Math.min(w.maxRepairs, w.repairsUsed + 1);
    const remaining = w.maxRepairs - w.repairsUsed;
    this.audio.playCellReload();
    this.syncHeldToolVisuals();
    this.recordMissionProgress('repair_weapon', 1);
    this.saveFullAutoSave(true);
    this.showBanner(
      remaining > 0
        ? `${w.name} consertada (100%)! Restam ${remaining} de ${w.maxRepairs} consertos.`
        : `${w.name} consertada (100%)! ATENÇÃO: último conserto utilizado (0/${w.maxRepairs} restantes).`,
    );
    this.emitHud();
    return true;
  }

  public scrapWeapon(weaponId: string): boolean {
    const idx = this.weaponsArsenal.findIndex((item) => item.id === weaponId);
    if (idx === -1) return false;
    const w = this.weaponsArsenal[idx];
    const scrap = getWeaponScrapYield(w);
    this.weaponsArsenal.splice(idx, 1);
    this.removeItem(weaponToItemId(weaponId), 1);
    this.addBlock(BlockId.TITANIUM_ORE, scrap.titanium);
    this.addBlock(BlockId.ENERGY_CRYSTAL, scrap.crystal);
    this.credits += scrap.credits;

    if (this.equippedWeaponId === weaponId) {
      this.equippedWeaponId = this.weaponsArsenal[0]?.id ?? null;
    }
    this.audio.playBlockBreak(true);
    this.syncToolFromSelectedSlot();
    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    this.showBanner(
      `${w.name} desmontada! +${scrap.titanium} Titânio · +${scrap.crystal} Cristal · +${scrap.credits} CR`,
    );
    this.emitHud();
    return true;
  }

  public setActiveTool(mode: ActiveToolMode) {
    if (mode === 'miner') {
      const mtIdx = this.slots.findIndex((s, i) => i < HOTBAR_SIZE && s?.itemId === specialToItemId('multitool'));
      if (mtIdx !== -1) {
        this.selectHotbarSlot(mtIdx);
        this.showBanner(
          `${MINING_TIERS[this.miningTier].name} selecionada na Barra (Slot ${mtIdx + 1} · ${Math.round(this.miningCharge)}% célula)`,
        );
        return;
      }
      if (this.miningTier === 0) {
        this.activeTool = 'miner';
        this.syncHeldToolVisuals();
        this.showBanner(
          'Mãos (Coleta Manual) — colete 4 Basalto + 4 Regolito e fabrique a Multiferramenta Nv. 1 (C)',
        );
        this.emitHud();
        return;
      }
      this.audio.playTierDeny();
      this.showBanner('Multiferramenta está na Mochila! Abra o Inventário (I) e coloque-a na Barra Rápida (1–9).');
      this.emitHud();
      return;
    }

    // mode === 'weapon'
    const preferredIdx = this.equippedWeaponId
      ? this.slots.findIndex((s, i) => i < HOTBAR_SIZE && s?.itemId === weaponToItemId(this.equippedWeaponId!))
      : -1;
    const anyWeaponIdx =
      preferredIdx !== -1
        ? preferredIdx
        : this.slots.findIndex((s, i) => i < HOTBAR_SIZE && Boolean(s && itemIdToWeapon(s.itemId)));
    if (anyWeaponIdx !== -1) {
      this.selectHotbarSlot(anyWeaponIdx);
      const eqW = this.getSelectedHotbarWeapon();
      if (eqW) {
        this.showBanner(
          `${eqW.name} (Slot ${anyWeaponIdx + 1} · ${getWeaponDurabilityPct(eqW)}% · ${this.ammoCount} mun.)`,
        );
      }
      return;
    }
    this.audio.playTierDeny();
    this.showBanner(
      this.weaponsArsenal.length > 0
        ? 'Nenhuma arma na Barra Rápida! Coloque uma arma nos slots 1–9 pelo Inventário (I) ou Arsenal (K).'
        : 'Sem armas ainda! Explore cápsulas, masmorras e inimigos nos planetas para encontrar armas.',
    );
    this.emitHud();
  }

  public toggleActiveTool() {
    const mtIdx = this.slots.findIndex((s, i) => i < HOTBAR_SIZE && s?.itemId === specialToItemId('multitool'));
    const weaponHotbarSlots: number[] = [];
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const s = this.slots[i];
      if (s && itemIdToWeapon(s.itemId)) weaponHotbarSlots.push(i);
    }

    const holdingWeapon = Boolean(this.getSelectedHotbarWeapon());
    const holdingMt = this.isHoldingMultitool();

    if (holdingWeapon) {
      if (mtIdx !== -1) {
        this.setActiveTool('miner');
      } else if (weaponHotbarSlots.length > 1) {
        this.cycleEquippedWeapon();
      } else {
        this.setActiveTool('miner');
      }
      return;
    }

    if (holdingMt) {
      if (weaponHotbarSlots.length > 0) {
        this.setActiveTool('weapon');
      } else {
        this.setActiveTool('weapon');
      }
      return;
    }

    // Holding a block / consumable / empty slot: jump to Multitool first if on hotbar, else Weapon
    if (mtIdx !== -1) {
      this.setActiveTool('miner');
    } else if (weaponHotbarSlots.length > 0) {
      this.setActiveTool('weapon');
    } else {
      this.audio.playTierDeny();
      this.showBanner(
        this.miningTier === 0 && this.weaponsArsenal.length === 0
          ? 'Fabrique a Multiferramenta Nv. 1 (C) ou encontre armas nos planetas e coloque na Barra Rápida!'
          : 'Coloque a Multiferramenta ou uma Arma na Barra Rápida (slots 1–9 em I) para usar o atalho Tab!',
      );
      this.emitHud();
    }
  }

  public reloadMiningCell(preferredSlot?: number): boolean {
    if (this.phase !== 'playing') return false;
    if (this.miningCharge >= 95) {
      this.showBanner('Célula de energia do extrator já está carregada.');
      return false;
    }
    if (this.energyCellCount <= 0) {
      this.showBanner('Sem Células de Energia! Fabrique manualmente (C) ou encontre em localidades (M).');
      return false;
    }
    if (this.gameMode !== 'creative') {
      this.removeItem(specialToItemId('energy_cell'), 1, preferredSlot);
    }
    this.miningCharge = 100;
    this.audio.playCellReload();
    this.syncHeldToolVisuals();
    this.showBanner(`Célula de Energia trocada! Extrator em 100% (${this.energyCellCount} restante).`);
    this.emitHud();
    return true;
  }

  public fireWeapon(): boolean {
    if (this.phase !== 'playing' || this.inShip) return false;
    if (this.fireCooldown > 0) return false;

    const eqWeapon = this.getSelectedHotbarWeapon();
    if (!eqWeapon) {
      this.audio.playTierDeny();
      this.showBanner(
        this.weaponsArsenal.length > 0
          ? 'Selecione uma arma na Barra Rápida (1–9 ou Tab) para disparar!'
          : 'Sem arma equipada! Encontre armas em cápsulas, masmorras ou inimigos nos planetas.',
      );
      return false;
    }

    if (eqWeapon.durability <= 0) {
      this.audio.playTierDeny();
      const canRepair = eqWeapon.repairsUsed < eqWeapon.maxRepairs;
      this.showBanner(
        canRepair
          ? `${eqWeapon.name} QUEBRADA (0%)! Abra o Arsenal (K) para consertar (${eqWeapon.maxRepairs - eqWeapon.repairsUsed}/3 restantes).`
          : `${eqWeapon.name} ESGOTADA (3/3 consertos usados)! Troque ou desmonte no Arsenal (K).`,
      );
      this.fireCooldown = 0.35;
      return false;
    }

    if (this.gameMode !== 'creative' && this.ammoCount <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Sem munição! Fabrique Munição de Plasma manualmente (C) ou explore cápsulas.');
      return false;
    }

    const isCrit = Math.random() < eqWeapon.critChance;
    if (this.gameMode !== 'creative') {
      const skillSave = this.getActiveSkillBonuses().ammoSaveChance;
      const perkSave = eqWeapon.perkId === 'ammo_recycle' ? 0.4 : 0;
      const totalSave = Math.min(0.75, skillSave + perkSave);
      if (totalSave <= 0 || Math.random() >= totalSave) {
        this.removeItem(specialToItemId('ammo'), 1);
      }

      // Apply procedural wear per shot! (Federação Solar standing reduces wear up to -20%)
      const prevPct = getWeaponDurabilityPct(eqWeapon);
      const skipWear = eqWeapon.perkId === 'crit_no_wear' && isCrit;
      if (!skipWear) {
        const wearMult = this.getCrossBubbleBonuses().federacaoWearMult;
        eqWeapon.durability = Math.max(
          0,
          Math.round((eqWeapon.durability - eqWeapon.wearPerShot * wearMult) * 100) / 100,
        );
      }
      const nextPct = getWeaponDurabilityPct(eqWeapon);
      if (eqWeapon.durability <= 0) {
        this.syncHeldToolVisuals();
        const rem = eqWeapon.maxRepairs - eqWeapon.repairsUsed;
        this.showBanner(
          rem > 0
            ? `${eqWeapon.name} quebrou pelo desgaste! Abra o Arsenal (K) para consertar (${rem}/3 restantes).`
            : `${eqWeapon.name} quebrou definitivamente (3/3 consertos usados)! Equipe outra arma no Arsenal (K).`,
        );
      } else if (prevPct > 15 && nextPct <= 15) {
        this.showBanner(`Atenção: ${eqWeapon.name} com desgaste crítico (${nextPct}%)!`);
      }
    }

    this.fireCooldown = eqWeapon.fireCooldown;
    this.weaponRecoil =
      eqWeapon.archetype === 'shotgun' || eqWeapon.archetype === 'launcher'
        ? 0.22
        : eqWeapon.archetype === 'sniper'
          ? 0.19
          : 0.11;
    this.muzzleFlashTimer = 0.06;
    this.heldTools.muzzleFlash.visible = true;
    this.audio.playBlasterShot(eqWeapon.rarity === 'epic' || eqWeapon.rarity === 'legendary' || eqWeapon.archetype === 'sniper' ? 2 : this.weaponTier);
    this.shakeIntensity = Math.max(this.shakeIntensity, eqWeapon.archetype === 'shotgun' || eqWeapon.archetype === 'launcher' ? 0.07 : 0.035);

    this.camera.getWorldDirection(_vec3A);
    _right.crossVectors(_vec3A, _up).normalize();
    const spawnOrigin = this.camera.position
      .clone()
      .addScaledVector(_right, 0.24)
      .addScaledVector(_vec3A, 0.55);
    spawnOrigin.y -= 0.14;

    const calibrationMult = this.weaponTier >= 2 ? 1.2 : 1.0;
    const fedDmgMult = this.getCrossBubbleBonuses().federacaoDamageMult;
    const perPelletDamage = eqWeapon.damage * calibrationMult * fedDmgMult * (isCrit ? eqWeapon.critMult : 1.0);
    const boltRadius =
      eqWeapon.archetype === 'launcher'
        ? 0.2
        : eqWeapon.archetype === 'sniper'
          ? 0.13
          : eqWeapon.archetype === 'shotgun'
            ? 0.075
            : 0.095;

    for (let pIdx = 0; pIdx < eqWeapon.pellets; pIdx++) {
      const dir = _vec3A.clone();
      if (eqWeapon.spread > 0) {
        dir.x += (Math.random() - 0.5) * eqWeapon.spread * 2;
        dir.y += (Math.random() - 0.5) * eqWeapon.spread * 2;
        dir.z += (Math.random() - 0.5) * eqWeapon.spread * 2;
        dir.normalize();
      }
      const bolt = createPlasmaBolt(spawnOrigin, dir, this.weaponTier, false, {
        color: isCrit ? '#fef08a' : eqWeapon.boltColor,
        damage: perPelletDamage,
        speed: eqWeapon.projectileSpeed,
        radius: boltRadius,
        life: eqWeapon.archetype === 'sniper' ? 1.9 : eqWeapon.archetype === 'shotgun' ? 0.72 : 1.35,
        splashRadius: eqWeapon.splashRadius,
        element: eqWeapon.element,
        isCrit,
      });
      this.scene.add(bolt.mesh);
      this.projectiles.push(bolt);
    }

    this.emitHud();
    return true;
  }

  /** Ship-Mounted Twin Plasma Cannons (HV, SV, CV — Left-Click or Gamepad RT while piloting!) */
  public fireShipWeapons(): boolean {
    if (this.phase !== 'playing' || !this.inShip) return false;
    const pilotedRemote = this.pilotingRemoteShipId ? this.remoteShips.get(this.pilotingRemoteShipId) ?? null : null;
    if (!pilotedRemote && !this.activeShip) return false;
    if (this.shipWeaponCooldown > 0) return false;

    const shipClass = pilotedRemote ? pilotedRemote.info.shipClass : this.activeShip!.shipClass;
    const shipOrigin = pilotedRemote ? pilotedRemote.mesh.group.position : this.shipPos;
    this.shipWeaponCooldown = shipClass === 'large' ? 0.22 : 0.28;
    this.audio.playBlasterShot(2);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.045);

    this.camera.getWorldDirection(_vec3A);
    _right.crossVectors(_vec3A, _up).normalize();
    const wingSpread = shipClass === 'large' ? 2.4 : 1.35;

    for (const side of [-1, 1]) {
      const origin = shipOrigin
        .clone()
        .add(_vec3B.set(0, 1.0, 0))
        .addScaledVector(_right, side * wingSpread)
        .addScaledVector(_vec3A, 2.2);
      const bolt = createPlasmaBolt(origin, _vec3A, 2, true);
      this.scene.add(bolt.mesh);
      this.projectiles.push(bolt);
    }
    return true;
  }

  public drinkWater(preferredSlot?: number): boolean {
    if (this.phase !== 'playing') return false;
    if (this.waterCount <= 0) {
      this.showBanner('Sem Garrafa de Água! Minere Gelo de O₂ e fabrique manualmente (C).');
      return false;
    }
    if (this.gameMode !== 'creative') {
      this.removeItem(specialToItemId('water'), 1, preferredSlot);
    }
    this.thirst = Math.min(100, this.thirst + 42);
    this.oxygen = Math.min(this.getMaxOxygen(), this.oxygen + 12);
    this.audio.playDrink();
    this.showBanner('Hidratado! +42% Sede e +12 O₂.');
    this.emitHud();
    return true;
  }

  public collectWaterFromWorld(): boolean {
    if (this.phase !== 'playing' || this.playfield !== 'planet' || this.inShip) return false;
    if (this.waterCollectCooldown > 0) return false;
    const nearWater =
      this.inWater ||
      this.canCollectWater ||
      this.world.isNearWater(this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, 2.8);
    if (!nearWater) return false;

    const leftover = this.addItem(specialToItemId('water'), 1);
    if (leftover > 0) {
      this.showBanner('Inventário cheio! Libere um espaço para coletar Água.');
      return false;
    }
    this.waterCollectCooldown = 1.05;
    this.tutorialFlags.collectedWater = true;
    this.audio.playDrink();
    this.particles.burst(this.playerPos.x, this.playerPos.y + 0.65, this.playerPos.z, '#38bdf8', 8);
    this.recordMissionProgress('collect_water', 1);
    this.showBanner('+1 Garrafa de Água coletada na fonte natural!');
    this.emitHud();
    return true;
  }

  public eatFood(preferredSlot?: number): boolean {
    if (this.phase !== 'playing') return false;
    if (this.foodCount <= 0) {
      this.showBanner('Sem Ração Espacial! Colha Fungo Estelar e fabrique manualmente (C).');
      return false;
    }
    if (this.gameMode !== 'creative') {
      this.removeItem(specialToItemId('food'), 1, preferredSlot);
    }
    this.hunger = Math.min(100, this.hunger + 45);
    this.health = Math.min(this.getMaxHealth(), this.health + 12);
    this.audio.playEat();
    this.showBanner('Alimentado! +45% Fome e +12% Vida.');
    this.emitHud();
    return true;
  }

  /** Use a portable O₂ Tank consumable (KeyZ / HUD button / Hotbar) to refill suit oxygen to 100% */
  public useO2Tank(preferredSlot?: number): boolean {
    if (this.phase !== 'playing') return false;
    if (this.o2TankCount <= 0 && this.gameMode !== 'creative') {
      this.audio.playTierDeny();
      this.showBanner('Sem Tanque de O₂ Portátil! Fabrique manualmente com Gelo de O₂ (C) ou cultive Algas de O₂.');
      return false;
    }
    const maxO2 = this.getMaxOxygen();
    if (this.oxygen >= maxO2 - 1 && this.gameMode !== 'creative') {
      this.showBanner('Seu oxigênio já está em 100%.');
      return false;
    }
    if (this.gameMode !== 'creative') {
      this.removeItem(specialToItemId('o2_tank'), 1, preferredSlot);
    }
    this.oxygen = maxO2;
    this.audio.playCellReload();
    this.showBanner(`Tanque de O₂ usado! Oxigênio restaurado para 100% (${this.o2TankCount} restante).`);
    this.emitHud();
    return true;
  }

  public collectNearestPoi(): boolean {
    if (this.phase !== 'playing' || this.inShip || !this.nearLootPoi) return false;
    const poiList = getPlanetPoisAround(this.planetId, this.playerPos.x, this.playerPos.z);
    const poiDef = poiList.find((p) => p.id === this.nearLootPoi?.id);
    const beacon = this.poiBeacons.find((b) => b.id === this.nearLootPoi?.id);
    if (!poiDef || !beacon || beacon.looted) return false;

    beacon.looted = true;
    beacon.lid.rotation.x = -1.15;
    beacon.beaconBeam.visible = false;
    beacon.coreMat.emissiveIntensity = 0.25;
    this.lootedPoiIds.add(poiDef.id);
    this.saveExplorationPersistence();

    const rewardSummary: string[] = [];
    if (poiDef.rewards.water) {
      const n = this.scaleLootCount(poiDef.rewards.water);
      this.addItem(specialToItemId('water'), n);
      rewardSummary.push(`+${n} Água`);
    }
    if (poiDef.rewards.food) {
      const n = this.scaleLootCount(poiDef.rewards.food);
      this.addItem(specialToItemId('food'), n);
      rewardSummary.push(`+${n} Ração`);
    }
    if (poiDef.rewards.ammo) {
      const n = this.scaleLootCount(poiDef.rewards.ammo);
      this.addItem(specialToItemId('ammo'), n);
      rewardSummary.push(`+${n} Munição`);
    }
    if (poiDef.rewards.energyCells) {
      const n = this.scaleLootCount(poiDef.rewards.energyCells);
      this.addItem(specialToItemId('energy_cell'), n);
      rewardSummary.push(`+${n} Célula`);
    }
    if (poiDef.rewards.orbitalFuelCells) {
      const n = this.scaleLootCount(poiDef.rewards.orbitalFuelCells);
      this.addItem(specialToItemId('orbital_fuel'), n);
      rewardSummary.push(`+${n} Comb. Orbital`);
    }
    if (poiDef.rewards.jumpFuelCells) {
      const n = this.scaleLootCount(poiDef.rewards.jumpFuelCells);
      this.addItem(specialToItemId('jump_fuel'), n);
      rewardSummary.push(`+${n} Comb. Salto`);
    }
    if (poiDef.rewards.blocks) {
      for (const b of poiDef.rewards.blocks) {
        const n = this.scaleLootCount(b.count);
        this.addBlock(b.block, n);
        rewardSummary.push(`+${n} ${BLOCK_DEFS[b.block]?.shortName || 'Item'}`);
      }
    }

    // Every loot crate drops Angelita items, Galactic Credits, and a unique procedural planet weapon!
    const angelitaGain = this.scaleLootCount(poiDef.guarded ? 5 : 3);
    const creditGain = this.scaleLootCount(poiDef.guarded ? 45 : 25);
    this.addItem(specialToItemId('angelita'), angelitaGain);
    this.credits += creditGain;
    rewardSummary.push(`+${angelitaGain} Angelitas`, `+${creditGain} CR`);
    const droppedWeapon = this.grantProceduralWeapon('poi', poiDef.guarded ? 0.12 : 0);
    if (droppedWeapon) {
      rewardSummary.push(`Arma: ${droppedWeapon.name} [${WEAPON_RARITY_META[droppedWeapon.rarity].label}]`);
    }
    if (Math.random() < 0.45) {
      const armorDef = pickLootArmorDef('poi', poiDef.guarded ? 2 : 1);
      if (this.addItem(armorToItemId(armorDef.id), 1) === 0) {
        rewardSummary.push(`Armadura: ${armorDef.shortName}`);
      }
    }
    // Exploration POIs also supply portable O2 tanks or crop seeds for planetary farming!
    const seedRoll = Math.random();
    if (seedRoll < 0.35) {
      this.addItem(specialToItemId('seed_fruta'), 1);
      rewardSummary.push('+1 Sem. Fruta Solar');
    } else if (seedRoll < 0.65) {
      this.addItem(specialToItemId('seed_alga'), 1);
      rewardSummary.push('+1 Sem. Alga O₂');
    } else if (seedRoll < 0.85) {
      this.addItem(specialToItemId('o2_tank'), 1);
      rewardSummary.push('+1 Tanque O₂');
    } else {
      this.addItem(specialToItemId('seed_angelita'), 1);
      rewardSummary.push('+1 Sem. Flor Angelita');
    }
    this.saveProgressionPersistence();

    this.particles.burst(beacon.worldPos.x, beacon.worldPos.y + 0.8, beacon.worldPos.z, poiDef.accentColor, 26);
    this.particles.burst(beacon.worldPos.x, beacon.worldPos.y + 1.2, beacon.worldPos.z, '#e879f9', 18);
    this.audio.playLootOpen();
    this.nearLootPoi = null;
    this.recordMissionProgress('loot_poi', 1);
    this.saveFullAutoSave(true);
    this.showBanner(`${poiDef.name} saqueada! ${rewardSummary.join(' · ')}`);
    this.emitHud();
    return true;
  }

  public collectNearestDungeonVault(): boolean {
    if (this.phase !== 'playing' || this.inShip || !this.nearDungeonVault) return false;
    const vis = this.dungeonVisuals.find((v) => v.id === this.nearDungeonVault?.id);
    if (!vis || this.clearedDungeonIds.has(vis.id)) return false;

    const alive = this.drones.filter((d) => d.dungeonId === vis.id).length;
    if (!this.spawnedDungeonGuards.has(vis.id) || alive > 0) {
      this.audio.playTierDeny();
      this.showBanner(
        `Cofre selado! Derrote os ${Math.max(1, alive)} guardião(ões) restantes de "${vis.def.name}".`,
      );
      return false;
    }

    this.clearedDungeonIds.add(vis.id);
    vis.setVaultState(false, true);
    this.saveExplorationPersistence();

    const rew = vis.def.rewards;
    const rewardSummary: string[] = [];
    if (rew.angelitas > 0) {
      const n = this.scaleLootCount(rew.angelitas);
      this.addItem(specialToItemId('angelita'), n);
      rewardSummary.push(`+${n} Angelitas`);
    }
    if (rew.credits > 0) {
      const n = this.scaleLootCount(rew.credits);
      this.credits += n;
      rewardSummary.push(`+${n} CR`);
    }
    if (rew.water) {
      const n = this.scaleLootCount(rew.water);
      this.addItem(specialToItemId('water'), n);
      rewardSummary.push(`+${n} Água`);
    }
    if (rew.food) {
      const n = this.scaleLootCount(rew.food);
      this.addItem(specialToItemId('food'), n);
      rewardSummary.push(`+${n} Ração`);
    }
    if (rew.ammo) {
      const n = this.scaleLootCount(rew.ammo);
      this.addItem(specialToItemId('ammo'), n);
      rewardSummary.push(`+${n} Munição`);
    }
    if (rew.energyCells) {
      const n = this.scaleLootCount(rew.energyCells);
      this.addItem(specialToItemId('energy_cell'), n);
      rewardSummary.push(`+${n} Célula`);
    }
    if (rew.orbitalFuelCells) {
      const n = this.scaleLootCount(rew.orbitalFuelCells);
      this.addItem(specialToItemId('orbital_fuel'), n);
      rewardSummary.push(`+${n} Comb. Orbital`);
    }
    if (rew.jumpFuelCells) {
      const n = this.scaleLootCount(rew.jumpFuelCells);
      this.addItem(specialToItemId('jump_fuel'), n);
      rewardSummary.push(`+${n} Comb. Salto`);
    }
    if (rew.blocks) {
      for (const b of rew.blocks) {
        const n = this.scaleLootCount(b.count);
        this.addBlock(b.block, n);
        rewardSummary.push(`+${n} ${BLOCK_DEFS[b.block]?.shortName || 'Item'}`);
      }
    }

    const dungeonWeapon = this.grantProceduralWeapon('dungeon', (vis.def.tier - 1) * 0.12);
    if (dungeonWeapon) {
      rewardSummary.push(`Arma: ${dungeonWeapon.name} [${WEAPON_RARITY_META[dungeonWeapon.rarity].label}]`);
    }
    const dungeonArmor = pickLootArmorDef('dungeon', vis.def.tier);
    if (this.addItem(armorToItemId(dungeonArmor.id), 1) === 0) {
      rewardSummary.push(`Armadura: ${dungeonArmor.name}`);
    }

    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);

    this.particles.burst(vis.vaultWorldPos.x, vis.vaultWorldPos.y + 0.6, vis.vaultWorldPos.z, '#facc15', 32);
    this.particles.burst(vis.vaultWorldPos.x, vis.vaultWorldPos.y + 1.0, vis.vaultWorldPos.z, '#c084fc', 24);
    this.particles.burst(vis.vaultWorldPos.x, vis.vaultWorldPos.y + 0.8, vis.vaultWorldPos.z, '#34d399', 20);
    this.audio.playDungeonUnlock();
    this.nearDungeonVault = null;
    this.recordMissionProgress('clear_dungeon', 1);
    this.showBanner(`Masmorra "${vis.def.name}" concluída! ${rewardSummary.join(' · ')}`);
    this.emitHud();
    return true;
  }

  public getCurrentStarSystemConfig() {
    const pCfg = PLANETS[this.planetId] ?? PLANETS.kepler;
    return STAR_SYSTEMS[pCfg.systemId] ?? STAR_SYSTEMS.kepler_sys;
  }

  private isStarterPlanet(): boolean {
    return this.planetId === 'kepler';
  }

  private pickSurfaceUnitFaction(): FactionId {
    const sys = this.getCurrentStarSystemConfig();
    // STRICT RULE: Pirates NEVER spawn on the starter planet (Akua-442 / kepler)
    if (this.isStarterPlanet()) {
      if (Math.random() < 0.72) return sys.controllingFaction;
      return HUMAN_FACTION_IDS[Math.floor(Math.random() * HUMAN_FACTION_IDS.length)];
    }
    const r = Math.random();
    if (r < 0.48) return 'piratas';
    if (r < 0.84) return sys.controllingFaction;
    return HUMAN_FACTION_IDS[Math.floor(Math.random() * HUMAN_FACTION_IDS.length)];
  }

  private adjustFactionStanding(factionId: FactionId, delta: number, silent = false): number {
    // Space Pirates are enemies of everyone and can NEVER be befriended
    if (factionId === 'piratas' || delta === 0) return 0;
    const prev = this.factionStandings[factionId] ?? 0;
    const next = clampStanding(prev + delta);
    this.factionStandings[factionId] = next;
    const prevTier = getStandingTier(prev);
    const nextTier = getStandingTier(next);
    if (!silent && prevTier.id !== nextTier.id) {
      const f = ALL_FACTIONS[factionId];
      this.showBanner(
        `Diplomacia com ${f.name}: agora ${nextTier.label} (${next >= 0 ? '+' : ''}${next} pts)!`,
      );
    }
    return next - prev;
  }

  private recordMissionProgress(
    kind: MissionObjectiveKind,
    amount = 1,
    meta?: { blockId?: number; factionId?: FactionId },
  ) {
    if (amount <= 0 || this.activeMissions.length === 0) return;
    let changed = false;
    let justCompletedTitle: string | null = null;
    for (const m of this.activeMissions) {
      if (m.progress >= m.targetCount) continue;
      const tpl = MISSION_TEMPLATE_BY_ID[m.templateId];
      if (!tpl || tpl.objectiveKind !== kind) continue;
      if (tpl.targetBlockId !== undefined && meta?.blockId !== tpl.targetBlockId) continue;
      if (tpl.targetFactionId !== undefined && meta?.factionId !== tpl.targetFactionId) continue;
      const prev = m.progress;
      m.progress = Math.min(m.targetCount, m.progress + amount);
      if (m.progress !== prev) {
        changed = true;
        if (m.progress >= m.targetCount) {
          justCompletedTitle = tpl.title;
        }
      }
    }
    if (changed && justCompletedTitle) {
      this.audio.playCraft();
      this.showBanner(`Missão pronta: "${justCompletedTitle}" — resgate sua recompensa em Facções (J)!`);
    }
  }

  public acceptMission(templateId: string): boolean {
    const tpl = MISSION_TEMPLATE_BY_ID[templateId];
    if (!tpl) return false;
    if (this.activeMissions.length >= MAX_ACTIVE_MISSIONS) {
      this.audio.playTierDeny();
      this.showBanner(`Limite de ${MAX_ACTIVE_MISSIONS} missões ativas atingido! Conclua ou abandone uma missão.`);
      return false;
    }
    if (this.activeMissions.some((m) => m.templateId === templateId)) {
      this.showBanner('Essa missão já está ativa no seu diário!');
      return false;
    }
    this.activeMissions.push({
      instanceId: `${tpl.id}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      templateId: tpl.id,
      factionId: tpl.factionId,
      progress: 0,
      targetCount: tpl.targetCount,
      acceptedAt: Date.now(),
    });
    this.tutorialFlags.acceptedFactionMission = true;
    this.audio.playCraft();
    this.saveFullAutoSave(true);
    this.showBanner(`Missão aceita (${ALL_FACTIONS[tpl.factionId].shortName}): "${tpl.title}"!`);
    this.emitHud();
    return true;
  }

  public abandonMission(instanceId: string): boolean {
    const idx = this.activeMissions.findIndex((m) => m.instanceId === instanceId);
    if (idx < 0) return false;
    const removed = this.activeMissions.splice(idx, 1)[0];
    const tpl = MISSION_TEMPLATE_BY_ID[removed.templateId];
    this.saveFullAutoSave(true);
    this.showBanner(`Missão abandonada: "${tpl?.title ?? removed.templateId}".`);
    this.emitHud();
    return true;
  }

  public claimMission(instanceId: string): boolean {
    const idx = this.activeMissions.findIndex((m) => m.instanceId === instanceId);
    if (idx < 0) return false;
    const m = this.activeMissions[idx];
    const tpl = MISSION_TEMPLATE_BY_ID[m.templateId];
    if (!tpl || m.progress < m.targetCount) return false;

    this.activeMissions.splice(idx, 1);
    this.completedMissionsCount += 1;
    this.credits += tpl.rewardCredits;
    if (tpl.rewardAngelitas > 0) {
      this.addItem(specialToItemId('angelita'), tpl.rewardAngelitas);
    }
    if (tpl.rewardItemBlockId && tpl.rewardItemQty) {
      this.addBlock(tpl.rewardItemBlockId as BlockIdValue, tpl.rewardItemQty);
    }
    this.adjustFactionStanding(tpl.factionId, tpl.rewardStanding, true);
    const fName = ALL_FACTIONS[tpl.factionId].shortName;
    const newStanding = this.factionStandings[tpl.factionId];
    this.audio.playShipComplete();
    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    this.showBanner(
      `Missão "${tpl.title}" concluída! +${tpl.rewardStanding} rep. ${fName} (${newStanding >= 0 ? '+' : ''}${newStanding}) · +${tpl.rewardCredits} CR · +${tpl.rewardAngelitas} Angelitas!`,
    );
    this.emitHud();
    return true;
  }

  public buyCommodity(commodityId: string, qty = 1): boolean {
    const def = COMMODITY_BY_ID[commodityId];
    if (!def || qty <= 0) return false;
    const sys = this.getCurrentStarSystemConfig();
    const standing = this.factionStandings[sys.controllingFaction] ?? 0;
    const quote = getSystemMarketQuotes(sys.index, sys.id, standing).find((q) => q.commodity.id === commodityId);
    if (!quote || !quote.isProducedHere || quote.availableStock <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Esta mercadoria não é produzida em excedente neste sistema estelar.');
      return false;
    }
    const count = Math.max(1, Math.min(qty, quote.availableStock));
    const totalCost = quote.buyPrice * count;
    if (this.gameMode !== 'creative' && this.credits < totalCost) {
      this.audio.playTierDeny();
      this.showBanner(`Créditos insuficientes! Precisa ${totalCost} CR para comprar ${count}× ${def.name}.`);
      return false;
    }
    if (this.gameMode !== 'creative') {
      this.credits -= totalCost;
    }
    const existing = this.tradeCargo[commodityId];
    if (existing && existing.qty > 0) {
      const newQty = existing.qty + count;
      const weightedAvg = Math.round((existing.avgCost * existing.qty + quote.buyPrice * count) / newQty);
      this.tradeCargo[commodityId] = { qty: newQty, avgCost: weightedAvg };
    } else {
      this.tradeCargo[commodityId] = { qty: count, avgCost: quote.buyPrice };
    }
    this.tutorialFlags.tradedCommodity = true;
    this.recordMissionProgress('trade_buy', count);
    this.audio.playCraft();
    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    const destEcon = STAR_ECONOMIES[def.demandedBy];
    this.showBanner(
      `Comprado ${count}× ${def.name} por ${totalCost} CR! Venda com alto lucro em estrela de ${destEcon.name}.`,
    );
    this.emitHud();
    return true;
  }

  public sellCommodity(commodityId: string, qty = 1): boolean {
    const def = COMMODITY_BY_ID[commodityId];
    const entry = this.tradeCargo[commodityId];
    if (!def || !entry || entry.qty <= 0 || qty <= 0) return false;

    const count = Math.max(1, Math.min(qty, entry.qty));
    const sys = this.getCurrentStarSystemConfig();
    const standing = this.factionStandings[sys.controllingFaction] ?? 0;
    const quote = getSystemMarketQuotes(sys.index, sys.id, standing).find((q) => q.commodity.id === commodityId);
    const unitSell = quote ? quote.sellPrice : Math.round(def.basePrice * 0.85);
    const totalRevenue = unitSell * count;
    const profit = (unitSell - entry.avgCost) * count;

    this.credits += totalRevenue;
    const remaining = entry.qty - count;
    if (remaining <= 0) {
      delete this.tradeCargo[commodityId];
    } else {
      this.tradeCargo[commodityId] = { qty: remaining, avgCost: entry.avgCost };
    }

    this.recordMissionProgress('trade_credits_earned', totalRevenue);
    if (profit > 0) {
      this.recordMissionProgress('trade_sell_profit', count);
    }
    this.audio.playCraft();
    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
    const profitTxt = profit >= 0 ? `lucro de +${profit} CR` : `prejuízo de ${profit} CR`;
    this.showBanner(
      `Vendido ${count}× ${def.name} por ${totalRevenue} CR (${profitTxt}) em ${sys.name}!`,
    );
    this.emitHud();
    return true;
  }

  public collectNearestOrbitalSite(): boolean {
    if (this.phase !== 'playing' || this.playfield !== 'orbit' || !this.nearOrbitalSite) return false;
    const site = this.orbitalSiteVisuals.find((s) => s.id === this.nearOrbitalSite?.id);
    if (!site || this.exploredOrbitalSiteIds.has(site.id)) return false;

    const alive = this.drones.filter((d) => d.orbitalSiteId === site.id).length;
    if (site.def.guardians.length > 0 && (!this.spawnedOrbitalSiteGuards.has(site.id) || alive > 0)) {
      this.audio.playTierDeny();
      this.showBanner(
        `Local orbital sob guarda! Derrote os ${Math.max(1, alive)} corsário(s) perto de "${site.def.name}".`,
      );
      return false;
    }

    this.exploredOrbitalSiteIds.add(site.id);
    this.recordMissionProgress('explore_orbital', 1);
    site.setSiteState(false, true);
    this.saveExplorationPersistence();

    const rew = site.def.rewards;
    const rewardSummary: string[] = [];
    if (rew.angelitas > 0) {
      const n = this.scaleLootCount(rew.angelitas);
      this.addItem(specialToItemId('angelita'), n);
      rewardSummary.push(`+${n} Angelitas`);
    }
    if (rew.credits > 0) {
      const n = this.scaleLootCount(rew.credits);
      this.credits += n;
      rewardSummary.push(`+${n} CR`);
    }
    if (rew.water) {
      const n = this.scaleLootCount(rew.water);
      this.addItem(specialToItemId('water'), n);
      rewardSummary.push(`+${n} Água`);
    }
    if (rew.food) {
      const n = this.scaleLootCount(rew.food);
      this.addItem(specialToItemId('food'), n);
      rewardSummary.push(`+${n} Ração`);
    }
    if (rew.ammo) {
      const n = this.scaleLootCount(rew.ammo);
      this.addItem(specialToItemId('ammo'), n);
      rewardSummary.push(`+${n} Munição`);
    }
    if (rew.energyCells) {
      const n = this.scaleLootCount(rew.energyCells);
      this.addItem(specialToItemId('energy_cell'), n);
      rewardSummary.push(`+${n} Célula`);
    }
    if (rew.orbitalFuelCells) {
      const n = this.scaleLootCount(rew.orbitalFuelCells);
      this.addItem(specialToItemId('orbital_fuel'), n);
      rewardSummary.push(`+${n} Comb. Orbital`);
    }
    if (rew.jumpFuelCells) {
      const n = this.scaleLootCount(rew.jumpFuelCells);
      this.addItem(specialToItemId('jump_fuel'), n);
      rewardSummary.push(`+${n} Comb. Salto`);
    }
    if (rew.blocks) {
      for (const b of rew.blocks) {
        const n = this.scaleLootCount(b.count);
        this.addBlock(b.block, n);
        rewardSummary.push(`+${n} ${BLOCK_DEFS[b.block]?.shortName || 'Item'}`);
      }
    }

    const orbitalWeapon = this.grantProceduralWeapon('orbital', site.def.kind === 'monolith' ? 0.2 : 0.05);
    if (orbitalWeapon) {
      rewardSummary.push(`Arma: ${orbitalWeapon.name} [${WEAPON_RARITY_META[orbitalWeapon.rarity].label}]`);
    }

    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);

    this.particles.burst(site.worldPos.x, site.worldPos.y + 2, site.worldPos.z, site.def.accentColor, 34);
    this.particles.burst(site.worldPos.x, site.worldPos.y + 4, site.worldPos.z, '#facc15', 22);
    this.audio.playDungeonUnlock();
    this.nearOrbitalSite = null;
    this.showBanner(`Local Orbital explorado: "${site.def.name}"! ${rewardSummary.join(' · ')}`);
    this.emitHud();
    return true;
  }

  public addMarker(label: string, x: number, z: number, color: string, icon: MarkerIconType): MapMarker {
    const marker: MapMarker = {
      id: `mk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      planetId: this.planetId,
      label: label.trim().slice(0, 24) || 'Marcador',
      x: Math.round(x),
      z: Math.round(z),
      color,
      icon,
    };
    this.markers = [...this.markers, marker];
    this.trackedMarkerId = marker.id;
    this.saveExplorationPersistence();
    this.showBanner(`Marcador "${marker.label}" criado em (${marker.x}, ${marker.z}).`);
    this.emitHud();
    return marker;
  }

  public removeMarker(id: string) {
    this.markers = this.markers.filter((m) => m.id !== id);
    if (this.trackedMarkerId === id) this.trackedMarkerId = null;
    this.saveExplorationPersistence();
    this.emitHud();
  }

  public setTrackedMarker(id: string | null) {
    this.trackedMarkerId = id;
    this.emitHud();
  }

  public sampleTerrainHeight(wx: number, wz: number): number {
    return this.world.getTerrainHeight(wx, wz);
  }

  public sampleBiomeSurfaceTint(wx: number, wz: number): [number, number, number] {
    return this.world.getBiomeSurfaceTint(wx, wz);
  }

  public selectHotbarSlot(index: number) {
    if (index >= 0 && index < HOTBAR_SIZE) {
      this.selectedSlot = index;
      this.syncToolFromSelectedSlot();
      this.emitHud();
    }
  }

  public assignHotbarBlock(blockId: BlockIdValue) {
    const targetItem = blockToItemId(blockId);
    if (this.gameMode === 'creative') {
      const existingHotbar = this.slots.findIndex((s, i) => i < HOTBAR_SIZE && s?.itemId === targetItem);
      if (existingHotbar !== -1) {
        this.selectedSlot = existingHotbar;
      } else {
        this.slots[this.selectedSlot] = { itemId: targetItem, count: 64 };
        this.syncDerivedCountsFromSlots();
      }
      this.syncToolFromSelectedSlot();
      this.emitHud();
      return;
    }

    const existingHotbar = this.slots.findIndex((s, i) => i < HOTBAR_SIZE && s?.itemId === targetItem);
    if (existingHotbar !== -1) {
      this.selectedSlot = existingHotbar;
      this.syncToolFromSelectedSlot();
      this.emitHud();
      return;
    }
    const existingBag = this.slots.findIndex((s, i) => i >= HOTBAR_SIZE && s?.itemId === targetItem);
    if (existingBag !== -1) {
      const tmp = this.slots[this.selectedSlot];
      this.slots[this.selectedSlot] = this.slots[existingBag];
      this.slots[existingBag] = tmp;
      this.syncDerivedCountsFromSlots();
      this.syncToolFromSelectedSlot();
      this.emitHud();
    }
  }

  public craftRecipe(recipeId: string): boolean {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;

    // Enforce Angelita Tech unlock for advanced technologies!
    if (!isRecipeTechUnlocked(recipe.id, Array.from(this.unlockedTechs), this.gameMode)) {
      const reqTech = getTechForRecipe(recipe.id);
      this.audio.playTierDeny();
      this.showBanner(
        reqTech
          ? `Tecnologia bloqueada! Desbloqueie "${reqTech.name}" (${reqTech.angelitaCost} Angelitas) em Leveis e Tecnologias (L).`
          : 'Tecnologia bloqueada! Pesquise-a com Angelitas em Leveis e Tecnologias (L).',
      );
      return false;
    }

    // Enforce Workbench requirement for all non-essential recipes!
    if (recipe.requiresBench && this.gameMode !== 'creative' && !this.isNearCraftingBench()) {
      this.audio.playTierDeny();
      this.showBanner(
        'Este item exige uma Bancada de Fabricação! Fabrique a Bancada manualmente (4 Basalto + 4 Regolito) e posicione-a.',
      );
      return false;
    }

    if (recipe.outputUpgrade) {
      const { type, targetTier } = recipe.outputUpgrade;
      const current =
        type === 'mining' ? this.miningTier : type === 'weapon' ? this.weaponTier : this.o2TankTier;
      if (current >= targetTier) {
        this.showBanner('Melhoria já instalada.');
        return false;
      }
      if (targetTier > current + 1) {
        this.showBanner(`Instale primeiro o Nível ${current + 1} desta melhoria.`);
        return false;
      }
    }

    if (this.gameMode !== 'creative') {
      for (const ing of recipe.ingredients) {
        if ((this.inventory[ing.block] || 0) < ing.count) return false;
      }
      // Verify output fits in inventory slots (after removing ingredients)
      const outputItem: InventoryItemId | null = recipe.outputBlock
        ? blockToItemId(recipe.outputBlock)
        : recipe.outputConsumable
          ? specialToItemId(recipe.outputConsumable)
          : recipe.outputArmor
            ? armorToItemId(recipe.outputArmor)
            : null;
      if (outputItem) {
        const testSlots = cloneSlots(this.slots);
        for (const ing of recipe.ingredients) {
          removeItemFromSlots(testSlots, blockToItemId(ing.block), ing.count);
        }
        if (addItemToPlayerInventory(testSlots, outputItem, recipe.outputCount) > 0) {
          this.audio.playTierDeny();
          this.showBanner('Inventário cheio! Libere um slot ou guarde itens em um Baú.');
          return false;
        }
      }
      for (const ing of recipe.ingredients) {
        this.removeBlock(ing.block, ing.count);
      }
    }

    if (recipe.outputArmor) {
      const aDef = ARMOR_DEFS[recipe.outputArmor];
      if (aDef) {
        // Auto-equip immediately if that armor slot is empty, otherwise put in inventory!
        if (!this.armorLoadout[aDef.slot]) {
          this.armorLoadout[aDef.slot] = createArmorPiece(aDef.id);
          const maxHp = this.getMaxHealth();
          const maxO2 = this.getMaxOxygen();
          this.health = Math.min(maxHp, this.health + aDef.bonusHealth);
          this.oxygen = Math.min(maxO2, this.oxygen + aDef.bonusOxygen);
          const bonuses = this.getArmorBonuses();
          this.audio.playShipComplete();
          this.showBanner(
            `Armadura fabricada e equipada: ${aDef.name} · Defesa Total: ${bonuses.defensePct}%!`,
          );
        } else {
          this.addItem(armorToItemId(aDef.id), 1);
          this.audio.playCraft();
          this.showBanner(
            `Fabricado: ${aDef.name} (guardado no Inventário I — clique para equipar no slot ${ARMOR_SLOT_LABELS[aDef.slot]}).`,
          );
        }
      }
    } else if (recipe.outputUpgrade) {
      const { type, targetTier } = recipe.outputUpgrade;
      if (type === 'mining') {
        this.miningTier = targetTier;
        this.miningCharge = 100;
        const mtItem = specialToItemId('multitool');
        if (countItemInSlots(this.slots, mtItem) === 0) {
          this.addItem(mtItem, 1);
        }
        const mtOnHotbar = this.slots.findIndex((s, i) => i < HOTBAR_SIZE && s?.itemId === mtItem);
        if (mtOnHotbar !== -1) {
          this.selectedSlot = mtOnHotbar;
        }
        this.syncToolFromSelectedSlot();
        this.audio.playShipComplete();
        this.showBanner(
          targetTier === 1
            ? mtOnHotbar !== -1
              ? `Multiferramenta Nv. 1 fabricada e colocada na Barra Rápida! Selecione o slot dela (ou Tab) para minerar.`
              : `Multiferramenta Nv. 1 fabricada e guardada no Inventário (I)! Coloque-a na Barra Rápida (1–9) para minerar.`
            : `Melhorado: ${MINING_TIERS[targetTier].name}! ${MINING_TIERS[targetTier].unlocks}.`,
        );
      } else if (type === 'weapon') {
        this.weaponTier = targetTier;
        this.addItem(specialToItemId('ammo'), 12);
        this.syncHeldToolVisuals();
        this.audio.playShipComplete();
        this.showBanner(`Melhorado: ${WEAPON_TIERS[targetTier].name} (+12 munições)!`);
      } else if (type === 'o2_tank') {
        this.o2TankTier = targetTier;
        this.oxygen = this.getMaxOxygen();
        this.audio.playShipComplete();
        this.showBanner(`Equipado: ${O2_TANK_TIERS[targetTier].name} (${this.oxygen} O₂ máx.)!`);
      }
    } else if (recipe.outputConsumable === 'water') {
      this.addItem(specialToItemId('water'), recipe.outputCount);
      this.audio.playCraft();
      this.showBanner(`Fabricado: +${recipe.outputCount} Garrafa de Água (tecla Q ou barra).`);
    } else if (recipe.outputConsumable === 'food') {
      this.addItem(specialToItemId('food'), recipe.outputCount);
      this.audio.playCraft();
      this.showBanner(`Fabricado: +${recipe.outputCount} Ração Espacial (tecla V ou barra).`);
    } else if (recipe.outputConsumable === 'ammo') {
      this.addItem(specialToItemId('ammo'), recipe.outputCount);
      this.audio.playCraft();
      this.showBanner(`Fabricado: +${recipe.outputCount} Munição de Plasma.`);
    } else if (recipe.outputConsumable === 'energy_cell') {
      this.addItem(specialToItemId('energy_cell'), recipe.outputCount);
      this.audio.playCraft();
      this.showBanner(`Fabricado: +${recipe.outputCount} Célula de Energia (tecla R ou barra).`);
    } else if (recipe.outputConsumable === 'orbital_fuel') {
      this.addItem(specialToItemId('orbital_fuel'), recipe.outputCount);
      this.audio.playCraft();
      this.showBanner(`Fabricado: +${recipe.outputCount} Combustível Orbital (abasteça em B).`);
    } else if (recipe.outputConsumable === 'jump_fuel') {
      this.addItem(specialToItemId('jump_fuel'), recipe.outputCount);
      this.audio.playCraft();
      this.showBanner(`Fabricado: +${recipe.outputCount} Combustível de Salto (abasteça em B).`);
    } else if (recipe.outputConsumable === 'o2_tank') {
      this.addItem(specialToItemId('o2_tank'), recipe.outputCount);
      this.audio.playCraft();
      this.showBanner(`Fabricado: +${recipe.outputCount} Tanque de O₂ Portátil (tecla Z ou barra).`);
    } else if (recipe.outputConsumable && isSeedSpecialId(recipe.outputConsumable)) {
      this.addItem(specialToItemId(recipe.outputConsumable), recipe.outputCount);
      const specMeta = SPECIAL_ITEM_DEFS[recipe.outputConsumable];
      this.audio.playCraft();
      this.showBanner(`Fabricado: +${recipe.outputCount} ${specMeta.name} (plante em Terra Arada, Regolito ou Hidroponia!).`);
    } else if (recipe.outputConsumable) {
      this.addItem(specialToItemId(recipe.outputConsumable), recipe.outputCount);
      const specMeta = SPECIAL_ITEM_DEFS[recipe.outputConsumable];
      this.audio.playCraft();
      this.showBanner(
        recipe.outputConsumable === 'farm_hoe'
          ? 'Enxada de Titânio criada! Botão Direito sobre Regolito para arar a terra (+40% crescimento).'
          : recipe.outputConsumable === 'watering_can'
            ? 'Regador Agrícola criado! Rega 3×3 sem gastar garrafas e recarrega de graça em qualquer lago.'
            : `Fabricado: +${recipe.outputCount} ${specMeta?.name || recipe.name}!`,
      );
    } else if (recipe.outputBlock) {
      this.addBlock(recipe.outputBlock, recipe.outputCount);
      this.audio.playCraft();
      this.showBanner(
        recipe.outputBlock === BlockId.CRAFTING_BENCH
          ? 'Bancada de Fabricação criada! Posicione no chão e pressione E / Botão Direito nela.'
          : recipe.outputBlock === BlockId.STORAGE_CRATE
            ? 'Baú de Armazenamento criado! Posicione na base para guardar itens e Angelitas.'
            : recipe.outputBlock === BlockId.SHIPPING_BIN
              ? 'Caixa de Expedição criada! Posicione na fazenda e pressione E para vender sua produção.'
              : recipe.outputBlock === BlockId.ARTISAN_KEG
                ? 'Barril Artesanal criado! Posicione na fazenda para fermentar Vinhos, Queijos e Óleo de Trufa.'
                : recipe.outputBlock === BlockId.SPRINKLER
                  ? 'Aspersor 3×3 criado! Posicione no centro das lavouras para irrigação automática.'
                  : recipe.outputBlock === BlockId.IRIDIUM_SPRINKLER
                    ? 'Aspersor de Irídio 5×5 criado! Irriga 24 blocos ao redor e acelera o crescimento.'
                    : recipe.outputBlock === BlockId.SCARECROW
                      ? 'Espantalho Orbital criado! Protege lavouras em 8 blocos e aumenta a qualidade das colheitas.'
                      : `Fabricado: +${recipe.outputCount} ${recipe.name}`,
      );
    }

    this.recordMissionProgress('craft_items', Math.max(1, recipe.outputCount));
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  private getShipCargoUsed(cargo: Record<number, number>): number {
    let total = 0;
    for (const v of Object.values(cargo)) {
      if (v > 0) total += v;
    }
    return total;
  }

  private rebuildActiveShipVisual() {
    if (this.modularShipMesh) {
      this.scene.remove(this.modularShipMesh.group);
      this.modularShipMesh.dispose();
      this.modularShipMesh = null;
    }
    this.shipSolidLookup.clear();
    if (!this.activeShip) {
      this.inShipInterior = false;
      return;
    }

    for (const v of this.activeShip.blocks) {
      this.shipSolidLookup.set(`${v.dx},${v.dy},${v.dz}`, v.block);
    }

    const shadows = !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows;
    const mesh = createModularShipMesh(
      this.activeShip.blocks,
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      shadows,
    );
    mesh.group.position.copy(this.shipPos);
    mesh.group.rotation.set(0, this.shipYaw, 0);
    mesh.group.visible = this.phase !== 'intro';
    this.scene.add(mesh.group);
    this.modularShipMesh = mesh;
  }

  private saveModularShipPersistence() {
    this.scheduleSlotPersist();
  }

  private loadSavedModularShip() {
    try {
      const raw = localStorage.getItem(SHIP_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.ship && Array.isArray(parsed.ship.blocks) && parsed.ship.blocks.length > 0) {
        this.activeShip = parsed.ship as ModularShipData;
        if (!this.activeShip.signalGroups) {
          this.activeShip.signalGroups = { ...DEFAULT_SIGNAL_GROUPS };
        }
        if (Array.isArray(parsed.pos) && parsed.pos.length === 3) {
          this.shipPos.set(Number(parsed.pos[0]) || 4.5, Number(parsed.pos[1]) || 12, Number(parsed.pos[2]) || 4.5);
        }
        if (typeof parsed.yaw === 'number') this.shipYaw = parsed.yaw;
        this.shipGridCache.invalidate();
        this.rebuildActiveShipVisual();
      }
    } catch {
      // Ignore corrupt save
    }
  }

  /** Lift connected modular ship voxels from the terrain into a flyable 3D ship */
  public mountNearbyBuildableShip(): boolean {
    if (this.phase !== 'playing' || this.inShip) return false;
    const near = this.world.findNearestBuildableShip(this.playerPos.x, this.playerPos.y, this.playerPos.z, 9.5);
    if (!near) {
      this.showBanner('Coloque uma Cabine Pequena ou Ponte de Nave Grande com Propulsores para montar!');
      return false;
    }

    const scanned = this.world.scanModularShipFromCore(near.coreX, near.coreY, near.coreZ);
    if (!scanned) return false;

    const spec = SHIP_CLASS_SPECS[scanned.shipClass];
    if (!scanned.readyToMount) {
      this.audio.playTierDeny();
      this.showBanner(
        `${spec.name} precisa de pelo menos ${spec.minThrusters} Motor(es) Comum(ns) conectado(s) (atual: ${scanned.thrusterCount}).`,
      );
      return false;
    }

    // If another modular ship was already assembled, stamp it back to terrain before switching!
    if (this.activeShip) {
      this.dismantleActiveShipForEditing(true);
    }

    // Remove the ship's exact blocks from the terrain voxel world
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const pos of scanned.worldPositions) {
      if (pos.x < minX) minX = pos.x;
      if (pos.x > maxX) maxX = pos.x;
      if (pos.y < minY) minY = pos.y;
      if (pos.z < minZ) minZ = pos.z;
      if (pos.z > maxZ) maxZ = pos.z;

      this.world.setBlock(pos.x, pos.y, pos.z, BlockId.AIR, true);
      if (this.isOnlineRoom) {
        this.coop.sendBlockSet(this.planetId, pos.x, pos.y, pos.z, BlockId.AIR);
      }
    }

    // Carry over fuel & cargo if the player just edited their ship, otherwise start with small test charge
    const stash = this.dismantledStash;
    this.dismantledStash = null;

    const cargo: Record<number, number> = {};
    let used = 0;
    if (stash) {
      for (const [k, qty] of Object.entries(stash.cargo)) {
        const blk = Number(k);
        if (qty <= 0) continue;
        const canFit = Math.max(0, scanned.cargoCapacity - used);
        const take = Math.min(qty, canFit);
        if (take > 0) {
          cargo[blk] = take;
          used += take;
        }
        const overflow = qty - take;
        if (overflow > 0) {
          this.addBlock(blk as BlockIdValue, overflow);
        }
      }
    }

    this.activeShip = {
      shipClass: scanned.shipClass,
      blocks: scanned.voxels,
      thrusterCount: scanned.thrusterCount,
      jumpDriveCount: scanned.jumpDriveCount,
      cargoPodCount: scanned.cargoPodCount,
      hasO2Gen: scanned.hasO2Gen,
      hasSolar: scanned.hasSolar,
      hasCraftingBench: scanned.hasCraftingBench,
      hasHydroponics: scanned.hasHydroponics,
      hasDoor: scanned.hasDoor,
      solarCount: scanned.solarCount,
      coalGenCount: scanned.coalGenCount,
      fissionCount: scanned.fissionCount,
      fusionCount: scanned.fusionCount,
      interiorWalkableCount: scanned.interiorWalkableCount,
      cargoCapacity: scanned.cargoCapacity,
      orbitalFuel: stash ? Math.min(spec.maxOrbitalFuel, stash.orbitalFuel) : Math.min(spec.maxOrbitalFuel, 35),
      maxOrbitalFuel: spec.maxOrbitalFuel,
      jumpFuel: stash ? Math.min(spec.maxJumpFuel, stash.jumpFuel) : 0,
      maxJumpFuel: spec.maxJumpFuel,
      cargo,
      batteryKwh: Math.max(12, this.gridBatteryKwh),
      signalGroups: { ...DEFAULT_SIGNAL_GROUPS },
    };

    const centerX = (minX + maxX + 1) * 0.5;
    const centerZ = (minZ + maxZ + 1) * 0.5;
    this.shipPos.set(centerX, Math.max(minY, this.world.getTerrainHeight(centerX, centerZ) + 1), centerZ);
    this.shipYaw = 0;
    this.shipVel.set(0, 0, 0);

    this.shipGridCache.invalidate();
    this.rebuildActiveShipVisual();
    this.saveLocalPlanetEdits();
    this.saveModularShipPersistence();

    this.particles.burst(centerX, minY + 1.5, centerZ, '#38bdf8', 26);
    this.particles.burst(centerX, minY + 2.0, centerZ, '#facc15', 16);
    this.audio.playShipComplete();

    this.inShip = true;
    this.inShipInterior = false;
    this.boardedRemoteShipId = null;
    this.pilotingRemoteShipId = null;
    this.ownShipPilotId = this.coop.getSelfId();
    this.ownShipPilotName = this.playerName;
    this.syncOwnShipUpsert();
    const walkTag = scanned.interiorWalkableCount > 0 ? ` · Interior caminhável (X)` : '';
    const jumpStatus =
      scanned.jumpDriveCount > 0 ? 'Motor de Salto OK' : 'Sem Motor de Salto';
    this.showBanner(
      `${spec.name} montada (${scanned.voxels.length} blocos · Carga ${scanned.cargoCapacity} · ${jumpStatus}${walkTag})!`,
    );
    this.emitHud();
    return true;
  }

  /** Stamp the landed modular ship back into the voxel terrain so the player can edit it block-by-block */
  public dismantleActiveShipForEditing(silent = false): boolean {
    if (!this.activeShip) return false;
    if (this.playfield === 'orbit' && !silent) {
      this.audio.playTierDeny();
      this.showBanner('Reentre na atmosfera do planeta antes de desmontar sua nave para editar blocos!');
      return false;
    }
    if (this.inShip || this.inShipInterior) {
      this.inShip = false;
      this.inShipInterior = false;
      this.shipInteriorPrompt = null;
      this.shipVel.set(0, 0, 0);
      this.audio.setThrustIntensity(0);
    }

    const groundY = this.world.getTerrainHeight(this.shipPos.x, this.shipPos.z) + 1;
    const ox = Math.round(this.shipPos.x);
    const oy = Math.max(groundY, Math.round(this.shipPos.y));
    const oz = Math.round(this.shipPos.z);

    this.world.stampModularShip(ox, oy, oz, this.activeShip.blocks, (bx, by, bz, blockId) => {
      if (this.isOnlineRoom) {
        this.coop.sendBlockSet(this.planetId, bx, by, bz, blockId);
      }
    });

    // Save fuel & cargo in temporary dock stash so remounting preserves everything
    this.dismantledStash = {
      orbitalFuel: this.activeShip.orbitalFuel,
      jumpFuel: this.activeShip.jumpFuel,
      cargo: { ...this.activeShip.cargo },
    };

    const shipName = SHIP_CLASS_SPECS[this.activeShip.shipClass].name;
    this.activeShip = null;
    this.ownShipPilotId = null;
    this.ownShipPilotName = null;
    this.rebuildActiveShipVisual();
    const ownId = this.getOwnSharedShipId();
    if (this.isOnlineRoom && this.connected && ownId) {
      this.coop.sendShipRemove(ownId);
    }
    this.saveLocalPlanetEdits();
    this.saveModularShipPersistence();

    // Step player safely beside the stamped hull
    this.playerPos.set(ox + 4.2, oy + 1.5, oz + 2.0);
    this.playerVel.set(0, 0, 0);

    if (!silent) {
      this.audio.playCraft();
      this.showBanner(
        `${shipName} desmontada em voxels! Edite bloco por bloco e pressione F perto da cabine para montar novamente.`,
      );
    }
    this.emitHud();
    return true;
  }

  public refuelShipOrbital(): boolean {
    if (!this.activeShip) {
      this.showBanner('Monte sua nave modular primeiro para abastecer.');
      return false;
    }
    if (this.orbitalFuelCells <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Sem Célula de Combustível Orbital! Fabrique na Bancada (C -> Naves).');
      return false;
    }
    if (this.activeShip.orbitalFuel >= this.activeShip.maxOrbitalFuel - 0.5) {
      this.showBanner('Tanque de Combustível Orbital já está cheio!');
      return false;
    }
    const fuelSaveChance = this.getCrossBubbleBonuses().consorcioFuelSaveChance;
    let savedCell = false;
    if (this.gameMode !== 'creative') {
      if (fuelSaveChance > 0 && Math.random() < fuelSaveChance) {
        savedCell = true;
      } else {
        this.removeItem(specialToItemId('orbital_fuel'), 1);
      }
    }
    this.activeShip.orbitalFuel = Math.min(this.activeShip.maxOrbitalFuel, this.activeShip.orbitalFuel + 50);
    this.audio.playCellReload();
    this.saveModularShipPersistence();
    this.showBanner(
      savedCell
        ? `Logística CMO economizou 1 Combustível Orbital! Tanque: ${Math.round(this.activeShip.orbitalFuel)}/${this.activeShip.maxOrbitalFuel}.`
        : `Combustível Orbital abastecido (${Math.round(this.activeShip.orbitalFuel)}/${this.activeShip.maxOrbitalFuel})!`,
    );
    this.emitHud();
    return true;
  }

  public refuelShipJump(): boolean {
    if (!this.activeShip) {
      this.showBanner('Monte sua nave modular primeiro para abastecer o Motor de Salto.');
      return false;
    }
    if (this.activeShip.jumpDriveCount <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Esta nave não possui Motor de Salto! Desmonte para editar e acople um Motor de Salto.');
      return false;
    }
    if (this.jumpFuelCells <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Sem Célula de Combustível de Salto! Fabrique na Bancada (C -> Naves).');
      return false;
    }
    if (this.activeShip.jumpFuel >= this.activeShip.maxJumpFuel) {
      this.showBanner('Tanque de Combustível de Salto já está cheio!');
      return false;
    }
    const fuelSaveChance = this.getCrossBubbleBonuses().consorcioFuelSaveChance;
    let savedCell = false;
    if (this.gameMode !== 'creative') {
      if (fuelSaveChance > 0 && Math.random() < fuelSaveChance) {
        savedCell = true;
      } else {
        this.removeItem(specialToItemId('jump_fuel'), 1);
      }
    }
    this.activeShip.jumpFuel = Math.min(this.activeShip.maxJumpFuel, this.activeShip.jumpFuel + 2);
    this.audio.playCellReload();
    this.saveModularShipPersistence();
    this.showBanner(
      savedCell
        ? `Logística CMO economizou 1 Célula de Salto! Tanque: ${this.activeShip.jumpFuel}/${this.activeShip.maxJumpFuel}.`
        : `Combustível de Salto carregado (${this.activeShip.jumpFuel}/${this.activeShip.maxJumpFuel})!`,
    );
    this.emitHud();
    return true;
  }

  public transferToShipCargo(blockId: BlockIdValue, amount: number): boolean {
    if (!this.activeShip) return false;
    const have = this.inventory[blockId] || 0;
    if (have <= 0) return false;
    const used = this.getShipCargoUsed(this.activeShip.cargo);
    const free = Math.max(0, this.activeShip.cargoCapacity - used);
    if (free <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Porão de Carga cheio! Instale mais Módulos ou Extensores de Carga.');
      return false;
    }

    let maxByVolume = free;
    if (this.modularDifficulty.massVolumeEnabled) {
      const stats = this.getActiveShipGridStats();
      if (stats) {
        const itemVol = Math.max(1, getBlockEngineeringSpec(blockId).cargoItemVolumeL);
        const freeVol = Math.max(0, stats.cargoVolumeMaxL - stats.cargoVolumeUsedL);
        maxByVolume = Math.floor(freeVol / itemVol);
        if (maxByVolume <= 0) {
          this.audio.playTierDeny();
          this.showBanner(
            `Volume de carga excedido (${stats.cargoVolumeUsedL}/${stats.cargoVolumeMaxL} L)! Instale um Extensor de Carga.`,
          );
          return false;
        }
      }
    }

    const move = Math.min(have, amount, free, maxByVolume);
    if (move <= 0) return false;
    this.removeBlock(blockId, move);
    this.activeShip.cargo[blockId] = (this.activeShip.cargo[blockId] || 0) + move;
    this.shipGridCache.markCargoDirty(performance.now(), true);
    this.audio.playBlockPlace();
    this.saveModularShipPersistence();
    this.emitHud();
    return true;
  }

  public transferFromShipCargo(blockId: BlockIdValue, amount: number): boolean {
    if (!this.activeShip) return false;
    const stored = this.activeShip.cargo[blockId] || 0;
    if (stored <= 0) return false;
    const move = Math.min(stored, amount);
    const leftover = this.addBlock(blockId, move);
    const actualMoved = move - leftover;
    if (actualMoved <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Inventário cheio! Libere um slot antes de retirar do porão.');
      return false;
    }
    this.activeShip.cargo[blockId] = stored - actualMoved;
    if (this.activeShip.cargo[blockId] <= 0) delete this.activeShip.cargo[blockId];
    this.shipGridCache.markCargoDirty(performance.now(), true);
    this.audio.playBlockPlace();
    this.saveModularShipPersistence();
    this.emitHud();
    return true;
  }

  private getShipSignalGroups(): SignalGroupState {
    if (!this.activeShip) return { ...DEFAULT_SIGNAL_GROUPS };
    if (!this.activeShip.signalGroups) {
      this.activeShip.signalGroups = { ...DEFAULT_SIGNAL_GROUPS };
    }
    return this.activeShip.signalGroups;
  }

  /** Toggle a Signal Group switch on the active Ship (HV/SV/CV) or Base (BA) to save power/CPU */
  public toggleSignalGroup(target: 'ship' | 'base', group: SignalGroupId): boolean {
    if (target === 'ship') {
      if (!this.activeShip) return false;
      const groups = this.getShipSignalGroups();
      groups[group] = !groups[group];
      this.shipGridCache.markStructureDirty();
      this.saveModularShipPersistence();
      const meta = SIGNAL_GROUP_META[group];
      this.audio.playBlockPlace();
      if (group === 'thrusters' && !groups.thrusters) {
        this.showBanner('Modo Economia ativado: Propulsores desligados (consumo de motor = 0 kW).');
      } else {
        this.showBanner(`Grupo ${meta.shortLabel} da nave: ${groups[group] ? 'LIGADO' : 'DESLIGADO'}.`);
      }
      this.emitHud();
      return groups[group];
    }

    this.baseSignalGroups[group] = !this.baseSignalGroups[group];
    this.baseGridCache.markStructureDirty();
    const meta = SIGNAL_GROUP_META[group];
    this.audio.playBlockPlace();
    this.showBanner(`Grupo ${meta.shortLabel} da base: ${this.baseSignalGroups[group] ? 'LIGADO' : 'DESLIGADO'}.`);
    this.emitHud();
    return this.baseSignalGroups[group];
  }

  /** Cached, event-driven calculation of GridStats for the active modular ship (HV/SV/CV) */
  private getActiveShipGridStats(generatedPowerKwOverride?: number): GridStats | null {
    if (!this.activeShip) {
      this.cachedShipGridStats = null;
      return null;
    }
    const isOrbit = this.playfield === 'orbit';
    const planet = PLANETS[this.planetId];
    const gravityMps2 = planetGravityToMps2(planet.gravity, isOrbit);
    const signals = this.getShipSignalGroups();
    const hasFuel = this.gameMode === 'creative' || this.activeShip.orbitalFuel > 0.05;

    let generatedKw = generatedPowerKwOverride;
    if (generatedKw === undefined) {
      const solarCount = this.activeShip.solarCount ?? (this.activeShip.hasSolar ? 1 : 0);
      const coalCount = this.activeShip.coalGenCount ?? 0;
      const fissionCount = this.activeShip.fissionCount ?? 0;
      const fusionCount = this.activeShip.fusionCount ?? 0;
      const isCreative = this.gameMode === 'creative';
      const sunElev = isOrbit ? 1.0 : Math.max(0, Math.sin((this.getTimeOfDay() - 0.25) * Math.PI * 2));
      const solarFactor = this.getPlanetSolarFactor();
      generatedKw =
        Math.round(solarCount * 14 * (isOrbit ? 1.4 : sunElev * solarFactor)) +
        (coalCount > 0 && (this.coalFuelSec > 0 || isCreative) ? coalCount * 48 : 0) +
        (fissionCount > 0 && (this.uraniumFuelSec > 0 || isCreative) ? fissionCount * 140 : 0) +
        (fusionCount > 0 && (this.deuteriumWaterSec > 0 || isCreative) ? fusionCount * 350 : 0);
    }

    const batteryKwh = this.activeShip.batteryKwh ?? this.gridBatteryKwh;
    const thrustBucket = Math.round(this.shipThrustActivity * 4) / 4;
    const genBucket = Math.round(generatedKw / 5) * 5;
    const batBucket = Math.round(batteryKwh / 4) * 4;
    const sigMask =
      (signals.thrusters ? 1 : 0) |
      (signals.production ? 2 : 0) |
      (signals.lifeSupport ? 4 : 0) |
      (signals.lights ? 8 : 0) |
      (signals.warp ? 16 : 0);
    const contextKey = `${this.planetId}|${isOrbit ? 1 : 0}|${genBucket}|${batBucket}|${thrustBucket}|${sigMask}|${hasFuel ? 1 : 0}|${this.modularDifficulty.cpuEnabled ? 1 : 0}|${this.modularDifficulty.cpuLimitMult}|${this.modularDifficulty.massVolumeEnabled ? 1 : 0}`;

    const stats = this.shipGridCache.getOrCompute(performance.now(), contextKey, () => {
      const blockCounts = tallyVoxelBlocks(this.activeShip!.blocks);
      const extraMassKg =
        Math.round(this.activeShip!.orbitalFuel * 2.5) + this.activeShip!.jumpFuel * 18;
      return computeGridStats({
        structureClass: shipClassToStructureClass(this.activeShip!.shipClass),
        blockCounts,
        damagedExtenders: this.activeShip!.damagedExtenders,
        cargo: this.activeShip!.cargo,
        extraCargoMassKg: extraMassKg,
        generatedPowerKw: generatedKw!,
        batteryKwh,
        gravityMps2,
        thrustActivity: this.shipThrustActivity,
        signalGroups: signals,
        config: {
          cpuEnabled: this.modularDifficulty.cpuEnabled,
          cpuLimitMult: this.modularDifficulty.cpuLimitMult,
          massVolumeEnabled: this.modularDifficulty.massVolumeEnabled,
        },
        hasFuel,
      });
    });

    this.cachedShipGridStats = stats;
    return stats;
  }

  /** Combat damage to active ship can knock out an installed CPU Extender, triggering automatic Empyrion tier fallback */
  private tryApplyCombatExtenderDamage(rawDamage: number) {
    if (
      !this.inShip ||
      this.pilotingRemoteShipId ||
      !this.activeShip ||
      this.gameMode === 'creative' ||
      !this.modularDifficulty.cpuEnabled ||
      rawDamage < 8 ||
      this.shipCombatExtenderHitCooldown > 0
    ) {
      return;
    }

    // Check if the ship has any CPU Extender voxels (prefer damaging highest tier first)
    const tiers: Array<{ tier: 2 | 3 | 4; blockId: BlockIdValue }> = [
      { tier: 4, blockId: BlockId.CPU_EXTENDER_T4 },
      { tier: 3, blockId: BlockId.CPU_EXTENDER_T3 },
      { tier: 2, blockId: BlockId.CPU_EXTENDER_T2 },
    ];
    let targetIdx = -1;
    let targetTier: 2 | 3 | 4 = 2;
    for (const t of tiers) {
      const idx = this.activeShip.blocks.findIndex((v) => v.block === t.blockId);
      if (idx >= 0) {
        targetIdx = idx;
        targetTier = t.tier;
        break;
      }
    }
    if (targetIdx < 0) return;

    // 22% chance on heavy enemy hits to destroy an active CPU extender
    if (Math.random() > 0.22) return;
    this.shipCombatExtenderHitCooldown = 10.0;

    const prevStats = this.getActiveShipGridStats();
    const prevTier = prevStats?.cpuTier ?? 1;
    this.activeShip.blocks.splice(targetIdx, 1);
    if (!this.activeShip.damagedExtenders) this.activeShip.damagedExtenders = {};
    this.activeShip.damagedExtenders[targetTier] = (this.activeShip.damagedExtenders[targetTier] ?? 0) + 1;

    this.shipGridCache.markStructureDirty();
    this.rebuildActiveShipVisual();
    this.saveModularShipPersistence();
    const nextStats = this.getActiveShipGridStats();
    const nextTier = nextStats?.cpuTier ?? 1;
    const effPct = Math.round((nextStats?.efficiencyCPU ?? 1) * 100);

    this.particles.burst(this.shipPos.x, this.shipPos.y + 1.2, this.shipPos.z, '#f97316', 18);
    this.audio.playTierDeny();
    this.showBanner(
      nextTier < prevTier
        ? `Extensor de CPU T${targetTier} destruído em combate! Fallback automático: T${prevTier} → T${nextTier} (Eficiência ${effPct}%).`
        : `Extensor de CPU T${targetTier} avariado em combate! (CPU T${nextTier} · Eficiência ${effPct}%).`,
    );
    this.emitHud();
  }

  private loadCustomBlueprints() {
    try {
      const raw = localStorage.getItem(CUSTOM_BLUEPRINTS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.customBlueprints = parsed.filter(
          (b): b is CustomBlueprint => Boolean(b && b.id && b.name && Array.isArray(b.blocks) && b.blocks.length > 0),
        );
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  private saveCustomBlueprintsPersistence() {
    try {
      localStorage.setItem(CUSTOM_BLUEPRINTS_STORAGE_KEY, JSON.stringify(this.customBlueprints.slice(0, 24)));
    } catch {
      // Ignore quota errors
    }
  }

  /** Save the currently assembled modular ship (or nearby voxel ship) as a portable Blueprint for Survival Mode */
  public saveActiveShipAsBlueprint(rawName: string): CustomBlueprint | null {
    const cleanName = rawName.trim().slice(0, 32) || 'Minha Nave Modular';
    if (this.activeShip && this.activeShip.blocks.length > 0) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      const counts = new Map<BlockIdValue, number>();

      for (const v of this.activeShip.blocks) {
        if (v.dx < minX) minX = v.dx;
        if (v.dx > maxX) maxX = v.dx;
        if (v.dy < minY) minY = v.dy;
        if (v.dz < minZ) minZ = v.dz;
        if (v.dz > maxZ) maxZ = v.dz;
        counts.set(v.block, (counts.get(v.block) ?? 0) + 1);
      }
      const ox = Math.round((minX + maxX) * 0.5);
      const oz = Math.round((minZ + maxZ) * 0.5);
      const blocks = this.activeShip.blocks.map((v) => ({
        dx: v.dx - ox,
        dy: v.dy - minY,
        dz: v.dz - oz,
        block: v.block,
      }));
      const cost = Array.from(counts.entries())
        .map(([block, count]) => ({ block, count }))
        .sort((a, b) => b.count - a.count);

      const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
      const bp: CustomBlueprint = {
        id: `cbp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        description: `${spec.name} personalizada (${blocks.length} blocos · Carga ${this.activeShip.cargoCapacity})`,
        shipClass: this.activeShip.shipClass,
        cost,
        blocks,
        isCustom: true,
        createdAt: Date.now(),
      };
      this.customBlueprints = [bp, ...this.customBlueprints];
      this.saveCustomBlueprintsPersistence();
      this.audio.playShipComplete();
      this.showBanner(`Blueprint "${bp.name}" salvo! Disponível no Modo Sobrevivência (C -> Projetos).`);
      this.emitHud();
      return bp;
    }

    return this.saveTargetedStructureAsBlueprint(cleanName);
  }

  /** Capture any voxel base or ship structure in front of or near the player as a reusable Blueprint */
  public saveTargetedStructureAsBlueprint(rawName: string): CustomBlueprint | null {
    const cleanName = rawName.trim().slice(0, 32) || 'Meu Projeto';

    let seedPos: { x: number; y: number; z: number } | null = null;
    if (this.currentTarget && SHIP_PART_BLOCKS.has(this.currentTarget.blockId)) {
      seedPos = { x: this.currentTarget.x, y: this.currentTarget.y, z: this.currentTarget.z };
    }
    if (!seedPos) {
      const nearShip = this.world.findNearestBuildableShip(this.playerPos.x, this.playerPos.y, this.playerPos.z, 14);
      if (nearShip) {
        seedPos = { x: nearShip.coreX, y: nearShip.coreY, z: nearShip.coreZ };
      }
    }
    if (!seedPos) {
      seedPos = this.world.findNearestStructureBlock(this.playerPos.x, this.playerPos.y, this.playerPos.z, 14);
    }

    if (!seedPos) {
      this.audio.playTierDeny();
      this.showBanner('Mire ou fique perto de uma base ou nave construída com blocos metálicos/modulares para salvar o Blueprint!');
      return null;
    }

    const scanned = this.world.scanStructureForBlueprint(seedPos.x, seedPos.y, seedPos.z, 360);
    if (!scanned || scanned.blockCount === 0) {
      this.audio.playTierDeny();
      this.showBanner('Nenhum bloco estrutural encontrado para salvar como Blueprint.');
      return null;
    }

    const bp: CustomBlueprint = {
      id: `cbp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      description: scanned.shipClass
        ? `${SHIP_CLASS_SPECS[scanned.shipClass].name} personalizada (${scanned.blockCount} blocos)`
        : `Base espacial personalizada (${scanned.blockCount} blocos)`,
      shipClass: scanned.shipClass,
      cost: scanned.cost.map((c) => ({ block: c.id, count: c.count })),
      blocks: scanned.blocks,
      isCustom: true,
      createdAt: Date.now(),
    };

    this.customBlueprints = [bp, ...this.customBlueprints];
    this.saveCustomBlueprintsPersistence();
    this.audio.playShipComplete();
    this.showBanner(
      `Blueprint "${bp.name}" (${bp.blocks.length} blocos) salvo! Use-o em Sobrevivência (Bancada C -> Projetos).`,
    );
    this.emitHud();
    return bp;
  }

  public deleteCustomBlueprint(id: string) {
    this.customBlueprints = this.customBlueprints.filter((b) => b.id !== id);
    this.saveCustomBlueprintsPersistence();
    this.showBanner('Blueprint personalizado removido.');
    this.emitHud();
  }

  public deployBlueprint(blueprintId: string): boolean {
    const bp =
      this.customBlueprints.find((b) => b.id === blueprintId) ||
      BLUEPRINTS.find((b) => b.id === blueprintId);
    if (!bp) return false;

    if (this.gameMode !== 'creative') {
      for (const cost of bp.cost) {
        if ((this.inventory[cost.block] || 0) < cost.count) {
          this.showBanner('Recursos insuficientes para este projeto no Modo Sobrevivência.');
          return false;
        }
      }
    }

    const dirX = -Math.sin(this.yaw);
    const dirZ = -Math.cos(this.yaw);
    const dist = bp.shipClass === 'large' ? 8.5 : 6.5;
    const cx = Math.round(this.playerPos.x + dirX * dist);
    const cz = Math.round(this.playerPos.z + dirZ * dist);
    const baseY = this.world.getTerrainHeight(cx, cz) + 1;

    if (this.gameMode !== 'creative') {
      for (const cost of bp.cost) {
        this.removeBlock(cost.block, cost.count);
      }
    }

    for (const item of bp.blocks) {
      const bx = cx + item.dx;
      const by = baseY + item.dy;
      const bz = cz + item.dz;
      this.world.setBlock(bx, by, bz, item.block, true);
      if (this.isOnlineRoom) {
        this.coop.sendBlockSet(this.planetId, bx, by, bz, item.block);
      }
    }

    this.particles.burst(cx, baseY + 2, cz, '#38bdf8', 24);
    this.audio.playCraft();
    if (bp.shipClass) {
      this.showBanner(
        `${bp.name} posicionado! Edite bloco a bloco como quiser e pressione F perto da cabine para montar e voar!`,
      );
    } else {
      this.showBanner(`Construído: ${bp.name}!`);
    }

    this.saveLocalPlanetEdits();
    this.emitHud();
    return true;
  }

  private clearDrones() {
    for (const d of this.drones) {
      this.scene.remove(d.group);
    }
    this.drones = [];
  }

  private clearProjectiles() {
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    }
    this.projectiles = [];
  }

  private applyPlayfieldVisibility() {
    const isOrbit = this.playfield === 'orbit';
    if (this.world) this.world.group.visible = !isOrbit;
    for (const hub of this.villageHubs.values()) {
      hub.group.visible = !isOrbit;
    }
    if (this.wreckage) this.wreckage.group.visible = !isOrbit && this.planetId === 'kepler';
    for (const b of this.poiBeacons) {
      b.group.visible = !isOrbit;
    }
    for (const t of this.tombEntities.values()) {
      t.group.visible = !isOrbit;
    }
    for (const d of this.dungeonVisuals) {
      d.group.visible = !isOrbit;
    }
    for (const crop of this.cropEntities.values()) {
      crop.group.visible = !isOrbit;
    }
    for (const animal of this.farmAnimalEntities.values()) {
      animal.group.visible = !isOrbit;
    }
    if (this.orbitalSpace) this.orbitalSpace.group.visible = isOrbit;
    if (this.orbitalStation) this.orbitalStation.group.visible = isOrbit;
    for (const site of this.orbitalSiteVisuals) {
      site.group.visible = isOrbit;
    }
  }

  private spawnOrbitalPatrols() {
    if (!this.orbitalSpace) return;
    const sys = this.getCurrentStarSystemConfig();
    const spots: Array<{ pos: THREE.Vector3; faction: FactionId }> = [
      { pos: new THREE.Vector3(-48, 22, -38), faction: sys.controllingFaction },
      { pos: new THREE.Vector3(54, 18, -44), faction: 'piratas' },
      { pos: new THREE.Vector3(24, 28, 48), faction: 'piratas' },
    ];
    for (const spot of spots) {
      const drone = createDroneModel(this.nextDroneId++, 'zirax_space_drone', spot.faction);
      this.applyEnemyDifficultyScaling(drone);
      drone.group.position.copy(spot.pos);
      drone.patrolCenter.copy(spot.pos);
      drone.provoked = spot.faction === 'piratas' || isFactionHostileToPlayer(spot.faction, this.factionStandings);
      this.scene.add(drone.group);
      this.drones.push(drone);
    }
  }

  /** Exit the planet's atmosphere into True Orbital Space (SV & CV only) */
  public enterOrbitPlayfield(): boolean {
    if (this.phase !== 'playing') return false;
    if (this.playfield === 'orbit') return true;
    if (!this.activeShip) {
      this.audio.playTierDeny();
      this.showBanner('Você precisa estar a bordo de uma Nave Pequena (SV) ou Nave Capital (CV) para sair da atmosfera.');
      return false;
    }
    const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
    if (!spec.canExitAtmosphere) {
      this.audio.playTierDeny();
      this.showBanner(
        `${spec.name} não pode sair da atmosfera! Construa uma Nave Pequena (SV) ou Nave Capital (CV) para ir à Órbita.`,
      );
      return false;
    }

    this.lastSurfacePos.set(this.shipPos.x, Math.max(24, this.world.getTerrainHeight(this.shipPos.x, this.shipPos.z) + 3), this.shipPos.z);
    this.saveLocalPlanetEdits();
    const carriedWanted = this.gameMode !== 'creative' ? this.wantedLevel : 0;
    this.clearDrones();
    this.clearProjectiles();

    this.playfield = 'orbit';
    this.tutorialFlags.enteredOrbit = true;
    if (!this.orbitalSpace) {
      this.orbitalSpace = createOrbitalSpaceScene(PLANETS[this.planetId]);
      this.scene.add(this.orbitalSpace.group);
    }

    this.inShip = true;
    this.shipPos.set(0, 16, 26);
    this.shipVel.set(0, 0, -4);
    this.shipYaw = 0;
    this.yaw = 0;
    this.pitch = -0.05;
    if (this.modularShipMesh) {
      this.modularShipMesh.group.position.copy(this.shipPos);
      this.modularShipMesh.group.rotation.set(0, 0, 0);
      this.modularShipMesh.group.visible = true;
    }
    this.playerPos.copy(this.shipPos).add(new THREE.Vector3(0, 1.5, 0));

    this.applyPlayfieldVisibility();
    this.spawnOrbitalPatrols();
    this.audio.playWarp();

    const cfg = PLANETS[this.planetId];
    this.orbitalTransitionText = `ÓRBITA ESPACIAL DE ${cfg.name.toUpperCase()} · ESTAÇÃO POLARIS À FRENTE`;
    this.orbitalTransitionTimer = 3.6;
    if (carriedWanted > 0) {
      this.spawnWantedWave(carriedWanted, true);
    } else {
      this.showBanner(
        `Atmosfera rompida! Você está em Órbita Real de ${cfg.name}. Estação Orbital Polaris à frente e Asteroides mineráveis ao redor.`,
      );
    }
    this.saveFullAutoSave(true);
    const ownId = this.getOwnSharedShipId();
    if (this.isOnlineRoom && this.connected && ownId && !this.pilotingRemoteShipId) {
      this.coop.sendShipUpdate(
        {
          shipId: ownId,
          planetId: this.planetId,
          playfield: this.playfield,
          x: this.shipPos.x,
          y: this.shipPos.y,
          z: this.shipPos.z,
          yaw: this.shipYaw,
          vx: this.shipVel.x,
          vy: this.shipVel.y,
          vz: this.shipVel.z,
          thrusting: true,
        },
        true,
      );
    }
    this.emitHud();
    return true;
  }

  /** Re-enter the planet's atmosphere from True Orbital Space */
  public reenterPlanetAtmosphere(): boolean {
    if (this.phase !== 'playing' || this.playfield !== 'orbit') return false;

    const carriedWanted = this.gameMode !== 'creative' ? this.wantedLevel : 0;
    this.clearDrones();
    this.clearProjectiles();
    this.playfield = 'planet';
    this.applyPlayfieldVisibility();

    const rx = this.lastSurfacePos.x;
    const rz = this.lastSurfacePos.z;
    this.world.updateAround(rx, rz, QUALITY_SETTINGS[this.quality].renderRadius, 6);
    const groundY = this.world.getTerrainHeight(rx, rz) + 1.1;

    if (this.activeShip && this.inShip) {
      this.shipPos.set(rx, Math.max(groundY + 34, 58), rz);
      this.shipVel.set(0, -4.5, 0);
      if (this.modularShipMesh) {
        this.modularShipMesh.group.position.copy(this.shipPos);
        this.modularShipMesh.group.visible = true;
      }
      this.playerPos.copy(this.shipPos).add(new THREE.Vector3(0, 1.5, 0));
    } else {
      this.playerPos.set(rx, groundY + 2.2, rz);
      this.playerVel.set(0, 0, 0);
      if (this.activeShip && this.modularShipMesh) {
        this.shipPos.set(rx + 4.5, groundY, rz + 2);
        this.modularShipMesh.group.position.copy(this.shipPos);
      }
    }

    this.syncRegionalPois(true);
    this.audio.playWarp();
    const cfg = PLANETS[this.planetId];
    this.orbitalTransitionText = `REENTRADA ATMOSFÉRICA · ${cfg.name.toUpperCase()}`;
    this.orbitalTransitionTimer = 3.2;
    if (carriedWanted > 0) {
      this.wantedState = 'searching';
      this.wantedMaxTimer = 14;
      this.wantedTimer = 14;
      this.wantedContactTimer = 3;
      this.showBanner(
        `Reentrando na atmosfera de ${cfg.name}! Forças Zirax (Procurado Nv. ${carriedWanted}) procurando seu sinal — evite combate por 14s!`,
      );
    } else {
      this.showBanner(`Reentrando na atmosfera de ${cfg.name}! Use Shift/Espaço para pousar suavemente.`);
    }
    this.saveFullAutoSave(true);
    const ownId = this.getOwnSharedShipId();
    if (this.isOnlineRoom && this.connected && ownId && !this.pilotingRemoteShipId && this.activeShip) {
      this.coop.sendShipUpdate(
        {
          shipId: ownId,
          planetId: this.planetId,
          playfield: this.playfield,
          x: this.shipPos.x,
          y: this.shipPos.y,
          z: this.shipPos.z,
          yaw: this.shipYaw,
          vx: this.shipVel.x,
          vy: this.shipVel.y,
          vz: this.shipVel.z,
          thrusting: this.inShip,
        },
        true,
      );
    }
    this.emitHud();
    return true;
  }

  public travelToPlanet(targetId: PlanetId) {
    if (!isValidPlanetId(targetId) || targetId === this.planetId) return;

    const isCreative = this.gameMode === 'creative';
    const fromSys = PLANETS[this.planetId].systemId;
    const toSys = PLANETS[targetId].systemId;
    const fromSysCfg = STAR_SYSTEMS[fromSys];
    const toSysCfg = STAR_SYSTEMS[toSys];
    const isInterstellar = fromSys !== toSys;
    const isWormholeJump = Boolean(fromSysCfg?.isBlackHole && fromSysCfg.wormholeTargetSystemId === toSys);
    const jumpCost = isInterstellar && !isWormholeJump ? 3 : 1;

    if (!isCreative) {
      if (!this.activeShip) {
        this.audio.playTierDeny();
        this.showBanner('Monte uma Nave Pequena (SV) ou Nave Capital (CV) modular primeiro!');
        return;
      }
      const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
      if (!spec.canExitAtmosphere) {
        this.audio.playTierDeny();
        this.showBanner(
          'Veículos Planadores (HV) não realizam saltos espaciais! Construa uma Nave Pequena (SV) ou Nave Capital (CV).',
        );
        return;
      }
      if (this.activeShip.jumpDriveCount <= 0) {
        this.audio.playTierDeny();
        this.showBanner(
          'Sua nave não tem Motor de Salto! Desmonte para editar (B) e instale um Motor de Salto.',
        );
        return;
      }
      if (isInterstellar && !isWormholeJump && !spec.canJumpInterstellar) {
        this.audio.playTierDeny();
        this.showBanner(
          'Nave Pequena (SV) só salta dentro do mesmo Sistema Estelar! Construa uma Nave Capital (CV) para saltar entre sistemas.',
        );
        return;
      }
      if (this.activeShip.jumpFuel < jumpCost) {
        this.audio.playTierDeny();
        this.showBanner(
          `Combustível de Salto insuficiente (precisa ${jumpCost}, atual ${this.activeShip.jumpFuel}). Abasteça no Painel da Nave (B)!`,
        );
        return;
      }
      const saveChance = this.getCrossBubbleBonuses().consorcioFuelSaveChance;
      const savedUnits = saveChance > 0 && Math.random() < saveChance ? 1 : 0;
      this.activeShip.jumpFuel = Math.max(0, this.activeShip.jumpFuel - Math.max(0, jumpCost - savedUnits));
      this.saveModularShipPersistence();
    }

    this.saveLocalPlanetEdits();
    this.audio.playWarp();

    this.planetId = targetId;
    const cfg = PLANETS[targetId];

    this.clearDrones();
    this.clearProjectiles();
    this.wantedSuppressedTimer = 0;
    this.resetWantedLevel();

    this.scene.remove(this.world.group);
    this.world.dispose();
    this.world = new VoxelWorld(
      targetId,
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      this.atlas.waterMaterial,
      !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows,
    );
    this.loadLocalPlanetEdits(targetId);
    this.world.buildInitialChunks(0, 0, QUALITY_SETTINGS[this.quality].renderRadius);
    this.scene.add(this.world.group);

    // Rebuild sky with planet-matched banded gas giant
    this.scene.remove(this.sky.group);
    this.sky.dispose();
    this.sky = createCelestialSky(
      QUALITY_SETTINGS[this.quality].starCount,
      cfg.ringPlanetColor,
      cfg.ringColor,
      Boolean(toSysCfg?.isBlackHole),
    );
    this.scene.add(this.sky.group);

    const groundY = this.world.getTerrainHeight(4, 4) + 1.05;
    this.lastSurfacePos.set(4.5, groundY, 4.5);

    const arriveInOrbit = Boolean(
      this.activeShip && SHIP_CLASS_SPECS[this.activeShip.shipClass].canExitAtmosphere,
    );
    this.playfield = arriveInOrbit ? 'orbit' : 'planet';

    if (arriveInOrbit && this.activeShip) {
      this.inShip = true;
      this.shipPos.set(0, 16, 26);
      this.shipVel.set(0, 0, -4);
      this.shipYaw = 0;
      this.yaw = 0;
      this.pitch = -0.05;
      if (this.modularShipMesh) {
        this.modularShipMesh.group.position.copy(this.shipPos);
        this.modularShipMesh.group.rotation.set(0, 0, 0);
        this.modularShipMesh.group.visible = true;
      }
      this.playerPos.copy(this.shipPos).add(new THREE.Vector3(0, 1.5, 0));
    } else {
      this.shipPos.set(4.5, groundY, 4.5);
      this.shipVel.set(0, 0, 0);
      if (this.modularShipMesh && this.activeShip) {
        this.modularShipMesh.group.position.copy(this.shipPos);
        this.modularShipMesh.group.rotation.set(0, this.shipYaw, 0);
        this.modularShipMesh.group.visible = true;
      }
      this.inShip = false;
      const exitDist = this.activeShip ? (this.modularShipMesh?.boundingRadius ?? 3) + 2.2 : 2.5;
      this.playerPos.set(4.5 + exitDist, groundY + 1.5, 6.2);
    }

    this.playerVel.set(0, 0, 0);
    this.oxygen = Math.min(this.getMaxOxygen(), this.oxygen + 30);
    this.syncRegionalPois(true);
    this.rebuildWorldHubsAndTombs();
    if (arriveInOrbit) {
      this.spawnOrbitalPatrols();
    }

    for (const [id, mesh] of this.remoteMeshes) {
      const meta = this.remotePlayersMeta.get(id);
      mesh.group.visible = Boolean(meta && meta.planetId === this.planetId);
    }

    if (this.isOnlineRoom) {
      this.coop.sendPlanetSwitch(targetId, this.playerPos.x, this.playerPos.y, this.playerPos.z);
      const ownId = this.getOwnSharedShipId();
      if (this.connected && ownId && this.activeShip && !this.pilotingRemoteShipId) {
        this.coop.sendShipUpdate(
          {
            shipId: ownId,
            planetId: this.planetId,
            playfield: this.playfield,
            x: this.shipPos.x,
            y: this.shipPos.y,
            z: this.shipPos.z,
            yaw: this.shipYaw,
            vx: 0,
            vy: 0,
            vz: 0,
            thrusting: false,
          },
          true,
        );
      }
    }

    const sysName = STAR_SYSTEMS[cfg.systemId].name;
    let blackHoleFirstDiscovery = false;
    if (!this.visitedSystemIds.has(cfg.systemId)) {
      this.visitedSystemIds.add(cfg.systemId);
      this.recordMissionProgress('visit_systems', 1);
      if (toSysCfg?.isBlackHole) {
        blackHoleFirstDiscovery = true;
        this.addItem(specialToItemId('angelita'), 1);
        this.playerXp += 120;
        while (this.playerXp >= xpRequiredForLevel(this.playerLevel)) {
          this.playerXp -= xpRequiredForLevel(this.playerLevel);
          this.playerLevel += 1;
        }
      }
    }
    if (arriveInOrbit) {
      this.orbitalTransitionText = toSysCfg?.isBlackHole
        ? `HORIZONTE DE EVENTOS · ${sysName.toUpperCase()}`
        : isWormholeJump
          ? `TÚNEL DE MINHOCA → ${cfg.name.toUpperCase()} (${sysName.toUpperCase()})`
          : `ÓRBITA DE ${cfg.name.toUpperCase()} (${sysName.toUpperCase()})`;
      this.orbitalTransitionTimer = 4.2;
      if (blackHoleFirstDiscovery) {
        this.showBanner(
          `Singularidade descoberta: ${sysName}! +1 Angelita e +120 XP. Reatores +35% kW, Saque +25% e Túnel de Minhoca ativo (M)!`,
        );
      } else if (isWormholeJump) {
        this.showBanner(
          isCreative
            ? `Salto de Minhoca Gravitacional concluído: ${cfg.name} (${sysName})!`
            : `Salto de Minhoca Gravitacional concluído: ${cfg.name} (${sysName})! Apenas 1 Comb. Salto gasto.`,
        );
      } else {
        this.showBanner(
          isCreative
            ? `Salto Criativo para a Órbita de ${cfg.name}! Aperte O ou desça para pousar no planeta.`
            : `${isInterstellar ? 'Salto interestelar' : 'Salto orbital'} concluído: Órbita de ${cfg.name}! -${jumpCost} Comb. Salto. Aperte O para reentrar.`,
        );
      }
    } else if (blackHoleFirstDiscovery) {
      this.showBanner(
        `Singularidade descoberta: ${sysName}! +1 Angelita e +120 XP. Reatores +35% kW, Saque +25% e Túnel de Minhoca ativo (M)!`,
      );
    } else if (isWormholeJump) {
      this.showBanner(`Salto de Minhoca concluído: ${cfg.name} (${sysName})!`);
    } else {
      this.showBanner(`Viagem Criativa concluída: ${cfg.name} (${sysName})!`);
    }
    this.saveFullAutoSave(true);
    this.emitHud();
  }

  /** Find a clean 2-block-tall open floor cell inside any modular ship (own or shared remote) */
  private findShipInteriorSpawnFor(
    blocks: ShipVoxel[],
    mesh: ModularShipEntity,
    solidLookup: Map<string, BlockIdValue>,
  ): THREE.Vector3 {
    const bounds = mesh.bounds;
    const isSolid = (dx: number, dy: number, dz: number) => {
      const blk = solidLookup.get(`${dx},${dy},${dz}`);
      return blk !== undefined && (BLOCK_DEFS[blk]?.solid ?? false);
    };

    let bestScore = -Infinity;
    let bestPos: THREE.Vector3 | null = null;
    for (const v of blocks) {
      if (!(BLOCK_DEFS[v.block]?.solid ?? false)) continue;
      if (isSolid(v.dx, v.dy + 1, v.dz) || isSolid(v.dx, v.dy + 2, v.dz)) continue;
      let hasRoof = false;
      for (let ry = v.dy + 3; ry <= bounds.maxY; ry++) {
        if (solidLookup.has(`${v.dx},${ry},${v.dz}`)) {
          hasRoof = true;
          break;
        }
      }
      const insideHorizontal =
        v.dx > bounds.minX && v.dx < bounds.maxX && v.dz > bounds.minZ && v.dz < bounds.maxZ;
      const distCenter = Math.hypot(
        v.dx - (bounds.minX + bounds.maxX) * 0.5,
        v.dz - (bounds.minZ + bounds.maxZ) * 0.5,
      );
      const score = (hasRoof ? 100 : 0) + (insideHorizontal ? 30 : 0) - distCenter * 2 - v.dy * 1.5;
      if (score > bestScore) {
        bestScore = score;
        bestPos = new THREE.Vector3(
          v.dx - bounds.offsetX + 0.5,
          v.dy - bounds.offsetY + 1.02,
          v.dz - bounds.offsetZ + 0.5,
        );
      }
    }

    if (bestPos) return bestPos;
    return new THREE.Vector3(0, bounds.sizeY + 0.06, 0);
  }

  /** Step into (or stand up inside) your own or a friend's shared modular ship to walk around its interior deck */
  public enterShipInterior(preferredRemoteShipId?: string): boolean {
    if (this.phase !== 'playing') return false;

    // 1. If currently piloting a remote shared ship, stand up into its interior and release the pilot seat
    if (this.inShip && this.pilotingRemoteShipId) {
      const rs = this.remoteShips.get(this.pilotingRemoteShipId);
      const shipId = this.pilotingRemoteShipId;
      this.inShip = false;
      this.pilotingRemoteShipId = null;
      this.audio.setThrustIntensity(0);
      if (this.isOnlineRoom && this.connected) {
        this.coop.sendShipPilot(shipId, 'release');
      }
      if (!rs) return false;
      this.boardedRemoteShipId = shipId;
      this.inShipInterior = true;
      this.shipLocalVel.set(0, 0, 0);
      this.shipOnGround = true;
      rs.mesh.group.rotation.x = 0;
      rs.mesh.group.rotation.z = 0;
      this.shipLocalPos.copy(this.findShipInteriorSpawnFor(rs.info.blocks, rs.mesh, rs.solidLookup));
      this.lastShipYawForInterior = rs.mesh.group.rotation.y;
      this.yaw = rs.mesh.group.rotation.y;
      this.pitch = -0.04;
      this.audio.playCraft();
      this.showBanner(
        `A bordo da nave de ${rs.info.ownerName}! WASD Caminhar · E Usar Estações · F Pilotar · X Sair`,
      );
      this.emitHud();
      return true;
    }

    // 2. If currently piloting our own ship, stand up inside it (releasing pilot seat so a friend can take over!)
    if (this.inShip && this.activeShip && this.modularShipMesh) {
      this.inShip = false;
      this.inShipInterior = true;
      this.boardedRemoteShipId = null;
      this.shipVel.set(0, 0, 0);
      this.shipPitch = 0;
      this.shipRoll = 0;
      this.shipLocalVel.set(0, 0, 0);
      this.shipOnGround = true;
      this.audio.setThrustIntensity(0);
      const ownId = this.getOwnSharedShipId();
      if (this.isOnlineRoom && this.connected && ownId) {
        this.coop.sendShipPilot(ownId, 'release');
      }
      this.modularShipMesh.group.rotation.order = 'YXZ';
      this.modularShipMesh.group.rotation.set(0, this.shipYaw, 0);
      this.shipLocalPos.copy(
        this.findShipInteriorSpawnFor(this.activeShip.blocks, this.modularShipMesh, this.shipSolidLookup),
      );
      this.lastShipYawForInterior = this.shipYaw;
      this.yaw = this.shipYaw;
      this.pitch = -0.04;
      this.audio.playCraft();
      const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
      this.showBanner(
        `A bordo da ${spec.shortName}! Outro jogador pode assumir o piloto (F) enquanto você caminha aqui dentro!`,
      );
      this.emitHud();
      return true;
    }

    // 3. Standing on foot: check preferred remote ship, nearest remote ship, or own ship
    const nearRemote = preferredRemoteShipId
      ? this.remoteShips.get(preferredRemoteShipId) ?? null
      : this.findNearestRemoteShip();
    const nearOwn = this.isNearOwnShip();

    let pickRemote = false;
    if (nearRemote && !nearOwn) {
      pickRemote = true;
    } else if (nearRemote && nearOwn) {
      const dRem = this.playerPos.distanceTo(nearRemote.mesh.group.position);
      const dOwn = this.playerPos.distanceTo(this.shipPos);
      pickRemote = dRem < dOwn;
    }

    if (pickRemote && nearRemote) {
      this.inShip = false;
      this.pilotingRemoteShipId = null;
      this.boardedRemoteShipId = nearRemote.info.id;
      this.inShipInterior = true;
      this.shipLocalVel.set(0, 0, 0);
      this.shipOnGround = true;
      this.shipLocalPos.copy(
        this.findShipInteriorSpawnFor(nearRemote.info.blocks, nearRemote.mesh, nearRemote.solidLookup),
      );
      this.lastShipYawForInterior = nearRemote.mesh.group.rotation.y;
      this.yaw = nearRemote.mesh.group.rotation.y;
      this.pitch = -0.04;
      this.audio.playCraft();
      const pilotTag = nearRemote.info.pilotName
        ? `Piloto: ${nearRemote.info.pilotName} — caminhe livremente durante o voo!`
        : 'Pressione F na cabine para pilotar ou X para sair!';
      this.showBanner(`Você embarcou na nave de ${nearRemote.info.ownerName}! ${pilotTag}`);
      this.emitHud();
      return true;
    }

    if (nearOwn && this.activeShip && this.modularShipMesh) {
      this.inShip = false;
      this.pilotingRemoteShipId = null;
      this.boardedRemoteShipId = null;
      this.inShipInterior = true;
      this.shipLocalVel.set(0, 0, 0);
      this.shipOnGround = true;
      this.modularShipMesh.group.rotation.set(0, this.shipYaw, 0);
      this.shipLocalPos.copy(
        this.findShipInteriorSpawnFor(this.activeShip.blocks, this.modularShipMesh, this.shipSolidLookup),
      );
      this.lastShipYawForInterior = this.shipYaw;
      this.yaw = this.shipYaw;
      this.pitch = -0.04;
      this.audio.playCraft();
      const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
      const pilotTag =
        this.ownShipPilotName && this.ownShipPilotId !== this.coop.getSelfId()
          ? `Piloto: ${this.ownShipPilotName} — você pode caminhar durante o voo!`
          : 'WASD Caminhar · E Usar Estações/Cabine · F Pilotar · X Sair';
      this.showBanner(`A bordo da ${spec.shortName}! ${pilotTag}`);
      this.emitHud();
      return true;
    }

    this.showBanner('Aproxime-se da sua nave ou da nave de um amigo para entrar no interior (X).');
    return false;
  }

  /** Disembark from the ship interior back into the planet surface or Orbital EVA */
  public exitShipInteriorToWorld(): boolean {
    if (!this.inShipInterior) return false;
    const ctx = this.getInteriorShipContext();
    this.inShipInterior = false;
    this.boardedRemoteShipId = null;
    this.shipInteriorPrompt = null;

    if (!ctx) {
      this.emitHud();
      return true;
    }

    const bounds = ctx.mesh.bounds;
    let exitLocalX = ctx.mesh.boundingRadius + 1.4;
    let exitLocalY = 0.6;
    let exitLocalZ = 0;

    const door = ctx.blocks.find((b) => b.block === BlockId.SHIP_DOOR);
    if (door) {
      const lx = door.dx - bounds.offsetX + 0.5;
      const lz = door.dz - bounds.offsetZ + 0.5;
      const mag = Math.hypot(lx, lz);
      if (mag > 0.2) {
        exitLocalX = lx + (lx / mag) * 1.8;
        exitLocalZ = lz + (lz / mag) * 1.8;
      } else {
        exitLocalX = lx;
        exitLocalZ = lz + 2.0;
      }
      exitLocalY = Math.max(0.2, door.dy - bounds.offsetY);
    }

    const cosY = Math.cos(ctx.yaw);
    const sinY = Math.sin(ctx.yaw);
    const wx = ctx.pos.x + exitLocalX * cosY + exitLocalZ * sinY;
    const wz = ctx.pos.z - exitLocalX * sinY + exitLocalZ * cosY;
    let wy = ctx.pos.y + exitLocalY;

    if (this.playfield === 'orbit' && this.orbitalStation) {
      const ox = this.orbitalStation.dockPos.x;
      const oz = this.orbitalStation.dockPos.z;
      const half = this.orbitalStation.deckHalfSize;
      if (Math.abs(wx - ox) <= half + 2 && Math.abs(wz - oz) <= half + 2) {
        wy = this.orbitalStation.deckY + 0.14;
      }
    } else if (this.playfield === 'planet') {
      const ground = this.world.getTerrainHeight(wx, wz) + 1.05;
      wy = Math.max(ground, wy);
    }

    this.playerPos.set(wx, wy, wz);
    this.playerVel.set(0, 0, 0);
    if (!ctx.isRemote) this.saveModularShipPersistence();
    this.showBanner(
      this.playfield === 'orbit'
        ? 'Você saiu da nave em modo EVA Zero-G! Pressione X perto dela para voltar ao interior.'
        : 'Você saiu da nave. Pressione X perto dela para entrar a pé ou F para pilotar.',
    );
    this.emitHud();
    return true;
  }

  /** Trigger context interaction inside the ship interior (Pilot, Workbench, Cargo, Power Grid, Airlock Exit) */
  public triggerShipInteriorInteract(): boolean {
    if (!this.inShipInterior || !this.shipInteriorPrompt) return false;
    const kind = this.shipInteriorPrompt.kind;
    if (kind === 'pilot') {
      this.toggleSpaceshipMode();
      return true;
    }
    if (kind === 'craft' && this.callbacks.onOpenCraft) {
      this.exitPointerLock();
      this.callbacks.onOpenCraft(true);
      return true;
    }
    if (kind === 'cargo' && this.callbacks.onOpenShipModal) {
      this.exitPointerLock();
      this.callbacks.onOpenShipModal();
      return true;
    }
    if (kind === 'power' && this.callbacks.onOpenPowerGrid) {
      this.exitPointerLock();
      this.callbacks.onOpenPowerGrid();
      return true;
    }
    if (kind === 'clone_chamber') {
      return this.bindShipCloneChamber();
    }
    if (kind === 'exit') {
      return this.exitShipInteriorToWorld();
    }
    return false;
  }

  public toggleSpaceshipMode() {
    if (this.phase !== 'playing') return;

    // 1. Walking inside a ship (own or remote) -> attempt to sit in the pilot seat!
    if (this.inShipInterior) {
      const ctx = this.getInteriorShipContext();
      if (!ctx) return;
      const selfId = this.coop.getSelfId();
      if (ctx.pilotId && ctx.pilotId !== selfId) {
        this.audio.playTierDeny();
        this.showBanner(`${ctx.pilotName || 'Outro jogador'} já está pilotando! Continue caminhando pela nave.`);
        return;
      }
      if (ctx.isRemote) {
        if (this.isOnlineRoom && this.connected && ctx.shipId) {
          this.coop.sendShipPilot(ctx.shipId, 'claim');
          this.showBanner(`Assumindo controle da nave de ${ctx.ownerName}...`);
        }
        return;
      }
      // Own ship: claim pilot seat
      this.inShipInterior = false;
      this.boardedRemoteShipId = null;
      this.pilotingRemoteShipId = null;
      this.shipInteriorPrompt = null;
      this.inShip = true;
      this.shipYaw = this.yaw;
      this.shipPitch = THREE.MathUtils.clamp(this.pitch, -1.22, 1.22);
      this.shipRoll = 0;
      this.shipVel.set(0, 0, 0);
      this.ownShipPilotId = selfId;
      this.ownShipPilotName = this.playerName;
      const ownId = this.getOwnSharedShipId();
      if (this.isOnlineRoom && this.connected && ownId) {
        this.coop.sendShipPilot(ownId, 'claim');
      }
      this.audio.playCraft();
      const spec = SHIP_CLASS_SPECS[ctx.shipClass];
      this.showBanner(`${spec.name} no comando! Voo 3D (X/Y/Z): Mouse/Analógico + WASD · X Andar na Nave · F Sair`);
      this.emitHud();
      return;
    }

    // 2. Currently piloting a remote shared ship -> release seat & disembark!
    if (this.inShip && this.pilotingRemoteShipId) {
      const rs = this.remoteShips.get(this.pilotingRemoteShipId);
      const shipId = this.pilotingRemoteShipId;
      this.inShip = false;
      this.pilotingRemoteShipId = null;
      this.boardedRemoteShipId = null;
      this.remoteShipVel.set(0, 0, 0);
      this.remoteShipPitch = 0;
      this.remoteShipRoll = 0;
      this.audio.setThrustIntensity(0);
      if (this.isOnlineRoom && this.connected) {
        this.coop.sendShipPilot(shipId, 'release');
      }
      if (rs) {
        rs.mesh.group.rotation.order = 'YXZ';
        rs.mesh.group.rotation.set(0, rs.mesh.group.rotation.y, 0);
        const exitOffset = rs.mesh.boundingRadius + 1.8;
        this.playerPos.set(rs.mesh.group.position.x + exitOffset, rs.mesh.group.position.y + 1.4, rs.mesh.group.position.z);
      }
      this.playerVel.set(0, 0, 0);
      this.showBanner('Você soltou o comando da nave compartilhada. Pressione X perto dela para entrar a pé.');
      this.emitHud();
      return;
    }

    // 3. Currently piloting our own ship -> release pilot seat & disembark
    if (this.inShip) {
      this.inShip = false;
      this.shipVel.set(0, 0, 0);
      this.shipPitch = 0;
      this.shipRoll = 0;
      if (this.modularShipMesh) {
        this.modularShipMesh.group.rotation.order = 'YXZ';
        this.modularShipMesh.group.rotation.set(0, this.shipYaw, 0);
      }
      const ownId = this.getOwnSharedShipId();
      if (this.isOnlineRoom && this.connected && ownId) {
        this.coop.sendShipPilot(ownId, 'release');
      }
      this.ownShipPilotId = null;
      this.ownShipPilotName = null;
      const exitOffset = (this.modularShipMesh?.boundingRadius ?? 3) + 1.8;
      if (this.playfield === 'orbit' && this.orbitalStation) {
        const ox = this.orbitalStation.dockPos.x;
        const oz = this.orbitalStation.dockPos.z;
        const half = this.orbitalStation.deckHalfSize;
        if (Math.abs(this.shipPos.x - ox) <= half + 2 && Math.abs(this.shipPos.z - oz) <= half + 2) {
          this.playerPos.set(
            THREE.MathUtils.clamp(this.shipPos.x + exitOffset, ox - half + 1, ox + half - 1),
            this.orbitalStation.deckY + 0.12,
            THREE.MathUtils.clamp(this.shipPos.z, oz - half + 1, oz + half - 1),
          );
        } else {
          this.playerPos.set(this.shipPos.x + exitOffset, this.shipPos.y + 1.2, this.shipPos.z);
        }
      } else {
        this.playerPos.set(this.shipPos.x + exitOffset, this.shipPos.y + 1.4, this.shipPos.z);
      }
      this.playerVel.set(0, 0, 0);
      this.audio.setThrustIntensity(0);
      this.saveModularShipPersistence();
      this.showBanner(
        this.playfield === 'orbit'
          ? `Modo EVA Zero-G: Jetpack Infinito (WASD + Espaço/Shift) · Ctrl/LT: Booster de Velocidade (${this.getMaxJetpackDurationSec().toFixed(1)}s)!`
          : 'Você desembarcou do veículo. Pressione X perto da nave para andar dentro ou B para gerenciar Carga/Combustível.',
      );
      this.emitHud();
      return;
    }

    // 4. Standing near our own assembled ship -> pilot it (if not already piloted by a friend!)
    if (this.activeShip && this.isNearOwnShip()) {
      const selfId = this.coop.getSelfId();
      if (this.ownShipPilotId && this.ownShipPilotId !== selfId) {
        this.enterShipInterior();
        return;
      }
      this.inShip = true;
      this.inShipInterior = false;
      this.boardedRemoteShipId = null;
      this.pilotingRemoteShipId = null;
      this.shipYaw = this.yaw;
      this.shipPitch = THREE.MathUtils.clamp(this.pitch, -1.22, 1.22);
      this.shipRoll = 0;
      this.shipVel.set(0, 0, 0);
      this.ownShipPilotId = selfId;
      this.ownShipPilotName = this.playerName;
      const ownId = this.getOwnSharedShipId();
      if (this.isOnlineRoom && this.connected && ownId) {
        this.coop.sendShipPilot(ownId, 'claim');
      }
      this.audio.playCraft();
      const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
      if (this.activeShip.shipClass === 'hover') {
        this.showBanner(
          `${spec.name} ativo — Mouse/Analógico + WASD · Espaço/Shift (RB/LB) Altura · X Andar na Nave · F Sair`,
        );
      } else if (this.playfield === 'orbit') {
        this.showBanner(
          `${spec.name} em Órbita — Voo 3D (X/Y/Z): Mouse/Analógico + WASD · Ctrl/LT Turbo · O Reentrar · F Sair`,
        );
      } else {
        this.showBanner(
          `${spec.name} em Voo 3D (X/Y/Z) — Mire com Mouse ou Analógico e acelere (W/Stick) · Suba p/ ${ORBIT_EXIT_ALTITUDE_Y}m ou O p/ Órbita`,
        );
      }
      this.emitHud();
      return;
    }

    // 5. Standing near a friend's shared ship -> if unpiloted, claim pilot; if piloted, enter interior to walk aboard!
    const nearRemote = this.findNearestRemoteShip();
    if (nearRemote) {
      if (nearRemote.info.pilotId && nearRemote.info.pilotId !== this.coop.getSelfId()) {
        this.enterShipInterior(nearRemote.info.id);
      } else if (this.isOnlineRoom && this.connected) {
        this.coop.sendShipPilot(nearRemote.info.id, 'claim');
        this.showBanner(`Embarcando como piloto na nave de ${nearRemote.info.ownerName}...`);
      }
      return;
    }

    // 6. Otherwise, check if the player is standing next to a voxel ship they built block-by-block!
    if (this.playfield === 'planet') {
      const buildable = this.world.findNearestBuildableShip(this.playerPos.x, this.playerPos.y, this.playerPos.z, 9.5);
      if (buildable) {
        this.mountNearbyBuildableShip();
        return;
      }
    }

    this.showBanner(
      this.activeShip
        ? 'Aproxime-se do seu veículo/nave para embarcar (F) ou entrar no interior (X).'
        : 'Construa um Planador (HV), Nave Pequena (SV) ou Nave Capital (CV) bloco a bloco na Bancada (C).',
    );
  }

  public sendChat(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (this.isOnlineRoom && this.connected) {
      this.coop.sendChat(trimmed);
    } else {
      this.chatMessages = [
        ...this.chatMessages.slice(-29),
        {
          id: `local_${Date.now()}`,
          sender: this.playerName,
          color: '#38bdf8',
          text: trimmed,
          timestamp: Date.now(),
        },
      ];
      this.callbacks.onChatUpdate(this.chatMessages);
    }
  }

  public switchCoopRoom(roomCode: string, online: boolean) {
    this.roomCode = roomCode.trim().toUpperCase() || 'ALPHA-01';
    this.isOnlineRoom = online;
    if (online) {
      this.coop.connect(this.roomCode, this.playerName, this.planetId);
      this.showBanner(`Conectando à sala ${this.roomCode}...`);
    } else {
      this.coop.disconnect();
      this.clearRemotePlayers();
      this.clearRemoteShips();
      this.connected = false;
      this.emitNetworkUpdate();
      this.showBanner('Modo solo local ativo.');
    }
  }

  // Mobile / Touch Input API
  public setTouchMove(x: number, z: number) {
    this.touchMoveX = x;
    this.touchMoveZ = z;
  }

  public applyLookDelta(dx: number, dy: number) {
    if (this.phase !== 'playing') return;
    this.yaw -= dx * 0.0042;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0042, -1.42, 1.42);
  }

  public setTouchMining(held: boolean) {
    if (this.activeTool === 'weapon') {
      if (held) this.fireWeapon();
      return;
    }
    this.touchMiningHeld = held;
  }

  public triggerPlaceBlock() {
    if (this.phase === 'playing') {
      if (this.tryInteractTargetBlock()) return;
      if (this.nearOrbitalSite) {
        this.collectNearestOrbitalSite();
      } else if (this.nearTomb) {
        this.recoverNearestTomb();
      } else if (this.nearDungeonVault) {
        this.collectNearestDungeonVault();
      } else if (this.nearLootPoi) {
        this.collectNearestPoi();
      } else if (this.nearLevelBench && this.callbacks.onOpenLevelBench) {
        this.exitPointerLock();
        this.callbacks.onOpenLevelBench();
      } else if (this.nearVendor && this.callbacks.onOpenTrade) {
        this.exitPointerLock();
        this.callbacks.onOpenTrade(this.nearVendor.kind);
      } else {
        this.placeSelectedBlock();
      }
    }
  }

  private isPowerBlock(blockId: number): boolean {
    return (
      blockId === BlockId.SOLAR_PANEL ||
      blockId === BlockId.WATER_PUMP ||
      blockId === BlockId.WIND_TURBINE ||
      blockId === BlockId.COAL_GENERATOR ||
      blockId === BlockId.FISSION_REACTOR ||
      blockId === BlockId.FUSION_REACTOR
    );
  }

  private tryInteractTargetBlock(): boolean {
    if (this.inShipInterior) {
      return this.triggerShipInteriorInteract();
    }
    if (this.inShip || !this.currentTarget) return false;
    if (this.currentTarget.blockId === BlockId.STORAGE_CRATE) {
      return this.openStorageAt(this.currentTarget.x, this.currentTarget.y, this.currentTarget.z);
    }
    if (this.currentTarget.blockId === BlockId.CRAFTING_BENCH && this.callbacks.onOpenCraft) {
      this.exitPointerLock();
      this.callbacks.onOpenCraft(true);
      return true;
    }
    if (this.isPowerBlock(this.currentTarget.blockId) && this.callbacks.onOpenPowerGrid) {
      this.exitPointerLock();
      this.callbacks.onOpenPowerGrid();
      return true;
    }
    if (this.currentTarget.blockId === BlockId.SHIPPING_BIN && this.callbacks.onOpenFarm) {
      this.exitPointerLock();
      this.callbacks.onOpenFarm('shipping');
      return true;
    }
    if (this.currentTarget.blockId === BlockId.ARTISAN_KEG && this.callbacks.onOpenFarm) {
      this.exitPointerLock();
      this.callbacks.onOpenFarm('artisan');
      return true;
    }
    if (this.currentTarget.blockId === BlockId.CLONE_CHAMBER) {
      return this.bindBaseCloneChamber(this.currentTarget.x, this.currentTarget.y, this.currentTarget.z);
    }
    return false;
  }

  /** Load solid/nuclear/deuterium fuel into base & ship power generators */
  public loadPowerFuel(kind: 'coal' | 'uranium' | 'deuterium'): boolean {
    if (this.gameMode === 'creative') {
      if (kind === 'coal') this.coalFuelSec = Math.min(3600, this.coalFuelSec + 300);
      else if (kind === 'uranium') this.uraniumFuelSec = Math.min(3600, this.uraniumFuelSec + 420);
      else this.deuteriumWaterSec = Math.min(3600, this.deuteriumWaterSec + 360);
      this.audio.playCraft();
      this.showBanner('Combustível energético recarregado (Modo Criativo)!');
      this.emitHud();
      return true;
    }

    if (kind === 'coal') {
      if (this.countBlock(BlockId.COAL_ORE) < 2) {
        this.audio.playTierDeny();
        this.showBanner('Necessário 2× Carvão Mineral no inventário para abastecer o Gerador a Carvão.');
        return false;
      }
      this.removeBlock(BlockId.COAL_ORE, 2);
      this.coalFuelSec = Math.min(3600, this.coalFuelSec + 180);
      this.audio.playCraft();
      this.showBanner('Gerador a Carvão abastecido (+3 min de queima termoelétrica)!');
    } else if (kind === 'uranium') {
      if (this.countBlock(BlockId.URANIUM_ORE) < 1) {
        this.audio.playTierDeny();
        this.showBanner('Necessário 1× Minério de Urânio no inventário (minere com Extrator Nv. 3).');
        return false;
      }
      this.removeBlock(BlockId.URANIUM_ORE, 1);
      this.uraniumFuelSec = Math.min(3600, this.uraniumFuelSec + 300);
      this.audio.playCraft();
      this.showBanner('Reator de Fissão carregado com Urânio (+5 min de reação nuclear)!');
    } else {
      if (this.waterCount >= 1) {
        this.removeItem(specialToItemId('water'), 1);
      } else if (this.countBlock(BlockId.OXYGEN_ICE) >= 1) {
        this.removeBlock(BlockId.OXYGEN_ICE, 1);
      } else if (!this.powerGridSnapshot.waterSupplyActive) {
        this.audio.playTierDeny();
        this.showBanner('Necessário 1× Garrafa de Água, 1× Gelo O₂ ou uma Bomba Hidrelétrica ativa para extrair Deutério!');
        return false;
      }
      this.deuteriumWaterSec = Math.min(3600, this.deuteriumWaterSec + 240);
      this.audio.playCraft();
      this.showBanner('Reator de Fusão Tokamak abastecido com Água/Deutério (+4 min de plasma)!');
    }
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  /** Water Electrolyzer: uses stored Grid kWh + Water to synthesize Purified Water, Energy Cells, or Hydrogen Orbital Fuel */
  public runElectrolyzer(output: 'water' | 'energy_cell' | 'orbital_fuel'): boolean {
    const baseCostKwh = output === 'water' ? 12 : output === 'energy_cell' ? 18 : 24;
    const costKwh = Math.max(
      4,
      Math.round(baseCostKwh * this.getCrossBubbleBonuses().sindicatoElectroCostMult),
    );
    if (this.gameMode !== 'creative' && this.gridBatteryKwh < costKwh) {
      this.audio.playTierDeny();
      this.showBanner(`Bateria da Rede insuficiente! Necessário ${costKwh} kWh (atual: ${Math.floor(this.gridBatteryKwh)} kWh).`);
      return false;
    }

    if (output === 'water') {
      if (this.gameMode !== 'creative' && !this.powerGridSnapshot.waterSupplyActive && this.countBlock(BlockId.OXYGEN_ICE) < 1) {
        this.audio.playTierDeny();
        this.showBanner('Instale uma Bomba Hidrelétrica perto de água (ou leve 1 Gelo O₂) para purificar água na rede!');
        return false;
      }
      if (this.gameMode !== 'creative' && !this.powerGridSnapshot.waterSupplyActive) {
        this.removeBlock(BlockId.OXYGEN_ICE, 1);
      }
      if (this.gameMode !== 'creative') this.gridBatteryKwh = Math.max(0, this.gridBatteryKwh - costKwh);
      this.addItem(specialToItemId('water'), 2);
      this.audio.playCraft();
      this.showBanner('Eletrólise concluída: +2 Garrafas de Água Purificada!');
    } else if (output === 'energy_cell') {
      if (this.gameMode !== 'creative') this.gridBatteryKwh = Math.max(0, this.gridBatteryKwh - costKwh);
      this.addItem(specialToItemId('energy_cell'), 1);
      this.audio.playCraft();
      this.showBanner('Bateria da Rede condensada: +1 Célula de Energia do Extrator!');
    } else {
      const hasWaterSource = this.powerGridSnapshot.waterSupplyActive || this.waterCount >= 1 || this.countBlock(BlockId.OXYGEN_ICE) >= 1;
      if (this.gameMode !== 'creative' && !hasWaterSource) {
        this.audio.playTierDeny();
        this.showBanner('Hidrogênio Orbital exige Bomba Hidrelétrica ativa, 1 Garrafa de Água ou 1 Gelo O₂.');
        return false;
      }
      if (this.gameMode !== 'creative' && !this.powerGridSnapshot.waterSupplyActive) {
        if (this.waterCount >= 1) this.removeItem(specialToItemId('water'), 1);
        else this.removeBlock(BlockId.OXYGEN_ICE, 1);
      }
      if (this.gameMode !== 'creative') this.gridBatteryKwh = Math.max(0, this.gridBatteryKwh - costKwh);
      this.addItem(specialToItemId('orbital_fuel'), 1);
      this.audio.playCraft();
      this.showBanner('Eletrólise de Hidrogênio: +1 Célula de Combustível Orbital!');
    }
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  public setTouchJump(held: boolean) {
    if (held && !this.touchJumpHeld) {
      this.jumpBufferTimer = 0.14;
    }
    this.touchJumpHeld = held;
  }

  public requestPointerLock() {
    const canvas = this.renderer.domElement;
    if (canvas && canvas.requestPointerLock && !('ontouchstart' in window && navigator.maxTouchPoints > 0)) {
      try {
        const res = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // Fallback drag-to-look remains active
      }
    }
  }

  public exitPointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
  }

  private showBanner(text: string) {
    this.statusBanner = text;
    this.statusBannerTimer = 4.6;
  }

  private getOwnSharedShipId(): string | null {
    const selfId = this.coop.getSelfId();
    return selfId ? `ship_${selfId}` : null;
  }

  private syncOwnShipUpsert() {
    if (!this.isOnlineRoom || !this.connected || !this.activeShip) return;
    const s = this.activeShip;
    this.coop.sendShipUpsert({
      shipClass: s.shipClass,
      planetId: this.planetId,
      playfield: this.playfield,
      x: this.shipPos.x,
      y: this.shipPos.y,
      z: this.shipPos.z,
      yaw: this.shipYaw,
      vx: this.shipVel.x,
      vy: this.shipVel.y,
      vz: this.shipVel.z,
      thrusting: this.inShip && !this.pilotingRemoteShipId && this.shipVel.lengthSq() > 0.4,
      isPiloting: this.inShip && !this.pilotingRemoteShipId,
      blocks: s.blocks,
      hasCraftingBench: Boolean(s.hasCraftingBench),
      hasO2Gen: Boolean(s.hasO2Gen),
      hasHydroponics: Boolean(s.hasHydroponics),
      hasDoor: Boolean(s.hasDoor),
      reactorCount: (s.coalGenCount ?? 0) + (s.fissionCount ?? 0) + (s.fusionCount ?? 0),
      fusionCount: s.fusionCount ?? 0,
      interiorWalkableCount: s.interiorWalkableCount ?? 0,
    });
  }

  private upsertRemoteShip(ship: SharedShipInfo) {
    const existing = this.remoteShips.get(ship.id);
    if (existing) {
      this.scene.remove(existing.mesh.group);
      existing.mesh.dispose();
    }
    const solidLookup = new Map<string, BlockIdValue>();
    for (const v of ship.blocks) {
      solidLookup.set(`${v.dx},${v.dy},${v.dz}`, v.block);
    }
    const shadows = !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows;
    const mesh = createModularShipMesh(
      ship.blocks,
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      shadows,
    );
    mesh.group.position.set(ship.x, ship.y, ship.z);
    mesh.group.rotation.set(0, ship.yaw, 0);
    mesh.group.visible =
      ship.planetId === this.planetId && ship.playfield === this.playfield && this.phase !== 'intro';
    this.scene.add(mesh.group);

    this.remoteShips.set(ship.id, {
      info: { ...ship },
      mesh,
      solidLookup,
      targetPos: new THREE.Vector3(ship.x, ship.y, ship.z),
      targetYaw: ship.yaw,
      vel: new THREE.Vector3(ship.vx, ship.vy, ship.vz),
      thrusting: ship.thrusting,
      lastPacketMs: performance.now(),
    });
  }

  private removeRemoteShip(shipId: string) {
    const existing = this.remoteShips.get(shipId);
    if (!existing) return;
    this.scene.remove(existing.mesh.group);
    existing.mesh.dispose();
    this.remoteShips.delete(shipId);
  }

  private clearRemoteShips() {
    for (const rs of this.remoteShips.values()) {
      this.scene.remove(rs.mesh.group);
      rs.mesh.dispose();
    }
    this.remoteShips.clear();
    if (this.boardedRemoteShipId || this.pilotingRemoteShipId) {
      this.boardedRemoteShipId = null;
      this.pilotingRemoteShipId = null;
      this.inShip = false;
      this.inShipInterior = false;
      this.shipInteriorPrompt = null;
    }
  }

  private findNearestRemoteShip(extraReach = 4.5) {
    let best: (typeof this.remoteShips extends Map<string, infer V> ? V : never) | null = null;
    let bestDist = Infinity;
    for (const rs of this.remoteShips.values()) {
      if (rs.info.planetId !== this.planetId || rs.info.playfield !== this.playfield) continue;
      const reach = rs.mesh.boundingRadius + extraReach;
      const dist = this.playerPos.distanceTo(rs.mesh.group.position);
      if (dist <= reach && dist < bestDist) {
        bestDist = dist;
        best = rs;
      }
    }
    return best;
  }

  private isNearOwnShip(): boolean {
    if (!this.activeShip) return false;
    const reach = (this.modularShipMesh?.boundingRadius ?? 3.5) + 4.5;
    return this.playerPos.distanceTo(this.shipPos) <= reach;
  }

  private isNearAnyShip(): boolean {
    return this.isNearOwnShip() || Boolean(this.findNearestRemoteShip());
  }

  private getInteriorShipContext() {
    if (this.boardedRemoteShipId) {
      const rs = this.remoteShips.get(this.boardedRemoteShipId);
      if (!rs) return null;
      return {
        shipId: rs.info.id,
        blocks: rs.info.blocks,
        mesh: rs.mesh,
        solidLookup: rs.solidLookup,
        pos: rs.mesh.group.position,
        yaw: rs.mesh.group.rotation.y,
        shipClass: rs.info.shipClass,
        ownerName: rs.info.ownerName,
        pilotId: rs.info.pilotId,
        pilotName: rs.info.pilotName,
        isRemote: true,
        hasCraftingBench: rs.info.hasCraftingBench,
        hasO2Gen: rs.info.hasO2Gen,
        hasHydroponics: rs.info.hasHydroponics,
        reactorCount: rs.info.reactorCount,
        fusionCount: rs.info.fusionCount,
      };
    }
    if (this.activeShip && this.modularShipMesh) {
      const s = this.activeShip;
      return {
        shipId: this.getOwnSharedShipId() ?? 'local_ship',
        blocks: s.blocks,
        mesh: this.modularShipMesh,
        solidLookup: this.shipSolidLookup,
        pos: this.shipPos,
        yaw: this.shipYaw,
        shipClass: s.shipClass,
        ownerName: this.playerName,
        pilotId: this.ownShipPilotId,
        pilotName: this.ownShipPilotName,
        isRemote: false,
        hasCraftingBench: Boolean(s.hasCraftingBench),
        hasO2Gen: Boolean(s.hasO2Gen),
        hasHydroponics: Boolean(s.hasHydroponics),
        reactorCount: (s.coalGenCount ?? 0) + (s.fissionCount ?? 0) + (s.fusionCount ?? 0),
        fusionCount: s.fusionCount ?? 0,
      };
    }
    return null;
  }

  private getBoardedShipHud(): BoardedShipHud | null {
    const activeShipId =
      this.inShip && this.pilotingRemoteShipId
        ? this.pilotingRemoteShipId
        : this.inShipInterior
          ? this.boardedRemoteShipId ?? this.getOwnSharedShipId() ?? 'local_ship'
          : this.inShip
            ? this.getOwnSharedShipId() ?? 'local_ship'
            : null;
    if (!activeShipId) return null;

    let crewCount = 1; // include self
    for (const meta of this.remotePlayersMeta.values()) {
      if (meta.aboardShipId === activeShipId) crewCount++;
    }

    if (this.boardedRemoteShipId || this.pilotingRemoteShipId) {
      const id = this.pilotingRemoteShipId ?? this.boardedRemoteShipId!;
      const rs = this.remoteShips.get(id);
      if (!rs) return null;
      return {
        shipId: rs.info.id,
        shipClass: rs.info.shipClass,
        ownerName: rs.info.ownerName,
        pilotName: rs.info.pilotName,
        isRemote: true,
        crewCount,
        shipPowerKw: rs.info.fusionCount * 350 + Math.max(0, rs.info.reactorCount - rs.info.fusionCount) * 110,
      };
    }

    if (!this.activeShip) return null;
    const shipPowerKw =
      this.powerGridSnapshot.context === 'ship' ? this.powerGridSnapshot.totalGenerationKw : 0;
    return {
      shipId: activeShipId,
      shipClass: this.activeShip.shipClass,
      ownerName: this.playerName,
      pilotName: this.inShip ? this.playerName : this.ownShipPilotName,
      isRemote: false,
      crewCount,
      shipPowerKw,
    };
  }

  /** Seamlessly transition a crewmate walking inside a shared ship when the pilot enters Orbit, re-enters a Planet, or warps! */
  private followShipPlayfieldTransition(
    targetPlanet: PlanetId,
    targetPlayfield: PlayfieldType,
    sx: number,
    sy: number,
    sz: number,
  ) {
    if (targetPlanet !== this.planetId) {
      this.saveLocalPlanetEdits();
      this.clearDrones();
      this.clearProjectiles();
      this.planetId = targetPlanet;
      const cfg = PLANETS[targetPlanet];
      this.scene.remove(this.world.group);
      this.world.dispose();
      this.world = new VoxelWorld(
        targetPlanet,
        this.atlas.opaqueMaterial,
        this.atlas.transparentMaterial,
        this.atlas.waterMaterial,
        !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows,
      );
      this.loadLocalPlanetEdits(targetPlanet);
      this.world.buildInitialChunks(sx, sz, QUALITY_SETTINGS[this.quality].renderRadius);
      this.scene.add(this.world.group);

      this.scene.remove(this.sky.group);
      this.sky.dispose();
      this.sky = createCelestialSky(
        QUALITY_SETTINGS[this.quality].starCount,
        cfg.ringPlanetColor,
        cfg.ringColor,
        Boolean(STAR_SYSTEMS[cfg.systemId]?.isBlackHole),
      );
      this.scene.add(this.sky.group);

      if (this.orbitalSpace) {
        this.scene.remove(this.orbitalSpace.group);
        this.orbitalSpace.dispose();
        this.orbitalSpace = null;
      }
      if (targetPlayfield === 'orbit') {
        this.orbitalSpace = createOrbitalSpaceScene(cfg);
        this.scene.add(this.orbitalSpace.group);
      }
      this.playfield = targetPlayfield;
      this.applyPlayfieldVisibility();
      this.syncRegionalPois(true);
      this.rebuildWorldHubsAndTombs();
      if (this.isOnlineRoom) {
        this.coop.sendPlanetSwitch(targetPlanet, sx, sy, sz);
      }
      this.audio.playWarp();
      this.orbitalTransitionText =
        targetPlayfield === 'orbit'
          ? `ÓRBITA DE ${cfg.name.toUpperCase()} (EM TRIPULAÇÃO)`
          : `POUSO EM ${cfg.name.toUpperCase()} (EM TRIPULAÇÃO)`;
      this.orbitalTransitionTimer = 3.2;
      this.emitHud();
      return;
    }

    if (targetPlayfield !== this.playfield) {
      this.clearDrones();
      this.clearProjectiles();
      this.playfield = targetPlayfield;
      if (targetPlayfield === 'orbit' && !this.orbitalSpace) {
        this.orbitalSpace = createOrbitalSpaceScene(PLANETS[this.planetId]);
        this.scene.add(this.orbitalSpace.group);
      }
      this.applyPlayfieldVisibility();
      if (targetPlayfield === 'planet') {
        this.world.updateAround(sx, sz, QUALITY_SETTINGS[this.quality].renderRadius, 5);
        this.syncRegionalPois(true);
      }
      this.audio.playWarp();
      const cfg = PLANETS[this.planetId];
      this.orbitalTransitionText =
        targetPlayfield === 'orbit'
          ? `ENTRANDO EM ÓRBITA DE ${cfg.name.toUpperCase()} (A BORDO)`
          : `REENTRADA ATMOSFÉRICA · ${cfg.name.toUpperCase()} (A BORDO)`;
      this.orbitalTransitionTimer = 3.0;
      this.emitHud();
    }
  }

  private updateRemoteShips(dt: number) {
    const now = performance.now();
    // 1. Update remote shared ships
    for (const rs of this.remoteShips.values()) {
      const sameSpace =
        rs.info.planetId === this.planetId && rs.info.playfield === this.playfield && this.phase !== 'intro';
      rs.mesh.group.visible = sameSpace;
      if (!sameSpace) continue;

      if (this.pilotingRemoteShipId !== rs.info.id) {
        const extrap = Math.min(0.14, Math.max(0, (now - rs.lastPacketMs) / 1000));
        const tx = rs.targetPos.x + rs.vel.x * extrap;
        const ty = rs.targetPos.y + rs.vel.y * extrap;
        const tz = rs.targetPos.z + rs.vel.z * extrap;
        rs.mesh.group.position.x = THREE.MathUtils.damp(rs.mesh.group.position.x, tx, 14, dt);
        rs.mesh.group.position.y = THREE.MathUtils.damp(rs.mesh.group.position.y, ty, 14, dt);
        rs.mesh.group.position.z = THREE.MathUtils.damp(rs.mesh.group.position.z, tz, 14, dt);

        let diff = rs.targetYaw - rs.mesh.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rs.mesh.group.rotation.y += diff * (1 - Math.exp(-14 * dt));
        rs.mesh.group.rotation.x = THREE.MathUtils.damp(rs.mesh.group.rotation.x, 0, 8, dt);
        rs.mesh.group.rotation.z = THREE.MathUtils.damp(rs.mesh.group.rotation.z, 0, 8, dt);

        for (const g of rs.mesh.thrusterGlows) {
          g.visible = rs.thrusting;
          if (rs.thrusting) g.scale.set(1, 1.15 + Math.sin(now * 0.025) * 0.25, 1);
        }
      }
      for (const r of rs.mesh.jumpRings) {
        r.rotation.y += dt * 1.4;
      }
      for (const c of rs.mesh.reactorCores) {
        c.rotation.y += dt * 1.6;
        c.rotation.x += dt * 0.8;
      }
    }

    // 2. If another player is currently piloting OUR OWN ship, smoothly drive our local ship mesh!
    const selfId = this.coop.getSelfId();
    if (
      this.activeShip &&
      this.modularShipMesh &&
      !this.inShip &&
      this.ownShipPilotId &&
      this.ownShipPilotId !== selfId &&
      this.ownShipRemoteLastMs > 0
    ) {
      const extrap = Math.min(0.14, Math.max(0, (now - this.ownShipRemoteLastMs) / 1000));
      const tx = this.ownShipRemoteTargetPos.x + this.ownShipRemoteVel.x * extrap;
      const ty = this.ownShipRemoteTargetPos.y + this.ownShipRemoteVel.y * extrap;
      const tz = this.ownShipRemoteTargetPos.z + this.ownShipRemoteVel.z * extrap;
      this.shipPos.x = THREE.MathUtils.damp(this.shipPos.x, tx, 14, dt);
      this.shipPos.y = THREE.MathUtils.damp(this.shipPos.y, ty, 14, dt);
      this.shipPos.z = THREE.MathUtils.damp(this.shipPos.z, tz, 14, dt);

      let diff = this.ownShipRemoteTargetYaw - this.shipYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.shipYaw += diff * (1 - Math.exp(-14 * dt));

      this.modularShipMesh.group.position.copy(this.shipPos);
      this.modularShipMesh.group.rotation.set(0, this.shipYaw, 0);
      for (const g of this.modularShipMesh.thrusterGlows) {
        g.visible = this.ownShipRemoteThrusting;
        if (this.ownShipRemoteThrusting) g.scale.set(1, 1.15 + Math.sin(now * 0.025) * 0.25, 1);
      }
    }
  }

  private isNearCrashPodO2(): boolean {
    return this.planetId === 'kepler' && this.playerPos.distanceTo(this.wreckPos) <= 6.2;
  }

  private getMissionObjective(): string {
    if (this.playfield === 'orbit') {
      const cfg = PLANETS[this.planetId];
      return `Órbita Real de ${cfg.name} · Atracar na Estação Polaris, minerar Asteroides (Clique Esq) ou apertar O para reentrar`;
    }
    if (this.gameMode === 'creative') {
      return 'Modo Criativo · Construa HVs, SVs, CVs e bases · N salva Blueprints · H Voo · Suba p/ 78m com SV/CV p/ Órbita Real';
    }
    if (this.activeShip) {
      const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
      if (this.activeShip.shipClass === 'hover') {
        return `${spec.name} ativo · Explore a superfície e transporte carga · Construa SV ou CV para sair para o Espaço Orbital`;
      }
      if (this.activeShip.jumpDriveCount <= 0) {
        return `${spec.name} ativa · Decole acima de ${ORBIT_EXIT_ALTITUDE_Y}m p/ Órbita Real · Instale Motor de Salto (B) p/ saltos`;
      }
      if (this.activeShip.jumpFuel <= 0) {
        return `${spec.name} com Motor de Salto · Fabrique Combustível de Salto (C) e abasteça em B`;
      }
      if (this.activeShip.shipClass === 'small') {
        return 'Nave Pequena (SV) pronta · Saia para a Órbita Real (78m / O) ou salte no sistema · Construa uma CV p/ Omicron-Cygnus';
      }
      return 'Nave Capital (CV) Interestelar pronta · Suba para a Órbita Real (78m / O) ou abra o Mapa (M) para saltar entre sistemas';
    }
    if (this.nearbyBuildableShip) {
      const spec = SHIP_CLASS_SPECS[this.nearbyBuildableShip.shipClass];
      if (this.nearbyBuildableShip.readyToMount) {
        return `${spec.name} montável (${this.nearbyBuildableShip.blockCount} blocos) · Pressione F para montar e pilotar!`;
      }
      const missing = Math.max(0, this.nearbyBuildableShip.minThrusters - this.nearbyBuildableShip.thrusterCount);
      return `Construindo ${spec.name} · Acople mais ${missing} Motor(es) Comum(ns) para decolar`;
    }
    if (this.miningTier < 1) {
      return 'Etapa 1/5 · Colete 4 Basalto e 4 Regolito à mão (Clique Esq.) e fabrique a Multiferramenta Nv. 1 em C';
    }
    if (this.miningTier < 2) {
      return 'Etapa 2/5 · Minere minérios ou explore Cápsulas (M) para melhorar a Multiferramenta para Nv. 2';
    }
    if (this.miningTier < 3) {
      return 'Etapa 3/5 · Extraia Titânio e melhore a Multiferramenta para Nv. 3 (Cristais de Plasma) na Bancada (C)';
    }
    return 'Etapa 4/5 · Fabrique Núcleo HV, Cabine SV ou Ponte CV + Motor Comum (C) para explorar planetas e Órbita Real';
  }

  /** Dynamically stream procedural & starter exploration POIs across the immense planetary terrain */
  private syncRegionalPois(force = false) {
    const sx = Math.floor(this.playerPos.x / 180);
    const sz = Math.floor(this.playerPos.z / 180);
    const sectorKey = `${this.planetId}:${sx},${sz}`;
    if (!force && sectorKey === this.lastPoiSectorKey) return;
    this.lastPoiSectorKey = sectorKey;

    if (force) {
      for (const b of this.poiBeacons) {
        this.scene.remove(b.group);
      }
      this.poiBeacons = [];
      this.spawnedPoiGuards.clear();
      this.nearLootPoi = null;
    }

    const defs = getPlanetPoisAround(this.planetId, this.playerPos.x, this.playerPos.z);
    const wantedIds = new Set(defs.map((d) => d.id));

    // Remove beacons from distant sectors
    for (let i = this.poiBeacons.length - 1; i >= 0; i--) {
      if (!wantedIds.has(this.poiBeacons[i].id)) {
        this.scene.remove(this.poiBeacons[i].group);
        this.poiBeacons.splice(i, 1);
      }
    }

    const existingIds = new Set(this.poiBeacons.map((b) => b.id));
    for (const def of defs) {
      if (existingIds.has(def.id)) continue;
      const groundY = this.world.getTerrainHeight(def.x, def.z) + 1;
      const entity = createPoiBeaconModel(
        def.id,
        def.accentColor,
        def.x,
        groundY,
        def.z,
        this.lootedPoiIds.has(def.id),
      );
      this.scene.add(entity.group);
      this.poiBeacons.push(entity);
    }
  }

  /** Dynamically stream procedural Cities & Underground Dungeons around the player on infinite terrain */
  private syncDynamicWorldStructures(force = false) {
    if (this.playfield !== 'planet') return;
    if (
      !force &&
      Math.hypot(
        this.playerPos.x - this.lastDynamicStructPos.x,
        this.playerPos.z - this.lastDynamicStructPos.y,
      ) < 36
    ) {
      return;
    }
    this.lastDynamicStructPos.set(this.playerPos.x, this.playerPos.z);

    // 1. Procedural Planetary Cities (unlimited across sectors)
    const desiredVillages = getPlanetVillagesAround(this.planetId, this.playerPos.x, this.playerPos.z, 1).filter(
      (v) => Math.hypot(v.x - this.playerPos.x, v.z - this.playerPos.z) <= 280,
    );
    const desiredVillageIds = new Set(desiredVillages.map((v) => v.id));

    for (const [id, hub] of this.villageHubs.entries()) {
      if (!desiredVillageIds.has(id) && Math.hypot(hub.centerPos.x - this.playerPos.x, hub.centerPos.z - this.playerPos.z) > 310) {
        this.scene.remove(hub.group);
        hub.dispose();
        this.villageHubs.delete(id);
      }
    }
    for (const vDef of desiredVillages) {
      if (this.villageHubs.has(vDef.id)) continue;
      const hub = createPlanetaryVillageModel(
        vDef.name,
        vDef.x,
        vDef.z,
        (wx, wz) => this.world.getTerrainHeight(wx, wz),
        vDef.id,
      );
      hub.group.visible = this.playfield === 'planet';
      this.scene.add(hub.group);
      this.villageHubs.set(vDef.id, hub);
    }

    // 2. Procedural Underground Dungeons (unlimited across sectors)
    const desiredDungeons = getPlanetDungeonsAround(this.planetId, this.playerPos.x, this.playerPos.z, 1).filter(
      (d) => Math.hypot(d.x - this.playerPos.x, d.z - this.playerPos.z) <= 240,
    );
    const desiredDungeonIds = new Set(desiredDungeons.map((d) => d.id));

    for (let i = this.dungeonVisuals.length - 1; i >= 0; i--) {
      const vis = this.dungeonVisuals[i];
      if (
        vis.id !== this.activeDungeonId &&
        !desiredDungeonIds.has(vis.id) &&
        Math.hypot(vis.def.x - this.playerPos.x, vis.def.z - this.playerPos.z) > 280
      ) {
        this.scene.remove(vis.group);
        vis.dispose();
        this.dungeonVisuals.splice(i, 1);
      }
    }
    const activeVisIds = new Set(this.dungeonVisuals.map((v) => v.id));
    for (const dDef of desiredDungeons) {
      if (activeVisIds.has(dDef.id)) continue;
      const layout = this.world.getDungeonLayout(dDef);
      const vis = createDungeonVisualModel(dDef, layout, this.clearedDungeonIds.has(dDef.id));
      vis.group.visible = this.playfield === 'planet';
      this.scene.add(vis.group);
      this.dungeonVisuals.push(vis);
    }
  }

  /** Build / refresh Planetary Cities, True Orbital Space Scene, Orbital Exploration Sites, Polaris Station & Tech Tombs */
  private rebuildWorldHubsAndTombs() {
    for (const hub of this.villageHubs.values()) {
      this.scene.remove(hub.group);
      hub.dispose();
    }
    this.villageHubs.clear();
    if (this.orbitalStation) {
      this.scene.remove(this.orbitalStation.group);
      this.orbitalStation.dispose();
      this.orbitalStation = null;
    }
    if (this.orbitalSpace) {
      this.scene.remove(this.orbitalSpace.group);
      this.orbitalSpace.dispose();
      this.orbitalSpace = null;
    }
    for (const site of this.orbitalSiteVisuals) {
      this.scene.remove(site.group);
      site.dispose();
    }
    this.orbitalSiteVisuals = [];
    this.spawnedOrbitalSiteGuards.clear();
    this.nearOrbitalSite = null;
    for (const entity of this.tombEntities.values()) {
      this.scene.remove(entity.group);
      entity.dispose();
    }
    this.tombEntities.clear();
    for (const dVis of this.dungeonVisuals) {
      this.scene.remove(dVis.group);
      dVis.dispose();
    }
    this.dungeonVisuals = [];
    this.spawnedDungeonGuards.clear();
    this.activeDungeonId = null;
    this.nearDungeonVault = null;
    this.lastDynamicStructPos.set(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);

    this.orbitalSpace = createOrbitalSpaceScene(PLANETS[this.planetId]);
    this.scene.add(this.orbitalSpace.group);

    this.orbitalStation = createOrbitalStationModel(
      ORBITAL_STATION_POS.x,
      ORBITAL_STATION_POS.y,
      ORBITAL_STATION_POS.z,
      ORBITAL_STATION_POS.name,
    );
    this.scene.add(this.orbitalStation.group);

    for (const siteDef of getPlanetOrbitalSites(this.planetId)) {
      const siteEnt = createOrbitalSiteModel(siteDef, this.exploredOrbitalSiteIds.has(siteDef.id));
      this.scene.add(siteEnt.group);
      this.orbitalSiteVisuals.push(siteEnt);
    }

    const now = Date.now();
    this.techTombs = this.techTombs.filter((t) => t.expiresAt === null || t.expiresAt > now);
    for (const tomb of this.techTombs) {
      if (tomb.planetId !== this.planetId) continue;
      const entity = createTechTombModel(tomb.id, tomb.x + 0.5, tomb.y, tomb.z + 0.5, tomb.expiresAt !== null);
      this.scene.add(entity.group);
      this.tombEntities.set(tomb.id, entity);
    }

    this.syncDynamicWorldStructures(true);
    this.rebuildPlanetCropMeshes();
    this.applyPlayfieldVisibility();
  }

  private updateOrbitalSites(dt: number) {
    this.nearOrbitalSite = null;
    if (this.playfield !== 'orbit') return;

    const refPos = this.inShip ? this.shipPos : this.playerPos;
    let closestDist = Infinity;

    for (const site of this.orbitalSiteVisuals) {
      site.rotator.rotation.y += dt * 0.42;
      site.coreMesh.rotation.y += dt * 1.55;
      site.ringMesh.rotation.z += dt * 0.95;

      const explored = this.exploredOrbitalSiteIds.has(site.id);
      const dist = refPos.distanceTo(site.worldPos);

      // Spawn Zirax orbital guardians when player approaches an un-explored guarded site
      if (
        !explored &&
        site.def.guardians.length > 0 &&
        !this.spawnedOrbitalSiteGuards.has(site.id) &&
        dist < 56
      ) {
        this.spawnedOrbitalSiteGuards.add(site.id);
        const count = site.def.guardians.length;
        site.def.guardians.forEach((arch, idx) => {
          const angle = (idx / Math.max(1, count)) * Math.PI * 2 + 0.4;
          const r = 13 + (idx % 2) * 4;
          const gx = site.def.x + Math.cos(angle) * r;
          const gy = site.def.y + (idx - 0.5) * 4;
          const gz = site.def.z + Math.sin(angle) * r;
          const unit = createDroneModel(this.nextDroneId++, arch, 'piratas');
          this.applyEnemyDifficultyScaling(unit);
          unit.displayName = `${unit.displayName} (Corsário)`;
          unit.orbitalSiteId = site.id;
          unit.provoked = this.modularDifficulty.enemyAggression !== 'passive';
          unit.patrolCenter.set(site.def.x, site.def.y, site.def.z);
          unit.group.position.set(gx, gy, gz);
          this.scene.add(unit.group);
          this.drones.push(unit);
        });
        this.showBanner(`Corsários Piratas detectados em "${site.def.name}"!`);
      }

      const alive = this.drones.filter((d) => d.orbitalSiteId === site.id).length;
      const locked =
        !explored &&
        site.def.guardians.length > 0 &&
        (!this.spawnedOrbitalSiteGuards.has(site.id) || alive > 0);
      site.setSiteState(locked, explored);

      if (!explored && dist <= site.interactRadius && dist < closestDist) {
        closestDist = dist;
        this.nearOrbitalSite = {
          id: site.id,
          name: site.def.name,
          locked,
          guardiansAlive: alive,
        };
      }
    }
  }

  private updateDungeons(dt: number) {
    this.nearDungeonVault = null;
    if (this.playfield !== 'planet') {
      this.activeDungeonId = null;
      return;
    }

    let enteredId: string | null = null;

    for (const vis of this.dungeonVisuals) {
      vis.vaultCore.rotation.y += dt * 1.9;
      vis.vaultRing.rotation.x += dt * 1.05;
      vis.vaultRing.rotation.z += dt * 1.45;

      const cleared = this.clearedDungeonIds.has(vis.id);
      const dx = this.playerPos.x - (vis.def.x + 0.5);
      const dz = this.playerPos.z - (vis.def.z + 0.5);
      const horizDist = Math.hypot(dx, dz);

      const insideChamber =
        Math.abs(dx) <= 9.5 &&
        dz >= -13.5 &&
        dz <= 15.0 &&
        this.playerPos.y <= vis.layout.entranceY + 2.5;
      if (insideChamber) {
        enteredId = vis.id;
      }

      // Spawn dungeon guardians when player enters or nears the underground bunker
      if (!cleared && !this.spawnedDungeonGuards.has(vis.id) && horizDist < 20 && this.playerPos.y <= vis.layout.entranceY + 4) {
        this.spawnedDungeonGuards.add(vis.id);
        const count = vis.def.guardians.length;
        const dungeonFaction: FactionId = this.isStarterPlanet()
          ? this.getCurrentStarSystemConfig().controllingFaction
          : 'piratas';
        vis.def.guardians.forEach((arch, idx) => {
          const angle = (idx / Math.max(1, count)) * Math.PI * 2 + 0.5;
          const radius = count === 1 ? 0 : 2.8;
          const gx = vis.def.x + 0.5 + Math.cos(angle) * radius;
          const gz = vis.def.z + 0.5 + Math.sin(angle) * radius;
          const floorY = vis.layout.floorY + 1;
          const unit = createDroneModel(this.nextDroneId++, arch, dungeonFaction);
          this.applyEnemyDifficultyScaling(unit);
          unit.displayName = `${unit.displayName} (Guardião)`;
          unit.dungeonId = vis.id;
          unit.dungeonFloorY = floorY;
          unit.provoked =
            dungeonFaction === 'piratas'
              ? this.modularDifficulty.enemyAggression !== 'passive'
              : isFactionHostileToPlayer(dungeonFaction, this.factionStandings);
          unit.patrolCenter.set(vis.def.x + 0.5, floorY, vis.def.z + 0.5);
          unit.group.position.set(gx, unit.grounded ? floorY : floorY + 2.2, gz);
          this.scene.add(unit.group);
          this.drones.push(unit);
        });
      }

      // Reset un-cleared dungeon guardians if player completely leaves the area (> 48m)
      if (!cleared && this.spawnedDungeonGuards.has(vis.id) && horizDist > 48) {
        for (let i = this.drones.length - 1; i >= 0; i--) {
          if (this.drones[i].dungeonId === vis.id) {
            this.scene.remove(this.drones[i].group);
            this.drones.splice(i, 1);
          }
        }
        this.spawnedDungeonGuards.delete(vis.id);
      }

      const alive = this.drones.filter((d) => d.dungeonId === vis.id).length;
      const locked = !cleared && (!this.spawnedDungeonGuards.has(vis.id) || alive > 0);
      vis.setVaultState(locked, cleared);

      if (!cleared && !this.inShip && this.playerPos.distanceTo(vis.vaultWorldPos) <= 4.3) {
        this.nearDungeonVault = {
          id: vis.id,
          name: vis.def.name,
          locked,
          guardiansAlive: alive,
        };
      }
    }

    if (enteredId && enteredId !== this.activeDungeonId) {
      const enteredVis = this.dungeonVisuals.find((v) => v.id === enteredId);
      if (enteredVis) {
        this.audio.playDungeonEnter();
        const cleared = this.clearedDungeonIds.has(enteredId);
        this.showBanner(
          cleared
            ? `Masmorra "${enteredVis.def.name}" — Cofre já saqueado.`
            : `Você entrou em "${enteredVis.def.name}" (Nv. ${enteredVis.def.tier})! Derrote os guardiões para destravar o Cofre!`,
        );
      }
    }
    this.activeDungeonId = enteredId;
  }

  private updateWorldHubsAndTombs(dt: number) {
    const now = Date.now();
    let expiredAny = false;
    for (let i = this.techTombs.length - 1; i >= 0; i--) {
      const t = this.techTombs[i];
      if (t.expiresAt !== null && now >= t.expiresAt) {
        const ent = this.tombEntities.get(t.id);
        if (ent) {
          this.scene.remove(ent.group);
          ent.dispose();
          this.tombEntities.delete(t.id);
        }
        this.techTombs.splice(i, 1);
        expiredAny = true;
      }
    }
    if (expiredAny) {
      this.saveTombsPersistence();
      this.showBanner('Um Túmulo Tecnológico expirou após 24 minutos!');
    }

    // Animate & detect proximity to active Tech Tombs (planetary surface only)
    this.nearTomb = null;
    if (this.playfield === 'planet') {
      for (const t of this.techTombs) {
        if (t.planetId !== this.planetId) continue;
        const ent = this.tombEntities.get(t.id);
        if (ent) {
          ent.holoCore.rotation.y += dt * 1.8;
          ent.ringMesh.rotation.z += dt * 1.4;
          const dist = this.playerPos.distanceTo(ent.worldPos);
          if (dist <= 4.8 && !this.inShip) {
            const totalItems =
              Object.values(t.inventory).reduce((s, n) => s + n, 0) +
              t.waterCount +
              t.foodCount +
              t.ammoCount +
              t.energyCellCount +
              t.orbitalFuelCells +
              t.jumpFuelCells +
              t.angelitas;
            this.nearTomb = {
              id: t.id,
              planetId: t.planetId,
              x: t.x,
              y: t.y,
              z: t.z,
              totalItems,
              angelitas: t.angelitas,
              expiresAt: t.expiresAt,
              remainingMs: t.expiresAt !== null ? Math.max(0, t.expiresAt - now) : null,
              distance: Math.round(dist),
            };
          }
        }
      }
    }

    // Animate Planetary Cities (Planet) OR Orbital Space, Polaris Station & Orbital Exploration Sites (True Orbit)
    this.nearVendor = null;
    this.nearLevelBench = false;

    if (this.playfield === 'planet') {
      let bestVendorDist = Infinity;
      for (const hub of this.villageHubs.values()) {
        hub.benchCrystal.rotation.y += dt * 1.6;
        hub.benchRing.rotation.z += dt * 1.2;
        if (!this.inShip) {
          const distBench = this.playerPos.distanceTo(hub.levelBenchPos);
          if (distBench <= 4.2) {
            this.nearLevelBench = true;
          }
          const distVendor = this.playerPos.distanceTo(hub.vendorSpot);
          if (distVendor <= 12.5 && distVendor < bestVendorDist) {
            bestVendorDist = distVendor;
            this.nearVendor = {
              kind: 'village',
              name: hub.name,
              vendorTitle: 'Vendedores da Cidade Colonial',
            };
          }
        }
      }
    }

    if (this.playfield === 'orbit') {
      if (this.orbitalSpace) {
        this.orbitalSpace.planetGlobe.rotation.y += dt * 0.008;
        this.orbitalSpace.cloudSphere.rotation.y += dt * 0.012;
        for (const ast of this.orbitalSpace.asteroids) {
          if (ast.depleted) continue;
          ast.group.rotation.y += ast.rotSpeed.y * dt;
          ast.group.rotation.x += ast.rotSpeed.x * dt;
        }
      }

      if (this.orbitalStation) {
        this.orbitalStation.habitatRing.rotation.z += dt * 0.25;
        this.orbitalStation.benchCrystal.rotation.y += dt * 1.6;
        this.orbitalStation.benchRing.rotation.z += dt * 1.2;

        const refPos = this.inShip ? this.shipPos : this.playerPos;
        if (!this.inShip && this.playerPos.distanceTo(this.orbitalStation.levelBenchPos) <= 4.5) {
          this.nearLevelBench = true;
        }
        const distStation = refPos.distanceTo(this.orbitalStation.dockPos);
        if (distStation <= (this.inShip ? 32 : 18)) {
          this.nearVendor = {
            kind: 'orbital',
            name: ORBITAL_STATION_POS.name,
            vendorTitle: 'Comércio Orbital Polaris',
          };
        }
      }

      this.updateOrbitalSites(dt);
    } else {
      this.nearOrbitalSite = null;
    }

    this.updateDungeons(dt);
    this.nearCraftingBench = this.isNearCraftingBench();
  }

  private loadSettingsPersistence() {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const savedDiff: DifficultyLevel =
        parsed.difficulty === 'light' ||
        parsed.difficulty === 'balanced' ||
        parsed.difficulty === 'hard' ||
        parsed.difficulty === 'custom'
          ? parsed.difficulty
          : 'balanced';
      this.modularDifficulty = normalizeModularDifficulty(parsed.modularDifficulty, savedDiff);
      this.difficulty = detectDifficultyPreset(this.modularDifficulty);
      if (typeof parsed.dayCycleMinutes === 'number' && parsed.dayCycleMinutes >= 2 && parsed.dayCycleMinutes <= 60) {
        this.dayCycleMinutes = Math.round(parsed.dayCycleMinutes);
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveSettingsPersistence() {
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          difficulty: this.difficulty,
          modularDifficulty: this.modularDifficulty,
          dayCycleMinutes: this.dayCycleMinutes,
        }),
      );
    } catch {
      // Ignore storage errors
    }
  }

  private loadProgressionPersistence() {
    try {
      const raw = localStorage.getItem(PROGRESSION_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.playerLevel === 'number' && parsed.playerLevel >= 1) this.playerLevel = parsed.playerLevel;
      if (typeof parsed.playerXp === 'number' && parsed.playerXp >= 0) this.playerXp = parsed.playerXp;
      if (typeof parsed.credits === 'number' && parsed.credits >= 0) this.credits = parsed.credits;
      if (Array.isArray(parsed.unlockedSkills)) {
        this.unlockedSkills = new Set(
          parsed.unlockedSkills.filter((id: unknown): id is string => typeof id === 'string'),
        );
      }
      if (Array.isArray(parsed.unlockedTechs)) {
        this.unlockedTechs = new Set(
          parsed.unlockedTechs.filter((id: unknown): id is string => typeof id === 'string'),
        );
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveProgressionPersistence() {
    this.scheduleSlotPersist();
  }

  private saveTombsPersistence() {
    this.scheduleSlotPersist();
  }

  private resetFarmStateForNewGame() {
    this.plantedCrops.clear();
    this.farmAnimals.clear();
    this.farmPantry.clear();
    this.artisanMachines.clear();
    this.farmCalendar = createDefaultFarmCalendar();
    this.ensureStarterHomesteadKeg();
    this.rebuildPlanetCropMeshes();
    this.saveCropsPersistence();
  }

  private ensureStarterHomesteadKeg() {
    if (!this.artisanMachines.has('homestead-keg-1')) {
      this.artisanMachines.set('homestead-keg-1', {
        id: 'homestead-keg-1',
        planetId: 'kepler',
        x: 0,
        y: 0,
        z: 0,
        inputProduceId: null,
        outputProduceId: null,
        outputQuality: 'normal',
        progress: 0,
        durationSec: 45,
      });
    }
  }

  private syncPlanetArtisanKegsFromWorld() {
    if (!this.world) return;
    this.ensureStarterHomesteadKeg();
    for (const rawKey of this.world.artisanKegs) {
      const [xs, ys, zs] = rawKey.split(',');
      const x = Number(xs);
      const y = Number(ys);
      const z = Number(zs);
      const id = `keg:${this.planetId}:${x},${y},${z}`;
      if (!this.artisanMachines.has(id)) {
        this.artisanMachines.set(id, {
          id,
          planetId: this.planetId,
          x,
          y,
          z,
          inputProduceId: null,
          outputProduceId: null,
          outputQuality: 'normal',
          progress: 0,
          durationSec: 45,
        });
      }
    }
  }

  private loadCropsPersistence() {
    try {
      const raw = localStorage.getItem(CROPS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.plantedCrops.clear();
          for (const item of parsed) {
            const clean = sanitizePlantedCrop(item);
            if (clean) this.plantedCrops.set(clean.key, clean);
          }
        }
      }
      const rawFarm = localStorage.getItem(FARM_STATE_STORAGE_KEY);
      if (rawFarm) {
        const parsedFarm = JSON.parse(rawFarm) as {
          calendar?: unknown;
          animals?: unknown[];
          artisanMachines?: unknown[];
          pantry?: unknown[];
        };
        if (parsedFarm && typeof parsedFarm === 'object') {
          this.farmCalendar = sanitizeFarmCalendar(parsedFarm.calendar);
          if (Array.isArray(parsedFarm.animals)) {
            this.farmAnimals.clear();
            for (const a of parsedFarm.animals) {
              const cleanA = sanitizeFarmAnimal(a);
              if (cleanA) this.farmAnimals.set(cleanA.id, cleanA);
            }
          }
          if (Array.isArray(parsedFarm.artisanMachines)) {
            this.artisanMachines.clear();
            for (const m of parsedFarm.artisanMachines) {
              const cleanM = sanitizeArtisanMachine(m);
              if (cleanM) this.artisanMachines.set(cleanM.id, cleanM);
            }
          }
          if (Array.isArray(parsedFarm.pantry)) {
            this.farmPantry.clear();
            for (const p of parsedFarm.pantry) {
              if (!p || typeof p !== 'object') continue;
              const obj = p as Record<string, unknown>;
              if (
                typeof obj.produceId === 'string' &&
                obj.produceId in FARM_PRODUCE_DEFS &&
                Number(obj.count) > 0
              ) {
                const q: CropQuality =
                  obj.quality === 'silver' || obj.quality === 'gold' || obj.quality === 'iridium'
                    ? obj.quality
                    : 'normal';
                this.farmPantry.set(`${obj.produceId}:${q}`, {
                  produceId: obj.produceId as FarmProduceId,
                  quality: q,
                  count: Math.trunc(Number(obj.count)),
                });
              }
            }
          }
        }
      }
      this.ensureStarterHomesteadKeg();
    } catch {
      this.ensureStarterHomesteadKeg();
    }
  }

  private saveCropsPersistence() {
    this.cropDirty = false;
    this.scheduleSlotPersist();
  }

  private rebuildPlanetCropMeshes() {
    for (const ent of this.cropEntities.values()) {
      this.scene.remove(ent.group);
      ent.dispose();
    }
    this.cropEntities.clear();

    for (const crop of this.plantedCrops.values()) {
      if (crop.planetId !== this.planetId) continue;
      const stage = getCropStage(crop.progress);
      const ent = createCropVisualModel(
        crop.key,
        crop.cropId,
        crop.x,
        crop.y,
        crop.z,
        stage,
        crop.watered || crop.onHydroponics,
      );
      ent.group.visible = this.playfield === 'planet';
      this.scene.add(ent.group);
      this.cropEntities.set(crop.key, ent);
    }

    this.rebuildPlanetFarmAnimalMeshes();
    this.syncPlanetArtisanKegsFromWorld();
  }

  private rebuildPlanetFarmAnimalMeshes() {
    for (const ent of this.farmAnimalEntities.values()) {
      this.scene.remove(ent.group);
      ent.dispose();
    }
    this.farmAnimalEntities.clear();

    for (const animal of this.farmAnimals.values()) {
      if (animal.planetId !== this.planetId) continue;
      const ent = createFarmAnimalModel(animal);
      ent.group.visible = this.playfield === 'planet';
      this.scene.add(ent.group);
      this.farmAnimalEntities.set(animal.id, ent);
    }
  }

  private addFarmProduceToPantry(produceId: FarmProduceId, quality: CropQuality, count: number) {
    if (count <= 0) return;
    const key = `${produceId}:${quality}`;
    const existing = this.farmPantry.get(key);
    if (existing) {
      existing.count += count;
    } else {
      this.farmPantry.set(key, { produceId, quality, count });
    }
  }

  private removeFarmProduceFromPantry(produceId: FarmProduceId, quality: CropQuality, count: number): boolean {
    const key = `${produceId}:${quality}`;
    const existing = this.farmPantry.get(key);
    if (!existing || existing.count < count) return false;
    existing.count -= count;
    if (existing.count <= 0) {
      this.farmPantry.delete(key);
    }
    return true;
  }

  private addFarmXp(amount: number) {
    if (amount <= 0) return;
    this.farmCalendar.farmXp += amount;
    while (this.farmCalendar.farmLevel < 10) {
      const needed = getFarmXpForNextLevel(this.farmCalendar.farmLevel);
      if (this.farmCalendar.farmXp < needed) break;
      this.farmCalendar.farmXp -= needed;
      this.farmCalendar.farmLevel += 1;
      this.audio.playShipComplete();
      this.showBanner(
        `Nível de Fazendeiro ${this.farmCalendar.farmLevel}! Maior qualidade nas colheitas e bônus de venda na Caixa de Expedição!`,
      );
    }
  }

  private isCropCoveredBySprinkler(crop: PlantedCropData): { covered: boolean; iridium: boolean } {
    for (const rawKey of this.world.iridiumSprinklers) {
      const [xs, ys, zs] = rawKey.split(',');
      const dx = Math.abs(crop.x - Number(xs));
      const dy = Math.abs(crop.y - Number(ys));
      const dz = Math.abs(crop.z - Number(zs));
      if (dx <= 2 && dz <= 2 && dy <= 2) return { covered: true, iridium: true };
    }
    for (const rawKey of this.world.sprinklers) {
      const [xs, ys, zs] = rawKey.split(',');
      const dx = Math.abs(crop.x - Number(xs));
      const dy = Math.abs(crop.y - Number(ys));
      const dz = Math.abs(crop.z - Number(zs));
      if (dx <= 1 && dz <= 1 && dy <= 2) return { covered: true, iridium: false };
    }
    return { covered: false, iridium: false };
  }

  private isCropProtectedByScarecrow(crop: PlantedCropData): boolean {
    if (!this.world) return false;
    return this.world.isNearBlockSet(this.world.scarecrows, crop.x + 0.5, crop.y, crop.z + 0.5, 8.5);
  }

  private isCropInSeason(crop: PlantedCropData): boolean {
    if (crop.onHydroponics) return true; // Hydroponics = Stardew Greenhouse!
    return CROP_DEFS[crop.cropId].seasons.includes(this.farmCalendar.season);
  }

  private isCropAutoIrrigated(crop: PlantedCropData): boolean {
    if (crop.onHydroponics) return true;
    const soilBlock = this.world.getBlock(crop.x, crop.y - 1, crop.z);
    if (soilBlock === BlockId.HYDROPONICS) {
      crop.onHydroponics = true;
      return true;
    }
    if (soilBlock === BlockId.FARMLAND) {
      crop.onFarmland = true;
    }
    if (this.farmCalendar.weather === 'rain') {
      return true;
    }
    const spr = this.isCropCoveredBySprinkler(crop);
    if (spr.covered) return true;
    if (this.world.isNearWater(crop.x + 0.5, crop.y - 0.5, crop.z + 0.5, 4.8)) {
      return true;
    }
    if (this.world.isNearBlockSet(this.world.waterPumps, crop.x + 0.5, crop.y, crop.z + 0.5, 7.5)) {
      return true;
    }
    return false;
  }

  private updateCrops(dt: number, isNight: boolean) {
    // Advance Stardew Farm Calendar (1 farm day every 240s of active gameplay, or manually via "Dormir")
    this.farmCalendar.dayProgressAcc += dt;
    if (this.farmCalendar.dayProgressAcc >= 240) {
      this.farmCalendar.dayProgressAcc = 0;
      this.advanceFarmDay(true);
    }

    // Artisan Kegs ferment continuously even while exploring other planets or orbit!
    this.updateArtisanMachines(dt);

    if (this.playfield !== 'planet') {
      this.targetedCrop = null;
      this.targetedAnimal = null;
      return;
    }

    const nowSec = performance.now() * 0.001;
    const levelSpeedBonus = 1 + (this.farmCalendar.farmLevel - 1) * 0.04;
    const powerFarmSpeedMult = this.getCrossBubbleBonuses().powerToFarmSpeedMult;
    const weatherMult =
      this.farmCalendar.weather === 'starbreeze'
        ? 1.25
        : this.farmCalendar.weather === 'sunny' && !isNight
          ? 1.15
          : 1.0;

    for (const crop of this.plantedCrops.values()) {
      if (crop.planetId !== this.planetId) continue;

      const autoIrrigated = this.isCropAutoIrrigated(crop);
      const effectiveWatered = crop.watered || autoIrrigated;
      if (autoIrrigated && !crop.watered) {
        crop.watered = true;
      }

      const def = CROP_DEFS[crop.cropId];
      const inSeason = this.isCropInSeason(crop);
      const winterDormant =
        this.farmCalendar.season === 'winter' && !inSeason && !crop.onHydroponics;

      if (crop.progress < 1 && !winterDormant) {
        const hasLight =
          !isNight ||
          crop.onHydroponics ||
          this.world.isNearBlockSet(this.world.lamps, crop.x + 0.5, crop.y + 0.5, crop.z + 0.5, 7.5);
        const spr = this.isCropCoveredBySprinkler(crop);
        const gridBoost = crop.onHydroponics || spr.covered || crop.onFarmland ? powerFarmSpeedMult : 1.0;
        const speedMult =
          (effectiveWatered ? 2.15 : 0.78) *
          (crop.onHydroponics ? 1.55 : crop.onFarmland ? 1.4 : 1.0) *
          (inSeason ? 1.35 : 0.65) *
          (crop.fertilizer === 'speed' ? 1.45 : 1.0) *
          (spr.iridium ? 1.2 : 1.0) *
          gridBoost *
          weatherMult *
          levelSpeedBonus *
          (hasLight ? 1.15 : 0.6);

        const baseDuration =
          crop.hasHarvestedOnce && def.regrowSeconds ? def.regrowSeconds : def.growthSeconds;
        crop.progress = Math.min(1, crop.progress + (dt * speedMult) / baseDuration);
        this.cropDirty = true;
      }

      const ent = this.cropEntities.get(crop.key);
      if (ent) {
        const stage = getCropStage(crop.progress);
        updateCropVisualModel(ent, stage, effectiveWatered);
        if (stage >= 3) {
          ent.matureGroup.position.y = Math.sin(nowSec * 3.0 + crop.x * 0.7 + crop.z * 0.5) * 0.035;
          ent.matureGroup.rotation.y = Math.sin(nowSec * 1.4 + crop.x) * 0.14;
        } else {
          ent.matureGroup.position.y = 0;
          ent.matureGroup.rotation.y = 0;
        }
      }
    }

    this.updateFarmAnimals(dt, nowSec);
    this.updateTargetedCrop();

    if (this.cropDirty) {
      this.cropSaveAcc += dt;
      if (this.cropSaveAcc >= 8) {
        this.cropSaveAcc = 0;
        this.saveCropsPersistence();
      }
    }
  }

  private updateArtisanMachines(dt: number) {
    const levelMult =
      (1 + (this.farmCalendar.farmLevel - 1) * 0.05) *
      this.getCrossBubbleBonuses().powerToFarmSpeedMult;
    for (const m of this.artisanMachines.values()) {
      if (m.inputProduceId && m.outputProduceId && m.progress < 1) {
        m.progress = Math.min(1, m.progress + (dt * levelMult) / Math.max(10, m.durationSec));
        this.cropDirty = true;
      }
    }
  }

  private updateFarmAnimals(dt: number, nowSec: number) {
    let bestAnimal: FarmAnimalData | null = null;
    let bestDist = 5.4;
    this.camera.getWorldDirection(_vec3A);

    for (const animal of this.farmAnimals.values()) {
      if (animal.planetId !== this.planetId) continue;
      const spec = FARM_ANIMAL_SPECS[animal.species];

      // Produce progress (eggs, milk, wool, truffles)
      if (!animal.produceReady) {
        const hearts = getAnimalHearts(animal.friendship);
        const speedMult = (animal.fedToday ? 2.2 : 0.75) * (1 + hearts * 0.14);
        animal.produceProgress = Math.min(
          1,
          animal.produceProgress + (dt * speedMult) / spec.produceSeconds,
        );
        if (animal.produceProgress >= 1) {
          animal.produceReady = true;
        }
        this.cropDirty = true;
      }

      const ent = this.farmAnimalEntities.get(animal.id);
      if (!ent) continue;

      // Gentle Stardew pasture wandering on surface
      ent.wanderTimer -= dt;
      if (ent.wanderTimer <= 0) {
        ent.wanderTimer = 3.2 + Math.random() * 5.0;
        const angle = Math.random() * Math.PI * 2;
        const radius = 2.0 + Math.random() * 5.5;
        ent.targetX = animal.x + Math.cos(angle) * radius;
        ent.targetZ = animal.z + Math.sin(angle) * radius;
      }

      const dx = ent.targetX - animal.x;
      const dz = ent.targetZ - animal.z;
      const distSq = dx * dx + dz * dz;
      let isWalking = false;

      if (distSq > 0.16) {
        const dist = Math.sqrt(distSq);
        const speed = animal.species === 'chicken' ? 1.35 : 0.95;
        const step = Math.min(dist, speed * dt);
        const nx = animal.x + (dx / dist) * step;
        const nz = animal.z + (dz / dist) * step;
        const groundY = this.world.getTerrainHeight(Math.floor(nx), Math.floor(nz)) + 1;
        const blockBelow = this.world.getBlock(Math.floor(nx), groundY - 1, Math.floor(nz));
        if (blockBelow !== BlockId.WATER && Math.abs(groundY - animal.y) <= 2.1) {
          animal.x = nx;
          animal.z = nz;
          animal.y = THREE.MathUtils.lerp(animal.y, groundY, Math.min(1, dt * 8));
          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - ent.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ent.yaw += diff * Math.min(1, dt * 6);
          isWalking = true;
        } else {
          ent.targetX = animal.x;
          ent.targetZ = animal.z;
          ent.wanderTimer = 1.2;
        }
      }

      updateFarmAnimalModel(ent, animal, nowSec, dt, isWalking);

      // Ray-proximity aiming check so player can press E to pet/feed/collect in 3D!
      if (!this.inShip && !this.inShipInterior) {
        _vec3B.copy(ent.worldPos).sub(this.camera.position);
        const proj = _vec3B.dot(_vec3A);
        if (proj >= 0.4 && proj <= bestDist) {
          const perpSq = _vec3B.lengthSq() - proj * proj;
          if (perpSq <= 0.72) {
            bestDist = proj;
            bestAnimal = animal;
          }
        }
      }
    }

    if (!bestAnimal) {
      this.targetedAnimal = null;
    } else {
      const spec = FARM_ANIMAL_SPECS[bestAnimal.species];
      this.targetedAnimal = {
        id: bestAnimal.id,
        name: bestAnimal.name,
        species: bestAnimal.species,
        speciesLabel: spec.name,
        hearts: getAnimalHearts(bestAnimal.friendship),
        pettedToday: bestAnimal.pettedToday,
        fedToday: bestAnimal.fedToday,
        produceReady: bestAnimal.produceReady,
        produceName: spec.produceName,
        producePct: Math.round(bestAnimal.produceProgress * 100),
        accentColor: spec.accentColor,
      };
    }
  }

  private updateTargetedCrop() {
    if (this.playfield !== 'planet' || this.inShip || this.inShipInterior) {
      this.targetedCrop = null;
      return;
    }

    let found: PlantedCropData | null = null;
    if (this.currentTarget) {
      const aboveKey = makeCropKey(
        this.planetId,
        this.currentTarget.x,
        this.currentTarget.y + 1,
        this.currentTarget.z,
      );
      found = this.plantedCrops.get(aboveKey) || null;
      if (!found) {
        const adjKey = makeCropKey(
          this.planetId,
          this.currentTarget.x + this.currentTarget.nx,
          this.currentTarget.y + this.currentTarget.ny,
          this.currentTarget.z + this.currentTarget.nz,
        );
        found = this.plantedCrops.get(adjKey) || null;
      }
    }

    // Fallback: ray-proximity check so aiming directly at the 3D plant mesh works smoothly
    if (!found && this.cropEntities.size > 0) {
      this.camera.getWorldDirection(_vec3A);
      let bestDist = 5.2;
      for (const ent of this.cropEntities.values()) {
        _vec3B.copy(ent.worldPos).sub(this.camera.position);
        const proj = _vec3B.dot(_vec3A);
        if (proj < 0.3 || proj > bestDist) continue;
        const perpSq = _vec3B.lengthSq() - proj * proj;
        if (perpSq <= 0.36) {
          const data = this.plantedCrops.get(ent.key);
          if (data) {
            bestDist = proj;
            found = data;
          }
        }
      }
    }

    if (!found) {
      this.targetedCrop = null;
      return;
    }

    const def = CROP_DEFS[found.cropId];
    this.targetedCrop = {
      key: found.key,
      cropName: def.name,
      progressPct: Math.min(100, Math.round(found.progress * 100)),
      mature: found.progress >= 1,
      watered: found.watered || found.onHydroponics,
      onHydroponics: found.onHydroponics,
      onFarmland: Boolean(found.onFarmland),
      fertilizer: found.fertilizer,
      regrows: Boolean(def.regrowSeconds),
      inSeason: this.isCropInSeason(found),
      scarecrowProtected: this.isCropProtectedByScarecrow(found),
      accentColor: def.fruitColor,
    };
  }

  private removeCropAt(x: number, y: number, z: number, refundSeed = false) {
    const key = makeCropKey(this.planetId, x, y, z);
    const crop = this.plantedCrops.get(key);
    if (!crop) return;
    const def = CROP_DEFS[crop.cropId];
    if (crop.progress >= 1) {
      this.harvestCrop(crop);
      return;
    }
    this.plantedCrops.delete(key);
    const ent = this.cropEntities.get(key);
    if (ent) {
      this.scene.remove(ent.group);
      ent.dispose();
      this.cropEntities.delete(key);
    }
    if (refundSeed) {
      this.addItem(specialToItemId(def.seedId), 1);
    }
    this.saveCropsPersistence();
  }

  private harvestCrop(crop: PlantedCropData): boolean {
    const def = CROP_DEFS[crop.cropId];
    const summary: string[] = [];
    const scarecrowProtected = this.isCropProtectedByScarecrow(crop);
    const inSeason = this.isCropInSeason(crop);

    // 1) Stardew Quality Produce stored in Farm Pantry (ready for Shipping Bin or Artisan Keg!)
    const quality = rollHarvestQuality({
      farmLevel: this.farmCalendar.farmLevel,
      fertilizer: crop.fertilizer,
      scarecrowProtected,
      inSeason,
      weather: this.farmCalendar.weather,
    });
    const yieldCount =
      def.harvestYieldMin +
      Math.floor(Math.random() * Math.max(1, def.harvestYieldMax - def.harvestYieldMin + 1));
    this.addFarmProduceToPantry(def.produceId, quality, yieldCount);
    const qMeta = QUALITY_META[quality];
    summary.push(`+${yieldCount} ${def.shortName}${qMeta.stars ? ` ${qMeta.stars}` : ''}`);

    // 2) Survival resources (blocks & consumables)
    if (def.harvestBlocks) {
      for (const b of def.harvestBlocks) {
        this.addBlock(b.block, b.count);
        summary.push(`+${b.count} ${BLOCK_DEFS[b.block]?.shortName || 'Item'}`);
      }
    }
    if (def.harvestSpecials) {
      for (const sp of def.harvestSpecials) {
        this.addItem(specialToItemId(sp.item), sp.count);
        summary.push(`+${sp.count} ${SPECIAL_ITEM_DEFS[sp.item].shortName}`);
      }
    }

    const seedBonus =
      def.seedReturnMin +
      Math.floor(Math.random() * Math.max(1, def.seedReturnMax - def.seedReturnMin + 1));
    if (seedBonus > 0) {
      this.addItem(specialToItemId(def.seedId), seedBonus);
      summary.push(`+${seedBonus} Sem.`);
    }

    // 3) Regrowth vs single-harvest removal
    const regrows = Boolean(def.regrowSeconds);
    if (regrows) {
      crop.progress = 0.22;
      crop.hasHarvestedOnce = true;
      const ent = this.cropEntities.get(crop.key);
      if (ent) {
        updateCropVisualModel(ent, getCropStage(crop.progress), crop.watered || crop.onHydroponics);
      }
    } else {
      this.plantedCrops.delete(crop.key);
      const ent = this.cropEntities.get(crop.key);
      if (ent) {
        this.scene.remove(ent.group);
        ent.dispose();
        this.cropEntities.delete(crop.key);
      }
    }

    this.farmCalendar.totalHarvests += 1;
    this.addFarmXp(Math.round(16 + def.baseSellPrice * 0.08));
    this.particles.burst(crop.x + 0.5, crop.y + 0.45, crop.z + 0.5, def.fruitColor, 18);
    this.audio.playLootOpen();
    this.targetedCrop = null;
    this.recordMissionProgress('harvest_crops', 1);
    this.saveCropsPersistence();
    this.showBanner(
      regrows
        ? `Colheita: ${summary.join(' · ')} (rebrota automaticamente! Guarde/venda em U)`
        : `Colheita: ${summary.join(' · ')} (salvo na Despensa da Fazenda U!)`,
    );
    this.emitHud();
    return true;
  }

  private waterCrop(crop: PlantedCropData, preferredSlot?: number): boolean {
    if (crop.watered || crop.onHydroponics) {
      this.showBanner(`${CROP_DEFS[crop.cropId].shortName} já está irrigada (${Math.round(crop.progress * 100)}%).`);
      return false;
    }
    // Prefer Watering Can if player has one with water charges!
    const hasCan =
      this.gameMode === 'creative' ||
      countItemInSlots(this.slots, specialToItemId('watering_can')) > 0;
    if (hasCan && (this.gameMode === 'creative' || this.farmCalendar.wateringCanWater > 0)) {
      return this.waterAreaWithCan(crop.x, crop.y, crop.z);
    }

    if (this.gameMode !== 'creative') {
      if (this.waterCount <= 0) {
        this.audio.playTierDeny();
        this.showBanner(
          'Sem água! Fabrique um Regador Agrícola (C), colete em lagos (E) ou use Aspersores!',
        );
        return false;
      }
      this.removeItem(specialToItemId('water'), 1, preferredSlot);
    }
    crop.watered = true;
    const ent = this.cropEntities.get(crop.key);
    if (ent) {
      updateCropVisualModel(ent, getCropStage(crop.progress), true);
    }
    this.particles.burst(crop.x + 0.5, crop.y + 0.35, crop.z + 0.5, '#38bdf8', 12);
    this.audio.playDrink();
    this.saveCropsPersistence();
    this.showBanner(`${CROP_DEFS[crop.cropId].shortName} regada! Crescimento acelerado em 2.2×.`);
    this.emitHud();
    return true;
  }

  private tillSoilWithHoe(): boolean {
    if (this.playfield !== 'planet' || !this.currentTarget) {
      this.showBanner('Mire no chão de Regolito para arar a terra com a Enxada!');
      return false;
    }
    const { x, y, z, blockId } = this.currentTarget;
    if (blockId === BlockId.FARMLAND) {
      this.showBanner('Este bloco já é Terra Arada! Plante sementes diretamente nele.');
      return false;
    }
    if (blockId !== BlockId.REGOLITH) {
      this.audio.playTierDeny();
      this.showBanner('A Enxada ara apenas blocos de Regolito (solo natural)!');
      return false;
    }
    if (this.world.getBlock(x, y + 1, z) !== BlockId.AIR) {
      this.audio.playTierDeny();
      this.showBanner('Remova o bloco acima antes de arar o solo!');
      return false;
    }
    if (this.world.setBlock(x, y, z, BlockId.FARMLAND, true)) {
      this.tutorialFlags.tilledOrPlanted = true;
      this.audio.playBlockPlace();
      this.particles.burst(x + 0.5, y + 1.05, z + 0.5, '#8b5e3c', 12);
      if (this.isOnlineRoom && this.connected) {
        this.coop.sendBlockSet(this.planetId, x, y, z, BlockId.FARMLAND);
      }
      this.showBanner('Terra Arada preparada (+40% velocidade de crescimento)! Plante suas sementes.');
      this.emitHud();
      return true;
    }
    return false;
  }

  private waterAreaWithCan(cx: number, cy: number, cz: number): boolean {
    if (this.gameMode !== 'creative' && this.farmCalendar.wateringCanWater <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Regador vazio (0/24)! Clique direito olhando para água/lago para recarregar grátis.');
      return false;
    }
    let wateredNow = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (let dy = -1; dy <= 1; dy++) {
          const k = makeCropKey(this.planetId, cx + dx, cy + dy, cz + dz);
          const c = this.plantedCrops.get(k);
          if (c && !c.watered) {
            c.watered = true;
            const ent = this.cropEntities.get(k);
            if (ent) updateCropVisualModel(ent, getCropStage(c.progress), true);
            this.particles.burst(c.x + 0.5, c.y + 0.35, c.z + 0.5, '#38bdf8', 8);
            wateredNow++;
          }
        }
      }
    }
    if (wateredNow === 0) {
      this.showBanner(
        `Nenhuma plantação seca na área 3×3! Regador: ${this.farmCalendar.wateringCanWater}/${this.farmCalendar.wateringCanMax}.`,
      );
      return false;
    }
    if (this.gameMode !== 'creative') {
      this.farmCalendar.wateringCanWater = Math.max(0, this.farmCalendar.wateringCanWater - 1);
    }
    this.audio.playDrink();
    this.saveCropsPersistence();
    this.showBanner(
      `Regador 3×3 irrigou ${wateredNow} planta${wateredNow > 1 ? 's' : ''}! Restante: ${this.farmCalendar.wateringCanWater}/${this.farmCalendar.wateringCanMax}.`,
    );
    this.emitHud();
    return true;
  }

  private useWateringCanAction(): boolean {
    const aimingWater =
      this.canCollectWater ||
      this.inWater ||
      this.currentTarget?.blockId === BlockId.WATER;
    if (aimingWater) {
      this.farmCalendar.wateringCanWater = this.farmCalendar.wateringCanMax;
      this.audio.playWaterSplash(false);
      this.saveCropsPersistence();
      this.showBanner(
        `Regador Agrícola recarregado (${this.farmCalendar.wateringCanMax}/${this.farmCalendar.wateringCanMax})!`,
      );
      this.emitHud();
      return true;
    }
    if (this.targetedCrop) {
      const c = this.plantedCrops.get(this.targetedCrop.key);
      if (c) return this.waterAreaWithCan(c.x, c.y, c.z);
    }
    if (this.currentTarget) {
      return this.waterAreaWithCan(
        this.currentTarget.x,
        this.currentTarget.y + 1,
        this.currentTarget.z,
      );
    }
    this.showBanner('Mire em plantações para regar 3×3 ou em um lago para encher o Regador!');
    return false;
  }

  private applyFertilizerToTarget(
    fertId: 'fertilizer_speed' | 'fertilizer_quality',
    preferredSlot?: number,
  ): boolean {
    let crop: PlantedCropData | null = null;
    if (this.targetedCrop) {
      crop = this.plantedCrops.get(this.targetedCrop.key) ?? null;
    } else if (this.currentTarget) {
      crop =
        this.plantedCrops.get(
          makeCropKey(
            this.planetId,
            this.currentTarget.x,
            this.currentTarget.y + 1,
            this.currentTarget.z,
          ),
        ) ?? null;
    }
    if (!crop) {
      this.showBanner('Mire em uma plantação para aplicar o fertilizante!');
      return false;
    }
    const kind = fertId === 'fertilizer_speed' ? 'speed' : 'quality';
    if (crop.fertilizer === kind) {
      this.showBanner('Esta plantação já possui este fertilizante aplicado!');
      return false;
    }
    if (this.gameMode !== 'creative') {
      this.removeItem(specialToItemId(fertId), 1, preferredSlot);
    }
    crop.fertilizer = kind;
    this.particles.burst(
      crop.x + 0.5,
      crop.y + 0.35,
      crop.z + 0.5,
      kind === 'speed' ? '#84cc16' : '#c084fc',
      14,
    );
    this.audio.playCraft();
    this.saveCropsPersistence();
    this.showBanner(
      kind === 'speed'
        ? `Solo-Rápido aplicado em ${CROP_DEFS[crop.cropId].shortName} (+45% velocidade)!`
        : `Húmus Estelar aplicado em ${CROP_DEFS[crop.cropId].shortName} (+alta chance Ouro/Irídio)!`,
    );
    this.emitHud();
    return true;
  }

  private plantSeedOnTarget(seedId: SeedItemId, preferredSlot?: number): boolean {
    if (this.playfield !== 'planet' || !this.currentTarget) {
      this.showBanner('Mire no topo de Terra Arada, Regolito ou Hidroponia para plantar!');
      return false;
    }
    const soilId = this.currentTarget.blockId;
    if (
      soilId !== BlockId.FARMLAND &&
      soilId !== BlockId.REGOLITH &&
      soilId !== BlockId.HYDROPONICS
    ) {
      this.audio.playTierDeny();
      this.showBanner('Plante sobre Terra Arada (Enxada), Regolito ou Estufa Hidropônica!');
      return false;
    }

    const cx = this.currentTarget.x;
    const cy = this.currentTarget.y + 1;
    const cz = this.currentTarget.z;
    if (this.world.getBlock(cx, cy, cz) !== BlockId.AIR) {
      this.audio.playTierDeny();
      this.showBanner('Espaço obstruído acima do solo!');
      return false;
    }

    const key = makeCropKey(this.planetId, cx, cy, cz);
    if (this.plantedCrops.has(key)) {
      this.showBanner('Já existe uma plantação neste bloco!');
      return false;
    }

    const cropId = SEED_TO_CROP[seedId];
    const def = CROP_DEFS[cropId];
    if (this.gameMode !== 'creative') {
      this.removeItem(specialToItemId(seedId), 1, preferredSlot);
    }

    const onHydroponics = soilId === BlockId.HYDROPONICS;
    const onFarmland = soilId === BlockId.FARMLAND;
    const crop: PlantedCropData = {
      key,
      planetId: this.planetId,
      x: cx,
      y: cy,
      z: cz,
      cropId,
      progress: 0,
      watered: onHydroponics,
      onHydroponics,
      onFarmland,
      fertilizer: 'none',
      hasHarvestedOnce: false,
      plantedAt: Date.now(),
    };
    if (this.isCropAutoIrrigated(crop)) {
      crop.watered = true;
    }

    this.plantedCrops.set(key, crop);
    const ent = createCropVisualModel(key, cropId, cx, cy, cz, 0, crop.watered);
    this.scene.add(ent.group);
    this.cropEntities.set(key, ent);

    this.particles.burst(cx + 0.5, cy + 0.25, cz + 0.5, def.fruitColor, 10);
    this.audio.playBlockPlace();
    this.saveCropsPersistence();
    const inSeason = this.isCropInSeason(crop);
    this.showBanner(
      !inSeason && this.farmCalendar.season === 'winter'
        ? `${def.shortName} plantado (Inverno: dormente ao ar livre! Use Hidroponia para estufa).`
        : crop.watered
          ? `${def.shortName} plantado${onFarmland ? ' em Terra Arada (+40%)' : ''} · irrigação ativa!`
          : `${def.shortName} plantado! Regue com Regador/Água (E) ou instale Aspersores.`,
    );
    this.emitHud();
    return true;
  }

  public tryInteractTargetedCrop(): boolean {
    if (!this.targetedCrop) return false;
    const crop = this.plantedCrops.get(this.targetedCrop.key);
    if (!crop) return false;

    if (crop.progress >= 1) {
      return this.harvestCrop(crop);
    }
    if (!crop.watered && !crop.onHydroponics) {
      const activeSlot = this.slots[this.selectedSlot];
      const prefSlot =
        activeSlot && itemIdToSpecial(activeSlot.itemId) === 'water' ? this.selectedSlot : undefined;
      return this.waterCrop(crop, prefSlot);
    }
    const def = CROP_DEFS[crop.cropId];
    const fertLabel =
      crop.fertilizer === 'speed'
        ? ' · Solo-Rápido'
        : crop.fertilizer === 'quality'
          ? ' · Húmus Estelar'
          : '';
    this.showBanner(
      `${def.shortName}: ${Math.round(crop.progress * 100)}% (${crop.onHydroponics ? 'Estufa' : crop.onFarmland ? 'Terra Arada' : 'Solo'}${fertLabel}).`,
    );
    return true;
  }

  // ==================== STARDEW RANCHING, ARTISAN & SHIPPING API ====================

  public buyFarmSeed(cropId: CropId, qty = 1): boolean {
    const def = CROP_DEFS[cropId];
    if (!def) return false;
    const count = Math.max(1, Math.min(20, Math.trunc(qty)));
    const buyMult = this.getCrossBubbleBonuses().colonosFarmBuyMult;
    const unitCost = Math.max(1, Math.round(def.seedBuyPrice * buyMult));
    const totalCost = this.gameMode === 'creative' ? 0 : unitCost * count;
    if (this.credits < totalCost) {
      this.audio.playTierDeny();
      this.showBanner(`Créditos insuficientes! Precisa de ${totalCost} CR para ${count}× Semente de ${def.shortName}.`);
      return false;
    }
    const seedItem = specialToItemId(def.seedId);
    const testSlots = cloneSlots(this.slots);
    if (addItemToPlayerInventory(testSlots, seedItem, count) > 0) {
      this.audio.playTierDeny();
      this.showBanner('Inventário cheio! Libere espaço para receber as sementes.');
      return false;
    }
    this.credits -= totalCost;
    this.addItem(seedItem, count);
    this.audio.playCraft();
    this.showBanner(
      `Comprado: +${count}× Semente de ${def.shortName}${totalCost > 0 ? ` (-${totalCost} CR${buyMult < 1 ? ' · Desc. OCL' : ''})` : ' (Criativo)'}!`,
    );
    this.saveFullAutoSave(true);
    this.emitHud();
    return true;
  }

  public adoptFarmAnimal(species: FarmAnimalSpecies, customName?: string): boolean {
    if (this.playfield !== 'planet') {
      this.audio.playTierDeny();
      this.showBanner('Desça à superfície de um planeta para adotar animais na sua fazenda!');
      return false;
    }
    const spec = FARM_ANIMAL_SPECS[species];
    if (!spec) return false;
    const onPlanetCount = Array.from(this.farmAnimals.values()).filter(
      (a) => a.planetId === this.planetId,
    ).length;
    if (onPlanetCount >= 16) {
      this.audio.playTierDeny();
      this.showBanner('Limite de 16 animais neste planeta atingido!');
      return false;
    }
    const buyMult = this.getCrossBubbleBonuses().colonosFarmBuyMult;
    const cost = this.gameMode === 'creative' ? 0 : Math.max(1, Math.round(spec.buyPrice * buyMult));
    if (this.credits < cost) {
      this.audio.playTierDeny();
      this.showBanner(`Créditos insuficientes! ${spec.name} custa ${cost} CR.`);
      return false;
    }
    this.credits -= cost;

    const ang = Math.random() * Math.PI * 2;
    const sx = this.playerPos.x + Math.cos(ang) * 2.8;
    const sz = this.playerPos.z + Math.sin(ang) * 2.8;
    const sy = this.world.getTerrainHeight(Math.floor(sx), Math.floor(sz)) + 1;

    const defaultNames: Record<FarmAnimalSpecies, string[]> = {
      chicken: ['Estrelinha', 'Cocó', 'Luna', 'Pipoca', 'Clara'],
      cow: ['Mimosa', 'Láctea', 'Nebula', 'Malhada', 'Aurora'],
      sheep: ['Nuvem', 'Algodão', 'Fofura', 'Vega', 'Celeste'],
      pig: ['Trufo', 'Baconzito', 'Rosinha', 'Órion', 'Pipo'],
    };
    const pool = defaultNames[species];
    const autoName = pool[(this.farmAnimals.size + this.nextFarmAnimalSeq) % pool.length];
    const finalName = customName && customName.trim() ? customName.trim().slice(0, 18) : autoName;

    const animal: FarmAnimalData = {
      id: `animal_${Date.now()}_${this.nextFarmAnimalSeq++}`,
      species,
      name: finalName,
      planetId: this.planetId,
      x: sx,
      y: sy,
      z: sz,
      friendship: 12,
      pettedToday: false,
      fedToday: true,
      produceProgress: 0.2,
      produceReady: false,
      adoptedAt: Date.now(),
    };
    this.farmAnimals.set(animal.id, animal);
    const ent = createFarmAnimalModel(animal);
    this.scene.add(ent.group);
    this.farmAnimalEntities.set(animal.id, ent);

    this.particles.burst(sx, sy + 0.8, sz, '#f472b6', 18);
    this.audio.playShipComplete();
    this.saveCropsPersistence();
    this.showBanner(`${finalName} (${spec.name}) chegou à sua fazenda! Acaricie (E) para aumentar corações.`);
    this.emitHud();
    return true;
  }

  public petFarmAnimal(animalId: string): boolean {
    const animal = this.farmAnimals.get(animalId);
    if (!animal) return false;
    const ent = this.farmAnimalEntities.get(animalId);
    if (ent) ent.heartPopTimer = 0.65;

    if (animal.pettedToday) {
      this.particles.burst(animal.x, animal.y + 1.1, animal.z, '#f472b6', 8);
      this.showBanner(`${animal.name} está feliz! (${getAnimalHearts(animal.friendship)}/5 ♥)`);
      return true;
    }
    animal.pettedToday = true;
    animal.friendship = Math.min(100, animal.friendship + 14);
    this.addFarmXp(8);
    this.particles.burst(animal.x, animal.y + 1.15, animal.z, '#fb7185', 16);
    this.audio.playCraft();
    this.saveCropsPersistence();
    this.showBanner(
      `Você acariciou ${animal.name}! Amizade: ${getAnimalHearts(animal.friendship)}/5 ♥ (+qualidade do produto)`,
    );
    this.emitHud();
    return true;
  }

  public feedFarmAnimal(animalId: string, preferredSlot?: number): boolean {
    const animal = this.farmAnimals.get(animalId);
    if (!animal) return false;
    if (animal.fedToday) {
      this.showBanner(`${animal.name} já está alimentado hoje!`);
      return false;
    }
    const feedItem = specialToItemId('animal_feed');
    if (this.gameMode !== 'creative') {
      if (countItemInSlots(this.slots, feedItem) > 0) {
        this.removeItem(feedItem, 1, preferredSlot);
      } else if (this.farmCalendar.weather === 'sunny' && this.farmCalendar.season !== 'winter') {
        // Free outdoor grazing on sunny non-winter days, just like Stardew!
      } else {
        this.audio.playTierDeny();
        this.showBanner('Sem Feno / Ração Animal! Fabrique na aba Fazendinha (C) com Fungo + Regolito.');
        return false;
      }
    }
    animal.fedToday = true;
    animal.friendship = Math.min(100, animal.friendship + 8);
    animal.produceProgress = Math.min(1, animal.produceProgress + 0.18);
    if (animal.produceProgress >= 1) animal.produceReady = true;
    this.particles.burst(animal.x, animal.y + 0.9, animal.z, '#facc15', 12);
    this.audio.playEat();
    this.saveCropsPersistence();
    this.showBanner(`${animal.name} alimentado! Produção acelerada em 2.2×.`);
    this.emitHud();
    return true;
  }

  public collectFarmAnimalProduce(animalId: string): boolean {
    const animal = this.farmAnimals.get(animalId);
    if (!animal) return false;
    const spec = FARM_ANIMAL_SPECS[animal.species];
    if (!animal.produceReady) {
      this.showBanner(
        `${animal.name}: ${spec.produceName} em ${Math.round(animal.produceProgress * 100)}%.`,
      );
      return false;
    }
    const quality = rollAnimalProduceQuality(animal.friendship, this.farmCalendar.farmLevel);
    this.addFarmProduceToPantry(spec.produceId, quality, 1);
    animal.produceReady = false;
    animal.produceProgress = 0;
    animal.friendship = Math.min(100, animal.friendship + 6);
    this.addFarmXp(20);
    const ent = this.farmAnimalEntities.get(animalId);
    if (ent) ent.heartPopTimer = 0.55;
    this.particles.burst(animal.x, animal.y + 1.1, animal.z, '#facc15', 18);
    this.audio.playLootOpen();
    this.saveCropsPersistence();
    const qMeta = QUALITY_META[quality];
    this.showBanner(
      `Coletado de ${animal.name}: +1 ${spec.produceName}${qMeta.stars ? ` ${qMeta.stars}` : ''} (Despensa U)!`,
    );
    this.emitHud();
    return true;
  }

  public tryInteractTargetedAnimal(): boolean {
    if (!this.targetedAnimal) return false;
    const animal = this.farmAnimals.get(this.targetedAnimal.id);
    if (!animal) return false;
    if (animal.produceReady) {
      return this.collectFarmAnimalProduce(animal.id);
    }
    if (!animal.pettedToday) {
      return this.petFarmAnimal(animal.id);
    }
    if (!animal.fedToday) {
      return this.feedFarmAnimal(animal.id);
    }
    return this.petFarmAnimal(animal.id);
  }

  public startArtisanProcess(
    machineId: string,
    produceId: FarmProduceId,
    quality: CropQuality,
  ): boolean {
    const machine = this.artisanMachines.get(machineId);
    if (!machine) return false;
    if (machine.inputProduceId) {
      this.showBanner('Este Barril Artesanal já está em uso!');
      return false;
    }
    const def = FARM_PRODUCE_DEFS[produceId];
    if (!def || !def.artisanInto) {
      this.showBanner('Este item não pode ser processado no Barril Artesanal.');
      return false;
    }
    if (!this.removeFarmProduceFromPantry(produceId, quality, 1)) {
      this.audio.playTierDeny();
      this.showBanner('Item insuficiente na Despensa da Fazenda!');
      return false;
    }
    machine.inputProduceId = produceId;
    machine.outputProduceId = def.artisanInto.outputId;
    // Higher quality input boosts artisan output quality!
    machine.outputQuality = quality;
    machine.progress = 0;
    machine.durationSec = def.artisanInto.durationSec;
    this.tutorialFlags.usedArtisanKeg = true;
    this.audio.playCraft();
    this.saveCropsPersistence();
    this.showBanner(
      `Barril iniciado: ${def.shortName} -> ${def.artisanInto.label} (${def.artisanInto.durationSec}s)!`,
    );
    this.emitHud();
    return true;
  }

  public collectArtisanOutput(machineId: string): boolean {
    const machine = this.artisanMachines.get(machineId);
    if (!machine || !machine.outputProduceId) return false;
    if (machine.progress < 1) {
      this.showBanner(`Fermentação em ${Math.round(machine.progress * 100)}%. Aguarde completar!`);
      return false;
    }
    const outDef = FARM_PRODUCE_DEFS[machine.outputProduceId];
    this.addFarmProduceToPantry(machine.outputProduceId, machine.outputQuality, 1);
    machine.inputProduceId = null;
    machine.outputProduceId = null;
    machine.progress = 0;
    this.addFarmXp(28);
    this.audio.playLootOpen();
    this.saveCropsPersistence();
    const qMeta = QUALITY_META[machine.outputQuality];
    this.showBanner(
      `Produto Artesanal pronto: +1 ${outDef.name}${qMeta.stars ? ` ${qMeta.stars}` : ''}!`,
    );
    this.emitHud();
    return true;
  }

  public sellFarmProduce(produceId: FarmProduceId, quality: CropQuality, count = 1): boolean {
    const qty = Math.max(1, Math.trunc(count));
    if (!this.removeFarmProduceFromPantry(produceId, quality, qty)) return false;
    const bonuses = this.getCrossBubbleBonuses();
    const sellMult = bonuses.colonosFarmSellMult * bonuses.starEconomyFarmSellMult;
    const unitPrice = Math.max(
      1,
      Math.round(computeProduceSellPrice(produceId, quality, this.farmCalendar.farmLevel) * sellMult),
    );
    const total = unitPrice * qty;
    this.credits += total;
    this.farmCalendar.totalShippedCredits += total;
    this.farmCalendar.lastDayEarnings += total;
    this.tutorialFlags.shippedFarmProduce = true;
    const repGain = Math.floor(total / 250) || (total >= 120 ? 1 : 0);
    if (repGain > 0) this.adjustFactionStanding('colonos', repGain, true);
    this.addFarmXp(Math.max(4, Math.round(total * 0.03)));
    this.audio.playCraft();
    this.saveCropsPersistence();
    this.saveFullAutoSave(true);
    const def = FARM_PRODUCE_DEFS[produceId];
    this.showBanner(
      `Despachado: ${qty}× ${def.shortName} por +${total} CR${repGain > 0 ? ` (+${repGain} Rep. OCL)` : ''}!`,
    );
    this.emitHud();
    return true;
  }

  public shipAllFarmProduce(): boolean {
    if (this.farmPantry.size === 0) {
      this.showBanner('Sua Despensa da Fazenda está vazia! Colha plantações ou produtos animais.');
      return false;
    }
    const bonuses = this.getCrossBubbleBonuses();
    const sellMult = bonuses.colonosFarmSellMult * bonuses.starEconomyFarmSellMult;
    let totalCredits = 0;
    let totalItems = 0;
    for (const stack of this.farmPantry.values()) {
      const unitPrice = Math.max(
        1,
        Math.round(
          computeProduceSellPrice(stack.produceId, stack.quality, this.farmCalendar.farmLevel) *
            sellMult,
        ),
      );
      totalCredits += unitPrice * stack.count;
      totalItems += stack.count;
    }
    this.farmPantry.clear();
    this.credits += totalCredits;
    this.farmCalendar.totalShippedCredits += totalCredits;
    this.farmCalendar.lastDayEarnings += totalCredits;
    this.tutorialFlags.shippedFarmProduce = true;
    const repGain = Math.floor(totalCredits / 250) || (totalCredits >= 120 ? 1 : 0);
    if (repGain > 0) this.adjustFactionStanding('colonos', repGain, true);
    this.addFarmXp(Math.max(10, Math.round(totalCredits * 0.025)));
    this.audio.playShipComplete();
    this.saveCropsPersistence();
    this.saveFullAutoSave(true);
    this.showBanner(
      `Caixa de Expedição enviada! ${totalItems} itens por +${totalCredits} CR${repGain > 0 ? ` · +${repGain} Rep. Colonos Livres (OCL)` : ''}!`,
    );
    this.emitHud();
    return true;
  }

  public harvestAllMatureCropsOnPlanet(): number {
    let harvested = 0;
    const snapshot = Array.from(this.plantedCrops.values()).filter(
      (c) => c.planetId === this.planetId && c.progress >= 1,
    );
    for (const c of snapshot) {
      if (this.harvestCrop(c)) harvested++;
    }
    if (harvested === 0) {
      this.showBanner('Nenhuma lavoura madura (100%) pronta para colheita neste planeta.');
    }
    return harvested;
  }

  public waterAllCropsWithCan(): number {
    const dryCrops = Array.from(this.plantedCrops.values()).filter(
      (c) => c.planetId === this.planetId && !c.watered && !c.onHydroponics,
    );
    if (dryCrops.length === 0) {
      this.showBanner('Todas as suas lavouras já estão irrigadas!');
      return 0;
    }
    let count = 0;
    for (const c of dryCrops) {
      if (this.gameMode !== 'creative' && this.farmCalendar.wateringCanWater <= 0) break;
      c.watered = true;
      if (this.gameMode !== 'creative') {
        this.farmCalendar.wateringCanWater = Math.max(0, this.farmCalendar.wateringCanWater - 1);
      }
      const ent = this.cropEntities.get(c.key);
      if (ent) updateCropVisualModel(ent, getCropStage(c.progress), true);
      count++;
    }
    if (count > 0) {
      this.audio.playDrink();
      this.saveCropsPersistence();
      this.showBanner(
        `Irrigadas ${count} lavoura${count > 1 ? 's' : ''}! Regador: ${this.farmCalendar.wateringCanWater}/${this.farmCalendar.wateringCanMax}.`,
      );
      this.emitHud();
    } else {
      this.audio.playTierDeny();
      this.showBanner('Regador vazio (0/24)! Recarregue olhando para um lago ou use Aspersores.');
    }
    return count;
  }

  public advanceFarmDay(auto = false): boolean {
    this.farmCalendar.dayProgressAcc = 0;
    this.farmCalendar.day += 1;
    let seasonChanged = false;
    if (this.farmCalendar.day > DAYS_PER_SEASON) {
      this.farmCalendar.day = 1;
      const idx = SEASON_ORDER.indexOf(this.farmCalendar.season);
      const nextIdx = (idx + 1) % SEASON_ORDER.length;
      this.farmCalendar.season = SEASON_ORDER[nextIdx];
      if (nextIdx === 0) {
        this.farmCalendar.year += 1;
      }
      seasonChanged = true;
    }
    this.farmCalendar.weather = rollNextWeather(this.farmCalendar.season);

    // Morning routine: advance watered crops & artisan kegs, reset daily care flags
    for (const crop of this.plantedCrops.values()) {
      const inSeason = this.isCropInSeason(crop);
      const winterDormant =
        this.farmCalendar.season === 'winter' && !inSeason && !crop.onHydroponics;
      if (!winterDormant && crop.progress < 1) {
        const boost = crop.watered || crop.onHydroponics ? 0.34 : 0.14;
        crop.progress = Math.min(1, crop.progress + boost);
      }
      if (!crop.onHydroponics) {
        crop.watered = this.farmCalendar.weather === 'rain' || this.isCropAutoIrrigated(crop);
      }
      const ent = this.cropEntities.get(crop.key);
      if (ent) updateCropVisualModel(ent, getCropStage(crop.progress), crop.watered);
    }

    for (const animal of this.farmAnimals.values()) {
      if (animal.fedToday && !animal.produceReady) {
        animal.produceProgress = Math.min(1, animal.produceProgress + 0.55);
        if (animal.produceProgress >= 1) animal.produceReady = true;
      }
      animal.pettedToday = false;
      animal.fedToday = false;
    }

    for (const m of this.artisanMachines.values()) {
      if (m.inputProduceId && m.progress < 1) {
        m.progress = Math.min(1, m.progress + 0.45);
      }
    }

    // Refill player energy & health when manually sleeping to next day!
    if (!auto) {
      this.energy = 100;
      this.health = Math.min(this.getMaxHealth(), this.health + 25);
    }

    const sMeta = FARM_SEASONS[this.farmCalendar.season];
    const wMeta = WEATHER_META[this.farmCalendar.weather];
    this.saveCropsPersistence();
    this.saveFullAutoSave(true);
    if (!auto) this.audio.playShipComplete();
    this.showBanner(
      seasonChanged
        ? `Nova Estação: ${sMeta.name} · Ano ${this.farmCalendar.year} Dia 1 · Clima: ${wMeta.name}!`
        : `Dia ${this.farmCalendar.day}/${DAYS_PER_SEASON} de ${sMeta.name} · Clima: ${wMeta.name} (${wMeta.effect})`,
    );
    this.emitHud();
    return true;
  }

  private buildFarmHudSnapshot(): FarmHudSnapshot {
    this.syncPlanetArtisanKegsFromWorld();
    const cropsOnPlanet = Array.from(this.plantedCrops.values())
      .filter((c) => c.planetId === this.planetId)
      .map((c) => ({ ...c }));
    const animalsOnPlanet = Array.from(this.farmAnimals.values())
      .filter((a) => a.planetId === this.planetId)
      .map((a) => ({ ...a }));
    const artisanMachines = Array.from(this.artisanMachines.values()).map((m) => ({ ...m }));
    const pantry = Array.from(this.farmPantry.values())
      .map((p) => ({ ...p }))
      .sort((a, b) => b.count - a.count);

    const matureCrops = cropsOnPlanet.filter((c) => c.progress >= 1).length;
    const readyAnimals = animalsOnPlanet.filter((a) => a.produceReady).length;
    const readyArtisan = artisanMachines.filter((m) => Boolean(m.outputProduceId) && m.progress >= 1).length;

    return {
      calendar: { ...this.farmCalendar },
      xpToNextLevel: getFarmXpForNextLevel(this.farmCalendar.farmLevel),
      cropsOnPlanet,
      animalsOnPlanet,
      artisanMachines,
      pantry,
      kegBlockCount: this.world ? this.world.artisanKegs.size : 0,
      shippingBinCount: this.world ? this.world.shippingBins.size : 0,
      sprinklerCount: this.world
        ? this.world.sprinklers.size + this.world.iridiumSprinklers.size
        : 0,
      scarecrowCount: this.world ? this.world.scarecrows.size : 0,
      readyCount: matureCrops + readyAnimals + readyArtisan,
      targetedAnimal: this.targetedAnimal ? { ...this.targetedAnimal } : null,
    };
  }

  private loadExplorationPersistence() {
    try {
      const rawMarkers = localStorage.getItem(MARKERS_STORAGE_KEY);
      if (rawMarkers) {
        const parsed = JSON.parse(rawMarkers);
        if (Array.isArray(parsed)) this.markers = parsed;
      }
      const rawLoot = localStorage.getItem(LOOTED_POIS_STORAGE_KEY);
      if (rawLoot) {
        const parsed = JSON.parse(rawLoot);
        if (Array.isArray(parsed)) this.lootedPoiIds = new Set(parsed);
      }
      const rawDungeons = localStorage.getItem(CLEARED_DUNGEONS_STORAGE_KEY);
      if (rawDungeons) {
        const parsed = JSON.parse(rawDungeons);
        if (Array.isArray(parsed)) this.clearedDungeonIds = new Set(parsed);
      }
      const rawOrbital = localStorage.getItem(EXPLORED_ORBITAL_SITES_KEY);
      if (rawOrbital) {
        const parsed = JSON.parse(rawOrbital);
        if (Array.isArray(parsed)) this.exploredOrbitalSiteIds = new Set(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveExplorationPersistence() {
    this.scheduleSlotPersist();
  }

  private getTimeOfDay(): number {
    const syncedNow = Date.now() + this.serverOffsetMs;
    const elapsedSec = Math.max(0, (syncedNow - this.worldEpochMs) / 1000);
    const cycleSeconds = Math.max(120, this.dayCycleMinutes * 60);
    return ((elapsedSec / cycleSeconds) + 0.34) % 1;
  }

  private loadLocalPlanetEdits(planetId: PlanetId) {
    const edits = this.planetEditsCache.get(planetId);
    if (edits && edits.length > 0) {
      this.world.applyBlockOverrides(edits);
    }
  }

  private saveLocalPlanetEdits() {
    const edits = this.world.exportOverrides();
    if (edits.length > 0) {
      this.planetEditsCache.set(this.planetId, edits.slice(-3000));
    } else {
      this.planetEditsCache.delete(this.planetId);
    }
    this.scheduleSlotPersist();
  }

  private upsertRemotePlayer(info: RemotePlayerInfo) {
    this.remotePlayersMeta.set(info.id, { ...info });
    let mesh = this.remoteMeshes.get(info.id);
    if (!mesh) {
      mesh = createAstronautModel(info.name, info.color);
      mesh.group.position.set(info.x, info.y, info.z);
      mesh.targetPos.set(info.x, info.y, info.z);
      mesh.targetYaw = info.yaw;
      mesh.group.visible = info.planetId === this.planetId;
      this.scene.add(mesh.group);
      this.remoteMeshes.set(info.id, mesh);
    }
  }

  private removeRemotePlayer(id: string) {
    this.remotePlayersMeta.delete(id);
    this.remoteLocalOffsets.delete(id);
    const mesh = this.remoteMeshes.get(id);
    if (mesh) {
      this.scene.remove(mesh.group);
      this.remoteMeshes.delete(id);
    }
  }

  private clearRemotePlayers() {
    for (const mesh of this.remoteMeshes.values()) {
      this.scene.remove(mesh.group);
    }
    this.remoteMeshes.clear();
    this.remotePlayersMeta.clear();
    this.remoteLocalOffsets.clear();
  }

  private emitNetworkUpdate() {
    this.callbacks.onNetworkUpdate({
      connected: this.connected,
      roomCode: this.roomCode,
      players: Array.from(this.remotePlayersMeta.values()),
    });
  }

  // Event listeners
  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const activeTag = (document.activeElement?.tagName || '').toLowerCase();
    if (activeTag === 'input' || activeTag === 'textarea') return;

    if (this.phase === 'intro') {
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.skipIntro();
      }
      return;
    }

    if (e.code === 'Escape') {
      if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (!this.keys.has(e.code)) {
      if (e.code === 'Space') {
        this.jumpBufferTimer = 0.14;
        if (this.gameMode === 'creative' && !this.inShip) {
          const nowMs = performance.now();
          if (nowMs - this.lastSpaceTapMs < 280) {
            this.toggleCreativeFly();
            this.lastSpaceTapMs = 0;
          } else {
            this.lastSpaceTapMs = nowMs;
          }
        }
      }
      if (e.code === 'KeyH' && this.gameMode === 'creative') this.toggleCreativeFly();
      if (e.code === 'KeyF') this.toggleSpaceshipMode();
      if (e.code === 'KeyX') {
        if (this.inShip) {
          this.enterShipInterior();
        } else if (this.inShipInterior) {
          this.exitShipInteriorToWorld();
        } else if (this.isNearAnyShip()) {
          this.enterShipInterior();
        }
      }
      if (e.code === 'KeyO') {
        if (this.playfield === 'orbit') {
          this.reenterPlanetAtmosphere();
        } else if (this.inShip && this.shipPos.y >= 46) {
          this.enterOrbitPlayfield();
        } else if (this.inShip && this.activeShip && SHIP_CLASS_SPECS[this.activeShip.shipClass].canExitAtmosphere) {
          this.showBanner('Suba acima de 46m com Espaço para ativar a saída para a Órbita Real (O)!');
        }
      }
      if (e.code === 'KeyE') {
        if (this.inShipInterior) {
          this.triggerShipInteriorInteract();
        } else if (this.tryInteractTargetBlock()) {
          // Opened Crafting Bench, Storage Crate, Power Grid, Shipping Bin, or Artisan Keg
        } else if (this.tryInteractTargetedAnimal()) {
          // Petted, fed, or collected produce from 3D farm animal
        } else if (this.tryInteractTargetedCrop()) {
          // Harvested or watered targeted crop
        } else if (this.nearOrbitalSite) this.collectNearestOrbitalSite();
        else if (this.nearTomb) this.recoverNearestTomb();
        else if (this.nearDungeonVault) this.collectNearestDungeonVault();
        else if (this.nearLootPoi) this.collectNearestPoi();
        else if (this.nearLevelBench && this.callbacks.onOpenLevelBench) {
          this.exitPointerLock();
          this.callbacks.onOpenLevelBench();
        } else if (this.nearVendor && this.callbacks.onOpenTrade) {
          this.exitPointerLock();
          this.callbacks.onOpenTrade(this.nearVendor.kind);
        } else if (this.canCollectWater) {
          this.collectWaterFromWorld();
        } else this.placeSelectedBlock();
      }
      if (e.code === 'KeyQ') this.drinkWater();
      if (e.code === 'KeyV') this.eatFood();
      if (e.code === 'KeyZ') this.useO2Tank();
      if (e.code === 'KeyR') this.reloadMiningCell();
      if (e.code === 'KeyG' || e.code === 'Tab') {
        e.preventDefault();
        this.toggleActiveTool();
      }
      if (e.code.startsWith('Digit')) {
        const num = Number(e.code.slice(5));
        if (num >= 1 && num <= 9) this.selectHotbarSlot(num - 1);
      }
    }
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.mouseMiningHeld = false;
    this.draggingLook = false;
    this.audio.setThrustIntensity(0);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  public toggleInvertShipPitchY(): boolean {
    this.invertShipPitchY = !this.invertShipPitchY;
    try {
      localStorage.setItem('astrovox_invert_ship_pitch_y', this.invertShipPitchY ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    this.showBanner(
      this.invertShipPitchY
        ? 'Eixo Y de voo invertido (estilo simulador aéreo).'
        : 'Eixo Y de voo padrão (mover para cima sobe o nariz da nave).',
    );
    this.emitHud();
    return this.invertShipPitchY;
  }

  private updateGamepadInput(dt: number) {
    const gp = this.gamepad.poll();
    if (gp.connected !== this.gamepadWasConnected) {
      this.gamepadWasConnected = gp.connected;
      if (gp.connected && this.phase === 'playing') {
        this.showBanner(
          `${gp.name ?? 'Controle'} conectado! Analógico Esq: Mover · Analógico Dir: Voo 3D (X/Y/Z) · RB/LB: Subir/Descer · RT: Fogo`,
        );
      }
      this.emitHud();
    }

    if (!gp.connected) {
      this.gamepadMiningHeld = false;
      this.gamepadJumpPrev = false;
      return;
    }

    if (gp.justPause) {
      if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.phase !== 'playing') {
      this.gamepadMiningHeld = false;
      return;
    }

    // Right analog stick -> smooth Yaw (X/Z turn) and Pitch (Y climb/dive)
    const lookSpeedYaw = this.inShip ? 2.35 : 2.6;
    const lookSpeedPitch = this.inShip ? 1.95 : 2.1;
    const pitchDir = this.inShip && this.invertShipPitchY ? -1 : 1;
    const maxPitch = this.inShip ? 1.22 : 1.45;
    if (Math.abs(gp.lookX) > 0.001) {
      this.yaw -= gp.lookX * lookSpeedYaw * dt;
    }
    if (Math.abs(gp.lookY) > 0.001) {
      this.pitch = THREE.MathUtils.clamp(this.pitch + gp.lookY * lookSpeedPitch * pitchDir * dt, -maxPitch, maxPitch);
    }

    // Jump buffer rising edge for on-foot & interior jump
    if (gp.jumpHeld && !this.gamepadJumpPrev) {
      this.jumpBufferTimer = 0.14;
    }
    this.gamepadJumpPrev = gp.jumpHeld;

    // Face & D-pad actions
    if (gp.justPilot) {
      this.toggleSpaceshipMode();
    }
    if (gp.justInteract) {
      if (this.inShip) {
        this.enterShipInterior();
      } else if (this.inShipInterior) {
        if (!this.triggerShipInteriorInteract()) {
          this.exitShipInteriorToWorld();
        }
      } else if (this.tryInteractTargetBlock()) {
        // Interacted with base block
      } else if (this.tryInteractTargetedAnimal()) {
        // Interacted with animal
      } else if (this.tryInteractTargetedCrop()) {
        // Interacted with crop
      } else if (this.nearOrbitalSite) this.collectNearestOrbitalSite();
      else if (this.nearTomb) this.recoverNearestTomb();
      else if (this.nearDungeonVault) this.collectNearestDungeonVault();
      else if (this.nearLootPoi) this.collectNearestPoi();
      else if (this.nearLevelBench && this.callbacks.onOpenLevelBench) {
        this.exitPointerLock();
        this.callbacks.onOpenLevelBench();
      } else if (this.nearVendor && this.callbacks.onOpenTrade) {
        this.exitPointerLock();
        this.callbacks.onOpenTrade(this.nearVendor.kind);
      } else if (this.canCollectWater) {
        this.collectWaterFromWorld();
      } else {
        this.placeSelectedBlock();
      }
    }
    if (gp.justOrbit) {
      if (this.playfield === 'orbit') {
        this.reenterPlanetAtmosphere();
      } else if (this.inShip && this.shipPos.y >= 46) {
        this.enterOrbitPlayfield();
      }
    }
    if (gp.justHotbarPrev) {
      this.selectHotbarSlot((this.selectedSlot - 1 + HOTBAR_SIZE) % HOTBAR_SIZE);
    } else if (gp.justHotbarNext) {
      this.selectHotbarSlot((this.selectedSlot + 1) % HOTBAR_SIZE);
    }

    // Right trigger (RT): fire ship cannons / fire handheld weapon / mine
    if (this.inShip) {
      this.gamepadMiningHeld = false;
      if (gp.fireHeld) {
        this.fireShipWeapons();
      }
    } else if (this.getSelectedHotbarWeapon()) {
      this.gamepadMiningHeld = false;
      if (gp.justFire || gp.fireHeld) {
        this.fireWeapon();
      }
    } else {
      this.gamepadMiningHeld = gp.fireHeld;
    }

    // Left trigger (LT) on foot: place block / interact (in ship LT is Boost!)
    if (!this.inShip && gp.justSecondary) {
      if (!this.tryInteractTargetBlock() && !this.tryInteractTargetedCrop()) {
        this.placeSelectedBlock();
      }
    }
  }

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    const pitchSign = this.inShip && this.invertShipPitchY ? 1 : -1;
    const maxPitch = this.inShip ? 1.22 : 1.45;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * 0.0024;
      this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * 0.0024 * pitchSign, -maxPitch, maxPitch);
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.yaw -= dx * 0.0042;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0042 * pitchSign, -maxPitch, maxPitch);
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.audio.unlock();

    if (!this.pointerLocked) {
      this.requestPointerLock();
    }

    if (e.button === 0) {
      this.draggingLook = !this.pointerLocked;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      if (this.inShip) {
        this.fireShipWeapons();
      } else if (this.getSelectedHotbarWeapon()) {
        this.fireWeapon();
      } else {
        this.mouseMiningHeld = true;
      }
    } else if (e.button === 2) {
      if (this.inShip && !this.nearVendor) {
        this.draggingLook = true;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        return;
      }
      if (this.tryInteractTargetBlock()) return;
      if (this.tryInteractTargetedCrop()) return;
      if (this.nearOrbitalSite) this.collectNearestOrbitalSite();
      else if (this.nearTomb) this.recoverNearestTomb();
      else if (this.nearDungeonVault) this.collectNearestDungeonVault();
      else if (this.nearLootPoi) this.collectNearestPoi();
      else if (this.nearLevelBench && this.callbacks.onOpenLevelBench) {
        this.exitPointerLock();
        this.callbacks.onOpenLevelBench();
      } else if (this.nearVendor && this.callbacks.onOpenTrade) {
        this.exitPointerLock();
        this.callbacks.onOpenTrade(this.nearVendor.kind);
      } else this.placeSelectedBlock();
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.mouseMiningHeld = false;
      this.draggingLook = false;
    } else if (e.button === 2) {
      this.draggingLook = false;
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    this.selectedSlot = (this.selectedSlot + dir + HOTBAR_SIZE) % HOTBAR_SIZE;
    this.syncToolFromSelectedSlot();
    this.emitHud();
  };

  private onContextMenu = (e: MouseEvent) => {
    if (e.target === this.renderer.domElement) {
      e.preventDefault();
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onBeforeUnload = () => {
    this.saveFullAutoSave(true);
  };

  private onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      this.saveFullAutoSave(true);
    }
  };

  private onUnlockAudio = () => {
    this.audio.unlock();
  };

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerdown', this.onUnlockAudio);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('mousemove', this.onMouseMove);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    canvas.addEventListener('contextmenu', this.onContextMenu);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onUnlockAudio);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('mousemove', this.onMouseMove);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    canvas.removeEventListener('wheel', this.onWheel);
    canvas.removeEventListener('contextmenu', this.onContextMenu);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
  }

  private collidesWithWorld(x: number, y: number, z: number): boolean {
    const r = 0.32;
    const h = 1.65;
    const minX = Math.floor(x - r);
    const maxX = Math.floor(x + r);
    const minY = Math.floor(y);
    const maxY = Math.floor(y + h);
    const minZ = Math.floor(z - r);
    const maxZ = Math.floor(z + r);

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.world.isSolidAt(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  private updatePlayerPhysics(dt: number) {
    const planet = PLANETS[this.planetId];
    const gp = this.gamepad.state;
    const moveF = THREE.MathUtils.clamp(
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
        this.touchMoveZ +
        gp.moveForward,
      -1,
      1,
    );
    const moveS = THREE.MathUtils.clamp(
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
        this.touchMoveX +
        gp.moveX,
      -1,
      1,
    );

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    _forward.set(-sinY, 0, -cosY);
    _right.set(cosY, 0, -sinY);

    _vec3A.set(0, 0, 0);
    _vec3A.addScaledVector(_forward, moveF);
    _vec3A.addScaledVector(_right, moveS);
    if (_vec3A.lengthSq() > 1) _vec3A.normalize();

    // True Orbital Space: Infinite Zero-G EVA Jetpack + Speed Booster (Ctrl / LT) + Magnetic Deck Walking
    if (this.playfield === 'orbit') {
      const sbOrbit = this.getActiveSkillBonuses();
      const armorOrbit = this.getArmorBonuses();
      const orbitMoveMult = sbOrbit.moveSpeedMult * armorOrbit.moveSpeedMult;
      const spaceHeld = this.keys.has('Space') || this.touchJumpHeld || gp.jumpHeld;
      const shiftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || gp.crouchHeld;
      const boostHeld =
        this.keys.has('ControlLeft') || this.keys.has('ControlRight') || gp.boostHeld;
      const moveU = THREE.MathUtils.clamp((spaceHeld ? 1 : 0) - (shiftHeld ? 1 : 0) + gp.vertical, -1, 1);

      let standingOnDeck = false;
      if (this.orbitalStation) {
        const ox = this.orbitalStation.dockPos.x;
        const oz = this.orbitalStation.dockPos.z;
        const half = this.orbitalStation.deckHalfSize;
        const deckY = this.orbitalStation.deckY;
        if (
          Math.abs(this.playerPos.x - ox) <= half &&
          Math.abs(this.playerPos.z - oz) <= half &&
          this.playerPos.y <= deckY + 0.4 &&
          this.playerPos.y >= deckY - 1.5 &&
          !spaceHeld
        ) {
          standingOnDeck = true;
          this.playerPos.y = deckY + 0.04;
          this.playerVel.y = 0;
          this.onGround = true;
        }
      }

      const evaThrusting =
        !standingOnDeck && (Math.abs(moveF) > 0.05 || Math.abs(moveS) > 0.05 || Math.abs(moveU) > 0.05);
      const maxBoostSec = this.getMaxJetpackDurationSec();
      if (this.jetpackBurnout && (standingOnDeck || this.energy >= 20)) {
        this.jetpackBurnout = false;
      }
      const canSpaceBoost =
        evaThrusting &&
        boostHeld &&
        (this.gameMode === 'creative' || (!this.jetpackBurnout && this.energy > 0.2));

      this.spaceBoosterActive = canSpaceBoost;
      this.energyDraining = canSpaceBoost && this.gameMode !== 'creative';
      if (canSpaceBoost && this.gameMode !== 'creative') {
        this.energy = Math.max(0, this.energy - (100 / maxBoostSec) * dt);
        if (this.energy <= 0.05) {
          this.energy = 0;
          this.jetpackBurnout = true;
        }
      }

      const evaSpeed = standingOnDeck
        ? 6.2 * orbitMoveMult
        : (canSpaceBoost ? 21.5 : 9.6) * orbitMoveMult;
      const verticalVel = standingOnDeck
        ? 0
        : canSpaceBoost
          ? moveU * 15.0 + moveF * Math.sin(this.pitch) * 9.5
          : moveU * 7.5 + moveF * Math.sin(this.pitch) * 4.5;
      this.playerVel.x = THREE.MathUtils.damp(
        this.playerVel.x,
        _vec3A.x * evaSpeed,
        standingOnDeck ? 11 : canSpaceBoost ? 6.5 : 4.5,
        dt,
      );
      this.playerVel.z = THREE.MathUtils.damp(
        this.playerVel.z,
        _vec3A.z * evaSpeed,
        standingOnDeck ? 11 : canSpaceBoost ? 6.5 : 4.5,
        dt,
      );
      if (!standingOnDeck) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, verticalVel, canSpaceBoost ? 6.5 : 4.5, dt);
        this.onGround = false;
      }

      this.jetpackActive = evaThrusting;
      this.audio.setThrustIntensity(canSpaceBoost ? 0.92 : evaThrusting ? 0.35 : 0, canSpaceBoost);
      if (canSpaceBoost && Math.random() < dt * 24) {
        this.particles.burst(
          this.playerPos.x - _forward.x * 0.55,
          this.playerPos.y + 0.9,
          this.playerPos.z - _forward.z * 0.55,
          '#38bdf8',
          2,
        );
      }

      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + this.playerVel.x * dt, -175, 175);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + this.playerVel.z * dt, -175, 175);
      if (!standingOnDeck) {
        this.playerPos.y = THREE.MathUtils.clamp(this.playerPos.y + this.playerVel.y * dt, -30, 108);
      }

      if (standingOnDeck && Math.hypot(this.playerVel.x, this.playerVel.z) > 1.8) {
        this.audio.playFootstep();
      }

      const shakeX = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
      const shakeY = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
      this.camera.position.set(this.playerPos.x + shakeX, this.playerPos.y + 1.52 + shakeY, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;
      return;
    }

    // Smooth 3D Creative Free-Flight mode for effortless ship & base architecture
    if (this.gameMode === 'creative' && this.creativeFly) {
      this.spaceBoosterActive = false;
      this.energyDraining = false;
      const flySpeed = this.keys.has('ControlLeft') || this.keys.has('ControlRight') || gp.boostHeld ? 21 : 13.5;
      const moveU = THREE.MathUtils.clamp(
        (this.keys.has('Space') || this.touchJumpHeld ? 1 : 0) -
          (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0) +
          gp.vertical,
        -1,
        1,
      );

      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _vec3A.x * flySpeed, 10, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _vec3A.z * flySpeed, 10, dt);
      this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, moveU * 11, 10, dt);
      this.jetpackActive = Math.abs(moveU) > 0.1;
      this.onGround = false;
      this.audio.setThrustIntensity(0);

      const nextX = this.playerPos.x + this.playerVel.x * dt;
      if (!this.collidesWithWorld(nextX, this.playerPos.y, this.playerPos.z)) this.playerPos.x = nextX;
      const nextZ = this.playerPos.z + this.playerVel.z * dt;
      if (!this.collidesWithWorld(this.playerPos.x, this.playerPos.y, nextZ)) this.playerPos.z = nextZ;
      const nextY = THREE.MathUtils.clamp(this.playerPos.y + this.playerVel.y * dt, 2, 96);
      if (!this.collidesWithWorld(this.playerPos.x, nextY, this.playerPos.z)) this.playerPos.y = nextY;

      this.inWater = false;
      this.isUnderwater = false;
      this.camera.position.set(this.playerPos.x, this.playerPos.y + 1.52, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;
      return;
    }

    // Detect swimming / underwater immersion
    const feetInWater =
      this.playfield === 'planet' &&
      this.world.isWaterAt(this.playerPos.x, this.playerPos.y + 0.22, this.playerPos.z);
    const torsoInWater =
      this.playfield === 'planet' &&
      this.world.isWaterAt(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z);
    const eyeInWater =
      this.playfield === 'planet' &&
      this.world.isWaterAt(this.playerPos.x, this.playerPos.y + 1.52, this.playerPos.z);
    const wasInWater = this.inWater;
    this.inWater = feetInWater || torsoInWater;
    this.isUnderwater = eyeInWater;

    if (!wasInWater && this.inWater) {
      if (this.playerVel.y < -3.5) {
        this.particles.burst(this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, '#38bdf8', 10);
        this.audio.playWaterSplash(false);
      } else {
        this.audio.playWaterSplash(true);
      }
      this.playerVel.y *= 0.22;
    }

    const sbMove = this.getActiveSkillBonuses();
    const armorMove = this.getArmorBonuses();
    const totalMoveMult = sbMove.moveSpeedMult * armorMove.moveSpeedMult;
    const maxJetpackSec = this.getMaxJetpackDurationSec();
    this.spaceBoosterActive = false;
    const sprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || gp.boostHeld) &&
      (this.gameMode === 'creative' || (this.thirst > 10 && this.hunger > 10));
    const spaceHeld = this.keys.has('Space') || this.touchJumpHeld || gp.jumpHeld;
    const diveHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || gp.crouchHeld;

    if (this.inWater) {
      const swimSpeed = (sprint ? 4.9 : 3.7) * totalMoveMult;
      const waterFlow =
        this.playfield === 'planet'
          ? this.world.getWaterFlowVector(this.playerPos.x, this.playerPos.y + 0.35, this.playerPos.z)
          : { x: 0, y: 0, z: 0 };
      const flowPush = 2.15;
      this.playerVel.x = THREE.MathUtils.damp(
        this.playerVel.x,
        _vec3A.x * swimSpeed + waterFlow.x * flowPush,
        5.5,
        dt,
      );
      this.playerVel.z = THREE.MathUtils.damp(
        this.playerVel.z,
        _vec3A.z * swimSpeed + waterFlow.z * flowPush,
        5.5,
        dt,
      );

      let targetVy = -0.85 + waterFlow.y; // Gentle natural sink + waterfall current
      if (spaceHeld) {
        targetVy = 4.6;
      } else if (diveHeld) {
        targetVy = -3.6;
      } else if (!torsoInWater && feetInWater) {
        targetVy = -0.25 + waterFlow.y * 0.4;
      }
      this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, targetVy, 6.2, dt);
      this.jetpackActive = false;
      this.energyDraining = false;
      this.jetpackBurnout = false;
      this.coyoteTimer = 0.1;
      this.jumpBufferTimer = 0;
      this.audio.setThrustIntensity(0);
    } else {
      const speed = (sprint ? 7.6 : 5.4) * totalMoveMult;
      const accel = this.onGround ? 14 : 6.5;

      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _vec3A.x * speed, accel, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _vec3A.z * speed, accel, dt);

      if (this.onGround) {
        this.coyoteTimer = 0.13;
        this.jetpackBurnout = false;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.playerVel.y = Math.sqrt(2 * planet.gravity * 1.65);
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
      }

      const canJetpack =
        !this.onGround &&
        spaceHeld &&
        (this.gameMode === 'creative' || (!this.jetpackBurnout && this.energy > 0.2));
      if (canJetpack) {
        this.jetpackActive = true;
        this.energyDraining = this.gameMode !== 'creative';
        this.playerVel.y = Math.min(6.4, this.playerVel.y + (planet.gravity + 15.5) * dt);
        if (this.gameMode !== 'creative') {
          this.energy = Math.max(0, this.energy - (100 / maxJetpackSec) * dt);
          if (this.energy <= 0.05) {
            this.energy = 0;
            this.jetpackBurnout = true;
          }
        }
        this.audio.setThrustIntensity(0.75, false);
      } else {
        this.jetpackActive = false;
        this.energyDraining = false;
        this.playerVel.y -= planet.gravity * dt;
        this.playerVel.y = Math.max(this.playerVel.y, -26);
        this.audio.setThrustIntensity(0);
      }
    }

    const nextX = this.playerPos.x + this.playerVel.x * dt;
    if (!this.collidesWithWorld(nextX, this.playerPos.y, this.playerPos.z)) {
      this.playerPos.x = nextX;
    } else if ((this.onGround || this.inWater) && !this.collidesWithWorld(nextX, this.playerPos.y + 1.05, this.playerPos.z)) {
      this.playerPos.x = nextX;
      this.playerPos.y = Math.floor(this.playerPos.y) + 1.02;
    } else {
      this.playerVel.x = 0;
    }

    const nextZ = this.playerPos.z + this.playerVel.z * dt;
    if (!this.collidesWithWorld(this.playerPos.x, this.playerPos.y, nextZ)) {
      this.playerPos.z = nextZ;
    } else if ((this.onGround || this.inWater) && !this.collidesWithWorld(this.playerPos.x, this.playerPos.y + 1.05, nextZ)) {
      this.playerPos.z = nextZ;
      this.playerPos.y = Math.floor(this.playerPos.y) + 1.02;
    } else {
      this.playerVel.z = 0;
    }

    const prevVy = this.playerVel.y;
    const nextY = this.playerPos.y + this.playerVel.y * dt;
    if (!this.collidesWithWorld(this.playerPos.x, nextY, this.playerPos.z)) {
      this.playerPos.y = nextY;
      this.onGround = false;
    } else {
      if (this.playerVel.y < 0) {
        if (!this.inWater && prevVy < -14.5 && this.gameMode !== 'creative') {
          const dmg = Math.round((-prevVy - 13.5) * 2.4);
          this.damagePlayer(dmg, 'Impacto forte na aterrissagem!', false, {
            sourceKey: 'fall',
            kind: 'fall',
          });
        }
        this.playerPos.y = Math.floor(nextY) + 1.001;
        this.onGround = true;
      } else {
        this.playerPos.y = Math.floor(nextY + 1.65) - 1.66;
      }
      this.playerVel.y = 0;
    }

    // Solid walking support on any Planetary City Plaza
    for (const hub of this.villageHubs.values()) {
      const distV = Math.hypot(
        this.playerPos.x - hub.centerPos.x,
        this.playerPos.z - hub.centerPos.z,
      );
      const plazaY = hub.centerPos.y - 0.94;
      if (distV <= 11.4 && this.playerPos.y < plazaY && this.playerPos.y > plazaY - 3.0) {
        this.playerPos.y = plazaY;
        if (this.playerVel.y < 0) this.playerVel.y = 0;
        this.onGround = true;
        break;
      }
    }

    if (this.playerPos.y < 2) {
      this.playerPos.y = this.world.getTerrainHeight(this.playerPos.x, this.playerPos.z) + 2;
      this.playerVel.y = 0;
    }

    if (this.onGround && Math.hypot(this.playerVel.x, this.playerVel.z) > 1.8) {
      this.audio.playFootstep();
    }

    const underBlock = this.world.getBlock(this.playerPos.x, this.playerPos.y - 0.25, this.playerPos.z);
    if (underBlock === BlockId.MAGMA_ROCK && this.onGround && this.gameMode !== 'creative') {
      this.damagePlayer(18 * dt, 'Cuidado: Rocha Magmática escaldante!', false, {
        sourceKey: 'hazard:magma',
        kind: 'hazard',
      });
    }

    const bob =
      this.onGround && Math.hypot(this.playerVel.x, this.playerVel.z) > 1.2
        ? Math.sin(performance.now() * 0.011) * 0.045
        : 0;
    const shakeX = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    const shakeY = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;

    this.camera.position.set(
      this.playerPos.x + shakeX,
      this.playerPos.y + 1.52 + bob + shakeY,
      this.playerPos.z,
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
  }

  private updateSpaceshipPhysics(dt: number) {
    const gp = this.gamepad.state;
    const keyMoveF =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const keyMoveS =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const keyMoveU =
      (this.keys.has('Space') || this.touchJumpHeld ? 1 : 0) -
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0);

    const moveF = THREE.MathUtils.clamp(keyMoveF + this.touchMoveZ + gp.moveForward, -1, 1);
    const moveS = THREE.MathUtils.clamp(keyMoveS + this.touchMoveX + gp.moveX, -1, 1);
    const moveU = THREE.MathUtils.clamp(keyMoveU + gp.vertical, -1, 1);
    const boostInput = this.keys.has('ControlLeft') || this.keys.has('ControlRight') || gp.boostHeld;
    const boostMult = boostInput ? 1.35 : 1.0;

    // Support piloting a friend's shared remote ship OR our own assembled modular ship!
    if (this.pilotingRemoteShipId) {
      const rs = this.remoteShips.get(this.pilotingRemoteShipId);
      if (!rs) {
        this.inShip = false;
        this.pilotingRemoteShipId = null;
        this.boardedRemoteShipId = null;
        this.audio.setThrustIntensity(0);
        return;
      }
      const spec = SHIP_CLASS_SPECS[rs.info.shipClass];
      const isHover = rs.info.shipClass === 'hover';
      const isOrbit = this.playfield === 'orbit';
      const full3D = !isHover || isOrbit;
      const pos = rs.mesh.group.position;

      const wantsThrust = Math.abs(moveF) > 0.04 || Math.abs(moveS) > 0.04 || Math.abs(moveU) > 0.04;
      const turnAgility = rs.info.shipClass === 'large' ? 4.8 : isHover ? 8.2 : 7.2;
      const prevYaw = rs.mesh.group.rotation.y;
      const curYaw = THREE.MathUtils.damp(prevYaw, this.yaw, turnAgility, dt);
      const targetPitch = full3D ? THREE.MathUtils.clamp(this.pitch, -1.22, 1.22) : THREE.MathUtils.clamp(-moveF * 0.1, -0.18, 0.18);
      this.remoteShipPitch = THREE.MathUtils.damp(this.remoteShipPitch, targetPitch, turnAgility, dt);

      const yawRate = THREE.MathUtils.clamp((this.yaw - curYaw) * 0.85, -1, 1);
      const maxBank = rs.info.shipClass === 'large' ? 0.34 : isHover ? 0.24 : 0.56;
      const targetRoll = THREE.MathUtils.clamp(-moveS * 0.28 + yawRate * 0.42, -maxBank, maxBank);
      this.remoteShipRoll = THREE.MathUtils.damp(this.remoteShipRoll, targetRoll, 6.2, dt);

      const sinY = Math.sin(curYaw);
      const cosY = Math.cos(curYaw);
      const sinP = full3D ? Math.sin(this.remoteShipPitch) : 0;
      const cosP = full3D ? Math.cos(this.remoteShipPitch) : 1;
      // True 3-axis (X, Y, Z) forward nose vector aligned to yaw & pitch
      _forward.set(-sinY * cosP, sinP, -cosY * cosP);
      _right.set(cosY, 0, -sinY);

      const targetSpeed = spec.baseSpeed * (isOrbit ? 1.25 : 1.0) * boostMult;
      const climbSpeed = (rs.info.shipClass === 'large' ? 11.2 : 13.4) * (boostInput ? 1.2 : 1.0);
      _vec3A.set(0, 0, 0);
      _vec3A.addScaledVector(_forward, moveF * targetSpeed);
      _vec3A.addScaledVector(_right, moveS * targetSpeed * 0.68);
      if (isHover && !isOrbit) {
        this.hoverTargetOffset = THREE.MathUtils.clamp(this.hoverTargetOffset + moveU * 2.8 * dt, 1.35, 4.4);
        _vec3A.y = 0;
      } else {
        _vec3A.y += moveU * climbSpeed;
      }

      const dampRate = rs.info.shipClass === 'large' ? 3.2 : isHover ? 6.2 : 4.8;
      this.remoteShipVel.x = THREE.MathUtils.damp(this.remoteShipVel.x, _vec3A.x, dampRate, dt);
      this.remoteShipVel.y = THREE.MathUtils.damp(this.remoteShipVel.y, _vec3A.y, dampRate, dt);
      this.remoteShipVel.z = THREE.MathUtils.damp(this.remoteShipVel.z, _vec3A.z, dampRate, dt);

      let nextX = pos.x + this.remoteShipVel.x * dt;
      let nextY = pos.y + this.remoteShipVel.y * dt;
      let nextZ = pos.z + this.remoteShipVel.z * dt;
      let touchingGround = false;
      if (isOrbit) {
        nextX = THREE.MathUtils.clamp(nextX, -190, 190);
        nextZ = THREE.MathUtils.clamp(nextZ, -190, 190);
        nextY = THREE.MathUtils.clamp(nextY, -42, 118);
        pos.set(nextX, nextY, nextZ);
      } else {
        const nextGroundY = this.world.getTerrainHeight(nextX, nextZ) + 1.05;
        pos.x = nextX;
        pos.z = nextZ;
        if (isHover) {
          pos.y = Math.max(nextGroundY, THREE.MathUtils.damp(pos.y, nextGroundY + this.hoverTargetOffset, 6.5, dt));
        } else {
          const clampedY = THREE.MathUtils.clamp(nextY, 4, 110);
          if (clampedY <= nextGroundY + 0.05) {
            pos.y = nextGroundY;
            if (this.remoteShipVel.y < 0) this.remoteShipVel.y = 0;
            touchingGround = true;
          } else {
            pos.y = clampedY;
          }
        }
      }

      rs.mesh.group.rotation.order = 'YXZ';
      rs.mesh.group.rotation.y = curYaw;
      rs.mesh.group.rotation.x = touchingGround ? Math.max(0, this.remoteShipPitch * 0.25) : this.remoteShipPitch;
      rs.mesh.group.rotation.z = touchingGround ? this.remoteShipRoll * 0.25 : this.remoteShipRoll;

      rs.info.x = pos.x;
      rs.info.y = pos.y;
      rs.info.z = pos.z;
      rs.info.yaw = curYaw;
      rs.info.thrusting = wantsThrust;
      rs.targetPos.copy(pos);
      rs.targetYaw = curYaw;

      const thrust = Math.min(1, this.remoteShipVel.length() / Math.max(10, spec.baseSpeed));
      this.audio.setThrustIntensity(0.2 + thrust * 0.78, true);
      for (const g of rs.mesh.thrusterGlows) {
        g.visible = wantsThrust || isOrbit;
        g.scale.set(1, 0.65 + thrust * 1.45, 1);
      }

      if (this.isOnlineRoom && this.connected) {
        this.coop.sendShipUpdate({
          shipId: rs.info.id,
          planetId: this.planetId,
          playfield: this.playfield,
          x: pos.x,
          y: pos.y,
          z: pos.z,
          yaw: curYaw,
          vx: this.remoteShipVel.x,
          vy: this.remoteShipVel.y,
          vz: this.remoteShipVel.z,
          thrusting: wantsThrust || isOrbit,
        });
      }

      this.playerPos.copy(pos).add(_vec3B.set(0, 1.5, 0));
      const camDist = Math.max(8.5, rs.mesh.boundingRadius * 2.15 + 3.2);
      const camLift = Math.max(2.6, rs.mesh.boundingRadius * 0.62 + 1.15);
      const aimSinP = Math.sin(this.pitch);
      const aimCosP = Math.cos(this.pitch);
      const aimSinY = Math.sin(curYaw);
      const aimCosY = Math.cos(curYaw);
      _vec3B.set(-aimSinY * aimCosP, aimSinP, -aimCosY * aimCosP);
      _vec3C.set(pos.x - _vec3B.x * camDist, pos.y - _vec3B.y * camDist + camLift, pos.z - _vec3B.z * camDist);
      if (!isOrbit) {
        const camGroundY = this.world.getTerrainHeight(_vec3C.x, _vec3C.z) + 1.1;
        if (_vec3C.y < camGroundY) _vec3C.y = camGroundY;
      }
      this.camera.position.lerp(_vec3C, 1 - Math.exp(-9.5 * dt));
      this.camera.lookAt(
        pos.x + _vec3B.x * 16,
        pos.y + 1.1 + _vec3B.y * 16,
        pos.z + _vec3B.z * 16,
      );
      return;
    }

    if (!this.activeShip || !this.modularShipMesh) {
      this.inShip = false;
      this.audio.setThrustIntensity(0);
      return;
    }

    if (this.fuelWarningCooldown > 0) this.fuelWarningCooldown -= dt;
    if (this.shipLiftWarningCooldown > 0) this.shipLiftWarningCooldown -= dt;
    if (this.shipCombatExtenderHitCooldown > 0) this.shipCombatExtenderHitCooldown -= dt;

    const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
    const isHover = this.activeShip.shipClass === 'hover';
    const isOrbit = this.playfield === 'orbit';
    const full3D = !isHover || isOrbit;
    const extraThrusters = Math.max(0, this.activeShip.thrusterCount - spec.minThrusters);
    const thrusterMult = 1 + Math.min(0.45, extraThrusters * 0.12);

    const groundY = isOrbit ? -100 : this.world.getTerrainHeight(this.shipPos.x, this.shipPos.z) + 1.05;
    const isAirborne = isOrbit ? true : this.shipPos.y > groundY + 0.5;
    const wantsThrust = Math.abs(moveF) > 0.04 || Math.abs(moveS) > 0.04 || Math.abs(moveU) > 0.04;
    const hasOrbitalFuel = this.gameMode === 'creative' || this.activeShip.orbitalFuel > 0.05;

    // Update normalized thruster activity for dynamic energy load calculation
    const targetThrustAct = wantsThrust ? (boostInput ? 1.15 : 0.85) : !isOrbit && isAirborne ? 0.35 : 0;
    this.shipThrustActivity = THREE.MathUtils.damp(this.shipThrustActivity, targetThrustAct, 5.0, dt);

    const gridStats = this.getActiveShipGridStats();
    const economyOff = Boolean(gridStats?.economyModeActive);
    const effectiveHasPropulsion = hasOrbitalFuel && !economyOff && gridStats?.powerState !== 'blackout';
    const accelMult = gridStats ? gridStats.accelMult : 1.0;
    const climbMult = gridStats ? gridStats.climbMult : 1.0;
    const brakingMult = gridStats ? gridStats.brakingMult : 1.0;
    const hoverHeightMult = gridStats ? gridStats.hoverHeightMult : 1.0;
    const canLiftOff = gridStats ? gridStats.canLiftOff : true;

    const handlingFactor = Math.max(0.42, Math.min(1.15, (accelMult + brakingMult) * 0.52));
    const turnAgility = (this.activeShip.shipClass === 'large' ? 4.8 : isHover ? 8.2 : 7.2) * handlingFactor;
    this.shipYaw = THREE.MathUtils.damp(this.shipYaw, this.yaw, turnAgility, dt);

    const desiredPitch = effectiveHasPropulsion
      ? full3D
        ? THREE.MathUtils.clamp(this.pitch, -1.22, 1.22)
        : THREE.MathUtils.clamp(-moveF * 0.12 * hoverHeightMult, -0.18, 0.18)
      : 0.05;
    this.shipPitch = THREE.MathUtils.damp(this.shipPitch, desiredPitch, turnAgility, dt);

    const yawError = THREE.MathUtils.clamp((this.yaw - this.shipYaw) * 0.85, -1, 1);
    const maxBank = (this.activeShip.shipClass === 'large' ? 0.34 : isHover ? 0.24 : 0.56) * Math.max(0.5, handlingFactor);
    const desiredRoll = effectiveHasPropulsion
      ? THREE.MathUtils.clamp(-moveS * 0.28 + yawError * 0.42, -maxBank, maxBank)
      : 0;
    this.shipRoll = THREE.MathUtils.damp(this.shipRoll, desiredRoll, 6.2, dt);

    const sinY = Math.sin(this.shipYaw);
    const cosY = Math.cos(this.shipYaw);
    const sinP = full3D ? Math.sin(this.shipPitch) : 0;
    const cosP = full3D ? Math.cos(this.shipPitch) : 1;
    // True 3-axis (X, Y, Z) forward nose vector aligned to yaw & pitch
    _forward.set(-sinY * cosP, sinP, -cosY * cosP);
    _right.set(cosY, 0, -sinY);

    _vec3A.set(0, 0, 0);
    if (effectiveHasPropulsion) {
      const targetSpeed = spec.baseSpeed * thrusterMult * (isOrbit ? 1.25 : 1.0) * boostMult * accelMult;
      const strafeSpeed = targetSpeed * 0.68;
      const climbSpeed = (this.activeShip.shipClass === 'large' ? 11.2 : 13.4) * thrusterMult * (boostInput ? 1.2 : 1.0) * climbMult;

      _vec3A.addScaledVector(_forward, moveF * targetSpeed);
      _vec3A.addScaledVector(_right, moveS * strafeSpeed);

      if (isHover && !isOrbit) {
        const maxHover = 1.35 + (4.4 - 1.35) * hoverHeightMult;
        this.hoverTargetOffset = THREE.MathUtils.clamp(this.hoverTargetOffset + moveU * 2.8 * dt, 0.9, maxHover);
        _vec3A.y = 0;
      } else if (!isOrbit && !canLiftOff) {
        // Hard lift-off cap under planetary gravity when TWR < 1.0 (Empyrion mass/thrust rule)
        _vec3A.y = isAirborne ? -3.4 : Math.min(0, _vec3A.y);
        if ((moveU > 0.1 || _forward.y * moveF > 0.15) && this.shipLiftWarningCooldown <= 0) {
          this.shipLiftWarningCooldown = 4.2;
          this.audio.playTierDeny();
          this.showBanner(
            `Empuxo vertical insuficiente (TWR ${gridStats?.thrustToWeightRatio.toFixed(2)} em ${gridStats?.gravityG.toFixed(2)}g)! Alivie carga ou adicione propulsores.`,
          );
        }
      } else {
        _vec3A.y += moveU * climbSpeed;
      }

      if (this.gameMode !== 'creative' && (wantsThrust || (!isOrbit && isAirborne))) {
        const gravBurnMult = isOrbit ? 0.85 : 0.78 + (gridStats?.gravityG ?? 0.66) * 0.42;
        const cpuBurnPenalty = gridStats ? 1 / Math.max(0.5, gridStats.efficiencyCPU) : 1.0;
        const burnMult =
          (wantsThrust ? (moveU > 0 || _vec3A.y > 2.5 ? 1.2 : 1.0) : isOrbit ? 0.08 : 0.2) *
          (boostInput && wantsThrust ? 1.25 : 1.0) *
          gravBurnMult *
          cpuBurnPenalty;
        const hasFusionDrive = (this.activeShip.fusionCount ?? 0) > 0 && this.deuteriumWaterSec > 0;
        const hasFissionDrive = (this.activeShip.fissionCount ?? 0) > 0 && this.uraniumFuelSec > 0;
        const reactorEconomy = hasFusionDrive ? 0.55 : hasFissionDrive ? 0.75 : 1.0;
        this.activeShip.orbitalFuel = Math.max(
          0,
          this.activeShip.orbitalFuel - spec.orbitalFuelBurn * burnMult * reactorEconomy * dt,
        );
      }
    } else {
      _vec3A.y = isOrbit ? 0 : isAirborne ? -4.2 : 0;
      if (wantsThrust && this.fuelWarningCooldown <= 0) {
        this.fuelWarningCooldown = 4.5;
        this.audio.playTierDeny();
        if (economyOff) {
          this.showBanner('Propulsores em Modo Economia! Reative em [B] → Grupos de Sinal para voar.');
        } else if (gridStats?.powerState === 'blackout') {
          this.showBanner('Nave sem energia (Blackout)! Abasteça reatores ou desligue subsistemas em [B].');
        } else {
          this.showBanner('Combustível Orbital esgotado! Pressione B para abastecer o Motor Comum.');
        }
      }
    }

    const baseDampRate = this.activeShip.shipClass === 'large' ? 3.2 : isHover ? 6.2 : 4.8;
    const dampRate = Math.max(1.2, baseDampRate * brakingMult);
    this.shipVel.x = THREE.MathUtils.damp(this.shipVel.x, _vec3A.x, dampRate, dt);
    this.shipVel.y = THREE.MathUtils.damp(this.shipVel.y, _vec3A.y, dampRate, dt);
    this.shipVel.z = THREE.MathUtils.damp(this.shipVel.z, _vec3A.z, dampRate, dt);

    let nextX = this.shipPos.x + this.shipVel.x * dt;
    let nextY = this.shipPos.y + this.shipVel.y * dt;
    let nextZ = this.shipPos.z + this.shipVel.z * dt;
    let touchingGround = false;

    if (isOrbit) {
      nextX = THREE.MathUtils.clamp(nextX, -190, 190);
      nextZ = THREE.MathUtils.clamp(nextZ, -190, 190);
      nextY = THREE.MathUtils.clamp(nextY, -42, 118);

      if (this.orbitalStation) {
        const ox = this.orbitalStation.dockPos.x;
        const oz = this.orbitalStation.dockPos.z;
        const half = this.orbitalStation.deckHalfSize + 1.5;
        const deckY = this.orbitalStation.deckY;
        if (Math.abs(nextX - ox) <= half && Math.abs(nextZ - oz) <= half && this.shipPos.y >= deckY - 1.5 && nextY < deckY + 0.16) {
          nextY = deckY + 0.16;
          if (this.shipVel.y < 0) this.shipVel.y = 0;
          touchingGround = true;
        }
      }

      this.shipPos.set(nextX, nextY, nextZ);

      if (this.shipPos.y <= -38) {
        this.reenterPlanetAtmosphere();
        return;
      }
    } else {
      const nextGroundY = this.world.getTerrainHeight(nextX, nextZ) + 1.05;
      this.shipPos.x = nextX;
      this.shipPos.z = nextZ;

      if (isHover) {
        const desiredHoverY = effectiveHasPropulsion
          ? nextGroundY + Math.max(0.45, this.hoverTargetOffset * hoverHeightMult)
          : nextGroundY;
        this.shipPos.y = Math.max(nextGroundY, THREE.MathUtils.damp(this.shipPos.y, desiredHoverY, 6.5 * Math.max(0.45, hoverHeightMult), dt));
      } else {
        const clampedY = THREE.MathUtils.clamp(nextY, 4, 110);
        if (clampedY <= nextGroundY + 0.05) {
          this.shipPos.y = nextGroundY;
          if (this.shipVel.y < 0) this.shipVel.y = 0;
          touchingGround = true;
        } else {
          this.shipPos.y = clampedY;
        }
      }

      if (this.world.isSolidAt(this.shipPos.x, this.shipPos.y + 1, this.shipPos.z)) {
        this.shipPos.y += 1.5;
      }

      if (spec.canExitAtmosphere && this.shipPos.y >= ORBIT_EXIT_ALTITUDE_Y) {
        this.enterOrbitPlayfield();
        return;
      }
    }

    this.modularShipMesh.group.position.copy(this.shipPos);
    this.modularShipMesh.group.rotation.order = 'YXZ';
    this.modularShipMesh.group.rotation.y = this.shipYaw;
    this.modularShipMesh.group.rotation.x = touchingGround ? Math.max(0, this.shipPitch * 0.25) : this.shipPitch;
    this.modularShipMesh.group.rotation.z = touchingGround ? this.shipRoll * 0.25 : this.shipRoll;

    const thrust = effectiveHasPropulsion ? Math.min(1, this.shipVel.length() / Math.max(10, spec.baseSpeed)) : 0;
    const thrustActive = effectiveHasPropulsion && (wantsThrust || isAirborne);
    this.audio.setThrustIntensity(effectiveHasPropulsion ? 0.2 + thrust * 0.78 : 0, true);
    for (const g of this.modularShipMesh.thrusterGlows) {
      g.visible = thrustActive;
      g.scale.set(1, (0.65 + thrust * 1.45) * (boostInput && wantsThrust ? 1.25 : 1), 1);
    }
    for (const r of this.modularShipMesh.jumpRings) {
      r.rotation.y += dt * (this.activeShip.jumpFuel > 0 ? 2.4 : 0.6);
    }
    for (const c of this.modularShipMesh.reactorCores) {
      c.rotation.y += dt * 1.8;
      c.rotation.x += dt * 0.9;
    }

    // Broadcast live flight telemetry so crewmates walking inside move with the ship in real time!
    const ownId = this.getOwnSharedShipId();
    if (this.isOnlineRoom && this.connected && ownId) {
      this.coop.sendShipUpdate({
        shipId: ownId,
        planetId: this.planetId,
        playfield: this.playfield,
        x: this.shipPos.x,
        y: this.shipPos.y,
        z: this.shipPos.z,
        yaw: this.shipYaw,
        vx: this.shipVel.x,
        vy: this.shipVel.y,
        vz: this.shipVel.z,
        thrusting: thrustActive,
      });
    }

    this.playerPos.copy(this.shipPos).add(_vec3B.set(0, 1.5, 0));

    // True 3D spherical chase camera behind the ship's 3-axis aim vector (with terrain clearance on planets)
    const camDist = Math.max(8.5, this.modularShipMesh.boundingRadius * 2.15 + 3.2);
    const camLift = Math.max(2.6, this.modularShipMesh.boundingRadius * 0.62 + 1.15);
    const aimSinP = Math.sin(this.pitch);
    const aimCosP = Math.cos(this.pitch);
    _vec3B.set(-sinY * aimCosP, aimSinP, -cosY * aimCosP);
    _vec3C.set(
      this.shipPos.x - _vec3B.x * camDist,
      this.shipPos.y - _vec3B.y * camDist + camLift,
      this.shipPos.z - _vec3B.z * camDist,
    );
    if (!isOrbit) {
      const camGroundY = this.world.getTerrainHeight(_vec3C.x, _vec3C.z) + 1.1;
      if (_vec3C.y < camGroundY) _vec3C.y = camGroundY;
    }
    this.camera.position.lerp(_vec3C, 1 - Math.exp(-9.5 * dt));
    this.camera.lookAt(
      this.shipPos.x + _vec3B.x * 16,
      this.shipPos.y + 1.1 + _vec3B.y * 16,
      this.shipPos.z + _vec3B.z * 16,
    );
  }

  private collidesWithShipLocal(
    lx: number,
    ly: number,
    lz: number,
    mesh: ModularShipEntity,
    solidLookup: Map<string, BlockIdValue>,
  ): boolean {
    const b = mesh.bounds;
    const r = 0.26;
    const h = 1.66;
    const minVx = Math.floor(lx - r + b.offsetX);
    const maxVx = Math.floor(lx + r + b.offsetX);
    const minVy = Math.floor(ly + b.offsetY);
    const maxVy = Math.floor(ly + h + b.offsetY);
    const minVz = Math.floor(lz - r + b.offsetZ);
    const maxVz = Math.floor(lz + r + b.offsetZ);

    for (let vx = minVx; vx <= maxVx; vx++) {
      for (let vy = minVy; vy <= maxVy; vy++) {
        for (let vz = minVz; vz <= maxVz; vz++) {
          const blk = solidLookup.get(`${vx},${vy},${vz}`);
          if (blk !== undefined && (BLOCK_DEFS[blk]?.solid ?? false)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  /** First-person walking physics with artificial gravity & full voxel AABB collision inside own OR friend's moving ship */
  private updateShipInteriorPhysics(dt: number) {
    const ctx = this.getInteriorShipContext();
    if (!ctx) {
      this.inShipInterior = false;
      this.boardedRemoteShipId = null;
      this.shipInteriorPrompt = null;
      return;
    }

    const bounds = ctx.mesh.bounds;
    if (!ctx.isRemote) {
      ctx.mesh.group.position.copy(ctx.pos);
      ctx.mesh.group.rotation.set(0, ctx.yaw, 0);
    }

    // Rotate passenger view naturally as the pilot steers the ship!
    let deltaYaw = ctx.yaw - this.lastShipYawForInterior;
    while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
    while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
    this.yaw += deltaYaw;
    this.lastShipYawForInterior = ctx.yaw;

    const localYaw = this.yaw - ctx.yaw;
    const sinL = Math.sin(localYaw);
    const cosL = Math.cos(localYaw);
    const gp = this.gamepad.state;
    const moveF = THREE.MathUtils.clamp(
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
        this.touchMoveZ +
        gp.moveForward,
      -1,
      1,
    );
    const moveS = THREE.MathUtils.clamp(
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
        this.touchMoveX +
        gp.moveX,
      -1,
      1,
    );

    const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || gp.boostHeld ? 5.2 : 3.6;
    let wishX = -sinL * moveF + cosL * moveS;
    let wishZ = -cosL * moveF - sinL * moveS;
    const len = Math.hypot(wishX, wishZ);
    if (len > 1) {
      wishX /= len;
      wishZ /= len;
    }

    this.shipLocalVel.x = THREE.MathUtils.damp(this.shipLocalVel.x, wishX * speed, 14, dt);
    this.shipLocalVel.z = THREE.MathUtils.damp(this.shipLocalVel.z, wishZ * speed, 14, dt);

    if ((this.jumpBufferTimer > 0 || this.keys.has('Space') || gp.jumpHeld) && this.shipOnGround) {
      this.shipLocalVel.y = 6.2;
      this.shipOnGround = false;
      this.jumpBufferTimer = 0;
    }
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // Artificial ship gravity works identically on planets, in orbit, and while another player flies!
    this.shipLocalVel.y = Math.max(-16, this.shipLocalVel.y - 18 * dt);

    const nextX = this.shipLocalPos.x + this.shipLocalVel.x * dt;
    if (!this.collidesWithShipLocal(nextX, this.shipLocalPos.y, this.shipLocalPos.z, ctx.mesh, ctx.solidLookup)) {
      this.shipLocalPos.x = nextX;
    } else {
      this.shipLocalVel.x = 0;
    }

    const nextZ = this.shipLocalPos.z + this.shipLocalVel.z * dt;
    if (!this.collidesWithShipLocal(this.shipLocalPos.x, this.shipLocalPos.y, nextZ, ctx.mesh, ctx.solidLookup)) {
      this.shipLocalPos.z = nextZ;
    } else {
      this.shipLocalVel.z = 0;
    }

    const nextY = this.shipLocalPos.y + this.shipLocalVel.y * dt;
    if (!this.collidesWithShipLocal(this.shipLocalPos.x, nextY, this.shipLocalPos.z, ctx.mesh, ctx.solidLookup)) {
      this.shipLocalPos.y = nextY;
      this.shipOnGround = false;
    } else {
      if (this.shipLocalVel.y < 0) {
        this.shipOnGround = true;
      }
      this.shipLocalVel.y = 0;
    }

    const cosShip = Math.cos(ctx.yaw);
    const sinShip = Math.sin(ctx.yaw);
    const wx = ctx.pos.x + this.shipLocalPos.x * cosShip + this.shipLocalPos.z * sinShip;
    const wy = ctx.pos.y + this.shipLocalPos.y;
    const wz = ctx.pos.z - this.shipLocalPos.x * sinShip + this.shipLocalPos.z * cosShip;

    const margin = 0.65;
    const outOfBounds =
      Math.abs(this.shipLocalPos.x) > bounds.sizeX * 0.5 + margin ||
      Math.abs(this.shipLocalPos.z) > bounds.sizeZ * 0.5 + margin ||
      this.shipLocalPos.y < -0.55;

    if (outOfBounds) {
      // If another player is actively piloting in flight, prevent accidental slip-out (use X to disembark safely)
      if (ctx.pilotId && ctx.pilotId !== this.coop.getSelfId()) {
        this.shipLocalPos.copy(this.findShipInteriorSpawnFor(ctx.blocks, ctx.mesh, ctx.solidLookup));
        this.shipLocalVel.set(0, 0, 0);
      } else {
        this.inShipInterior = false;
        this.boardedRemoteShipId = null;
        this.shipInteriorPrompt = null;
        this.playerPos.set(
          wx,
          Math.max(wy, this.playfield === 'planet' ? this.world.getTerrainHeight(wx, wz) + 1.05 : wy),
          wz,
        );
        this.playerVel.set(0, 0, 0);
        this.showBanner('Você saiu pela escotilha da nave! Pressione X perto dela para entrar novamente.');
        this.emitHud();
        return;
      }
    }

    this.playerPos.set(wx, wy, wz);
    this.camera.position.set(wx, wy + 1.5, wz);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;

    // Detect closest interactive onboard station near player inside the ship
    const selfId = this.coop.getSelfId();
    const pilotedByOther = Boolean(ctx.pilotId && ctx.pilotId !== selfId);
    let bestPrompt: ShipInteriorPrompt | null = null;
    let bestDist = 2.65;
    for (const v of ctx.blocks) {
      let prompt: ShipInteriorPrompt | null = null;
      if (v.block === BlockId.SHIP_COCKPIT || v.block === BlockId.SHIP_CORE_LARGE || v.block === BlockId.HOVER_CORE) {
        prompt = pilotedByOther
          ? { kind: 'pilot', label: `Piloto no comando: ${ctx.pilotName || 'Amigo'}` }
          : { kind: 'pilot', label: 'Assumir Comando da Nave (E / F)' };
      } else if (v.block === BlockId.CRAFTING_BENCH) {
        prompt = { kind: 'craft', label: 'Usar Bancada de Bordo (E)' };
      } else if (v.block === BlockId.CARGO_POD || v.block === BlockId.STORAGE_CRATE) {
        prompt = { kind: 'cargo', label: 'Abrir Porão & Combustível (E / B)' };
      } else if (
        v.block === BlockId.COAL_GENERATOR ||
        v.block === BlockId.FISSION_REACTOR ||
        v.block === BlockId.FUSION_REACTOR ||
        v.block === BlockId.SOLAR_PANEL
      ) {
        prompt = { kind: 'power', label: 'Gerenciar Energia & Reator (E / P)' };
      } else if (v.block === BlockId.SHIP_DOOR) {
        prompt = { kind: 'exit', label: 'Sair pela Escotilha (E / X)' };
      } else if (v.block === BlockId.CLONE_CHAMBER) {
        const isBound = this.homeSpawnBinding?.chamberId === `ship:own:${v.dx},${v.dy},${v.dz}`;
        prompt = {
          kind: 'clone_chamber',
          label: isBound
            ? 'Câmara de Clonagem · Home Spawn Ativo (E reconfirmar)'
            : 'Vincular Câmara de Clonagem como Home Spawn (E)',
        };
      }
      if (!prompt) continue;

      const bx = v.dx - bounds.offsetX + 0.5;
      const by = v.dy - bounds.offsetY + 0.5;
      const bz = v.dz - bounds.offsetZ + 0.5;
      const dist = Math.hypot(bx - this.shipLocalPos.x, by - (this.shipLocalPos.y + 0.9), bz - this.shipLocalPos.z);
      if (dist < bestDist) {
        bestDist = dist;
        bestPrompt = prompt;
      }
    }
    this.shipInteriorPrompt = bestPrompt;
  }

  private updateMiningAndTarget(dt: number) {
    if (this.tierDenyCooldown > 0) this.tierDenyCooldown -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.shipWeaponCooldown > 0) this.shipWeaponCooldown -= dt;

    if (this.inShip || this.inShipInterior) {
      this.currentTarget = null;
      this.highlightBox.visible = false;
      this.miningElapsed = 0;
      return;
    }

    const effectiveMiningTier = this.getEffectiveMiningTier();

    // In True Orbital Space, allow EVA laser mining of Space Asteroids!
    if (this.playfield === 'orbit') {
      this.currentTarget = null;
      this.highlightBox.visible = false;
      const mining =
        !this.getSelectedHotbarWeapon() &&
        (this.mouseMiningHeld || this.touchMiningHeld || this.gamepadMiningHeld);
      if (mining && this.orbitalSpace) {
        this.camera.getWorldDirection(_vec3A);
        let hitAst = null as (typeof this.orbitalSpace.asteroids)[number] | null;
        let bestDist = 18;
        for (const ast of this.orbitalSpace.asteroids) {
          if (ast.depleted) continue;
          _vec3B.copy(ast.pos).sub(this.camera.position);
          const proj = _vec3B.dot(_vec3A);
          if (proj < 0 || proj > bestDist) continue;
          const perpSq = _vec3B.lengthSq() - proj * proj;
          if (perpSq <= (ast.radius + 1.4) * (ast.radius + 1.4)) {
            bestDist = proj;
            hitAst = ast;
          }
        }
        if (hitAst) {
          if (this.gameMode !== 'creative' && effectiveMiningTier < 1) {
            this.miningElapsed = 0;
            if (this.tierDenyCooldown <= 0) {
              this.tierDenyCooldown = 0.9;
              this.audio.playTierDeny();
              this.showBanner(
                this.miningTier < 1
                  ? 'Fabrique a Multiferramenta Nv. 1 em C para minerar asteroides!'
                  : 'Selecione a Multiferramenta na Barra Rápida (1–9 ou Tab) para minerar asteroides!',
              );
            }
            return;
          }
          const tierCfg = MINING_TIERS[effectiveMiningTier] || MINING_TIERS[1];
          this.audio.playMineTick();
          (this.laserLine.material as THREE.LineBasicMaterial).color.set(tierCfg.color);
          this.showLaserTo(hitAst.pos.x, hitAst.pos.y, hitAst.pos.z);
          this.miningElapsed += dt * tierCfg.speedMult * this.modularDifficulty.miningSpeedMult;
          if (this.miningElapsed >= 0.75) {
            this.miningElapsed = 0;
            this.harvestOrbitalAsteroid(hitAst, false);
          }
          return;
        }
      }
      this.miningElapsed = 0;
      return;
    }

    this.camera.getWorldDirection(_vec3A);
    this.currentTarget = this.world.raycast(this.camera.position, _vec3A, 7.2);

    if (this.currentTarget) {
      this.highlightBox.visible = true;
      this.highlightBox.position.set(
        this.currentTarget.x + 0.5,
        this.currentTarget.y + 0.5,
        this.currentTarget.z + 0.5,
      );
      const tDef = BLOCK_DEFS[this.currentTarget.blockId];
      const locked = this.gameMode !== 'creative' && Boolean(tDef && tDef.minMiningTier > effectiveMiningTier);
      (this.highlightBox.material as THREE.LineBasicMaterial).color.setHex(locked ? 0xf43f5e : 0x38bdf8);
    } else {
      this.highlightBox.visible = false;
    }

    const mining =
      !this.getSelectedHotbarWeapon() &&
      (this.mouseMiningHeld || this.touchMiningHeld || this.gamepadMiningHeld) &&
      !this.inShip;
    if (mining && this.currentTarget) {
      const hit = this.currentTarget;
      const key = `${hit.x},${hit.y},${hit.z}`;
      const def = BLOCK_DEFS[hit.blockId];
      if (!def || def.hardness <= 0) return;

      if (this.gameMode !== 'creative') {
        // Enforce Mining Extractor Tier requirement for harder ores!
        if (def.minMiningTier > effectiveMiningTier) {
          this.miningElapsed = 0;
          if (this.tierDenyCooldown <= 0) {
            this.tierDenyCooldown = 0.85;
            this.audio.playTierDeny();
            this.showBanner(
              this.miningTier === 0
                ? `${def.name} exige Multiferramenta Nv. ${def.minMiningTier}! Colete 4 Basalto + 4 Regolito à mão e fabrique em C.`
                : this.miningTier >= def.minMiningTier
                  ? `Selecione a Multiferramenta na Barra Rápida (1–9 ou Tab) para minerar ${def.name}!`
                  : `${def.name} exige Multiferramenta Nv. ${def.minMiningTier}! Melhore sua ferramenta na Bancada (C).`,
            );
          }
          return;
        }

        // Enforce Mining Tool Energy Cell charge (only when actively holding & using the Multi-tool!)
        if (effectiveMiningTier >= 1 && this.miningCharge <= 0.5) {
          if (this.energyCellCount > 0) {
            this.reloadMiningCell();
          } else {
            this.miningElapsed = 0;
            if (this.tierDenyCooldown <= 0) {
              this.tierDenyCooldown = 1.1;
              this.audio.playTierDeny();
              this.showBanner(
                'Célula de energia da Multiferramenta esgotada! Fabrique Célula em C ou recarregue no Painel Solar.',
              );
            }
            return;
          }
        }
      }

      if (key !== this.miningKey) {
        this.miningKey = key;
        this.miningElapsed = 0;
      }

      const tierCfg = MINING_TIERS[effectiveMiningTier] || MINING_TIERS[0];
      const levelMineMult =
        effectiveMiningTier === 0
          ? 1
          : getLevelBonuses(this.playerLevel).miningSpeedMult *
            this.getActiveSkillBonuses().miningSpeedMult *
            this.getCrossBubbleBonuses().farmToMiningSpeedMult;
      const effectiveHardness =
        this.gameMode === 'creative'
          ? 0.06
          : def.hardness / (tierCfg.speedMult * levelMineMult * this.modularDifficulty.miningSpeedMult);

      this.miningElapsed += dt;
      this.audio.playMineTick();
      if (effectiveMiningTier >= 1 || this.gameMode === 'creative') {
        (this.laserLine.material as THREE.LineBasicMaterial).color.set(tierCfg.color);
        this.showLaserTo(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
      }

      if (this.miningElapsed >= effectiveHardness) {
        this.breakVoxel(hit);
        this.miningKey = '';
        this.miningElapsed = 0;
      }
    } else {
      this.miningKey = '';
      this.miningElapsed = 0;
    }
  }

  private showLaserTo(tx: number, ty: number, tz: number) {
    const posAttr = this.laserLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.camera.getWorldDirection(_vec3B);
    _right.crossVectors(_vec3B, _up).normalize();
    posAttr.setXYZ(
      0,
      this.camera.position.x + _right.x * 0.28 - _vec3B.x * 0.05,
      this.camera.position.y - 0.22,
      this.camera.position.z + _right.z * 0.28 - _vec3B.z * 0.05,
    );
    posAttr.setXYZ(1, tx, ty, tz);
    posAttr.needsUpdate = true;
    this.laserLine.visible = true;
    this.laserTimer = 0.08;
  }

  private breakVoxel(hit: VoxelHit) {
    const def = BLOCK_DEFS[hit.blockId];
    if (!def || hit.y <= 1) return;

    // Protect Base Storage Crate contents when breaking: transfer everything safely or warn!
    if (hit.blockId === BlockId.STORAGE_CRATE) {
      const storageKey = this.getStorageKey(this.planetId, hit.x, hit.y, hit.z);
      const container = this.storages.get(storageKey);
      if (container) {
        const storedStacks = container.slots.filter((s): s is NonNullable<MaybeInventorySlot> => Boolean(s && s.count > 0));
        if (storedStacks.length > 0 && this.gameMode !== 'creative') {
          const testSlots = cloneSlots(this.slots);
          let allFit = true;
          for (const st of storedStacks) {
            if (addItemToPlayerInventory(testSlots, st.itemId, st.count) > 0) {
              allFit = false;
              break;
            }
          }
          if (!allFit) {
            this.audio.playTierDeny();
            this.showBanner('Inventário cheio! Retire os itens deste Baú (E) antes de quebrá-lo.');
            return;
          }
          for (const st of storedStacks) {
            this.addItem(st.itemId, st.count);
          }
        }
        if (this.openStorageKey === storageKey) this.openStorageKey = null;
        this.storages.delete(storageKey);
        this.saveStoragesPersistence();
      }
    }

    this.world.setBlock(hit.x, hit.y, hit.z, BlockId.AIR, true);
    this.removeCropAt(hit.x, hit.y + 1, hit.z, true);
    if (this.isOnlineRoom) {
      this.coop.sendBlockSet(this.planetId, hit.x, hit.y, hit.z, BlockId.AIR);
    }

    if (this.gameMode !== 'creative') {
      // Consume energy from active mining tool cell (0 cost when gathering by bare hands!)
      const effectiveTier = this.getEffectiveMiningTier();
      const tierCfg = MINING_TIERS[effectiveTier] || MINING_TIERS[0];
      const sbMine = this.getActiveSkillBonuses();
      if (effectiveTier >= 1 && tierCfg.energyCost > 0) {
        this.miningCharge = Math.max(0, this.miningCharge - tierCfg.energyCost * sbMine.extractorEnergyMult);
        this.syncHeldToolVisuals();
      }

      if (def.dropId !== BlockId.AIR && def.dropCount > 0) {
        const extraOre =
          def.category === 'ore' && sbMine.oreBonusChance > 0 && Math.random() < sbMine.oreBonusChance ? 1 : 0;
        const leftover = this.addBlock(def.dropId, def.dropCount + extraOre);
        if (leftover > 0) {
          this.showBanner('Inventário cheio! Guarde itens em um Baú de Armazenamento na base.');
        }
      }

      if (hit.blockId === BlockId.OXYGEN_ICE) {
        this.oxygen = Math.min(this.getMaxOxygen(), this.oxygen + 16);
        this.showBanner('+2 Gelo de O₂ coletado (fabrique Água ou Tanque O₂ em C)!');
      } else if (hit.blockId === BlockId.ALIEN_FLORA) {
        const seedDrop: SeedItemId = Math.random() < 0.65 ? 'seed_fungo' : 'seed_fruta';
        this.addItem(specialToItemId(seedDrop), 1);
        const seedName = SPECIAL_ITEM_DEFS[seedDrop].shortName;
        this.showBanner(`+2 Fungo Estelar e +1 ${seedName} (plante em Regolito/Hidroponia com E)!`);
      } else if (hit.blockId === BlockId.ENERGY_CRYSTAL) {
        this.energy = Math.min(100, this.energy + 18);
      }
    }

    const isValuable = def.category === 'ore' || hit.blockId === BlockId.ALIEN_FLORA;
    if (def.category === 'ore') {
      this.recordMissionProgress('mine_ore', 1);
    }
    this.recordMissionProgress('mine_specific_block', 1, { blockId: hit.blockId });
    if (hit.blockId === BlockId.OXYGEN_ICE) {
      this.recordMissionProgress('collect_water', 1);
    }
    this.particles.burst(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, def.accentColor, isValuable ? 15 : 10);
    this.audio.playBlockBreak(isValuable);
    this.shakeIntensity = Math.max(this.shakeIntensity, isValuable ? 0.085 : 0.045);
    if (def.category === 'ore' && this.gameMode !== 'creative') this.hitstopTimer = 0.03;

    this.saveLocalPlanetEdits();
    this.emitHud();
  }

  private updateProjectilesAndTools(dt: number) {
    // Animate first-person held tool / firearm recoil & sway
    this.heldTools.root.visible = this.phase === 'playing' && !this.inShip;
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) this.heldTools.muzzleFlash.visible = false;
    }
    if (this.weaponRecoil > 0) {
      this.weaponRecoil = Math.max(0, this.weaponRecoil - dt * 0.72);
    }
    const walkAmp = this.onGround && Math.hypot(this.playerVel.x, this.playerVel.z) > 1.2 ? 0.012 : 0.002;
    const bobT = performance.now() * 0.008;
    this.heldTools.root.position.set(
      0.32 + Math.cos(bobT) * walkAmp,
      -0.28 + Math.sin(bobT * 2) * walkAmp + this.weaponRecoil * 0.2,
      -0.52 + this.weaponRecoil,
    );
    this.heldTools.root.rotation.x = this.weaponRecoil * 1.4;

    // Update flying plasma bolts from firearm & ship twin cannons
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      let destroyed = p.life <= 0;

      // Check hit against Empyrion Zirax Units (provokes them ONLY when player attacks!)
      if (!destroyed) {
        for (let j = this.drones.length - 1; j >= 0; j--) {
          const drone = this.drones[j];
          const centerY =
            drone.group.position.y +
            (drone.archetype === 'zirax_mech' ? 1.7 : drone.grounded ? 1.1 : 0);
          const hitDist = Math.hypot(
            p.mesh.position.x - drone.group.position.x,
            p.mesh.position.y - centerY,
            p.mesh.position.z - drone.group.position.z,
          );
          if (hitDist < drone.hitRadius + (p.isShipCannon ? 0.55 : 0.25)) {
            destroyed = true;
            const wasNeutral = !drone.provoked;
            drone.provoked = true;
            const attackerRefPos = this.inShip ? this.shipPos : this.playerPos;
            const dxShot = attackerRefPos.x - drone.group.position.x;
            const dzShot = attackerRefPos.z - drone.group.position.z;
            if (dxShot * dxShot + dzShot * dzShot > 0.01) {
              // Turn toward the direction the shot came from and record last known position (no omniscient tracking)
              drone.facingYaw = Math.atan2(-dxShot, -dzShot);
              drone.group.rotation.y = drone.facingYaw;
            }
            drone.lastSeenPlayerPos = attackerRefPos.clone();
            drone.investigateTimer = 6.5;
            if (wasNeutral && drone.factionId !== 'piratas') {
              this.adjustFactionStanding(drone.factionId, -8);
            }
            const sbCombat = this.getActiveSkillBonuses();
            const dmgMult = getLevelBonuses(this.playerLevel).weaponDamageMult * sbCombat.weaponDamageMult;
            const elemBonus =
              p.element === 'shock' && (drone.archetype === 'zirax_mech' || !drone.grounded)
                ? 1.35
                : p.element === 'incendiary'
                  ? 1.2
                  : 1.0;
            const finalDmg = p.damage * dmgMult * elemBonus;
            drone.hp -= finalDmg;
            drone.hitFlash = 0.18;
            // Splash damage for Plasma Launchers & Explosive perk
            if (p.splashRadius && p.splashRadius > 0) {
              this.particles.burst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, p.color, 18);
              for (const other of this.drones) {
                if (other !== drone) {
                  const dSplash = other.group.position.distanceTo(p.mesh.position);
                  if (dSplash <= p.splashRadius) {
                    other.provoked = true;
                    other.lastSeenPlayerPos = attackerRefPos.clone();
                    other.investigateTimer = 6.0;
                    other.hp -= finalDmg * 0.65;
                    other.hitFlash = 0.18;
                  }
                }
              }
            }
            // Alert nearby allies of the SAME faction to investigate the shot area (they still need FOV to spot player)
            for (const other of this.drones) {
              if (
                other !== drone &&
                other.factionId === drone.factionId &&
                other.group.position.distanceTo(drone.group.position) < 20
              ) {
                other.provoked = true;
                if (!other.hasVisualOnPlayer) {
                  other.lastSeenPlayerPos = attackerRefPos.clone();
                  other.investigateTimer = Math.max(other.investigateTimer, 5.5);
                }
              }
            }
            this.particles.burst(drone.group.position.x, centerY, drone.group.position.z, p.isCrit ? '#fef08a' : p.color, p.isCrit ? 16 : 10);
            this.audio.playHit();
            if (drone.hp <= 0) {
              this.particles.burst(drone.group.position.x, centerY, drone.group.position.z, '#e879f9', 28);
              this.audio.playBlockBreak(true);
              this.scene.remove(drone.group);
              this.drones.splice(j, 1);
              this.addBlock(BlockId.ENERGY_CRYSTAL, this.scaleLootCount(drone.archetype === 'zirax_mech' ? 4 : 2));
              this.addBlock(BlockId.TITANIUM_ORE, this.scaleLootCount(drone.archetype === 'zirax_mech' ? 5 : 2));
              this.addItem(specialToItemId('ammo'), this.scaleLootCount(drone.archetype === 'zirax_trooper' ? 8 : 4));
              const span = Math.max(0, drone.angelitaMax - drone.angelitaMin);
              const droppedAngelitas =
                this.scaleLootCount(drone.angelitaMin + Math.floor(Math.random() * (span + 1))) +
                sbCombat.bonusEnemyAngelitas;
              const droppedCredits = this.scaleLootCount(drone.creditsReward, true);
              this.addItem(specialToItemId('angelita'), droppedAngelitas);
              let extraTxt = '';
              if (drone.archetype === 'zirax_space_drone' || drone.archetype === 'zirax_mech') {
                this.addItem(specialToItemId('jump_fuel'), 1);
                extraTxt = ' · +1 Comb. Salto';
              }
              const dropChance = drone.archetype === 'zirax_mech' ? 1.0 : 0.35;
              if (Math.random() < dropChance) {
                const enemyWeapon = this.grantProceduralWeapon(
                  drone.archetype === 'zirax_mech' ? 'mech' : 'enemy',
                  0,
                );
                if (enemyWeapon) {
                  extraTxt += ` · Arma: ${enemyWeapon.name} [${WEAPON_RARITY_META[enemyWeapon.rarity].label}]`;
                }
              }

              // Diplomacy & Mission hooks on kill!
              if (drone.factionId === 'piratas') {
                const sysController = this.getCurrentStarSystemConfig().controllingFaction;
                this.adjustFactionStanding(sysController, 6, true);
                extraTxt += ` · +6 rep. ${ALL_FACTIONS[sysController].code}`;
                this.recordMissionProgress('kill_pirates', 1);
                if (this.playfield === 'orbit' || drone.archetype === 'zirax_space_drone') {
                  this.recordMissionProgress('kill_pirate_orbit', 1);
                }
                if (drone.archetype === 'zirax_mech') {
                  this.recordMissionProgress('kill_pirate_mechs', 1);
                }
              } else {
                this.adjustFactionStanding(drone.factionId, -18, true);
                extraTxt += ` · -18 rep. ${ALL_FACTIONS[drone.factionId].code}`;
                this.recordMissionProgress('kill_rival', 1, { factionId: drone.factionId });
              }

              this.credits += droppedCredits;
              this.saveProgressionPersistence();
              this.hitstopTimer = 0.04;
              this.shakeIntensity = 0.12;
              if (drone.dungeonId) {
                const remaining = this.drones.filter((other) => other.dungeonId === drone.dungeonId).length;
                if (remaining === 0) {
                  this.audio.playDungeonUnlock();
                  this.showBanner(
                    `Todos os guardiões derrotados! Cofre da Masmorra destravado! (+${droppedAngelitas} Angelitas · +${droppedCredits} CR${extraTxt})`,
                  );
                } else {
                  this.showBanner(
                    `${drone.displayName} derrotado! Restam ${remaining} guardião(ões) na masmorra (+${droppedAngelitas} Angelitas · +${droppedCredits} CR${extraTxt}).`,
                  );
                }
              } else if (drone.orbitalSiteId) {
                const remaining = this.drones.filter((other) => other.orbitalSiteId === drone.orbitalSiteId).length;
                if (remaining === 0) {
                  this.audio.playDungeonUnlock();
                  this.showBanner(
                    `Guarda orbital neutralizada! Local orbital destravado — aproxime-se e pressione E! (+${droppedAngelitas} Angelitas · +${droppedCredits} CR${extraTxt})`,
                  );
                } else {
                  this.showBanner(
                    `${drone.displayName} abatido! Restam ${remaining} guarda(s) orbitais (+${droppedAngelitas} Angelitas · +${droppedCredits} CR${extraTxt}).`,
                  );
                }
              } else {
                this.onWantedEnemyKilled(drone.displayName, drone.factionId, droppedAngelitas, droppedCredits, extraTxt);
              }
              this.emitHud();
            } else if (!drone.dungeonId && !drone.orbitalSiteId) {
              this.triggerWantedFromAttack(drone.displayName, drone.factionId, wasNeutral);
            }
            break;
          }
        }
      }

      // In True Orbital Space: ship plasma cannons & rifle can mine Space Asteroids!
      if (!destroyed && this.playfield === 'orbit' && this.orbitalSpace) {
        for (const ast of this.orbitalSpace.asteroids) {
          if (ast.depleted) continue;
          if (p.mesh.position.distanceTo(ast.pos) <= ast.radius + 0.9) {
            destroyed = true;
            ast.hp -= p.isShipCannon ? 2.5 : 1.0;
            this.particles.burst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, ast.accentColor, 10);
            this.audio.playHit();
            if (ast.hp <= 0) {
              this.harvestOrbitalAsteroid(ast, true);
            }
            break;
          }
        }
      }

      // Check terrain voxel impact (planetary playfield only)
      if (!destroyed && this.playfield === 'planet' && this.world.isSolidAt(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z)) {
        destroyed = true;
        this.particles.burst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, p.color, 6);
      }

      if (destroyed) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // Update Exploration POI Beacons proximity & Faction/Pirate guards (planetary surface only)
    this.nearLootPoi = null;
    if (this.playfield === 'planet') {
      const poiDefs = getPlanetPoisAround(this.planetId, this.playerPos.x, this.playerPos.z);
      for (const beacon of this.poiBeacons) {
        if (beacon.looted) continue;
        beacon.coreMesh.rotation.y += dt * 1.1;
        const dist = this.playerPos.distanceTo(beacon.worldPos);
        const def = poiDefs.find((d) => d.id === beacon.id);
        if (dist <= 4.5 && def) {
          this.nearLootPoi = { id: def.id, name: def.name };
        }
        // Spawn Faction or Pirate guards at guarded POIs (NEVER Pirates on starter planet kepler!)
        if (def?.guarded && dist < 26 && !this.spawnedPoiGuards.has(def.id) && this.drones.length < 5) {
          this.spawnedPoiGuards.add(def.id);
          const isHeavyWorld =
            this.planetId === 'vespera' ||
            this.planetId === 'kronos' ||
            this.planetId === 'nyx' ||
            this.planetId === 'solaris' ||
            this.planetId === 'thalassa';
          const arch: EnemyArchetype = isHeavyWorld
            ? 'zirax_mech'
            : Math.random() < 0.55
              ? 'zirax_trooper'
              : 'zirax_drone';
          const unitFaction = this.pickSurfaceUnitFaction();
          const unit = createDroneModel(this.nextDroneId++, arch, unitFaction);
          this.applyEnemyDifficultyScaling(unit);
          const gy = this.world.getTerrainHeight(beacon.worldPos.x + 2, beacon.worldPos.z + 2) + 1;
          const sy = unit.grounded ? gy : beacon.worldPos.y + 4.2;
          unit.group.position.set(beacon.worldPos.x + 2, sy, beacon.worldPos.z + 2);
          unit.patrolCenter.set(beacon.worldPos.x, sy, beacon.worldPos.z);
          unit.provoked =
            unitFaction === 'piratas'
              ? this.modularDifficulty.enemyAggression !== 'passive'
              : isFactionHostileToPlayer(unitFaction, this.factionStandings);
          this.scene.add(unit.group);
          this.drones.push(unit);
          this.showBanner(
            unitFaction === 'piratas'
              ? `ALERTA: ${unit.displayName} saqueando ${def.name} (hostil a todos)!`
              : `${unit.displayName} patrulhando ${def.name} (${unit.provoked ? 'hostil por reputação' : 'neutro — só ataca se provocar'}).`,
          );
        }
      }
    }
  }

  private harvestOrbitalAsteroid(
    ast: NonNullable<OrbitalSpaceScene['asteroids']>[number],
    preferShipCargo: boolean,
  ) {
    const oreCount = 3;
    const stoneCount = 2;
    let storedInShip = false;

    if (preferShipCargo && this.activeShip) {
      const used = this.getShipCargoUsed(this.activeShip.cargo);
      const free = Math.max(0, this.activeShip.cargoCapacity - used);
      if (free >= oreCount) {
        this.activeShip.cargo[ast.oreBlock] = (this.activeShip.cargo[ast.oreBlock] || 0) + oreCount;
        if (free >= oreCount + stoneCount) {
          this.activeShip.cargo[BlockId.ASTEROID_STONE] =
            (this.activeShip.cargo[BlockId.ASTEROID_STONE] || 0) + stoneCount;
        }
        storedInShip = true;
        this.saveModularShipPersistence();
      }
    }

    if (!storedInShip) {
      this.addBlock(ast.oreBlock, oreCount);
      this.addBlock(BlockId.ASTEROID_STONE, stoneCount);
    }

    ast.remainingHarvests -= 1;
    ast.hp = ast.maxHp;
    this.particles.burst(ast.pos.x, ast.pos.y, ast.pos.z, ast.accentColor, 20);
    this.audio.playBlockBreak(true);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.08);

    const oreName = BLOCK_DEFS[ast.oreBlock]?.name || 'Minério Orbital';
    if (ast.remainingHarvests <= 0) {
      ast.depleted = true;
      ast.group.visible = false;
      this.showBanner(
        `${ast.oreName} completamente minerado! +${oreCount} ${oreName}${storedInShip ? ' (no Porão da Nave)' : ''}.`,
      );
    } else {
      const shrink = 0.65 + (ast.remainingHarvests / 4) * 0.35;
      ast.group.scale.setScalar(shrink);
      this.showBanner(
        `Asteroide extraído: +${oreCount} ${oreName} +${stoneCount} Pedra de Asteroide${storedInShip ? ' (Porão da Nave)' : ''}!`,
      );
    }
    this.emitHud();
  }

  private placeSelectedBlock() {
    if (this.inShip) return;
    const activeSlot = this.slots[this.selectedSlot];
    if (!activeSlot || activeSlot.count <= 0) return;

    // Right-clicking an armor piece in the hotbar equips it immediately!
    if (itemIdToArmor(activeSlot.itemId)) {
      this.equipArmorFromSlot(this.selectedSlot);
      return;
    }

    // Right-clicking a procedural weapon in the hotbar displays quick info
    const heldWId = itemIdToWeapon(activeSlot.itemId);
    if (heldWId) {
      const w = this.weaponsArsenal.find((item) => item.id === heldWId);
      if (w) {
        this.showBanner(
          `${w.name} · Integridade ${getWeaponDurabilityPct(w)}% · ${w.maxRepairs - w.repairsUsed}/3 consertos · Botão Esq. para atirar · K Arsenal.`,
        );
      }
      return;
    }

    // Using special consumable/items directly from the Minecraft-style hotbar!
    const specialId = itemIdToSpecial(activeSlot.itemId);
    if (specialId) {
      if (specialId === 'multitool') {
        this.showBanner(
          `${MINING_TIERS[this.miningTier]?.name || 'Multiferramenta'} · Bateria ${Math.round(this.miningCharge)}% · Botão Esq. para minerar · R recarregar.`,
        );
      } else if (specialId === 'water') {
        if (this.targetedCrop && !this.targetedCrop.watered && !this.targetedCrop.onHydroponics) {
          const target = this.plantedCrops.get(this.targetedCrop.key);
          if (target) {
            this.waterCrop(target, this.selectedSlot);
            return;
          }
        }
        // Pour a flowing Minecraft-style Water Source block when holding Shift + aiming at a surface (or when already hydrated)
        const shiftPour = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
        if (this.playfield === 'planet' && this.currentTarget && (shiftPour || this.thirst >= 95)) {
          const px = this.currentTarget.x + this.currentTarget.nx;
          const py = this.currentTarget.y + this.currentTarget.ny;
          const pz = this.currentTarget.z + this.currentTarget.nz;
          if (this.world.getBlock(px, py, pz) === BlockId.AIR) {
            if (this.world.setBlock(px, py, pz, BlockId.WATER, true)) {
              if (this.gameMode !== 'creative') {
                this.removeItem(specialToItemId('water'), 1, this.selectedSlot);
              }
              this.audio.playWaterSplash(true);
              this.particles.burst(px + 0.5, py + 0.6, pz + 0.5, '#38bdf8', 10);
              if (this.isOnlineRoom && this.connected) {
                this.coop.sendBlockSet(this.planetId, px, py, pz, BlockId.WATER);
              }
              this.showBanner(
                'Fonte de Água despejada! Flui até 7 blocos (2 fontes adjacentes criam fonte infinita).',
              );
              this.emitHud();
              return;
            }
          }
        }
        this.drinkWater(this.selectedSlot);
      } else if (specialId === 'food') {
        this.eatFood(this.selectedSlot);
      } else if (specialId === 'o2_tank') {
        this.useO2Tank(this.selectedSlot);
      } else if (isSeedSpecialId(specialId)) {
        this.plantSeedOnTarget(specialId, this.selectedSlot);
      } else if (specialId === 'farm_hoe') {
        this.tillSoilWithHoe();
      } else if (specialId === 'watering_can') {
        this.useWateringCanAction();
      } else if (isFertilizerSpecialId(specialId)) {
        this.applyFertilizerToTarget(specialId, this.selectedSlot);
      } else if (specialId === 'animal_feed') {
        if (this.targetedAnimal) {
          this.feedFarmAnimal(this.targetedAnimal.id, this.selectedSlot);
        } else {
          const nearestHungry = Array.from(this.farmAnimals.values()).find(
            (a) =>
              a.planetId === this.planetId &&
              !a.fedToday &&
              Math.hypot(a.x - this.playerPos.x, a.z - this.playerPos.z) <= 6.5,
          );
          if (nearestHungry) {
            this.feedFarmAnimal(nearestHungry.id, this.selectedSlot);
          } else {
            this.showBanner('Mire ou aproxime-se de um animal da fazenda para alimentá-lo (ou use U).');
          }
        }
      } else if (specialId === 'energy_cell') {
        this.reloadMiningCell(this.selectedSlot);
      } else if (specialId === 'angelita') {
        if (this.nearLevelBench && this.callbacks.onOpenLevelBench) {
          this.exitPointerLock();
          this.callbacks.onOpenLevelBench();
        } else {
          this.showBanner('Angelita: leve até uma Bancada de Leveis (L) para transformar em XP, ou guarde em um Baú.');
        }
      } else {
        const meta = getInventoryItemMeta(activeSlot.itemId, this.weaponsArsenal);
        this.showBanner(`${meta.name}: ${meta.description}`);
      }
      return;
    }

    if (this.playfield === 'orbit') {
      this.showBanner('Construa blocos de base ou naves na superfície do planeta.');
      return;
    }

    if (!this.currentTarget) return;
    const blockId = itemIdToBlock(activeSlot.itemId);
    if (!blockId) return;

    const isCreative = this.gameMode === 'creative';
    if (!isCreative && activeSlot.count <= 0) {
      this.showBanner('Slot vazio! Minere ou fabrique itens (C).');
      return;
    }

    const px = this.currentTarget.x + this.currentTarget.nx;
    const py = this.currentTarget.y + this.currentTarget.ny;
    const pz = this.currentTarget.z + this.currentTarget.nz;

    const dx = Math.abs(px + 0.5 - this.playerPos.x);
    const dz = Math.abs(pz + 0.5 - this.playerPos.z);
    const overlapsY = py >= Math.floor(this.playerPos.y) && py <= Math.floor(this.playerPos.y + 1.65);
    if (dx < 0.72 && dz < 0.72 && overlapsY) return;

    if (this.world.setBlock(px, py, pz, blockId, true)) {
      if (!isCreative) {
        this.removeBlock(blockId, 1, this.selectedSlot);
      }
      this.audio.playBlockPlace();
      this.recordMissionProgress('build_blocks', 1);
      if (
        blockId === BlockId.SOLAR_PANEL ||
        blockId === BlockId.WIND_TURBINE ||
        blockId === BlockId.WATER_PUMP ||
        blockId === BlockId.COAL_GENERATOR ||
        blockId === BlockId.FISSION_REACTOR ||
        blockId === BlockId.FUSION_REACTOR
      ) {
        this.recordMissionProgress('build_power', 1);
      }
      if (blockId === BlockId.ARTISAN_KEG) {
        this.syncPlanetArtisanKegsFromWorld();
        this.saveCropsPersistence();
        this.showBanner('Barril Artesanal instalado! Pressione E nele (ou U) para produzir Vinhos, Queijos e Óleos.');
      } else if (blockId === BlockId.SHIPPING_BIN) {
        this.showBanner('Caixa de Expedição instalada! Pressione E nela para vender suas colheitas.');
      } else if (blockId === BlockId.SPRINKLER) {
        this.showBanner('Aspersor 3×3 instalado! Todas as lavouras adjacentes serão regadas automaticamente.');
      } else if (blockId === BlockId.IRIDIUM_SPRINKLER) {
        this.showBanner('Aspersor de Irídio 5×5 instalado! Irriga 24 blocos e acelera o crescimento em +20%.');
      } else if (blockId === BlockId.SCARECROW) {
        this.showBanner('Espantalho Orbital instalado! Protege lavouras em 8 blocos e aumenta a chance de Ouro/Irídio.');
      }
      if (this.isOnlineRoom) {
        this.coop.sendBlockSet(this.planetId, px, py, pz, blockId);
      }

      // Live modular ship & functional base block feedback
      if (
        blockId === BlockId.HOVER_CORE ||
        blockId === BlockId.SHIP_COCKPIT ||
        blockId === BlockId.SHIP_CORE_LARGE ||
        blockId === BlockId.SHIP_THRUSTER ||
        blockId === BlockId.JUMP_DRIVE ||
        blockId === BlockId.CARGO_POD
      ) {
        const nearby = this.world.findNearestBuildableShip(px, py, pz, 10);
        if (nearby) {
          const spec = SHIP_CLASS_SPECS[nearby.shipClass];
          if (nearby.readyToMount) {
            const jumpTxt =
              nearby.shipClass === 'hover'
                ? 'Planador Planetário'
                : nearby.jumpDriveCount > 0
                  ? 'Motor de Salto OK'
                  : 'sem Motor de Salto';
            this.showBanner(
              `${spec.name} detectada (${nearby.blockCount} blocos · Carga ${nearby.cargoCapacity} · ${jumpTxt}). Pressione F para montar!`,
            );
          } else {
            const missing = Math.max(0, nearby.minThrusters - nearby.thrusterCount);
            this.showBanner(
              `${spec.name} em construção (${nearby.blockCount} blocos). Acople mais ${missing} Motor(es) Comum(ns) conectado(s) à fuselagem.`,
            );
          }
        } else if (blockId === BlockId.SHIP_THRUSTER || blockId === BlockId.JUMP_DRIVE || blockId === BlockId.CARGO_POD) {
          this.showBanner('Conecte este módulo a um Núcleo HV, Cabine SV ou Ponte CV.');
        }
      } else if (blockId === BlockId.CRAFTING_BENCH) {
        this.tutorialFlags.placedCraftingBench = true;
        this.showBanner('Bancada de Fabricação posicionada! Mire nela e aperte E ou Botão Direito para fabricar tudo.');
      } else if (blockId === BlockId.STORAGE_CRATE) {
        this.getOrCreateStorage(this.planetId, px, py, pz);
        this.showBanner('Baú de Armazenamento instalado (27 slots)! Mire e aperte E ou Botão Direito para abrir.');
      } else if (blockId === BlockId.O2_GENERATOR) {
        this.showBanner('Gerador de O₂ ativo — zona segura de suporte de vida!');
      } else if (blockId === BlockId.HYDROPONICS) {
        this.showBanner('Estufa Hidropônica ativa — restaura Fome e Sede perto da base!');
      }

      this.saveLocalPlanetEdits();
      this.emitHud();
    }
  }

  private registerDamageIndicator(
    scaledDamage: number,
    isEnemyDamage: boolean,
    options?: {
      sourcePos?: { x: number; z: number };
      sourceKey?: string;
      sourceLabel?: string;
      kind?: DamageIndicatorKind;
    },
  ) {
    if (scaledDamage <= 0) return;
    const kind: DamageIndicatorKind =
      options?.kind ?? (isEnemyDamage ? 'combat' : scaledDamage >= 4 ? 'fall' : 'vital');
    const isDiscreteHit = isEnemyDamage || kind === 'fall' || scaledDamage >= 4;

    if (isDiscreteHit) {
      const targetFlash = Math.min(0.95, 0.36 + scaledDamage * 0.032);
      this.damageFlash = Math.max(this.damageFlash, targetFlash);
    } else {
      const targetFlash = kind === 'hazard' ? 0.42 : 0.3;
      this.damageFlash = Math.max(this.damageFlash, targetFlash);
    }

    const maxTtl = isDiscreteHit ? 1.55 : 0.65;
    const sourceX = options?.sourcePos ? options.sourcePos.x : null;
    const sourceZ = options?.sourcePos ? options.sourcePos.z : null;

    const existing = options?.sourceKey
      ? this.damageIndicators.find((ind) => ind.sourceKey === options.sourceKey)
      : undefined;
    if (existing) {
      existing.sourceX = sourceX;
      existing.sourceZ = sourceZ;
      existing.sourceLabel = options?.sourceLabel ?? existing.sourceLabel;
      existing.amount = isDiscreteHit ? Math.max(existing.amount, scaledDamage) : scaledDamage;
      existing.ttl = maxTtl;
      existing.maxTtl = maxTtl;
    } else {
      this.damageIndicators.push({
        id: this.nextDamageIndicatorId++,
        kind,
        sourceX,
        sourceZ,
        sourceKey: options?.sourceKey,
        sourceLabel: options?.sourceLabel,
        amount: scaledDamage,
        ttl: maxTtl,
        maxTtl,
      });
      if (this.damageIndicators.length > 6) {
        this.damageIndicators.shift();
      }
    }

    if (isDiscreteHit) {
      this.hudEmitAcc = 0;
      this.emitHud();
    }
  }

  private damagePlayer(
    amount: number,
    reason?: string,
    isEnemyDamage = false,
    options?: {
      sourcePos?: { x: number; z: number };
      sourceKey?: string;
      sourceLabel?: string;
      kind?: DamageIndicatorKind;
    },
  ) {
    if (this.phase !== 'playing' || this.gameMode === 'creative') return;
    if (isEnemyDamage) {
      this.combatDangerTimer = Math.max(this.combatDangerTimer, 12.0);
      this.tryApplyCombatExtenderDamage(amount);
    }
    const sbSurv = this.getActiveSkillBonuses();
    const armor = this.getArmorBonuses();
    // Armor absorbs physical/combat/hazard damage (but not suffocation/starvation drain)
    const armorMult = isEnemyDamage || amount >= 4 ? armor.damageTakenMult : 1.0;
    const mult = (isEnemyDamage ? this.modularDifficulty.enemyDamageMult : 1.0) * sbSurv.damageTakenMult * armorMult;
    const scaledDamage = amount * mult;
    this.health = Math.max(0, this.health - scaledDamage);
    if ((isEnemyDamage || amount >= 4) && armor.equippedCount > 0) {
      const wearPerPiece = Math.max(0.35, (amount * 0.16) / armor.equippedCount);
      for (const slot of ARMOR_SLOTS) {
        const piece = this.armorLoadout[slot];
        if (piece && piece.durability > 0) {
          piece.durability = Math.max(0, piece.durability - wearPerPiece);
        }
      }
    }
    if (scaledDamage >= 4) {
      this.audio.playHit();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
      if (reason) this.showBanner(reason);
    } else if (reason && this.warningCooldown <= 0) {
      this.warningCooldown = 6;
      this.showBanner(reason);
    }
    if (this.health <= 0) {
      this.damageFlash = 0;
      this.damageIndicators = [];
      if (this.modularDifficulty.permadeath) {
        this.clearPendingSlotPersist();
        this.lastDeathLevelLoss = null;
        this.lastAutoSaveAt = null;
        this.techTombs = [];
        if (this.activeSaveId) {
          void deleteSaveSlot(this.activeSaveId);
          this.activeSaveId = null;
        }
      } else {
        const prevLevel = this.playerLevel;
        if (this.playerLevel > 1) {
          this.playerLevel -= 1;
          this.playerXp = Math.min(this.playerXp, Math.max(0, xpRequiredForLevel(this.playerLevel) - 1));
          this.lastDeathLevelLoss = { fromLevel: prevLevel, toLevel: this.playerLevel };
        } else {
          this.playerXp = 0;
          this.lastDeathLevelLoss = { fromLevel: 1, toLevel: 1 };
        }
        this.createTechTombAtDeath();
        this.saveProgressionPersistence();
      }
      this.resetWantedLevel();
      this.phase = 'gameover';
      this.evaluateCurrentRespawnOptions();
      this.keys.clear();
      this.mouseMiningHeld = false;
      this.touchMiningHeld = false;
      this.audio.setThrustIntensity(0);
      this.exitPointerLock();
      this.callbacks.onPhaseChange('gameover');
      this.emitHud();
      return;
    }
    this.registerDamageIndicator(scaledDamage, isEnemyDamage, options);
  }

  /** Reset Wanted Level and calm surviving neutral human faction units (Pirates NEVER calm down!) */
  private resetWantedLevel(bannerMessage?: string) {
    this.wantedLevel = 0;
    this.wantedState = 'clear';
    this.wantedFactionId = null;
    this.wantedTimer = 0;
    this.wantedReinforceTimer = 0;
    this.wantedContactTimer = 0;
    for (const d of this.drones) {
      d.hasVisualOnPlayer = false;
      d.lastSeenPlayerPos = null;
      d.investigateTimer = 0;
      if (!d.dungeonId && !d.orbitalSiteId) {
        if (d.factionId === 'piratas') {
          d.provoked = this.modularDifficulty.enemyAggression !== 'passive';
        } else {
          d.provoked = isFactionHostileToPlayer(d.factionId, this.factionStandings);
        }
      }
    }
    if (bannerMessage) {
      this.showBanner(bannerMessage);
    }
  }

  /** Trigger or refresh Wanted Level when the player attacks a Human Faction or Pirate unit */
  private triggerWantedFromAttack(enemyName: string, factionId: FactionId, wasNeutral: boolean) {
    if (this.gameMode === 'creative' || !this.modularDifficulty.wantedEnabled) {
      if (wasNeutral && this.gameMode === 'creative') {
        this.showBanner(`${enemyName} atingido (Modo Criativo — Nível de Procurado desativado).`);
      }
      return;
    }

    // Attacking pirates doesn't trigger a human faction crime unless wanted is already active with pirates
    const factionDef = ALL_FACTIONS[factionId];
    if (this.wantedLevel === 0) {
      this.wantedLevel = 1;
      this.wantedState = 'engaging';
      this.wantedFactionId = factionId;
      this.wantedMaxTimer = 20;
      this.wantedTimer = 20;
      this.wantedContactTimer = 0;
      this.wantedReinforceTimer = 0;
      this.audio.playCrashAlarm();

      // Call 1 immediate backup unit of the SAME faction if fewer than 2 provoked units are present
      const provokedCount = this.drones.filter((d) => d.provoked && d.factionId === factionId).length;
      if (provokedCount < 2) {
        const arch: EnemyArchetype = this.playfield === 'orbit' ? 'zirax_space_drone' : 'zirax_drone';
        this.spawnSingleWantedUnit(arch, 0, factionId);
      }

      this.showBanner(
        `PROCURADO NÍVEL 1 (${factionDef.shortName})! ${enemyName} acionou alerta tático!`,
      );
      this.emitHud();
      return;
    }

    this.wantedFactionId = factionId;
    this.wantedContactTimer = 0;
    if (this.wantedState !== 'reinforcing') {
      this.wantedState = 'engaging';
      this.wantedTimer = this.wantedMaxTimer;
    }
    if (wasNeutral) {
      this.showBanner(`${enemyName} alertado! Perseguição da ${factionDef.shortName} Nível ${this.wantedLevel}!`);
    }
  }

  /** Handle wave clear, Wanted Level escalation (1..5), or Level 5 deactivation bonus */
  private onWantedEnemyKilled(
    enemyName: string,
    factionId: FactionId,
    droppedAngelitas: number,
    droppedCredits: number,
    extraTxt: string,
  ) {
    const lootSummary = `${enemyName} abatido! +${droppedAngelitas} Angelitas · +${droppedCredits} CR${extraTxt}`;
    if (this.gameMode === 'creative' || !this.modularDifficulty.wantedEnabled) {
      this.showBanner(`${lootSummary}.`);
      return;
    }

    // Defeating a roaming pirate without an active pirate wanted hunt doesn't punish the player with Wanted!
    if (factionId === 'piratas' && this.wantedLevel === 0) {
      this.showBanner(`${lootSummary}!`);
      return;
    }

    if (this.wantedLevel === 0) {
      this.wantedLevel = 1;
      this.wantedFactionId = factionId;
      this.wantedMaxTimer = 20;
      this.wantedTimer = 20;
      this.wantedContactTimer = 0;
    } else {
      this.wantedContactTimer = 0;
    }

    const activeFaction = this.wantedFactionId ?? factionId;
    const remainingProvoked = this.drones.filter(
      (d) => d.provoked && !d.dungeonId && !d.orbitalSiteId && d.factionId === activeFaction,
    ).length;
    if (remainingProvoked > 0) {
      if (this.wantedState !== 'reinforcing') {
        this.wantedState = 'engaging';
        this.wantedTimer = this.wantedMaxTimer;
      }
      this.showBanner(`${lootSummary} · Restam ${remainingProvoked} hostis (Procurado Nv. ${this.wantedLevel}).`);
      return;
    }

    if (this.wantedLevel >= 5) {
      this.addItem(specialToItemId('angelita'), 10);
      this.addItem(specialToItemId('jump_fuel'), 2);
      this.credits += 250;
      this.saveProgressionPersistence();
      this.wantedSuppressedTimer = 180;
      this.audio.playShipComplete();
      this.resetWantedLevel(
        `BLOQUEIO NÍVEL 5 (${ALL_FACTIONS[activeFaction].shortName}) DERROTADO! Forças locais recuaram por 3 min · +10 Angelitas · +250 CR · +2 Comb. Salto!`,
      );
      return;
    }

    this.wantedLevel = Math.min(5, this.wantedLevel + 1);
    this.wantedState = 'reinforcing';
    this.wantedMaxTimer = 4.0;
    this.wantedTimer = 4.0;
    this.wantedReinforceTimer = 4.0;
    this.audio.playCrashAlarm();
    this.showBanner(
      `${lootSummary} · Onda limpa! PROCURADO subiu para NÍVEL ${this.wantedLevel} (${WANTED_LEVEL_LABELS[this.wantedLevel]}) — reforços em 4s!`,
    );
  }

  private spawnSingleWantedUnit(arch: EnemyArchetype, idx: number, factionOverride?: FactionId) {
    if (this.drones.length >= 10) {
      const neutralIdx = this.drones.findIndex((d) => !d.provoked);
      if (neutralIdx >= 0) {
        this.scene.remove(this.drones[neutralIdx].group);
        this.drones.splice(neutralIdx, 1);
      }
    }

    const refPos = this.inShip ? this.shipPos : this.playerPos;
    const isOrbit = this.playfield === 'orbit';
    const angle = (idx * 2.15 + Math.random() * 0.9) % (Math.PI * 2);
    const radius = isOrbit ? 34 + Math.random() * 14 : 20 + Math.random() * 9;
    const sx = refPos.x + Math.cos(angle) * radius;
    const sz = refPos.z + Math.sin(angle) * radius;

    let spawnFaction: FactionId =
      factionOverride ?? this.wantedFactionId ?? this.getCurrentStarSystemConfig().controllingFaction;
    // STRICT RULE: Pirates NEVER spawn on starter planet kepler!
    if (!isOrbit && this.isStarterPlanet() && spawnFaction === 'piratas') {
      spawnFaction = this.getCurrentStarSystemConfig().controllingFaction;
    }

    const unit = createDroneModel(this.nextDroneId++, arch, spawnFaction);
    this.applyEnemyDifficultyScaling(unit);
    const sy = isOrbit
      ? refPos.y + (Math.random() - 0.5) * 14
      : this.world.getTerrainHeight(sx, sz) + (unit.grounded ? 1.0 : 5.2);

    unit.group.position.set(sx, sy, sz);
    unit.patrolCenter.set(refPos.x, sy, refPos.z);
    unit.facingYaw = Math.random() * Math.PI * 2;
    unit.group.rotation.y = unit.facingYaw;
    unit.hasVisualOnPlayer = false;
    unit.lastSeenPlayerPos = null;
    unit.investigateTimer = 0;
    unit.provoked = true;
    unit.cooldown = 1.6 + Math.random() * 1.1;
    this.scene.add(unit.group);
    this.drones.push(unit);
    this.particles.burst(sx, sy + 1.0, sz, ALL_FACTIONS[spawnFaction].color, 16);
  }

  /** Spawn an escalated reinforcement squad matching Wanted Level 1..5 */
  private spawnWantedWave(level: number, fromOrbitChase = false) {
    const clamped = Math.max(1, Math.min(5, level));
    let roster: EnemyArchetype[];
    if (this.playfield === 'orbit') {
      const count = Math.min(5, clamped + 1);
      roster = Array.from({ length: count }, () => 'zirax_space_drone');
    } else if (clamped === 1) {
      roster = ['zirax_drone', 'zirax_drone'];
    } else if (clamped === 2) {
      roster = ['zirax_trooper', 'zirax_trooper', 'zirax_drone'];
    } else if (clamped === 3) {
      roster = ['zirax_trooper', 'zirax_trooper', 'zirax_drone', 'zirax_drone'];
    } else if (clamped === 4) {
      roster = ['zirax_mech', 'zirax_trooper', 'zirax_trooper', 'zirax_drone'];
    } else {
      roster = ['zirax_mech', 'zirax_mech', 'zirax_trooper', 'zirax_trooper', 'zirax_drone'];
    }

    const activeFaction = this.wantedFactionId ?? this.getCurrentStarSystemConfig().controllingFaction;
    for (let i = 0; i < roster.length; i++) {
      this.spawnSingleWantedUnit(roster[i], i, activeFaction);
    }

    this.wantedLevel = clamped;
    this.wantedState = 'engaging';
    this.wantedMaxTimer = 20 + clamped * 2;
    this.wantedTimer = this.wantedMaxTimer;
    this.wantedReinforceTimer = 0;
    this.wantedContactTimer = 0;

    this.audio.playCrashAlarm();
    this.audio.playWarp();
    const fName = ALL_FACTIONS[activeFaction].shortName.toUpperCase();
    this.showBanner(
      fromOrbitChase
        ? `INTERCEPTADORES ORBITAIS (${fName} · Nv. ${clamped})! Fuja para a Estação ou enfrente os caças!`
        : `REFORÇOS (${fName}) NÍVEL ${clamped}: ${WANTED_LEVEL_LABELS[clamped]} (${roster.length} unidades) em combate!`,
    );
    this.emitHud();
  }

  /** Tick Wanted Level state machine: engaging -> searching -> escape, or reinforcing -> spawn wave */
  private updateWantedSystem(dt: number, inSafeHub: boolean, nearBaseLight: boolean) {
    if (this.wantedSuppressedTimer > 0) {
      this.wantedSuppressedTimer = Math.max(0, this.wantedSuppressedTimer - dt);
    }

    if (this.gameMode === 'creative' || !this.modularDifficulty.wantedEnabled) {
      if (this.wantedLevel > 0) this.resetWantedLevel();
      return;
    }
    if (this.wantedLevel <= 0) return;

    const isOrbit = this.playfield === 'orbit';
    const refPos = this.inShip ? this.shipPos : this.playerPos;

    if (this.wantedState === 'reinforcing') {
      if (inSafeHub) {
        this.wantedState = 'searching';
        this.wantedMaxTimer = 14;
        this.wantedTimer = 14;
        this.wantedReinforceTimer = 0;
        this.showBanner('Sinal camuflado na zona segura — forças perseguidoras perderam sua posição!');
        return;
      }
      this.wantedReinforceTimer = Math.max(0, this.wantedReinforceTimer - dt);
      this.wantedTimer = this.wantedReinforceTimer;
      if (this.wantedReinforceTimer <= 0) {
        this.spawnWantedWave(this.wantedLevel, false);
      }
      return;
    }

    const contactRange = isOrbit ? 64 : 36;
    let hasActiveContact = false;
    for (const d of this.drones) {
      if (!d.provoked) continue;
      if (this.canDroneSeePlayer(d, refPos, isOrbit, contactRange)) {
        hasActiveContact = true;
        break;
      }
    }

    if (hasActiveContact && !inSafeHub && !nearBaseLight) {
      this.wantedContactTimer = 0;
      if (this.wantedState !== 'engaging') {
        this.wantedState = 'engaging';
      }
      this.wantedMaxTimer = 20 + this.wantedLevel * 2;
      this.wantedTimer = this.wantedMaxTimer;
      return;
    }

    this.wantedContactTimer += dt;
    if (inSafeHub || this.wantedContactTimer >= 2.2) {
      if (this.wantedState !== 'searching') {
        this.wantedState = 'searching';
        this.wantedMaxTimer = inSafeHub ? 12 : 20 + this.wantedLevel * 2;
        this.wantedTimer = Math.min(this.wantedTimer || this.wantedMaxTimer, this.wantedMaxTimer);
        if (inSafeHub) {
          this.showBanner('Zona Segura detectada! Ocultando rastro das forças perseguidoras...');
        }
      }
      const decayRate = inSafeHub ? 2.8 : nearBaseLight ? 1.6 : 1.0;
      this.wantedTimer = Math.max(0, this.wantedTimer - dt * decayRate);
      if (this.wantedTimer <= 0) {
        this.resetWantedLevel('Perseguição encerrada — você despistou os perseguidores!');
        this.emitHud();
      }
    }
  }

  /** Smoothly rotate horizontal yaw (radians) toward targetYaw by at most maxStep */
  private rotateYawToward(current: number, target: number, maxStep: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  /**
   * True Field-of-View cone + voxel Line-of-Sight check for enemy units.
   * Enemy models face local -Z, so world forward is (-sin(facingYaw), -cos(facingYaw)).
   * Even during Wanted alerts, enemies only detect the player when passing inside their FOV cone.
   */
  private canDroneSeePlayer(
    d: SentinelDrone,
    refPos: THREE.Vector3,
    isOrbit: boolean,
    maxRangeOverride?: number,
  ): boolean {
    const maxRange =
      maxRangeOverride ??
      (d.dungeonId ? 20 : d.archetype === 'zirax_space_drone' ? 62 : this.wantedLevel > 0 ? 36 : 32);
    const dx = refPos.x - d.group.position.x;
    const dy = refPos.y - d.group.position.y;
    const dz = refPos.z - d.group.position.z;
    const distSq = dx * dx + dy * dy + dz * dz;
    if (distSq > maxRange * maxRange) return false;
    if (d.dungeonId && Math.abs(dy) >= 5.5) return false;

    const distXZ = Math.hypot(dx, dz);
    // Only immediate body bump (< 1.6m) triggers awareness outside the forward vision cone
    if (distXZ > 1.6) {
      const fwdX = -Math.sin(d.facingYaw);
      const fwdZ = -Math.cos(d.facingYaw);
      const dot = (dx * fwdX + dz * fwdZ) / distXZ;
      // Forward cone: +/-55 deg when scanning/spotting, +/-66 deg while maintaining active visual lock
      const cosHalfFov = d.hasVisualOnPlayer ? 0.406 : 0.574;
      if (dot < cosHalfFov) return false;
    }

    if (isOrbit) return true;
    _vec3A.set(d.group.position.x, d.group.position.y + (d.grounded ? 1.15 : 0.0), d.group.position.z);
    _vec3B.set(refPos.x, refPos.y + (this.inShip ? 0.6 : 1.35), refPos.z);
    return this.world.hasLineOfSight(_vec3A, _vec3B);
  }

  /** Move a drone horizontally toward (targetX, targetZ) with a strict linear max speed (never rubber-bands or orbits) */
  private moveDroneLinearXZ(d: SentinelDrone, targetX: number, targetZ: number, maxSpeed: number, dt: number): number {
    const dx = targetX - d.group.position.x;
    const dz = targetZ - d.group.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0.05) return 0;
    const step = Math.min(dist, maxSpeed * dt);
    d.group.position.x += (dx / dist) * step;
    d.group.position.z += (dz / dist) * step;
    return step / Math.max(dt, 0.001);
  }

  private updateSurvivalAndDrones(dt: number, isNight: boolean) {
    if (this.warningCooldown > 0) this.warningCooldown -= dt;
    if (this.o2AlertCooldown > 0) this.o2AlertCooldown -= dt;
    if (this.thirstAlertCooldown > 0) this.thirstAlertCooldown -= dt;
    if (this.hungerAlertCooldown > 0) this.hungerAlertCooldown -= dt;
    if (this.waterCollectCooldown > 0) this.waterCollectCooldown = Math.max(0, this.waterCollectCooldown - dt);

    const planet = PLANETS[this.planetId];
    const modDiff = this.modularDifficulty;
    const isOrbit = this.playfield === 'orbit';
    if (isOrbit || this.inShip || this.inShipInterior) {
      this.inWater = false;
      this.isUnderwater = false;
      this.canCollectWater = false;
    } else {
      this.canCollectWater =
        this.inWater || this.world.isNearWater(this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, 2.7);
    }
    const nearHubO2 = isOrbit
      ? Boolean(this.orbitalStation && this.playerPos.distanceTo(this.orbitalStation.dockPos) <= 28)
      : this.isInsideAnyVillageSafeZone(16);

    const nearO2 =
      this.inShip ||
      this.inShipInterior ||
      nearHubO2 ||
      (!isOrbit && this.isNearCrashPodO2()) ||
      Boolean(this.activeShip?.hasO2Gen && this.isNearAnyShip()) ||
      (!isOrbit && this.world.isNearBlockSet(this.world.o2Generators, this.playerPos.x, this.playerPos.y, this.playerPos.z, 10));
    const nearHydro =
      Boolean((this.inShipInterior || this.inShip) && this.activeShip?.hasHydroponics) ||
      (!isOrbit &&
        this.world.isNearBlockSet(this.world.hydroponics, this.playerPos.x, this.playerPos.y, this.playerPos.z, 9));
    const nearSolar =
      !isOrbit &&
      !isNight &&
      this.world.isNearBlockSet(this.world.solarPanels, this.playerPos.x, this.playerPos.y, this.playerPos.z, 10.5);
    const gridPowered = this.powerGridSnapshot.totalGenerationKw > 0 || this.powerGridSnapshot.batteryKwh > 5;
    const nearLamp =
      nearHubO2 ||
      (!isOrbit && this.world.isNearBlockSet(this.world.lamps, this.playerPos.x, this.playerPos.y, this.playerPos.z, 11));

    const maxHp = this.getMaxHealth();
    if (this.gameMode === 'creative') {
      this.health = maxHp;
      this.oxygen = this.getMaxOxygen();
      this.thirst = 100;
      this.hunger = 100;
      this.energy = 100;
      this.miningCharge = 100;
    } else {
      // 1. Oxygen (breathable temperate worlds replenish O₂ on the surface; underwater & vacuum still drain O₂!)
      const sbVit = this.getActiveSkillBonuses();
      const maxO2 = this.getMaxOxygen();
      const breathableSurface = !isOrbit && !this.isUnderwater && Boolean(planet.breathableAtmosphere);
      if ((nearO2 || breathableSurface) && !this.isUnderwater) {
        const regenRate = nearO2 ? (gridPowered ? 22 : 15) : 18;
        this.oxygen = Math.min(maxO2, this.oxygen + regenRate * dt);
      } else if (modDiff.o2DrainMult > 0) {
        const baseO2Drain = isOrbit ? 1.15 : planet.o2DrainRate > 0 ? planet.o2DrainRate : 0.78;
        const underwaterMult = this.isUnderwater ? 1.55 : 1.0;
        this.oxygen = Math.max(
          0,
          this.oxygen - baseO2Drain * underwaterMult * modDiff.o2DrainMult * sbVit.o2DrainMult * dt,
        );
        const o2Pct = (this.oxygen / Math.max(1, maxO2)) * 100;
        if (this.oxygen <= 0) {
          this.damagePlayer(
            6.5 * dt,
            isOrbit
              ? 'Oxigênio esgotado no vácuo! Volte à nave ou à Estação Orbital Polaris.'
              : this.isUnderwater
                ? 'Sem ar debaixo d’água! Suba à superfície (Espaço) ou use um Tanque de O₂ (Z).'
                : 'Oxigênio esgotado! Volte à cápsula, Cidade, Gerador de O₂ ou minere Gelo.',
            false,
            { sourceKey: 'vital:o2', kind: 'vital' },
          );
          if (this.o2AlertCooldown <= 0) {
            this.o2AlertCooldown = 2.8;
            this.audio.playOxygenAlert(true);
          }
        } else if (o2Pct <= 25 && this.o2AlertCooldown <= 0) {
          const critical = o2Pct <= 12;
          this.o2AlertCooldown = critical ? 3.2 : 6.5;
          this.audio.playOxygenAlert(critical);
          this.showBanner(
            critical
              ? 'ALERTA CRÍTICO DE O₂! Oxigênio quase esgotado!'
              : 'Aviso sonoro: O₂ baixo! Recarregue na Nave, Cidade, Gerador ou Tanque (Z).',
          );
        }
      }

      // 2. Thirst (Sede) & Hunger (Fome) — temperate planets have gentler metabolism drain
      const movingHard =
        this.jetpackActive ||
        ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
          Math.hypot(this.playerVel.x, this.playerVel.z) > 3);
      const heatMult =
        !isOrbit && (this.planetId === 'vespera' || this.planetId === 'kronos' || this.planetId === 'solaris')
          ? 1.35
          : 1.0;
      const climateMetabMult = !isOrbit ? (planet.metabolismMult ?? 1.0) : 1.0;

      if (nearHydro) {
        const hydroWaterBoost = this.powerGridSnapshot.waterSupplyActive ? 1.5 : 1.0;
        this.thirst = Math.min(100, this.thirst + 6.5 * hydroWaterBoost * dt);
        this.hunger = Math.min(100, this.hunger + 5.5 * hydroWaterBoost * dt);
      } else {
        const farmResist = this.getCrossBubbleBonuses().farmEnvResistMult;
        const thirstDrain =
          (movingHard ? 0.62 : 0.36) *
          heatMult *
          climateMetabMult *
          modDiff.thirstDrainMult *
          sbVit.hungerThirstDrainMult *
          farmResist;
        const hungerDrain =
          (movingHard ? 0.42 : 0.25) *
          climateMetabMult *
          modDiff.hungerDrainMult *
          sbVit.hungerThirstDrainMult *
          farmResist;
        if (thirstDrain > 0) this.thirst = Math.max(0, this.thirst - thirstDrain * dt);
        if (hungerDrain > 0) this.hunger = Math.max(0, this.hunger - hungerDrain * dt);
      }

      if (modDiff.thirstDrainMult > 0) {
        if (this.thirst <= 0) {
          this.damagePlayer(3.2 * dt, 'Desidratação crítica! Beba Água Purificada (Q) ou compre na Cidade.', false, {
            sourceKey: 'vital:thirst',
            kind: 'vital',
          });
          if (this.thirstAlertCooldown <= 0) {
            this.thirstAlertCooldown = 3.8;
            this.audio.playThirstAlert(true);
          }
        } else if (!nearHydro && this.thirst <= 25 && this.thirstAlertCooldown <= 0) {
          const critical = this.thirst <= 10;
          this.thirstAlertCooldown = critical ? 4.5 : 8.5;
          this.audio.playThirstAlert(critical);
          this.showBanner(
            critical
              ? 'DESIDRATAÇÃO CRÍTICA! Beba Água Purificada (Q) agora!'
              : 'Sede baixa! Pressione Q para beber Água Purificada.',
          );
        }
      }

      if (modDiff.hungerDrainMult > 0) {
        if (this.hunger <= 0) {
          this.damagePlayer(2.6 * dt, 'Fome crítica! Coma Ração Espacial (V) ou compre na Cidade.', false, {
            sourceKey: 'vital:hunger',
            kind: 'vital',
          });
          if (this.hungerAlertCooldown <= 0) {
            this.hungerAlertCooldown = 3.8;
            this.audio.playHungerAlert(true);
          }
        } else if (!nearHydro && this.hunger <= 25 && this.hungerAlertCooldown <= 0) {
          const critical = this.hunger <= 10;
          this.hungerAlertCooldown = critical ? 4.5 : 8.5;
          this.audio.playHungerAlert(critical);
          this.showBanner(
            critical
              ? 'FOME CRÍTICA! Coma Ração Espacial (V) agora!'
              : 'Fome baixa! Pressione V para comer Ração Espacial.',
          );
        }
      }

      // Natural health recovery when well-fed, hydrated, and oxygenated (faster on temperate breathable worlds)
      if (this.oxygen > maxO2 * 0.4 && this.thirst > 60 && this.hunger > 60) {
        const regenHp = nearO2 ? 4.0 : breathableSurface ? 2.8 : 1.6;
        this.health = Math.min(maxHp, this.health + regenHp * dt);
      }

      // 3. Suit Energy (Jetpack on planets / Speed Booster in space), Power Grid Extractor Recharge & Ship Fuel
      // On planets, jetpack NEVER recharges while airborne — player must land (or enter water/ship) first!
      const activelyDrainingSuit = !this.inShip && !this.inShipInterior && this.energyDraining;
      const canRechargeSuit =
        !activelyDrainingSuit &&
        (isOrbit || this.onGround || this.inWater || this.inShip || this.inShipInterior);
      if (canRechargeSuit) {
        const recharge = gridPowered
          ? 44
          : nearSolar
            ? 36
            : this.inShip || this.inShipInterior
              ? 30
              : isOrbit
                ? 24
                : 28;
        this.energy = Math.min(100, this.energy + recharge * dt);
        if (isOrbit && this.energy >= 20) {
          this.jetpackBurnout = false;
        }
      }
      if ((gridPowered || nearSolar || (isOrbit && nearHubO2)) && this.miningCharge < 100) {
        this.miningCharge = Math.min(100, this.miningCharge + (gridPowered ? 18 : 14) * dt);
        this.syncHeldToolVisuals();
      }
    }

    if (this.activeShip && this.activeShip.orbitalFuel < this.activeShip.maxOrbitalFuel) {
      let regenPerSec = 0;
      if (this.activeShip.hasSolar && (!isNight || isOrbit) && !this.inShip) {
        regenPerSec += 1.2 * (this.activeShip.solarCount ?? 1);
      }
      if ((this.activeShip.coalGenCount ?? 0) > 0 && (this.coalFuelSec > 0 || this.gameMode === 'creative')) {
        regenPerSec += 0.9 * (this.activeShip.coalGenCount ?? 0);
      }
      if ((this.activeShip.fissionCount ?? 0) > 0 && (this.uraniumFuelSec > 0 || this.gameMode === 'creative')) {
        regenPerSec += 2.0 * (this.activeShip.fissionCount ?? 0);
      }
      if ((this.activeShip.fusionCount ?? 0) > 0 && (this.deuteriumWaterSec > 0 || this.gameMode === 'creative')) {
        regenPerSec += 4.5 * (this.activeShip.fusionCount ?? 0);
      }
      // Base grid surplus also charges parked ship nearby!
      if (!this.inShip && this.isNearAnyShip() && this.powerGridSnapshot.netKw > 10) {
        regenPerSec += Math.min(4.0, this.powerGridSnapshot.netKw * 0.025);
      }
      if (regenPerSec > 0) {
        this.activeShip.orbitalFuel = Math.min(
          this.activeShip.maxOrbitalFuel,
          this.activeShip.orbitalFuel + regenPerSec * dt,
        );
      }
    }

    // 4. No Man's Sky-style Wanted Level state machine & Zirax Patrols
    this.updateWantedSystem(dt, nearHubO2, nearLamp && !this.inShip && !this.inShipInterior);

    if (!isOrbit && !this.inShip && this.wantedSuppressedTimer <= 0 && this.wantedLevel === 0) {
      this.droneSpawnTimer -= dt;
      if (this.droneSpawnTimer <= 0 && this.drones.length < 4) {
        this.droneSpawnTimer = 14 + Math.random() * 9;
        const angle = Math.random() * Math.PI * 2;
        const dist = 22 + Math.random() * 14;
        const sx = this.playerPos.x + Math.cos(angle) * dist;
        const sz = this.playerPos.z + Math.sin(angle) * dist;
        const roll = Math.random();
        const isHeavyWorld =
          this.planetId === 'vespera' ||
          this.planetId === 'kronos' ||
          this.planetId === 'nyx' ||
          this.planetId === 'solaris' ||
          this.planetId === 'thalassa';
        const arch: EnemyArchetype =
          roll < (isHeavyWorld ? 0.3 : 0.16)
            ? 'zirax_mech'
            : roll < 0.62
              ? 'zirax_trooper'
              : 'zirax_drone';
        const unitFaction = this.pickSurfaceUnitFaction();
        const unit = createDroneModel(this.nextDroneId++, arch, unitFaction);
        this.applyEnemyDifficultyScaling(unit);
        const sy = this.world.getTerrainHeight(sx, sz) + (unit.grounded ? 1.0 : 4.4);
        unit.group.position.set(sx, sy, sz);
        unit.patrolCenter.set(sx, sy, sz);
        unit.provoked =
          unitFaction === 'piratas'
            ? modDiff.enemyAggression !== 'passive'
            : isFactionHostileToPlayer(unitFaction, this.factionStandings);
        this.scene.add(unit.group);
        this.drones.push(unit);
      }
    }

    const refCombatPos = this.inShip ? this.shipPos : this.playerPos;
    _vec3B.set(refCombatPos.x, refCombatPos.y + (this.inShip ? 0.6 : 1.35), refCombatPos.z);

    for (let i = this.drones.length - 1; i >= 0; i--) {
      const d = this.drones[i];
      if (!d) continue;
      const isPirate = d.factionId === 'piratas';
      const factionDef = ALL_FACTIONS[d.factionId];

      if (!d.grounded) {
        d.ring.rotation.z += dt * (d.hasVisualOnPlayer ? 3.8 : d.provoked ? 2.2 : 1.4);
      }
      d.orbitAngle += dt * 0.28;

      // Despawn distant surface units as player explores immense terrain
      const maxDespawnDist = d.provoked && this.wantedLevel > 0 ? 115 : 78;
      if (!isOrbit && !d.dungeonId && !d.orbitalSiteId && d.group.position.distanceTo(this.playerPos) > maxDespawnDist) {
        this.scene.remove(d.group);
        this.drones.splice(i, 1);
        continue;
      }

      // Standing & Aggression rules:
      // - Pirates are ALWAYS hostile to everyone (except passive mode)
      // - Human factions start neutral, turn hostile if standing <= -25 OR provoked by player
      const seesPlayerInFov =
        this.gameMode !== 'creative' &&
        (Boolean(d.dungeonId) || (!nearHubO2 && !(nearLamp && !this.inShip))) &&
        this.canDroneSeePlayer(d, refCombatPos, isOrbit);

      if (modDiff.enemyAggression === 'passive') {
        d.provoked = false;
      } else if (isPirate) {
        d.provoked = true;
      } else if (isFactionHostileToPlayer(d.factionId, this.factionStandings)) {
        d.provoked = true;
      } else if (
        modDiff.enemyAggression === 'aggressive' &&
        !d.provoked &&
        seesPlayerInFov &&
        d.group.position.distanceTo(refCombatPos) <= (isOrbit ? 48 : 22)
      ) {
        d.provoked = true;
      }

      // Update active visual contact: even when provoked or Wanted, enemies ONLY see the player inside their FOV cone + LOS
      const canTargetPlayer =
        d.provoked &&
        this.gameMode !== 'creative' &&
        (Boolean(d.dungeonId) || (!nearHubO2 && !(nearLamp && !this.inShip)));

      if (canTargetPlayer && seesPlayerInFov) {
        d.hasVisualOnPlayer = true;
        if (!d.lastSeenPlayerPos) {
          d.lastSeenPlayerPos = refCombatPos.clone();
        } else {
          d.lastSeenPlayerPos.copy(refCombatPos);
        }
        d.investigateTimer = 6.5;
      } else {
        d.hasVisualOnPlayer = false;
        if (d.investigateTimer > 0) {
          d.investigateTimer = Math.max(0, d.investigateTimer - dt);
          if (d.investigateTimer <= 0) {
            d.lastSeenPlayerPos = null;
          }
        }
      }

      // Pirates vs Human Factions mutual warfare:
      // Pirates attack nearest Human Faction unit OR Player; Human Factions attack nearby Pirates!
      let npcTarget: SentinelDrone | null = null;
      let npcTargetDist = Infinity;
      if (modDiff.enemyAggression !== 'passive') {
        const npcEngageRange = isOrbit ? 68 : 36;
        for (const other of this.drones) {
          if (other === d || other.hp <= 0) continue;
          const areEnemies =
            (isPirate && other.factionId !== 'piratas') ||
            (!isPirate && other.factionId === 'piratas');
          if (!areEnemies) continue;
          const distOther = d.group.position.distanceTo(other.group.position);
          if (distOther < npcEngageRange && distOther < npcTargetDist) {
            npcTargetDist = distOther;
            npcTarget = other;
          }
        }
      }

      const playerDist = d.group.position.distanceTo(refCombatPos);
      const activelyEngagingPlayer = canTargetPlayer && d.hasVisualOnPlayer;
      const fightNpcInsteadOfPlayer =
        npcTarget !== null && (!activelyEngagingPlayer || npcTargetDist < playerDist - 2);

      if (d.hitFlash > 0) {
        d.hitFlash -= dt;
        d.eyeMat.color.setHex(0xffffff);
        d.eyeMat.emissive.setHex(0xffffff);
      } else if (activelyEngagingPlayer || fightNpcInsteadOfPlayer) {
        d.eyeMat.color.setHex(isPirate ? 0xff3b3b : 0xf43f5e);
        d.eyeMat.emissive.setHex(isPirate ? 0xdc2626 : 0xe11d48);
      } else if (d.provoked && d.lastSeenPlayerPos && d.investigateTimer > 0) {
        // Alert / searching amber-red visor
        d.eyeMat.color.setHex(0xfb923c);
        d.eyeMat.emissive.setHex(0xea580c);
      } else if (isPirate || d.provoked) {
        d.eyeMat.color.setHex(isPirate ? 0xff3b3b : 0xf43f5e);
        d.eyeMat.emissive.setHex(isPirate ? 0xdc2626 : 0xe11d48);
      } else {
        d.eyeMat.color.setHex(factionDef.visorHex);
        d.eyeMat.emissive.setHex(factionDef.accentHex);
      }

      const prevX = d.group.position.x;
      const prevZ = d.group.position.z;

      const baseChaseSpeed =
        d.archetype === 'zirax_space_drone'
          ? 14.5
          : d.archetype === 'zirax_mech'
            ? 3.6
            : d.grounded
              ? 4.7
              : 5.5;
      const patrolSpeed =
        d.archetype === 'zirax_space_drone' ? 6.0 : d.archetype === 'zirax_mech' ? 1.8 : 2.5;

      // STATE 1: INVESTIGATING LAST KNOWN POSITION (provoked, lost visual contact — moves to last spot & scans)
      if (!activelyEngagingPlayer && !fightNpcInsteadOfPlayer && canTargetPlayer && d.lastSeenPlayerPos && d.investigateTimer > 0) {
        let searchX = d.lastSeenPlayerPos.x;
        let searchZ = d.lastSeenPlayerPos.z;
        if (d.dungeonId) {
          searchX = THREE.MathUtils.clamp(searchX, d.patrolCenter.x - 5.2, d.patrolCenter.x + 5.2);
          searchZ = THREE.MathUtils.clamp(searchZ, d.patrolCenter.z - 4.4, d.patrolCenter.z + 4.4);
        }
        const distToLast = Math.hypot(searchX - d.group.position.x, searchZ - d.group.position.z);
        if (distToLast > 2.4) {
          this.moveDroneLinearXZ(d, searchX, searchZ, baseChaseSpeed * 0.78, dt);
          const lookYaw = Math.atan2(-(searchX - d.group.position.x), -(searchZ - d.group.position.z));
          d.facingYaw = this.rotateYawToward(d.facingYaw, lookYaw, 3.6 * dt);
        } else {
          // Reached last seen spot: sweep sensor cone left and right looking for the player
          d.facingYaw += Math.sin(performance.now() * 0.0022 + d.id) * 1.45 * dt;
        }

        const searchSurfaceY = !isOrbit && !d.dungeonId ? this.world.getTerrainHeight(d.group.position.x, d.group.position.z) : 0;
        const searchY = d.dungeonId
          ? d.grounded
            ? (d.dungeonFloorY ?? d.patrolCenter.y)
            : (d.dungeonFloorY ?? d.patrolCenter.y) + 2.2 + Math.sin(performance.now() * 0.003 + d.id) * 0.4
          : d.archetype === 'zirax_space_drone'
            ? d.lastSeenPlayerPos.y + 3.0 + Math.sin(performance.now() * 0.002 + d.id) * 2.0
            : d.grounded
              ? searchSurfaceY + 1.0
              : searchSurfaceY + 4.2 + Math.sin(performance.now() * 0.003 + d.id) * 0.5;
        d.group.position.y = THREE.MathUtils.damp(d.group.position.y, searchY, d.grounded ? 8 : 2.0, dt);
        d.group.rotation.set(0, d.facingYaw, 0);

        if (d.grounded && d.leftLeg && d.rightLeg) {
          const spd = Math.hypot(d.group.position.x - prevX, d.group.position.z - prevZ) / Math.max(dt, 0.001);
          d.walkPhase += dt * Math.min(8, spd * 2.2);
          const swing = spd > 0.25 ? Math.sin(d.walkPhase) * 0.45 : 0;
          d.leftLeg.rotation.x = swing;
          d.rightLeg.rotation.x = -swing;
        }
        d.windup = 0;
        d.eye.scale.setScalar(1);
        d.eyeMat.emissiveIntensity = 1.9;
        if (d.cooldown < 0.95) d.cooldown = 0.95;
        continue;
      }

      // STATE 2: PATROL (neutral, passive, or hostile/Wanted units that do NOT see the player in their FOV)
      if (!activelyEngagingPlayer && !fightNpcInsteadOfPlayer) {
        const patrolRadius = d.dungeonId
          ? 3.2
          : d.archetype === 'zirax_space_drone'
            ? 14
            : d.provoked && this.wantedLevel > 0
              ? 9.5
              : d.grounded
                ? 4.8
                : 5.8;
        const patrolX = d.patrolCenter.x + Math.cos(d.orbitAngle) * patrolRadius;
        const patrolZ = d.patrolCenter.z + Math.sin(d.orbitAngle) * patrolRadius;
        this.moveDroneLinearXZ(d, patrolX, patrolZ, patrolSpeed, dt);

        const moveDx = d.group.position.x - prevX;
        const moveDz = d.group.position.z - prevZ;
        if (moveDx * moveDx + moveDz * moveDz > 0.00001) {
          const travelYaw = Math.atan2(-moveDx, -moveDz);
          d.facingYaw = this.rotateYawToward(d.facingYaw, travelYaw, 2.8 * dt);
        }

        const patrolSurfaceY = !isOrbit && !d.dungeonId ? this.world.getTerrainHeight(d.group.position.x, d.group.position.z) : 0;
        const patrolY = d.dungeonId
          ? d.grounded
            ? (d.dungeonFloorY ?? d.patrolCenter.y)
            : (d.dungeonFloorY ?? d.patrolCenter.y) + 2.2 + Math.sin(performance.now() * 0.0025 + d.id) * 0.45
          : d.archetype === 'zirax_space_drone'
            ? d.patrolCenter.y + Math.sin(performance.now() * 0.0018 + d.id) * 3.0
            : d.grounded
              ? patrolSurfaceY + 1.0
              : patrolSurfaceY + 4.2 + Math.sin(performance.now() * 0.0022 + d.id) * 0.6;

        d.group.position.y = THREE.MathUtils.damp(d.group.position.y, patrolY, d.grounded ? 8 : 1.6, dt);
        d.group.rotation.set(0, d.facingYaw, 0);

        if (d.grounded && d.leftLeg && d.rightLeg) {
          const spd = Math.hypot(moveDx, moveDz) / Math.max(dt, 0.001);
          d.walkPhase += dt * Math.min(8, spd * 2.2);
          const swing = spd > 0.2 ? Math.sin(d.walkPhase) * 0.45 : 0;
          d.leftLeg.rotation.x = swing;
          d.rightLeg.rotation.x = -swing;
        }
        d.windup = 0;
        d.eye.scale.setScalar(1);
        d.eyeMat.emissiveIntensity = d.provoked ? 1.7 : 1.4;
        if (d.cooldown < 0.95) d.cooldown = 0.95;
        continue;
      }

      // STATE 3: DIRECT COMBAT (Visual contact confirmed — direct linear pursuit, NEVER orbits the player!)
      const targetPos = fightNpcInsteadOfPlayer && npcTarget ? npcTarget.group.position : refCombatPos;
      if (!fightNpcInsteadOfPlayer && playerDist < (isOrbit ? 54 : 26)) {
        this.combatDangerTimer = Math.max(this.combatDangerTimer, 6.0);
      }

      const engageDist = d.dungeonId
        ? 4.4
        : d.archetype === 'zirax_space_drone'
          ? 16
          : d.grounded
            ? 8.5
            : 7.5;
      const toTargetX = targetPos.x - d.group.position.x;
      const toTargetZ = targetPos.z - d.group.position.z;
      const distXZ = Math.hypot(toTargetX, toTargetZ);

      if (distXZ > engageDist) {
        // Advance directly toward target along straight line at capped speed (no circling/orbiting!)
        let stepTargetX = targetPos.x - (toTargetX / distXZ) * engageDist;
        let stepTargetZ = targetPos.z - (toTargetZ / distXZ) * engageDist;
        if (d.dungeonId) {
          stepTargetX = THREE.MathUtils.clamp(stepTargetX, d.patrolCenter.x - 5.2, d.patrolCenter.x + 5.2);
          stepTargetZ = THREE.MathUtils.clamp(stepTargetZ, d.patrolCenter.z - 4.4, d.patrolCenter.z + 4.4);
        }
        this.moveDroneLinearXZ(d, stepTargetX, stepTargetZ, baseChaseSpeed, dt);
      } else if (distXZ < 3.2 && distXZ > 0.1) {
        // Gentle straight backstep if player rushes right into them — never circles/orbits
        let backX = d.group.position.x - (toTargetX / distXZ) * 1.5;
        let backZ = d.group.position.z - (toTargetZ / distXZ) * 1.5;
        if (d.dungeonId) {
          backX = THREE.MathUtils.clamp(backX, d.patrolCenter.x - 5.2, d.patrolCenter.x + 5.2);
          backZ = THREE.MathUtils.clamp(backZ, d.patrolCenter.z - 4.4, d.patrolCenter.z + 4.4);
        }
        this.moveDroneLinearXZ(d, backX, backZ, baseChaseSpeed * 0.45, dt);
      }

      const surfaceAtPos = !isOrbit && !d.dungeonId ? this.world.getTerrainHeight(d.group.position.x, d.group.position.z) : 0;
      const desiredY = d.dungeonId
        ? d.grounded
          ? (d.dungeonFloorY ?? d.patrolCenter.y)
          : (d.dungeonFloorY ?? d.patrolCenter.y) + 2.2 + Math.sin(performance.now() * 0.004 + d.id) * 0.45
        : d.archetype === 'zirax_space_drone'
          ? targetPos.y + 4.5 + Math.sin(performance.now() * 0.003 + d.id) * 2.5
          : d.grounded
            ? surfaceAtPos + 1.0
            : Math.max(surfaceAtPos + 3.0, targetPos.y + 3.0) +
              Math.sin(performance.now() * 0.004 + d.id) * 0.6;

      d.group.position.y = THREE.MathUtils.damp(d.group.position.y, desiredY, d.grounded ? 8 : 2.2, dt);

      if (!isOrbit && !d.dungeonId && d.archetype !== 'zirax_space_drone') {
        const minSurfaceY =
          this.world.getTerrainHeight(d.group.position.x, d.group.position.z) + (d.grounded ? 0.95 : 2.4);
        if (d.group.position.y < minSurfaceY) {
          d.group.position.y = minSurfaceY;
        }
      }

      if (distXZ > 0.05) {
        const targetYaw = Math.atan2(-toTargetX, -toTargetZ);
        d.facingYaw = this.rotateYawToward(d.facingYaw, targetYaw, 4.8 * dt);
      }
      d.group.rotation.set(0, d.facingYaw, 0);

      if (d.grounded && d.leftLeg && d.rightLeg) {
        const spd = Math.hypot(d.group.position.x - prevX, d.group.position.z - prevZ) / Math.max(dt, 0.001);
        d.walkPhase += dt * Math.min(10, spd * 2.4);
        const swing = spd > 0.2 ? Math.sin(d.walkPhase) * 0.55 : 0;
        d.leftLeg.rotation.x = swing;
        d.rightLeg.rotation.x = -swing;
      }

      _vec3A.set(d.group.position.x, d.group.position.y + (d.grounded ? 1.15 : 0.0), d.group.position.z);
      const canSeeTarget = fightNpcInsteadOfPlayer
        ? isOrbit || this.world.hasLineOfSight(_vec3A, targetPos)
        : d.hasVisualOnPlayer;

      const distToTarget = d.group.position.distanceTo(targetPos);
      const sameElevation = !d.dungeonId || Math.abs(targetPos.y - d.group.position.y) < 5.5;
      const fireRange = d.dungeonId
        ? 13
        : d.archetype === 'zirax_space_drone'
          ? 36
          : d.archetype === 'zirax_mech'
            ? 22
            : 18;
      if (canSeeTarget && sameElevation && distToTarget < fireRange) {
        if (!fightNpcInsteadOfPlayer) {
          this.combatDangerTimer = Math.max(this.combatDangerTimer, 7.5);
        }
        d.cooldown -= dt;
        if (d.cooldown <= 0.8 && d.cooldown > 0) {
          d.windup = 1 - d.cooldown / 0.8;
          d.eye.scale.setScalar(1 + d.windup * 0.9);
          d.eyeMat.emissiveIntensity = 2 + d.windup * 5;
        } else if (d.cooldown <= 0) {
          d.cooldown = d.archetype === 'zirax_mech' ? 2.8 : 3.0 + Math.random() * 1.1;
          d.windup = 0;
          d.eye.scale.setScalar(1);
          d.eyeMat.emissiveIntensity = 1.8;
          if (canSeeTarget && distToTarget < fireRange - 1.0) {
            if (fightNpcInsteadOfPlayer && npcTarget) {
              // Faction vs Pirate firefight!
              npcTarget.hp -= Math.max(1, Math.round(d.damage * 0.16));
              npcTarget.hitFlash = 0.16;
              this.particles.burst(
                npcTarget.group.position.x,
                npcTarget.group.position.y + 1.0,
                npcTarget.group.position.z,
                factionDef.color,
                10,
              );
              if (npcTarget.hp <= 0) {
                const deadIdx = this.drones.indexOf(npcTarget);
                if (deadIdx >= 0) {
                  this.particles.burst(
                    npcTarget.group.position.x,
                    npcTarget.group.position.y + 1.0,
                    npcTarget.group.position.z,
                    '#f97316',
                    22,
                  );
                  this.scene.remove(npcTarget.group);
                  this.drones.splice(deadIdx, 1);
                  if (deadIdx < i) i--;
                }
              }
            } else {
              const dmg = this.inShip ? Math.round(d.damage * 0.5) : d.damage;
              this.damagePlayer(dmg, `${d.displayName} atacou com pulso de plasma!`, true, {
                sourcePos: { x: d.group.position.x, z: d.group.position.z },
                sourceKey: `drone:${d.id}`,
                sourceLabel: d.displayName,
                kind: 'combat',
              });
            }
          }
        }
      } else {
        d.windup = 0;
        d.eye.scale.setScalar(1);
        d.eyeMat.emissiveIntensity = 1.6;
        if (d.cooldown < 0.95) {
          d.cooldown = 0.95;
        }
      }
    }
  }

  private updateDayNightCycle(timeOfDay: number): boolean {
    const cfg = PLANETS[this.planetId];
    const sunAngle = (timeOfDay - 0.25) * Math.PI * 2;
    const sinA = Math.sin(sunAngle);
    const cosA = Math.cos(sunAngle);

    if (this.playfield === 'orbit') {
      // True Deep-Space Orbital Lighting: pitch-black cosmos, crisp sun or relativistic Black Hole
      this.sky.group.position.copy(this.playerPos);
      this.sky.sunMesh.position.set(160, 72, -135);
      if (this.sky.blackHoleGroup) {
        this.sky.blackHoleGroup.position.set(86, 44, -155);
        this.sky.blackHoleGroup.scale.setScalar(1.48);
      }
      this.sky.planetGroup.visible = false;
      this.sky.updateAtmosphere(_colorA.setHex(0x01030a), _colorC.setHex(0x01030a), 1.0);
      this.sky.starMat.opacity = 1.0;

      this.sunLight.target.position.set(0, 0, -40);
      this.sunLight.position.set(120, 65, 95);
      this.sunLight.intensity = this.sky.isBlackHole ? 1.55 : 1.9;
      this.hemiLight.intensity = this.sky.isBlackHole ? 0.52 : 0.46;

      (this.scene.background as THREE.Color).setHex(this.sky.isBlackHole ? 0x05020e : 0x01030a);
      this.fog.color.setHex(this.sky.isBlackHole ? 0x05020e : 0x01030a);
      this.fog.density = 0.00012;
      return false;
    }

    this.sky.planetGroup.visible = true;
    const sunDist = 185;
    this.sky.sunMesh.position.set(cosA * sunDist, sinA * sunDist, -58);
    if (this.sky.blackHoleGroup) {
      this.sky.blackHoleGroup.position.set(cosA * sunDist, sinA * sunDist, -58);
      this.sky.blackHoleGroup.scale.setScalar(1.08);
    }
    this.sky.group.position.set(this.playerPos.x, 0, this.playerPos.z);

    this.sunLight.target.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    this.sunLight.position.set(
      this.playerPos.x + cosA * 65,
      this.playerPos.y + Math.max(16, sinA * 75),
      this.playerPos.z - 28,
    );

    const dayFactor = THREE.MathUtils.clamp((sinA + 0.15) / 0.65, 0, 1);
    const sunsetFactor = THREE.MathUtils.clamp(1 - Math.abs(sinA) * 3.6, 0, 1);
    const orbitBlend = THREE.MathUtils.clamp((this.playerPos.y - (ORBIT_ALTITUDE_Y - 10)) / 30, 0, 0.78);

    // Horizon atmospheric haze color (warmer at sunset, misty during day)
    _colorA.setHex(cfg.nightSkyHex).lerp(_colorB.setHex(cfg.daySkyHex), dayFactor);
    if (sunsetFactor > 0.01) {
      _colorA.lerp(_colorB.setHex(cfg.sunsetSkyHex), sunsetFactor * 0.62);
    }

    // Zenith sky color (deeper realistic upper-atmosphere blue/indigo)
    _colorC.setHex(cfg.nightSkyHex).lerp(_colorB.setHex(cfg.hemiSkyHex), dayFactor * 0.85);
    _colorC.multiplyScalar(0.76);
    if (sunsetFactor > 0.01) {
      _colorC.lerp(_colorB.setHex(cfg.sunsetSkyHex), sunsetFactor * 0.28);
    }

    this.sky.updateAtmosphere(_colorA, _colorC, orbitBlend);

    if (orbitBlend > 0.01) {
      _colorA.lerp(_colorB.setHex(0x02040b), orbitBlend);
    }

    if (this.isUnderwater && !this.inShip) {
      const wt = cfg.waterTint;
      _colorA.setRGB(wt[0] * 0.14, wt[1] * 0.24, wt[2] * 0.34);
      (this.scene.background as THREE.Color).copy(_colorA);
      this.fog.color.copy(_colorA);
      this.fog.density = 0.056;
    } else {
      (this.scene.background as THREE.Color).copy(_colorA);
      this.fog.color.copy(_colorA);
      this.fog.density = THREE.MathUtils.lerp(cfg.fogDensity * 0.78, 0.0012, orbitBlend);
    }

    this.sunLight.intensity = 0.28 + dayFactor * 1.48;
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.3 + dayFactor * 0.54, 0.35, orbitBlend);
    const surfaceStarOpacity = THREE.MathUtils.clamp(1.05 - dayFactor * 0.94, 0.08, 0.95);
    this.sky.starMat.opacity = THREE.MathUtils.lerp(surfaceStarOpacity, 1.0, orbitBlend);
    this.sky.planetGroup.rotation.y += 0.00018;

    return sinA < -0.05;
  }

  private updateRemoteAstronauts(dt: number) {
    const ownId = this.getOwnSharedShipId();
    for (const [id, mesh] of this.remoteMeshes) {
      const meta = this.remotePlayersMeta.get(id);
      if (!meta) continue;
      const sameSpace =
        meta.planetId === this.planetId && (meta.playfield ?? 'planet') === this.playfield && this.phase !== 'intro';
      mesh.group.visible = sameSpace;
      if (!sameSpace) continue;

      let localSpeed = 0;
      const aboardId = meta.aboardShipId;
      let shipMesh: ModularShipEntity | null = null;
      if (aboardId) {
        if (ownId && aboardId === ownId && this.modularShipMesh) {
          shipMesh = this.modularShipMesh;
        } else {
          shipMesh = this.remoteShips.get(aboardId)?.mesh ?? null;
        }
      }

      if (shipMesh && shipMesh.group.visible) {
        // Lock remote crewmate smoothly into the ship's local frame (zero drift while flying & turning!)
        let loc = this.remoteLocalOffsets.get(id);
        const tlx = meta.shipLocalX ?? 0;
        const tly = meta.shipLocalY ?? 1.05;
        const tlz = meta.shipLocalZ ?? 0;
        const tlyaw = meta.shipLocalYaw ?? 0;
        if (!loc) {
          loc = { x: tlx, y: tly, z: tlz, yaw: tlyaw };
          this.remoteLocalOffsets.set(id, loc);
        }
        const prevLx = loc.x;
        const prevLz = loc.z;
        loc.x = THREE.MathUtils.damp(loc.x, tlx, 12, dt);
        loc.y = THREE.MathUtils.damp(loc.y, tly, 12, dt);
        loc.z = THREE.MathUtils.damp(loc.z, tlz, 12, dt);
        let ldiff = tlyaw - loc.yaw;
        while (ldiff > Math.PI) ldiff -= Math.PI * 2;
        while (ldiff < -Math.PI) ldiff += Math.PI * 2;
        loc.yaw += ldiff * (1 - Math.exp(-12 * dt));

        const shipYaw = shipMesh.group.rotation.y;
        const cosS = Math.cos(shipYaw);
        const sinS = Math.sin(shipYaw);
        const sp = shipMesh.group.position;
        mesh.group.position.set(
          sp.x + loc.x * cosS + loc.z * sinS,
          sp.y + loc.y,
          sp.z - loc.x * sinS + loc.z * cosS,
        );
        mesh.group.rotation.y = shipYaw + loc.yaw;
        localSpeed = meta.inShip ? 0 : Math.hypot(loc.x - prevLx, loc.z - prevLz) / Math.max(dt, 0.001);
      } else {
        const prevX = mesh.group.position.x;
        const prevZ = mesh.group.position.z;

        mesh.group.position.x = THREE.MathUtils.damp(mesh.group.position.x, mesh.targetPos.x, 10, dt);
        mesh.group.position.y = THREE.MathUtils.damp(mesh.group.position.y, mesh.targetPos.y, 10, dt);
        mesh.group.position.z = THREE.MathUtils.damp(mesh.group.position.z, mesh.targetPos.z, 10, dt);

        let diff = mesh.targetYaw - mesh.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        mesh.group.rotation.y += diff * (1 - Math.exp(-10 * dt));
        localSpeed = Math.hypot(mesh.group.position.x - prevX, mesh.group.position.z - prevZ) / Math.max(dt, 0.001);
      }

      if (localSpeed > 0.4 && !mesh.jetpackActive && !meta.inShip) {
        mesh.walkPhase += dt * 9;
        const swing = Math.sin(mesh.walkPhase) * 0.55;
        mesh.leftLeg.rotation.x = swing;
        mesh.rightLeg.rotation.x = -swing;
        mesh.leftArm.rotation.x = -swing * 0.7;
        mesh.rightArm.rotation.x = swing * 0.7;
      } else {
        mesh.leftLeg.rotation.x = THREE.MathUtils.damp(mesh.leftLeg.rotation.x, 0, 8, dt);
        mesh.rightLeg.rotation.x = THREE.MathUtils.damp(mesh.rightLeg.rotation.x, 0, 8, dt);
        mesh.leftArm.rotation.x = THREE.MathUtils.damp(mesh.leftArm.rotation.x, 0, 8, dt);
        mesh.rightArm.rotation.x = THREE.MathUtils.damp(mesh.rightArm.rotation.x, 0, 8, dt);
      }

      mesh.jetFlame.visible = mesh.jetpackActive && !aboardId;
    }
  }

  private getPlanetSolarFactor(): number {
    if (this.playfield === 'orbit') return 1.4;
    if (this.planetId === 'solaris') return 1.55;
    if (this.planetId === 'kronos') return 1.45;
    if (this.planetId === 'vespera') return 1.25;
    if (this.planetId === 'gliese') return 0.72;
    if (this.planetId === 'nyx') return 0.55;
    return 1.0;
  }

  private getPlanetWindFactor(): number {
    if (this.playfield === 'orbit') return 0;
    if (this.planetId === 'aether') return 1.55;
    if (this.planetId === 'thalassa') return 1.3;
    if (this.planetId === 'verdantia') return 1.25;
    if (this.planetId === 'gliese') return 1.15;
    if (this.planetId === 'nyx') return 0.5;
    if (this.planetId === 'kronos') return 0.75;
    return 1.0;
  }

  private syncWindTurbineProps(dt: number, windSpeedPct: number) {
    const isPlanet = this.playfield === 'planet';
    const activeKeys = isPlanet ? this.world.windTurbines : new Set<string>();

    for (const [key, prop] of this.windTurbineProps) {
      if (!activeKeys.has(key)) {
        this.scene.remove(prop.root);
        prop.dispose();
        this.windTurbineProps.delete(key);
      }
    }

    if (!isPlanet) return;

    const spinRate = 0.85 + windSpeedPct * 0.062;
    for (const key of activeKeys) {
      let prop = this.windTurbineProps.get(key);
      if (!prop) {
        const [bx, by, bz] = key.split(',').map(Number);
        prop = createWindTurbineRotorMesh();
        prop.root.position.set(bx + 0.5, by + 1.0, bz + 0.5);
        this.scene.add(prop.root);
        this.windTurbineProps.set(key, prop);
      }
      prop.rotor.rotation.z -= dt * spinRate;
    }
  }

  /** Simulates Solar, Wind, Hydroelectric, Coal, Nuclear Fission, and Nuclear Fusion power + water coupling */
  private updatePowerAndWaterGrid(dt: number, timeOfDay: number, isNight: boolean) {
    const isOrbit = this.playfield === 'orbit';
    const isShipCtx = Boolean(this.activeShip && (this.inShip || this.inShipInterior));
    const solarFactor = this.getPlanetSolarFactor();
    const windFactor = this.getPlanetWindFactor();
    const sunElev = isOrbit ? 1.0 : Math.max(0, Math.sin((timeOfDay - 0.25) * Math.PI * 2));
    const sunEfficiencyPct = Math.round(Math.min(155, sunElev * solarFactor * 100));
    const windSpeedPct = isOrbit ? 0 : Math.round(Math.min(160, (55 + Math.sin(timeOfDay * 18) * 18) * windFactor));

    this.syncWindTurbineProps(dt, windSpeedPct);

    let solarPanelsCount = 0;
    let windTurbinesCount = 0;
    let waterPumpsCount = 0;
    let activeWaterPumps = 0;
    let coalGensCount = 0;
    let fissionReactorsCount = 0;
    let fusionReactorsCount = 0;
    let windRawKw = 0;
    let demandKw = 0;
    const baseBlockCounts: Record<number, number> = {};

    if (isShipCtx && this.activeShip) {
      solarPanelsCount = this.activeShip.solarCount ?? (this.activeShip.hasSolar ? 1 : 0);
      coalGensCount = this.activeShip.coalGenCount ?? 0;
      fissionReactorsCount = this.activeShip.fissionCount ?? 0;
      fusionReactorsCount = this.activeShip.fusionCount ?? 0;
    } else if (!isOrbit) {
      const scanRadiusSq = 38 * 38;
      const inRange = (key: string): [number, number, number] | null => {
        const [bx, by, bz] = key.split(',').map(Number);
        const dx = bx + 0.5 - this.playerPos.x;
        const dy = by + 0.5 - this.playerPos.y;
        const dz = bz + 0.5 - this.playerPos.z;
        return dx * dx + dy * dy + dz * dz <= scanRadiusSq ? [bx, by, bz] : null;
      };
      const addBaseCount = (blockId: number, n = 1) => {
        if (n > 0) baseBlockCounts[blockId] = (baseBlockCounts[blockId] || 0) + n;
      };

      for (const k of this.world.solarPanels) {
        if (inRange(k)) {
          solarPanelsCount++;
          addBaseCount(BlockId.SOLAR_PANEL);
        }
      }
      for (const k of this.world.windTurbines) {
        const pos = inRange(k);
        if (!pos) continue;
        windTurbinesCount++;
        addBaseCount(BlockId.WIND_TURBINE);
        const openSky = !this.world.isSolidAt(pos[0], pos[1] + 1, pos[2]) && !this.world.isSolidAt(pos[0], pos[1] + 2, pos[2]);
        if (openSky) {
          const altBonus = Math.min(1.8, 0.85 + Math.max(0, pos[1] - 10) * 0.05);
          windRawKw += 18 * windFactor * altBonus * (0.85 + 0.3 * (windSpeedPct / 100));
        }
      }
      for (const k of this.world.waterPumps) {
        const pos = inRange(k);
        if (!pos) continue;
        waterPumpsCount++;
        addBaseCount(BlockId.WATER_PUMP);
        if (this.world.isWaterNearBlock(pos[0], pos[1], pos[2], 3)) {
          activeWaterPumps++;
        }
      }
      for (const k of this.world.coalGenerators) {
        if (inRange(k)) {
          coalGensCount++;
          addBaseCount(BlockId.COAL_GENERATOR);
        }
      }
      for (const k of this.world.fissionReactors) {
        if (inRange(k)) {
          fissionReactorsCount++;
          addBaseCount(BlockId.FISSION_REACTOR);
        }
      }
      for (const k of this.world.fusionReactors) {
        if (inRange(k)) {
          fusionReactorsCount++;
          addBaseCount(BlockId.FUSION_REACTOR);
        }
      }
      for (const k of this.world.o2Generators) {
        if (inRange(k)) addBaseCount(BlockId.O2_GENERATOR);
      }
      for (const k of this.world.hydroponics) {
        if (inRange(k)) addBaseCount(BlockId.HYDROPONICS);
      }
      for (const k of this.world.lamps) {
        if (inRange(k)) addBaseCount(BlockId.BASE_LAMP);
      }
      for (const k of this.world.craftingBenches) {
        if (inRange(k)) addBaseCount(BlockId.CRAFTING_BENCH);
      }
      for (const k of this.world.storageCrates) {
        if (inRange(k)) addBaseCount(BlockId.STORAGE_CRATE);
      }
      for (const k of this.world.cpuExtendersT2) {
        if (inRange(k)) addBaseCount(BlockId.CPU_EXTENDER_T2);
      }
      for (const k of this.world.cpuExtendersT3) {
        if (inRange(k)) addBaseCount(BlockId.CPU_EXTENDER_T3);
      }
      for (const k of this.world.cpuExtendersT4) {
        if (inRange(k)) addBaseCount(BlockId.CPU_EXTENDER_T4);
      }
      for (const k of this.world.powerCapacitors) {
        if (inRange(k)) addBaseCount(BlockId.POWER_CAPACITOR);
      }
      for (const k of this.world.cargoExtenders) {
        if (inRange(k)) addBaseCount(BlockId.CARGO_EXTENDER);
      }
      for (const k of this.world.artisanKegs) {
        if (inRange(k)) addBaseCount(BlockId.ARTISAN_KEG);
      }
      for (const k of this.world.sprinklers) {
        if (inRange(k)) addBaseCount(BlockId.SPRINKLER);
      }
      for (const k of this.world.iridiumSprinklers) {
        if (inRange(k)) addBaseCount(BlockId.IRIDIUM_SPRINKLER);
      }
      for (const k of this.world.cloneChambers) {
        if (inRange(k)) addBaseCount(BlockId.CLONE_CHAMBER);
      }
    }

    const waterSupplyActive =
      activeWaterPumps > 0 ||
      Boolean(isShipCtx && (this.activeShip?.hasHydroponics || this.deuteriumWaterSec > 0));
    const isCreative = this.gameMode === 'creative';

    const ecoBonuses = this.getCrossBubbleBonuses();
    const solarKw = Math.round(
      solarPanelsCount * 14 * (isOrbit ? 1.4 : isNight ? 0 : sunElev * solarFactor) * ecoBonuses.blackHoleSolarMult,
    );
    const windKw = Math.round(windRawKw);
    const hydroKw = activeWaterPumps * 18;

    let coalKw = 0;
    const coalSteamBoost = waterSupplyActive && coalGensCount > 0;
    if (coalGensCount > 0 && (this.coalFuelSec > 0 || isCreative)) {
      if (!isCreative) this.coalFuelSec = Math.max(0, this.coalFuelSec - dt * coalGensCount);
      coalKw = coalGensCount * (waterSupplyActive ? 58 : 45);
    }

    let fissionKw = 0;
    const fissionWaterCooled = waterSupplyActive || Boolean(isShipCtx && this.activeShip?.hasO2Gen);
    if (fissionReactorsCount > 0 && (this.uraniumFuelSec > 0 || isCreative)) {
      if (!isCreative) this.uraniumFuelSec = Math.max(0, this.uraniumFuelSec - dt * fissionReactorsCount);
      const targetTemp = fissionWaterCooled ? 46 : 94;
      this.fissionTempC = THREE.MathUtils.damp(this.fissionTempC, targetTemp, 1.4, dt);
      fissionKw = Math.round(fissionReactorsCount * (fissionWaterCooled ? 140 : 84) * ecoBonuses.blackHoleReactorMult);
    } else {
      this.fissionTempC = THREE.MathUtils.damp(this.fissionTempC, 26, 1.5, dt);
    }

    let fusionKw = 0;
    const fusionIgnited = fusionReactorsCount > 0 && (this.deuteriumWaterSec > 0 || isCreative);
    if (fusionIgnited) {
      if (!isCreative) this.deuteriumWaterSec = Math.max(0, this.deuteriumWaterSec - dt * fusionReactorsCount);
      fusionKw = Math.round(fusionReactorsCount * 350 * ecoBonuses.blackHoleReactorMult);
    }

    const stvPowerMult = ecoBonuses.sindicatoPowerMult;
    const rawTotalGenKw = solarKw + windKw + hydroKw + coalKw + fissionKw + fusionKw;
    const externalGenKw = Math.round(rawTotalGenKw * stvPowerMult);

    // Evaluate full Empyrion GridStats (CPU, Capacitors, Signal Groups, Redline/Blackout) for Ship or Base
    let activeGridStats: GridStats | undefined;
    if (isShipCtx && this.activeShip) {
      activeGridStats = this.getActiveShipGridStats(externalGenKw) ?? undefined;
    } else if (!isOrbit) {
      const sig = this.baseSignalGroups;
      const baseKey = `BA|${this.planetId}|${Object.entries(baseBlockCounts)
        .map(([k, v]) => `${k}:${v}`)
        .join(',')}|${Math.round(externalGenKw / 5)}|${Math.round(this.gridBatteryKwh / 5)}|${sig.production ? 1 : 0}${sig.lifeSupport ? 1 : 0}${sig.lights ? 1 : 0}|${this.modularDifficulty.cpuEnabled ? 1 : 0}|${this.modularDifficulty.cpuLimitMult}`;
      activeGridStats = this.baseGridCache.getOrCompute(performance.now(), baseKey, () =>
        computeGridStats({
          structureClass: 'BA',
          blockCounts: baseBlockCounts,
          generatedPowerKw: externalGenKw,
          batteryKwh: this.gridBatteryKwh,
          gravityMps2: planetGravityToMps2(PLANETS[this.planetId].gravity, false),
          signalGroups: this.baseSignalGroups,
          config: {
            cpuEnabled: this.modularDifficulty.cpuEnabled,
            cpuLimitMult: this.modularDifficulty.cpuLimitMult,
            massVolumeEnabled: this.modularDifficulty.massVolumeEnabled,
          },
        }),
      );
      this.cachedBaseGridStats = activeGridStats;
    }

    const totalGenerationKw = activeGridStats ? activeGridStats.powerCapacityKw : externalGenKw;
    demandKw = activeGridStats ? activeGridStats.powerDemandKw : demandKw;
    const netKw = totalGenerationKw - demandKw;
    const maxBatteryKwh = Math.max(
      100,
      activeGridStats ? Math.round(activeGridStats.maxBatteryKwh) : 100,
    );

    const activeBattery = isShipCtx && this.activeShip
      ? (this.activeShip.batteryKwh ?? this.gridBatteryKwh)
      : this.gridBatteryKwh;

    let nextBattery = activeBattery;
    if (isCreative) {
      nextBattery = maxBatteryKwh;
    } else if (netKw >= 0) {
      nextBattery = Math.min(maxBatteryKwh, activeBattery + netKw * dt * 0.14);
    } else {
      const drainKw = activeGridStats ? activeGridStats.capacitorDischargeKw || Math.abs(netKw) : Math.abs(netKw);
      nextBattery = Math.max(0, activeBattery - drainKw * dt * 0.12);
    }

    if (isShipCtx && this.activeShip) {
      this.activeShip.batteryKwh = nextBattery;
    } else {
      this.gridBatteryKwh = nextBattery;
    }

    this.powerGridSnapshot = {
      context: isShipCtx ? 'ship' : 'base',
      solarKw,
      windKw,
      hydroKw,
      coalKw,
      fissionKw,
      fusionKw,
      totalGenerationKw,
      totalDemandKw: demandKw,
      netKw,
      batteryKwh: Math.round(nextBattery),
      maxBatteryKwh,
      waterSupplyActive,
      waterPumpsCount,
      windTurbinesCount,
      solarPanelsCount,
      coalGensCount,
      fissionReactorsCount,
      fusionReactorsCount,
      coalFuelSec: Math.ceil(this.coalFuelSec),
      uraniumFuelSec: Math.ceil(this.uraniumFuelSec),
      deuteriumWaterSec: Math.ceil(this.deuteriumWaterSec),
      fissionTempC: Math.round(this.fissionTempC),
      fissionWaterCooled,
      coalSteamBoost,
      fusionIgnited,
      windSpeedPct,
      sunEfficiencyPct,
      gridStats: activeGridStats,
    };
  }

  private buildDamageIndicatorsHud(): DamageIndicatorHud[] {
    if (this.phase !== 'playing' || this.damageIndicators.length === 0) return [];
    const activeYaw = this.inShip && !this.pilotingRemoteShipId ? this.shipYaw : this.yaw;
    const fwdX = -Math.sin(activeYaw);
    const fwdZ = -Math.cos(activeYaw);
    const rightX = Math.cos(activeYaw);
    const rightZ = -Math.sin(activeYaw);

    const out: DamageIndicatorHud[] = [];
    for (const ind of this.damageIndicators) {
      if (ind.ttl <= 0) continue;
      let angleDeg: number | null = null;
      if (ind.sourceX !== null && ind.sourceZ !== null) {
        const dx = ind.sourceX - this.playerPos.x;
        const dz = ind.sourceZ - this.playerPos.z;
        if (dx * dx + dz * dz > 0.0001) {
          const dotForward = dx * fwdX + dz * fwdZ;
          const dotRight = dx * rightX + dz * rightZ;
          angleDeg = (Math.atan2(dotRight, dotForward) * 180) / Math.PI;
        }
      }
      const norm = Math.max(0, Math.min(1, ind.ttl / Math.max(0.01, ind.maxTtl)));
      // Fast punch-in, smooth eased fade-out
      const intensity = Math.pow(norm, 0.75);
      out.push({
        id: ind.id,
        kind: ind.kind,
        angleDeg,
        intensity,
        amount: ind.amount,
        sourceLabel: ind.sourceLabel,
      });
    }
    return out;
  }

  private emitHud() {
    const timeOfDay = this.getTimeOfDay();
    const isNight = Math.sin((timeOfDay - 0.25) * Math.PI * 2) < -0.05;
    const hitDef = this.currentTarget ? BLOCK_DEFS[this.currentTarget.blockId] : null;
    const effectiveMiningTier = this.getEffectiveMiningTier();
    const tierCfg = MINING_TIERS[effectiveMiningTier] || MINING_TIERS[0];
    const levelMineMult =
      effectiveMiningTier === 0
        ? 1
        : getLevelBonuses(this.playerLevel).miningSpeedMult *
          this.getActiveSkillBonuses().miningSpeedMult *
          this.getCrossBubbleBonuses().farmToMiningSpeedMult;
    const effectiveHardness =
      hitDef && hitDef.hardness > 0
        ? this.gameMode === 'creative'
          ? 0.06
          : hitDef.hardness / (tierCfg.speedMult * levelMineMult * this.modularDifficulty.miningSpeedMult)
        : 0;

    const pois: PoiStatusInfo[] = getPlanetPoisAround(this.planetId, this.playerPos.x, this.playerPos.z).map((p) => ({
      id: p.id,
      name: p.name,
      subtitle: p.subtitle,
      x: p.x,
      z: p.z,
      accentColor: p.accentColor,
      looted: this.lootedPoiIds.has(p.id),
      distance: Math.round(Math.hypot(p.x - this.playerPos.x, p.z - this.playerPos.z)),
    }));

    if (!this.inShip && !this.inShipInterior && this.phase === 'playing') {
      this.nearbyBuildableShip = this.world.findNearestBuildableShip(
        this.playerPos.x,
        this.playerPos.y,
        this.playerPos.z,
        9.0,
      );
      if (this.nearbyBuildableShip) {
        const scanned = this.world.scanModularShipFromCore(
          this.nearbyBuildableShip.coreX,
          this.nearbyBuildableShip.coreY,
          this.nearbyBuildableShip.coreZ,
        );
        if (scanned) {
          this.nearbyBuildableShip.gridStats = computeGridStats({
            structureClass: shipClassToStructureClass(scanned.shipClass),
            blockCounts: tallyVoxelBlocks(scanned.voxels),
            generatedPowerKw:
              scanned.solarCount * 14 +
              scanned.coalGenCount * 48 +
              scanned.fissionCount * 140 +
              scanned.fusionCount * 350,
            batteryKwh: 20,
            gravityMps2: planetGravityToMps2(PLANETS[this.planetId].gravity, this.playfield === 'orbit'),
            config: {
              cpuEnabled: this.modularDifficulty.cpuEnabled,
              cpuLimitMult: this.modularDifficulty.cpuLimitMult,
              massVolumeEnabled: this.modularDifficulty.massVolumeEnabled,
            },
          });
        }
      }
    } else {
      this.nearbyBuildableShip = null;
    }

    const activeShipGridStats = this.activeShip ? this.getActiveShipGridStats() ?? undefined : undefined;
    const activeShipSummary: ShipSummaryHud | null = this.activeShip
      ? {
          shipClass: this.activeShip.shipClass,
          blockCount: this.activeShip.blocks.length,
          thrusterCount: this.activeShip.thrusterCount,
          jumpDriveCount: this.activeShip.jumpDriveCount,
          cargoPodCount: this.activeShip.cargoPodCount,
          hasO2Gen: this.activeShip.hasO2Gen,
          hasCraftingBench: Boolean(this.activeShip.hasCraftingBench),
          hasHydroponics: Boolean(this.activeShip.hasHydroponics),
          hasDoor: Boolean(this.activeShip.hasDoor),
          reactorCount:
            (this.activeShip.coalGenCount ?? 0) +
            (this.activeShip.fissionCount ?? 0) +
            (this.activeShip.fusionCount ?? 0),
          fusionCount: this.activeShip.fusionCount ?? 0,
          interiorWalkableCount: this.activeShip.interiorWalkableCount ?? 0,
          shipPowerKw:
            activeShipGridStats?.powerCapacityKw ??
            (this.activeShip.solarCount ?? (this.activeShip.hasSolar ? 1 : 0)) * 14 +
              (this.activeShip.coalGenCount ?? 0) * 45 +
              (this.activeShip.fissionCount ?? 0) * 140 +
              (this.activeShip.fusionCount ?? 0) * 350,
          cargoUsed: this.getShipCargoUsed(this.activeShip.cargo),
          cargoCapacity: this.activeShip.cargoCapacity,
          orbitalFuel: Math.round(this.activeShip.orbitalFuel),
          maxOrbitalFuel: this.activeShip.maxOrbitalFuel,
          jumpFuel: this.activeShip.jumpFuel,
          maxJumpFuel: this.activeShip.maxJumpFuel,
          canJumpLocal: this.activeShip.jumpDriveCount > 0,
          canJumpInterstellar:
            this.activeShip.jumpDriveCount > 0 && SHIP_CLASS_SPECS[this.activeShip.shipClass].canJumpInterstellar,
          cargo: { ...this.activeShip.cargo },
          gridStats: activeShipGridStats,
        }
      : null;

    const nowMs = Date.now();
    const tombsHud: TechTombHud[] = this.techTombs
      .filter((t) => t.planetId === this.planetId)
      .map((t) => ({
        id: t.id,
        planetId: t.planetId,
        x: t.x,
        y: t.y,
        z: t.z,
        totalItems:
          Object.values(t.inventory).reduce((s, n) => s + n, 0) +
          t.waterCount +
          t.foodCount +
          t.ammoCount +
          t.energyCellCount +
          t.orbitalFuelCells +
          t.jumpFuelCells +
          t.angelitas,
        angelitas: t.angelitas,
        expiresAt: t.expiresAt,
        remainingMs: t.expiresAt !== null ? Math.max(0, t.expiresAt - nowMs) : null,
        distance: Math.round(Math.hypot(t.x - this.playerPos.x, t.z - this.playerPos.z)),
      }));

    const villages: VillageStatusInfo[] = getPlanetVillagesAround(
      this.planetId,
      this.playerPos.x,
      this.playerPos.z,
      2,
    )
      .map((v) => ({
        id: v.id,
        name: v.name,
        subtitle: v.subtitle,
        x: v.x,
        z: v.z,
        distance: Math.round(Math.hypot(v.x - this.playerPos.x, v.z - this.playerPos.z)),
        isStarter: v.isStarter,
      }))
      .sort((a, b) => a.distance - b.distance);

    const nearestVillage = villages[0] || {
      x: PLANET_VILLAGES[this.planetId].x,
      z: PLANET_VILLAGES[this.planetId].z,
    };
    const isOrbit = this.playfield === 'orbit';
    const nearHubO2 = isOrbit
      ? Boolean(this.orbitalStation && this.playerPos.distanceTo(this.orbitalStation.dockPos) <= 28)
      : this.isInsideAnyVillageSafeZone(16);

    const targetInteractable:
      | 'crafting_bench'
      | 'storage_crate'
      | 'power_block'
      | 'shipping_bin'
      | 'artisan_keg'
      | 'clone_chamber'
      | null =
      !isOrbit && !this.inShip && !this.inShipInterior && this.currentTarget?.blockId === BlockId.CRAFTING_BENCH
        ? 'crafting_bench'
        : !isOrbit && !this.inShip && !this.inShipInterior && this.currentTarget?.blockId === BlockId.STORAGE_CRATE
          ? 'storage_crate'
          : !isOrbit && !this.inShip && !this.inShipInterior && this.currentTarget?.blockId === BlockId.SHIPPING_BIN
            ? 'shipping_bin'
            : !isOrbit && !this.inShip && !this.inShipInterior && this.currentTarget?.blockId === BlockId.ARTISAN_KEG
              ? 'artisan_keg'
              : !isOrbit && !this.inShip && !this.inShipInterior && this.currentTarget?.blockId === BlockId.CLONE_CHAMBER
                ? 'clone_chamber'
                : !isOrbit && !this.inShip && !this.inShipInterior && this.currentTarget && this.isPowerBlock(this.currentTarget.blockId)
                  ? 'power_block'
                  : null;

    let targetCloneChamberStatus: {
      state: CloneChamberVisualState;
      label: string;
      isHome: boolean;
    } | null = null;
    if (targetInteractable === 'clone_chamber' && this.currentTarget) {
      const cid = `ba:${this.planetId}:${this.currentTarget.x},${this.currentTarget.y},${this.currentTarget.z}`;
      const rec = this.collectCloneChamberRecords().find((r) => r.chamberId === cid);
      const isHome = this.homeSpawnBinding?.chamberId === cid;
      if (rec) {
        const v = this.respawnManager.validateChamberForPlayer(
          rec,
          {
            playerId: this.coop.getSelfId() || 'local_player',
            factionId: 'player_squad',
            currentPlanetId: this.planetId,
            currentPlayfield: this.playfield,
          },
          Date.now(),
          isHome,
          { difficulty: this.difficulty, isCreative: this.gameMode === 'creative' },
        );
        targetCloneChamberStatus = {
          state: v.state,
          isHome,
          label:
            v.state === 'bound_ready'
              ? 'Vinculada (Home Spawn Ativo)'
              : v.state === 'ready'
                ? 'Energizada · Pressione E p/ Vincular'
                : v.reason || 'Offline',
        };
      }
    }

    const openStorageRaw = this.openStorageKey ? this.storages.get(this.openStorageKey) || null : null;
    const openStorage: StorageContainerData | null = openStorageRaw
      ? {
          ...openStorageRaw,
          slots: cloneSlots(openStorageRaw.slots),
        }
      : null;

    let storageCountOnPlanet = 0;
    for (const st of this.storages.values()) {
      if (st.planetId === this.planetId) storageCountOnPlanet++;
    }

    const canExitAtmosphere = Boolean(
      !isOrbit &&
        this.inShip &&
        this.activeShip &&
        SHIP_CLASS_SPECS[this.activeShip.shipClass].canExitAtmosphere &&
        this.shipPos.y >= 46,
    );
    const canReenterPlanet = isOrbit;

    const refOrbitPos = this.inShip ? this.shipPos : this.playerPos;
    const orbitalSites: OrbitalSiteStatusInfo[] = getPlanetOrbitalSites(this.planetId)
      .map((s) => ({
        id: s.id,
        kind: s.kind,
        name: s.name,
        subtitle: s.subtitle,
        x: s.x,
        y: s.y,
        z: s.z,
        accentColor: s.accentColor,
        explored: this.exploredOrbitalSiteIds.has(s.id),
        distance: Math.round(Math.hypot(s.x - refOrbitPos.x, s.y - refOrbitPos.y, s.z - refOrbitPos.z)),
        guarded: s.guardians.length > 0,
        guardiansAlive: this.exploredOrbitalSiteIds.has(s.id)
          ? 0
          : this.spawnedOrbitalSiteGuards.has(s.id)
            ? this.drones.filter((d) => d.orbitalSiteId === s.id).length
            : s.guardians.length,
      }))
      .sort((a, b) => a.distance - b.distance);

    const orbitalWaypoints: HudSnapshot['orbitalWaypoints'] = [];
    if (isOrbit) {
      orbitalWaypoints.push({
        label: ORBITAL_STATION_POS.name,
        x: ORBITAL_STATION_POS.x,
        y: ORBITAL_STATION_POS.y,
        z: ORBITAL_STATION_POS.z,
        color: '#22d3ee',
        distance: Math.round(
          Math.hypot(
            ORBITAL_STATION_POS.x - refOrbitPos.x,
            ORBITAL_STATION_POS.y - refOrbitPos.y,
            ORBITAL_STATION_POS.z - refOrbitPos.z,
          ),
        ),
        kind: 'station',
      });
      for (const site of orbitalSites) {
        orbitalWaypoints.push({
          label: site.name.split('·')[0].trim(),
          x: site.x,
          y: site.y,
          z: site.z,
          color: site.explored ? '#64748b' : site.accentColor,
          distance: site.distance,
          kind: 'orbital_site',
          explored: site.explored,
        });
      }
      if (this.orbitalSpace) {
        for (const ast of this.orbitalSpace.asteroids) {
          if (ast.depleted) continue;
          orbitalWaypoints.push({
            label: ast.oreName,
            x: Math.round(ast.pos.x),
            y: Math.round(ast.pos.y),
            z: Math.round(ast.pos.z),
            color: ast.accentColor,
            distance: Math.round(ast.pos.distanceTo(refOrbitPos)),
            kind: 'asteroid',
          });
        }
      }
      orbitalWaypoints.push({
        label: `Reentrada: ${PLANETS[this.planetId].name}`,
        x: 0,
        y: -40,
        z: 0,
        color: '#34d399',
        distance: Math.max(0, Math.round(refOrbitPos.y + 40)),
        kind: 'planet',
      });
    }

    let targetedEnemy: HudSnapshot['targetedEnemy'] = null;
    if (this.drones.length > 0) {
      this.camera.getWorldDirection(_vec3A);
      let bestScore = Infinity;
      for (const d of this.drones) {
        const dist = d.group.position.distanceTo(this.playerPos);
        if (dist > 44) continue;
        _vec3B.copy(d.group.position).sub(this.camera.position).normalize();
        const dot = _vec3B.dot(_vec3A);
        if (dot > 0.86 || d.provoked) {
          const score = (d.provoked ? 0 : 12) + dist - dot * 10;
          if (score < bestScore) {
            bestScore = score;
            const fDef = ALL_FACTIONS[d.factionId];
            targetedEnemy = {
              name: d.displayName,
              factionId: d.factionId,
              factionName: fDef.shortName,
              factionColor: fDef.color,
              hp: Math.max(0, Math.ceil(d.hp)),
              maxHp: d.maxHp,
              provoked: d.provoked,
            };
          }
        }
      }
    }

    const dungeons: DungeonStatusInfo[] = getPlanetDungeonsAround(
      this.planetId,
      this.playerPos.x,
      this.playerPos.z,
      2,
    )
      .map((d) => ({
        id: d.id,
        name: d.name,
        subtitle: d.subtitle,
        tier: d.tier,
        x: d.x,
        z: d.z + 14,
        accentColor: d.accentColor,
        cleared: this.clearedDungeonIds.has(d.id),
        distance: Math.round(Math.hypot(d.x - this.playerPos.x, d.z + 14 - this.playerPos.z)),
      }))
      .sort((a, b) => a.distance - b.distance);

    let activeDungeon: ActiveDungeonHud | null = null;
    if (this.activeDungeonId) {
      const vis = this.dungeonVisuals.find((v) => v.id === this.activeDungeonId);
      if (vis) {
        const cleared = this.clearedDungeonIds.has(vis.id);
        const alive = this.drones.filter((d) => d.dungeonId === vis.id).length;
        const vaultUnlocked = !cleared && this.spawnedDungeonGuards.has(vis.id) && alive === 0;
        activeDungeon = {
          id: vis.id,
          name: vis.def.name,
          tier: vis.def.tier,
          guardiansAlive: cleared ? 0 : this.spawnedDungeonGuards.has(vis.id) ? alive : vis.def.guardians.length,
          guardiansTotal: vis.def.guardians.length,
          cleared,
          vaultUnlocked,
        };
      }
    }

    const nearBaseO2Flag =
      this.inShip ||
      this.inShipInterior ||
      nearHubO2 ||
      (!isOrbit && this.isNearCrashPodO2()) ||
      Boolean(this.activeShip?.hasO2Gen && this.isNearAnyShip()) ||
      (!isOrbit && this.world.isNearBlockSet(this.world.o2Generators, this.playerPos.x, this.playerPos.y, this.playerPos.z, 10));
    const nearHydroFlag =
      Boolean((this.inShipInterior || this.inShip) && this.activeShip?.hasHydroponics) ||
      (!isOrbit &&
        this.world.isNearBlockSet(this.world.hydroponics, this.playerPos.x, this.playerPos.y, this.playerPos.z, 9));
    const maxO2Val = this.getMaxOxygen();
    const o2Pct = (this.oxygen / Math.max(1, maxO2Val)) * 100;
    const isCreative = this.gameMode === 'creative';
    const vitalAlerts: HudSnapshot['vitalAlerts'] = {
      oxygen:
        isCreative || nearBaseO2Flag || this.modularDifficulty.o2DrainMult <= 0
          ? 'ok'
          : o2Pct <= 12
            ? 'critical'
            : o2Pct <= 25
              ? 'low'
              : 'ok',
      thirst:
        isCreative || nearHydroFlag || this.modularDifficulty.thirstDrainMult <= 0
          ? 'ok'
          : this.thirst <= 10
            ? 'critical'
            : this.thirst <= 25
              ? 'low'
              : 'ok',
      hunger:
        isCreative || nearHydroFlag || this.modularDifficulty.hungerDrainMult <= 0
          ? 'ok'
          : this.hunger <= 10
            ? 'critical'
            : this.hunger <= 25
              ? 'low'
              : 'ok',
    };

    const currentSysCfg = this.getCurrentStarSystemConfig();

    this.callbacks.onHudUpdate({
      activeSaveName: this.activeSaveName,
      gameMode: this.gameMode,
      difficulty: this.difficulty,
      modularDifficulty: { ...this.modularDifficulty },
      dayCycleMinutes: this.dayCycleMinutes,
      creativeFly: this.creativeFly,
      customBlueprints: this.customBlueprints,
      playerLevel: this.playerLevel,
      playerXp: this.playerXp,
      xpToNextLevel: xpRequiredForLevel(this.playerLevel),
      skillPointsAvailable: getAvailableSkillPoints(this.playerLevel, Array.from(this.unlockedSkills)),
      unlockedSkills: Array.from(this.unlockedSkills),
      unlockedTechs: Array.from(this.unlockedTechs),
      lastDeathLevelLoss: this.lastDeathLevelLoss,
      angelitas: this.angelitas,
      credits: this.credits,
      factionStandings: { ...this.factionStandings },
      activeMissions: this.activeMissions.map((m) => ({ ...m })),
      completedMissionsCount: this.completedMissionsCount,
      tradeCargo: { ...this.tradeCargo },
      currentSystemId: currentSysCfg.id,
      maxHealth: this.getMaxHealth(),
      health: Math.round(this.health),
      oxygen: Math.round(this.oxygen),
      maxOxygen: maxO2Val,
      o2TankTier: this.o2TankTier,
      thirst: Math.round(this.thirst),
      hunger: Math.round(this.hunger),
      energy: Math.round(this.energy),
      waterCount: this.waterCount,
      foodCount: this.foodCount,
      o2TankCount: this.o2TankCount,
      plantedCropCount: Array.from(this.plantedCrops.values()).filter((c) => c.planetId === this.planetId).length,
      matureCropCount: Array.from(this.plantedCrops.values()).filter(
        (c) => c.planetId === this.planetId && c.progress >= 1,
      ).length,
      targetedCrop: this.targetedCrop,
      farm: this.buildFarmHudSnapshot(),
      activeTool: this.activeTool,
      holdingMultitool: this.isHoldingMultitool(),
      miningTier: this.miningTier,
      miningCharge: Math.round(this.miningCharge),
      energyCellCount: this.energyCellCount,
      weaponTier: this.weaponTier,
      ammoCount: this.ammoCount,
      weaponsArsenal: this.weaponsArsenal.map((w) => ({ ...w })),
      equippedWeaponId: this.getSelectedHotbarWeapon()?.id ?? this.equippedWeaponId,
      armorLoadout: {
        helmet: this.armorLoadout.helmet ? { ...this.armorLoadout.helmet } : null,
        chest: this.armorLoadout.chest ? { ...this.armorLoadout.chest } : null,
        legs: this.armorLoadout.legs ? { ...this.armorLoadout.legs } : null,
        boots: this.armorLoadout.boots ? { ...this.armorLoadout.boots } : null,
      },
      armorBonuses: this.getArmorBonuses(),
      breathableAtmosphere: !isOrbit && Boolean(PLANETS[this.planetId]?.breathableAtmosphere),
      climateLabel: isOrbit
        ? 'Vácuo Orbital · -270°C'
        : PLANETS[this.planetId]?.climateLabel ?? PLANETS[this.planetId]?.atmosphere ?? 'Padrão',
      playfield: this.playfield,
      canExitAtmosphere,
      canReenterPlanet,
      orbitalTransitionText: this.orbitalTransitionText,
      orbitalWaypoints,
      targetedEnemy,
      wantedLevel: this.wantedLevel,
      wantedState: this.wantedState,
      wantedFactionId: this.wantedFactionId,
      wantedTimer: Math.ceil(this.wantedTimer),
      wantedMaxTimer: this.wantedMaxTimer,
      wantedHostilesRemaining: this.drones.filter((d) => d.provoked && !d.dungeonId && !d.orbitalSiteId).length,
      orbitalFuelCells: this.orbitalFuelCells,
      jumpFuelCells: this.jumpFuelCells,
      hasBuiltShip: Boolean(this.activeShip),
      activeShip: activeShipSummary,
      nearbyBuildableShip: this.nearbyBuildableShip,
      inOrbit: isOrbit,
      shipCoords: this.activeShip ? [Math.round(this.shipPos.x), Math.round(this.shipPos.z)] : null,
      missionObjective: this.getMissionObjective(),
      introCaption: this.introCaption,
      nearLootPoi: this.nearLootPoi,
      nearDungeonVault: this.nearDungeonVault,
      nearOrbitalSite: this.nearOrbitalSite,
      activeDungeon,
      dungeons,
      villages,
      orbitalSites,
      nearTomb: this.nearTomb,
      tombs: tombsHud,
      nearVendor: this.nearVendor,
      nearLevelBench: this.nearLevelBench,
      nearCraftingBench: this.isNearCraftingBench(),
      targetInteractable,
      targetCloneChamberStatus,
      homeSpawnBinding: this.homeSpawnBinding,
      respawnOptions:
        this.phase === 'gameover'
          ? this.cachedRespawnSnapshot ?? this.evaluateCurrentRespawnOptions()
          : undefined,
      openStorage,
      storageCountOnPlanet,
      villageCoords: [nearestVillage.x, nearestVillage.z],
      orbitalStationCoords: [ORBITAL_STATION_POS.x, ORBITAL_STATION_POS.y, ORBITAL_STATION_POS.z],
      pois,
      markers: this.markers.filter((m) => m.planetId === this.planetId),
      trackedMarkerId: this.trackedMarkerId,
      jetpackActive: this.jetpackActive,
      jetpackMaxDurationSec: this.getMaxJetpackDurationSec(),
      jetpackRemainingSec: Number(((this.energy / 100) * this.getMaxJetpackDurationSec()).toFixed(1)),
      spaceBoosterActive: !this.inShip && !this.inShipInterior && this.spaceBoosterActive,
      inShip: this.inShip,
      inShipInterior: this.inShipInterior,
      shipInteriorPrompt: this.inShipInterior ? this.shipInteriorPrompt : null,
      boardedShip: this.getBoardedShipHud(),
      nearRemoteShipName: this.findNearestRemoteShip()?.info.ownerName ?? null,
      nearShip: this.isNearAnyShip(),
      nearBaseO2: nearBaseO2Flag,
      nearHydroponics: nearHydroFlag,
      nearSolar:
        !isOrbit &&
        !isNight &&
        this.world.isNearBlockSet(this.world.solarPanels, this.playerPos.x, this.playerPos.y, this.playerPos.z, 10.5),
      powerGrid: { ...this.powerGridSnapshot },
      galaxySeed: this.galaxySeed,
      planetId: this.planetId,
      currentBiomeName: isOrbit
        ? 'Espaço Orbital'
        : this.world.getBiomeAt(this.playerPos.x, this.playerPos.z).name,
      currentBiomeColor: isOrbit
        ? '#38bdf8'
        : this.world.getBiomeAt(this.playerPos.x, this.playerPos.z).accentColor,
      isUnderground:
        !isOrbit &&
        !this.inShip &&
        this.world.isPointUnderground(this.playerPos.x, this.playerPos.y, this.playerPos.z),
      inWater: this.inWater,
      isUnderwater: this.isUnderwater,
      canCollectWater: this.canCollectWater,
      timeOfDay,
      isNight: isOrbit ? false : isNight,
      altitude: isOrbit ? Math.round(120 + this.playerPos.y) : Math.max(0, Math.round(this.playerPos.y - 11)),
      coords: [Math.round(this.playerPos.x), Math.round(this.playerPos.y), Math.round(this.playerPos.z)],
      yaw: this.yaw,
      shipPitchDeg: Math.round(
        THREE.MathUtils.radToDeg(this.pilotingRemoteShipId ? this.remoteShipPitch : this.shipPitch),
      ),
      shipRollDeg: Math.round(
        THREE.MathUtils.radToDeg(this.pilotingRemoteShipId ? this.remoteShipRoll : this.shipRoll),
      ),
      shipSpeed: Math.round(
        (this.pilotingRemoteShipId ? this.remoteShipVel : this.shipVel).length(),
      ),
      invertShipPitchY: this.invertShipPitchY,
      gamepadConnected: this.gamepad.state.connected,
      gamepadName: this.gamepad.state.name,
      selectedSlot: this.selectedSlot,
      hotbar: [...this.hotbar],
      inventorySlots: cloneSlots(this.slots),
      inventory: { ...this.inventory },
      targetBlockName: hitDef ? hitDef.name : null,
      targetRequiredTier: hitDef ? hitDef.minMiningTier : 1,
      miningProgress: effectiveHardness > 0 ? Math.min(1, this.miningElapsed / effectiveHardness) : 0,
      pointerLocked: this.pointerLocked,
      fps: this.currentFps,
      dronesNearby: this.drones.length,
      inDangerMusic: this.combatDangerTimer > 0 && this.phase === 'playing',
      damageFlash: this.phase === 'playing' ? Math.min(1, Math.max(0, this.damageFlash)) : 0,
      damageIndicators: this.buildDamageIndicatorsHud(),
      statusBanner: this.statusBanner,
      lastAutoSaveAt: this.lastAutoSaveAt,
      vitalAlerts,
      ecosystem: buildEcosystemSnapshot(this.getEcosystemEvalInput()),
      tutorials: this.getTutorialSnapshot(),
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.fpsFrames++;
    this.fpsAcc += rawDt;
    if (this.fpsAcc >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAcc);
      this.fpsFrames = 0;
      this.fpsAcc = 0;
    }

    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer -= dt;
      if (this.statusBannerTimer <= 0) this.statusBanner = null;
    }
    if (this.orbitalTransitionTimer > 0) {
      this.orbitalTransitionTimer -= dt;
      if (this.orbitalTransitionTimer <= 0) this.orbitalTransitionText = null;
    }

    if (this.laserTimer > 0) {
      this.laserTimer -= dt;
      if (this.laserTimer <= 0) this.laserLine.visible = false;
    }
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 0.45);
    }

    // Animate flowing water surface ripples
    this.atlas.waterTexture.offset.x = (this.atlas.waterTexture.offset.x + dt * 0.055) % 1;
    this.atlas.waterTexture.offset.y = (this.atlas.waterTexture.offset.y + dt * 0.032) % 1;

    const timeOfDay = this.getTimeOfDay();
    const isNight = this.updateDayNightCycle(timeOfDay);
    this.sky.updateBlackHole(dt);

    // Subtle rising sparks/smoke from crashed wreckage on Kepler (planet surface only)
    if (this.playfield === 'planet' && this.wreckage.group.visible && this.planetId === 'kepler') {
      this.wreckSmokeAcc += dt;
      if (this.wreckSmokeAcc >= 0.35) {
        this.wreckSmokeAcc = 0;
        this.particles.burst(
          this.wreckPos.x - 0.6,
          this.wreckPos.y + 1.1,
          this.wreckPos.z + 1.3,
          Math.random() < 0.35 ? '#f97316' : '#64748b',
          1,
        );
      }
    }

    this.updateGamepadInput(dt);

    if (this.phase === 'title') {
      this.titleAngle += dt * 0.14;
      const rad = 16.5;
      this.camera.position.set(
        4.5 + Math.cos(this.titleAngle) * rad,
        19.5 + Math.sin(this.titleAngle * 0.6) * 2.2,
        4.5 + Math.sin(this.titleAngle) * rad,
      );
      this.camera.lookAt(4.5, 13.0, 4.5);
    } else if (this.phase === 'intro') {
      this.updateCrashIntro(dt);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        // Update shared remote ships first so crew walking inside move cleanly with the latest ship transform!
        this.updateRemoteShips(dt);
        if (this.inShip) {
          this.updateSpaceshipPhysics(dt);
        } else if (this.inShipInterior) {
          this.updateShipInteriorPhysics(dt);
        } else {
          this.updatePlayerPhysics(dt);
        }
        this.updatePowerAndWaterGrid(dt, timeOfDay, isNight);
        this.updateMiningAndTarget(dt);
        this.updateProjectilesAndTools(dt);
        this.updateSurvivalAndDrones(dt, isNight);
        this.updateCrops(dt, isNight);
        this.updateWorldHubsAndTombs(dt);
      }

      if (this.playfield === 'planet') {
        this.world.stepWaterSimulation(dt);
        this.syncRegionalPois();
        this.syncDynamicWorldStructures();
        this.world.updateAround(
          this.playerPos.x,
          this.playerPos.z,
          QUALITY_SETTINGS[this.quality].renderRadius,
          this.inShip || this.creativeFly ? 4 : 2,
        );
      }

      if (this.isOnlineRoom && this.connected) {
        let aboardShipId: string | null = null;
        let slx = 0;
        let sly = 1.05;
        let slz = 0;
        let slyaw = 0;
        if (this.inShipInterior) {
          const ctx = this.getInteriorShipContext();
          if (ctx) {
            aboardShipId = ctx.shipId;
            slx = this.shipLocalPos.x;
            sly = this.shipLocalPos.y;
            slz = this.shipLocalPos.z;
            slyaw = this.yaw - ctx.yaw;
          }
        } else if (this.inShip) {
          aboardShipId = this.pilotingRemoteShipId ?? this.getOwnSharedShipId();
          slx = 0;
          sly = 1.15;
          slz = -0.6;
          slyaw = 0;
        }
        this.coop.sendMove(
          this.playerPos.x,
          this.playerPos.y,
          this.playerPos.z,
          this.yaw,
          this.pitch,
          this.jetpackActive,
          this.inShip,
          this.hotbar[this.selectedSlot],
          this.playfield,
          aboardShipId,
          slx,
          sly,
          slz,
          slyaw,
        );
      }

      if (this.modularShipMesh && !this.inShip && !(this.ownShipPilotId && this.ownShipPilotId !== this.coop.getSelfId())) {
        for (const g of this.modularShipMesh.thrusterGlows) {
          g.visible = false;
        }
        for (const r of this.modularShipMesh.jumpRings) {
          r.rotation.y += dt * 0.7;
        }
        for (const c of this.modularShipMesh.reactorCores) {
          c.rotation.y += dt * 1.4;
          c.rotation.x += dt * 0.7;
        }
      }

      this.localSaveTimer += dt;
      if (this.localSaveTimer > 12) {
        this.localSaveTimer = 0;
        this.saveFullAutoSave(true);
      }
    }

    this.updateRemoteAstronauts(dt);
    this.particles.update(dt, this.playfield === 'orbit' ? 0 : PLANETS[this.planetId].gravity);

    // Adaptive Star Wars-inspired symphonic music controller
    if (this.phase === 'playing') {
      if (this.wantedLevel > 0 && (this.wantedState === 'engaging' || this.wantedState === 'reinforcing')) {
        this.combatDangerTimer = Math.max(this.combatDangerTimer, 5.0);
      } else if (this.combatDangerTimer > 0) {
        this.combatDangerTimer = Math.max(0, this.combatDangerTimer - dt);
      }
    } else if (this.phase !== 'paused') {
      this.combatDangerTimer = 0;
    }

    const desiredMusicMood =
      this.phase === 'title' || this.phase === 'intro'
        ? 'title'
        : this.phase === 'gameover'
          ? 'silent'
          : this.combatDangerTimer > 0
            ? 'danger'
            : this.playfield === 'orbit'
              ? 'orbit'
              : 'explore';
    this.audio.updateMusicState(desiredMusicMood, this.phase === 'paused');

    if (this.phase === 'playing') {
      if (this.damageFlash > 0) {
        this.damageFlash = Math.max(0, this.damageFlash - dt * 1.9);
      }
      if (this.damageIndicators.length > 0) {
        for (let i = this.damageIndicators.length - 1; i >= 0; i--) {
          this.damageIndicators[i].ttl -= dt;
          if (this.damageIndicators[i].ttl <= 0) {
            this.damageIndicators.splice(i, 1);
          }
        }
      }
    } else if (this.phase !== 'paused') {
      this.damageFlash = 0;
      this.damageIndicators = [];
    }

    const hudInterval = this.damageIndicators.length > 0 || this.damageFlash > 0 ? 0.033 : 0.085;
    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= hudInterval) {
      this.hudEmitAcc = 0;
      this.emitHud();
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    this.clearPendingSlotPersist();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.saveFullAutoSave(true);
    this.unbindEvents();
    this.exitPointerLock();
    this.coop.disconnect();
    this.clearRemoteShips();
    this.audio.dispose();
    if (this.modularShipMesh) {
      this.scene.remove(this.modularShipMesh.group);
      this.modularShipMesh.dispose();
      this.modularShipMesh = null;
    }
    for (const hub of this.villageHubs.values()) {
      this.scene.remove(hub.group);
      hub.dispose();
    }
    this.villageHubs.clear();
    if (this.orbitalStation) {
      this.scene.remove(this.orbitalStation.group);
      this.orbitalStation.dispose();
      this.orbitalStation = null;
    }
    if (this.orbitalSpace) {
      this.scene.remove(this.orbitalSpace.group);
      this.orbitalSpace.dispose();
      this.orbitalSpace = null;
    }
    for (const site of this.orbitalSiteVisuals) {
      this.scene.remove(site.group);
      site.dispose();
    }
    this.orbitalSiteVisuals = [];
    for (const ent of this.tombEntities.values()) {
      this.scene.remove(ent.group);
      ent.dispose();
    }
    this.tombEntities.clear();
    for (const dVis of this.dungeonVisuals) {
      this.scene.remove(dVis.group);
      dVis.dispose();
    }
    this.dungeonVisuals = [];
    for (const prop of this.windTurbineProps.values()) {
      this.scene.remove(prop.root);
      prop.dispose();
    }
    this.windTurbineProps.clear();
    this.world.dispose();
    this.sky.dispose();
    this.particles.dispose();
    this.atlas.dispose();
    this.highlightBox.geometry.dispose();
    (this.highlightBox.material as THREE.Material).dispose();
    this.laserLine.geometry.dispose();
    (this.laserLine.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
