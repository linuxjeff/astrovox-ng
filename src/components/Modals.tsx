import React, { useState } from 'react';
import {
  X,
  Hammer,
  Layers,
  Rocket,
  Users,
  Copy,
  Check,
  Send,
  RotateCcw,
  Play,
  Gamepad2,
  Droplets,
  Utensils,
  Pickaxe,
  Crosshair,
  BatteryCharging,
  Wind,
  Flame,
  Sparkles,
  Trash2,
  Home,
  Lock,
  Backpack,
  Save,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Gem,
  FlaskConical,
  Shield,
  Skull,
  Sprout,
  TrendingDown,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Zap,
  Activity,
} from 'lucide-react';
import { useFullscreen } from '../hooks/useFullscreen';
import { ARMOR_DEFS, ARMOR_SETS } from '../game/armor';
import { AudioSettings } from '../game/audio';
import { AudioMixerPanel } from './VolumeMenuModal';
import {
  BLOCK_DEFS,
  BlockIdValue,
  BLUEPRINT_CLASS_META,
  BLUEPRINT_CLASS_ORDER,
  BlueprintCategory,
  BLUEPRINTS,
  ChatMessage,
  CustomBlueprint,
  DIFFICULTY_SETTINGS,
  DifficultyLevel,
  GameMode,
  GamePhase,
  getBlueprintCategory,
  getTechForRecipe,
  isRecipeTechUnlocked,
  ModularDifficultyConfig,
  PLANETS,
  QUALITY_SETTINGS,
  QualityPreset,
  RECIPES,
  RemotePlayerInfo,
  RespawnEvaluationSnapshot,
  RespawnOption,
} from '../game/types';
import { ModularDifficultyEditor } from './ModularDifficultyEditor';

interface CraftModalProps {
  gameMode: GameMode;
  nearCraftingBench: boolean;
  customBlueprints: CustomBlueprint[];
  inventory: Record<number, number>;
  waterCount: number;
  foodCount: number;
  ammoCount: number;
  energyCellCount: number;
  orbitalFuelCells: number;
  jumpFuelCells: number;
  miningTier: number;
  weaponTier: number;
  o2TankTier: number;
  hasBuiltShip: boolean;
  angelitas: number;
  unlockedTechs: string[];
  tilePreviews: Record<number, string>;
  onCraft: (recipeId: string) => void;
  onUnlockTech: (techId: string) => void;
  onOpenTechTree: () => void;
  onDeployBlueprint: (blueprintId: string) => void;
  onDeleteBlueprint: (blueprintId: string) => void;
  onOpenBlueprintStudio: () => void;
  onOpenInventory: () => void;
  onEquipBlock: (blockId: BlockIdValue) => void;
  initialTab?: 'farm' | 'armor' | 'gear' | 'energy' | 'ship';
  onClose: () => void;
}

