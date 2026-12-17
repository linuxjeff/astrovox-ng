import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Backpack,
  Footprints,
  Hammer,
  Shield,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  ARMOR_DEF_LIST,
  ARMOR_DEFS,
  ARMOR_SLOT_LABELS,
  ARMOR_SLOTS,
  ARMOR_SETS,
  ArmorBonuses,
  ArmorLoadout,
  ArmorSlot,
  getArmorDurabilityPct,
} from '../game/armor';
import {
  addItemToSlots,
  cloneSlots,
  createEmptySlots,
  quickTransferSlot,
} from '../game/inventory';
import {
  armorToItemId,
  BLOCK_DEFS,
  BlockId,
  blockToItemId,
  GameMode,
  getInventoryItemMeta,
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  InventoryItemId,
  InventorySlot,
  itemIdToArmor,
  itemIdToSpecial,
  itemIdToWeapon,
  MaybeInventorySlot,
  MINING_TIERS,
  RECIPES,
  SPECIAL_ITEM_DEFS,
  SpecialItemId,
  specialToItemId,
} from '../game/types';
import { getWeaponDurabilityPct, ProceduralWeapon } from '../game/weapons';
import { ItemIcon } from './ItemIcon';

interface InventoryModalProps {
  gameMode: GameMode;
  slots: MaybeInventorySlot[];
  selectedSlot: number;
  inventory: Record<number, number>;
  weaponsArsenal: ProceduralWeapon[];
  miningTier: number;
  miningCharge: number;
  armorLoadout: ArmorLoadout;
  armorBonuses: ArmorBonuses;
  nearCraftingBench: boolean;
  tilePreviews: Record<number, string>;
  onUpdateSlots: (nextSlots: MaybeInventorySlot[]) => void;
  onSortBackpack: () => void;
  onEquipArmorSlot: (slotIndex: number) => void;
  onUnequipArmorSlot: (slot: ArmorSlot) => void;
  onRepairArmorSlot: (slot: ArmorSlot) => void;
  onCraft: (recipeId: string) => void;
  onOpenCraft: () => void;
  onClose: () => void;
}

const HAND_RECIPES = RECIPES.filter((r) => !r.requiresBench);

