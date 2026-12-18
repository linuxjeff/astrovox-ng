import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowUpDown,
  Check,
  Layers,
  Pencil,
  X,
} from 'lucide-react';
import {
  addItemToPlayerInventory,
  addItemToSlots,
  cloneSlots,
  quickTransferSlot,
} from '../game/inventory';
import {
  getInventoryItemMeta,
  HOTBAR_SIZE,
  INVENTORY_SIZE,
  InventoryItemId,
  InventorySlot,
  MaybeInventorySlot,
  STORAGE_SLOT_COUNT,
  StorageContainerData,
} from '../game/types';
import { ItemIcon } from './ItemIcon';

interface StorageModalProps {
  storage: StorageContainerData;
  playerSlots: MaybeInventorySlot[];
  selectedSlot: number;
  tilePreviews: Record<number, string>;
  onUpdateBoth: (
    storageKey: string,
    nextStorageSlots: MaybeInventorySlot[],
    nextPlayerSlots: MaybeInventorySlot[],
  ) => void;
  onRenameStorage: (storageKey: string, name: string) => void;
  onSortStorage: (storageKey: string) => void;
  onQuickStack: (storageKey: string) => void;
  onSortBackpack: () => void;
  onClose: () => void;
}

export const StorageModal: React.FC<StorageModalProps> = ({
  storage,
  playerSlots,
  selectedSlot,
  tilePreviews,
  onUpdateBoth,
  onRenameStorage,
  onSortStorage,
  onQuickStack,
  onSortBackpack,
  onClose,
}) => {
  const [held, setHeld] = useState<InventorySlot | null>(null);
  const [hoveredItem, setHoveredItem] = useState<InventoryItemId | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(storage.name);

  const heldRef = useRef<InventorySlot | null>(null);
  const storageRef = useRef<StorageContainerData>(storage);
  const playerRef = useRef<MaybeInventorySlot[]>(playerSlots);
  heldRef.current = held;
  storageRef.current = storage;
  playerRef.current = playerSlots;

  useEffect(() => {
    setNameInput(storage.name);
  }, [storage.key, storage.name]);

  const returnHeldSafely = () => {
    const currentHeld = heldRef.current;
    if (!currentHeld || currentHeld.count <= 0) return;
    const nextPlayer = cloneSlots(playerRef.current);
    const nextStorage = cloneSlots(storageRef.current.slots);
    const rem = addItemToPlayerInventory(nextPlayer, currentHeld.itemId, currentHeld.count);
    if (rem > 0) {
      addItemToSlots(nextStorage, currentHeld.itemId, rem, 0, STORAGE_SLOT_COUNT);
    }
    heldRef.current = null;
    setHeld(null);
    onUpdateBoth(storageRef.current.key, nextStorage, nextPlayer);
  };

  useEffect(() => {
    return () => {
      if (heldRef.current && heldRef.current.count > 0) {
        const nextPlayer = cloneSlots(playerRef.current);
        const nextStorage = cloneSlots(storageRef.current.slots);
        const rem = addItemToPlayerInventory(
          nextPlayer,
          heldRef.current.itemId,
          heldRef.current.count,
        );
        if (rem > 0) {
          addItemToSlots(nextStorage, heldRef.current.itemId, rem, 0, STORAGE_SLOT_COUNT);
        }
        onUpdateBoth(storageRef.current.key, nextStorage, nextPlayer);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClose = () => {
    returnHeldSafely();
    onClose();
  };

  const handleSlotAction = (
    container: 'storage' | 'player',
    idx: number,
    e: React.MouseEvent,
    isRightClick: boolean,
  ) => {
    e.preventDefault();
    const nextStorage = cloneSlots(storage.slots);
    const nextPlayer = cloneSlots(playerSlots);
    const targetArr = container === 'storage' ? nextStorage : nextPlayer;
    const otherArr = container === 'storage' ? nextPlayer : nextStorage;
    const current = targetArr[idx];

    // Shift+Click: instant transfer between Chest <-> Player Inventory
    if (!isRightClick && e.shiftKey) {
      if (!current) return;
      if (container === 'storage') {
        const leftover = addItemToPlayerInventory(nextPlayer, current.itemId, current.count);
        if (leftover !== current.count) {
          nextStorage[idx] = leftover > 0 ? { itemId: current.itemId, count: leftover } : null;
          onUpdateBoth(storage.key, nextStorage, nextPlayer);
        }
      } else {
        const moved = quickTransferSlot(targetArr, idx, otherArr, 0, otherArr.length);
        if (moved) {
          onUpdateBoth(storage.key, nextStorage, nextPlayer);
        }
      }
      return;
    }

    if (!isRightClick) {
      if (!held) {
        if (!current) return;
        setHeld({ itemId: current.itemId, count: current.count });
        targetArr[idx] = null;
        onUpdateBoth(storage.key, nextStorage, nextPlayer);
        return;
      }
      if (!current) {
        targetArr[idx] = { itemId: held.itemId, count: held.count };
        setHeld(null);
        onUpdateBoth(storage.key, nextStorage, nextPlayer);
        return;
      }
      if (current.itemId === held.itemId) {
        const maxStack = getInventoryItemMeta(current.itemId).maxStack;
        if (current.count < maxStack) {
          const take = Math.min(maxStack - current.count, held.count);
          targetArr[idx] = { itemId: current.itemId, count: current.count + take };
          const rem = held.count - take;
          setHeld(rem > 0 ? { itemId: held.itemId, count: rem } : null);
          onUpdateBoth(storage.key, nextStorage, nextPlayer);
          return;
        }
      }
      targetArr[idx] = { itemId: held.itemId, count: held.count };
      setHeld({ itemId: current.itemId, count: current.count });
      onUpdateBoth(storage.key, nextStorage, nextPlayer);
      return;
    }

    // Right-click: split half or place 1
    if (!held) {
      if (!current) return;
      const half = Math.ceil(current.count / 2);
      const rem = current.count - half;
      setHeld({ itemId: current.itemId, count: half });
      targetArr[idx] = rem > 0 ? { itemId: current.itemId, count: rem } : null;
      onUpdateBoth(storage.key, nextStorage, nextPlayer);
      return;
    }

    if (!current) {
      targetArr[idx] = { itemId: held.itemId, count: 1 };
      const rem = held.count - 1;
      setHeld(rem > 0 ? { itemId: held.itemId, count: rem } : null);
      onUpdateBoth(storage.key, nextStorage, nextPlayer);
      return;
    }

    if (current.itemId === held.itemId) {
      const maxStack = getInventoryItemMeta(current.itemId).maxStack;
      if (current.count < maxStack) {
        targetArr[idx] = { itemId: current.itemId, count: current.count + 1 };
        const rem = held.count - 1;
        setHeld(rem > 0 ? { itemId: held.itemId, count: rem } : null);
        onUpdateBoth(storage.key, nextStorage, nextPlayer);
      }
      return;
    }

    targetArr[idx] = { itemId: held.itemId, count: held.count };
    setHeld({ itemId: current.itemId, count: current.count });
    onUpdateBoth(storage.key, nextStorage, nextPlayer);
  };

  const usedStorageSlots = storage.slots.filter((s) => s && s.count > 0).length;
  const inspectedItemId = held?.itemId ?? hoveredItem;
  const inspectedMeta = inspectedItemId ? getInventoryItemMeta(inspectedItemId) : null;

  const submitName = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim()) {
      onRenameStorage(storage.key, nameInput.trim());
    }
    setEditingName(false);
  };

  const renderSlot = (
    container: 'storage' | 'player',
    idx: number,
    slot: MaybeInventorySlot,
    isHotbar = false,
  ) => {
    const isActiveHotbar = container === 'player' && isHotbar && idx === selectedSlot;
    return (
      <button
        key={`${container}-${idx}`}
        type="button"
        onClick={(e) => handleSlotAction(container, idx, e, false)}
        onContextMenu={(e) => handleSlotAction(container, idx, e, true)}
        onMouseEnter={() => setHoveredItem(slot ? slot.itemId : null)}
        onMouseLeave={() => setHoveredItem(null)}
        className={`relative aspect-square w-full min-w-[38px] max-w-[52px] rounded-lg border flex items-center justify-center select-none cursor-pointer transition-colors ${
          isActiveHotbar
            ? 'bg-slate-800 border-sky-400 ring-1 ring-sky-400/60'
            : container === 'storage'
              ? slot
                ? 'bg-[#13192c] hover:bg-slate-800 border-amber-500/35 hover:border-amber-400/70'
                : 'bg-[#070b15] hover:bg-slate-900/80 border-slate-800'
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
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#080d1a] border border-amber-500/45 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Archive className="w-5 h-5 text-amber-400 shrink-0" />
            {editingName ? (
              <form onSubmit={submitName} className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={28}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  autoFocus
                  className="px-2.5 py-1 text-xs bg-[#0f172a] border border-amber-400/70 rounded text-slate-100"
                />
                <button
                  type="submit"
                  className="p-1 rounded bg-amber-500 text-slate-950 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-display font-bold text-base text-slate-100 truncate">
                  {storage.name}
                </h2>
                <button
                  type="button"
                  title="Renomear Baú"
                  onClick={() => setEditingName(true)}
                  className="p-1 rounded text-slate-400 hover:text-amber-300 hover:bg-slate-800 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <span className="font-mono-num text-[11px] text-amber-300 shrink-0">
              {usedStorageSlots}/{STORAGE_SLOT_COUNT}
            </span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Base Storage Chest Grid (27 slots: 3x9) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-300">
                Armazenamento da Base ({storage.x}, {storage.y}, {storage.z})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    returnHeldSafely();
                    onQuickStack(storage.key);
                  }}
                  className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Empilhar Iguais
                </button>
                <button
                  type="button"
                  onClick={() => {
                    returnHeldSafely();
                    onSortStorage(storage.key);
                  }}
                  className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
                  Ordenar Baú
                </button>
              </div>
            </div>

            <div className="grid grid-cols-9 gap-1.5 p-2 rounded-xl bg-[#050811] border border-amber-500/25">
              {Array.from({ length: STORAGE_SLOT_COUNT }, (_, i) =>
                renderSlot('storage', i, storage.slots[i] ?? null, false),
              )}
            </div>
          </div>

          {/* Player Inventory (27 backpack + 9 hotbar) */}
          <div className="space-y-2 pt-1 border-t border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">
                Seu Inventário (Shift+Clique para guardar/retirar rápido)
              </span>
              <button
                type="button"
                onClick={() => {
                  returnHeldSafely();
                  onSortBackpack();
                }}
                className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-sky-400" />
                Ordenar Mochila
              </button>
            </div>

            <div className="grid grid-cols-9 gap-1.5">
              {Array.from({ length: 27 }, (_, i) =>
                renderSlot('player', HOTBAR_SIZE + i, playerSlots[HOTBAR_SIZE + i] ?? null, false),
              )}
            </div>

            <div className="pt-1.5">
              <div className="text-[11px] font-semibold text-sky-300 mb-1">Barra Rápida (1–9)</div>
              <div className="grid grid-cols-9 gap-1.5">
                {Array.from({ length: HOTBAR_SIZE }, (_, i) =>
                  renderSlot('player', i, playerSlots[i] ?? null, true),
                )}
              </div>
            </div>
          </div>

          {/* Inspected Item Footer */}
          <div className="px-3.5 py-2 rounded-lg bg-[#050811] border border-slate-800 min-h-[46px] flex items-center justify-between gap-3">
            {inspectedMeta ? (
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-100 flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: inspectedMeta.accentColor }}
                  />
                  <span>{inspectedMeta.name}</span>
                  {held && (
                    <span className="font-mono-num text-[11px] text-amber-300">
                      (Segurando ×{held.count})
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 truncate">{inspectedMeta.description}</p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">
                Itens guardados nos Baús da Base ficam seguros mesmo se você morrer. Esq: Mover ·
                Dir: Dividir/Colocar 1 · Shift+Clique: Transferir rápido.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Floating Held Item Following Cursor */}
      {held && (
        <div
          className="fixed z-50 pointer-events-none flex items-center justify-center w-11 h-11 rounded-lg bg-slate-900/95 border border-amber-400 shadow-xl"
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
