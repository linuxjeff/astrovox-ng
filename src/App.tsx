import { useEffect, useRef, useState } from 'react';
import { SkipForward } from 'lucide-react';
import { BlueprintStudioModal } from './components/BlueprintStudioModal';
import { GameHud } from './components/GameHud';
import { InventoryModal } from './components/InventoryModal';
import { LevelBenchModal, ProgressionTab } from './components/LevelBenchModal';
import { CoopModal, CraftModal, PauseModal } from './components/Modals';
import { PlanetaryMapModal } from './components/PlanetaryMapModal';
import { ShipModal } from './components/ShipModal';
import { StorageModal } from './components/StorageModal';
import { TitleScreen } from './components/TitleScreen';
import { TradeModal } from './components/TradeModal';
import { AstroVoxEngine } from './game/engine';
import {
  ChatMessage,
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
  activeTool: 'miner',
  miningTier: 1,
  miningCharge: 100,
  energyCellCount: 1,
  weaponTier: 1,
  ammoCount: 24,
  playfield: 'planet',
  canExitAtmosphere: false,
  canReenterPlanet: false,
  orbitalTransitionText: null,
  orbitalWaypoints: [],
  targetedEnemy: null,
  wantedLevel: 0,
  wantedState: 'clear',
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
    'Etapa 1/4 · Minere Basalto/Regolito/Gelo ou explore Cápsulas (M) para melhorar o Extrator para Nv. 2',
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
  inShip: false,
  nearShip: false,
  nearBaseO2: true,
  nearHydroponics: false,
  nearSolar: false,
  planetId: 'kepler',
  currentBiomeName: 'Planícies Minerais',
  currentBiomeColor: '#38bdf8',
  isUnderground: false,
  timeOfDay: 0.35,
  isNight: false,
  altitude: 2,
  coords: [8, 13, 6],
  yaw: 0.85,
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
  statusBanner: null,
};

type ActiveModalType =
  | 'none'
  | 'inventory'
  | 'storage'
  | 'craft'
  | 'map'
  | 'coop'
  | 'ship'
  | 'blueprints'
  | 'levels'
  | 'trade';

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AstroVoxEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [quality, setQuality] = useState<QualityPreset>(detectInitialQuality);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(detectTouchDevice);
  const [muted, setMuted] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [tilePreviews, setTilePreviews] = useState<Record<number, string>>({});
  const [connected, setConnected] = useState(false);
  const [roomCode, setRoomCode] = useState<string>(getInitialRoomCode);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerInfo[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [activeModal, setActiveModal] = useState<ActiveModalType>('none');
  const [progressionTab, setProgressionTab] = useState<ProgressionTab>('skills');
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
          setActiveModal('craft');
        },
        onOpenStorage: () => {
          setActiveModal('storage');
        },
      },
      detectInitialQuality(),
    );

    engineRef.current = engine;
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
      else if (e.code === 'KeyM') toggleModal('map');
      else if (e.code === 'KeyB') toggleModal('ship');
      else if (e.code === 'KeyN') toggleModal('blueprints');
      else if (e.code === 'KeyL') {
        setProgressionTab('skills');
        toggleModal('levels');
      }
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

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    engineRef.current?.setMuted(next);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#060913]">
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {phase === 'title' && (
        <TitleScreen
          defaultName="Explorador"
          defaultRoom={roomCode}
          quality={quality}
          onChangeQuality={handleQualityChange}
          onStart={(opts) => engineRef.current?.startGame(opts)}
          onContinue={(opts) => engineRef.current?.continueSavedGame(opts)}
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
          muted={muted}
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
          onEatFood={() => engineRef.current?.eatFood()}
          onOpenInventory={() => openModal('inventory')}
          onOpenCraft={() => openModal('craft')}
          onInteractTarget={() => engineRef.current?.triggerPlaceBlock()}
          onOpenBlueprints={() => openModal('blueprints')}
          onOpenMap={() => openModal('map')}
          onOpenShip={() => openModal('ship')}
          onOpenCoop={() => openModal('coop')}
          onPause={() => engineRef.current?.pauseGame()}
          onToggleMute={handleToggleMute}
          onToggleShip={() => engineRef.current?.toggleSpaceshipMode()}
          onEnterOrbit={() => engineRef.current?.enterOrbitPlayfield()}
          onReenterPlanet={() => engineRef.current?.reenterPlanetAtmosphere()}
          onToggleCreativeFly={() => engineRef.current?.toggleCreativeFly()}
          onMountNearbyShip={() => engineRef.current?.mountNearbyBuildableShip()}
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
          nearCraftingBench={hud.nearCraftingBench}
          tilePreviews={tilePreviews}
          onUpdateSlots={(nextSlots) => engineRef.current?.setInventorySlots(nextSlots)}
          onSortBackpack={() => engineRef.current?.sortPlayerInventory()}
          onCraft={(id) => engineRef.current?.craftRecipe(id)}
          onOpenCraft={() => setActiveModal('craft')}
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

      {phase === 'playing' && activeModal === 'trade' && (
        <TradeModal
          hub={tradeHub}
          planetId={hud.planetId}
          gameMode={hud.gameMode}
          credits={hud.credits}
          inventory={hud.inventory}
          tilePreviews={tilePreviews}
          onBuyOffer={(id) => engineRef.current?.buyShopOffer(id)}
          onSellRaw={(blockId, amount) => engineRef.current?.sellRawResource(blockId, amount)}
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

      {phase === 'playing' && activeModal === 'ship' && (
        <ShipModal
          activeShip={hud.activeShip}
          nearbyBuildableShip={hud.nearbyBuildableShip}
          inventory={hud.inventory}
          orbitalFuelCells={hud.orbitalFuelCells}
          jumpFuelCells={hud.jumpFuelCells}
          tilePreviews={tilePreviews}
          onMountNearbyShip={() => engineRef.current?.mountNearbyBuildableShip()}
          onDismantleShip={() => engineRef.current?.dismantleActiveShipForEditing()}
          onRefuelOrbital={() => engineRef.current?.refuelShipOrbital()}
          onRefuelJump={() => engineRef.current?.refuelShipJump()}
          onTransferToShip={(blockId, amount) => engineRef.current?.transferToShipCargo(blockId, amount)}
          onTransferFromShip={(blockId, amount) => engineRef.current?.transferFromShipCargo(blockId, amount)}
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

      {(phase === 'paused' || phase === 'gameover') && (
        <PauseModal
          phase={phase}
          gameMode={hud.gameMode}
          difficulty={hud.difficulty}
          modularDifficulty={hud.modularDifficulty}
          dayCycleMinutes={hud.dayCycleMinutes}
          quality={quality}
          showTouchControls={showTouchControls}
          lastAutoSaveAt={hud.lastAutoSaveAt}
          lastDeathLevelLoss={hud.lastDeathLevelLoss}
          onChangeQuality={handleQualityChange}
          onChangeModularDifficulty={(patch) => engineRef.current?.setModularDifficulty(patch)}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onManualSave={() => engineRef.current?.saveFullAutoSave(false)}
          onResume={() => engineRef.current?.resumeGame()}
          onRespawn={() => engineRef.current?.respawnPlayer()}
          onReturnToTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </div>
  );
}
