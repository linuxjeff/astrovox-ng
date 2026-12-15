import React from 'react';
import {
  BatteryCharging,
  Crosshair,
  Droplets,
  Flame,
  Gem,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  BLOCK_DEFS,
  InventoryItemId,
  itemIdToBlock,
  itemIdToSpecial,
} from '../game/types';

interface ItemIconProps {
  itemId: InventoryItemId;
  tilePreviews: Record<number, string>;
  size?: 'sm' | 'md' | 'lg';
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  itemId,
  tilePreviews,
  size = 'md',
}) => {
  const blockId = itemIdToBlock(itemId);
  const imgClass =
    size === 'sm'
      ? 'w-5 h-5'
      : size === 'lg'
        ? 'w-8 h-8'
        : 'w-6 h-6 sm:w-7 sm:h-7';
  const boxClass =
    size === 'sm'
      ? 'w-5 h-5'
      : size === 'lg'
        ? 'w-8 h-8'
        : 'w-7 h-7';
  const iconClass =
    size === 'sm'
      ? 'w-3.5 h-3.5'
      : size === 'lg'
        ? 'w-5 h-5'
        : 'w-4 h-4';

  if (blockId !== null) {
    const def = BLOCK_DEFS[blockId];
    if (tilePreviews[blockId]) {
      return (
        <img
          src={tilePreviews[blockId]}
          alt={def?.shortName || 'Bloco'}
          draggable={false}
          className={`${imgClass} [image-rendering:pixelated] select-none pointer-events-none`}
        />
      );
    }
    return (
      <div
        className={`${imgClass} rounded-sm pointer-events-none`}
        style={{ backgroundColor: def?.accentColor || '#64748b' }}
      />
    );
  }

  const specialId = itemIdToSpecial(itemId);
  switch (specialId) {
    case 'angelita':
      return (
        <div
          className={`${boxClass} rounded-md bg-fuchsia-950/90 border border-fuchsia-400/70 flex items-center justify-center pointer-events-none`}
        >
          <Gem className={`${iconClass} text-fuchsia-300`} />
        </div>
      );
    case 'water':
      return (
        <div
          className={`${boxClass} rounded-md bg-cyan-950/90 border border-cyan-400/60 flex items-center justify-center pointer-events-none`}
        >
          <Droplets className={`${iconClass} text-cyan-300`} />
        </div>
      );
    case 'food':
      return (
        <div
          className={`${boxClass} rounded-md bg-emerald-950/90 border border-emerald-400/60 flex items-center justify-center pointer-events-none`}
        >
          <Utensils className={`${iconClass} text-emerald-300`} />
        </div>
      );
    case 'ammo':
      return (
        <div
          className={`${boxClass} rounded-md bg-orange-950/90 border border-orange-400/60 flex items-center justify-center pointer-events-none`}
        >
          <Crosshair className={`${iconClass} text-orange-300`} />
        </div>
      );
    case 'energy_cell':
      return (
        <div
          className={`${boxClass} rounded-md bg-green-950/90 border border-green-400/60 flex items-center justify-center pointer-events-none`}
        >
          <BatteryCharging className={`${iconClass} text-green-300`} />
        </div>
      );
    case 'orbital_fuel':
      return (
        <div
          className={`${boxClass} rounded-md bg-sky-950/90 border border-sky-400/70 flex items-center justify-center pointer-events-none`}
        >
          <Flame className={`${iconClass} text-sky-300`} />
        </div>
      );
    case 'jump_fuel':
      return (
        <div
          className={`${boxClass} rounded-md bg-purple-950/90 border border-purple-400/70 flex items-center justify-center pointer-events-none`}
        >
          <Sparkles className={`${iconClass} text-purple-300`} />
        </div>
      );
    default:
      return <div className={`${boxClass} rounded-sm bg-slate-700 pointer-events-none`} />;
  }
};
