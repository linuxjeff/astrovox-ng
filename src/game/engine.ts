import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SpaceAudio } from './audio';
import {
  AstronautEntity,
  CelestialSky,
  createAstronautModel,
  createCelestialSky,
  createDroneModel,
  createDungeonVisualModel,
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
  createWreckageModel,
  DungeonVisualEntity,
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
  VillageHubEntity,
  WreckageEntity,
} from './entities';
import { CoopClient } from './network';
import { createVoxelAtlas, VoxelAtlasResources } from './textures';
import {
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
  AutoSaveSummary,
  BLOCK_DEFS,
  BlockId,
  BlockIdValue,
  blockToItemId,
  BLUEPRINTS,
  ChatMessage,
  CustomBlueprint,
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
  itemIdToBlock,
  itemIdToSpecial,
  MapMarker,
  MarkerIconType,
  MaybeInventorySlot,
  MINING_TIERS,
  ModularDifficultyConfig,
  ModularShipData,
  NearbyBuildableShip,
  normalizeModularDifficulty,
  O2_TANK_TIERS,
  ORBITAL_STATION_POS,
  OrbitalSiteStatusInfo,
  PLANET_ORDER,
  PLANET_VILLAGES,
  PLANETS,
  PlanetId,
  PlayfieldType,
  PoiStatusInfo,
  PRODUCIBLE_BLOCK_IDS,
  QUALITY_SETTINGS,
  QualityPreset,
  RAW_SELL_PRICES,
  RECIPES,
  RemotePlayerInfo,
  SHIP_CLASS_SPECS,
  SHIP_PART_BLOCKS,
  ShipSummaryHud,
  SHOP_OFFERS,
  SKILL_TREE,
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
  xpRequiredForLevel,
} from './types';
import { VoxelHit, VoxelWorld } from './world';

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
const ORBIT_ALTITUDE_Y = 54;
const ORBIT_EXIT_ALTITUDE_Y = 78;

interface AutoSavePayload {
  version: number;
  savedAt: number;
  playerName: string;
  roomCode: string;
  isOnlineRoom: boolean;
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
}

