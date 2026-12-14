import { useState } from 'react';
import { assetUrl, routeUrl } from '../lib/urls';
import { ArrowRight, ChevronDown, ChevronUp, Info, Mail, Phone, ShieldAlert } from 'lucide-react';
import type {
  CmsContent,
  Product,
  ProductCategory,
  ShippingRule,
  TemperatureZone,
} from '../types/store';
import { formatTempLabel, formatTwd } from '../lib/formatters';
import { SmartProductImage } from './CutIllustration';

interface StorefrontHomeProps {
  cms: CmsContent;
  categories: ProductCategory[];
  products: Product[];
  shippingRules: ShippingRule[];
  onNavigate: (path: string) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onOpenPolicy: (policyKey: 'shopping' | 'privacy' | 'afterSales') => void;
}

export function StorefrontHome({
  cms,
  categories,
  products,
  shippingRules,
  onNavigate,
  onAddToCart,
  onOpenPolicy,
}: StorefrontHomeProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedTemp, setSelectedTemp] = useState<'ALL' | TemperatureZone>('ALL');
  const [openFaqId, setOpenFaqId] = useState<string | null>(cms.faqs[0]?.id ?? null);
  const [heroImgBroken, setHeroImgBroken] = useState(false);

  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCategory === 'ALL' || p.categoryId === selectedCategory;
    const matchTemp = selectedTemp === 'ALL' || p.temperature === selectedTemp;
    return matchCat && matchTemp;
  });

  return (
    <div>
      {/* Honest Demo & Pending Info Strip */}
      <div className="bg-[#ECECE9] border-b border-[#DFDFDB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5E5E5B]">
          <div className="flex items-start sm:items-center gap-2">
            <Info className="w-4 h-4 text-[#8C2D2D] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>{cms.brandStatusNote}</span>
          </div>
          <a
            href={routeUrl('/specs')}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/specs');
            }}
            className="text-[#8C2D2D] font-medium hover:underline whitespace-nowrap shrink-0"
          >
            檢視平台比較、15項商品範本與驗收清單 →
          </a>
        </div>
      </div>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-18">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#5E5E5B] mb-3">
                台灣一般消費者專區 · 新台幣固定包裝定價 · 冷凍／冷藏分溫層配送
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.2] text-[#1F1F1E] mb-5">
                {cms.heroTitle}
              </h1>
              <p className="text-base leading-relaxed text-[#5E5E5B] mb-8">
                {cms.heroSubtitle}
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#catalog"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#8C2D2D] hover:bg-[#6E2020] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>瀏覽 {products.length} 項示範商品</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('/specs')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#1F1F1E] bg-white border border-[#DFDFDB] hover:bg-[#ECECE9] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  專案選型與交付文件
                </button>
              </div>
              <p className="text-xs text-[#5E5E5B]">
                註：本頁僅含結構示範商品，不含未經查證之認證標章或虛構消費者評價。
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative w-full h-full min-h-[280px] sm:min-h-[360px] rounded-lg overflow-hidden border border-[#DFDFDB] bg-[#ECECE9]">
              {!heroImgBroken && cms.heroImageUrl ? (
                <img
                  src={assetUrl(cms.heroImageUrl)}
                  alt={cms.heroImageAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgBroken(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-sm text-[#5E5E5B]">
                  品牌主視覺圖片待補
                </div>
              )}
              <div className="absolute bottom-3 left-3 bg-[#F6F6F5]/92 px-3 py-1.5 text-xs text-[#1F1F1E] rounded border border-[#DFDFDB]">
                示範主視覺 · 正式品牌形象照待補
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Intro Strip */}
      <section className="border-y border-[#DFDFDB] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-4">
            <h2 className="font-display text-xl font-bold text-[#1F1F1E]">
              {cms.brandIntroTitle}
            </h2>
          </div>
          <div className="md:col-span-8 text-sm sm:text-base leading-relaxed text-[#5E5E5B]">
            {cms.brandIntroBody}
          </div>
        </div>
      </section>

      {/* Product Catalog Section */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-6 border-b border-[#DFDFDB]">
          <div>
            <p className="text-xs text-[#5E5E5B] mb-1">
              固定規格 · 固定新台幣售價 · 獨立分享網址
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1F1E]">
              全系列肉品目錄（{filteredProducts.length} 項）
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Category Filter */}
            <div
              role="group"
              aria-label="商品分類篩選"
              className="flex flex-wrap items-center gap-1 p-1 bg-[#ECECE9] rounded-md border border-[#DFDFDB]"
            >
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === 'ALL'
                    ? 'bg-white text-[#1F1F1E] shadow-xs'
                    : 'text-[#5E5E5B] hover:text-[#1F1F1E]'
                }`}
              >
                全部品項
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-white text-[#1F1F1E] shadow-xs'
                      : 'text-[#5E5E5B] hover:text-[#1F1F1E]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Temperature Filter */}
            <div
              role="group"
              aria-label="配送溫層篩選"
              className="flex items-center gap-1 p-1 bg-[#ECECE9] rounded-md border border-[#DFDFDB]"
            >
              {[
                { key: 'ALL', label: '全溫層' },
                { key: 'FROZEN', label: '冷凍 -18°C' },
                { key: 'CHILLED', label: '冷藏 0–4°C' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedTemp(opt.key as 'ALL' | TemperatureZone)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    selectedTemp === opt.key
                      ? 'bg-[#8C2D2D] text-white'
                      : 'text-[#5E5E5B] hover:text-[#1F1F1E]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#DFDFDB] rounded-lg">
            <p className="text-sm text-[#5E5E5B] mb-4">目前篩選條件下無符合商品。</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedTemp('ALL');
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-[#8C2D2D] rounded-md cursor-pointer"
            >
              顯示全部商品
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-[#DFDFDB] rounded-lg overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    <a
                      href={routeUrl(`/products/${product.slug}`)}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/products/${product.slug}`);
                      }}
                      className="block"
                    >
                      <SmartProductImage product={product} />
                    </a>

                    <div className="p-5">
                      {/* Unboxed clean metadata with dot separators */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5E5E5B] mb-2">
                        <span>{product.categoryName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTempLabel(product.temperature)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{product.sku}</span>
                      </div>

                      <h3 className="text-base font-semibold text-[#1F1F1E] leading-snug mb-1.5">
                        <a
                          href={routeUrl(`/products/${product.slug}`)}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/products/${product.slug}`);
                          }}
                          className="hover:text-[#8C2D2D] transition-colors"
                        >
                          {product.name}
                        </a>
                      </h3>

                      <p className="text-xs text-[#5E5E5B] mb-1">規格：{product.spec}</p>
                      <p className="text-xs text-[#5E5E5B]">產地：{product.origin}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#DFDFDB]/70 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-lg font-bold text-[#1F1F1E] tabular-nums">
                        {formatTwd(product.priceTwd)}
                      </div>
                      <div
                        className={`text-xs ${
                          outOfStock
                            ? 'text-[#991B1B] font-medium'
                            : product.stock <= 5
                              ? 'text-[#92400E]'
                              : 'text-[#5E5E5B]'
                        }`}
                      >
                        {outOfStock
                          ? '暫無庫存（不可購買）'
                          : product.stock <= 5
                            ? `低庫存 · 僅剩 ${product.stock} 包`
                            : `供貨中 · 庫存 ${product.stock} 包`}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/products/${product.slug}`)}
                        className="px-3 py-2 text-xs font-medium text-[#1F1F1E] border border-[#DFDFDB] hover:bg-[#ECECE9] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        詳情
                      </button>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onAddToCart(product, 1)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          outOfStock
                            ? 'bg-[#DFDFDB] text-[#5E5E5B] cursor-not-allowed'
                            : 'bg-[#8C2D2D] hover:bg-[#6E2020] text-white cursor-pointer'
                        }`}
                      >
                        {outOfStock ? '缺貨中' : '加入購物車'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Delivery & Storage Info Section */}
      <section id="delivery-info" className="border-t border-[#DFDFDB] bg-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <p className="text-xs text-[#5E5E5B] mb-1">溫層獨立配送 · 待確認物流費率表</p>
            <h2 className="font-display text-2xl font-bold text-[#1F1F1E] mb-3">
              低溫配送方式與運費規則說明
            </h2>
            <p className="text-sm leading-relaxed text-[#5E5E5B]">{cms.deliverySummary}</p>
          </div>

          <div className="overflow-x-auto border border-[#DFDFDB] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-xs text-[#5E5E5B]">
                  <th className="py-3 px-4 font-medium">配送區域</th>
                  <th className="py-3 px-4 font-medium">溫層</th>
                  <th className="py-3 px-4 font-medium">物流說明（待確認）</th>
                  <th className="py-3 px-4 font-medium text-right">基本運費</th>
                  <th className="py-3 px-4 font-medium text-right">免運門檻</th>
                  <th className="py-3 px-4 font-medium text-right">偏遠附加費</th>
                  <th className="py-3 px-4 font-medium">狀態</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFDFDB]">
                {shippingRules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-[#F6F6F5]">
                    <td className="py-3 px-4 font-medium text-[#1F1F1E]">{rule.regionLabel}</td>
                    <td className="py-3 px-4 text-[#5E5E5B]">{formatTempLabel(rule.temperature)}</td>
                    <td className="py-3 px-4 text-xs text-[#5E5E5B]">{rule.carrierLabel}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#1F1F1E]">
                      {formatTwd(rule.baseFeeTwd)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#1F1F1E]">
                      {rule.freeThresholdTwd !== null ? `滿 ${formatTwd(rule.freeThresholdTwd)}` : '無免運'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#1F1F1E]">
                      {rule.remoteSurchargeTwd > 0 ? `+${formatTwd(rule.remoteSurchargeTwd)}` : 'NT$ 0'}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {rule.enabled ? (
                        <span className="text-[#166534] font-medium">可選用（示範費率）</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#991B1B] font-medium">
                          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                          未開通（阻斷付款）
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ & Customer Service Section */}
      <section id="faq" className="border-t border-[#DFDFDB] bg-[#F6F6F5] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[#1F1F1E] mb-6">
              常見問題（FAQ）
            </h2>
            <div className="divide-y divide-[#DFDFDB] border-y border-[#DFDFDB] bg-white rounded-lg px-5">
              {cms.faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full flex items-center justify-between gap-4 text-left font-medium text-[#1F1F1E] text-sm sm:text-base cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 shrink-0 text-[#5E5E5B]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0 text-[#5E5E5B]" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm leading-relaxed text-[#5E5E5B]">{faq.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-[#DFDFDB] rounded-lg p-6">
              <h2 className="font-display text-xl font-bold text-[#1F1F1E] mb-2">
                客服聯絡資訊（待補正式窗口）
              </h2>
              <p className="text-xs text-[#5E5E5B] mb-5">
                服務時間：{cms.customerServiceHours}
              </p>

              <dl className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#8C2D2D] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-[#5E5E5B]">客服信箱</dt>
                    <dd className="text-[#1F1F1E] font-medium">{cms.customerServiceEmail}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#8C2D2D] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-[#5E5E5B]">聯絡電話</dt>
                    <dd className="text-[#1F1F1E] font-medium">{cms.customerServicePhone}</dd>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#DFDFDB]">
                  <dt className="text-xs text-[#5E5E5B]">LINE 官方帳號</dt>
                  <dd className="text-[#1F1F1E] font-medium mt-0.5">{cms.customerServiceLine}</dd>
                </div>
              </dl>

              <div className="mt-6 pt-5 border-t border-[#DFDFDB]">
                <p className="text-xs text-[#5E5E5B] mb-3">網站條款與政策（可於後台編修）</p>
                <div className="flex flex-wrap gap-3 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('shopping')}
                    className="text-[#8C2D2D] hover:underline cursor-pointer"
                  >
                    購物須知
                  </button>
                  <span className="text-[#DFDFDB]">/</span>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('privacy')}
                    className="text-[#8C2D2D] hover:underline cursor-pointer"
                  >
                    隱私權政策
                  </button>
                  <span className="text-[#DFDFDB]">/</span>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('afterSales')}
                    className="text-[#8C2D2D] hover:underline cursor-pointer"
                  >
                    售後與退換貨政策
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
