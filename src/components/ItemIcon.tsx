import React from 'react';
import {
  BatteryCharging,
  CloudRain,
  Crosshair,
  Droplets,
  Flame,
  Footprints,
  Gem,
  Pickaxe,
  Shield,
  Shovel,
  Sparkles,
  Sprout,
  Star,
  Utensils,
  Wheat,
  Wind,
  Zap,
} from 'lucide-react';
import { ARMOR_DEFS, ARMOR_SETS } from '../game/armor';
import {
  BLOCK_DEFS,
  InventoryItemId,
  itemIdToArmor,
  itemIdToBlock,
  itemIdToSpecial,
  itemIdToWeapon,
} from '../game/types';
import { ProceduralWeapon, WEAPON_RARITY_META } from '../game/weapons';

interface ItemIconProps {
  itemId: InventoryItemId;
  tilePreviews: Record<number, string>;
  weaponsArsenal?: ProceduralWeapon[];
  size?: 'sm' | 'md' | 'lg';
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  itemId,
  tilePreviews,
  weaponsArsenal,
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

  const weaponId = itemIdToWeapon(itemId);
  if (weaponId) {
    const weapon = weaponsArsenal?.find((w) => w.id === weaponId);
    const broken = Boolean(weapon && weapon.durability <= 0);
    const accent = broken
      ? '#f43f5e'
      : weapon
        ? WEAPON_RARITY_META[weapon.rarity].color
        : '#fb923c';
    return (
      <div
        className={`${boxClass} rounded-md flex items-center justify-center pointer-events-none border`}
        style={{
          backgroundColor: broken ? 'rgba(76, 5, 25, 0.92)' : `${accent}22`,
          borderColor: `${accent}cc`,
        }}
      >
        <Crosshair className={iconClass} style={{ color: accent }} />
      </div>
    );
  }

  const armorId = itemIdToArmor(itemId);
  if (armorId) {
    const def = ARMOR_DEFS[armorId];
    const setColor = def ? ARMOR_SETS[def.tier].color : '#38bdf8';
    const SlotIcon = def?.slot === 'boots' ? Footprints : Shield;
    return (
      <div
        className={`${boxClass} rounded-md flex items-center justify-center pointer-events-none border relative`}
        style={{
          backgroundColor: `${setColor}22`,
          borderColor: `${setColor}cc`,
        }}
      >
        <SlotIcon className={iconClass} style={{ color: setColor }} />
        {def && size !== 'sm' && (
          <span
            className="absolute -top-1 -right-1 text-[8px] font-mono-num font-black px-0.5 rounded bg-slate-950/90 leading-none"
            style={{ color: setColor }}
          >
            {def.slot === 'helmet'
              ? 'C'
              : def.slot === 'chest'
                ? 'P'
                : def.slot === 'legs'
                  ? 'L'
                  : 'B'}
          </span>
        )}
      </div>
    );
  }

  const specialId = itemIdToSpecial(itemId);
  switch (specialId) {
    case 'multitool':
      return (
        <div
          className={`${boxClass} rounded-md bg-sky-950/95 border border-sky-400/85 flex items-center justify-center pointer-events-none shadow-inner`}
        >
          <Pickaxe className={`${iconClass} text-sky-300`} />
        </div>
      );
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
    case 'o2_tank':
      return (
        <div
          className={`${boxClass} rounded-md bg-sky-950/90 border border-sky-300/75 flex items-center justify-center pointer-events-none`}
        >
          <Wind className={`${iconClass} text-sky-300`} />
        </div>
      );
    case 'seed_fungo':
      return (
        <div
          className={`${boxClass} rounded-md bg-emerald-950/90 border border-emerald-400/75 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-emerald-300`} />
        </div>
      );
    case 'seed_fruta':
      return (
        <div
          className={`${boxClass} rounded-md bg-amber-950/90 border border-amber-400/75 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-amber-300`} />
        </div>
      );
    case 'seed_alga':
      return (
        <div
          className={`${boxClass} rounded-md bg-cyan-950/90 border border-cyan-400/75 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-cyan-300`} />
        </div>
      );
    case 'seed_angelita':
      return (
        <div
          className={`${boxClass} rounded-md bg-fuchsia-950/90 border border-fuchsia-400/75 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-fuchsia-300`} />
        </div>
      );
    case 'farm_hoe':
      return (
        <div
          className={`${boxClass} rounded-md bg-amber-950/90 border border-amber-400/80 flex items-center justify-center pointer-events-none`}
        >
          <Shovel className={`${iconClass} text-amber-300`} />
        </div>
      );
    case 'watering_can':
      return (
        <div
          className={`${boxClass} rounded-md bg-sky-950/90 border border-sky-400/80 flex items-center justify-center pointer-events-none`}
        >
          <CloudRain className={`${iconClass} text-sky-300`} />
        </div>
      );
    case 'fertilizer_speed':
      return (
        <div
          className={`${boxClass} rounded-md bg-lime-950/90 border border-lime-400/80 flex items-center justify-center pointer-events-none`}
        >
          <Zap className={`${iconClass} text-lime-300`} />
        </div>
      );
    case 'fertilizer_quality':
      return (
        <div
          className={`${boxClass} rounded-md bg-violet-950/90 border border-violet-400/80 flex items-center justify-center pointer-events-none`}
        >
          <Star className={`${iconClass} text-violet-300`} />
        </div>
      );
    case 'animal_feed':
      return (
        <div
          className={`${boxClass} rounded-md bg-yellow-950/90 border border-yellow-400/80 flex items-center justify-center pointer-events-none`}
        >
          <Wheat className={`${iconClass} text-yellow-300`} />
        </div>
      );
    case 'seed_parsnip':
      return (
        <div
          className={`${boxClass} rounded-md bg-yellow-950/90 border border-yellow-300/75 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-yellow-200`} />
        </div>
      );
    case 'seed_strawberry':
      return (
        <div
          className={`${boxClass} rounded-md bg-rose-950/90 border border-rose-400/80 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-rose-300`} />
        </div>
      );
    case 'seed_blueberry':
      return (
        <div
          className={`${boxClass} rounded-md bg-blue-950/90 border border-blue-400/80 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-blue-300`} />
        </div>
      );
    case 'seed_melon':
      return (
        <div
          className={`${boxClass} rounded-md bg-pink-950/90 border border-pink-400/80 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-pink-300`} />
        </div>
      );
    case 'seed_pumpkin':
      return (
        <div
          className={`${boxClass} rounded-md bg-orange-950/90 border border-orange-400/80 flex items-center justify-center pointer-events-none`}
        >
          <Sprout className={`${iconClass} text-orange-300`} />
        </div>
      );
    case 'seed_starfruit':
      return (
        <div
          className={`${boxClass} rounded-md bg-amber-950/95 border border-yellow-400/90 flex items-center justify-center pointer-events-none`}
        >
          <Star className={`${iconClass} text-yellow-300`} />
        </div>
      );
    default:
      return <div className={`${boxClass} rounded-sm bg-slate-700 pointer-events-none`} />;
  }
};