export function getAutoSaveSummary(): AutoSaveSummary | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AutoSavePayload>;
    if (
      !parsed ||
      typeof parsed.savedAt !== 'number' ||
      !parsed.planetId ||
      !PLANET_ORDER.includes(parsed.planetId)
    ) {
      return null;
    }
    const diffLevel: DifficultyLevel =
      parsed.difficulty === 'light' ||
      parsed.difficulty === 'hard' ||
      parsed.difficulty === 'custom'
        ? parsed.difficulty
        : 'balanced';
    const modularDifficulty = normalizeModularDifficulty(parsed.modularDifficulty, diffLevel);
    return {
      savedAt: parsed.savedAt,
      planetId: parsed.planetId,
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName : 'Explorador',
      gameMode: parsed.gameMode === 'creative' ? 'creative' : 'survival',
      difficulty: detectDifficultyPreset(modularDifficulty),
      modularDifficulty,
      playerLevel: typeof parsed.playerLevel === 'number' && parsed.playerLevel >= 1 ? parsed.playerLevel : 1,
      credits: typeof parsed.credits === 'number' && parsed.credits >= 0 ? parsed.credits : 50,
    };
  } catch {
    return null;
  }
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
  // No Man's Sky-style Zirax Wanted Level (0..5)
  private wantedLevel = 0;
  private wantedState: WantedState = 'clear';
  private wantedTimer = 0;
  private wantedMaxTimer = 22;
  private wantedReinforceTimer = 0;
  private wantedContactTimer = 0;
  private wantedSuppressedTimer = 0;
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
  private shipVel = new THREE.Vector3();
  private inShip = false;
  private fuelWarningCooldown = 0;

  // Survival vitals & starter emergency kit (zero building/ship blocks!)
  private health = 100;
  private o2TankTier = 1; // Tanque de O2 Pequeno (60 max)
  private oxygen = 60;
  private thirst = 100;
  private hunger = 100;
  private energy = 100;
  private waterCount = 2; // Garrafas de água
  private foodCount = 2; // Rações iniciais

  // Dual ship fuel cells carried by the player (starts at 0 — craft or loot!)
  private orbitalFuelCells = 0;
  private jumpFuelCells = 0;

  // Extraction Tool & Level 1 Firearm state
  private activeTool: ActiveToolMode = 'miner';
  private miningTier = 1; // Extrator Nv. 1
  private miningCharge = 100; // Célula ativa (%)
  private energyCellCount = 1; // Célula de energia reserva
  private weaponTier = 1; // Pistola de Plasma Nv. 1
  private ammoCount = 24; // Munição inicial
  private fireCooldown = 0;
  private weaponRecoil = 0;
  private muzzleFlashTimer = 0;
  private projectiles: PlasmaBoltEntity[] = [];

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
    );
    this.scene.add(this.sky.group);

    this.world = new VoxelWorld(
      this.planetId,
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      !this.isSoftwareGl && QUALITY_SETTINGS[this.quality].shadows,
    );
    this.loadLocalPlanetEdits(this.planetId);
    this.world.buildInitialChunks(0, 0, QUALITY_SETTINGS[this.quality].renderRadius);
    this.scene.add(this.world.group);

    // Load saved settings, progression, markers, tombs & custom Blueprints
    this.loadSettingsPersistence();
    this.loadProgressionPersistence();
    this.loadExplorationPersistence();
    this.loadCustomBlueprints();
    this.loadTombsPersistence();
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

    // Restore saved player-built modular ship if one exists from a previous session
    this.loadSavedModularShip();
    this.loadStoragesPersistence();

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
        for (const p of data.players) {
          if (p.id !== data.selfId) {
            this.upsertRemotePlayer(p);
          }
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
            mesh.group.visible = p.planetId === this.planetId;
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

  public setMuted(muted: boolean) {
    this.audio.setMuted(muted);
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
      this.modularDifficulty = { ...DIFFICULTY_PRESETS[difficulty] };
    }
    this.difficulty = detectDifficultyPreset(this.modularDifficulty);
    if (!this.modularDifficulty.wantedEnabled && this.wantedLevel > 0) {
      this.resetWantedLevel();
    }
    this.saveSettingsPersistence();
    this.emitHud();
  }

  public setModularDifficulty(config: Partial<ModularDifficultyConfig>) {
    this.modularDifficulty = normalizeModularDifficulty(
      { ...this.modularDifficulty, ...config },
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

  /** Start expedition in Survival (with crash-landing cutscene) or Creative Blueprint Mode */
  public startGame(options: {
    playerName: string;
    roomCode: string;
    online: boolean;
    gameMode?: GameMode;
    difficulty?: DifficultyLevel;
    modularDifficulty?: Partial<ModularDifficultyConfig>;
    dayCycleMinutes?: number;
  }) {
    this.audio.unlock();
    this.playerName = options.playerName.trim() || 'Explorador';
    this.roomCode = options.roomCode.trim().toUpperCase() || 'ALPHA-01';
    this.isOnlineRoom = options.online;
    this.gameMode = options.gameMode ?? 'survival';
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
      // Start fresh expedition in morning daylight (~08:10)
      this.worldEpochMs = Date.now() + this.serverOffsetMs;
    }
    this.saveSettingsPersistence();
    this.inShip = false;
    this.playfield = 'planet';
    this.wantedSuppressedTimer = 0;
    this.resetWantedLevel();
    this.applyPlayfieldVisibility();

    if (this.isOnlineRoom) {
      this.coop.connect(this.roomCode, this.playerName, this.planetId);
    } else {
      this.coop.disconnect();
      this.clearRemotePlayers();
      this.connected = false;
      this.emitNetworkUpdate();
    }

    this.openStorageKey = null;

    if (this.gameMode === 'creative') {
      // Creative Blueprint Studio Mode: instant start, free flight, unlimited blocks & tools
      this.creativeFly = true;
      this.health = this.getMaxHealth();
      this.o2TankTier = 3;
      this.oxygen = this.getMaxOxygen();
      this.thirst = 100;
      this.hunger = 100;
      this.energy = 100;
      this.miningTier = 4;
      this.miningCharge = 100;
      this.weaponTier = 2;
      this.slots = createEmptySlots(INVENTORY_SIZE);
      for (let i = 0; i < CREATIVE_HOTBAR.length; i++) {
        this.slots[i] = { itemId: blockToItemId(CREATIVE_HOTBAR[i]), count: 64 };
      }
      this.slots[9] = { itemId: specialToItemId('water'), count: 64 };
      this.slots[10] = { itemId: specialToItemId('food'), count: 64 };
      this.slots[11] = { itemId: specialToItemId('energy_cell'), count: 64 };
      this.slots[12] = { itemId: specialToItemId('ammo'), count: 64 };
      this.slots[13] = { itemId: specialToItemId('orbital_fuel'), count: 64 };
      this.slots[14] = { itemId: specialToItemId('jump_fuel'), count: 64 };
      this.slots[15] = { itemId: specialToItemId('angelita'), count: 16 };
      this.syncDerivedCountsFromSlots();
      this.selectedSlot = 0;
      this.finishCrashIntro(true);
      return;
    }

    // Survival Mode: clean zero-start survival kit in Minecraft-style hotbar & crash-landing intro!
    this.creativeFly = false;
    this.health = this.getMaxHealth();
    this.o2TankTier = 1;
    this.oxygen = this.getMaxOxygen();
    this.thirst = 100;
    this.hunger = 100;
    this.energy = 100;
    this.miningTier = 1;
    this.miningCharge = 100;
    this.weaponTier = 1;
    this.slots = createEmptySlots(INVENTORY_SIZE);
    this.slots[0] = { itemId: specialToItemId('water'), count: 2 };
    this.slots[1] = { itemId: specialToItemId('food'), count: 2 };
    this.slots[2] = { itemId: specialToItemId('energy_cell'), count: 1 };
    this.slots[3] = { itemId: specialToItemId('ammo'), count: 24 };
    this.slots[4] = { itemId: specialToItemId('angelita'), count: 2 };
    this.lastDeathLevelLoss = null;
    this.syncDerivedCountsFromSlots();
    this.selectedSlot = 0;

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

  /** Save complete expedition state automatically or manually */
  public saveFullAutoSave(silent = true): boolean {
    if (this.phase !== 'playing' && this.phase !== 'paused') return false;
    try {
      const savedAt = Date.now();
      const payload: AutoSavePayload = {
        version: 1,
        savedAt,
        playerName: this.playerName,
        roomCode: this.roomCode,
        isOnlineRoom: this.isOnlineRoom,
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
      };
      localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(payload));
      this.lastAutoSaveAt = savedAt;
      if (this.playfield === 'planet') this.saveLocalPlanetEdits();
      this.saveModularShipPersistence();
      this.saveProgressionPersistence();
      this.saveExplorationPersistence();
      this.saveStoragesPersistence();
      this.saveTombsPersistence();
      this.saveSettingsPersistence();
      if (!silent) {
        this.audio.playCraft();
        this.showBanner('Progresso salvo com sucesso!');
        this.emitHud();
      }
      return true;
    } catch {
      return false;
    }
  }

  /** Restore a previously auto-saved expedition directly into gameplay */
  public continueSavedGame(options?: { online?: boolean; roomCode?: string }): boolean {
    try {
      const raw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw) as Partial<AutoSavePayload>;
      if (!saved || !saved.planetId || !PLANET_ORDER.includes(saved.planetId)) return false;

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
      if (typeof saved.playerLevel === 'number' && saved.playerLevel >= 1) this.playerLevel = saved.playerLevel;
      if (typeof saved.playerXp === 'number' && saved.playerXp >= 0) this.playerXp = saved.playerXp;
      if (typeof saved.credits === 'number' && saved.credits >= 0) this.credits = saved.credits;
      if (Array.isArray(saved.unlockedSkills)) {
        this.unlockedSkills = new Set(
          saved.unlockedSkills.filter((id): id is string => typeof id === 'string'),
        );
      }
      if (Array.isArray(saved.unlockedTechs)) {
        this.unlockedTechs = new Set(
          saved.unlockedTechs.filter((id): id is string => typeof id === 'string'),
        );
      }
      this.lastDeathLevelLoss = null;

      this.creativeFly = this.gameMode === 'creative' ? Boolean(saved.creativeFly) : false;
      this.o2TankTier = Math.max(1, Math.min(3, Number(saved.o2TankTier) || 1));
      this.miningTier = Math.max(1, Math.min(4, Number(saved.miningTier) || 1));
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
      this.syncDerivedCountsFromSlots();

      this.clearDrones();
      this.clearProjectiles();
      this.wantedSuppressedTimer = 0;
      this.resetWantedLevel();
      this.openStorageKey = null;

      const targetPlanet = saved.planetId;
      const savedPx = Array.isArray(saved.playerPos) && Number.isFinite(saved.playerPos[0]) ? saved.playerPos[0] : 8.2;
      const savedPy = Array.isArray(saved.playerPos) && Number.isFinite(saved.playerPos[1]) ? saved.playerPos[1] : 13.0;
      const savedPz = Array.isArray(saved.playerPos) && Number.isFinite(saved.playerPos[2]) ? saved.playerPos[2] : 6.2;

      if (targetPlanet !== this.planetId) {
        this.planetId = targetPlanet;
        const cfg = PLANETS[targetPlanet];
        this.scene.remove(this.world.group);
        this.world.dispose();
        this.world = new VoxelWorld(
          targetPlanet,
          this.atlas.opaqueMaterial,
          this.atlas.transparentMaterial,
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
        );
        this.scene.add(this.sky.group);
      } else {
        this.world.buildInitialChunks(savedPx, savedPz, QUALITY_SETTINGS[this.quality].renderRadius);
      }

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
      this.showBanner(`Expedição restaurada em ${PLANETS[this.planetId].name}! Auto-save ativo.`);
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public returnToTitle() {
    this.saveFullAutoSave(true);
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

  public respawnPlayer() {
    this.health = this.getMaxHealth();
    this.oxygen = this.getMaxOxygen();
    this.thirst = 85;
    this.hunger = 85;
    this.energy = 100;
    this.inShip = false;
    this.playfield = 'planet';
    this.clearDrones();
    this.resetWantedLevel();
    this.applyPlayfieldVisibility();
    const spawnY = this.world.getTerrainHeight(8, 6) + 2.2;
    this.playerPos.set(8.2, spawnY, 6.2);
    this.playerVel.set(0, 0, 0);
    this.lastDeathLevelLoss = null;
    this.phase = 'playing';
    this.callbacks.onPhaseChange('playing');
    this.requestPointerLock();
    const activeTombCount = this.techTombs.filter((t) => t.planetId === this.planetId).length;
    this.showBanner(
      activeTombCount > 0
        ? 'Traje restaurado! Seu Túmulo Tecnológico está marcado no Mapa (M) para recuperar seus itens.'
        : 'Traje restaurado próximo à cápsula de emergência.',
    );
    this.saveFullAutoSave(true);
    this.emitHud();
  }

  private getMaxHealth(): number {
    return getLevelBonuses(this.playerLevel).maxHealth + this.getActiveSkillBonuses().bonusHealth;
  }

  private getMaxOxygen(): number {
    return (
      (O2_TANK_TIERS[this.o2TankTier]?.maxOxygen ?? 60) +
      getLevelBonuses(this.playerLevel).bonusOxygen +
      this.getActiveSkillBonuses().bonusOxygen
    );
  }

  private syncDerivedCountsFromSlots() {
    const derived = deriveInventorySnapshot(this.slots);
    this.inventory = derived.inventory;
    this.waterCount = derived.waterCount;
    this.foodCount = derived.foodCount;
    this.ammoCount = derived.ammoCount;
    this.energyCellCount = derived.energyCellCount;
    this.orbitalFuelCells = derived.orbitalFuelCells;
    this.jumpFuelCells = derived.jumpFuelCells;
    this.angelitas = derived.angelitas;
    this.hotbar = derived.hotbarBlocks;
  }

  private addItem(itemId: InventoryItemId, count: number): number {
    const leftover = addItemToSlots(this.slots, itemId, count);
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

  public isNearCraftingBench(): boolean {
    if (this.gameMode === 'creative') return true;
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
    try {
      const arr = Array.from(this.storages.values());
      localStorage.setItem(BASE_STORAGES_KEY, JSON.stringify(arr));
    } catch {
      // Ignore storage quota errors
    }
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
        `SUBIU PARA O NÍVEL ${this.playerLevel} (${getLevelRankTitle(this.playerLevel)})! Vida Máx ${this.getMaxHealth()} · O₂ Máx ${this.getMaxOxygen()}!`,
      );
    } else {
      this.audio.playLootOpen();
      this.showBanner(
        `+${gainedXp} XP obtidos de ${toUse} Angelita(s)! (${this.playerXp}/${xpRequiredForLevel(this.playerLevel)} XP)`,
      );
    }

    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);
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
    if (addItemToSlots(testSlots, itemId, qty) > 0) {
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
    this.heldTools.minerGroup.visible = this.activeTool === 'miner';
    this.heldTools.weaponGroup.visible = this.activeTool === 'weapon';

    const mInfo = MINING_TIERS[this.miningTier] || MINING_TIERS[1];
    this.heldTools.minerGlowMat.color.set(mInfo.color);
    this.heldTools.minerGlowMat.emissive.set(mInfo.color);

    if (this.miningCharge <= 18) {
      this.heldTools.minerCellMat.color.setHex(0xef4444);
      this.heldTools.minerCellMat.emissive.setHex(0xdc2626);
    } else {
      this.heldTools.minerCellMat.color.setHex(0x34d399);
      this.heldTools.minerCellMat.emissive.setHex(0x10b981);
    }

    const wInfo = WEAPON_TIERS[this.weaponTier] || WEAPON_TIERS[1];
    this.heldTools.weaponCoilMat.color.set(wInfo.color);
    this.heldTools.weaponCoilMat.emissive.set(wInfo.color);
    this.heldTools.weaponBarrel.scale.set(1, this.weaponTier >= 2 ? 1.45 : 1.0, 1);
  }

  public setActiveTool(mode: ActiveToolMode) {
    if (this.activeTool === mode) return;
    this.activeTool = mode;
    this.miningKey = '';
    this.miningElapsed = 0;
    this.syncHeldToolVisuals();
    this.showBanner(
      mode === 'weapon'
        ? `${WEAPON_TIERS[this.weaponTier].name} equipada (${this.ammoCount} munições)`
        : `${MINING_TIERS[this.miningTier].name} equipado (${Math.round(this.miningCharge)}% célula)`,
    );
    this.emitHud();
  }

  public toggleActiveTool() {
    this.setActiveTool(this.activeTool === 'miner' ? 'weapon' : 'miner');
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

    if (this.gameMode !== 'creative' && this.ammoCount <= 0) {
      this.audio.playTierDeny();
      this.showBanner('Sem munição! Fabrique Munição de Plasma manualmente (C) ou explore cápsulas.');
      return false;
    }

    const wCfg = WEAPON_TIERS[this.weaponTier] || WEAPON_TIERS[1];
    if (this.gameMode !== 'creative') {
      const saveChance = this.getActiveSkillBonuses().ammoSaveChance;
      if (saveChance <= 0 || Math.random() >= saveChance) {
        this.removeItem(specialToItemId('ammo'), 1);
      }
    }
    this.fireCooldown = wCfg.fireCooldown;
    this.weaponRecoil = 0.12;
    this.muzzleFlashTimer = 0.06;
    this.heldTools.muzzleFlash.visible = true;
    this.audio.playBlasterShot(this.weaponTier);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.035);

    this.camera.getWorldDirection(_vec3A);
    _right.crossVectors(_vec3A, _up).normalize();
    const spawnOrigin = this.camera.position
      .clone()
      .addScaledVector(_right, 0.24)
      .addScaledVector(_vec3A, 0.55);
    spawnOrigin.y -= 0.14;

    const bolt = createPlasmaBolt(spawnOrigin, _vec3A, this.weaponTier);
    this.scene.add(bolt.mesh);
    this.projectiles.push(bolt);
    this.emitHud();
    return true;
  }

  /** Ship-Mounted Twin Plasma Cannons (HV, SV, CV — Left-Click while piloting!) */
  public fireShipWeapons(): boolean {
    if (this.phase !== 'playing' || !this.inShip || !this.activeShip) return false;
    if (this.shipWeaponCooldown > 0) return false;

    this.shipWeaponCooldown = this.activeShip.shipClass === 'large' ? 0.22 : 0.28;
    this.audio.playBlasterShot(2);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.045);

    this.camera.getWorldDirection(_vec3A);
    _right.crossVectors(_vec3A, _up).normalize();
    const wingSpread = this.activeShip.shipClass === 'large' ? 2.4 : 1.35;

    for (const side of [-1, 1]) {
      const origin = this.shipPos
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

    // Every loot crate drops Angelita items into the player's inventory & Galactic Credits!
    const angelitaGain = this.scaleLootCount(poiDef.guarded ? 5 : 3);
    const creditGain = this.scaleLootCount(poiDef.guarded ? 45 : 25);
    this.addItem(specialToItemId('angelita'), angelitaGain);
    this.credits += creditGain;
    rewardSummary.push(`+${angelitaGain} Angelitas`, `+${creditGain} CR`);
    this.saveProgressionPersistence();

    this.particles.burst(beacon.worldPos.x, beacon.worldPos.y + 0.8, beacon.worldPos.z, poiDef.accentColor, 26);
    this.particles.burst(beacon.worldPos.x, beacon.worldPos.y + 1.2, beacon.worldPos.z, '#e879f9', 18);
    this.audio.playLootOpen();
    this.nearLootPoi = null;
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

    this.saveProgressionPersistence();
    this.saveFullAutoSave(true);

    this.particles.burst(vis.vaultWorldPos.x, vis.vaultWorldPos.y + 0.6, vis.vaultWorldPos.z, '#facc15', 32);
    this.particles.burst(vis.vaultWorldPos.x, vis.vaultWorldPos.y + 1.0, vis.vaultWorldPos.z, '#c084fc', 24);
    this.particles.burst(vis.vaultWorldPos.x, vis.vaultWorldPos.y + 0.8, vis.vaultWorldPos.z, '#34d399', 20);
    this.audio.playDungeonUnlock();
    this.nearDungeonVault = null;
    this.showBanner(`Masmorra "${vis.def.name}" concluída! ${rewardSummary.join(' · ')}`);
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
        `Local orbital sob guarda! Derrote os ${Math.max(1, alive)} drone(s) Zirax perto de "${site.def.name}".`,
      );
      return false;
    }

    this.exploredOrbitalSiteIds.add(site.id);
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
      this.emitHud();
      return;
    }

    const existingHotbar = this.slots.findIndex((s, i) => i < HOTBAR_SIZE && s?.itemId === targetItem);
    if (existingHotbar !== -1) {
      this.selectedSlot = existingHotbar;
      this.emitHud();
      return;
    }
    const existingBag = this.slots.findIndex((s, i) => i >= HOTBAR_SIZE && s?.itemId === targetItem);
    if (existingBag !== -1) {
      const tmp = this.slots[this.selectedSlot];
      this.slots[this.selectedSlot] = this.slots[existingBag];
      this.slots[existingBag] = tmp;
      this.syncDerivedCountsFromSlots();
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
          : null;
      if (outputItem) {
        const testSlots = cloneSlots(this.slots);
        for (const ing of recipe.ingredients) {
          removeItemFromSlots(testSlots, blockToItemId(ing.block), ing.count);
        }
        if (addItemToSlots(testSlots, outputItem, recipe.outputCount) > 0) {
          this.audio.playTierDeny();
          this.showBanner('Inventário cheio! Libere um slot ou guarde itens em um Baú.');
          return false;
        }
      }
      for (const ing of recipe.ingredients) {
        this.removeBlock(ing.block, ing.count);
      }
    }

    if (recipe.outputUpgrade) {
      const { type, targetTier } = recipe.outputUpgrade;
      if (type === 'mining') {
        this.miningTier = targetTier;
        this.miningCharge = 100;
        this.syncHeldToolVisuals();
        this.audio.playShipComplete();
        this.showBanner(`Melhorado: ${MINING_TIERS[targetTier].name}! ${MINING_TIERS[targetTier].unlocks}.`);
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
    } else if (recipe.outputBlock) {
      this.addBlock(recipe.outputBlock, recipe.outputCount);
      this.assignHotbarBlock(recipe.outputBlock);
      this.audio.playCraft();
      this.showBanner(
        recipe.outputBlock === BlockId.CRAFTING_BENCH
          ? 'Bancada de Fabricação criada! Posicione no chão e pressione E / Botão Direito nela.'
          : recipe.outputBlock === BlockId.STORAGE_CRATE
            ? 'Baú de Armazenamento criado! Posicione na base para guardar itens e Angelitas.'
            : `Fabricado: +${recipe.outputCount} ${recipe.name}`,
      );
    }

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
    if (!this.activeShip) return;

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
    try {
      if (this.activeShip) {
        localStorage.setItem(
          SHIP_STORAGE_KEY,
          JSON.stringify({
            ship: this.activeShip,
            pos: [this.shipPos.x, this.shipPos.y, this.shipPos.z],
            yaw: this.shipYaw,
          }),
        );
      } else {
        localStorage.removeItem(SHIP_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadSavedModularShip() {
    try {
      const raw = localStorage.getItem(SHIP_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.ship && Array.isArray(parsed.ship.blocks) && parsed.ship.blocks.length > 0) {
        this.activeShip = parsed.ship as ModularShipData;
        if (Array.isArray(parsed.pos) && parsed.pos.length === 3) {
          this.shipPos.set(Number(parsed.pos[0]) || 4.5, Number(parsed.pos[1]) || 12, Number(parsed.pos[2]) || 4.5);
        }
        if (typeof parsed.yaw === 'number') this.shipYaw = parsed.yaw;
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
      cargoCapacity: scanned.cargoCapacity,
      orbitalFuel: stash ? Math.min(spec.maxOrbitalFuel, stash.orbitalFuel) : Math.min(spec.maxOrbitalFuel, 35),
      maxOrbitalFuel: spec.maxOrbitalFuel,
      jumpFuel: stash ? Math.min(spec.maxJumpFuel, stash.jumpFuel) : 0,
      maxJumpFuel: spec.maxJumpFuel,
      cargo,
    };

    const centerX = (minX + maxX + 1) * 0.5;
    const centerZ = (minZ + maxZ + 1) * 0.5;
    this.shipPos.set(centerX, Math.max(minY, this.world.getTerrainHeight(centerX, centerZ) + 1), centerZ);
    this.shipYaw = 0;
    this.shipVel.set(0, 0, 0);

    this.rebuildActiveShipVisual();
    this.saveLocalPlanetEdits();
    this.saveModularShipPersistence();

    this.particles.burst(centerX, minY + 1.5, centerZ, '#38bdf8', 26);
    this.particles.burst(centerX, minY + 2.0, centerZ, '#facc15', 16);
    this.audio.playShipComplete();

    this.inShip = true;
    const jumpStatus =
      scanned.jumpDriveCount > 0 ? 'Motor de Salto OK' : 'Sem Motor de Salto (só voo local/orbital)';
    this.showBanner(
      `${spec.name} montada (${scanned.voxels.length} blocos · Carga ${scanned.cargoCapacity} · ${jumpStatus})!`,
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
    if (this.inShip) {
      this.inShip = false;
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
    this.rebuildActiveShipVisual();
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
    if (this.gameMode !== 'creative') {
      this.removeItem(specialToItemId('orbital_fuel'), 1);
    }
    this.activeShip.orbitalFuel = Math.min(this.activeShip.maxOrbitalFuel, this.activeShip.orbitalFuel + 50);
    this.audio.playCellReload();
    this.saveModularShipPersistence();
    this.showBanner(
      `Combustível Orbital abastecido (${Math.round(this.activeShip.orbitalFuel)}/${this.activeShip.maxOrbitalFuel})!`,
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
    if (this.gameMode !== 'creative') {
      this.removeItem(specialToItemId('jump_fuel'), 1);
    }
    this.activeShip.jumpFuel = Math.min(this.activeShip.maxJumpFuel, this.activeShip.jumpFuel + 2);
    this.audio.playCellReload();
    this.saveModularShipPersistence();
    this.showBanner(
      `Combustível de Salto carregado (${this.activeShip.jumpFuel}/${this.activeShip.maxJumpFuel})!`,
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
      this.showBanner('Porão de Carga cheio! Instale mais Módulos de Carga ou construa uma Nave Grande.');
      return false;
    }
    const move = Math.min(have, amount, free);
    this.removeBlock(blockId, move);
    this.activeShip.cargo[blockId] = (this.activeShip.cargo[blockId] || 0) + move;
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
    this.audio.playBlockPlace();
    this.saveModularShipPersistence();
    this.emitHud();
    return true;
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
    if (this.orbitalSpace) this.orbitalSpace.group.visible = isOrbit;
    if (this.orbitalStation) this.orbitalStation.group.visible = isOrbit;
    for (const site of this.orbitalSiteVisuals) {
      site.group.visible = isOrbit;
    }
  }

  private spawnOrbitalPatrols() {
    if (!this.orbitalSpace) return;
    const spots = [
      new THREE.Vector3(-48, 22, -38),
      new THREE.Vector3(54, 18, -44),
      new THREE.Vector3(24, 28, 48),
    ];
    for (const pos of spots) {
      const drone = createDroneModel(this.nextDroneId++, 'zirax_space_drone');
      this.applyEnemyDifficultyScaling(drone);
      drone.group.position.copy(pos);
      drone.patrolCenter.copy(pos);
      drone.provoked = false;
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
    this.emitHud();
    return true;
  }

  public travelToPlanet(targetId: PlanetId) {
    if (targetId === this.planetId) return;

    const isCreative = this.gameMode === 'creative';
    const fromSys = PLANETS[this.planetId].systemId;
    const toSys = PLANETS[targetId].systemId;
    const isInterstellar = fromSys !== toSys;
    const jumpCost = isInterstellar ? 3 : 1;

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
      if (isInterstellar && !spec.canJumpInterstellar) {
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
      this.activeShip.jumpFuel -= jumpCost;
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
    }

    const sysName = STAR_SYSTEMS[cfg.systemId].name;
    if (arriveInOrbit) {
      this.orbitalTransitionText = `ÓRBITA DE ${cfg.name.toUpperCase()} (${sysName.toUpperCase()})`;
      this.orbitalTransitionTimer = 3.8;
      this.showBanner(
        isCreative
          ? `Salto Criativo para a Órbita de ${cfg.name}! Aperte O ou desça para pousar no planeta.`
          : `${isInterstellar ? 'Salto interestelar' : 'Salto orbital'} concluído: Órbita de ${cfg.name}! -${jumpCost} Comb. Salto. Aperte O para reentrar.`,
      );
    } else {
      this.showBanner(`Viagem Criativa concluída: ${cfg.name} (${sysName})!`);
    }
    this.saveFullAutoSave(true);
    this.emitHud();
  }

  public toggleSpaceshipMode() {
    if (this.phase !== 'playing') return;

    if (this.inShip) {
      this.inShip = false;
      this.shipVel.set(0, 0, 0);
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
          ? 'Modo EVA Zero-G ativo na Órbita! Use WASD + Espaço/Shift para flutuar, negociar na Estação Polaris ou minerar asteroides.'
          : 'Você desembarcou do veículo. Pressione B para gerenciar Carga/Combustível ou editar blocos.',
      );
      this.emitHud();
      return;
    }

    // 1. If standing near an already assembled modular ship, board it!
    if (this.activeShip && this.isNearAnyShip()) {
      this.inShip = true;
      this.shipYaw = this.yaw;
      this.shipVel.set(0, 0, 0);
      this.audio.playCraft();
      const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
      if (this.activeShip.shipClass === 'hover') {
        this.showBanner(
          `${spec.name} ativo — WASD Planagem · Espaço/Shift Altura · Clique Esq: Canhões de Plasma · B Painel · F Sair`,
        );
      } else if (this.playfield === 'orbit') {
        this.showBanner(
          `${spec.name} em Órbita — WASD + Mouse 3D · Clique Esq: Canhões (Minera Asteroides) · O Reentrar Planeta · F Sair`,
        );
      } else {
        this.showBanner(
          `${spec.name} em voo — Suba acima de ${ORBIT_EXIT_ALTITUDE_Y}m ou aperte O p/ Órbita Real · Clique Esq: Canhões · F Sair`,
        );
      }
      this.emitHud();
      return;
    }

    // 2. Otherwise, check if the player is standing next to a voxel ship they built block-by-block!
    if (this.playfield === 'planet') {
      const buildable = this.world.findNearestBuildableShip(this.playerPos.x, this.playerPos.y, this.playerPos.z, 9.5);
      if (buildable) {
        this.mountNearbyBuildableShip();
        return;
      }
    }

    this.showBanner(
      this.activeShip
        ? 'Aproxime-se do seu veículo/nave para embarcar ou construa um novo Núcleo (HV/SV/CV).'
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

  private tryInteractTargetBlock(): boolean {
    if (this.inShip || !this.currentTarget) return false;
    if (this.currentTarget.blockId === BlockId.STORAGE_CRATE) {
      return this.openStorageAt(this.currentTarget.x, this.currentTarget.y, this.currentTarget.z);
    }
    if (this.currentTarget.blockId === BlockId.CRAFTING_BENCH && this.callbacks.onOpenCraft) {
      this.exitPointerLock();
      this.callbacks.onOpenCraft(true);
      return true;
    }
    return false;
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

  private isNearAnyShip(): boolean {
    if (!this.activeShip) return false;
    const reach = (this.modularShipMesh?.boundingRadius ?? 3.5) + 4.5;
    return this.playerPos.distanceTo(this.shipPos) <= reach;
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
    if (this.miningTier < 2) {
      return 'Etapa 1/4 · Minere Basalto/Regolito/Gelo ou explore Cápsulas (M) para melhorar o Extrator para Nv. 2';
    }
    if (this.miningTier < 3) {
      return 'Etapa 2/4 · Extraia Titânio e melhore o Extrator para Nv. 3 (Cristais de Plasma) na Bancada (C)';
    }
    return 'Etapa 3/4 · Fabrique Núcleo HV, Cabine SV ou Ponte CV + Motor Comum (C) para explorar planetas e Órbita Real';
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
          const unit = createDroneModel(this.nextDroneId++, arch);
          this.applyEnemyDifficultyScaling(unit);
          unit.displayName = `${unit.displayName} (Guarda Orbital)`;
          unit.orbitalSiteId = site.id;
          unit.provoked = this.modularDifficulty.enemyAggression !== 'passive';
          unit.patrolCenter.set(site.def.x, site.def.y, site.def.z);
          unit.group.position.set(gx, gy, gz);
          this.scene.add(unit.group);
          this.drones.push(unit);
        });
        this.showBanner(`Guardiões Zirax detectados em "${site.def.name}"!`);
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
        vis.def.guardians.forEach((arch, idx) => {
          const angle = (idx / Math.max(1, count)) * Math.PI * 2 + 0.5;
          const radius = count === 1 ? 0 : 2.8;
          const gx = vis.def.x + 0.5 + Math.cos(angle) * radius;
          const gz = vis.def.z + 0.5 + Math.sin(angle) * radius;
          const floorY = vis.layout.floorY + 1;
          const unit = createDroneModel(this.nextDroneId++, arch);
          this.applyEnemyDifficultyScaling(unit);
          unit.displayName = `${unit.displayName} (Guardião)`;
          unit.dungeonId = vis.id;
          unit.dungeonFloorY = floorY;
          unit.provoked = this.modularDifficulty.enemyAggression !== 'passive';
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
    try {
      localStorage.setItem(
        PROGRESSION_STORAGE_KEY,
        JSON.stringify({
          playerLevel: this.playerLevel,
          playerXp: this.playerXp,
          credits: this.credits,
          unlockedSkills: Array.from(this.unlockedSkills),
          unlockedTechs: Array.from(this.unlockedTechs),
        }),
      );
    } catch {
      // Ignore storage errors
    }
  }

  private loadTombsPersistence() {
    try {
      const raw = localStorage.getItem(TOMBS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const now = Date.now();
        this.techTombs = parsed.filter((t) => t && (t.expiresAt === null || t.expiresAt > now));
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveTombsPersistence() {
    try {
      localStorage.setItem(TOMBS_STORAGE_KEY, JSON.stringify(this.techTombs));
    } catch {
      // Ignore storage errors
    }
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
    try {
      localStorage.setItem(MARKERS_STORAGE_KEY, JSON.stringify(this.markers));
      localStorage.setItem(LOOTED_POIS_STORAGE_KEY, JSON.stringify(Array.from(this.lootedPoiIds)));
      localStorage.setItem(CLEARED_DUNGEONS_STORAGE_KEY, JSON.stringify(Array.from(this.clearedDungeonIds)));
      localStorage.setItem(EXPLORED_ORBITAL_SITES_KEY, JSON.stringify(Array.from(this.exploredOrbitalSiteIds)));
    } catch {
      // Ignore storage errors
    }
  }

  private getTimeOfDay(): number {
    const syncedNow = Date.now() + this.serverOffsetMs;
    const elapsedSec = Math.max(0, (syncedNow - this.worldEpochMs) / 1000);
    const cycleSeconds = Math.max(120, this.dayCycleMinutes * 60);
    return ((elapsedSec / cycleSeconds) + 0.34) % 1;
  }

  private loadLocalPlanetEdits(planetId: PlanetId) {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + planetId);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.world.applyBlockOverrides(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveLocalPlanetEdits() {
    try {
      const edits = this.world.exportOverrides();
      if (edits.length > 0) {
        localStorage.setItem(STORAGE_PREFIX + this.planetId, JSON.stringify(edits.slice(-3000)));
      }
    } catch {
      // Ignore quota errors
    }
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
        if (this.tryInteractTargetBlock()) {
          // Opened Crafting Bench or Base Storage Crate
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
        } else this.placeSelectedBlock();
      }
      if (e.code === 'KeyQ') this.drinkWater();
      if (e.code === 'KeyV') this.eatFood();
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

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * 0.0024;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.0024, -1.45, 1.45);
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.yaw -= dx * 0.0042;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0042, -1.45, 1.45);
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
      } else if (this.activeTool === 'weapon') {
        this.fireWeapon();
      } else {
        this.mouseMiningHeld = true;
      }
    } else if (e.button === 2) {
      if (this.tryInteractTargetBlock()) return;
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
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    this.selectedSlot = (this.selectedSlot + dir + this.hotbar.length) % this.hotbar.length;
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

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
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
    const moveF =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMoveZ;
    const moveS =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMoveX;

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    _forward.set(-sinY, 0, -cosY);
    _right.set(cosY, 0, -sinY);

    _vec3A.set(0, 0, 0);
    _vec3A.addScaledVector(_forward, moveF);
    _vec3A.addScaledVector(_right, moveS);
    if (_vec3A.lengthSq() > 1) _vec3A.normalize();

    // True Orbital Space: Zero-G EVA Jetpack + Magnetic Deck Walking on Polaris Station
    if (this.playfield === 'orbit') {
      const spaceHeld = this.keys.has('Space') || this.touchJumpHeld;
      const shiftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const moveU = (spaceHeld ? 1 : 0) - (shiftHeld ? 1 : 0);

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

      const evaSpeed = standingOnDeck ? 6.2 : 9.6;
      const verticalVel = standingOnDeck ? 0 : moveU * 7.5 + moveF * Math.sin(this.pitch) * 4.5;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _vec3A.x * evaSpeed, standingOnDeck ? 11 : 4.5, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _vec3A.z * evaSpeed, standingOnDeck ? 11 : 4.5, dt);
      if (!standingOnDeck) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, verticalVel, 4.5, dt);
        this.onGround = false;
      }

      const evaThrusting = !standingOnDeck && (Math.abs(moveF) > 0.05 || Math.abs(moveS) > 0.05 || Math.abs(moveU) > 0.05);
      this.jetpackActive = evaThrusting;
      this.audio.setThrustIntensity(evaThrusting ? 0.35 : 0, false);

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
      const flySpeed = this.keys.has('ControlLeft') || this.keys.has('ControlRight') ? 21 : 13.5;
      const moveU =
        (this.keys.has('Space') || this.touchJumpHeld ? 1 : 0) -
        (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0);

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

      this.camera.position.set(this.playerPos.x, this.playerPos.y + 1.52, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;
      return;
    }

    const sbMove = this.getActiveSkillBonuses();
    const sprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      (this.gameMode === 'creative' || (this.thirst > 10 && this.hunger > 10));
    const speed = (sprint ? 7.6 : 5.4) * sbMove.moveSpeedMult;
    const accel = this.onGround ? 14 : 6.5;

    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _vec3A.x * speed, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _vec3A.z * speed, accel, dt);

    if (this.onGround) this.coyoteTimer = 0.13;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    const spaceHeld = this.keys.has('Space') || this.touchJumpHeld;

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.playerVel.y = Math.sqrt(2 * planet.gravity * 1.65);
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    const canJetpack = !this.onGround && spaceHeld && this.energy > 1 && this.playerVel.y < 8.5;
    if (canJetpack && this.playerVel.y < 3.5) {
      this.jetpackActive = true;
      this.playerVel.y += (planet.gravity + 14.5) * dt;
      this.playerVel.y = Math.min(this.playerVel.y, 8.2);
      if (this.gameMode !== 'creative') {
        this.energy = Math.max(0, this.energy - 14 * sbMove.jetpackDrainMult * dt);
      }
      this.audio.setThrustIntensity(0.75, false);
    } else {
      this.jetpackActive = false;
      this.playerVel.y -= planet.gravity * dt;
      this.playerVel.y = Math.max(this.playerVel.y, -26);
      this.audio.setThrustIntensity(0);
    }

    const nextX = this.playerPos.x + this.playerVel.x * dt;
    if (!this.collidesWithWorld(nextX, this.playerPos.y, this.playerPos.z)) {
      this.playerPos.x = nextX;
    } else if (this.onGround && !this.collidesWithWorld(nextX, this.playerPos.y + 1.05, this.playerPos.z)) {
      this.playerPos.x = nextX;
      this.playerPos.y = Math.floor(this.playerPos.y) + 1.02;
    } else {
      this.playerVel.x = 0;
    }

    const nextZ = this.playerPos.z + this.playerVel.z * dt;
    if (!this.collidesWithWorld(this.playerPos.x, this.playerPos.y, nextZ)) {
      this.playerPos.z = nextZ;
    } else if (this.onGround && !this.collidesWithWorld(this.playerPos.x, this.playerPos.y + 1.05, nextZ)) {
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
        if (prevVy < -14.5 && this.gameMode !== 'creative') {
          const dmg = Math.round((-prevVy - 13.5) * 2.4);
          this.damagePlayer(dmg, 'Impacto forte na aterrissagem!');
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
      this.damagePlayer(18 * dt, 'Cuidado: Rocha Magmática escaldante!');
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
    if (!this.activeShip || !this.modularShipMesh) {
      this.inShip = false;
      this.audio.setThrustIntensity(0);
      return;
    }

    if (this.fuelWarningCooldown > 0) this.fuelWarningCooldown -= dt;

    const spec = SHIP_CLASS_SPECS[this.activeShip.shipClass];
    const isHover = this.activeShip.shipClass === 'hover';
    const isOrbit = this.playfield === 'orbit';
    const extraThrusters = Math.max(0, this.activeShip.thrusterCount - spec.minThrusters);
    const thrusterMult = 1 + Math.min(0.45, extraThrusters * 0.12);

    const moveF =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMoveZ;
    const moveS =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMoveX;
    const moveU =
      (this.keys.has('Space') || this.touchJumpHeld ? 1 : 0) -
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0);

    const groundY = isOrbit ? -100 : this.world.getTerrainHeight(this.shipPos.x, this.shipPos.z) + 1.05;
    const isAirborne = isOrbit ? true : this.shipPos.y > groundY + 0.5;
    const wantsThrust = Math.abs(moveF) > 0.05 || Math.abs(moveS) > 0.05 || Math.abs(moveU) > 0.05;
    const hasOrbitalFuel = this.gameMode === 'creative' || this.activeShip.orbitalFuel > 0.05;

    this.shipYaw = THREE.MathUtils.damp(
      this.shipYaw,
      this.yaw,
      this.activeShip.shipClass === 'large' ? 4.8 : isHover ? 8.2 : 7.2,
      dt,
    );
    const sinY = Math.sin(this.shipYaw);
    const cosY = Math.cos(this.shipYaw);
    _forward.set(-sinY, 0, -cosY);
    _right.set(cosY, 0, -sinY);

    _vec3A.set(0, 0, 0);
    if (hasOrbitalFuel) {
      const targetSpeed = spec.baseSpeed * thrusterMult * (isOrbit ? 1.25 : 1.0);
      const strafeSpeed = targetSpeed * 0.68;
      const climbSpeed = (this.activeShip.shipClass === 'large' ? 11.2 : 13.4) * thrusterMult;

      _vec3A.addScaledVector(_forward, moveF * targetSpeed);
      _vec3A.addScaledVector(_right, moveS * strafeSpeed);

      if (isHover) {
        // Empyrion HV: smooth terrain-skimming repulsor height adjustment
        this.hoverTargetOffset = THREE.MathUtils.clamp(this.hoverTargetOffset + moveU * 2.8 * dt, 1.35, 4.4);
        _vec3A.y = 0;
      } else if (isOrbit) {
        // Zero-G 3D spaceflight: forward thrust also climbs/dives along camera pitch + Space/Shift
        _vec3A.y = moveU * climbSpeed + moveF * Math.sin(this.pitch) * targetSpeed * 0.65;
      } else {
        _vec3A.y = moveU * climbSpeed;
      }

      if (this.gameMode !== 'creative' && (wantsThrust || (!isOrbit && isAirborne))) {
        const burnMult = wantsThrust ? (moveU > 0 ? 1.22 : 1.0) : isOrbit ? 0.08 : 0.2;
        this.activeShip.orbitalFuel = Math.max(0, this.activeShip.orbitalFuel - spec.orbitalFuelBurn * burnMult * dt);
      }
    } else {
      _vec3A.y = isOrbit ? 0 : isAirborne ? -4.2 : 0;
      if (wantsThrust && this.fuelWarningCooldown <= 0) {
        this.fuelWarningCooldown = 4.5;
        this.audio.playTierDeny();
        this.showBanner('Combustível Orbital esgotado! Pressione B para abastecer o Motor Comum.');
      }
    }

    const dampRate = this.activeShip.shipClass === 'large' ? 3.2 : isHover ? 6.2 : 4.8;
    this.shipVel.x = THREE.MathUtils.damp(this.shipVel.x, _vec3A.x, dampRate, dt);
    this.shipVel.y = THREE.MathUtils.damp(this.shipVel.y, _vec3A.y, dampRate, dt);
    this.shipVel.z = THREE.MathUtils.damp(this.shipVel.z, _vec3A.z, dampRate, dt);

    let nextX = this.shipPos.x + this.shipVel.x * dt;
    let nextY = this.shipPos.y + this.shipVel.y * dt;
    let nextZ = this.shipPos.z + this.shipVel.z * dt;

    if (isOrbit) {
      nextX = THREE.MathUtils.clamp(nextX, -190, 190);
      nextZ = THREE.MathUtils.clamp(nextZ, -190, 190);
      nextY = THREE.MathUtils.clamp(nextY, -42, 118);

      // Smooth docking on the Polaris Orbital Station landing deck
      if (this.orbitalStation) {
        const ox = this.orbitalStation.dockPos.x;
        const oz = this.orbitalStation.dockPos.z;
        const half = this.orbitalStation.deckHalfSize + 1.5;
        const deckY = this.orbitalStation.deckY;
        if (Math.abs(nextX - ox) <= half && Math.abs(nextZ - oz) <= half && this.shipPos.y >= deckY - 1.5 && nextY < deckY + 0.16) {
          nextY = deckY + 0.16;
          if (this.shipVel.y < 0) this.shipVel.y = 0;
        }
      }

      this.shipPos.set(nextX, nextY, nextZ);

      // Descending toward the planet globe below triggers automatic atmospheric re-entry!
      if (this.shipPos.y <= -38) {
        this.reenterPlanetAtmosphere();
        return;
      }
    } else {
      const nextGroundY = this.world.getTerrainHeight(nextX, nextZ) + 1.05;
      this.shipPos.x = nextX;
      this.shipPos.z = nextZ;

      if (isHover) {
        const desiredHoverY = hasOrbitalFuel ? nextGroundY + this.hoverTargetOffset : nextGroundY;
        this.shipPos.y = Math.max(nextGroundY, THREE.MathUtils.damp(this.shipPos.y, desiredHoverY, 6.5, dt));
      } else {
        this.shipPos.y = Math.max(nextGroundY, THREE.MathUtils.clamp(nextY, 4, 110));
      }

      if (this.world.isSolidAt(this.shipPos.x, this.shipPos.y + 1, this.shipPos.z)) {
        this.shipPos.y += 1.5;
      }

      // Crossing the upper atmosphere ceiling in an SV or CV transitions into True Orbital Space!
      if (spec.canExitAtmosphere && this.shipPos.y >= ORBIT_EXIT_ALTITUDE_Y) {
        this.enterOrbitPlayfield();
        return;
      }
    }

    this.modularShipMesh.group.position.copy(this.shipPos);
    this.modularShipMesh.group.rotation.y = this.shipYaw;
    const pitchTilt = hasOrbitalFuel
      ? isOrbit
        ? THREE.MathUtils.clamp(this.pitch * 0.45 - moveF * 0.08, -0.42, 0.42)
        : -moveF * (this.activeShip.shipClass === 'large' ? 0.09 : 0.14)
      : 0.06;
    const rollTilt = hasOrbitalFuel ? -moveS * (this.activeShip.shipClass === 'large' ? 0.14 : 0.22) : 0;
    this.modularShipMesh.group.rotation.x = THREE.MathUtils.damp(this.modularShipMesh.group.rotation.x, pitchTilt, 5.5, dt);
    this.modularShipMesh.group.rotation.z = THREE.MathUtils.damp(this.modularShipMesh.group.rotation.z, rollTilt, 5.5, dt);

    const thrust = hasOrbitalFuel ? Math.min(1, this.shipVel.length() / Math.max(10, spec.baseSpeed)) : 0;
    this.audio.setThrustIntensity(hasOrbitalFuel ? 0.2 + thrust * 0.78 : 0, true);
    for (const g of this.modularShipMesh.thrusterGlows) {
      g.visible = hasOrbitalFuel && (wantsThrust || isAirborne);
      g.scale.set(1, 0.65 + thrust * 1.45, 1);
    }
    for (const r of this.modularShipMesh.jumpRings) {
      r.rotation.y += dt * (this.activeShip.jumpFuel > 0 ? 2.4 : 0.6);
    }

    this.playerPos.copy(this.shipPos).add(_vec3B.set(0, 1.5, 0));

    const camDist = Math.max(8.5, this.modularShipMesh.boundingRadius * 2.15 + 3.2);
    const camHeight = Math.max(3.6, this.modularShipMesh.boundingRadius * 0.85 + 1.4) - this.pitch * 3.8;
    _vec3C.set(
      this.shipPos.x + sinY * camDist,
      this.shipPos.y + camHeight,
      this.shipPos.z + cosY * camDist,
    );
    this.camera.position.lerp(_vec3C, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(
      this.shipPos.x - sinY * 8,
      this.shipPos.y + 1.4 + (isOrbit ? Math.sin(this.pitch) * 6 : 0),
      this.shipPos.z - cosY * 8,
    );
  }

  private updateMiningAndTarget(dt: number) {
    if (this.tierDenyCooldown > 0) this.tierDenyCooldown -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.shipWeaponCooldown > 0) this.shipWeaponCooldown -= dt;

    if (this.inShip) {
      this.currentTarget = null;
      this.highlightBox.visible = false;
      this.miningElapsed = 0;
      return;
    }

    // In True Orbital Space, allow EVA laser mining of Space Asteroids!
    if (this.playfield === 'orbit') {
      this.currentTarget = null;
      this.highlightBox.visible = false;
      const mining = this.activeTool === 'miner' && (this.mouseMiningHeld || this.touchMiningHeld);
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
          const tierCfg = MINING_TIERS[this.miningTier] || MINING_TIERS[1];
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
      const locked = this.gameMode !== 'creative' && Boolean(tDef && tDef.minMiningTier > this.miningTier);
      (this.highlightBox.material as THREE.LineBasicMaterial).color.setHex(locked ? 0xf43f5e : 0x38bdf8);
    } else {
      this.highlightBox.visible = false;
    }

    const mining = this.activeTool === 'miner' && (this.mouseMiningHeld || this.touchMiningHeld) && !this.inShip;
    if (mining && this.currentTarget) {
      const hit = this.currentTarget;
      const key = `${hit.x},${hit.y},${hit.z}`;
      const def = BLOCK_DEFS[hit.blockId];
      if (!def || def.hardness <= 0) return;

      if (this.gameMode !== 'creative') {
        // Enforce Mining Extractor Tier requirement for harder ores!
        if (def.minMiningTier > this.miningTier) {
          this.miningElapsed = 0;
          if (this.tierDenyCooldown <= 0) {
            this.tierDenyCooldown = 0.85;
            this.audio.playTierDeny();
            this.showBanner(
              `${def.name} exige Extrator Nv. ${def.minMiningTier}! Melhore sua ferramenta na Bancada (C).`,
            );
          }
          return;
        }

        // Enforce Mining Tool Energy Cell charge!
        if (this.miningCharge <= 0.5) {
          if (this.energyCellCount > 0) {
            this.reloadMiningCell();
          } else {
            this.miningElapsed = 0;
            if (this.tierDenyCooldown <= 0) {
              this.tierDenyCooldown = 1.1;
              this.audio.playTierDeny();
              this.showBanner(
                'Célula de energia do extrator esgotada! Fabrique Célula na Bancada (C) ou recarregue no Painel Solar.',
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

      const tierCfg = MINING_TIERS[this.miningTier] || MINING_TIERS[1];
      const levelMineMult =
        getLevelBonuses(this.playerLevel).miningSpeedMult * this.getActiveSkillBonuses().miningSpeedMult;
      const effectiveHardness =
        this.gameMode === 'creative'
          ? 0.06
          : def.hardness / (tierCfg.speedMult * levelMineMult * this.modularDifficulty.miningSpeedMult);

      this.miningElapsed += dt;
      this.audio.playMineTick();
      (this.laserLine.material as THREE.LineBasicMaterial).color.set(tierCfg.color);
      this.showLaserTo(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);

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
            if (addItemToSlots(testSlots, st.itemId, st.count) > 0) {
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
    if (this.isOnlineRoom) {
      this.coop.sendBlockSet(this.planetId, hit.x, hit.y, hit.z, BlockId.AIR);
    }

    if (this.gameMode !== 'creative') {
      // Consume energy from active mining tool cell (reduced by Skill Tree battery efficiency)
      const tierCfg = MINING_TIERS[this.miningTier] || MINING_TIERS[1];
      const sbMine = this.getActiveSkillBonuses();
      this.miningCharge = Math.max(0, this.miningCharge - tierCfg.energyCost * sbMine.extractorEnergyMult);
      this.syncHeldToolVisuals();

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
        this.showBanner('+2 Gelo de O₂ coletado (fabrique Água manualmente em C)!');
      } else if (hit.blockId === BlockId.ALIEN_FLORA) {
        this.showBanner('+2 Fungo Estelar coletado (fabrique Ração manualmente em C)!');
      } else if (hit.blockId === BlockId.ENERGY_CRYSTAL) {
        this.energy = Math.min(100, this.energy + 18);
      }
    }

    const isValuable = def.category === 'ore' || hit.blockId === BlockId.ALIEN_FLORA;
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
            const sbCombat = this.getActiveSkillBonuses();
            const dmgMult = getLevelBonuses(this.playerLevel).weaponDamageMult * sbCombat.weaponDamageMult;
            drone.hp -= p.damage * dmgMult;
            drone.hitFlash = 0.18;
            for (const other of this.drones) {
              if (other !== drone && other.group.position.distanceTo(drone.group.position) < 16) {
                other.provoked = true;
              }
            }
            this.particles.burst(drone.group.position.x, centerY, drone.group.position.z, '#f43f5e', 10);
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
                this.onWantedEnemyKilled(drone.displayName, droppedAngelitas, droppedCredits, extraTxt);
              }
              this.emitHud();
            } else if (!drone.dungeonId && !drone.orbitalSiteId) {
              this.triggerWantedFromAttack(drone.displayName, wasNeutral);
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

    // Update Exploration POI Beacons proximity & neutral Zirax guards (planetary surface only)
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
        // Spawn neutral Empyrion Zirax patrols at guarded POIs (NEVER attack unless provoked!)
        if (def?.guarded && dist < 26 && !this.spawnedPoiGuards.has(def.id) && this.drones.length < 4) {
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
          const unit = createDroneModel(this.nextDroneId++, arch);
          this.applyEnemyDifficultyScaling(unit);
          const gy = this.world.getTerrainHeight(beacon.worldPos.x + 2, beacon.worldPos.z + 2) + 1;
          const sy = unit.grounded ? gy : beacon.worldPos.y + 4.2;
          unit.group.position.set(beacon.worldPos.x + 2, sy, beacon.worldPos.z + 2);
          unit.patrolCenter.set(beacon.worldPos.x, sy, beacon.worldPos.z);
          unit.provoked = false;
          this.scene.add(unit.group);
          this.drones.push(unit);
          this.showBanner(`${unit.displayName} patrulhando ${def.name} (neutro — só ataca se você atirar).`);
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

    // Using special consumable/items directly from the Minecraft-style hotbar!
    const specialId = itemIdToSpecial(activeSlot.itemId);
    if (specialId) {
      if (specialId === 'water') {
        this.drinkWater(this.selectedSlot);
      } else if (specialId === 'food') {
        this.eatFood(this.selectedSlot);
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
        const meta = getInventoryItemMeta(activeSlot.itemId);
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

  private damagePlayer(amount: number, reason?: string, isEnemyDamage = false) {
    if (this.phase !== 'playing' || this.gameMode === 'creative') return;
    const sbSurv = this.getActiveSkillBonuses();
    const mult = (isEnemyDamage ? this.modularDifficulty.enemyDamageMult : 1.0) * sbSurv.damageTakenMult;
    const scaledDamage = amount * mult;
    this.health = Math.max(0, this.health - scaledDamage);
    if (scaledDamage >= 4) {
      this.audio.playHit();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
      if (reason) this.showBanner(reason);
    } else if (reason && this.warningCooldown <= 0) {
      this.warningCooldown = 6;
      this.showBanner(reason);
    }
    if (this.health <= 0) {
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
      this.resetWantedLevel();
      this.phase = 'gameover';
      this.keys.clear();
      this.mouseMiningHeld = false;
      this.audio.setThrustIntensity(0);
      this.exitPointerLock();
      this.callbacks.onPhaseChange('gameover');
      this.emitHud();
    }
  }

  /** Reset No Man's Sky-style Wanted Level and calm surviving Zirax units back to neutral */
  private resetWantedLevel(bannerMessage?: string) {
    this.wantedLevel = 0;
    this.wantedState = 'clear';
    this.wantedTimer = 0;
    this.wantedReinforceTimer = 0;
    this.wantedContactTimer = 0;
    for (const d of this.drones) {
      if (!d.dungeonId && !d.orbitalSiteId) {
        d.provoked = false;
      }
    }
    if (bannerMessage) {
      this.showBanner(bannerMessage);
    }
  }

  /** Trigger or refresh Wanted Level when the player attacks a Zirax unit */
  private triggerWantedFromAttack(enemyName: string, wasNeutral: boolean) {
    if (this.gameMode === 'creative' || !this.modularDifficulty.wantedEnabled) {
      if (wasNeutral && this.gameMode === 'creative') {
        this.showBanner(`${enemyName} atingido (Modo Criativo — Nível de Procurado desativado).`);
      }
      return;
    }

    if (this.wantedLevel === 0) {
      this.wantedLevel = 1;
      this.wantedState = 'engaging';
      this.wantedMaxTimer = 20;
      this.wantedTimer = 20;
      this.wantedContactTimer = 0;
      this.wantedReinforceTimer = 0;
      this.audio.playCrashAlarm();

      // Call 1 immediate backup unit if fewer than 2 provoked Zirax are present
      const provokedCount = this.drones.filter((d) => d.provoked).length;
      if (provokedCount < 2) {
        const arch: EnemyArchetype = this.playfield === 'orbit' ? 'zirax_space_drone' : 'zirax_drone';
        this.spawnSingleWantedUnit(arch, 0);
      }

      this.showBanner(
        `PROCURADO NÍVEL 1 (${WANTED_LEVEL_LABELS[1]})! ${enemyName} acionou alerta Zirax!`,
      );
      this.emitHud();
      return;
    }

    // Already wanted: re-engage if player was being searched
    this.wantedContactTimer = 0;
    if (this.wantedState !== 'reinforcing') {
      this.wantedState = 'engaging';
      this.wantedTimer = this.wantedMaxTimer;
    }
    if (wasNeutral) {
      this.showBanner(`${enemyName} alertado! Perseguição Zirax Nível ${this.wantedLevel} em curso!`);
    }
  }

  /** Handle wave clear, Wanted Level escalation (1..5), or Level 5 deactivation bonus */
  private onWantedEnemyKilled(
    enemyName: string,
    droppedAngelitas: number,
    droppedCredits: number,
    extraTxt: string,
  ) {
    const lootSummary = `${enemyName} abatido! +${droppedAngelitas} Angelitas · +${droppedCredits} CR${extraTxt}`;
    if (this.gameMode === 'creative' || !this.modularDifficulty.wantedEnabled) {
      this.showBanner(`${lootSummary}.`);
      return;
    }

    if (this.wantedLevel === 0) {
      this.wantedLevel = 1;
      this.wantedMaxTimer = 20;
      this.wantedTimer = 20;
      this.wantedContactTimer = 0;
    } else {
      this.wantedContactTimer = 0;
    }

    const remainingProvoked = this.drones.filter((d) => d.provoked).length;
    if (remainingProvoked > 0) {
      if (this.wantedState !== 'reinforcing') {
        this.wantedState = 'engaging';
        this.wantedTimer = this.wantedMaxTimer;
      }
      this.showBanner(`${lootSummary} · Restam ${remainingProvoked} hostis (Procurado Nv. ${this.wantedLevel}).`);
      return;
    }

    // Wave cleared! Either escalate (1->5) or complete Level 5 blockade takedown!
    if (this.wantedLevel >= 5) {
      this.addItem(specialToItemId('angelita'), 10);
      this.addItem(specialToItemId('jump_fuel'), 2);
      this.credits += 250;
      this.saveProgressionPersistence();
      this.wantedSuppressedTimer = 180;
      this.audio.playShipComplete();
      this.resetWantedLevel(
        `BLOQUEIO ZIRAX NÍVEL 5 DERROTADO! Forças locais desativadas por 3 min · +10 Angelitas · +250 CR · +2 Comb. Salto!`,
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

  private spawnSingleWantedUnit(arch: EnemyArchetype, idx: number) {
    // Keep entity count smooth by trimming excess neutral patrols if needed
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

    const unit = createDroneModel(this.nextDroneId++, arch);
    this.applyEnemyDifficultyScaling(unit);
    const sy = isOrbit
      ? refPos.y + (Math.random() - 0.5) * 14
      : this.world.getTerrainHeight(sx, sz) + (unit.grounded ? 1.0 : 5.2);

    unit.group.position.set(sx, sy, sz);
    unit.patrolCenter.set(refPos.x, sy, refPos.z);
    unit.provoked = true;
    unit.cooldown = 1.6 + Math.random() * 1.1;
    this.scene.add(unit.group);
    this.drones.push(unit);
    this.particles.burst(sx, sy + 1.0, sz, '#f43f5e', 16);
  }

  /** Spawn an escalated Zirax reinforcement squad matching Wanted Level 1..5 */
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

    for (let i = 0; i < roster.length; i++) {
      this.spawnSingleWantedUnit(roster[i], i);
    }

    this.wantedLevel = clamped;
    this.wantedState = 'engaging';
    this.wantedMaxTimer = 20 + clamped * 2;
    this.wantedTimer = this.wantedMaxTimer;
    this.wantedReinforceTimer = 0;
    this.wantedContactTimer = 0;

    this.audio.playCrashAlarm();
    this.audio.playWarp();
    this.showBanner(
      fromOrbitChase
        ? `INTERCEPTADORES ORBITAIS ZIRAX (Procurado Nv. ${clamped})! Fuja para a Estação Polaris ou enfrente os caças!`
        : `REFORÇOS ZIRAX NÍVEL ${clamped}: ${WANTED_LEVEL_LABELS[clamped]} (${roster.length} unidades) em combate!`,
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
        this.showBanner('Sinal camuflado na zona segura — forças Zirax perderam sua posição!');
        return;
      }
      this.wantedReinforceTimer = Math.max(0, this.wantedReinforceTimer - dt);
      this.wantedTimer = this.wantedReinforceTimer;
      if (this.wantedReinforceTimer <= 0) {
        this.spawnWantedWave(this.wantedLevel, false);
      }
      return;
    }

    const contactRange = isOrbit ? 72 : 38;
    _vec3B.set(refPos.x, refPos.y + (this.inShip ? 0.6 : 1.35), refPos.z);
    let hasActiveContact = false;
    for (const d of this.drones) {
      if (!d.provoked) continue;
      if (d.group.position.distanceTo(refPos) <= contactRange) {
        if (isOrbit) {
          hasActiveContact = true;
          break;
        }
        _vec3A.set(d.group.position.x, d.group.position.y + (d.grounded ? 1.15 : 0.0), d.group.position.z);
        if (this.world.hasLineOfSight(_vec3A, _vec3B)) {
          hasActiveContact = true;
          break;
        }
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

    // Contact broken (player fled or entered Village / Polaris Station / Base light)
    this.wantedContactTimer += dt;
    if (inSafeHub || this.wantedContactTimer >= 2.2) {
      if (this.wantedState !== 'searching') {
        this.wantedState = 'searching';
        this.wantedMaxTimer = inSafeHub ? 12 : 20 + this.wantedLevel * 2;
        this.wantedTimer = Math.min(this.wantedTimer || this.wantedMaxTimer, this.wantedMaxTimer);
        if (inSafeHub) {
          this.showBanner('Zona Segura detectada! Ocultando rastro das forças Zirax...');
        }
      }
      const decayRate = inSafeHub ? 2.8 : nearBaseLight ? 1.6 : 1.0;
      this.wantedTimer = Math.max(0, this.wantedTimer - dt * decayRate);
      if (this.wantedTimer <= 0) {
        this.resetWantedLevel('Perseguição encerrada — você escapou das forças Zirax!');
        this.emitHud();
      }
    }
  }

  private updateSurvivalAndDrones(dt: number, isNight: boolean) {
    if (this.warningCooldown > 0) this.warningCooldown -= dt;
    if (this.o2AlertCooldown > 0) this.o2AlertCooldown -= dt;
    if (this.thirstAlertCooldown > 0) this.thirstAlertCooldown -= dt;
    if (this.hungerAlertCooldown > 0) this.hungerAlertCooldown -= dt;

    const planet = PLANETS[this.planetId];
    const modDiff = this.modularDifficulty;
    const isOrbit = this.playfield === 'orbit';
    const nearHubO2 = isOrbit
      ? Boolean(this.orbitalStation && this.playerPos.distanceTo(this.orbitalStation.dockPos) <= 28)
      : this.isInsideAnyVillageSafeZone(16);

    const nearO2 =
      this.inShip ||
      nearHubO2 ||
      (!isOrbit && this.isNearCrashPodO2()) ||
      Boolean(this.activeShip?.hasO2Gen && this.isNearAnyShip()) ||
      (!isOrbit && this.world.isNearBlockSet(this.world.o2Generators, this.playerPos.x, this.playerPos.y, this.playerPos.z, 10));
    const nearHydro =
      !isOrbit &&
      this.world.isNearBlockSet(this.world.hydroponics, this.playerPos.x, this.playerPos.y, this.playerPos.z, 9);
    const nearSolar =
      !isOrbit &&
      !isNight &&
      this.world.isNearBlockSet(this.world.solarPanels, this.playerPos.x, this.playerPos.y, this.playerPos.z, 10.5);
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
      // 1. Oxygen (vacuum EVA in orbit drains faster unless inside ship or on Polaris Station)
      const sbVit = this.getActiveSkillBonuses();
      const maxO2 = this.getMaxOxygen();
      if (nearO2) {
        this.oxygen = Math.min(maxO2, this.oxygen + 15 * dt);
      } else if (modDiff.o2DrainMult > 0) {
        const o2Drain = isOrbit ? 1.15 : planet.o2DrainRate;
        this.oxygen = Math.max(0, this.oxygen - o2Drain * modDiff.o2DrainMult * sbVit.o2DrainMult * dt);
        const o2Pct = (this.oxygen / Math.max(1, maxO2)) * 100;
        if (this.oxygen <= 0) {
          this.damagePlayer(
            6.5 * dt,
            isOrbit
              ? 'Oxigênio esgotado no vácuo! Volte à nave ou à Estação Orbital Polaris.'
              : 'Oxigênio esgotado! Volte à cápsula, Cidade, Gerador de O₂ ou minere Gelo.',
            false,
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
              : 'Aviso sonoro: O₂ baixo! Recarregue na Nave, Cidade, Gerador ou Gelo.',
          );
        }
      }

      // 2. Thirst (Sede) & Hunger (Fome)
      const movingHard =
        this.jetpackActive ||
        ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
          Math.hypot(this.playerVel.x, this.playerVel.z) > 3);
      const heatMult =
        !isOrbit && (this.planetId === 'vespera' || this.planetId === 'kronos' || this.planetId === 'solaris')
          ? 1.35
          : 1.0;

      if (nearHydro) {
        this.thirst = Math.min(100, this.thirst + 6.5 * dt);
        this.hunger = Math.min(100, this.hunger + 5.5 * dt);
      } else {
        const thirstDrain =
          (movingHard ? 0.62 : 0.36) * heatMult * modDiff.thirstDrainMult * sbVit.hungerThirstDrainMult;
        const hungerDrain =
          (movingHard ? 0.42 : 0.25) * modDiff.hungerDrainMult * sbVit.hungerThirstDrainMult;
        if (thirstDrain > 0) this.thirst = Math.max(0, this.thirst - thirstDrain * dt);
        if (hungerDrain > 0) this.hunger = Math.max(0, this.hunger - hungerDrain * dt);
      }

      if (modDiff.thirstDrainMult > 0) {
        if (this.thirst <= 0) {
          this.damagePlayer(3.2 * dt, 'Desidratação crítica! Beba Água Purificada (Q) ou compre na Cidade.', false);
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
          this.damagePlayer(2.6 * dt, 'Fome crítica! Coma Ração Espacial (V) ou compre na Cidade.', false);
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

      // Natural health recovery when well-fed, hydrated, and oxygenated
      if (this.oxygen > maxO2 * 0.4 && this.thirst > 60 && this.hunger > 60) {
        this.health = Math.min(maxHp, this.health + (nearO2 ? 4.0 : 1.6) * dt);
      }

      // 3. Suit Energy, Solar Extractor Recharge & Parked Ship Solar Trickle
      if (!this.jetpackActive) {
        const recharge = nearSolar ? 22 : this.inShip ? 18 : 4.2;
        this.energy = Math.min(100, this.energy + recharge * dt);
      }
      if ((nearSolar || (isOrbit && nearHubO2)) && this.miningCharge < 100) {
        this.miningCharge = Math.min(100, this.miningCharge + 14 * dt);
        this.syncHeldToolVisuals();
      }
    }

    if (
      this.activeShip?.hasSolar &&
      (!isNight || isOrbit) &&
      !this.inShip &&
      this.activeShip.orbitalFuel < this.activeShip.maxOrbitalFuel
    ) {
      this.activeShip.orbitalFuel = Math.min(
        this.activeShip.maxOrbitalFuel,
        this.activeShip.orbitalFuel + 1.2 * dt,
      );
    }

    // 4. No Man's Sky-style Wanted Level state machine & Zirax Patrols
    this.updateWantedSystem(dt, nearHubO2, nearLamp && !this.inShip);

    if (!isOrbit && !this.inShip && this.wantedSuppressedTimer <= 0 && this.wantedLevel === 0) {
      this.droneSpawnTimer -= dt;
      if (this.droneSpawnTimer <= 0 && this.drones.length < 3) {
        this.droneSpawnTimer = 15 + Math.random() * 10;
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
        const unit = createDroneModel(this.nextDroneId++, arch);
        this.applyEnemyDifficultyScaling(unit);
        const sy = this.world.getTerrainHeight(sx, sz) + (unit.grounded ? 1.0 : 4.4);
        unit.group.position.set(sx, sy, sz);
        unit.patrolCenter.set(sx, sy, sz);
        unit.provoked = false;
        this.scene.add(unit.group);
        this.drones.push(unit);
      }
    }

    const refCombatPos = this.inShip ? this.shipPos : this.playerPos;
    _vec3B.set(refCombatPos.x, refCombatPos.y + (this.inShip ? 0.6 : 1.35), refCombatPos.z);

    for (let i = this.drones.length - 1; i >= 0; i--) {
      const d = this.drones[i];
      if (!d.grounded) {
        d.ring.rotation.z += dt * (d.provoked ? 3.8 : 1.4);
      }
      d.orbitAngle += dt * (d.provoked ? (d.grounded ? 0.55 : 0.95) : 0.3);

      // Despawn distant surface units as player explores immense terrain (dungeon & orbital site guards stay managed by their updaters)
      const maxDespawnDist = d.provoked && this.wantedLevel > 0 ? 115 : 78;
      if (!isOrbit && !d.dungeonId && !d.orbitalSiteId && d.group.position.distanceTo(this.playerPos) > maxDespawnDist) {
        this.scene.remove(d.group);
        this.drones.splice(i, 1);
        continue;
      }

      // Compute voxel line-of-sight from enemy sensor to player eye/cockpit (blocks shots & sight through terrain/caves/walls)
      _vec3A.set(d.group.position.x, d.group.position.y + (d.grounded ? 1.15 : 0.0), d.group.position.z);
      const hasLineOfSight = isOrbit || this.world.hasLineOfSight(_vec3A, _vec3B);

      // Modular Aggression mode: Aggressive auto-provokes nearby patrols with clear LOS outside safe zones; Passive stays peaceful
      if (modDiff.enemyAggression === 'passive') {
        d.provoked = false;
      } else if (
        modDiff.enemyAggression === 'aggressive' &&
        !d.provoked &&
        this.gameMode !== 'creative' &&
        !nearHubO2
      ) {
        const aggroDist = isOrbit ? 48 : 22;
        if (hasLineOfSight && d.group.position.distanceTo(refCombatPos) <= aggroDist) {
          d.provoked = true;
        }
      }

      if (d.hitFlash > 0) {
        d.hitFlash -= dt;
        d.eyeMat.color.setHex(0xffffff);
        d.eyeMat.emissive.setHex(0xffffff);
      } else if (d.provoked) {
        d.eyeMat.color.setHex(0xf43f5e);
        d.eyeMat.emissive.setHex(0xe11d48);
      } else {
        d.eyeMat.color.setHex(0x38bdf8);
        d.eyeMat.emissive.setHex(0x0284c7);
      }

      const prevX = d.group.position.x;
      const prevZ = d.group.position.z;

      // NEUTRAL / PASSIVE BEHAVIOR: Patrol peacefully
      if (!d.provoked || this.gameMode === 'creative') {
        const patrolRadius = d.dungeonId
          ? 3.2
          : d.archetype === 'zirax_space_drone'
            ? 12
            : d.grounded
              ? 4.8
              : 5.8;
        const patrolX = d.patrolCenter.x + Math.cos(d.orbitAngle) * patrolRadius;
        const patrolZ = d.patrolCenter.z + Math.sin(d.orbitAngle) * patrolRadius;
        const patrolY = d.dungeonId
          ? d.grounded
            ? (d.dungeonFloorY ?? d.patrolCenter.y)
            : (d.dungeonFloorY ?? d.patrolCenter.y) + 2.2 + Math.sin(performance.now() * 0.0025 + d.id) * 0.45
          : d.archetype === 'zirax_space_drone'
            ? d.patrolCenter.y + Math.sin(performance.now() * 0.0018 + d.id) * 3.0
            : d.grounded
              ? this.world.getTerrainHeight(patrolX, patrolZ) + 1.0
              : this.world.getTerrainHeight(patrolX, patrolZ) + 4.2 + Math.sin(performance.now() * 0.0022 + d.id) * 0.6;

        d.group.position.x = THREE.MathUtils.damp(d.group.position.x, patrolX, d.grounded ? 1.8 : 1.4, dt);
        d.group.position.y = THREE.MathUtils.damp(d.group.position.y, patrolY, d.grounded ? 8 : 1.4, dt);
        d.group.position.z = THREE.MathUtils.damp(d.group.position.z, patrolZ, d.grounded ? 1.8 : 1.4, dt);
        d.group.lookAt(
          d.patrolCenter.x + Math.cos(d.orbitAngle + 0.5) * patrolRadius,
          d.grounded ? d.group.position.y : patrolY,
          d.patrolCenter.z + Math.sin(d.orbitAngle + 0.5) * patrolRadius,
        );
        if (d.grounded && d.leftLeg && d.rightLeg) {
          const spd = Math.hypot(d.group.position.x - prevX, d.group.position.z - prevZ) / Math.max(dt, 0.001);
          d.walkPhase += dt * Math.min(8, spd * 2.2);
          const swing = Math.sin(d.walkPhase) * 0.45;
          d.leftLeg.rotation.x = swing;
          d.rightLeg.rotation.x = -swing;
        }
        d.eye.scale.setScalar(1);
        d.eyeMat.emissiveIntensity = 1.4;
        continue;
      }

      // PROVOKED BEHAVIOR (Surface/Orbital patrols vs Underground Dungeon Guardians)
      const targetPos = refCombatPos;
      if (!d.dungeonId && (nearHubO2 || (nearLamp && !this.inShip))) {
        if (!d.grounded && !isOrbit) {
          d.group.position.y += 3.5 * dt;
        }
        continue;
      }

      const engageDist = d.dungeonId
        ? 4.2
        : d.archetype === 'zirax_space_drone'
          ? 16
          : d.grounded
            ? 8.5
            : 7.0;
      let desiredX = targetPos.x + Math.cos(d.orbitAngle) * engageDist;
      let desiredZ = targetPos.z + Math.sin(d.orbitAngle) * engageDist;
      if (d.dungeonId) {
        desiredX = THREE.MathUtils.clamp(desiredX, d.patrolCenter.x - 5.2, d.patrolCenter.x + 5.2);
        desiredZ = THREE.MathUtils.clamp(desiredZ, d.patrolCenter.z - 4.4, d.patrolCenter.z + 4.4);
      }
      const surfaceAtDesired = !isOrbit && !d.dungeonId ? this.world.getTerrainHeight(desiredX, desiredZ) : 0;
      const desiredY = d.dungeonId
        ? d.grounded
          ? (d.dungeonFloorY ?? d.patrolCenter.y)
          : (d.dungeonFloorY ?? d.patrolCenter.y) + 2.2 + Math.sin(performance.now() * 0.004 + d.id) * 0.45
        : d.archetype === 'zirax_space_drone'
          ? targetPos.y + 4.5 + Math.sin(performance.now() * 0.003 + d.id) * 2.5
          : d.grounded
            ? surfaceAtDesired + 1.0
            : Math.max(surfaceAtDesired + 3.0, targetPos.y + 3.0) +
              Math.sin(performance.now() * 0.004 + d.id) * 0.6;

      const chaseRate = d.archetype === 'zirax_mech' ? 1.3 : d.grounded ? 2.0 : 2.3;
      d.group.position.x = THREE.MathUtils.damp(d.group.position.x, desiredX, chaseRate, dt);
      d.group.position.y = THREE.MathUtils.damp(d.group.position.y, desiredY, d.grounded ? 8 : 2.2, dt);
      d.group.position.z = THREE.MathUtils.damp(d.group.position.z, desiredZ, chaseRate, dt);

      // Strictly prevent surface units from clipping underneath terrain into caves/tunnels
      if (!isOrbit && !d.dungeonId && d.archetype !== 'zirax_space_drone') {
        const minSurfaceY =
          this.world.getTerrainHeight(d.group.position.x, d.group.position.z) + (d.grounded ? 0.95 : 2.4);
        if (d.group.position.y < minSurfaceY) {
          d.group.position.y = minSurfaceY;
        }
      }

      d.group.lookAt(targetPos.x, d.grounded ? d.group.position.y : targetPos.y + 1.2, targetPos.z);

      if (d.grounded && d.leftLeg && d.rightLeg) {
        const spd = Math.hypot(d.group.position.x - prevX, d.group.position.z - prevZ) / Math.max(dt, 0.001);
        d.walkPhase += dt * Math.min(10, spd * 2.4);
        const swing = Math.sin(d.walkPhase) * 0.55;
        d.leftLeg.rotation.x = swing;
        d.rightLeg.rotation.x = -swing;
      }

      // Recompute LOS after enemy movement before allowing attack windup or hit
      _vec3A.set(d.group.position.x, d.group.position.y + (d.grounded ? 1.15 : 0.0), d.group.position.z);
      const canSeeTarget = isOrbit || this.world.hasLineOfSight(_vec3A, _vec3B);

      const distToTarget = d.group.position.distanceTo(targetPos);
      const sameElevation = !d.dungeonId || Math.abs(targetPos.y - d.group.position.y) < 5.5;
      const fireRange = d.dungeonId
        ? 13
        : d.archetype === 'zirax_space_drone'
          ? 36
          : d.archetype === 'zirax_mech'
            ? 22
            : 15;
      if (canSeeTarget && sameElevation && distToTarget < fireRange) {
        d.cooldown -= dt;
        if (d.cooldown <= 0.8 && d.cooldown > 0) {
          d.windup = 1 - d.cooldown / 0.8;
          d.eye.scale.setScalar(1 + d.windup * 0.9);
          d.eyeMat.emissiveIntensity = 2 + d.windup * 5;
        } else if (d.cooldown <= 0) {
          d.cooldown = d.archetype === 'zirax_mech' ? 2.8 : 3.2 + Math.random() * 1.1;
          d.windup = 0;
          d.eye.scale.setScalar(1);
          d.eyeMat.emissiveIntensity = 1.8;
          if (canSeeTarget && distToTarget < fireRange - 1.5) {
            const dmg = this.inShip ? Math.round(d.damage * 0.5) : d.damage;
            this.damagePlayer(dmg, `${d.displayName} atacou com pulso de plasma!`, true);
          }
        }
      } else {
        // Target blocked by terrain, cave roof, or base wall: cancel charge & never pre-fire through cover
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
      // True Deep-Space Orbital Lighting: pitch-black cosmos, crisp sun, zero atmospheric fog
      this.sky.group.position.copy(this.playerPos);
      this.sky.sunMesh.position.set(160, 72, -135);
      this.sky.planetGroup.visible = false;
      this.sky.updateAtmosphere(_colorA.setHex(0x01030a), _colorC.setHex(0x01030a), 1.0);
      this.sky.starMat.opacity = 1.0;

      this.sunLight.target.position.set(0, 0, -40);
      this.sunLight.position.set(120, 65, 95);
      this.sunLight.intensity = 1.9;
      this.hemiLight.intensity = 0.46;

      (this.scene.background as THREE.Color).setHex(0x01030a);
      this.fog.color.setHex(0x01030a);
      this.fog.density = 0.00012;
      return false;
    }

    this.sky.planetGroup.visible = true;
    const sunDist = 185;
    this.sky.sunMesh.position.set(cosA * sunDist, sinA * sunDist, -58);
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

    (this.scene.background as THREE.Color).copy(_colorA);
    this.fog.color.copy(_colorA);
    this.fog.density = THREE.MathUtils.lerp(cfg.fogDensity * 0.78, 0.0012, orbitBlend);

    this.sunLight.intensity = 0.28 + dayFactor * 1.48;
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.3 + dayFactor * 0.54, 0.35, orbitBlend);
    const surfaceStarOpacity = THREE.MathUtils.clamp(1.05 - dayFactor * 0.94, 0.08, 0.95);
    this.sky.starMat.opacity = THREE.MathUtils.lerp(surfaceStarOpacity, 1.0, orbitBlend);
    this.sky.planetGroup.rotation.y += 0.00018;

    return sinA < -0.05;
  }

  private updateRemoteAstronauts(dt: number) {
    for (const mesh of this.remoteMeshes.values()) {
      if (!mesh.group.visible) continue;
      const prevX = mesh.group.position.x;
      const prevZ = mesh.group.position.z;

      mesh.group.position.x = THREE.MathUtils.damp(mesh.group.position.x, mesh.targetPos.x, 10, dt);
      mesh.group.position.y = THREE.MathUtils.damp(mesh.group.position.y, mesh.targetPos.y, 10, dt);
      mesh.group.position.z = THREE.MathUtils.damp(mesh.group.position.z, mesh.targetPos.z, 10, dt);

      let diff = mesh.targetYaw - mesh.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      mesh.group.rotation.y += diff * (1 - Math.exp(-10 * dt));

      const moved = Math.hypot(mesh.group.position.x - prevX, mesh.group.position.z - prevZ) / Math.max(dt, 0.001);
      if (moved > 0.4 && !mesh.jetpackActive) {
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

      mesh.jetFlame.visible = mesh.jetpackActive;
    }
  }

  private emitHud() {
    const timeOfDay = this.getTimeOfDay();
    const isNight = Math.sin((timeOfDay - 0.25) * Math.PI * 2) < -0.05;
    const hitDef = this.currentTarget ? BLOCK_DEFS[this.currentTarget.blockId] : null;
    const tierCfg = MINING_TIERS[this.miningTier] || MINING_TIERS[1];
    const levelMineMult =
      getLevelBonuses(this.playerLevel).miningSpeedMult * this.getActiveSkillBonuses().miningSpeedMult;
    const effectiveHardness =
      hitDef && hitDef.hardness > 0
        ? hitDef.hardness / (tierCfg.speedMult * levelMineMult * this.modularDifficulty.miningSpeedMult)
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

    if (!this.inShip && this.phase === 'playing') {
      this.nearbyBuildableShip = this.world.findNearestBuildableShip(
        this.playerPos.x,
        this.playerPos.y,
        this.playerPos.z,
        9.0,
      );
    } else {
      this.nearbyBuildableShip = null;
    }

    const activeShipSummary: ShipSummaryHud | null = this.activeShip
      ? {
          shipClass: this.activeShip.shipClass,
          blockCount: this.activeShip.blocks.length,
          thrusterCount: this.activeShip.thrusterCount,
          jumpDriveCount: this.activeShip.jumpDriveCount,
          cargoPodCount: this.activeShip.cargoPodCount,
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

    const targetInteractable: 'crafting_bench' | 'storage_crate' | null =
      !isOrbit && !this.inShip && this.currentTarget?.blockId === BlockId.CRAFTING_BENCH
        ? 'crafting_bench'
        : !isOrbit && !this.inShip && this.currentTarget?.blockId === BlockId.STORAGE_CRATE
          ? 'storage_crate'
          : null;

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
            targetedEnemy = {
              name: d.displayName,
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
      nearHubO2 ||
      (!isOrbit && this.isNearCrashPodO2()) ||
      Boolean(this.activeShip?.hasO2Gen && this.isNearAnyShip()) ||
      (!isOrbit && this.world.isNearBlockSet(this.world.o2Generators, this.playerPos.x, this.playerPos.y, this.playerPos.z, 10));
    const nearHydroFlag =
      !isOrbit &&
      this.world.isNearBlockSet(this.world.hydroponics, this.playerPos.x, this.playerPos.y, this.playerPos.z, 9);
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

    this.callbacks.onHudUpdate({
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
      activeTool: this.activeTool,
      miningTier: this.miningTier,
      miningCharge: Math.round(this.miningCharge),
      energyCellCount: this.energyCellCount,
      weaponTier: this.weaponTier,
      ammoCount: this.ammoCount,
      playfield: this.playfield,
      canExitAtmosphere,
      canReenterPlanet,
      orbitalTransitionText: this.orbitalTransitionText,
      orbitalWaypoints,
      targetedEnemy,
      wantedLevel: this.wantedLevel,
      wantedState: this.wantedState,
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
      openStorage,
      storageCountOnPlanet,
      villageCoords: [nearestVillage.x, nearestVillage.z],
      orbitalStationCoords: [ORBITAL_STATION_POS.x, ORBITAL_STATION_POS.y, ORBITAL_STATION_POS.z],
      pois,
      markers: this.markers.filter((m) => m.planetId === this.planetId),
      trackedMarkerId: this.trackedMarkerId,
      jetpackActive: this.jetpackActive,
      inShip: this.inShip,
      nearShip: this.isNearAnyShip(),
      nearBaseO2: nearBaseO2Flag,
      nearHydroponics: nearHydroFlag,
      nearSolar:
        !isOrbit &&
        !isNight &&
        this.world.isNearBlockSet(this.world.solarPanels, this.playerPos.x, this.playerPos.y, this.playerPos.z, 10.5),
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
      timeOfDay,
      isNight: isOrbit ? false : isNight,
      altitude: isOrbit ? Math.round(120 + this.playerPos.y) : Math.max(0, Math.round(this.playerPos.y - 11)),
      coords: [Math.round(this.playerPos.x), Math.round(this.playerPos.y), Math.round(this.playerPos.z)],
      yaw: this.yaw,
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
      statusBanner: this.statusBanner,
      lastAutoSaveAt: this.lastAutoSaveAt,
      vitalAlerts,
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

    const timeOfDay = this.getTimeOfDay();
    const isNight = this.updateDayNightCycle(timeOfDay);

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
        if (this.inShip) {
          this.updateSpaceshipPhysics(dt);
        } else {
          this.updatePlayerPhysics(dt);
        }
        this.updateMiningAndTarget(dt);
        this.updateProjectilesAndTools(dt);
        this.updateSurvivalAndDrones(dt, isNight);
        this.updateWorldHubsAndTombs(dt);
      }

      if (this.playfield === 'planet') {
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
        this.coop.sendMove(
          this.playerPos.x,
          this.playerPos.y,
          this.playerPos.z,
          this.yaw,
          this.pitch,
          this.jetpackActive,
          this.inShip,
          this.hotbar[this.selectedSlot],
        );
      }

      if (this.modularShipMesh && !this.inShip) {
        for (const g of this.modularShipMesh.thrusterGlows) {
          g.visible = false;
        }
        for (const r of this.modularShipMesh.jumpRings) {
          r.rotation.y += dt * 0.7;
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

    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= 0.085) {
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
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.saveFullAutoSave(true);
    this.unbindEvents();
    this.exitPointerLock();
    this.coop.disconnect();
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
