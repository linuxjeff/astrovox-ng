import { useEffect, useRef, useState } from 'react';
import { SkipForward } from 'lucide-react';
import { ArsenalModal } from './components/ArsenalModal';
import { BlueprintStudioModal } from './components/BlueprintStudioModal';
import { EcosystemModal } from './components/EcosystemModal';
import { FactionsModal } from './components/FactionsModal';
import { FarmModal, FarmModalTab } from './components/FarmModal';
import { GameHud } from './components/GameHud';
import { InventoryModal } from './components/InventoryModal';
import { LevelBenchModal, ProgressionTab } from './components/LevelBenchModal';
import { CoopModal, CraftModal, PauseModal } from './components/Modals';
import { PlanetaryMapModal } from './components/PlanetaryMapModal';
import { PowerGridModal } from './components/PowerGridModal';
import { ShipModal } from './components/ShipModal';
import { StorageModal } from './components/StorageModal';
import { TitleScreen } from './components/TitleScreen';
import { TradeModal } from './components/TradeModal';
import { TutorialsModal } from './components/TutorialsModal';
import { VolumeMenuModal } from './components/VolumeMenuModal';
import { computeArmorBonuses, createEmptyArmorLoadout } from './game/armor';
import { AudioSettings } from './game/audio';
import { AstroVoxEngine } from './game/engine';
import { createInitialStandings } from './game/factions';
import { createDefaultFarmCalendar, getFarmXpForNextLevel } from './game/farming';
import { createDefaultEcosystemSnapshot, type BubbleId } from './game/synergies';
import { createDefaultTutorialSnapshot, type TutorialActionTarget } from './game/tutorials';
import {
  ChatMessage,
  CLASSIC_GALAXY_SEED,
  DEFAULT_DAY_CYCLE_MINUTES,
  DEFAULT_HOTBAR,
  DEFAULT_MODULAR_DIFFICULTY,
  GamePhase,
  HudSnapshot,
  INVENTORY_SIZE,
  ORBITAL_STATION_POS,
  PLANET_VILLAGES,
  PLANETS,
  QualityPreset,
  RemotePlayerInfo,
  STAR_SYSTEMS,
  VendorHubKind,
} from './game/types';

function detectInitialQuality(): QualityPreset {
  const isSmallOrTouch =
    typeof window !== 'undefined' &&
    (window.innerWidth < 820 || ('ontouchstart' in window && navigator.maxTouchPoints > 0));
  return isSmallOrTouch ? 'low' : 'medium';
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window && navigator.maxTouchPoints > 0;
}

function getInitialRoomCode(): string {
  if (typeof window === 'undefined') return 'ALPHA-01';
  const param = new URLSearchParams(window.location.search).get('room');
  return param ? param.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14) || 'ALPHA-01' : 'ALPHA-01';
}

