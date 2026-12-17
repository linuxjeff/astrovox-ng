import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Flame,
  Hammer,
  MapPin,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  BlockId,
  GameMode,
  HOTBAR_SIZE,
  MaybeInventorySlot,
  weaponToItemId,
} from '../game/types';
import {
  computeWeaponDps,
  getWeaponDurabilityPct,
  getWeaponRepairCost,
  getWeaponScrapYield,
  MAX_ARSENAL_SIZE,
  ProceduralWeapon,
  WEAPON_ARCHETYPE_META,
  WEAPON_ELEMENT_META,
  WEAPON_MANUFACTURER_META,
  WEAPON_RARITY_META,
  WeaponElement,
  WeaponRarity,
} from '../game/weapons';

interface ArsenalModalProps {
  gameMode: GameMode;
  weapons: ProceduralWeapon[];
  equippedWeaponId: string | null;
  inventorySlots: MaybeInventorySlot[];
  inventory: Record<number, number>;
  ammoCount: number;
  weaponTier: number;
  onEquipWeapon: (id: string) => void;
  onRepairWeapon: (id: string) => void;
  onScrapWeapon: (id: string) => void;
  onClose: () => void;
}

const ELEMENT_ICON: Record<WeaponElement, React.ReactNode> = {
  kinetic: <Crosshair className="w-3 h-3" />,
  incendiary: <Flame className="w-3 h-3" />,
  shock: <Zap className="w-3 h-3" />,
  cryo: <Snowflake className="w-3 h-3" />,
  quantum: <Sparkles className="w-3 h-3" />,
};

