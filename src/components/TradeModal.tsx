import React, { useState } from 'react';
import {
  BatteryCharging,
  Coins,
  Crosshair,
  Droplets,
  Flame,
  Info,
  Rocket,
  ShoppingBag,
  Sparkles,
  Store,
  Utensils,
  X,
} from 'lucide-react';
import {
  BLOCK_DEFS,
  BlockIdValue,
  GameMode,
  ORBITAL_STATION_POS,
  PLANET_VILLAGES,
  PlanetId,
  PRODUCIBLE_BLOCK_IDS,
  RAW_SELL_PRICES,
  SHOP_OFFERS,
  ShopOffer,
  VendorHubKind,
} from '../game/types';

interface TradeModalProps {
  hub: VendorHubKind;
  planetId: PlanetId;
  gameMode: GameMode;
  credits: number;
  inventory: Record<number, number>;
  tilePreviews: Record<number, string>;
  onBuyOffer: (offerId: string) => void;
  onSellRaw: (blockId: BlockIdValue, amount: number) => void;
  onOpenLevelBench: () => void;
  onClose: () => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  hub,
  planetId,
  gameMode,
  credits,
  inventory,
  tilePreviews,
  onBuyOffer,
  onSellRaw,
  onOpenLevelBench,
  onClose,
}) => {
  const isCreative = gameMode === 'creative';
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');

  const hubTitle =
    hub === 'orbital' ? ORBITAL_STATION_POS.name : PLANET_VILLAGES[planetId].name;
  const hubSubtitle =
    hub === 'orbital'
      ? 'Comandante Vex & Mercador Orion · Peças de Nave, Combustíveis e Itens Orbitais'
      : 'Mercador Kael & Engenheira Lyra · Suprimentos Coloniais e Módulos de Base';

  const offers = SHOP_OFFERS.filter((o) => o.hub === hub);

  // ONLY raw mined/extracted resources can be sold to vendors (craftable items are sell-only by vendors!)
  const sellableRawItems = Object.entries(RAW_SELL_PRICES)
    .map(([idStr, unitPrice]) => {
      const id = Number(idStr) as BlockIdValue;
      return {
        id,
        def: BLOCK_DEFS[id],
        unitPrice,
        owned: inventory[id] || 0,
      };
    })
    .filter((entry) => entry.def && !PRODUCIBLE_BLOCK_IDS.has(entry.id));

  const renderOfferIcon = (offer: ShopOffer) => {
    if (offer.outputConsumable === 'water') {
      return (
        <div className="w-10 h-10 rounded bg-cyan-950 border border-cyan-500/40 flex items-center justify-center shrink-0">
          <Droplets className="w-5 h-5 text-cyan-400" />
        </div>
      );
    }
    if (offer.outputConsumable === 'food') {
      return (
        <div className="w-10 h-10 rounded bg-emerald-950 border border-emerald-500/40 flex items-center justify-center shrink-0">
          <Utensils className="w-5 h-5 text-emerald-400" />
        </div>
      );
    }
    if (offer.outputConsumable === 'ammo') {
      return (
        <div className="w-10 h-10 rounded bg-orange-950 border border-orange-500/40 flex items-center justify-center shrink-0">
          <Crosshair className="w-5 h-5 text-orange-400" />
        </div>
      );
    }
    if (offer.outputConsumable === 'energy_cell') {
      return (
        <div className="w-10 h-10 rounded bg-emerald-950 border border-emerald-500/40 flex items-center justify-center shrink-0">
          <BatteryCharging className="w-5 h-5 text-emerald-400" />
        </div>
      );
    }
    if (offer.outputConsumable === 'orbital_fuel') {
      return (
        <div className="w-10 h-10 rounded bg-sky-950 border border-sky-500/40 flex items-center justify-center shrink-0">
          <Flame className="w-5 h-5 text-sky-400" />
        </div>
      );
    }
    if (offer.outputConsumable === 'jump_fuel') {
      return (
        <div className="w-10 h-10 rounded bg-purple-950 border border-purple-500/40 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-purple-400" />
        </div>
      );
    }
    if (offer.outputAngelitas) {
      return (
        <div className="w-10 h-10 rounded bg-fuchsia-950 border border-fuchsia-500/50 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-fuchsia-400" />
        </div>
      );
    }
    if (offer.outputBlock && tilePreviews[offer.outputBlock]) {
      return (
        <img
          src={tilePreviews[offer.outputBlock]}
          alt={offer.name}
          className="w-10 h-10 rounded bg-slate-950 p-1 [image-rendering:pixelated] shrink-0"
        />
      );
    }
    return (
      <div className="w-10 h-10 rounded bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
        <ShoppingBag className="w-5 h-5 text-slate-300" />
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            {hub === 'orbital' ? (
              <Rocket className="w-5 h-5 text-sky-400 shrink-0" />
            ) : (
              <Store className="w-5 h-5 text-emerald-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base text-slate-100 truncate">{hubTitle}</h2>
              <p className="text-[11px] text-slate-400 truncate">{hubSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3 py-1 rounded-lg bg-amber-950/60 border border-amber-500/45 flex items-center gap-1.5 font-mono-num text-xs font-bold text-amber-300">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              {isCreative ? '∞ CR' : `${credits} CR`}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs & Shortcut to Hub Level Bench */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('buy')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'buy'
                  ? hub === 'orbital'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              Comprar dos Vendedores ({offers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('sell')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'sell'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              Vender Minérios Brutos
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenLevelBench}
            className="px-3 py-1.5 rounded-lg bg-fuchsia-950/70 hover:bg-fuchsia-900/70 border border-fuchsia-500/45 text-fuchsia-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
            Bancada de Leveis (L)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 flex items-start gap-2 text-xs text-slate-300">
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <span>
              <strong>Economia Galáctica:</strong> itens que o jogador pode produzir na bancada são{' '}
              <span className="text-amber-300 font-semibold">apenas vendidos</span> pelos mercadores
              (nunca comprados). Venda minérios brutos extraídos ou abata drones para acumular Créditos (CR).
            </span>
          </div>

          {tab === 'buy' ? (
            offers.map((offer) => {
              const canAfford = isCreative || credits >= offer.price;
              return (
                <div
                  key={offer.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-[#0f172a] border border-slate-800"
                >
                  <div className="flex items-start gap-3">
                    {renderOfferIcon(offer)}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-100">
                        <span>
                          {offer.name}{' '}
                          <span className="font-mono-num text-xs text-sky-400">
                            ×{offer.outputCount}
                          </span>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            offer.producibleByPlayer
                              ? 'bg-slate-800 text-slate-300 border border-slate-700'
                              : 'bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-500/40'
                          }`}
                        >
                          {offer.producibleByPlayer ? 'Apenas Venda' : 'Exclusivo Orbital'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{offer.description}</p>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Vendedor: <span className="text-slate-300">{offer.vendorName}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyOffer(offer.id)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap flex items-center justify-center gap-1.5 ${
                      canAfford
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    {isCreative ? 'Grátis (Criativo)' : `Comprar · ${offer.price} CR`}
                  </button>
                </div>
              );
            })
          ) : (
            <div className="space-y-2.5">
              {sellableRawItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-[#0f172a] border border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    {tilePreviews[item.id] && (
                      <img
                        src={tilePreviews[item.id]}
                        alt={item.def.name}
                        className="w-9 h-9 rounded bg-slate-950 p-1 [image-rendering:pixelated] shrink-0"
                      />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-slate-100">
                        {item.def.name}{' '}
                        <span className="font-mono-num text-xs text-amber-300">
                          ({item.unitPrice} CR / un.)
                        </span>
                      </div>
                      <div className="text-xs font-mono-num text-slate-400">
                        Na mochila: <span className="text-slate-200">{item.owned}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={item.owned < 1}
                      onClick={() => onSellRaw(item.id, 1)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                        item.owned >= 1
                          ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer'
                          : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Vender 1 (+{item.unitPrice} CR)
                    </button>
                    <button
                      type="button"
                      disabled={item.owned < 1}
                      onClick={() => onSellRaw(item.id, item.owned)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                        item.owned >= 1
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Vender Tudo (+{item.owned * item.unitPrice} CR)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
