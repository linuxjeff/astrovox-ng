import {
  BlockId,
  BlockIdValue,
  getInventoryItemMeta,
  HOTBAR_SIZE,
  InventoryItemId,
  itemIdToBlock,
  itemIdToSpecial,
  MaybeInventorySlot,
} from './types';

export function createEmptySlots(size: number): MaybeInventorySlot[] {
  return Array.from({ length: size }, () => null);
}

export function cloneSlots(slots: MaybeInventorySlot[]): MaybeInventorySlot[] {
  return slots.map((s) => (s && s.count > 0 ? { itemId: s.itemId, count: s.count } : null));
}

export function normalizeSlots(raw: unknown, size: number): MaybeInventorySlot[] {
  const out = createEmptySlots(size);
  if (!Array.isArray(raw)) return out;
  for (let i = 0; i < Math.min(raw.length, size); i++) {
    const entry = raw[i];
    if (
      entry &&
      typeof entry === 'object' &&
      typeof (entry as { itemId?: unknown }).itemId === 'string' &&
      typeof (entry as { count?: unknown }).count === 'number' &&
      (entry as { count: number }).count > 0
    ) {
      const itemId = (entry as { itemId: InventoryItemId }).itemId;
      const meta = getInventoryItemMeta(itemId);
      out[i] = {
        itemId,
        count: Math.min(meta.maxStack, Math.floor((entry as { count: number }).count)),
      };
    }
  }
  return out;
}

export function countItemInSlots(slots: MaybeInventorySlot[], itemId: InventoryItemId): number {
  let total = 0;
  for (const s of slots) {
    if (s && s.itemId === itemId && s.count > 0) {
      total += s.count;
    }
  }
  return total;
}

/**
 * Add items into a slot array (fills partial matching stacks first, then empty slots).
 * Returns the leftover count that did NOT fit (0 means everything fit).
 */
export function addItemToSlots(
  slots: MaybeInventorySlot[],
  itemId: InventoryItemId,
  amount: number,
  startIdx = 0,
  endIdx = slots.length,
): number {
  let remaining = Math.floor(amount);
  if (remaining <= 0) return 0;

  const maxStack = getInventoryItemMeta(itemId).maxStack;
  const lo = Math.max(0, startIdx);
  const hi = Math.min(slots.length, endIdx);

  // Pass 1: fill existing partial stacks
  for (let i = lo; i < hi && remaining > 0; i++) {
    const s = slots[i];
    if (s && s.itemId === itemId && s.count < maxStack) {
      const space = maxStack - s.count;
      const take = Math.min(space, remaining);
      s.count += take;
      remaining -= take;
    }
  }

  // Pass 2: fill empty slots
  for (let i = lo; i < hi && remaining > 0; i++) {
    if (!slots[i]) {
      const take = Math.min(maxStack, remaining);
      slots[i] = { itemId, count: take };
      remaining -= take;
    }
  }

  return remaining;
}

/**
 * Only weapons and tools (multitool, farm hoe, watering can) are allowed to
 * auto-occupy empty hotbar slots when acquired.
 */
export function isWeaponOrToolItem(itemId: InventoryItemId): boolean {
  if (itemId.startsWith('weapon:')) return true;
  const sp = itemIdToSpecial(itemId);
  return sp === 'multitool' || sp === 'farm_hoe' || sp === 'watering_can';
}

/**
 * Add items into a player's 36-slot inventory (0..HOTBAR_SIZE-1 = hotbar, HOTBAR_SIZE..end = backpack).
 * - Weapons & tools: go directly to the hotbar if an empty slot is available, otherwise into the backpack.
 * - All other items: go into the backpack (topping up partial stacks already placed on the hotbar,
 *   without ever claiming empty hotbar slots automatically).
 */