export const ArsenalModal: React.FC<ArsenalModalProps> = ({
  gameMode,
  weapons,
  equippedWeaponId,
  inventorySlots,
  inventory,
  ammoCount,
  weaponTier,
  onEquipWeapon,
  onRepairWeapon,
  onScrapWeapon,
  onClose,
}) => {
  const [rarityFilter, setRarityFilter] = useState<WeaponRarity | 'all'>('all');
  const [sortBy, setSortBy] = useState<'rarity' | 'dps' | 'recent'>('rarity');

  const isCreative = gameMode === 'creative';
  const titaniumCount = inventory[BlockId.TITANIUM_ORE] || 0;
  const crystalCount = inventory[BlockId.ENERGY_CRYSTAL] || 0;

  const equippedWeapon = useMemo(
    () => weapons.find((w) => w.id === equippedWeaponId) ?? weapons[0] ?? null,
    [weapons, equippedWeaponId],
  );
  const equippedDps = equippedWeapon ? computeWeaponDps(equippedWeapon) : 0;

  const filteredWeapons = useMemo(() => {
    const list =
      rarityFilter === 'all' ? [...weapons] : weapons.filter((w) => w.rarity === rarityFilter);
    list.sort((a, b) => {
      if (a.id === equippedWeapon?.id) return -1;
      if (b.id === equippedWeapon?.id) return 1;
      if (sortBy === 'dps') return computeWeaponDps(b) - computeWeaponDps(a);
      if (sortBy === 'recent') return b.foundAt - a.foundAt;
      const rDiff = WEAPON_RARITY_META[b.rarity].order - WEAPON_RARITY_META[a.rarity].order;
      return rDiff !== 0 ? rDiff : computeWeaponDps(b) - computeWeaponDps(a);
    });
    return list;
  }, [weapons, rarityFilter, sortBy, equippedWeapon]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-[#090e1c] border border-slate-700/80 shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-[#0d1426] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Crosshair className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-slate-100 flex items-center gap-2">
                Arsenal Procedural
                <span className="font-mono-num text-xs px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300">
                  {weapons.length}/{MAX_ARSENAL_SIZE}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Armas são itens físicos da Barra Rápida (1–9 ou Tab) · Sofrem desgaste a cada tiro e podem ser
                consertadas até <strong className="text-amber-300">3 vezes</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-xs font-mono-num">
              <span className="text-sky-300">Titânio: {isCreative ? '∞' : titaniumCount}</span>
              <span className="text-purple-300">Cristal: {isCreative ? '∞' : crystalCount}</span>
              <span className="text-amber-300">Munição: {isCreative ? '∞' : ammoCount}</span>
              {weaponTier >= 2 && (
                <span className="text-emerald-300 border-l border-slate-700 pl-2">Calib. +20%</span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filters & Sorting */}
        <div className="px-5 py-2.5 border-b border-slate-800/80 bg-[#0b1120] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'legendary', 'epic', 'rare', 'uncommon', 'common'] as const).map((r) => {
              const active = rarityFilter === r;
              const label = r === 'all' ? 'Todas' : WEAPON_RARITY_META[r].label;
              const dotColor = r === 'all' ? '#94a3b8' : WEAPON_RARITY_META[r].color;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRarityFilter(r)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-slate-800 border-slate-500 text-white'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dotColor }} />
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-slate-500">Ordenar:</span>
            {([
              ['rarity', 'Raridade'],
              ['dps', 'Maior DPS'],
              ['recent', 'Recentes'],
            ] as const).map(([key, lbl]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSortBy(key)}
                className={`px-2 py-1 rounded border cursor-pointer font-semibold ${
                  sortBy === key
                    ? 'bg-sky-500/20 border-sky-500/50 text-sky-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Weapons Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {filteredWeapons.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-slate-400">
              <Crosshair className="w-9 h-9 mx-auto text-slate-600" />
              <div className="text-sm font-semibold text-slate-200">
                Nenhuma arma encontrada neste filtro.
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Explore cápsulas de suprimentos, masmorras subterrâneas, locais em órbita e derrote tropas
                Zirax nos planetas para descobrir armas procedurais únicas!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredWeapons.map((w) => {
                const isEquipped = w.id === equippedWeapon?.id;
                const hotbarIdx = inventorySlots
                  .slice(0, HOTBAR_SIZE)
                  .findIndex((s) => s?.itemId === weaponToItemId(w.id));
                const rMeta = WEAPON_RARITY_META[w.rarity];
                const mMeta = WEAPON_MANUFACTURER_META[w.manufacturer];
                const aMeta = WEAPON_ARCHETYPE_META[w.archetype];
                const eMeta = WEAPON_ELEMENT_META[w.element];

                const dps = computeWeaponDps(w);
                const dpsDiff = isEquipped ? 0 : Math.round((dps - equippedDps) * 10) / 10;
                const durPct = getWeaponDurabilityPct(w);
                const isBroken = w.durability <= 0;
                const repairsRemaining = Math.max(0, w.maxRepairs - w.repairsUsed);
                const repairCost = getWeaponRepairCost(w);
                const scrapYield = getWeaponScrapYield(w);
                const canAffordRepair =
                  isCreative ||
                  (titaniumCount >= repairCost.titanium && crystalCount >= repairCost.crystal);
                const canRepair = repairsRemaining > 0 && w.durability < w.maxDurability;

                const shotsPerSec = Math.round((1 / w.fireCooldown) * 10) / 10;

                return (
                  <div
                    key={w.id}
                    className={`rounded-xl border flex flex-col justify-between overflow-hidden transition-all ${rMeta.borderClass} ${rMeta.bgClass} ${
                      isEquipped ? 'ring-2 ring-amber-400/75 shadow-lg shadow-amber-500/10' : ''
                    }`}
                  >
                    {/* Card Top Strip */}
                    <div>
                      <div
                        className="h-1.5 w-full"
                        style={{ backgroundColor: rMeta.color }}
                      />
                      <div className="p-3.5 space-y-2.5">
                        {/* Title & Rarity */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-950/80 border"
                                style={{ color: rMeta.color, borderColor: `${rMeta.color}66` }}
                              >
                                {rMeta.label}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-300 px-1.5 py-0.5 rounded bg-slate-950/60 border border-slate-700/70">
                                {aMeta.label}
                              </span>
                              <span className="text-[10px] font-mono-num text-slate-400">
                                Nv.{w.level}
                              </span>
                            </div>
                            <h3
                              className="font-display font-bold text-sm mt-1 truncate"
                              style={{ color: rMeta.color }}
                            >
                              {w.name}
                            </h3>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                              <span style={{ color: mMeta.accent }}>{mMeta.name}</span>
                              <span>·</span>
                              <span className="truncate flex items-center gap-0.5">
                                <MapPin className="w-2.5 h-2.5 shrink-0" />
                                {w.foundPlanetName}
                              </span>
                            </div>
                          </div>

                          {hotbarIdx >= 0 ? (
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 flex items-center gap-1 ${
                                isEquipped
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-sky-950 border border-sky-500/50 text-sky-200'
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {isEquipped ? `Ativa · Slot ${hotbarIdx + 1}` : `Barra · Slot ${hotbarIdx + 1}`}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400 text-[10px] font-semibold shrink-0">
                              Mochila
                            </span>
                          )}
                        </div>

                        {/* Element Badge */}
                        <div
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950/75 border text-[11px] flex items-center justify-between gap-2"
                          style={{ borderColor: `${eMeta.color}44` }}
                        >
                          <span
                            className="font-semibold flex items-center gap-1.5"
                            style={{ color: eMeta.color }}
                          >
                            {ELEMENT_ICON[w.element]}
                            {eMeta.label}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate">{eMeta.effectNote}</span>
                        </div>

                        {/* Borderlands Stat Block */}
                        <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono-num">
                          <div className="px-2 py-1.5 rounded bg-slate-950/70 border border-slate-800/90 flex items-center justify-between">
                            <span className="text-slate-400">Dano</span>
                            <span className="text-slate-100 font-bold">
                              {w.damage.toFixed(1)}
                              {w.pellets > 1 ? `×${w.pellets}` : ''}
                            </span>
                          </div>
                          <div className="px-2 py-1.5 rounded bg-slate-950/70 border border-slate-800/90 flex items-center justify-between">
                            <span className="text-slate-400">DPS</span>
                            <span className="font-bold flex items-center gap-1 text-amber-200">
                              {dps.toFixed(1)}
                              {!isEquipped && dpsDiff !== 0 && (
                                <span
                                  className={`text-[9px] ${
                                    dpsDiff > 0 ? 'text-emerald-400' : 'text-rose-400'
                                  }`}
                                >
                                  {dpsDiff > 0 ? `▲` : `▼`}
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="px-2 py-1.5 rounded bg-slate-950/70 border border-slate-800/90 flex items-center justify-between">
                            <span className="text-slate-400">Cadência</span>
                            <span className="text-slate-200">{shotsPerSec}/s</span>
                          </div>
                          <div className="px-2 py-1.5 rounded bg-slate-950/70 border border-slate-800/90 flex items-center justify-between">
                            <span className="text-slate-400">Crítico</span>
                            <span className="text-sky-300">{Math.round(w.critChance * 100)}%</span>
                          </div>
                        </div>

                        {/* Special Perk / Flavor Text */}
                        {w.perkTitle && (
                          <div className="p-2 rounded-lg bg-amber-950/35 border border-amber-500/35 text-[11px]">
                            <div className="font-bold text-amber-300 flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              {w.perkTitle}
                            </div>
                            <div className="text-slate-300 text-[10px] mt-0.5 leading-snug">
                              {w.perkDesc}
                            </div>
                            {w.flavorText && (
                              <div className="text-rose-300/90 italic text-[10px] mt-1 font-medium">
                                {w.flavorText}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Durability Bar & 3-Repair Limit Indicator */}
                        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`font-semibold flex items-center gap-1 ${
                                isBroken
                                  ? 'text-rose-400'
                                  : durPct <= 25
                                    ? 'text-amber-300'
                                    : 'text-slate-300'
                              }`}
                            >
                              {isBroken ? (
                                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                              ) : durPct <= 25 ? (
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                              ) : (
                                <Wrench className="w-3 h-3 text-slate-400" />
                              )}
                              {isBroken ? 'QUEBRADA (0%)' : `Integridade ${durPct}%`}
                            </span>
                            <span className="font-mono-num text-[10px] text-slate-400">
                              {Math.ceil(w.durability)}/{w.maxDurability} tiros
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${durPct}%`,
                                backgroundColor: isBroken
                                  ? '#f43f5e'
                                  : durPct <= 25
                                    ? '#f59e0b'
                                    : durPct <= 55
                                      ? '#38bdf8'
                                      : '#22c55e',
                              }}
                            />
                          </div>
                          <div className="flex items-center justify-between pt-0.5 text-[10px]">
                            <span className="text-slate-400">Consertos restantes:</span>
                            <div className="flex items-center gap-1">
                              {[0, 1, 2].map((pip) => {
                                const available = pip < repairsRemaining;
                                return (
                                  <span
                                    key={pip}
                                    title={available ? 'Conserto disponível' : 'Conserto já usado'}
                                    className={`w-4 h-2 rounded-sm border ${
                                      available
                                        ? 'bg-emerald-400 border-emerald-300'
                                        : 'bg-slate-800 border-slate-700'
                                    }`}
                                  />
                                );
                              })}
                              <span
                                className={`ml-1 font-mono-num font-bold ${
                                  repairsRemaining === 0 ? 'text-rose-400' : 'text-emerald-300'
                                }`}
                              >
                                {repairsRemaining}/{w.maxRepairs}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="px-3.5 pb-3.5 pt-1 space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={isEquipped && hotbarIdx >= 0}
                          onClick={() => onEquipWeapon(w.id)}
                          className={`py-1.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
                            isEquipped && hotbarIdx >= 0
                              ? 'bg-slate-800 text-slate-500 cursor-default'
                              : 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                          }`}
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          {isEquipped && hotbarIdx >= 0
                            ? `Na Barra (${hotbarIdx + 1})`
                            : hotbarIdx >= 0
                              ? `Selecionar (${hotbarIdx + 1})`
                              : 'Colocar na Barra'}
                        </button>

                        <button
                          type="button"
                          disabled={!canRepair || !canAffordRepair}
                          onClick={() => onRepairWeapon(w.id)}
                          title={
                            repairsRemaining === 0
                              ? 'Limite de 3 consertos atingido'
                              : w.durability >= w.maxDurability
                                ? 'Durabilidade já em 100%'
                                : `Custo: ${repairCost.titanium} Titânio + ${repairCost.crystal} Cristal`
                          }
                          className={`py-1.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
                            repairsRemaining === 0
                              ? 'bg-rose-950/60 border border-rose-500/40 text-rose-400 cursor-not-allowed'
                              : !canRepair || !canAffordRepair
                                ? 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                          }`}
                        >
                          <Hammer className="w-3.5 h-3.5" />
                          {repairsRemaining === 0
                            ? 'Sem Consertos'
                            : w.durability >= w.maxDurability
                              ? '100%'
                              : isCreative
                                ? 'Consertar'
                                : `Consertar (${repairCost.titanium}Ti/${repairCost.crystal}Cr)`}
                        </button>
                      </div>

                      {weapons.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onScrapWeapon(w.id)}
                          className="w-full py-1 px-2 rounded-lg bg-slate-900/90 hover:bg-rose-950/70 border border-slate-800 hover:border-rose-500/50 text-[10px] text-slate-400 hover:text-rose-200 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          Desmontar (+{scrapYield.titanium} Ti · +{scrapYield.crystal} Cr · +{scrapYield.credits} CR)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
