import { useState } from 'react';
import { routeUrl } from '../lib/urls';
import { ArrowLeft, Check, Copy, Minus, Plus, Share2 } from 'lucide-react';
import type { Product } from '../types/store';
import { formatTempLabel, formatTwd } from '../lib/formatters';
import { SmartProductImage } from './CutIllustration';

import { TemperatureBadge } from './BrandUI';

interface ProductDetailViewProps {
  product: Product;
  currentCartQty: number;
  onBack: () => void;
  onAddToCart: (product: Product, qty: number) => void;
  onOpenCart: () => void;
}

export function ProductDetailView({
  product,
  currentCartQty,
  onBack,
  onAddToCart,
  onOpenCart,
}: ProductDetailViewProps) {
  const maxAddable = Math.max(0, product.stock - currentCartQty);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);

  const shareUrl = new URL(routeUrl(`/products/${product.slug}`), window.location.origin).href;
  const outOfStock = product.stock <= 0;
  const reachedCap = maxAddable <= 0 && !outOfStock;

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#DFDFDB]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#5E5E5B] hover:text-[#1F1F1E] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>返回商品目錄</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#5E5E5B]">
          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="font-mono hidden sm:inline">/products/{product.slug}</span>
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#DFDFDB] bg-white hover:bg-[#ECECE9] rounded text-[#1F1F1E] font-medium cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#8C2D2D]" />
                <span>已複製連結</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>複製分享網址</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Split PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Product Image */}
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="border border-[#DFDFDB] rounded-lg overflow-hidden bg-white">
            <SmartProductImage product={product} aspectClass="aspect-[4/3]" />
            <div className="px-4 py-3 bg-[#F6F6F5] text-xs text-[#5E5E5B] flex items-center justify-between">
              <span>狀態：{product.isDemo ? '示範商品範本（待替換正式資料）' : '正式上架商品'}</span>
              <span className="font-mono">SKU: {product.sku}</span>
            </div>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 bg-white border border-[#DFDFDB] rounded-lg p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E5E5B] mb-3">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <TemperatureBadge zone={product.temperature} />
            <span aria-hidden="true">·</span>
            <span>固定包裝固定售價</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1F1E] leading-snug mb-4">
            {product.name.replace(/^【示範】/, '')}
          </h1>

          <div className="flex items-baseline gap-3 pb-5 mb-5 border-b border-[#DFDFDB]">
            <span className="text-3xl font-bold text-[#1F1F1E] tabular-nums">
              {formatTwd(product.priceTwd)}
            </span>
            {product.isDemoPrice && (
              <span className="text-xs text-[#5E5E5B]">（示範定價 · 含稅新台幣）</span>
            )}
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-6 pb-6 border-b border-[#DFDFDB]">
            <div>
              <dt className="text-xs text-[#5E5E5B] mb-1">固定規格</dt>
              <dd className="font-medium text-[#1F1F1E]">{product.spec}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5E5E5B] mb-1">產地資訊</dt>
              <dd className="font-medium text-[#1F1F1E]">{product.origin}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#5E5E5B] mb-1">保存方式與溫層</dt>
              <dd className="font-medium text-[#1F1F1E]">{product.storageMethod}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#5E5E5B] mb-1">供貨狀態</dt>
              <dd
                className={`font-medium tabular-nums ${
                  outOfStock ? 'text-[#991B1B]' : 'text-[#166534]'
                }`}
              >
                {outOfStock
                  ? '目前缺貨（庫存 0）'
                  : `${product.stock <= 5 ? `僅剩 ${product.stock} 包` : '現貨'}${currentCartQty > 0 ? `（購物車已放 ${currentCartQty} 包）` : ''}`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5E5E5B] mb-1">溫層下單規則</dt>
              <dd className="text-xs text-[#5E5E5B] mt-1">
                {formatTempLabel(product.temperature)} 配送，冷凍與冷藏分開結帳，運費與免運門檻分別計算。
              </dd>
            </div>
          </dl>

          {/* Quantity & Buy Controls */}
          <div className="space-y-4 mb-6">
            <div className="flex flex-wrap items-center gap-4">
              <label htmlFor="pdp-qty" className="text-sm font-medium text-[#1F1F1E]">
                購買數量
              </label>
              <div className="inline-flex items-center border border-[#DFDFDB] rounded-md bg-[#F6F6F5]">
                <button
                  type="button"
                  aria-label="減少數量"
                  disabled={qty <= 1 || outOfStock || reachedCap}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center text-[#1F1F1E] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="pdp-qty"
                  type="number"
                  min={1}
                  max={Math.max(1, maxAddable)}
                  value={qty}
                  disabled={outOfStock || reachedCap}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (Number.isNaN(val)) return;
                    setQty(Math.max(1, Math.min(Math.max(1, maxAddable), val)));
                  }}
                  className="w-14 text-center text-sm font-medium tabular-nums bg-transparent border-x border-[#DFDFDB] h-10"
                />
                <button
                  type="button"
                  aria-label="增加數量"
                  disabled={qty >= maxAddable || outOfStock || reachedCap}
                  onClick={() => setQty((q) => Math.min(maxAddable, q + 1))}
                  className="w-10 h-10 flex items-center justify-center text-[#1F1F1E] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {reachedCap && (
                <span className="text-xs text-[#92400E]">
                  購物車內數量已達目前最大庫存上限（{product.stock} 包）
                </span>
              )}
            </div>

            <div className="purchase-bar flex sm:flex-row gap-2">
              <button
                type="button"
                disabled={outOfStock || reachedCap}
                onClick={() => {
                  onAddToCart(product, Math.min(qty, maxAddable));
                  setQty(1);
                }}
                className={`flex-1 py-3 px-2 text-sm font-medium rounded-md transition-colors ${
                  outOfStock || reachedCap
                    ? 'bg-[#DFDFDB] text-[#5E5E5B] cursor-not-allowed'
                    : 'bg-[#8C2D2D] hover:bg-[#6E2020] text-white cursor-pointer'
                }`}
              >
                {outOfStock
                  ? '目前缺貨中（不可購買）'
                  : reachedCap
                    ? '已達庫存上限'
                    : `加入${product.temperature === 'FROZEN' ? '冷凍' : '冷藏'}購物車 · ${formatTwd(product.priceTwd * qty)}`}
              </button>
              <button
                type="button"
                onClick={onOpenCart}
                className="py-3 px-2 text-sm font-medium text-[#1F1F1E] border border-[#DFDFDB] hover:bg-[#ECECE9] rounded-md transition-colors cursor-pointer"
              >
                檢視購物車
              </button>
            </div>
          </div>

          {/* Description & Cooking Tip */}
          <div className="space-y-4 pt-5 border-t border-[#DFDFDB] text-sm leading-relaxed text-[#5E5E5B]">
            <div>
              <h2 className="text-xs font-semibold text-[#1F1F1E] mb-1">商品說明</h2>
              <p>{product.description}</p>
            </div>
            <div>
              <h2 className="text-xs font-semibold text-[#1F1F1E] mb-1">料理與解凍建議（示範）</h2>
              <p>{product.cookingTip}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