const INITIAL_HUD: HudSnapshot = {
  activeSaveName: 'Nova Expedição',
  gameMode: 'survival',
  difficulty: 'balanced',
  modularDifficulty: { ...DEFAULT_MODULAR_DIFFICULTY },
  dayCycleMinutes: DEFAULT_DAY_CYCLE_MINUTES,
  creativeFly: false,
  customBlueprints: [],
  playerLevel: 1,
  playerXp: 0,
  xpToNextLevel: 100,
  skillPointsAvailable: 0,
  unlockedSkills: [],
  unlockedTechs: [],
  lastDeathLevelLoss: null,
  angelitas: 0,
  credits: 50,
  factionStandings: createInitialStandings(),
  activeMissions: [],
  completedMissionsCount: 0,
  tradeCargo: {},
  currentSystemId: 'kepler_sys',
  maxHealth: 100,
  health: 100,
  oxygen: 60,
  maxOxygen: 60,
  o2TankTier: 1,
  thirst: 100,
  hunger: 100,
  energy: 100,
  waterCount: 2,
  foodCount: 2,
  o2TankCount: 2,
  plantedCropCount: 0,
  matureCropCount: 0,
  targetedCrop: null,
  farm: {
    calendar: createDefaultFarmCalendar(),
    xpToNextLevel: getFarmXpForNextLevel(1),
    cropsOnPlanet: [],
    animalsOnPlanet: [],
    artisanMachines: [],
    pantry: [],
    kegBlockCount: 0,
    shippingBinCount: 0,
    sprinklerCount: 0,
    scarecrowCount: 0,
    readyCount: 0,
    targetedAnimal: null,
  },
  activeTool: 'miner',
  holdingMultitool: false,
  miningTier: 0,
  miningCharge: 100,
  energyCellCount: 0,
  weaponTier: 1,
  ammoCount: 0,
  weaponsArsenal: [],
  equippedWeaponId: null,
  armorLoadout: createEmptyArmorLoadout(),
  armorBonuses: computeArmorBonuses(createEmptyArmorLoadout()),
  breathableAtmosphere: true,
  climateLabel: 'Temperado · 22°C',
  playfield: 'planet',
  canExitAtmosphere: false,
  canReenterPlanet: false,
  orbitalTransitionText: null,
  orbitalWaypoints: [],
  targetedEnemy: null,
  wantedLevel: 0,
  wantedState: 'clear',
  wantedFactionId: null,
  wantedTimer: 0,
  wantedMaxTimer: 22,
  wantedHostilesRemaining: 0,
  orbitalFuelCells: 0,
  jumpFuelCells: 0,
  hasBuiltShip: false,
  activeShip: null,
  nearbyBuildableShip: null,
  inOrbit: false,
  shipCoords: null,
  missionObjective:
    'Etapa 1/5 · Colete 4 Basalto e 4 Regolito à mão (Clique Esq.) e fabrique a Multiferramenta Nv. 1 em C',
  introCaption: null,
  nearLootPoi: null,
  nearDungeonVault: null,
  nearOrbitalSite: null,
  activeDungeon: null,
  dungeons: [],
  villages: [],
  orbitalSites: [],
  lastAutoSaveAt: null,
  vitalAlerts: { oxygen: 'ok', thirst: 'ok', hunger: 'ok' },
  nearTomb: null,
  tombs: [],
  nearVendor: null,
  nearLevelBench: false,
  nearCraftingBench: false,
  targetInteractable: null,
  openStorage: null,
  storageCountOnPlanet: 0,
  villageCoords: [PLANET_VILLAGES.kepler.x, PLANET_VILLAGES.kepler.z],
  orbitalStationCoords: [ORBITAL_STATION_POS.x, ORBITAL_STATION_POS.y, ORBITAL_STATION_POS.z],
  pois: [],
  markers: [],
  trackedMarkerId: null,
  jetpackActive: false,
  jetpackMaxDurationSec: 1.5,
  jetpackRemainingSec: 1.5,
  spaceBoosterActive: false,
  inShip: false,
  inShipInterior: false,
  shipInteriorPrompt: null,
  boardedShip: null,
  nearRemoteShipName: null,
  nearShip: false,
  nearBaseO2: true,
  nearHydroponics: false,
  nearSolar: false,
  powerGrid: {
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
    batteryKwh: 0,
    maxBatteryKwh: 120,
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
    fissionTempC: 24,
    fissionWaterCooled: false,
    coalSteamBoost: false,
    fusionIgnited: false,
    windSpeedPct: 0,
    sunEfficiencyPct: 0,
  },
  galaxySeed: CLASSIC_GALAXY_SEED,
  planetId: 'kepler',
  currentBiomeName: 'Planícies Minerais',
  currentBiomeColor: '#38bdf8',
  isUnderground: false,
  inWater: false,
  isUnderwater: false,
  canCollectWater: false,
  timeOfDay: 0.35,
  isNight: false,
  altitude: 2,
  coords: [8, 13, 6],
  yaw: 0.85,
  shipPitchDeg: 0,
  shipRollDeg: 0,
  shipSpeed: 0,
  invertShipPitchY: false,
  gamepadConnected: false,
  gamepadName: null,
  selectedSlot: 0,
  hotbar: [...DEFAULT_HOTBAR],
  inventorySlots: Array.from({ length: INVENTORY_SIZE }, () => null),
  inventory: {},
  targetBlockName: null,
  targetRequiredTier: 1,
  miningProgress: 0,
  pointerLocked: false,
  fps: 60,
  dronesNearby: 0,
  inDangerMusic: false,
  damageFlash: 0,
  damageIndicators: [],
  statusBanner: null,
  ecosystem: createDefaultEcosystemSnapshot(),
  tutorials: createDefaultTutorialSnapshot(),
};