export function addItemToPlayerInventory(
  slots: MaybeInventorySlot[],
  itemId: InventoryItemId,
  amount: number,
): number {
  let remaining = Math.floor(amount);
  if (remaining <= 0) return 0;

  const maxStack = getInventoryItemMeta(itemId).maxStack;
  const hotbarEnd = Math.min(HOTBAR_SIZE, slots.length);
  const invEnd = slots.length;

  if (isWeaponOrToolItem(itemId)) {
    // Pass 1: partial matching stacks on hotbar (if stackable)
    for (let i = 0; i < hotbarEnd && remaining > 0; i++) {
      const s = slots[i];
      if (s && s.itemId === itemId && s.count < maxStack) {
        const take = Math.min(maxStack - s.count, remaining);
        s.count += take;
        remaining -= take;
      }
    }

    // Pass 2: empty slots on hotbar first
    for (let i = 0; i < hotbarEnd && remaining > 0; i++) {
      if (!slots[i]) {
        const take = Math.min(maxStack, remaining);
        slots[i] = { itemId, count: take };
        remaining -= take;
      }
    }

    // Pass 3: partial matching stacks in backpack
    for (let i = hotbarEnd; i < invEnd && remaining > 0; i++) {
      const s = slots[i];
      if (s && s.itemId === itemId && s.count < maxStack) {
        const take = Math.min(maxStack - s.count, remaining);
        s.count += take;
        remaining -= take;
      }
    }

    // Pass 4: empty slots in backpack when hotbar is full
    for (let i = hotbarEnd; i < invEnd && remaining > 0; i++) {
      if (!slots[i]) {
        const take = Math.min(maxStack, remaining);
        slots[i] = { itemId, count: take };
        remaining -= take;
      }
    }

    return remaining;
  }

  // Non-weapons / non-tools: NEVER claim empty hotbar slots automatically
  // Pass 1: partial matching stacks in backpack
  for (let i = hotbarEnd; i < invEnd && remaining > 0; i++) {
    const s = slots[i];
    if (s && s.itemId === itemId && s.count < maxStack) {
      const take = Math.min(maxStack - s.count, remaining);
      s.count += take;
      remaining -= take;
    }
  }

  // Pass 2: partial matching stacks already placed on hotbar (does not consume empty hotbar slots)
  for (let i = 0; i < hotbarEnd && remaining > 0; i++) {
    const s = slots[i];
    if (s && s.itemId === itemId && s.count < maxStack) {
      const take = Math.min(maxStack - s.count, remaining);
      s.count += take;
      remaining -= take;
    }
  }

  // Pass 3: empty slots in backpack only
  for (let i = hotbarEnd; i < invEnd && remaining > 0; i++) {
    if (!slots[i]) {
      const take = Math.min(maxStack, remaining);
      slots[i] = { itemId, count: take };
      remaining -= take;
    }
  }

  return remaining;
}

/**
 * Remove up to `amount` of `itemId` from slots (checks `preferredSlot` first when provided).
 * Returns the actual amount removed.
 */
export function removeItemFromSlots(
  slots: MaybeInventorySlot[],
  itemId: InventoryItemId,
  amount: number,
  preferredSlot?: number,
): number {
  let need = Math.floor(amount);
  if (need <= 0) return 0;
  let removed = 0;

  const consumeFrom = (idx: number) => {
    const s = slots[idx];
    if (!s || s.itemId !== itemId || s.count <= 0) return;
    const take = Math.min(s.count, need);
    s.count -= take;
    need -= take;
    removed += take;
    if (s.count <= 0) {
      slots[idx] = null;
    }
  };

  if (preferredSlot !== undefined && preferredSlot >= 0 && preferredSlot < slots.length) {
    consumeFrom(preferredSlot);
  }

  for (let i = 0; i < slots.length && need > 0; i++) {
    if (i === preferredSlot) continue;
    consumeFrom(i);
  }

  return removed;
}

/**
 * Shift+Click quick transfer of a single slot from source to target range.
 */
export function quickTransferSlot(
  srcSlots: MaybeInventorySlot[],
  srcIdx: number,
  dstSlots: MaybeInventorySlot[],
  dstStart = 0,
  dstEnd = dstSlots.length,
): boolean {
  const src = srcSlots[srcIdx];
  if (!src || src.count <= 0) return false;
  const leftover = addItemToSlots(dstSlots, src.itemId, src.count, dstStart, dstEnd);
  if (leftover === src.count) return false;
  if (leftover <= 0) {
    srcSlots[srcIdx] = null;
  } else {
    srcSlots[srcIdx] = { itemId: src.itemId, count: leftover };
  }
  return true;
}

/**
 * Quick-stack items from srcSlots[srcStart..srcEnd) into dstSlots if dstSlots already contains that item.
 */
