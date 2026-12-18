import React, { useEffect, useState } from 'react';
import {
  CloudRain,
  Coins,
  Droplets,
  Flame,
  Heart,
  Moon,
  Package,
  RefreshCw,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Wine,
  X,
} from 'lucide-react';
import {
  ALL_ANIMAL_SPECIES,
  ALL_CROP_IDS,
  computeProduceSellPrice,
  CROP_DEFS,
  CropId,
  CropQuality,
  DAYS_PER_SEASON,
  FARM_ANIMAL_SPECS,
  FARM_PRODUCE_DEFS,
  FARM_SEASONS,
  FarmAnimalSpecies,
  FarmProduceId,
  getAnimalHearts,
  QUALITY_META,
  WEATHER_META,
} from '../game/farming';
import { HudSnapshot } from '../game/types';

export type FarmModalTab = 'crops' | 'animals' | 'artisan' | 'shipping';

interface FarmModalProps {
  open: boolean;
  initialTab: FarmModalTab;
  hud: HudSnapshot;
  onClose: () => void;
  onBuySeed: (cropId: CropId, qty: number) => void;
  onAdoptAnimal: (species: FarmAnimalSpecies, customName?: string) => void;
  onPetAnimal: (animalId: string) => void;
  onFeedAnimal: (animalId: string) => void;
  onCollectAnimal: (animalId: string) => void;
  onStartArtisan: (machineId: string, produceId: FarmProduceId, quality: CropQuality) => void;
  onCollectArtisan: (machineId: string) => void;
  onSellProduce: (produceId: FarmProduceId, quality: CropQuality, count: number) => void;
  onShipAll: () => void;
  onAdvanceDay: () => void;
  onHarvestAll: () => void;
  onWaterAll: () => void;
  onOpenCraftFarm: () => void;
}

const SEASON_SHORT: Record<string, string> = {
  spring: 'Prim',
  summer: 'Ver',
  autumn: 'Out',
  winter: 'Inv',
};