export const CraftModal: React.FC<CraftModalProps> = ({
  gameMode,
  nearCraftingBench,
  customBlueprints,
  inventory,
  waterCount,
  foodCount,
  ammoCount,
  energyCellCount,
  orbitalFuelCells,
  jumpFuelCells,
  miningTier,
  weaponTier,
  o2TankTier,
  hasBuiltShip,
  angelitas,
  unlockedTechs,
  tilePreviews,
  onCraft,
  onUnlockTech,
  onOpenTechTree,
  onDeployBlueprint,
  onDeleteBlueprint,
  onOpenBlueprintStudio,
  onOpenInventory,
  onEquipBlock,
  initialTab,
  onClose,
}) => {
  const isCreative = gameMode === 'creative';
  const [tab, setTab] = useState<
    'gear' | 'armor' | 'recipes' | 'farm' | 'energy' | 'ship' | 'blueprints' | 'bag'
  >(
    initialTab
      ? initialTab
      : isCreative
        ? 'bag'
        : miningTier === 0 || nearCraftingBench
          ? 'gear'
          : 'recipes',
  );

  const [blueprintFilter, setBlueprintFilter] = useState<'all' | 'custom' | BlueprintCategory>('all');

  const ownedBlocks = Object.values(BLOCK_DEFS).filter(
    (b) => b.id !== 0 && (isCreative || (inventory[b.id] || 0) > 0),
  );
  const allBlueprints = [...customBlueprints, ...BLUEPRINTS];
  const filteredBlueprints = allBlueprints.filter((bp) => {
    if (blueprintFilter === 'all') return true;
    if (blueprintFilter === 'custom') return Boolean(bp.isCustom);
    return !bp.isCustom && getBlueprintCategory(bp) === blueprintFilter;
  });

  const visibleRecipes =
    tab === 'gear'
      ? RECIPES.filter((r) => r.category === 'gear')
      : tab === 'armor'
        ? RECIPES.filter((r) => r.category === 'armor')
        : tab === 'farm'
          ? RECIPES.filter((r) => r.category === 'farm')
          : tab === 'energy'
            ? RECIPES.filter((r) => r.category === 'energy')
            : tab === 'ship'
              ? RECIPES.filter((r) => r.category === 'ship')
              : RECIPES.filter((r) => r.category === 'survival' || r.category === 'base');

  const renderRecipeIcon = (recipe: (typeof RECIPES)[number]) => {
    if (recipe.outputArmor) {
      const armorDef = ARMOR_DEFS[recipe.outputArmor];
      const color = armorDef ? ARMOR_SETS[armorDef.tier].color : '#38bdf8';
      return (
        <div
          className="w-10 h-10 rounded border flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${color}1f`, borderColor: `${color}88` }}
        >
          <Shield className="w-5 h-5" style={{ color }} />
        </div>
      );
    }
    if (recipe.outputUpgrade?.type === 'mining') {
      return (
        <div className="w-10 h-10 rounded bg-sky-950 border border-sky-500/40 flex items-center justify-center shrink-0">
          <Pickaxe className="w-5 h-5 text-sky-400" />
        </div>
      );
    }
    if (recipe.outputUpgrade?.type === 'weapon' || recipe.outputConsumable === 'ammo') {
      return (
        <div className="w-10 h-10 rounded bg-orange-950 border border-orange-500/40 flex items-center justify-center shrink-0">
          <Crosshair className="w-5 h-5 text-orange-400" />
        </div>
      );
    }
    if (recipe.outputUpgrade?.type === 'o2_tank') {
      return (
        <div className="w-10 h-10 rounded bg-cyan-950 border border-cyan-500/40 flex items-center justify-center shrink-0">
          <Wind className="w-5 h-5 text-cyan-300" />
        </div>
      );
    }
    if (recipe.outputConsumable === 'energy_cell') {
      return (
        <div className="w-10 h-10 rounded bg-emerald-950 border border-emerald-500/40 flex items-center justify-center shrink-0">
          <BatteryCharging className="w-5 h-5 text-emerald-400" />
        </div>
      );
    }
    if (recipe.outputConsumable === 'water') {
      return (
        <div className="w-10 h-10 rounded bg-cyan-950 border border-cyan-500/40 flex items-center justify-center shrink-0">
          <Droplets className="w-5 h-5 text-cyan-400" />
        </div>
      );
    }
    if (recipe.outputConsumable === 'food') {
      return (
        <div className="w-10 h-10 rounded bg-emerald-950 border border-emerald-500/40 flex items-center justify-center shrink-0">
          <Utensils className="w-5 h-5 text-emerald-400" />
        </div>
      );
    }
    if (recipe.outputConsumable === 'orbital_fuel') {
      return (
        <div className="w-10 h-10 rounded bg-sky-950 border border-sky-500/50 flex items-center justify-center shrink-0">
          <Flame className="w-5 h-5 text-sky-400" />
        </div>
      );
    }
    if (recipe.outputConsumable === 'jump_fuel') {
      return (
        <div className="w-10 h-10 rounded bg-purple-950 border border-purple-500/50 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-purple-400" />
        </div>
      );
    }
    if (recipe.outputConsumable === 'o2_tank') {
      return (
        <div className="w-10 h-10 rounded bg-sky-950 border border-sky-400/50 flex items-center justify-center shrink-0">
          <Wind className="w-5 h-5 text-sky-300" />
        </div>
      );
    }
    if (recipe.outputConsumable === 'farm_hoe') {
      return (
        <div className="w-10 h-10 rounded bg-amber-950 border border-amber-400/60 flex items-center justify-center shrink-0">
          <Hammer className="w-5 h-5 text-amber-300" />
        </div>
      );
    }
    if (recipe.outputConsumable === 'watering_can') {
      return (
        <div className="w-10 h-10 rounded bg-sky-950 border border-sky-400/60 flex items-center justify-center shrink-0">
          <Droplets className="w-5 h-5 text-sky-300" />
        </div>
      );
    }
    if (
      recipe.outputConsumable === 'fertilizer_speed' ||
      recipe.outputConsumable === 'fertilizer_quality' ||
      recipe.outputConsumable === 'animal_feed'
    ) {
      const cls =
        recipe.outputConsumable === 'fertilizer_speed'
          ? 'bg-lime-950 border-lime-400/60 text-lime-300'
          : recipe.outputConsumable === 'fertilizer_quality'
            ? 'bg-violet-950 border-violet-400/60 text-violet-300'
            : 'bg-yellow-950 border-yellow-400/60 text-yellow-300';
      return (
        <div className={`w-10 h-10 rounded border flex items-center justify-center shrink-0 ${cls}`}>
          <Sparkles className="w-5 h-5" />
        </div>
      );
    }
    if (recipe.outputConsumable && recipe.outputConsumable.startsWith('seed_')) {
      const colorCls =
        recipe.outputConsumable === 'seed_fruta' || recipe.outputConsumable === 'seed_starfruit'
          ? 'bg-amber-950 border-amber-400/50 text-amber-300'
          : recipe.outputConsumable === 'seed_alga' || recipe.outputConsumable === 'seed_blueberry'
            ? 'bg-cyan-950 border-cyan-400/50 text-cyan-300'
            : recipe.outputConsumable === 'seed_angelita' || recipe.outputConsumable === 'seed_melon'
              ? 'bg-fuchsia-950 border-fuchsia-400/50 text-fuchsia-300'
              : recipe.outputConsumable === 'seed_strawberry'
                ? 'bg-rose-950 border-rose-400/50 text-rose-300'
                : recipe.outputConsumable === 'seed_pumpkin'
                  ? 'bg-orange-950 border-orange-400/50 text-orange-300'
                  : 'bg-emerald-950 border-emerald-400/50 text-emerald-300';
      return (
        <div className={`w-10 h-10 rounded border flex items-center justify-center shrink-0 ${colorCls}`}>
          <Sprout className="w-5 h-5" />
        </div>
      );
    }
    if (recipe.outputBlock && tilePreviews[recipe.outputBlock]) {
      return (
        <img
          src={tilePreviews[recipe.outputBlock]}
          alt={recipe.name}
          className="w-10 h-10 rounded bg-slate-950 p-1 [image-rendering:pixelated] shrink-0"
        />
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-2xl max-h-[86vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Hammer className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display font-bold text-base text-slate-100 truncate">
              {nearCraftingBench || isCreative
                ? 'Bancada de Fabricação — Todas as Receitas'
                : 'Fabricação Manual — Sobrevivência Essencial'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenTechTree}
              className="px-2.5 py-1.5 rounded-lg bg-fuchsia-950/75 hover:bg-fuchsia-900/80 border border-fuchsia-500/45 text-fuchsia-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FlaskConical className="w-3.5 h-3.5 text-fuchsia-400" />
              Tecnologias (L)
              <span className="font-mono-num text-[10px] px-1 py-0.5 rounded bg-fuchsia-500/25 text-fuchsia-100">
                {angelitas} Ang.
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenInventory}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Backpack className="w-3.5 h-3.5" />
              Inventário (I)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Crafting Bench Proximity Status Banner */}
        <div
          className={`mx-5 mt-3 px-3.5 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
            isCreative
              ? 'bg-purple-950/40 border-purple-500/40 text-purple-200'
              : nearCraftingBench
                ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-200'
                : 'bg-amber-950/35 border-amber-500/45 text-amber-100'
          }`}
        >
          <span>
            {isCreative
              ? 'Modo Criativo ativo: todas as receitas e blocos estão liberados sem bancada.'
              : nearCraftingBench
                ? 'Bancada de Fabricação conectada! Melhorias, sementes raras, Baús de Armazenamento, módulos de base e peças de nave liberados.'
                : 'Sem Bancada próxima: fabrique manualmente a Multiferramenta Nv. 1, Água, Ração, Tanque de O₂, Sementes básicas e a Bancada de Fabricação.'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('gear')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'gear'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              Ferramentas e Arma
            </button>
            <button
              type="button"
              onClick={() => setTab('armor')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                tab === 'armor'
                  ? 'bg-indigo-400 text-slate-950'
                  : 'bg-slate-900 text-indigo-200 hover:text-white border border-indigo-500/35'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Armaduras
            </button>
            <button
              type="button"
              onClick={() => setTab('recipes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'recipes'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              Sobrevivência e Base
            </button>
            <button
              type="button"
              onClick={() => setTab('farm')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                tab === 'farm'
                  ? 'bg-lime-400 text-slate-950'
                  : 'bg-slate-900 text-lime-200 hover:text-white border border-lime-500/35'
              }`}
            >
              <Sprout className="w-3.5 h-3.5" />
              Fazendinha
            </button>
            <button
              type="button"
              onClick={() => setTab('energy')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'energy'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-slate-900 text-cyan-200 hover:text-white border border-cyan-500/30'
              }`}
            >
              Energia & Água
            </button>
            <button
              type="button"
              onClick={() => setTab('ship')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'ship'
                  ? 'bg-purple-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              Naves e Combustíveis
            </button>
            <button
              type="button"
              onClick={() => setTab('blueprints')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'blueprints'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              Projetos ({allBlueprints.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('bag')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'bag'
                  ? 'bg-slate-200 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              {isCreative ? `Todos Blocos (${ownedBlocks.length})` : `Mochila (${ownedBlocks.length})`}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-slate-300">
            <span className="text-cyan-300">Água ×{waterCount}</span>
            <span className="text-emerald-300">Ração ×{foodCount}</span>
            <span className="text-amber-300">Mun ×{ammoCount}</span>
            <span className="text-sky-300">Cél ×{energyCellCount}</span>
            <span className="text-sky-400">Orb ×{orbitalFuelCells}</span>
            <span className="text-purple-300">Salto ×{jumpFuelCells}</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {(tab === 'gear' ||
            tab === 'armor' ||
            tab === 'recipes' ||
            tab === 'farm' ||
            tab === 'energy' ||
            tab === 'ship') &&
            visibleRecipes.map((recipe) => {
              const hasIngredients =
                isCreative ||
                recipe.ingredients.every((ing) => (inventory[ing.block] || 0) >= ing.count);
              const benchLocked = recipe.requiresBench && !isCreative && !nearCraftingBench;
              const reqTech = getTechForRecipe(recipe.id);
              const techUnlocked = isRecipeTechUnlocked(recipe.id, unlockedTechs, gameMode);
              const techLocked = Boolean(reqTech && !techUnlocked);
              const techPrereqsMet = reqTech
                ? reqTech.requiresTechIds.every((reqId) => unlockedTechs.includes(reqId))
                : true;
              const canResearchNow = Boolean(
                techLocked && reqTech && techPrereqsMet && angelitas >= reqTech.angelitaCost,
              );

              let upgradeStatus: 'ready' | 'installed' | 'prereq' = 'ready';
              if (recipe.outputUpgrade) {
                const { type, targetTier } = recipe.outputUpgrade;
                const current =
                  type === 'mining' ? miningTier : type === 'weapon' ? weaponTier : o2TankTier;
                if (current >= targetTier) upgradeStatus = 'installed';
                else if (targetTier > current + 1) upgradeStatus = 'prereq';
              }

              const canCraft =
                !techLocked && !benchLocked && hasIngredients && upgradeStatus === 'ready';

              return (
                <div
                  key={recipe.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border ${
                    techLocked
                      ? 'bg-[#120b20] border-fuchsia-500/35'
                      : benchLocked
                        ? 'bg-[#0b1020] border-slate-800/80 opacity-80'
                        : !recipe.requiresBench
                          ? 'bg-[#0f172a] border-emerald-500/30'
                          : 'bg-[#0f172a] border-slate-800'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {renderRecipeIcon(recipe)}
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-100">
                        <span>{recipe.name}</span>
                        {!recipe.outputUpgrade && (
                          <span className="font-mono-num text-xs text-sky-400">
                            ×{recipe.outputCount}
                          </span>
                        )}
                        {!recipe.requiresBench ? (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/40 text-[10px] font-bold text-emerald-300">
                            Manual
                          </span>
                        ) : (
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-bold flex items-center gap-0.5 ${
                              benchLocked
                                ? 'bg-amber-950/80 border-amber-500/45 text-amber-300'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                            }`}
                          >
                            {benchLocked && <Lock className="w-2.5 h-2.5" />}
                            Bancada
                          </span>
                        )}
                        {techLocked && reqTech && (
                          <span className="px-1.5 py-0.5 rounded bg-fuchsia-950/90 border border-fuchsia-500/45 text-[10px] font-bold text-fuchsia-200 flex items-center gap-1">
                            <Gem className="w-2.5 h-2.5 text-fuchsia-400" />
                            Tec: {reqTech.name} ({reqTech.angelitaCost} Ang.)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{recipe.description}</p>
                      <div className="flex flex-wrap gap-3 mt-1.5 text-xs font-mono-num">
                        {recipe.ingredients.map((ing) => {
                          const have = inventory[ing.block] || 0;
                          const ok = isCreative || have >= ing.count;
                          return (
                            <span
                              key={ing.block}
                              className={ok ? 'text-emerald-400' : 'text-rose-400'}
                            >
                              {BLOCK_DEFS[ing.block]?.shortName}: {have}/{ing.count}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  {upgradeStatus !== 'installed' && techLocked && reqTech ? (
                    canResearchNow ? (
                      <button
                        type="button"
                        onClick={() => onUnlockTech(reqTech.id)}
                        className="px-3.5 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Gem className="w-3.5 h-3.5" />
                        Pesquisar ({reqTech.angelitaCost} Ang.)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenTechTree}
                        className="px-3.5 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap bg-fuchsia-950/80 hover:bg-fuchsia-900/80 border border-fuchsia-500/45 text-fuchsia-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <FlaskConical className="w-3.5 h-3.5 text-fuchsia-400" />
                        {techPrereqsMet ? `Falta ${reqTech.angelitaCost - angelitas} Ang.` : 'Ver Pré-req. (L)'}
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => onCraft(recipe.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap ${
                        upgradeStatus === 'installed'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/60 cursor-default'
                          : benchLocked
                            ? 'bg-amber-950/60 text-amber-300/80 border border-amber-500/30 cursor-not-allowed'
                            : canCraft
                              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {upgradeStatus === 'installed'
                        ? 'Instalado'
                        : benchLocked
                          ? 'Requer Bancada'
                          : upgradeStatus === 'prereq'
                            ? 'Requer Nv. anterior'
                            : recipe.outputUpgrade
                              ? 'Melhorar'
                              : 'Fabricar'}
                    </button>
                  )}
                </div>
              );
            })}

          {tab === 'blueprints' && (
            <>
              <div className="p-3 rounded-lg bg-sky-950/35 border border-sky-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-sky-100">
                  <strong>{BLUEPRINTS.length} projetos de fábrica</strong> (5 por classe: Bases, HV, SV e CV) + crie os seus no{' '}
                  <strong>Estúdio (N)</strong>.
                </span>
                <button
                  type="button"
                  onClick={onOpenBlueprintStudio}
                  className="px-3 py-1.5 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer whitespace-nowrap"
                >
                  Abrir Estúdio (N)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBlueprintFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                    blueprintFilter === 'all'
                      ? 'bg-slate-700 border-slate-500 text-white'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Todos ({allBlueprints.length})
                </button>
                {BLUEPRINT_CLASS_ORDER.map((cat) => {
                  const meta = BLUEPRINT_CLASS_META[cat];
                  const count = BLUEPRINTS.filter((b) => getBlueprintCategory(b) === cat).length;
                  const active = blueprintFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBlueprintFilter(cat)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                      style={active ? { borderColor: meta.accentColor } : undefined}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.accentColor }}
                      />
                      {meta.shortLabel} ({count})
                    </button>
                  );
                })}
                {customBlueprints.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBlueprintFilter('custom')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                      blueprintFilter === 'custom'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                        : 'bg-slate-900/80 border-slate-800 text-sky-300 hover:text-sky-100'
                    }`}
                  >
                    Meus ({customBlueprints.length})
                  </button>
                )}
              </div>

              {filteredBlueprints.map((bp) => {
                const canBuild =
                  isCreative || bp.cost.every((c) => (inventory[c.block] || 0) >= c.count);
                const isShipBp = Boolean(bp.shipClass);
                const isCustom = Boolean(bp.isCustom);
                const catMeta = BLUEPRINT_CLASS_META[getBlueprintCategory(bp)];
                return (
                  <div
                    key={bp.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg border ${
                      isCustom
                        ? 'bg-sky-950/20 border-sky-500/45'
                        : isShipBp && !hasBuiltShip
                          ? 'bg-amber-950/20 border-amber-500/50'
                          : 'bg-[#0f172a] border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-100">
                        {isShipBp ? (
                          <Rocket
                            className="w-4 h-4 shrink-0"
                            style={{ color: catMeta.accentColor }}
                          />
                        ) : (
                          <Layers className="w-4 h-4 shrink-0" style={{ color: catMeta.accentColor }} />
                        )}
                        {bp.name}
                        <span
                          className="px-1.5 py-0.5 rounded bg-slate-900 border text-[10px] font-bold"
                          style={{ borderColor: `${catMeta.accentColor}66`, color: catMeta.accentColor }}
                        >
                          {catMeta.shortLabel}
                        </span>
                        {bp.roleTag && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-[10px] text-slate-300 font-medium">
                            {bp.roleTag}
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 text-[10px] font-mono-num text-slate-400">
                          {bp.blocks.length} blocos
                        </span>
                        {isCustom && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[10px] text-sky-200 font-bold">
                            Meu Blueprint
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{bp.description}</p>
                      <div className="flex flex-wrap gap-3 mt-2 text-xs font-mono-num">
                        {bp.cost.slice(0, 8).map((c) => {
                          const have = inventory[c.block] || 0;
                          const ok = isCreative || have >= c.count;
                          return (
                            <span
                              key={c.block}
                              className={ok ? 'text-emerald-400' : 'text-rose-400'}
                            >
                              {BLOCK_DEFS[c.block]?.shortName}:{' '}
                              {isCreative ? `×${c.count}` : `${have}/${c.count}`}
                            </span>
                          );
                        })}
                        {bp.cost.length > 8 && (
                          <span className="text-slate-500">+{bp.cost.length - 8} tipos</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!canBuild}
                        onClick={() => {
                          onDeployBlueprint(bp.id);
                          onClose();
                        }}
                        className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${
                          canBuild
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isCreative
                          ? 'Posicionar Grátis'
                          : isShipBp
                            ? 'Posicionar Chassi Editável'
                            : 'Construir à Frente'}
                      </button>
                      {isCustom && (
                        <button
                          type="button"
                          aria-label="Excluir Blueprint"
                          onClick={() => onDeleteBlueprint(bp.id)}
                          className="p-2 rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {tab === 'bag' && (
            <>
              {ownedBlocks.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  Sua mochila de blocos está vazia. Minere Basalto/Regolito/Gelo ou saqueie
                  localidades no Mapa (M) para coletar materiais.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ownedBlocks.map((def) => (
                    <button
                      key={def.id}
                      type="button"
                      onClick={() => {
                        onEquipBlock(def.id);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#0f172a] hover:bg-slate-800 border border-slate-800 text-left cursor-pointer"
                    >
                      {tilePreviews[def.id] && (
                        <img
                          src={tilePreviews[def.id]}
                          alt={def.name}
                          className="w-8 h-8 [image-rendering:pixelated] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {def.shortName}
                        </div>
                        <div className="font-mono-num text-[11px] text-sky-400">
                          {isCreative ? '∞ Criativo' : `Qtd: ${inventory[def.id] || 0}`}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface CoopModalProps {
  connected: boolean;
  roomCode: string;
  players: RemotePlayerInfo[];
  chat: ChatMessage[];
  onSwitchRoom: (code: string, online: boolean) => void;
  onSendChat: (text: string) => void;
  onClose: () => void;
}

export const CoopModal: React.FC<CoopModalProps> = ({
  connected,
  roomCode,
  players,
  chat,
  onSwitchRoom,
  onSendChat,
  onClose,
}) => {
  const [inputRoom, setInputRoom] = useState(roomCode);
  const [chatText, setChatText] = useState('');
  const [copied, setCopied] = useState(false);

  const copyInvite = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    navigator.clipboard?.writeText(url.toString()).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText('');
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-xl max-h-[85vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display font-bold text-base text-slate-100">
              Multiplayer Cooperativo Online
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={14}
              value={inputRoom}
              onChange={(e) => setInputRoom(e.target.value.toUpperCase())}
              className="flex-1 px-3 py-2 text-sm font-mono-num uppercase bg-[#0f172a] border border-slate-700 rounded-lg text-sky-300"
              placeholder="Código da Sala"
            />
            <button
              type="button"
              onClick={() => onSwitchRoom(inputRoom, true)}
              className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Entrar na Sala
            </button>
            <button
              type="button"
              onClick={copyInvite}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Link Copiado' : 'Convidar'}
            </button>
          </div>

          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>
              Estado: {connected ? `Conectado à sala ${roomCode}` : 'Desconectado / Modo Solo'}
            </span>
            <span className="font-mono-num text-slate-300">
              {players.length + 1} astronauta(s) na sala
            </span>
          </div>

          {players.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">Companheiros Conectados</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-800 text-xs"
                  >
                    <span className="font-semibold text-slate-100 truncate">{p.name}</span>
                    <span className="text-slate-400 shrink-0">
                      {PLANETS[p.planetId]?.name || p.planetId}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-slate-800 pt-3">
            <div className="text-xs font-semibold text-slate-300 mb-2">Rádio da Tripulação</div>
            <div className="h-36 overflow-y-auto p-3 rounded-lg bg-[#050811] border border-slate-800 space-y-1.5 text-xs">
              {chat.length === 0 ? (
                <p className="text-slate-500">
                  Compartilhe o link de convite para sobreviver, explorar localidades e construir naves com amigos.
                </p>
              ) : (
                chat.map((m) => (
                  <div key={m.id} className="leading-snug">
                    <span className="font-semibold" style={{ color: m.color }}>
                      {m.sender}:{' '}
                    </span>
                    <span className="text-slate-200">{m.text}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSend} className="mt-2 flex gap-2">
              <input
                type="text"
                maxLength={140}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Enviar mensagem para a tripulação..."
                className="flex-1 px-3 py-2 text-xs bg-[#0f172a] border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Enviar
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  phase: GamePhase;
  gameMode: GameMode;
  difficulty: DifficultyLevel;
  modularDifficulty: ModularDifficultyConfig;
  dayCycleMinutes: number;
  quality: QualityPreset;
  audio: AudioSettings;
  showTouchControls: boolean;
  lastAutoSaveAt: number | null;
  lastDeathLevelLoss: { fromLevel: number; toLevel: number } | null;
  onChangeQuality: (q: QualityPreset) => void;
  onToggleMute: () => void;
  onChangeMasterVolume: (vol: number) => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (vol: number) => void;
  onToggleSfx: () => void;
  onChangeSfxVolume: (vol: number) => void;
  onTestSfx: () => void;
  onResetAudio: () => void;
  onChangeModularDifficulty: (patch: Partial<ModularDifficultyConfig>) => void;
  onToggleTouchControls: () => void;
  invertShipPitchY: boolean;
  gamepadConnected: boolean;
  gamepadName: string | null;
  onToggleInvertShipPitchY: () => void;
  onManualSave: () => void;
  onSaveAsNewSlot: () => void;
  onResume: () => void;
  onRespawn: (optionId?: string) => void;
  onReturnToTitle: () => void;
  activeSaveName: string;
  respawnOptions?: RespawnEvaluationSnapshot | null;
}

function formatSaveTimestamp(ts: number): string {
  const d = new Date(ts);
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  const ss = d.getSeconds().toString().padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  phase,
  activeSaveName,
  gameMode,
  difficulty,
  modularDifficulty,
  dayCycleMinutes,
  quality,
  audio,
  showTouchControls,
  lastAutoSaveAt,
  lastDeathLevelLoss,
  onChangeQuality,
  onToggleMute,
  onChangeMasterVolume,
  onToggleMusic,
  onChangeMusicVolume,
  onToggleSfx,
  onChangeSfxVolume,
  onTestSfx,
  onResetAudio,
  onChangeModularDifficulty,
  onToggleTouchControls,
  invertShipPitchY,
  gamepadConnected,
  gamepadName,
  onToggleInvertShipPitchY,
  onManualSave,
  onSaveAsNewSlot,
  onResume,
  onRespawn,
  onReturnToTitle,
  respawnOptions,
}) => {
  const [showDifficultyRules, setShowDifficultyRules] = useState(false);
  const [selectedRespawnId, setSelectedRespawnId] = useState<string | null>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const isGameOver = phase === 'gameover';
  const isPermadeathGameOver = isGameOver && gameMode === 'survival' && modularDifficulty.permadeath;
  const diffLabel = DIFFICULTY_SETTINGS[difficulty]?.label ?? 'Normal';

  const activeRespawnId = (() => {
    if (!respawnOptions || respawnOptions.options.length === 0) return undefined;
    if (selectedRespawnId) {
      const found = respawnOptions.options.find((o) => o.id === selectedRespawnId && o.available);
      if (found) return found.id;
    }
    return respawnOptions.recommendedOptionId;
  })();

  const selectedRespawnOption: RespawnOption | undefined = respawnOptions?.options.find(
    (o) => o.id === activeRespawnId,
  );

  const getRespawnStatusBadge = (opt: RespawnOption): { label: string; cls: string } => {
    switch (opt.state) {
      case 'bound_ready':
        return { label: 'HOME ATIVO', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50' };
      case 'ready':
        return { label: 'DISPONÍVEL', cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50' };
      case 'fallback':
        return { label: 'FALLBACK', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/50' };
      case 'unpowered':
        return { label: 'SEM ENERGIA', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/50' };
      case 'damaged':
        return { label: 'DESTRUÍDA', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/50' };
      case 'obstructed':
        return { label: 'OBSTRUÍDA', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/50' };
      case 'cooldown':
        return {
          label: `RECARGA ${opt.cooldownRemainingSec}s`,
          cls: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
        };
      case 'restricted':
      default:
        return { label: 'BLOQUEADA', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/50' };
    }
  };

  const gameOverTitle = isPermadeathGameOver
    ? 'Morte Permanente — Expedição Encerrada'
    : modularDifficulty.deathPenalty === 'keep'
      ? 'Traje Crítico — Itens Preservados'
      : 'Traje Crítico — Túmulo Tecnológico Criado';

  const gameOverDescription = isPermadeathGameOver
    ? 'Seu traje sofreu falha fatal no modo Morte Permanente. O progresso e o save desta expedição foram apagados definitivamente.'
    : modularDifficulty.deathPenalty === 'keep'
      ? 'Sua regra de dificuldade modular mantém todo o seu inventário intacto ao retornar para a cápsula.'
      : modularDifficulty.deathPenalty === 'tomb_timed'
        ? 'Todo o seu inventário (incluindo Angelitas carregadas) foi selado em um Túmulo Tecnológico marcado no Mapa (M). Você tem 24 minutos para recuperá-lo!'
        : 'Todo o seu inventário (incluindo Angelitas carregadas) foi selado em um Túmulo Tecnológico marcado no Mapa (M). Ele permanece no planeta até você recuperá-lo.';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
      <div
        className={`w-full ${
          isGameOver && !isPermadeathGameOver
            ? 'max-w-lg'
            : showDifficultyRules && !isGameOver
              ? 'max-w-md'
              : 'max-w-sm'
        } max-h-[90vh] overflow-y-auto bg-[#080d1a] border ${
          isPermadeathGameOver ? 'border-rose-500/75' : 'border-slate-700'
        } rounded-xl p-6 shadow-2xl space-y-4`}
      >
        <div>
          <h2
            className={`font-display font-bold text-xl flex items-center gap-2 ${
              isPermadeathGameOver ? 'text-rose-300' : 'text-slate-100'
            }`}
          >
            {isPermadeathGameOver && <Skull className="w-5 h-5 text-rose-400 shrink-0" />}
            <span>
              {isGameOver
                ? gameOverTitle
                : gameMode === 'creative'
                  ? 'Modo Criativo Pausado'
                  : 'Expedição Pausada'}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            {isGameOver
              ? gameOverDescription
              : `Save: ${activeSaveName} · Dificuldade: ${diffLabel}${
                  gameMode === 'survival' && modularDifficulty.permadeath ? ' · Morte Permanente' : ''
                } · Ciclo: ${dayCycleMinutes} min${
                  lastAutoSaveAt ? ` · Salvo: ${formatSaveTimestamp(lastAutoSaveAt)}` : ''
                }`}
          </p>
        </div>

        {isGameOver && !isPermadeathGameOver && lastDeathLevelLoss && (
          <div className="p-3 rounded-lg bg-rose-950/55 border border-rose-500/45 flex items-start gap-2.5">
            <TrendingDown className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-snug">
              <div className="font-display font-bold text-rose-200">
                {lastDeathLevelLoss.fromLevel > lastDeathLevelLoss.toLevel
                  ? `Penalidade de Morte: -1 Nível (Nv. ${lastDeathLevelLoss.fromLevel} → Nv. ${lastDeathLevelLoss.toLevel})`
                  : `Penalidade de Morte: Nível ${lastDeathLevelLoss.toLevel} (mínimo)`}
              </div>
              <p className="text-rose-200/80 mt-0.5">
                {lastDeathLevelLoss.fromLevel > lastDeathLevelLoss.toLevel
                  ? 'A cada morte você regride 1 nível. Suas tecnologias pesquisadas permanecem desbloqueadas.'
                  : 'Você já está no Nível 1. Continue evoluindo para ganhar novos pontos de habilidade.'}
              </p>
            </div>
          </div>
        )}

        {!isGameOver && (
          <div className="space-y-3">
            <div>
              <div className="text-xs font-medium text-slate-300 mb-1.5">Qualidade Gráfica</div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0f172a] border border-slate-800 rounded-lg">
                {(['low', 'medium', 'high'] as QualityPreset[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeQuality(q)}
                    className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      quality === q ? 'bg-slate-200 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {QUALITY_SETTINGS[q].label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="w-full py-2 px-3 rounded-lg bg-[#0f172a] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-sky-400" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-sky-400" />
                )}
                Tela Inteira (F11)
              </span>
              <span className={`font-mono-num ${isFullscreen ? 'text-emerald-300' : 'text-slate-400'}`}>
                {isFullscreen ? 'Ativada' : 'Desativada'}
              </span>
            </button>

            {gameMode === 'survival' && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowDifficultyRules((v) => !v)}
                  className="w-full py-2 px-3 rounded-lg bg-[#0f172a] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-sky-400" />
                    Regras de Dificuldade ({diffLabel})
                  </span>
                  {showDifficultyRules ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                {showDifficultyRules && (
                  <ModularDifficultyEditor
                    value={modularDifficulty}
                    onChange={(next) => onChangeModularDifficulty(next)}
                    variant="pause"
                    compact
                  />
                )}
              </div>
            )}

            <AudioMixerPanel
              audio={audio}
              onToggleMute={onToggleMute}
              onChangeMasterVolume={onChangeMasterVolume}
              onToggleMusic={onToggleMusic}
              onChangeMusicVolume={onChangeMusicVolume}
              onToggleSfx={onToggleSfx}
              onChangeSfxVolume={onChangeSfxVolume}
              onTestSfx={onTestSfx}
              onResetDefaults={onResetAudio}
              variant="pause"
            />

            <button
              type="button"
              onClick={onToggleInvertShipPitchY}
              className="w-full py-2 px-3 rounded-lg bg-[#0f172a] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
                Voo 3D (X/Y/Z) — Inverter Eixo Y
              </span>
              <span className={`font-mono-num ${invertShipPitchY ? 'text-amber-300' : 'text-sky-300'}`}>
                {invertShipPitchY ? 'Invertido' : 'Normal'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTouchControls}
              className="w-full py-2 px-3 rounded-lg bg-[#0f172a] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-sky-400" />
                Controles de Toque na Tela
              </span>
              <span className="font-mono-num text-sky-300">
                {showTouchControls ? 'Ativado' : 'Desativado'}
              </span>
            </button>

            <div className="p-2.5 rounded-lg bg-[#0f172a] border border-slate-800 text-[11px] text-slate-300 space-y-1">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
                  Controle / Analógico (Gamepad)
                </span>
                <span className={gamepadConnected ? 'text-emerald-300' : 'text-slate-500'}>
                  {gamepadConnected ? `${gamepadName ?? 'Conectado'}` : 'Desconectado'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Analógico Esq: Mover · Analógico Dir: Voo 3D (X/Y/Z) · RB/LB (A/B): Subir/Descer · LT: Turbo · RT: Canhões/Minerar · Y: Pilotar · X: Interior/Interagir
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {isGameOver ? (
            isPermadeathGameOver ? (
              <button
                type="button"
                onClick={onReturnToTitle}
                className="w-full py-3 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Voltar ao Menu Principal
              </button>
            ) : (
              <div className="space-y-3">
                {respawnOptions?.homeLostNotice && (
                  <div className="p-3 rounded-lg bg-amber-950/55 border border-amber-500/45 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs leading-snug text-amber-100">
                      <div className="font-display font-bold text-amber-300">Aviso de Home Spawn</div>
                      <p className="text-amber-200/85 mt-0.5">{respawnOptions.homeLostNotice}</p>
                    </div>
                  </div>
                )}

                {respawnOptions && respawnOptions.options.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-cyan-400" />
                        Escolha o Ponto de Respawn
                      </span>
                      <span className="text-[10px] text-slate-500 font-normal normal-case">
                        Somente Câmaras BA/CV energizadas
                      </span>
                    </div>

                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                      {respawnOptions.options.map((opt) => {
                        const badge = getRespawnStatusBadge(opt);
                        const isSelected = activeRespawnId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={!opt.available}
                            onClick={() => opt.available && setSelectedRespawnId(opt.id)}
                            className={`w-full text-left p-3 rounded-lg border transition-colors ${
                              !opt.available
                                ? 'bg-[#0b1222]/70 border-slate-800/90 opacity-65 cursor-not-allowed'
                                : isSelected
                                  ? 'bg-cyan-950/60 border-cyan-400/80 shadow-[0_0_0_1px_rgba(34,211,238,0.35)] cursor-pointer'
                                  : 'bg-[#0f172a] hover:bg-slate-800/90 border-slate-700/80 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-display font-bold text-xs text-slate-100 truncate">
                                  {opt.title}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">{opt.subtitle}</div>
                              </div>
                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-num font-bold ${badge.cls}`}
                                >
                                  {badge.label}
                                </span>
                                {opt.powerBurstKwh > 0 && (
                                  <span className="text-[10px] font-mono-num text-amber-300/90 flex items-center gap-0.5">
                                    <Zap className="w-2.5 h-2.5" />-{opt.powerBurstKwh} kWh
                                  </span>
                                )}
                              </div>
                            </div>
                            {!opt.available && opt.unavailableReason && (
                              <div className="mt-1.5 text-[11px] text-rose-300/90 leading-snug">
                                Motivo: {opt.unavailableReason}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onRespawn(activeRespawnId)}
                  className={`w-full py-3 px-4 rounded-lg font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                    selectedRespawnOption?.kind === 'home_chamber' ||
                    selectedRespawnOption?.kind === 'other_chamber'
                      ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  {selectedRespawnOption
                    ? selectedRespawnOption.kind === 'home_chamber' ||
                      selectedRespawnOption.kind === 'other_chamber'
                      ? `Clonar em ${selectedRespawnOption.title.replace('Câmara de Clonagem — ', '')}`
                      : `Renascer: ${selectedRespawnOption.title}`
                    : 'Retornar à Cápsula'}
                </button>
              </div>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={onResume}
                className="w-full py-3 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Continuar Exploração
              </button>
              <button
                type="button"
                onClick={onManualSave}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-500/45 text-emerald-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-emerald-400" />
                Salvar Progresso Agora
              </button>
              {!(gameMode === 'survival' && modularDifficulty.permadeath) && (
                <button
                  type="button"
                  onClick={onSaveAsNewSlot}
                  className="w-full py-2.5 px-4 rounded-lg bg-sky-950/75 hover:bg-sky-900/75 border border-sky-500/40 text-sky-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-sky-400" />
                  Salvar Como Novo Save
                </button>
              )}
              <button
                type="button"
                onClick={onReturnToTitle}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0f172a] hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Voltar ao Menu (Trocar Save)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