export const InventoryModal: React.FC<InventoryModalProps> = ({
  gameMode,
  slots,
  selectedSlot,
  inventory,
  weaponsArsenal,
  miningTier,
  miningCharge,
  armorLoadout,
  armorBonuses,
  nearCraftingBench,
  tilePreviews,
  onUpdateSlots,
  onSortBackpack,
  onEquipArmorSlot,
  onUnequipArmorSlot,
  onRepairArmorSlot,
  onCraft,
  onOpenCraft,
  onClose,
}) => {
  const isCreative = gameMode === 'creative';
  const [tab, setTab] = useState<'inventory' | 'creative'>('inventory');
  const [held, setHeld] = useState<InventorySlot | null>(null);
  const [hoveredItem, setHoveredItem] = useState<InventoryItemId | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const heldRef = useRef<InventorySlot | null>(null);
  const slotsRef = useRef<MaybeInventorySlot[]>(slots);
  heldRef.current = held;
  slotsRef.current = slots;

  const returnHeldToInventory = () => {
    const currentHeld = heldRef.current;
    if (!currentHeld || currentHeld.count <= 0) return;
    const next = cloneSlots(slotsRef.current);
    addItemToSlots(next, currentHeld.itemId, currentHeld.count, 0, INVENTORY_SIZE);
    heldRef.current = null;
    setHeld(null);
    onUpdateSlots(next);
  };

  useEffect(() => {
    return () => {
      if (heldRef.current && heldRef.current.count > 0) {
        const next = cloneSlots(slotsRef.current);
        addItemToSlots(next, heldRef.current.itemId, heldRef.current.count, 0, INVENTORY_SIZE);
        onUpdateSlots(next);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClose = () => {
    returnHeldToInventory();
    onClose();
  };

  const handleSlotClick = (
    idx: number,
    e: React.MouseEvent,
    isRightClick: boolean,
  ) => {
    e.preventDefault();
    const next = cloneSlots(slots);
    const current = next[idx];

    if (!isRightClick && e.shiftKey) {
      if (!current) return;
      if (itemIdToArmor(current.itemId)) {
        returnHeldToInventory();
        onEquipArmorSlot(idx);
        return;
      }
      const moved =
        idx < HOTBAR_SIZE
          ? quickTransferSlot(next, idx, next, HOTBAR_SIZE, INVENTORY_SIZE)
          : quickTransferSlot(next, idx, next, 0, HOTBAR_SIZE);
      if (moved) onUpdateSlots(next);
      return;
    }

    if (!isRightClick) {
      if (!held) {
        if (!current) return;
        setHeld({ itemId: current.itemId, count: current.count });
        next[idx] = null;
        onUpdateSlots(next);
        return;
      }
      if (!current) {
        next[idx] = { itemId: held.itemId, count: held.count };
        setHeld(null);
        onUpdateSlots(next);
        return;
      }
      if (current.itemId === held.itemId) {
        const maxStack = getInventoryItemMeta(current.itemId, weaponsArsenal).maxStack;
        if (current.count < maxStack) {
          const take = Math.min(maxStack - current.count, held.count);
          next[idx] = { itemId: current.itemId, count: current.count + take };
          const rem = held.count - take;
          setHeld(rem > 0 ? { itemId: held.itemId, count: rem } : null);
          onUpdateSlots(next);
          return;
        }
      }
      // Swap
      next[idx] = { itemId: held.itemId, count: held.count };
      setHeld({ itemId: current.itemId, count: current.count });
      onUpdateSlots(next);
      return;
    }

    // Right-click on armor item when not holding anything: equip directly!
    if (!held && current && itemIdToArmor(current.itemId)) {
      onEquipArmorSlot(idx);
      return;
    }

    // Right-click: split half or place 1
    if (!held) {
      if (!current) return;
      const half = Math.ceil(current.count / 2);
      const rem = current.count - half;
      setHeld({ itemId: current.itemId, count: half });
      next[idx] = rem > 0 ? { itemId: current.itemId, count: rem } : null;
      onUpdateSlots(next);
      return;
    }

    if (!current) {
      next[idx] = { itemId: held.itemId, count: 1 };
      const rem = held.count - 1;
      setHeld(rem > 0 ? { itemId: held.itemId, count: rem } : null);
      onUpdateSlots(next);
      return;
    }

    if (current.itemId === held.itemId) {
      const maxStack = getInventoryItemMeta(current.itemId, weaponsArsenal).maxStack;
      if (current.count < maxStack) {
        next[idx] = { itemId: current.itemId, count: current.count + 1 };
        const rem = held.count - 1;
        setHeld(rem > 0 ? { itemId: held.itemId, count: rem } : null);
        onUpdateSlots(next);
      }
      return;
    }

    // Different item: swap
    next[idx] = { itemId: held.itemId, count: held.count };
    setHeld({ itemId: current.itemId, count: current.count });
    onUpdateSlots(next);
  };

  const handleCreativePick = (itemId: InventoryItemId, e: React.MouseEvent) => {
    e.preventDefault();
    const maxStack = getInventoryItemMeta(itemId, weaponsArsenal).maxStack;
    if (e.shiftKey) {
      const next = cloneSlots(slots);
      addItemToSlots(next, itemId, maxStack, 0, INVENTORY_SIZE);
      onUpdateSlots(next);
    } else {
      setHeld({ itemId, count: maxStack });
    }
  };

  const creativeCatalog: InventoryItemId[] = [
    ...Object.values(BLOCK_DEFS)
      .filter((b) => b.id !== 0)
      .map((b) => blockToItemId(b.id)),
    ...(Object.keys(SPECIAL_ITEM_DEFS) as SpecialItemId[]).map((id) => specialToItemId(id)),
    ...ARMOR_DEF_LIST.map((a) => armorToItemId(a.id)),
  ];

  const inspectedItemId = held?.itemId ?? hoveredItem;
  const inspectedMeta = inspectedItemId
    ? getInventoryItemMeta(inspectedItemId, weaponsArsenal)
    : null;
  const inspectedSpecial = inspectedItemId ? itemIdToSpecial(inspectedItemId) : null;
  const inspectedArmorId = inspectedItemId ? itemIdToArmor(inspectedItemId) : null;
  const inspectedWeaponId = inspectedItemId ? itemIdToWeapon(inspectedItemId) : null;
  const inspectedWeapon = inspectedWeaponId
    ? weaponsArsenal.find((w) => w.id === inspectedWeaponId) ?? null
    : null;

  const titaniumCount = inventory[BlockId.TITANIUM_ORE] || 0;
  const crystalCount = inventory[BlockId.ENERGY_CRYSTAL] || 0;

  const renderSlot = (idx: number, isHotbar: boolean) => {
    const slot = slots[idx];
    const isActiveHotbar = isHotbar && idx === selectedSlot;
    const isMultitool = Boolean(slot && itemIdToSpecial(slot.itemId) === 'multitool');
    const weaponId = slot ? itemIdToWeapon(slot.itemId) : null;
    const weapon = weaponId ? weaponsArsenal.find((w) => w.id === weaponId) ?? null : null;
    const armorId = slot ? itemIdToArmor(slot.itemId) : null;
    const armorDef = armorId ? ARMOR_DEFS[armorId] : null;
    const isUniqueItem = isMultitool || Boolean(weaponId) || Boolean(armorId);
    const barPct = isMultitool
      ? miningCharge
      : weapon
        ? getWeaponDurabilityPct(weapon)
        : null;
    const barColor =
      barPct === null
        ? '#38bdf8'
        : barPct <= 0
          ? '#f43f5e'
          : barPct <= 25
            ? '#f59e0b'
            : isMultitool
              ? '#38bdf8'
              : '#22c55e';

    return (
      <button
        key={idx}
        type="button"
        onClick={(e) => handleSlotClick(idx, e, false)}
        onContextMenu={(e) => handleSlotClick(idx, e, true)}
        onMouseEnter={() => setHoveredItem(slot ? slot.itemId : null)}
        onMouseLeave={() => setHoveredItem(null)}
        className={`relative aspect-square w-full min-w-[40px] max-w-[54px] rounded-lg border flex items-center justify-center select-none cursor-pointer transition-colors ${
          isActiveHotbar
            ? 'bg-slate-800 border-sky-400 ring-1 ring-sky-400/60'
            : slot
              ? 'bg-[#0f172a] hover:bg-slate-800 border-slate-700 hover:border-slate-500'
              : 'bg-[#060a14] hover:bg-slate-900/80 border-slate-800/90'
        }`}
      >
        {isHotbar && (
          <span className="absolute top-0.5 left-1 font-mono-num text-[9px] text-slate-500 pointer-events-none">
            {idx + 1}
          </span>
        )}
        {slot && (
          <>
            <ItemIcon
              itemId={slot.itemId}
              tilePreviews={tilePreviews}
              weaponsArsenal={weaponsArsenal}
              size="md"
            />
            {isMultitool && (
              <span className="absolute top-0.5 right-1 font-mono-num text-[8px] font-bold text-sky-300 pointer-events-none">
                N{Math.max(1, miningTier)}
              </span>
            )}
            {armorDef && (
              <span
                className="absolute bottom-0.5 right-1 font-mono-num text-[8px] font-bold pointer-events-none"
                style={{ color: ARMOR_SETS[armorDef.tier].color }}
              >
                N{armorDef.tier}
              </span>
            )}
            {!isUniqueItem && (
              <span className="absolute bottom-0.5 right-1 font-mono-num text-[10px] font-bold text-slate-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] pointer-events-none">
                {slot.count}
              </span>
            )}
            {barPct !== null && (
              <div className="absolute bottom-1 left-1.5 right-1.5 h-1 rounded-full bg-slate-950/90 overflow-hidden pointer-events-none">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(0, Math.min(100, barPct))}%`, backgroundColor: barColor }}
                />
              </div>
            )}
          </>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/75"
      onMouseMove={(e) => setMousePos({ x: e.clientX, y: e.clientY })}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-sky-400" />
            <h2 className="font-display font-bold text-base text-slate-100">
              Inventário & Armadura do Explorador
            </h2>
            {isCreative && (
              <span className="px-2 py-0.5 rounded bg-purple-950 border border-purple-500/50 text-[10px] font-bold text-purple-200">
                Criativo
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isCreative && (
              <div className="flex items-center gap-1 mr-1">
                <button
                  type="button"
                  onClick={() => setTab('inventory')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    tab === 'inventory'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  Mochila
                </button>
                <button
                  type="button"
                  onClick={() => setTab('creative')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    tab === 'creative'
                      ? 'bg-purple-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Catálogo Criativo
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Armor & Shielding Equipment Panel */}
          <div className="p-3 rounded-xl bg-[#0b1326] border border-sky-500/35 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
                <Shield className="w-4 h-4 text-sky-400" />
                <span>Armadura & Blindagem do Traje</span>
                <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-sky-950 border border-sky-500/45 text-sky-300">
                  DEF {armorBonuses.defensePct}%
                </span>
                {armorBonuses.activeSetTier && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded border"
                    style={{
                      color: ARMOR_SETS[armorBonuses.activeSetTier].color,
                      borderColor: `${ARMOR_SETS[armorBonuses.activeSetTier].color}66`,
                      backgroundColor: `${ARMOR_SETS[armorBonuses.activeSetTier].color}18`,
                    }}
                  >
                    Conjunto 4/4: {ARMOR_SETS[armorBonuses.activeSetTier].name}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-num text-slate-300">
                {armorBonuses.bonusHealth > 0 && (
                  <span className="text-rose-300">+{armorBonuses.bonusHealth} Vida</span>
                )}
                {armorBonuses.bonusOxygen > 0 && (
                  <span className="text-sky-300">+{armorBonuses.bonusOxygen} O₂</span>
                )}
                {armorBonuses.jetpackDrainMult < 1 && (
                  <span className="text-amber-300">
                    -{Math.round((1 - armorBonuses.jetpackDrainMult) * 100)}% Jet
                  </span>
                )}
                {armorBonuses.moveSpeedMult > 1 && (
                  <span className="text-emerald-300">
                    +{Math.round((armorBonuses.moveSpeedMult - 1) * 100)}% Vel
                  </span>
                )}
                {armorBonuses.equippedCount === 0 && (
                  <span className="text-slate-500">Fabrique armaduras em C ou ache em baús</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ARMOR_SLOTS.map((slot) => {
                const piece = armorLoadout[slot];
                const def = piece ? ARMOR_DEFS[piece.defId] : null;
                const setMeta = def ? ARMOR_SETS[def.tier] : null;
                const durPct = piece && def ? getArmorDurabilityPct(piece) : 0;
                const isDamaged = Boolean(piece && def && piece.durability < def.maxDurability);
                const repairTi = def ? def.repairTitanium : 0;
                const repairCr = def ? def.repairCrystal : 0;
                const canRepair =
                  isDamaged &&
                  (isCreative || (titaniumCount >= repairTi && crystalCount >= repairCr));
                const SlotIcon = slot === 'boots' ? Footprints : Shield;

                return (
                  <div
                    key={slot}
                    onMouseEnter={() => setHoveredItem(def ? armorToItemId(def.id) : null)}
                    onMouseLeave={() => setHoveredItem(null)}
                    className={`p-2 rounded-lg border flex flex-col justify-between gap-1.5 ${
                      piece && def && setMeta
                        ? 'bg-[#0f1930] border-slate-700'
                        : 'bg-[#060a14] border-slate-800/80'
                    }`}
                    style={
                      piece && setMeta
                        ? { borderColor: `${setMeta.color}66` }
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {def ? (
                        <ItemIcon
                          itemId={armorToItemId(def.id)}
                          tilePreviews={tilePreviews}
                          size="sm"
                        />
                      ) : (
                        <div className="w-5 h-5 rounded bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                          <SlotIcon className="w-3 h-3 text-slate-600" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide leading-none">
                          {ARMOR_SLOT_LABELS[slot]}
                        </div>
                        <div
                          className="text-[11px] font-bold truncate mt-0.5"
                          style={{ color: setMeta ? setMeta.color : '#64748b' }}
                        >
                          {def ? def.shortName : 'Vazio'}
                        </div>
                      </div>
                    </div>

                    {piece && def ? (
                      <>
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between text-[9px] font-mono-num">
                            <span className={durPct <= 20 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                              {durPct <= 0 ? 'QUEBRADA' : `DEF +${def.defensePct}%`}
                            </span>
                            <span className="text-slate-400">{durPct}%</span>
                          </div>
                          <div className="h-1 w-full rounded-full bg-slate-900 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${durPct}%`,
                                backgroundColor:
                                  durPct <= 20 ? '#f43f5e' : durPct <= 50 ? '#f59e0b' : '#22c55e',
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onUnequipArmorSlot(slot)}
                            className="flex-1 py-0.5 px-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 cursor-pointer"
                          >
                            Remover
                          </button>
                          {isDamaged && (
                            <button
                              type="button"
                              disabled={!canRepair}
                              onClick={() => onRepairArmorSlot(slot)}
                              title={`Consertar (${repairTi} Ti${repairCr > 0 ? ` + ${repairCr} Cr` : ''})`}
                              className={`py-0.5 px-1.5 rounded text-[10px] font-bold flex items-center gap-0.5 ${
                                canRepair
                                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                                  : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <Wrench className="w-2.5 h-2.5" />
                              {isCreative ? 'Rep.' : `${repairTi}Ti`}
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="text-[10px] text-slate-600 leading-tight">
                        Shift+Clique ou Botão Dir. em uma peça na mochila para equipar.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {tab === 'creative' && isCreative ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>
                  Clique em qualquer item para pegar no cursor, ou{' '}
                  <strong>Shift+Clique</strong> para enviar direto à mochila.
                </span>
                {held && (
                  <button
                    type="button"
                    onClick={() => setHeld(null)}
                    className="px-2.5 py-1 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Descartar Cursor
                  </button>
                )}
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5 max-h-52 overflow-y-auto pr-1">
                {creativeCatalog.map((itemId) => {
                  const meta = getInventoryItemMeta(itemId, weaponsArsenal);
                  return (
                    <button
                      key={itemId}
                      type="button"
                      onClick={(e) => handleCreativePick(itemId, e)}
                      onMouseEnter={() => setHoveredItem(itemId)}
                      onMouseLeave={() => setHoveredItem(null)}
                      title={meta.name}
                      className="aspect-square rounded-lg bg-[#0f172a] hover:bg-slate-800 border border-slate-700 hover:border-purple-400 flex items-center justify-center cursor-pointer"
                    >
                      <ItemIcon
                        itemId={itemId}
                        tilePreviews={tilePreviews}
                        weaponsArsenal={weaponsArsenal}
                        size="md"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Hand-Crafting Essential Survival Bar (like Minecraft 2x2 player crafting) */
            <div className="p-3 rounded-xl bg-[#0c1324] border border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Hammer className="w-4 h-4 text-emerald-400" />
                  <span>Fabricação Manual (Sobrevivência Essencial + Bancada)</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    returnHeldToInventory();
                    onOpenCraft();
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    nearCraftingBench
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  }`}
                >
                  <Hammer className="w-3 h-3" />
                  {nearCraftingBench ? 'Abrir Bancada (C)' : 'Ver Todas Receitas (C)'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {HAND_RECIPES.map((recipe) => {
                  const canCraft =
                    isCreative ||
                    recipe.ingredients.every((ing) => (inventory[ing.block] || 0) >= ing.count);
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      disabled={!canCraft}
                      onClick={() => onCraft(recipe.id)}
                      title={recipe.description}
                      className={`p-2 rounded-lg border text-left transition-colors ${
                        canCraft
                          ? 'bg-[#0f172a] hover:bg-slate-800 border-emerald-500/40 cursor-pointer'
                          : 'bg-[#060a14] border-slate-800/80 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-slate-100 truncate">
                        {recipe.name}
                      </div>
                      <div className="text-[10px] font-mono-num text-slate-400 truncate mt-0.5">
                        {recipe.ingredients
                          .map((ing) => `${BLOCK_DEFS[ing.block]?.shortName} ${ing.count}`)
                          .join(' + ')}
                      </div>
                      <div className="text-[10px] font-bold text-emerald-400 mt-1">
                        +{recipe.outputCount} {canCraft ? '· Criar' : '· Faltam'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Backpack 3x9 (slots 9..35) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">Mochila (27 espaços)</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    returnHeldToInventory();
                    onSortBackpack();
                  }}
                  className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-sky-400" />
                  Ordenar Mochila
                </button>
                {isCreative && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeld(null);
                      onUpdateSlots(createEmptySlots(INVENTORY_SIZE));
                    }}
                    className="px-2.5 py-1 rounded-md bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Limpar Tudo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-9 gap-1.5">
              {Array.from({ length: 27 }, (_, i) => renderSlot(HOTBAR_SIZE + i, false))}
            </div>
          </div>

          {/* Hotbar 1x9 (slots 0..8) */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-sky-300">
                Barra Rápida (Teclas 1–9 · Coloque Multiferramenta e Armas aqui)
              </span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Shift+Clique: Barra ↔ Mochila / Equipar Armadura
              </span>
            </div>
            <div className="grid grid-cols-9 gap-1.5">
              {Array.from({ length: HOTBAR_SIZE }, (_, i) => renderSlot(i, true))}
            </div>
          </div>

          {/* Inspected Item Tooltip Strip */}
          <div className="px-3.5 py-2.5 rounded-lg bg-[#050811] border border-slate-800 min-h-[52px] flex items-center justify-between gap-3">
            {inspectedMeta ? (
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-100 flex flex-wrap items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: inspectedMeta.accentColor }}
                  />
                  <span>
                    {inspectedSpecial === 'multitool'
                      ? `${MINING_TIERS[Math.max(1, miningTier)]?.name || 'Multiferramenta'} (${miningCharge}%)`
                      : inspectedMeta.name}
                  </span>
                  {inspectedWeapon && (
                    <span className="font-mono-num text-[10px] text-amber-300">
                      Integridade {getWeaponDurabilityPct(inspectedWeapon)}% · Consertos{' '}
                      {Math.max(0, inspectedWeapon.maxRepairs - inspectedWeapon.repairsUsed)}/
                      {inspectedWeapon.maxRepairs}
                    </span>
                  )}
                  {inspectedArmorId && (
                    <span className="text-[10px] text-emerald-300">
                      · Shift+Clique ou Botão Dir. para equipar
                    </span>
                  )}
                  {held && held.count > 1 && (
                    <span className="font-mono-num text-[11px] text-sky-400">
                      (Segurando ×{held.count})
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {inspectedMeta.description}
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">
                Coloque a Multiferramenta e suas Armas na Barra Rápida (1–9) para usá-las com os atalhos Tab/1–9.
                Armaduras podem ser equipadas com Shift+Clique ou Botão Direito.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Floating Held Item Following Cursor */}
      {held && (
        <div
          className="fixed z-50 pointer-events-none flex items-center justify-center w-11 h-11 rounded-lg bg-slate-900/95 border border-sky-400 shadow-xl"
          style={{
            left: mousePos.x + 12,
            top: mousePos.y + 12,
          }}
        >
          <ItemIcon
            itemId={held.itemId}
            tilePreviews={tilePreviews}
            weaponsArsenal={weaponsArsenal}
            size="md"
          />
          {held.count > 1 && (
            <span className="absolute bottom-0.5 right-1 font-mono-num text-[10px] font-bold text-white">
              {held.count}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
