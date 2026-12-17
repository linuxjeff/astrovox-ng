import React, { useState } from 'react';
import {
  ArrowRight,
  BatteryCharging,
  Coins,
  Crosshair,
  Droplets,
  Flame,
  Globe2,
  Info,
  Package,
  Rocket,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  TrendingUp,
  Utensils,
  Wind,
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
  STAR_SYSTEMS,
  StarSystemId,
  VendorHubKind,
} from '../game/types';
import {
  COMMERCIAL_LOOP,
  COMMODITY_BY_ID,
  getEconomyTierLabel,
  getSystemMarketQuotes,
  INDUSTRIAL_LOOP,
  STAR_ECONOMIES,
  TradeCargoMap,
} from '../game/economy';
import { getStandingTier, HUMAN_FACTIONS, StandingMap } from '../game/factions';

interface TradeModalProps {
  hub: VendorHubKind;
  planetId: PlanetId;
  currentSystemId: StarSystemId;
  gameMode: GameMode;
  credits: number;
  inventory: Record<number, number>;
  tradeCargo: TradeCargoMap;
  factionStandings: StandingMap;
  tilePreviews: Record<number, string>;
  onBuyOffer: (offerId: string) => void;
  onSellRaw: (blockId: BlockIdValue, amount: number) => void;
  onBuyCommodity: (commodityId: string, qty: number) => void;
  onSellCommodity: (commodityId: string, qty: number) => void;
  onOpenLevelBench: () => void;
  onClose: () => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  hub,
  planetId,
  currentSystemId,
  gameMode,
  credits,
  inventory,
  tradeCargo,
  factionStandings,
  tilePreviews,
  onBuyOffer,
  onSellRaw,
  onBuyCommodity,
  onSellCommodity,
  onOpenLevelBench,
  onClose,
}) => {
  const isCreative = gameMode === 'creative';
  const [tab, setTab] = useState<'galactic' | 'buy' | 'sell'>('galactic');

  const currentSys = STAR_SYSTEMS[currentSystemId] ?? STAR_SYSTEMS.kepler_sys;
  const sysEcon = STAR_ECONOMIES[currentSys.economyId];
  const sellsToEcon = STAR_ECONOMIES[sysEcon.sellsTo];
  const buysFromEcon = STAR_ECONOMIES[sysEcon.buysFrom];
  const controllerFaction = HUMAN_FACTIONS[currentSys.controllingFaction];
  const controllerStanding = factionStandings[currentSys.controllingFaction] ?? 0;
  const controllerTier = getStandingTier(controllerStanding);
  const marketQuotes = getSystemMarketQuotes(currentSys.index, currentSys.id, controllerStanding);
  const localProducedQuotes = marketQuotes.filter((q) => q.isProducedHere);
  const ownedCargoEntries = Object.entries(tradeCargo)
    .filter(([, entry]) => entry && entry.qty > 0)
    .map(([id, entry]) => ({
      id,
      entry,
      def: COMMODITY_BY_ID[id],
      quote: marketQuotes.find((q) => q.commodity.id === id),
    }))
    .filter((item) => Boolean(item.def && item.quote));
  const totalCargoUnits = ownedCargoEntries.reduce((acc, item) => acc + item.entry.qty, 0);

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
    if (offer.outputConsumable === 'o2_tank') {
      return (
        <div className="w-10 h-10 rounded bg-sky-950 border border-sky-400/50 flex items-center justify-center shrink-0">
          <Wind className="w-5 h-5 text-sky-300" />
        </div>
      );
    }
    if (
      offer.outputConsumable === 'seed_fungo' ||
      offer.outputConsumable === 'seed_fruta' ||
      offer.outputConsumable === 'seed_alga' ||
      offer.outputConsumable === 'seed_angelita'
    ) {
      const colorCls =
        offer.outputConsumable === 'seed_fruta'
          ? 'bg-amber-950 border-amber-400/50 text-amber-300'
          : offer.outputConsumable === 'seed_alga'
            ? 'bg-cyan-950 border-cyan-400/50 text-cyan-300'
            : offer.outputConsumable === 'seed_angelita'
              ? 'bg-fuchsia-950 border-fuchsia-400/50 text-fuchsia-300'
              : 'bg-emerald-950 border-emerald-400/50 text-emerald-300';
      return (
        <div className={`w-10 h-10 rounded border flex items-center justify-center shrink-0 ${colorCls}`}>
          <Sprout className="w-5 h-5" />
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
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('galactic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                tab === 'galactic'
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Comércio Galáctico {totalCargoUnits > 0 ? `(${totalCargoUnits})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setTab('buy')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'buy'
                  ? hub === 'orbital'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              Suprimentos ({offers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('sell')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'sell'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              Vender Minérios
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
          {tab === 'galactic' ? (
            <div className="space-y-4">
              {/* Current Star System Economy Header & Trade Cycle */}
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-700/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe2 className="w-4 h-4" style={{ color: sysEcon.color }} />
                    <span className="text-sm font-bold text-white">{currentSys.name}</span>
                    <span
                      className="px-2 py-0.5 rounded text-[11px] font-bold border"
                      style={{
                        color: sysEcon.color,
                        borderColor: `${sysEcon.color}55`,
                        backgroundColor: `${sysEcon.color}18`,
                      }}
                    >
                      {sysEcon.name} · {getEconomyTierLabel(currentSys.economyTier)}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${controllerTier.bgClass}`}>
                    {controllerFaction.shortName}: {controllerTier.label} ({controllerStanding >= 0 ? `+${controllerStanding}` : controllerStanding})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-emerald-950/35 border border-emerald-500/30 text-emerald-200">
                    <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                      Comprar Barato Aqui → Exportar
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-semibold">
                      <span style={{ color: sysEcon.color }}>{sysEcon.shortName}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
                      <span style={{ color: sellsToEcon.color }}>{sellsToEcon.name}</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-amber-950/35 border border-amber-500/30 text-amber-200">
                    <div className="text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                      Alta Demanda Aqui (Paga Caro)
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-semibold">
                      <span>Cargas vindas de</span>
                      <span style={{ color: buysFromEcon.color }}>{buysFromEcon.name}</span>
                    </div>
                  </div>
                </div>

                {/* Both Closed NMS Loops */}
                <div className="pt-1 border-t border-slate-800 space-y-1.5 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1 text-slate-400">
                    <span className="font-semibold text-slate-300 mr-1">Ciclo Industrial:</span>
                    {INDUSTRIAL_LOOP.map((eId, idx) => (
                      <React.Fragment key={eId}>
                        <span
                          className={`px-1.5 py-0.5 rounded font-semibold ${
                            eId === currentSys.economyId
                              ? 'bg-white/15 text-white ring-1 ring-white/40'
                              : 'bg-slate-950/70'
                          }`}
                          style={{ color: STAR_ECONOMIES[eId].color }}
                        >
                          {STAR_ECONOMIES[eId].shortName}
                        </span>
                        {idx < INDUSTRIAL_LOOP.length - 1 ? (
                          <ArrowRight className="w-3 h-3 text-slate-600" />
                        ) : (
                          <span className="text-slate-500 ml-0.5">↻</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-slate-400">
                    <span className="font-semibold text-slate-300 mr-1">Ciclo Comercial:</span>
                    {COMMERCIAL_LOOP.map((eId, idx) => (
                      <React.Fragment key={eId}>
                        <span
                          className={`px-1.5 py-0.5 rounded font-semibold ${
                            eId === currentSys.economyId
                              ? 'bg-white/15 text-white ring-1 ring-white/40'
                              : 'bg-slate-950/70'
                          }`}
                          style={{ color: STAR_ECONOMIES[eId].color }}
                        >
                          {STAR_ECONOMIES[eId].shortName}
                        </span>
                        {idx < COMMERCIAL_LOOP.length - 1 ? (
                          <ArrowRight className="w-3 h-3 text-slate-600" />
                        ) : (
                          <span className="text-slate-500 ml-0.5">↻</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>

              {/* Section 1: Buy Local Surplus Goods */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Produção Local com Desconto ({sysEcon.name})
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Use o Mapa Galáctico (M) para filtrar estrelas de {sellsToEcon.name}
                  </span>
                </div>

                {localProducedQuotes.map((q) => {
                  const stockOk = q.availableStock > 0;
                  const canBuy1 = stockOk && (isCreative || credits >= q.buyPrice);
                  const canBuy5 = stockOk && q.availableStock >= 5 && (isCreative || credits >= q.buyPrice * 5);
                  const ownedQty = tradeCargo[q.commodity.id]?.qty || 0;
                  return (
                    <div
                      key={q.commodity.id}
                      className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white">{q.commodity.name}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300">
                            Nv.{q.commodity.tier}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            {q.buyDeltaPct}% (Barato)
                          </span>
                          {ownedQty > 0 && (
                            <span className="text-[11px] font-mono text-sky-300">
                              No porão: {ownedQty}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{q.commodity.description}</p>
                        <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap gap-3">
                          <span>
                            Preço: <strong className="text-amber-300 font-mono">{q.buyPrice} CR</strong>
                          </span>
                          <span>
                            Melhor venda:{' '}
                            <strong style={{ color: sellsToEcon.color }}>{sellsToEcon.name}</strong>
                          </span>
                          {!stockOk && (
                            <span className="text-rose-400">
                              Requer estrela {q.commodity.tier === 3 ? 'Próspera ★★★' : 'Equilibrada ★★+'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={!canBuy1}
                          onClick={() => onBuyCommodity(q.commodity.id, 1)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                            canBuy1
                              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Comprar 1
                        </button>
                        <button
                          type="button"
                          disabled={!canBuy5}
                          onClick={() => onBuyCommodity(q.commodity.id, 5)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                            canBuy5
                              ? 'bg-slate-800 hover:bg-slate-700 text-sky-200 border border-sky-500/40 cursor-pointer'
                              : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          ×5
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Section 2: Player Galactic Cargo Hold (Sell for Profit) */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  Seu Porão Comercial ({totalCargoUnits} un.)
                </h3>

                {ownedCargoEntries.length === 0 ? (
                  <div className="p-4 rounded-lg border border-dashed border-slate-800 text-center text-xs text-slate-400">
                    Porão comercial vazio. Compre mercadorias baratas acima e viaje para uma estrela de{' '}
                    <strong style={{ color: sellsToEcon.color }}>{sellsToEcon.name}</strong> para lucrar!
                  </div>
                ) : (
                  ownedCargoEntries.map(({ id, entry, def, quote }) => {
                    if (!quote) return null;
                    const unitProfit = quote.sellPrice - entry.avgCost;
                    const totalProfit = unitProfit * entry.qty;
                    const targetEcon = STAR_ECONOMIES[def.demandedBy];
                    return (
                      <div
                        key={id}
                        className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          quote.isDemandedHere
                            ? 'bg-emerald-950/30 border-emerald-500/50'
                            : 'bg-[#0f172a] border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white">
                              {def.name} <span className="font-mono text-sky-300">×{entry.qty}</span>
                            </span>
                            {quote.isDemandedHere ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/25 text-emerald-200 border border-emerald-400/50">
                                ALTA DEMANDA AQUI (+{quote.sellDeltaPct}%)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300">
                                Melhor em {targetEcon.name}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 mt-1 flex flex-wrap gap-3">
                            <span>Custo médio: {entry.avgCost} CR</span>
                            <span>
                              Venda aqui: <strong className="text-amber-300">{quote.sellPrice} CR</strong>
                            </span>
                            <span className={unitProfit >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-400'}>
                              {unitProfit >= 0 ? `Lucro: +${totalProfit} CR` : `Prejuízo: ${totalProfit} CR`}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSellCommodity(id, 1)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer whitespace-nowrap"
                          >
                            Vender 1
                          </button>
                          <button
                            type="button"
                            onClick={() => onSellCommodity(id, entry.qty)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                              quote.isDemandedHere
                                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            }`}
                          >
                            Vender Tudo (+{quote.sellPrice * entry.qty} CR)
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 flex items-start gap-2 text-xs text-slate-300">
                <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Economia Galáctica:</strong> itens que o jogador pode produzir na bancada são{' '}
                  <span className="text-amber-300 font-semibold">apenas vendidos</span> pelos mercadores
                  (nunca comprados). Venda minérios brutos ou negocie cargas no ciclo de economias estelares!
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};
