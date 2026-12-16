import { Minus, Plus, Snowflake, ThermometerSnowflake, Trash2, X } from 'lucide-react';
import type { CartItem, Product, ShippingRule, TemperatureZone } from '../types/store';
import { formatTempLabel, formatTwd } from '../lib/formatters';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  shippingRules: ShippingRule[];
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedCheckout: (temperature: TemperatureZone) => void;
}

export function CartDrawer({
  open,
  cart,
  products,
  shippingRules,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const resolvedItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((x): x is { productId: string; quantity: number; product: Product } => x !== null);

  const frozenItems = resolvedItems.filter((i) => i.product.temperature === 'FROZEN');
  const chilledItems = resolvedItems.filter((i) => i.product.temperature === 'CHILLED');

  const renderTempGroup = (
    temp: TemperatureZone,
    groupItems: Array<{ productId: string; quantity: number; product: Product }>
  ) => {
    if (groupItems.length === 0) return null;

    const subtotal = groupItems.reduce((sum, i) => sum + i.product.priceTwd * i.quantity, 0);
    const defaultRule = shippingRules.find(
      (r) => r.region === 'MAINLAND_NORMAL' && r.temperature === temp
    );
    const hasStockIssue = groupItems.some(
      (i) => i.product.stock <= 0 || i.quantity > i.product.stock
    );

    const remainingForFree =
      defaultRule && defaultRule.freeThresholdTwd !== null && subtotal < defaultRule.freeThresholdTwd
        ? defaultRule.freeThresholdTwd - subtotal
        : 0;

    return (
      <div className="border border-[#DFDFDB] rounded-lg bg-white p-4 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DFDFDB]">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1E]">
            {temp === 'FROZEN' ? (
              <Snowflake className="w-4 h-4 text-[#8C2D2D]" aria-hidden="true" />
            ) : (
              <ThermometerSnowflake className="w-4 h-4 text-[#8C2D2D]" aria-hidden="true" />
            )}
            <span>{formatTempLabel(temp)} 獨立結帳包裹</span>
          </div>
          <span className="text-xs text-[#5E5E5B]">{groupItems.length} 項商品</span>
        </div>

        <ul className="divide-y divide-[#DFDFDB]">
          {groupItems.map(({ product, quantity }) => {
            const overStock = quantity > product.stock || product.stock <= 0;
            return (
              <li key={product.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#1F1F1E] leading-snug">
                    {product.name.replace(/^【示範】/, '')}
                  </p>
                  <p className="text-xs text-[#5E5E5B] mt-0.5">
                    {product.spec.split('/')[0].trim()} · 單價 {formatTwd(product.priceTwd)}
                  </p>
                  {overStock && (
                    <p className="text-xs text-[#991B1B] font-medium mt-1">
                      庫存不足（現餘 {product.stock} 包），請調整數量或移除
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="inline-flex items-center border border-[#DFDFDB] rounded bg-[#F6F6F5]">
                      <button
                        type="button"
                        aria-label={`減少 ${product.name} 數量`}
                        onClick={() =>
                          quantity <= 1
                            ? onRemoveItem(product.id)
                            : onUpdateQty(product.id, quantity - 1)
                        }
                        className="w-8 h-8 flex items-center justify-center text-[#1F1F1E] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-xs font-medium tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`增加 ${product.name} 數量`}
                        disabled={quantity >= product.stock}
                        onClick={() => onUpdateQty(product.id, quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#1F1F1E] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(product.id)}
                      className="inline-flex items-center gap-1 text-xs text-[#5E5E5B] hover:text-[#991B1B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>移除</span>
                    </button>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-sm font-semibold text-[#1F1F1E] tabular-nums">
                    {formatTwd(product.priceTwd * quantity)}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="pt-3 border-t border-[#DFDFDB] space-y-2 text-xs">
          <div className="flex items-center justify-between text-sm font-semibold text-[#1F1F1E]">
            <span>{temp === 'FROZEN' ? '冷凍' : '冷藏'}商品小計</span>
            <span className="tabular-nums">{formatTwd(subtotal)}</span>
          </div>
          {defaultRule && (
            <p className="text-[#5E5E5B]">
              {remainingForFree > 0
                ? `本島一般區示範免運門檻：再加 ${formatTwd(remainingForFree)} 可免基本運費（待確認費率）`
                : '已達本島一般區示範免運門檻（待確認實際物流）'}
            </p>
          )}
          <button
            type="button"
            disabled={hasStockIssue}
            onClick={() => onProceedCheckout(temp)}
            className={`w-full py-2.5 px-4 text-sm font-medium rounded-md transition-colors mt-2 ${
              hasStockIssue
                ? 'bg-[#DFDFDB] text-[#5E5E5B] cursor-not-allowed'
                : 'bg-[#8C2D2D] hover:bg-[#6E2020] text-white cursor-pointer'
            }`}
          >
            前往{temp === 'FROZEN' ? '冷凍' : '冷藏'}結帳
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="購物車抽屜"
    >
      <div className="w-full max-w-md bg-[#F6F6F5] h-full flex flex-col border-l border-[#DFDFDB]">
        <div className="px-5 py-4 bg-white border-b border-[#DFDFDB] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F1F1E]">購物車</h2>
            <p className="text-xs text-[#5E5E5B]">
              初版規則：冷凍（-18°C）與冷藏（0–4°C）分開下單
            </p>
          </div>
          <button
            type="button"
            aria-label="關閉購物車"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-md border border-[#DFDFDB] text-[#1F1F1E] hover:bg-[#ECECE9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {resolvedItems.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-[#5E5E5B] mb-4">購物車目前是空的。</p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#8C2D2D] rounded-md cursor-pointer"
              >
                繼續選購肉品
              </button>
            </div>
          ) : (
            <>
              {frozenItems.length > 0 && chilledItems.length > 0 && (
                <div className="p-3 bg-[#ECECE9] border border-[#DFDFDB] rounded text-xs text-[#1F1F1E]">
                  偵測到您同時選購了冷凍與冷藏商品，系統已自動拆分為兩個獨立包裹，請分別前往結帳。
                </div>
              )}
              {renderTempGroup('FROZEN', frozenItems)}
              {renderTempGroup('CHILLED', chilledItems)}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