type ActiveModalType =
  | 'none'
  | 'inventory'
  | 'storage'
  | 'craft'
  | 'power'
  | 'map'
  | 'coop'
  | 'ship'
  | 'blueprints'
  | 'levels'
  | 'trade'
  | 'arsenal'
  | 'factions'
  | 'farm'
  | 'ecosystem'
  | 'tutorials'
  | 'volume';

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AstroVoxEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [quality, setQuality] = useState<QualityPreset>(detectInitialQuality);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(detectTouchDevice);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    muted: false,
    masterVolume: 0.85,
    musicEnabled: true,
    musicVolume: 0.62,
    sfxEnabled: true,
    sfxVolume: 0.85,
  });

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [tilePreviews, setTilePreviews] = useState<Record<number, string>>({});
  const [connected, setConnected] = useState(false);
  const [roomCode, setRoomCode] = useState<string>(getInitialRoomCode);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerInfo[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [activeModal, setActiveModal] = useState<ActiveModalType>('none');
  const [progressionTab, setProgressionTab] = useState<ProgressionTab>('skills');
  const [farmTab, setFarmTab] = useState<FarmModalTab>('crops');
  const [craftInitialTab, setCraftInitialTab] = useState<
    'farm' | 'armor' | 'gear' | 'energy' | 'ship' | undefined
  >(undefined);
  const [tradeHub, setTradeHub] = useState<VendorHubKind>('village');

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new AstroVoxEngine(
      host,
      {
        onHudUpdate: (snap) => setHud(snap),
        onPhaseChange: (nextPhase) => {
          setPhase(nextPhase);
          if (nextPhase !== 'playing') setActiveModal('none');
        },
        onNetworkUpdate: (info) => {
          setConnected(info.connected);
          setRoomCode(info.roomCode);
          setRemotePlayers(info.players);
        },
        onChatUpdate: (msgs) => setChat(msgs),
        onTilePreviewsReady: (previews) => setTilePreviews(previews),
        onOpenTrade: (hub) => {
          setTradeHub(hub);
          setActiveModal('trade');
        },
        onOpenLevelBench: () => {
          setProgressionTab('xp');
          setActiveModal('levels');
        },
        onOpenCraft: () => {
          setCraftInitialTab(undefined);
          setActiveModal('craft');
        },
        onOpenStorage: () => {
          setActiveModal('storage');
        },
        onOpenPowerGrid: () => {
          setActiveModal('power');
        },
        onOpenShipModal: () => {
          setActiveModal('ship');
        },
        onOpenFarm: (tab) => {
          setFarmTab(tab ?? 'crops');
          setActiveModal('farm');
        },
      },
      detectInitialQuality(),
    );

    engineRef.current = engine;
    setAudioSettings(engine.getAudioSettings());
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      const toggleModal = (target: ActiveModalType) => {
        e.preventDefault();
        setActiveModal((prev) => {
          const next = prev === target ? 'none' : target;
          if (prev === 'storage' && next !== 'storage') {
            engineRef.current?.closeOpenStorage();
          }
          if (next !== 'none') engineRef.current?.exitPointerLock();
          else engineRef.current?.requestPointerLock();
          return next;
        });
      };

      if (e.code === 'KeyI') toggleModal('inventory');
      else if (e.code === 'KeyC') toggleModal('craft');
      else if (e.code === 'KeyP') toggleModal('power');
      else if (e.code === 'KeyM') toggleModal('map');
      else if (e.code === 'KeyB') toggleModal('ship');
      else if (e.code === 'KeyN') toggleModal('blueprints');
      else if (e.code === 'KeyL') {
        setProgressionTab('skills');
        toggleModal('levels');
      }
      else if (e.code === 'KeyK') toggleModal('arsenal');
      else if (e.code === 'KeyJ') toggleModal('factions');
      else if (e.code === 'KeyU') {
        setFarmTab('crops');
        toggleModal('farm');
      }
      else if (e.code === 'KeyY') toggleModal('ecosystem');
      else if (e.code === 'F1') toggleModal('tutorials');
      else if (e.code === 'KeyT') toggleModal('coop');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase]);

  const openModal = (modal: Exclude<ActiveModalType, 'none' | 'trade' | 'storage'>) => {
    engineRef.current?.exitPointerLock();
    setActiveModal(modal);
  };

  const openTrade = (hub: VendorHubKind) => {
    engineRef.current?.exitPointerLock();
    setTradeHub(hub);
    setActiveModal('trade');
  };

  const closeModal = () => {
    if (activeModal === 'storage') {
      engineRef.current?.closeOpenStorage();
    }
    setActiveModal('none');
    engineRef.current?.requestPointerLock();
  };

  const handleQualityChange = (q: QualityPreset) => {
    setQuality(q);
    engineRef.current?.setQuality(q);
  };

  const syncAudioState = () => {
    if (engineRef.current) {
      setAudioSettings(engineRef.current.getAudioSettings());
    }
  };

  const handleToggleMute = () => {
    engineRef.current?.setMuted(!audioSettings.muted);
    syncAudioState();
  };

  const handleChangeMasterVolume = (vol: number) => {
    engineRef.current?.setMasterVolume(vol);
    syncAudioState();
  };

  const handleToggleMusic = () => {
    engineRef.current?.setMusicEnabled(!audioSettings.musicEnabled);
    syncAudioState();
  };

  const handleChangeMusicVolume = (vol: number) => {
    engineRef.current?.setMusicVolume(vol);
    syncAudioState();
  };

  const handleToggleSfx = () => {
    engineRef.current?.setSfxEnabled(!audioSettings.sfxEnabled);
    syncAudioState();
  };

  const handleChangeSfxVolume = (vol: number) => {
    engineRef.current?.setSfxVolume(vol);
    syncAudioState();
  };

  const handleTestSfx = () => {
    engineRef.current?.playVolumeTest();
  };

  const handleResetAudio = () => {
    engineRef.current?.resetAudioDefaults();
    syncAudioState();
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#060913]">
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {phase === 'title' && (
        <TitleScreen
          defaultName="Explorador"
          defaultRoom={roomCode}
          quality={quality}
          audio={audioSettings}
          onChangeQuality={handleQualityChange}
          onToggleMute={handleToggleMute}
          onChangeMasterVolume={handleChangeMasterVolume}
          onToggleMusic={handleToggleMusic}
          onChangeMusicVolume={handleChangeMusicVolume}
          onToggleSfx={handleToggleSfx}
          onChangeSfxVolume={handleChangeSfxVolume}
          onTestSfx={handleTestSfx}
          onResetAudio={handleResetAudio}
          onStart={(opts) => engineRef.current?.startGame(opts)}
          onContinue={(opts) => {
            void engineRef.current?.continueSavedGame(opts);
          }}
        />
      )}

      {/* Cinematic Crash-Landing Intro Overlay */}
      {phase === 'intro' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
          <div className="w-full h-14 bg-black/85 flex items-center justify-between px-5 sm:px-8">
            <span className="font-display text-xs tracking-widest text-amber-400">
              REENTRADA ORBITAL · AKUA-442 (KEPLER)
            </span>
            <button
              type="button"
              onClick={() => engineRef.current?.skipIntro()}
              className="pointer-events-auto px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Pular Cena
            </button>
          </div>

          <div className="w-full py-5 px-6 bg-black/85 flex flex-col items-center justify-center text-center">
            <p className="font-display font-bold text-base sm:text-xl text-slate-100 tracking-wide">
              {hud.introCaption || 'Entrando na atmosfera...'}
            </p>
          </div>
        </div>
      )}

      {phase === 'playing' && (
        <GameHud
          hud={hud}
          tilePreviews={tilePreviews}
          connected={connected}
          roomCode={roomCode}
          onlineCount={remotePlayers.length + 1}
          muted={audioSettings.muted}
          musicEnabled={audioSettings.musicEnabled}
          showTouchControls={showTouchControls}
          onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
          onSelectTool={(mode) => engineRef.current?.setActiveTool(mode)}
          onReloadCell={() => engineRef.current?.reloadMiningCell()}
          onCollectPoi={() => engineRef.current?.collectNearestPoi()}
          onCollectDungeonVault={() => engineRef.current?.collectNearestDungeonVault()}
          onCollectOrbitalSite={() => engineRef.current?.collectNearestOrbitalSite()}
          onRecoverTomb={() => engineRef.current?.recoverNearestTomb()}
          onOpenTrade={(hub) => openTrade(hub)}
          onOpenLevelBench={() => {
            setProgressionTab('skills');
            openModal('levels');
          }}
          onDrinkWater={() => engineRef.current?.drinkWater()}
          onCollectWater={() => engineRef.current?.collectWaterFromWorld()}
          onEatFood={() => engineRef.current?.eatFood()}
          onUseO2Tank={() => engineRef.current?.useO2Tank()}
          onInteractCrop={() => engineRef.current?.tryInteractTargetedCrop()}
          onInteractAnimal={() => engineRef.current?.tryInteractTargetedAnimal()}
          onOpenInventory={() => openModal('inventory')}
          onOpenArsenal={() => openModal('arsenal')}
          onOpenFactions={() => openModal('factions')}
          onOpenFarm={() => {
            setFarmTab('crops');
            openModal('farm');
          }}
          onOpenEcosystem={() => openModal('ecosystem')}
          onOpenTutorials={() => openModal('tutorials')}
          onClaimTutorialQuest={(questId) => engineRef.current?.claimTutorialQuest(questId)}
          onOpenCraft={() => {
            setCraftInitialTab(undefined);
            openModal('craft');
          }}
          onInteractTarget={() => engineRef.current?.triggerPlaceBlock()}
          onOpenBlueprints={() => openModal('blueprints')}
          onOpenPowerGrid={() => openModal('power')}
          onOpenMap={() => openModal('map')}
          onOpenShip={() => openModal('ship')}
          onOpenCoop={() => openModal('coop')}
          onPause={() => engineRef.current?.pauseGame()}
          onOpenVolumeMenu={() => openModal('volume')}
          onToggleMusic={handleToggleMusic}
          onToggleShip={() => engineRef.current?.toggleSpaceshipMode()}
          onEnterShipInterior={() => engineRef.current?.enterShipInterior()}
          onExitShipInterior={() => engineRef.current?.exitShipInteriorToWorld()}
          onShipInteriorInteract={() => engineRef.current?.triggerShipInteriorInteract()}
          onEnterOrbit={() => engineRef.current?.enterOrbitPlayfield()}
          onReenterPlanet={() => engineRef.current?.reenterPlanetAtmosphere()}
          onToggleCreativeFly={() => engineRef.current?.toggleCreativeFly()}
          onMountNearbyShip={() => engineRef.current?.mountNearbyBuildableShip()}
          onToggleInvertShipPitchY={() => engineRef.current?.toggleInvertShipPitchY()}
          onTouchMove={(x, z) => engineRef.current?.setTouchMove(x, z)}
          onLookDelta={(dx, dy) => engineRef.current?.applyLookDelta(dx, dy)}
          onTouchMine={(held) => engineRef.current?.setTouchMining(held)}
          onTouchPlace={() => engineRef.current?.triggerPlaceBlock()}
          onTouchJump={(held) => engineRef.current?.setTouchJump(held)}
        />
      )}

      {phase === 'playing' && activeModal === 'inventory' && (
        <InventoryModal
          gameMode={hud.gameMode}
          slots={hud.inventorySlots}
          selectedSlot={hud.selectedSlot}
          inventory={hud.inventory}
          weaponsArsenal={hud.weaponsArsenal}
          miningTier={hud.miningTier}
          miningCharge={hud.miningCharge}
          armorLoadout={hud.armorLoadout}
          armorBonuses={hud.armorBonuses}
          nearCraftingBench={hud.nearCraftingBench}
          tilePreviews={tilePreviews}
          onUpdateSlots={(nextSlots) => engineRef.current?.setInventorySlots(nextSlots)}
          onSortBackpack={() => engineRef.current?.sortPlayerInventory()}
          onEquipArmorSlot={(slotIdx) => engineRef.current?.equipArmorFromSlot(slotIdx)}
          onUnequipArmorSlot={(slot) => engineRef.current?.unequipArmorSlot(slot)}
          onRepairArmorSlot={(slot) => engineRef.current?.repairArmorSlot(slot)}
          onCraft={(id) => engineRef.current?.craftRecipe(id)}
          onOpenCraft={() => setActiveModal('craft')}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'arsenal' && (
        <ArsenalModal
          gameMode={hud.gameMode}
          weapons={hud.weaponsArsenal}
          equippedWeaponId={hud.equippedWeaponId}
          inventorySlots={hud.inventorySlots}
          inventory={hud.inventory}
          ammoCount={hud.ammoCount}
          weaponTier={hud.weaponTier}
          onEquipWeapon={(id) => engineRef.current?.equipWeapon(id)}
          onRepairWeapon={(id) => engineRef.current?.repairWeapon(id)}
          onScrapWeapon={(id) => engineRef.current?.scrapWeapon(id)}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'storage' && hud.openStorage && (
        <StorageModal
          storage={hud.openStorage}
          playerSlots={hud.inventorySlots}
          selectedSlot={hud.selectedSlot}
          tilePreviews={tilePreviews}
          onUpdateBoth={(key, nextStorage, nextPlayer) =>
            engineRef.current?.updateStorageAndInventory(key, nextStorage, nextPlayer)
          }
          onRenameStorage={(key, name) => engineRef.current?.renameStorage(key, name)}
          onSortStorage={(key) => engineRef.current?.sortStorage(key)}
          onQuickStack={(key) => engineRef.current?.quickStackToStorage(key)}
          onSortBackpack={() => engineRef.current?.sortPlayerInventory()}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'levels' && (
        <LevelBenchModal
          gameMode={hud.gameMode}
          playerLevel={hud.playerLevel}
          playerXp={hud.playerXp}
          xpToNextLevel={hud.xpToNextLevel}
          skillPointsAvailable={hud.skillPointsAvailable}
          unlockedSkills={hud.unlockedSkills}
          unlockedTechs={hud.unlockedTechs}
          angelitas={hud.angelitas}
          initialTab={progressionTab}
          onConvertAngelitas={(count) => engineRef.current?.convertAngelitasToXp(count)}
          onUnlockSkill={(skillId) => engineRef.current?.unlockSkill(skillId)}
          onResetSkills={() => engineRef.current?.resetSkills()}
          onUnlockTech={(techId) => engineRef.current?.unlockTech(techId)}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'factions' && (
        <FactionsModal
          open
          standings={hud.factionStandings}
          activeMissions={hud.activeMissions}
          completedMissionsCount={hud.completedMissionsCount}
          currentControllingFaction={
            (STAR_SYSTEMS[hud.currentSystemId] ?? STAR_SYSTEMS.kepler_sys).controllingFaction
          }
          onAcceptMission={(id) => engineRef.current?.acceptMission(id)}
          onAbandonMission={(id) => engineRef.current?.abandonMission(id)}
          onClaimMission={(id) => engineRef.current?.claimMission(id)}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'farm' && (
        <FarmModal
          open
          initialTab={farmTab}
          hud={hud}
          onClose={closeModal}
          onBuySeed={(cropId, qty) => engineRef.current?.buyFarmSeed(cropId, qty)}
          onAdoptAnimal={(species, name) => engineRef.current?.adoptFarmAnimal(species, name)}
          onPetAnimal={(id) => engineRef.current?.petFarmAnimal(id)}
          onFeedAnimal={(id) => engineRef.current?.feedFarmAnimal(id)}
          onCollectAnimal={(id) => engineRef.current?.collectFarmAnimalProduce(id)}
          onStartArtisan={(mId, pId, q) => engineRef.current?.startArtisanProcess(mId, pId, q)}
          onCollectArtisan={(mId) => engineRef.current?.collectArtisanOutput(mId)}
          onSellProduce={(pId, q, c) => engineRef.current?.sellFarmProduce(pId, q, c)}
          onShipAll={() => engineRef.current?.shipAllFarmProduce()}
          onAdvanceDay={() => engineRef.current?.advanceFarmDay(false)}
          onHarvestAll={() => engineRef.current?.harvestAllMatureCropsOnPlanet()}
          onWaterAll={() => engineRef.current?.waterAllCropsWithCan()}
          onOpenCraftFarm={() => {
            setCraftInitialTab('farm');
            setActiveModal('craft');
          }}
        />
      )}

      {phase === 'playing' && activeModal === 'ecosystem' && (
        <EcosystemModal
          hud={hud}
          onClose={closeModal}
          onOpenTutorials={() => setActiveModal('tutorials')}
          onJumpToBubble={(bubbleId: BubbleId) => {
            if (bubbleId === 'survival_farm') {
              setFarmTab('crops');
              setActiveModal('farm');
            } else if (bubbleId === 'industry_power') {
              setActiveModal('power');
            } else if (bubbleId === 'combat_loot') {
              setActiveModal('arsenal');
            } else if (bubbleId === 'diplomacy_economy') {
              setActiveModal('factions');
            } else if (bubbleId === 'ships_galaxy') {
              setActiveModal('ship');
            }
          }}
        />
      )}

      {phase === 'playing' && activeModal === 'tutorials' && (
        <TutorialsModal
          hud={hud}
          onClose={closeModal}
          onClaimQuest={(questId) => engineRef.current?.claimTutorialQuest(questId)}
          onPinQuest={(questId) => engineRef.current?.pinTutorialQuest(questId)}
          onOpenEcosystem={() => setActiveModal('ecosystem')}
          onRunAction={(target: TutorialActionTarget) => {
            if (target === 'craft') {
              setCraftInitialTab(undefined);
              setActiveModal('craft');
            } else if (target === 'craft_farm') {
              setCraftInitialTab('farm');
              setActiveModal('craft');
            } else if (target === 'craft_armor') {
              setCraftInitialTab('armor');
              setActiveModal('craft');
            } else if (target === 'farm') {
              setFarmTab('crops');
              setActiveModal('farm');
            } else if (target === 'power') {
              setActiveModal('power');
            } else if (target === 'arsenal') {
              setActiveModal('arsenal');
            } else if (target === 'inventory') {
              setActiveModal('inventory');
            } else if (target === 'levels') {
              setProgressionTab('tech');
              setActiveModal('levels');
            } else if (target === 'factions') {
              setActiveModal('factions');
            } else if (target === 'map') {
              setActiveModal('map');
            } else if (target === 'ship') {
              setActiveModal('ship');
            } else if (target === 'ecosystem') {
              setActiveModal('ecosystem');
            }
          }}
        />
      )}

      {phase === 'playing' && activeModal === 'trade' && (
        <TradeModal
          hub={tradeHub}
          planetId={hud.planetId}
          currentSystemId={hud.currentSystemId}
          gameMode={hud.gameMode}
          credits={hud.credits}
          inventory={hud.inventory}
          tradeCargo={hud.tradeCargo}
          factionStandings={hud.factionStandings}
          tilePreviews={tilePreviews}
          onBuyOffer={(id) => engineRef.current?.buyShopOffer(id)}
          onSellRaw={(blockId, amount) => engineRef.current?.sellRawResource(blockId, amount)}
          onBuyCommodity={(id, qty) => engineRef.current?.buyCommodity(id, qty)}
          onSellCommodity={(id, qty) => engineRef.current?.sellCommodity(id, qty)}
          onOpenLevelBench={() => {
            setProgressionTab('tech');
            setActiveModal('levels');
          }}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'craft' && (
        <CraftModal
          gameMode={hud.gameMode}
          nearCraftingBench={hud.nearCraftingBench}
          customBlueprints={hud.customBlueprints}
          inventory={hud.inventory}
          waterCount={hud.waterCount}
          foodCount={hud.foodCount}
          ammoCount={hud.ammoCount}
          energyCellCount={hud.energyCellCount}
          orbitalFuelCells={hud.orbitalFuelCells}
          jumpFuelCells={hud.jumpFuelCells}
          miningTier={hud.miningTier}
          weaponTier={hud.weaponTier}
          o2TankTier={hud.o2TankTier}
          hasBuiltShip={hud.hasBuiltShip}
          angelitas={hud.angelitas}
          unlockedTechs={hud.unlockedTechs}
          tilePreviews={tilePreviews}
          onCraft={(id) => engineRef.current?.craftRecipe(id)}
          onUnlockTech={(techId) => engineRef.current?.unlockTech(techId)}
          onOpenTechTree={() => {
            setProgressionTab('tech');
            setActiveModal('levels');
          }}
          onDeployBlueprint={(id) => engineRef.current?.deployBlueprint(id)}
          onDeleteBlueprint={(id) => engineRef.current?.deleteCustomBlueprint(id)}
          onOpenBlueprintStudio={() => setActiveModal('blueprints')}
          onOpenInventory={() => setActiveModal('inventory')}
          onEquipBlock={(id) => engineRef.current?.assignHotbarBlock(id)}
          initialTab={craftInitialTab}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'blueprints' && (
        <BlueprintStudioModal
          gameMode={hud.gameMode}
          customBlueprints={hud.customBlueprints}
          inventory={hud.inventory}
          activeShip={hud.activeShip}
          nearbyBuildableShip={hud.nearbyBuildableShip}
          onSaveActiveShip={(name) => engineRef.current?.saveActiveShipAsBlueprint(name)}
          onSaveStructure={(name) => engineRef.current?.saveTargetedStructureAsBlueprint(name)}
          onDeployBlueprint={(id) => engineRef.current?.deployBlueprint(id)}
          onDeleteBlueprint={(id) => engineRef.current?.deleteCustomBlueprint(id)}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'power' && (
        <PowerGridModal
          hud={hud}
          onLoadFuel={(kind) => engineRef.current?.loadPowerFuel(kind)}
          onRunElectrolyzer={(output) => engineRef.current?.runElectrolyzer(output)}
          onToggleSignalGroup={(target, group) => engineRef.current?.toggleSignalGroup(target, group)}
          onOpenCraft={() => setActiveModal('craft')}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'ship' && (
        <ShipModal
          activeShip={hud.activeShip}
          nearbyBuildableShip={hud.nearbyBuildableShip}
          inShipInterior={hud.inShipInterior}
          inventory={hud.inventory}
          orbitalFuelCells={hud.orbitalFuelCells}
          jumpFuelCells={hud.jumpFuelCells}
          tilePreviews={tilePreviews}
          onMountNearbyShip={() => engineRef.current?.mountNearbyBuildableShip()}
          onEnterShipInterior={() => engineRef.current?.enterShipInterior()}
          onOpenPowerGrid={() => setActiveModal('power')}
          onDismantleShip={() => engineRef.current?.dismantleActiveShipForEditing()}
          onRefuelOrbital={() => engineRef.current?.refuelShipOrbital()}
          onRefuelJump={() => engineRef.current?.refuelShipJump()}
          onTransferToShip={(blockId, amount) => engineRef.current?.transferToShipCargo(blockId, amount)}
          onTransferFromShip={(blockId, amount) => engineRef.current?.transferFromShipCargo(blockId, amount)}
          onToggleSignalGroup={(group) => engineRef.current?.toggleSignalGroup('ship', group)}
          onOpenCraft={() => setActiveModal('craft')}
          onOpenMap={() => setActiveModal('map')}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'map' && (
        <PlanetaryMapModal
          gameMode={hud.gameMode}
          playfield={hud.playfield}
          orbitalWaypoints={hud.orbitalWaypoints}
          orbitalSites={hud.orbitalSites}
          galaxySeed={hud.galaxySeed}
          currentPlanet={hud.planetId}
          playerCoords={hud.coords}
          playerYaw={hud.yaw}
          hasBuiltShip={hud.hasBuiltShip}
          activeShip={hud.activeShip}
          shipCoords={hud.shipCoords}
          tombs={hud.tombs}
          villageCoords={hud.villageCoords}
          villages={hud.villages}
          orbitalStationCoords={hud.orbitalStationCoords}
          pois={hud.pois}
          dungeons={hud.dungeons}
          markers={hud.markers}
          trackedMarkerId={hud.trackedMarkerId}
          remotePlayers={remotePlayers}
          sampleTerrainHeight={(wx, wz) => engineRef.current?.sampleTerrainHeight(wx, wz) ?? 11}
          sampleBiomeTint={(wx, wz) =>
            engineRef.current?.sampleBiomeSurfaceTint(wx, wz) ?? PLANETS[hud.planetId].surfaceTint
          }
          onAddMarker={(label, x, z, color, icon) =>
            engineRef.current?.addMarker(label, x, z, color, icon)
          }
          onRemoveMarker={(id) => engineRef.current?.removeMarker(id)}
          onTrackMarker={(id) => engineRef.current?.setTrackedMarker(id)}
          onTravelPlanet={(id) => engineRef.current?.travelToPlanet(id)}
          onReenterPlanet={() => engineRef.current?.reenterPlanetAtmosphere()}
          onOpenCraft={() => setActiveModal('craft')}
          onOpenShipPanel={() => setActiveModal('ship')}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'coop' && (
        <CoopModal
          connected={connected}
          roomCode={roomCode}
          players={remotePlayers}
          chat={chat}
          onSwitchRoom={(code, online) => engineRef.current?.switchCoopRoom(code, online)}
          onSendChat={(text) => engineRef.current?.sendChat(text)}
          onClose={closeModal}
        />
      )}

      {phase === 'playing' && activeModal === 'volume' && (
        <VolumeMenuModal
          audio={audioSettings}
          inDangerMusic={hud.inDangerMusic}
          onToggleMute={handleToggleMute}
          onChangeMasterVolume={handleChangeMasterVolume}
          onToggleMusic={handleToggleMusic}
          onChangeMusicVolume={handleChangeMusicVolume}
          onToggleSfx={handleToggleSfx}
          onChangeSfxVolume={handleChangeSfxVolume}
          onTestSfx={handleTestSfx}
          onResetDefaults={handleResetAudio}
          onClose={closeModal}
        />
      )}

      {(phase === 'paused' || phase === 'gameover') && (
        <PauseModal
          phase={phase}
          activeSaveName={hud.activeSaveName}
          gameMode={hud.gameMode}
          difficulty={hud.difficulty}
          modularDifficulty={hud.modularDifficulty}
          dayCycleMinutes={hud.dayCycleMinutes}
          quality={quality}
          audio={audioSettings}
          showTouchControls={showTouchControls}
          invertShipPitchY={hud.invertShipPitchY}
          gamepadConnected={hud.gamepadConnected}
          gamepadName={hud.gamepadName}
          lastAutoSaveAt={hud.lastAutoSaveAt}
          lastDeathLevelLoss={hud.lastDeathLevelLoss}
          onChangeQuality={handleQualityChange}
          onToggleMute={handleToggleMute}
          onChangeMasterVolume={handleChangeMasterVolume}
          onToggleMusic={handleToggleMusic}
          onChangeMusicVolume={handleChangeMusicVolume}
          onToggleSfx={handleToggleSfx}
          onChangeSfxVolume={handleChangeSfxVolume}
          onTestSfx={handleTestSfx}
          onResetAudio={handleResetAudio}
          onChangeModularDifficulty={(patch) => engineRef.current?.setModularDifficulty(patch)}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onToggleInvertShipPitchY={() => engineRef.current?.toggleInvertShipPitchY()}
          onManualSave={() => engineRef.current?.saveFullAutoSave(false)}
          onSaveAsNewSlot={() => engineRef.current?.saveAsNewSlot()}
          onResume={() => engineRef.current?.resumeGame()}
          onRespawn={(optionId) => engineRef.current?.respawnPlayer(optionId)}
          onReturnToTitle={() => engineRef.current?.returnToTitle()}
          respawnOptions={hud.respawnOptions}
        />
      )}
    </div>
  );
}
