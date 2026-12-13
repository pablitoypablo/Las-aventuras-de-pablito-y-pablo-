import { useState } from 'react';
import { X, Check, Sparkles, Swords, Palette } from 'lucide-react';
import { PABLITO_SKINS, PABLO_SKINS, SWORDS } from '../game/catalog';
import { SaveProgress } from '../game/types';

interface ShopModalProps {
  open: boolean;
  save: SaveProgress;
  onClose: () => void;
  onBuyOrEquipSword: (swordId: string, price: number) => void;
  onBuyOrEquipPabloSkin: (skinId: string, price: number) => void;
  onBuyOrEquipPablitoSkin: (skinId: string, price: number) => void;
}

type ShopTab = 'swords' | 'pablo' | 'pablito';

export function ShopModal({
  open,
  save,
  onClose,
  onBuyOrEquipSword,
  onBuyOrEquipPabloSkin,
  onBuyOrEquipPablitoSkin,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('swords');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#1b1511] border border-[#f5e7c6]/22 shadow-2xl text-[#f7f2e7] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f5e7c6]/12">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fef3c7]">
              Tienda de Espadas y Skins
            </h2>
            <p className="text-xs text-[#e7d7b9]/75 mt-0.5">
              Rompe cajas arcoíris y derrota jefes para ganar Arcoíris Coins
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#ec4899]/25 to-[#06b6d4]/25 border border-[#f472b6]/40 text-sm font-extrabold text-[#fef08a] tabular-nums">
              <Sparkles className="w-4 h-4 text-[#f472b6]" />
              <span>{save.rainbowCoins.toLocaleString('es-ES')}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar tienda"
              className="w-10 h-10 rounded-xl bg-[#2a211b] border border-[#f5e7c6]/15 flex items-center justify-center hover:bg-[#3a2d24] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 px-5 pt-4">
          <button
            type="button"
            onClick={() => setTab('swords')}
            className={`min-h-[42px] flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
              tab === 'swords'
                ? 'bg-[#d97706] border-[#fde047] text-[#140f0a]'
                : 'bg-[#241c17] border-[#f5e7c6]/15 text-[#e7d7b9]'
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>Espadas</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('pablo')}
            className={`min-h-[42px] flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
              tab === 'pablo'
                ? 'bg-[#d97706] border-[#fde047] text-[#140f0a]'
                : 'bg-[#241c17] border-[#f5e7c6]/15 text-[#e7d7b9]'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Skins Pablo</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('pablito')}
            className={`min-h-[42px] flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
              tab === 'pablito'
                ? 'bg-[#d97706] border-[#fde047] text-[#140f0a]'
                : 'bg-[#241c17] border-[#f5e7c6]/15 text-[#e7d7b9]'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Skins Pablito</span>
          </button>
        </div>

        {/* Items List */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {tab === 'swords' &&
            SWORDS.map((sword) => {
              const owned = save.ownedSwords.includes(sword.id);
              const equipped = save.equippedSword === sword.id;
              const canAfford = save.rainbowCoins >= sword.price;
              return (
                <div
                  key={sword.id}
                  className="p-4 rounded-xl bg-[#241c17] border border-[#f5e7c6]/15 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl border border-white/20 flex items-center justify-center shrink-0"
                      style={{
                        background: sword.rainbow
                          ? 'linear-gradient(135deg, #ec4899, #eab308, #06b6d4)'
                          : sword.bladeColor,
                      }}
                    >
                      <Swords className="w-6 h-6 text-[#140f0a]" />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-[#fef3c7]">{sword.name}</div>
                      <div className="text-xs text-[#86efac] font-semibold">
                        +{sword.damageBonus} Daño extra
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipSword(sword.id, sword.price)}
                    className={`min-h-[42px] w-full py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                      equipped
                        ? 'bg-[#15803d] text-white cursor-default'
                        : owned
                        ? 'bg-[#3b2e25] hover:bg-[#4d3c30] text-[#fef3c7] cursor-pointer'
                        : canAfford
                        ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#140f0a] cursor-pointer hover:brightness-110'
                        : 'bg-[#1a1410] text-[#e7d7b9]/35 border border-white/5 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Equipada</span>
                      </>
                    ) : owned ? (
                      <span>Equipar</span>
                    ) : (
                      <span>Comprar · {sword.price.toLocaleString('es-ES')} Arcoíris</span>
                    )}
                  </button>
                </div>
              );
            })}

          {tab === 'pablo' &&
            PABLO_SKINS.map((skin) => {
              const owned = save.ownedPabloSkins.includes(skin.id);
              const equipped = save.equippedPabloSkin === skin.id;
              const canAfford = save.rainbowCoins >= skin.price;
              return (
                <div
                  key={skin.id}
                  className="p-4 rounded-xl bg-[#241c17] border border-[#f5e7c6]/15 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl border-2 flex items-center justify-center shrink-0"
                      style={{
                        background: skin.rainbow
                          ? 'linear-gradient(135deg, #ec4899, #eab308, #38bdf8)'
                          : skin.suitColor,
                        borderColor: skin.trimColor,
                      }}
                    >
                      <span
                        className="w-5 h-5 rounded-full border-2"
                        style={{ borderColor: skin.emblemColor }}
                      />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-[#fef3c7]">{skin.name}</div>
                      <div className="text-xs text-[#e7d7b9]/70">Aspecto para Pablo</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipPabloSkin(skin.id, skin.price)}
                    className={`min-h-[42px] w-full py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                      equipped
                        ? 'bg-[#15803d] text-white cursor-default'
                        : owned
                        ? 'bg-[#3b2e25] hover:bg-[#4d3c30] text-[#fef3c7] cursor-pointer'
                        : canAfford
                        ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#140f0a] cursor-pointer hover:brightness-110'
                        : 'bg-[#1a1410] text-[#e7d7b9]/35 border border-white/5 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Equipado</span>
                      </>
                    ) : owned ? (
                      <span>Equipar</span>
                    ) : (
                      <span>Comprar · {skin.price.toLocaleString('es-ES')} Arcoíris</span>
                    )}
                  </button>
                </div>
              );
            })}

          {tab === 'pablito' &&
            PABLITO_SKINS.map((skin) => {
              const owned = save.ownedPablitoSkins.includes(skin.id);
              const equipped = save.equippedPablitoSkin === skin.id;
              const canAfford = save.rainbowCoins >= skin.price;
              return (
                <div
                  key={skin.id}
                  className="p-4 rounded-xl bg-[#241c17] border border-[#f5e7c6]/15 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl border-2 flex items-center justify-center shrink-0"
                      style={{
                        background: skin.rainbow
                          ? 'linear-gradient(135deg, #f59e0b, #db2777, #22d3ee)'
                          : skin.suitColor,
                        borderColor: skin.trimColor,
                      }}
                    >
                      <span
                        className="w-5 h-5 rounded-full border-2"
                        style={{ borderColor: skin.emblemColor }}
                      />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-[#fef3c7]">{skin.name}</div>
                      <div className="text-xs text-[#e7d7b9]/70">Aspecto para Pablito</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipPablitoSkin(skin.id, skin.price)}
                    className={`min-h-[42px] w-full py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                      equipped
                        ? 'bg-[#15803d] text-white cursor-default'
                        : owned
                        ? 'bg-[#3b2e25] hover:bg-[#4d3c30] text-[#fef3c7] cursor-pointer'
                        : canAfford
                        ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#140f0a] cursor-pointer hover:brightness-110'
                        : 'bg-[#1a1410] text-[#e7d7b9]/35 border border-white/5 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Equipado</span>
                      </>
                    ) : owned ? (
                      <span>Equipar</span>
                    ) : (
                      <span>Comprar · {skin.price.toLocaleString('es-ES')} Arcoíris</span>
                    )}
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
