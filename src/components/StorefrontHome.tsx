import { INITIAL_CMS } from '../data/seedData';
import { useState } from 'react';
import { assetUrl, routeUrl } from '../lib/urls';
import { ArrowRight, ChevronDown, ChevronUp, Package, MapPin, Snowflake, Mail, Phone, ShieldAlert } from 'lucide-react';
import type {
  CmsContent,
  Product,
  ProductCategory,
  ShippingRule,
  TemperatureZone,
} from '../types/store';
import { formatTempLabel, formatTwd } from '../lib/formatters';
import { TemperatureBadge } from './BrandUI';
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

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('default');
  const keyword = query.trim().toLowerCase();
  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCategory === 'ALL' || p.categoryId === selectedCategory;
    const matchTemp = selectedTemp === 'ALL' || p.temperature === selectedTemp;
    return matchCat && matchTemp && [p.name, p.categoryName, p.origin, p.spec].some(value => value.toLowerCase().includes(keyword));
  });
  if (sort !== 'default') filteredProducts.sort((a,b) => (a.priceTwd - b.priceTwd) * (sort === 'asc' ? 1 : -1));

  return (
    <div>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#5E5E5B] mb-3">
                冷凍 −18°C　／　冷藏 0–4°C
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.2] text-[#1F1F1E] mb-5">
                {cms.heroTitle === INITIAL_CMS.heroTitle || cms.heroTitle === '固定規格原切肉品，專注每一餐的純粹風味' ? <>精選原切肉品<br/>為每一餐挑選好食材</> : cms.heroTitle}
              </h1>
              <p className="text-base leading-relaxed text-[#5E5E5B] mb-8">
                {cms.heroSubtitle === '【品牌介紹文案待補】嚴選冷凍與冷藏固定包裝肉品，新台幣透明定價、溫層獨立宅配。下方商品與價格皆為 15 項結構示範範本，未含任何虛構認證或消費者評價。' ? INITIAL_CMS.heroSubtitle : cms.heroSubtitle}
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
                  <span>立即選購</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>

              </div>
              <p className="text-xs text-[#5E5E5B]">
                冷凍與冷藏分開結帳，運費與免運門檻分別計算。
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
                情境示意圖
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Intro Strip */}
      <section className="border-y border-[#DFDFDB] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 grid grid-cols-3 divide-x divide-border-hairline">
          {([{Icon: Package,title:'固定規格',caption:'每包明碼標價'}, {Icon: MapPin,title:'產地資訊',caption:'選購前查看來源'}, {Icon: Snowflake,title:'分溫配送',caption:'冷凍、冷藏分開寄送'}]).map(({Icon, title, caption}) =>
            <div key={title} className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
              <Icon size={23} className="text-brand-meat"/>
              <div><strong className="text-sm">{title}</strong><p className="hidden sm:block text-xs text-ink-muted">{caption}</p></div>
            </div>)}
        </div>
        <details className="max-w-7xl mx-auto px-4 sm:px-8 pb-4 text-xs text-ink-muted">
          <summary className="cursor-pointer">{cms.brandIntroTitle.replace('（示範文案待補）','')}</summary>
          <p className="mt-2 leading-6">{cms.brandIntroBody}</p>
          <p>{cms.brandStatusNote}</p>
        </details>
      </section>

      {/* Product Catalog Section */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 mb-8 pb-6 border-b border-[#DFDFDB]">
          <div>
            <p className="text-xs text-[#5E5E5B] mb-1">
              依品項與配送溫層挑選
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1F1E]">
              精選肉品（{filteredProducts.length} 項）
            </h2>
          </div>

          <div className="flex flex-wrap gap-3">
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

        <div className="flex gap-2 mb-6">
          <input type="search" aria-label="搜尋商品" className="filter-field flex-1" placeholder="搜尋品名、產地或規格" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="價格排序" className="filter-field" value={sort} onChange={e => setSort(e.target.value)}>
            <option value="default">預設排序</option><option value="asc">價格低到高</option><option value="desc">價格高到低</option>
          </select>
        </div>
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#DFDFDB] rounded-lg">
            <p className="text-sm text-[#5E5E5B] mb-4">目前篩選條件下無符合商品。</p>
            <button
              type="button"
              onClick={() => {
                setQuery(''); setSelectedCategory('ALL');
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
                        <TemperatureBadge zone={product.temperature} />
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
                          {product.name.replace(/^【示範】/, '')}
                        </a>
                      </h3>

                      <p className="text-xs text-[#5E5E5B] mb-1">規格：{product.spec}</p>
                      <p className="text-xs text-[#5E5E5B]">產地：{product.origin}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#DFDFDB]/70 flex flex-wrap items-center justify-between gap-3">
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
                          ? '已售完'
                          : product.stock <= 5
                            ? `僅剩 ${product.stock} 包`
                            : '現貨'}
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

          <div className="responsive-table border border-[#DFDFDB] rounded-lg" tabIndex={0} role="region" aria-label="配送與運費">
            <table className="w-full min-w-[46rem] text-left border-collapse text-sm">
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