export const FarmModal: React.FC<FarmModalProps> = ({
  open,
  initialTab,
  hud,
  onClose,
  onBuySeed,
  onAdoptAnimal,
  onPetAnimal,
  onFeedAnimal,
  onCollectAnimal,
  onStartArtisan,
  onCollectArtisan,
  onSellProduce,
  onShipAll,
  onAdvanceDay,
  onHarvestAll,
  onWaterAll,
  onOpenCraftFarm,
}) => {
  const [tab, setTab] = useState<FarmModalTab>(initialTab);
  const [animalNameInput, setAnimalNameInput] = useState('');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const { farm } = hud;
  const { calendar } = farm;
  const seasonMeta = FARM_SEASONS[calendar.season];
  const weatherMeta = WEATHER_META[calendar.weather];
  const isCreative = hud.gameMode === 'creative';
  const xpPct = Math.min(100, Math.round((calendar.farmXp / Math.max(1, farm.xpToNextLevel)) * 100));

  const matureCropsCount = farm.cropsOnPlanet.filter((c) => c.progress >= 1).length;
  const dryCropsCount = farm.cropsOnPlanet.filter((c) => !c.watered && !c.onHydroponics).length;
  const readyAnimalsCount = farm.animalsOnPlanet.filter((a) => a.produceReady).length;
  const readyArtisanCount = farm.artisanMachines.filter(
    (m) => Boolean(m.outputProduceId) && m.progress >= 1,
  ).length;

  const ecoBonuses = hud.ecosystem.bonuses;
  const farmBuyMult = ecoBonuses.colonosFarmBuyMult;
  const farmSellMult = ecoBonuses.colonosFarmSellMult * ecoBonuses.starEconomyFarmSellMult;
  const effectiveUnitSell = (produceId: FarmProduceId, quality: CropQuality) =>
    Math.max(
      1,
      Math.round(computeProduceSellPrice(produceId, quality, calendar.farmLevel) * farmSellMult),
    );

  const pantryTotalValue = farm.pantry.reduce(
    (sum, s) => sum + effectiveUnitSell(s.produceId, s.quality) * s.count,
    0,
  );
  const pantryTotalCount = farm.pantry.reduce((sum, s) => sum + s.count, 0);

  const artisanInputs = farm.pantry.filter((s) => Boolean(FARM_PRODUCE_DEFS[s.produceId]?.artisanInto));

  const WeatherIcon =
    calendar.weather === 'rain' ? CloudRain : calendar.weather === 'starbreeze' ? Sparkles : Sun;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/75 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center border"
              style={{
                backgroundColor: seasonMeta.badgeBg,
                borderColor: `${seasonMeta.accentColor}88`,
              }}
            >
              <Sprout className="w-5 h-5" style={{ color: seasonMeta.accentColor }} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg font-bold tracking-wide text-white">
                  FAZENDINHA ESTELAR
                </h2>
                <span
                  className="text-[11px] font-mono-num font-bold uppercase px-2 py-0.5 rounded border"
                  style={{
                    backgroundColor: seasonMeta.badgeBg,
                    borderColor: `${seasonMeta.accentColor}77`,
                    color: seasonMeta.accentColor,
                  }}
                >
                  {seasonMeta.name} · Ano {calendar.year} · Dia {calendar.day}/{DAYS_PER_SEASON}
                </span>
                <span
                  className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-800/90 border border-slate-700 inline-flex items-center gap-1"
                  style={{ color: weatherMeta.color }}
                  title={weatherMeta.effect}
                >
                  <WeatherIcon className="w-3.5 h-3.5" />
                  {weatherMeta.name}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {seasonMeta.description} · {weatherMeta.effect}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/80 text-right">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                Fazendeiro Nv. {calendar.farmLevel}
              </div>
              <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${calendar.farmLevel >= 10 ? 100 : xpPct}%` }}
                />
              </div>
            </div>

            <div className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-500/40 flex items-center gap-1.5 text-amber-300 font-mono-num text-xs font-bold">
              <Coins className="w-3.5 h-3.5" />
              {hud.credits} CR
            </div>

            <button
              onClick={onAdvanceDay}
              className="px-3 py-1.5 rounded-lg bg-indigo-600/85 hover:bg-indigo-500 border border-indigo-400/50 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer"
              title="Avança para o amanhecer do próximo dia, renova o clima, cresce lavouras irrigadas e restaura energia!"
            >
              <Moon className="w-3.5 h-3.5" />
              Dormir (+1 Dia)
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 cursor-pointer"
              aria-label="Fechar Fazenda"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap bg-slate-950/50">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setTab('crops')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'crops'
                  ? 'border-emerald-400 text-emerald-300 bg-emerald-950/35'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sprout className="w-3.5 h-3.5" />
              Lavouras & Sementes
              {matureCropsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-emerald-500/25 text-emerald-200 text-[10px] font-mono-num">
                  {matureCropsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setTab('animals')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'animals'
                  ? 'border-rose-400 text-rose-300 bg-rose-950/35'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              Animais & Celeiro ({farm.animalsOnPlanet.length})
              {readyAnimalsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-amber-500/30 text-amber-200 text-[10px] font-mono-num">
                  {readyAnimalsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setTab('artisan')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'artisan'
                  ? 'border-purple-400 text-purple-300 bg-purple-950/35'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wine className="w-3.5 h-3.5" />
              Barris Artesanais ({farm.artisanMachines.length})
              {readyArtisanCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-purple-500/30 text-purple-200 text-[10px] font-mono-num">
                  {readyArtisanCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setTab('shipping')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'shipping'
                  ? 'border-amber-400 text-amber-300 bg-amber-950/35'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              Caixa de Expedição ({pantryTotalCount})
            </button>
          </div>

          <button
            onClick={onOpenCraftFarm}
            className="mb-2 px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-medium text-emerald-300 cursor-pointer"
          >
            Fabricar Enxada, Regador & Aspersores (C)
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: CROPS & SEED CATALOG */}
          {tab === 'crops' && (
            <>
              {/* Farm Status Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">Lavouras Ativas</div>
                  <div className="text-lg font-mono-num font-bold text-emerald-300">
                    {farm.cropsOnPlanet.length}
                    {matureCropsCount > 0 && (
                      <span className="text-xs text-amber-300 ml-1.5">({matureCropsCount} maduras)</span>
                    )}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">Regador Agrícola</div>
                  <div className="text-lg font-mono-num font-bold text-sky-300 flex items-center gap-1.5">
                    <Droplets className="w-4 h-4" />
                    {calendar.wateringCanWater}/{calendar.wateringCanMax}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">Aspersores</div>
                  <div className="text-lg font-mono-num font-bold text-cyan-300">
                    {farm.sprinklerCount}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">Espantalhos</div>
                  <div className="text-lg font-mono-num font-bold text-amber-300 flex items-center gap-1">
                    <Shield className="w-4 h-4" />
                    {farm.scarecrowCount}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col justify-center gap-1.5">
                  <button
                    onClick={onHarvestAll}
                    disabled={matureCropsCount === 0}
                    className="w-full py-1 px-2 rounded text-[11px] font-semibold bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-40 text-white cursor-pointer"
                  >
                    Colher Maduras ({matureCropsCount})
                  </button>
                  <button
                    onClick={onWaterAll}
                    disabled={dryCropsCount === 0}
                    className="w-full py-1 px-2 rounded text-[11px] font-semibold bg-sky-600/80 hover:bg-sky-500 disabled:opacity-40 text-white cursor-pointer"
                  >
                    Regar Secas ({dryCropsCount})
                  </button>
                </div>
              </div>

              {/* Active Crops List */}
              {farm.cropsOnPlanet.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Plantações neste Planeta ({farm.cropsOnPlanet.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-1">
                    {farm.cropsOnPlanet.map((c) => {
                      const def = CROP_DEFS[c.cropId];
                      const pct = Math.round(c.progress * 100);
                      const inSeason = c.onHydroponics || def.seasons.includes(calendar.season);
                      return (
                        <div
                          key={c.key}
                          className="p-2.5 rounded-lg bg-slate-900/85 border border-slate-800 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white truncate">
                              {def.shortName}
                            </span>
                            <span
                              className="text-[11px] font-mono-num font-bold"
                              style={{ color: pct >= 100 ? '#4ade80' : def.fruitColor }}
                            >
                              {pct >= 100 ? 'PRONTA!' : `${pct}%`}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full transition-all"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: pct >= 100 ? '#4ade80' : def.fruitColor,
                              }}
                            />
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                            <span
                              className={`px-1.5 py-0.5 rounded ${
                                c.watered || c.onHydroponics
                                  ? 'bg-sky-950/90 text-sky-300'
                                  : 'bg-amber-950/90 text-amber-300'
                              }`}
                            >
                              {c.onHydroponics ? 'Estufa' : c.watered ? 'Irrigada' : 'Seca'}
                            </span>
                            {c.onFarmland && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-200">
                                Arada +40%
                              </span>
                            )}
                            {c.fertilizer !== 'none' && (
                              <span className="px-1.5 py-0.5 rounded bg-purple-950/80 text-purple-300">
                                {c.fertilizer === 'speed' ? 'Solo-Rápido' : 'Húmus ★'}
                              </span>
                            )}
                            {def.regrowSeconds && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300">
                                Rebrota
                              </span>
                            )}
                            {!inSeason && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-950/80 text-rose-300">
                                Fora de Estação
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pierre-style Seasonal Seed Catalog */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Catálogo de Sementes da Estação (Armazém Agrícola)
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Dica: Use Enxada no Regolito (+40%) ou Estufa Hidropônica para plantar fora da estação!
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ALL_CROP_IDS.map((cropId) => {
                    const def = CROP_DEFS[cropId];
                    const inSeason = def.seasons.includes(calendar.season);
                    const unitSeedCost = Math.max(1, Math.round(def.seedBuyPrice * farmBuyMult));
                    const cost1 = isCreative ? 0 : unitSeedCost;
                    const cost5 = isCreative ? 0 : unitSeedCost * 5;
                    return (
                      <div
                        key={cropId}
                        className={`p-3 rounded-lg border transition ${
                          inSeason
                            ? 'bg-slate-900/90 border-emerald-500/40'
                            : 'bg-slate-900/55 border-slate-800 opacity-80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block"
                                style={{ backgroundColor: def.fruitColor }}
                              />
                              <span className="text-sm font-bold text-white">{def.name}</span>
                              {inSeason && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  NA ESTAÇÃO +35%
                                </span>
                              )}
                              {def.regrowSeconds && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 inline-flex items-center gap-0.5">
                                  <RefreshCw className="w-2.5 h-2.5" />
                                  Rebrota
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1">{def.description}</p>
                            <div className="flex items-center gap-3 mt-1.5 text-[11px] font-mono-num text-slate-300 flex-wrap">
                              <span>
                                Estações: {def.seasons.map((s) => SEASON_SHORT[s]).join('/')}
                              </span>
                              <span>Ciclo: {def.growthSeconds}s</span>
                              <span className="text-amber-300">Venda base: {def.baseSellPrice} CR</span>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1.5 shrink-0">
                            <button
                              onClick={() => onBuySeed(cropId, 1)}
                              disabled={hud.credits < cost1}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-[11px] font-semibold text-white whitespace-nowrap cursor-pointer"
                            >
                              +1 ({cost1} CR)
                            </button>
                            <button
                              onClick={() => onBuySeed(cropId, 5)}
                              disabled={hud.credits < cost5}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-[11px] font-semibold text-amber-200 whitespace-nowrap cursor-pointer"
                            >
                              +5 ({cost5} CR)
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: ANIMALS & RANCHING */}
          {tab === 'animals' && (
            <>
              <div className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300">
                    Rancho & Criação de Animais 3D
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Animais adotados passeiam em 3D pelo planeta! Olhe para eles e aperte{' '}
                    <strong className="text-white">E</strong> (ou use os botões abaixo) para acariciar,
                    alimentar e coletar Ovos, Leite, Lã e Trufas com estrelas de qualidade.
                  </p>
                </div>
                <input
                  type="text"
                  value={animalNameInput}
                  onChange={(e) => setAnimalNameInput(e.target.value)}
                  maxLength={18}
                  placeholder="Nome opcional do animal..."
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 w-52 focus:outline-none focus:border-rose-400"
                />
              </div>

              {/* Adopt Catalog */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {ALL_ANIMAL_SPECIES.map((sp) => {
                  const spec = FARM_ANIMAL_SPECS[sp];
                  const cost = isCreative ? 0 : Math.max(1, Math.round(spec.buyPrice * farmBuyMult));
                  return (
                    <div
                      key={sp}
                      className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-700/80 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-white">{spec.name}</span>
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: spec.accentColor }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{spec.description}</p>
                        <div className="text-[11px] font-mono-num text-amber-300 mt-2">
                          Produz: {spec.produceName} ({spec.produceSeconds}s)
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          onAdoptAnimal(sp, animalNameInput.trim() || undefined);
                          setAnimalNameInput('');
                        }}
                        disabled={hud.credits < cost || hud.inOrbit}
                        className="w-full py-1.5 rounded-lg bg-rose-600/85 hover:bg-rose-500 disabled:opacity-40 text-xs font-semibold text-white cursor-pointer"
                      >
                        Adotar ({cost} CR)
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Active Herd */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Seus Animais neste Planeta ({farm.animalsOnPlanet.length}/16)
                </h3>
                {farm.animalsOnPlanet.length === 0 ? (
                  <div className="p-6 rounded-lg border border-dashed border-slate-700 text-center text-xs text-slate-400">
                    Você ainda não adotou nenhum animal neste planeta. Adote uma Galinha Estelar ou Vaca
                    Lunar acima!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {farm.animalsOnPlanet.map((a) => {
                      const spec = FARM_ANIMAL_SPECS[a.species];
                      const hearts = getAnimalHearts(a.friendship);
                      const pct = Math.round(a.produceProgress * 100);
                      return (
                        <div
                          key={a.id}
                          className={`p-3.5 rounded-lg border flex flex-col gap-2 ${
                            a.produceReady
                              ? 'bg-amber-950/25 border-amber-400/60'
                              : 'bg-slate-900/90 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="text-sm font-bold text-white">{a.name}</span>
                              <span className="text-[11px] text-slate-400 ml-2">{spec.name}</span>
                            </div>
                            <div className="flex items-center gap-0.5" title={`Amizade: ${a.friendship}/100`}>
                              {[0, 1, 2, 3, 4].map((idx) => (
                                <Heart
                                  key={idx}
                                  className={`w-3.5 h-3.5 ${
                                    idx < hearts ? 'text-rose-400 fill-rose-400' : 'text-slate-700'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-300">
                              {spec.produceName}:{' '}
                              <strong className={a.produceReady ? 'text-amber-300' : 'text-sky-300'}>
                                {a.produceReady ? 'PRONTO PARA COLETAR!' : `${pct}%`}
                              </strong>
                            </span>
                            <div className="flex items-center gap-1.5 text-[10px]">
                              <span
                                className={`px-1.5 py-0.5 rounded ${
                                  a.pettedToday
                                    ? 'bg-rose-950 text-rose-300'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {a.pettedToday ? 'Acariciado ♥' : 'Sem carinho'}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded ${
                                  a.fedToday
                                    ? 'bg-emerald-950 text-emerald-300'
                                    : 'bg-amber-950 text-amber-300'
                                }`}
                              >
                                {a.fedToday ? 'Alimentado' : 'Com fome'}
                              </span>
                            </div>
                          </div>

                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full transition-all"
                              style={{
                                width: `${a.produceReady ? 100 : pct}%`,
                                backgroundColor: a.produceReady ? '#facc15' : spec.accentColor,
                              }}
                            />
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={() => onPetAnimal(a.id)}
                              className="flex-1 py-1.5 rounded bg-rose-600/80 hover:bg-rose-500 text-[11px] font-semibold text-white cursor-pointer"
                            >
                              Acariciar
                            </button>
                            <button
                              onClick={() => onFeedAnimal(a.id)}
                              disabled={a.fedToday}
                              className="flex-1 py-1.5 rounded bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-40 text-[11px] font-semibold text-white cursor-pointer"
                            >
                              Alimentar
                            </button>
                            <button
                              onClick={() => onCollectAnimal(a.id)}
                              disabled={!a.produceReady}
                              className="flex-1 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-[11px] font-bold text-slate-950 cursor-pointer"
                            >
                              Coletar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 3: ARTISAN KEGS */}
          {tab === 'artisan' && (
            <>
              <div className="p-3.5 rounded-lg bg-purple-950/30 border border-purple-500/35 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                    Processamento Artesanal (Vinho, Queijo, Geleia, Maionese & Óleo de Trufa)
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Você começa com 1 Barril na Fazenda e ganha +1 Barril extra para cada bloco de{' '}
                    <strong>Barril Artesanal</strong> posicionado no planeta ({farm.kegBlockCount}{' '}
                    posicionados). Produtos artesanais multiplicam em até 3× o valor da colheita!
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {farm.artisanMachines.map((m, idx) => {
                  const isBusy = Boolean(m.inputProduceId && m.outputProduceId);
                  const isDone = isBusy && m.progress >= 1;
                  const outDef = m.outputProduceId ? FARM_PRODUCE_DEFS[m.outputProduceId] : null;
                  const inDef = m.inputProduceId ? FARM_PRODUCE_DEFS[m.inputProduceId] : null;
                  const pct = Math.round(m.progress * 100);
                  const qMeta = QUALITY_META[m.outputQuality];

                  return (
                    <div
                      key={m.id}
                      className={`p-4 rounded-lg border flex flex-col gap-3 ${
                        isDone
                          ? 'bg-purple-950/40 border-purple-400/75'
                          : 'bg-slate-900/90 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Wine className="w-4 h-4 text-purple-300" />
                          <span className="text-sm font-bold text-white">
                            {m.id === 'homestead-keg-1'
                              ? 'Barril da Fazenda #1 (Inicial)'
                              : `Barril Artesanal #${idx + 1} (${m.x}, ${m.z})`}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {isDone ? 'PRONTO!' : isBusy ? `${pct}%` : 'Disponível'}
                        </span>
                      </div>

                      {isBusy && outDef && inDef ? (
                        <div className="space-y-2.5">
                          <div className="text-xs text-slate-200 flex items-center justify-between">
                            <span>
                              {inDef.shortName} →{' '}
                              <strong style={{ color: outDef.accentColor }}>
                                {outDef.name} {qMeta.stars}
                              </strong>
                            </span>
                            <span className="font-mono-num text-amber-300">
                              ~{effectiveUnitSell(outDef.id, m.outputQuality)} CR
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full transition-all"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: isDone ? '#c084fc' : '#818cf8',
                              }}
                            />
                          </div>
                          <button
                            onClick={() => onCollectArtisan(m.id)}
                            disabled={!isDone}
                            className="w-full py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-xs font-bold text-white cursor-pointer"
                          >
                            {isDone ? `Coletar ${outDef.shortName}` : `Fermentando (${pct}%)...`}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="text-[11px] text-slate-400">
                            Escolha um ingrediente da sua Despensa para fermentar:
                          </div>
                          {artisanInputs.length === 0 ? (
                            <div className="text-[11px] text-slate-500 italic py-2">
                              Nenhum ingrediente disponível na Despensa. Colha lavouras ou produtos de
                              animais primeiro!
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                              {artisanInputs.map((stack) => {
                                const def = FARM_PRODUCE_DEFS[stack.produceId];
                                const qm = QUALITY_META[stack.quality];
                                return (
                                  <button
                                    key={`${stack.produceId}:${stack.quality}`}
                                    onClick={() =>
                                      onStartArtisan(m.id, stack.produceId, stack.quality)
                                    }
                                    className="px-2 py-1 rounded bg-slate-800 hover:bg-purple-900/70 border border-slate-700 hover:border-purple-400/60 text-[11px] text-slate-100 flex items-center gap-1 cursor-pointer"
                                    title={`Transforma em ${def.artisanInto?.label} (${def.artisanInto?.durationSec}s)`}
                                  >
                                    <span>{def.shortName}</span>
                                    {qm.stars && (
                                      <span style={{ color: qm.color }}>{qm.stars}</span>
                                    )}
                                    <span className="text-slate-400 font-mono-num">
                                      ×{stack.count}
                                    </span>
                                    <Flame className="w-3 h-3 text-purple-300" />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 4: SHIPPING BIN & PANTRY */}
          {tab === 'shipping' && (
            <>
              <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/55 via-slate-900 to-slate-900 border border-amber-500/40 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-amber-200 flex items-center gap-2">
                    <Package className="w-4 h-4 text-amber-400" />
                    Caixa de Expedição da Fazenda
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Toda colheita, produto animal e item artesanal fica guardado aqui sem ocupar sua
                    mochila! Fazendeiro Nv. {calendar.farmLevel} concede bônus automático no preço de
                    venda.
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-[11px] font-mono-num text-slate-400 flex-wrap">
                    <span>
                      Total já despachado:{' '}
                      <strong className="text-amber-300">{calendar.totalShippedCredits} CR</strong>
                    </span>
                    <span>
                      Colheitas totais:{' '}
                      <strong className="text-emerald-300">{calendar.totalHarvests}</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/35 text-cyan-200">
                      Sinergia: {Math.round(farmSellMult * 100)}% venda ({ecoBonuses.starEconomyFarmLabel}
                      {ecoBonuses.colonosFarmSellMult > 1
                        ? ` · OCL +${Math.round((ecoBonuses.colonosFarmSellMult - 1) * 100)}%`
                        : ''}
                      ) · +Rep. OCL
                    </span>
                  </div>
                </div>

                <button
                  onClick={onShipAll}
                  disabled={farm.pantry.length === 0}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-display font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Coins className="w-4 h-4" />
                  DESPACHAR TUDO (+{pantryTotalValue} CR)
                </button>
              </div>

              {farm.pantry.length === 0 ? (
                <div className="p-8 rounded-lg border border-dashed border-slate-700 text-center text-xs text-slate-400">
                  Sua Despensa da Fazenda está vazia. Plante sementes, colha plantações ou adote animais
                  para começar a lucrar na Caixa de Expedição!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {farm.pantry.map((stack) => {
                    const def = FARM_PRODUCE_DEFS[stack.produceId];
                    const qMeta = QUALITY_META[stack.quality];
                    const unitPrice = effectiveUnitSell(stack.produceId, stack.quality);
                    const totalPrice = unitPrice * stack.count;
                    return (
                      <div
                        key={`${stack.produceId}:${stack.quality}`}
                        className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: def.accentColor }}
                            />
                            <span className="text-sm font-bold text-white truncate">
                              {def.name}
                            </span>
                            {qMeta.stars && (
                              <span
                                className="text-xs font-bold px-1.5 py-0.2 rounded bg-slate-800"
                                style={{ color: qMeta.color }}
                              >
                                {qMeta.label} {qMeta.stars}
                              </span>
                            )}
                            <span className="text-xs font-mono-num text-slate-400">
                              ×{stack.count}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono-num text-amber-300 mt-0.5">
                            {unitPrice} CR / un. · Lote: {totalPrice} CR
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => onSellProduce(stack.produceId, stack.quality, 1)}
                            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Vender 1
                          </button>
                          {stack.count > 1 && (
                            <button
                              onClick={() =>
                                onSellProduce(stack.produceId, stack.quality, stack.count)
                              }
                              className="px-2.5 py-1 rounded bg-amber-600/85 hover:bg-amber-500 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Tudo ({totalPrice} CR)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