export function quickStackMatching(
  srcSlots: MaybeInventorySlot[],
  srcStart: number,
  srcEnd: number,
  dstSlots: MaybeInventorySlot[],
): number {
  const existingTypes = new Set<InventoryItemId>();
  for (const s of dstSlots) {
    if (s && s.count > 0) existingTypes.add(s.itemId);
  }
  if (existingTypes.size === 0) return 0;

  let movedTotal = 0;
  const hi = Math.min(srcSlots.length, srcEnd);
  for (let i = Math.max(0, srcStart); i < hi; i++) {
    const s = srcSlots[i];
    if (!s || !existingTypes.has(s.itemId)) continue;
    const leftover = addItemToSlots(dstSlots, s.itemId, s.count);
    const moved = s.count - leftover;
    if (moved > 0) {
      movedTotal += moved;
      srcSlots[i] = leftover > 0 ? { itemId: s.itemId, count: leftover } : null;
    }
  }
  return movedTotal;
}

/**
 * Consolidate & sort items within slots[startIdx..endIdx).
 */
export function sortSlotRange(slots: MaybeInventorySlot[], startIdx = 0, endIdx = slots.length): void {
  const lo = Math.max(0, startIdx);
  const hi = Math.min(slots.length, endIdx);
  const totals = new Map<InventoryItemId, number>();

  for (let i = lo; i < hi; i++) {
    const s = slots[i];
    if (s && s.count > 0) {
      totals.set(s.itemId, (totals.get(s.itemId) || 0) + s.count);
    }
    slots[i] = null;
  }

  const ordered = Array.from(totals.entries()).sort(([a], [b]) => {
    const rank = (id: InventoryItemId): number => {
      if (id === 'item:multitool') return 0;
      if (id.startsWith('weapon:')) return 1;
      if (id.startsWith('armor:')) return 2;
      if (id === 'item:angelita') return 3;
      if (id.startsWith('item:')) return 4;
      return 5;
    };
    const rDiff = rank(a) - rank(b);
    if (rDiff !== 0) return rDiff;
    const aBlock = itemIdToBlock(a);
    const bBlock = itemIdToBlock(b);
    if (aBlock !== null && bBlock !== null) return aBlock - bBlock;
    return a.localeCompare(b);
  });

  let cursor = lo;
  for (const [itemId, total] of ordered) {
    const maxStack = getInventoryItemMeta(itemId).maxStack;
    let left = total;
    while (left > 0 && cursor < hi) {
      const take = Math.min(maxStack, left);
      slots[cursor++] = { itemId, count: take };
      left -= take;
    }
  }
}

export interface DerivedInventoryCounts {
  inventory: Record<number, number>;
  waterCount: number;
  foodCount: number;
  o2TankCount: number;
  ammoCount: number;
  energyCellCount: number;
  orbitalFuelCells: number;
  jumpFuelCells: number;
  angelitas: number;
  hotbarBlocks: BlockIdValue[];
}

export function deriveInventorySnapshot(slots: MaybeInventorySlot[]): DerivedInventoryCounts {
  const inventory: Record<number, number> = {};
  let waterCount = 0;
  let foodCount = 0;
  let o2TankCount = 0;
  let ammoCount = 0;
  let energyCellCount = 0;
  let orbitalFuelCells = 0;
  let jumpFuelCells = 0;
  let angelitas = 0;

  for (const s of slots) {
    if (!s || s.count <= 0) continue;
    const bId = itemIdToBlock(s.itemId);
    if (bId !== null) {
      inventory[bId] = (inventory[bId] || 0) + s.count;
      continue;
    }
    const sId = itemIdToSpecial(s.itemId);
    switch (sId) {
      case 'angelita':
        angelitas += s.count;
        break;
      case 'water':
        waterCount += s.count;
        break;
      case 'food':
        foodCount += s.count;
        break;
      case 'o2_tank':
        o2TankCount += s.count;
        break;
      case 'ammo':
        ammoCount += s.count;
        break;
      case 'energy_cell':
        energyCellCount += s.count;
        break;
      case 'orbital_fuel':
        orbitalFuelCells += s.count;
        break;
      case 'jump_fuel':
        jumpFuelCells += s.count;
        break;
    }
  }

  const hotbarBlocks: BlockIdValue[] = [];
  for (let i = 0; i < HOTBAR_SIZE; i++) {
    const s = slots[i];
    const bId = s ? itemIdToBlock(s.itemId) : null;
    hotbarBlocks.push(bId ?? BlockId.AIR);
  }

  return {
    inventory,
    waterCount,
    foodCount,
    o2TankCount,
    ammoCount,
    energyCellCount,
    orbitalFuelCells,
    jumpFuelCells,
    angelitas,
    hotbarBlocks,
  };
}
