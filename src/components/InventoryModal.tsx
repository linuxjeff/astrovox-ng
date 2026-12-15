import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Backpack,
  Hammer,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  addItemToSlots,
  cloneSlots,
  createEmptySlots,
  quickTransferSlot,
} from '../game/inventory';
import {
  BLOCK_DEFS,
  blockToItemId,
  GameMode,
  getInventoryItemMeta,
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  InventoryItemId,
  InventorySlot,
  MaybeInventorySlot,
  RECIPES,
  SPECIAL_ITEM_DEFS,
  SpecialItemId,
  specialToItemId,
} from '../game/types';
import { ItemIcon } from './ItemIcon';

interface InventoryModalProps {
  gameMode: GameMode;
  slots: MaybeInventorySlot[];
  selectedSlot: number;
  inventory: Record<number, number>;
  nearCraftingBench: boolean;
  tilePreviews: Record<number, string>;
  onUpdateSlots: (nextSlots: MaybeInventorySlot[]) => void;
  onSortBackpack: () => void;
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
  nearCraftingBench,
  tilePreviews,
  onUpdateSlots,
  onSortBackpack,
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
        const maxStack = getInventoryItemMeta(current.itemId).maxStack;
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
      const maxStack = getInventoryItemMeta(current.itemId).maxStack;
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
    const maxStack = getInventoryItemMeta(itemId).maxStack;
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
  ];

  const inspectedItemId = held?.itemId ?? hoveredItem;
  const inspectedMeta = inspectedItemId ? getInventoryItemMeta(inspectedItemId) : null;

  const renderSlot = (idx: number, isHotbar: boolean) => {
    const slot = slots[idx];
    const isActiveHotbar = isHotbar && idx === selectedSlot;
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
            <ItemIcon itemId={slot.itemId} tilePreviews={tilePreviews} size="md" />
            <span className="absolute bottom-0.5 right-1 font-mono-num text-[10px] font-bold text-slate-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] pointer-events-none">
              {slot.count}
            </span>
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
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-sky-400" />
            <h2 className="font-display font-bold text-base text-slate-100">
              Inventário do Explorador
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
          {tab === 'creative' && isCreative ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>
                  Clique em qualquer item para pegar <strong>×64</strong> no cursor, ou{' '}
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
                  const meta = getInventoryItemMeta(itemId);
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
                      <ItemIcon itemId={itemId} tilePreviews={tilePreviews} size="md" />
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
              <span className="font-semibold text-sky-300">Barra Rápida (Teclas 1–9)</span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Esq: Pegar/Mover · Dir: Dividir/Colocar 1 · Shift+Clique: Trocar Barra ↔ Mochila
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
                <div className="text-xs font-bold text-slate-100 flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: inspectedMeta.accentColor }}
                  />
                  <span>{inspectedMeta.name}</span>
                  {held && (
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
                Passe o mouse ou clique em qualquer item para reorganizar sua Barra Rápida e Mochila.
                Angelitas ocupam espaço aqui e ficam no Túmulo Tecnológico se você morrer.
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
          <ItemIcon itemId={held.itemId} tilePreviews={tilePreviews} size="md" />
          <span className="absolute bottom-0.5 right-1 font-mono-num text-[10px] font-bold text-white">
            {held.count}
          </span>
        </div>
      )}
    </div>
  );
};
