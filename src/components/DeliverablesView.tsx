import { useState } from 'react';
import { ArrowLeft, CheckSquare, Download, Square } from 'lucide-react';
import {
  ACCEPTANCE_CHECKLIST,
  COST_COMPARISON,
  INTEGRATION_STATUS_LIST,
  PHOTOGRAPHY_CHECKLIST,
  PLATFORM_COMPARISON,
  UNCONFIRMED_HIGH_IMPACT_CONDITIONS,
} from '../data/seedData';
import type { Product } from '../types/store';
import { formatTempLabel, formatTwd } from '../lib/formatters';

interface DeliverablesViewProps {
  products: Product[];
  onBackToStore: () => void;
  onNavigate: (path: string) => void;
}

type SpecsTab = 'overview' | 'platforms' | 'template' | 'acceptance';

export function DeliverablesView({
  products,
  onBackToStore,
  onNavigate,
}: DeliverablesViewProps) {
  const [tab, setTab] = useState<SpecsTab>('overview');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownloadTemplateCsv = () => {
    const headers = [
      'SKU',
      '示範品名',
      '分類',
      '溫層',
      '固定包裝規格',
      '示範售價(TWD)',
      '產地(待補)',
      '保存方式(待補)',
      '實拍狀態',
      '獨立網址Slug',
    ];
    const escapeCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = products.map((p) => [
      p.sku,
      p.name,
      p.categoryName,
      formatTempLabel(p.temperature),
      p.spec,
      String(p.priceTwd),
      p.origin,
      p.storageMethod,
      p.photoStatus === 'DEMO_PHOTO' ? '示範圖（待實拍）' : '實拍待補',
      `/products/${p.slug}`,
    ]);
    const csv = `\uFEFF${[headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv; charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '15-meat-products-template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#DFDFDB]">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs text-[#5E5E5B] hover:text-[#1F1F1E] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回前台商店</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1F1E]">
            專案交付文件、平台選型評估與驗收清單
          </h1>
          <p className="text-xs text-[#5E5E5B] mt-1">
            明確區分已完成、模擬展示與待串接項目；未獲報價之項目均標註待確認，不計為零元。
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplateCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>下載 15 項商品資料範本 CSV</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#DFDFDB] pb-3 text-sm">
        {[
          { id: 'overview', label: '1. 交付盤點與未確認營運條件' },
          { id: 'platforms', label: '2. 平台比較與費用結構' },
          { id: 'template', label: '3. 15 項商品範本與攝影清單' },
          { id: 'acceptance', label: '4. 驗收清單與操作說明' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as SpecsTab)}
            className={`px-4 py-2 rounded-md font-medium cursor-pointer ${
              tab === item.id
                ? 'bg-[#8C2D2D] text-white'
                : 'text-[#5E5E5B] hover:text-[#1F1F1E] hover:bg-[#ECECE9]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview & Unresolved Conditions */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1F1E]">
              系統建置狀態盤點（已完成／模擬展示／待串接）
            </h2>
            <div className="overflow-x-auto border border-[#DFDFDB] rounded">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                    <th className="py-3 px-4">功能模組</th>
                    <th className="py-3 px-4">目前狀態</th>
                    <th className="py-3 px-4">實作說明</th>
                    <th className="py-3 px-4">正式上線替換方式</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFDFDB]">
                  {INTEGRATION_STATUS_LIST.map((row) => (
                    <tr key={row.module}>
                      <td className="py-3 px-4 font-semibold text-[#1F1F1E]">{row.module}</td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium">
                        {row.status === 'COMPLETED' && (
                          <span className="text-[#166534]">已完成（可操作）</span>
                        )}
                        {row.status === 'SIMULATED' && (
                          <span className="text-[#92400E]">模擬展示（非正式服務）</span>
                        )}
                        {row.status === 'PENDING' && (
                          <span className="text-[#991B1B]">待串接正式服務</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#5E5E5B]">{row.description}</td>
                      <td className="py-3 px-4 text-[#5E5E5B]">{row.replaceGuide}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1F1E]">
              未確認之高影響營運條件（上線前必須由品牌方確認）
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-[#1F1F1E]">
              {UNCONFIRMED_HIGH_IMPACT_CONDITIONS.map((cond, idx) => (
                <li key={idx} className="leading-relaxed">
                  {cond}
                </li>
              ))}
            </ol>
            <p className="text-xs text-[#5E5E5B] pt-2 border-t border-[#DFDFDB]">
              第一版規格範疇排除項：批發分級價格、定期訂閱購、多倉庫存調撥、會員點數、優惠券折扣碼、原生 App 及 ERP 系統整合。
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: Platform Comparison & Cost Breakdown */}
      {tab === 'platforms' && (
        <div className="space-y-8">
          <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1F1E]">
              技術選型與建置方案比較（SHOPLINE / CYBERBIZ / WooCommerce+客製 / 全客製）
            </h2>
            <p className="text-xs text-[#5E5E5B]">
              先確認本專案為空白起始（無既有電商資料庫），依 15 項固定規格商品展示、冷暖雙溫層分開下單、後台操作與長期移轉成本進行評估。
            </p>
            <div className="overflow-x-auto border border-[#DFDFDB] rounded">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                    <th className="py-3 px-3 w-40">評估面向</th>
                    <th className="py-3 px-3">SHOPLINE</th>
                    <th className="py-3 px-3">CYBERBIZ</th>
                    <th className="py-3 px-3">WooCommerce + 客製</th>
                    <th className="py-3 px-3">全客製（本原型架構）</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFDFDB]">
                  {PLATFORM_COMPARISON.map((row) => (
                    <tr key={row.dimension}>
                      <td className="py-3 px-3 font-semibold text-[#1F1F1E] align-top">
                        {row.dimension}
                      </td>
                      <td className="py-3 px-3 text-[#5E5E5B] align-top">{row.shopline}</td>
                      <td className="py-3 px-3 text-[#5E5E5B] align-top">{row.cyberbiz}</td>
                      <td className="py-3 px-3 text-[#5E5E5B] align-top">{row.wooCustom}</td>
                      <td className="py-3 px-3 text-[#1F1F1E] align-top">{row.fullCustom}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1F1E]">
              第一年、後續年度與交易量相關費用結構（未報價項目不計為 NT$ 0）
            </h2>
            <div className="overflow-x-auto border border-[#DFDFDB] rounded">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                    <th className="py-3 px-3">方案</th>
                    <th className="py-3 px-3">第一年費用項目</th>
                    <th className="py-3 px-3">後續年度費用項目</th>
                    <th className="py-3 px-3">交易量相關費用</th>
                    <th className="py-3 px-3">選型建議</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFDFDB]">
                  {COST_COMPARISON.map((row) => (
                    <tr key={row.platform}>
                      <td className="py-3 px-3 font-semibold text-[#1F1F1E] align-top whitespace-nowrap">
                        {row.platform}
                      </td>
                      <td className="py-3 px-3 text-[#5E5E5B] align-top">{row.year1Cost}</td>
                      <td className="py-3 px-3 text-[#5E5E5B] align-top">{row.year2PlusCost}</td>
                      <td className="py-3 px-3 text-[#5E5E5B] align-top">{row.transactionFee}</td>
                      <td className="py-3 px-3 text-[#1F1F1E] align-top">
                        {row.recommendationNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: 15 Product Template & Photography Checklist */}
      {tab === 'template' && (
        <div className="space-y-8">
          <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1F1E]">
              15 項肉品資料範本總表（皆標示示範資料與待補欄位）
            </h2>
            <div className="overflow-x-auto border border-[#DFDFDB] rounded">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3">示範品名</th>
                    <th className="py-2.5 px-3">溫層</th>
                    <th className="py-2.5 px-3">固定包裝規格</th>
                    <th className="py-2.5 px-3 text-right">示範售價</th>
                    <th className="py-2.5 px-3">產地／保存（待補）</th>
                    <th className="py-2.5 px-3">網址</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFDFDB]">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3 font-mono">{p.sku}</td>
                      <td className="py-2.5 px-3 font-medium text-[#1F1F1E]">{p.name}</td>
                      <td className="py-2.5 px-3">{formatTempLabel(p.temperature)}</td>
                      <td className="py-2.5 px-3 text-[#5E5E5B]">{p.spec}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatTwd(p.priceTwd)}
                      </td>
                      <td className="py-2.5 px-3 text-[#5E5E5B]">
                        <div>{p.origin}</div>
                        <div className="text-[11px]">{p.storageMethod}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/products/${p.slug}`)}
                          className="text-[#8C2D2D] hover:underline font-mono cursor-pointer"
                        >
                          開啟
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1F1E]">商業攝影與視覺素材準備清單</h2>
            <div className="overflow-x-auto border border-[#DFDFDB] rounded">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                    <th className="py-3 px-3">項目編號</th>
                    <th className="py-3 px-3">拍攝標的</th>
                    <th className="py-3 px-3">必拍張數與構圖</th>
                    <th className="py-3 px-3">光線與角度規範</th>
                    <th className="py-3 px-3">目前進度</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFDFDB]">
                  {PHOTOGRAPHY_CHECKLIST.map((item) => (
                    <tr key={item.sku}>
                      <td className="py-3 px-3 font-mono">{item.sku}</td>
                      <td className="py-3 px-3 font-medium">{item.productName}</td>
                      <td className="py-3 px-3 text-[#5E5E5B]">{item.requiredShots}</td>
                      <td className="py-3 px-3 text-[#5E5E5B]">
                        {item.angleAndLighting} · {item.propAndStyling}
                      </td>
                      <td className="py-3 px-3 text-[#1F1F1E]">{item.currentStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Acceptance Checklist & Operation Manual */}
      {tab === 'acceptance' && (
        <div className="space-y-8">
          <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1F1F1E]">互動式功能驗收清單（10 項關鍵情境）</h2>
              <span className="text-xs text-[#5E5E5B] tabular-nums">
                已完成勾選：{Object.values(checkedIds).filter(Boolean).length} /{' '}
                {ACCEPTANCE_CHECKLIST.length}
              </span>
            </div>
            <div className="divide-y divide-[#DFDFDB] border border-[#DFDFDB] rounded">
              {ACCEPTANCE_CHECKLIST.map((item) => {
                const checked = Boolean(checkedIds[item.id]);
                return (
                  <div key={item.id} className="p-4 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCheck(item.id)}
                      aria-label={`標記 ${item.scenario}`}
                      className="mt-0.5 text-[#8C2D2D] cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="w-5 h-5" />
                      ) : (
                        <Square className="w-5 h-5 text-[#5E5E5B]" />
                      )}
                    </button>
                    <div className="text-xs space-y-1">
                      <div className="font-semibold text-[#1F1F1E] text-sm">
                        [{item.category}] {item.scenario}
                      </div>
                      <p className="text-[#5E5E5B]">驗證方式：{item.howToVerify}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4 text-sm text-[#5E5E5B] leading-relaxed">
            <h2 className="text-lg font-bold text-[#1F1F1E]">店家日常操作說明（精簡手冊）</h2>
            <ol className="list-decimal list-inside space-y-2">
              <li>
                <strong className="text-[#1F1F1E]">上架與更新商品價格：</strong>
                進入「管理後台 → 商品、價格與 SEO」點選編輯，修改品名、規格、NT$ 售價或圖片後儲存；過去已成交的訂單會保留當時價格快照不受影響。
              </li>
              <li>
                <strong className="text-[#1F1F1E]">盤點與調整庫存：</strong>
                於「庫存調整與帳本」選擇商品並填寫增減數量與備註，系統會同步寫入不可刪除的異動紀錄。
              </li>
              <li>
                <strong className="text-[#1F1F1E]">處理訂單、出貨與發票異常：</strong>
                當新訂單顯示「已核實付款」後，至「訂單、退款與出貨」填入物流商與追蹤編號並改為「已交寄宅配」；若電子發票顯示「開立失敗待重試」，請至「電子發票與異常」頁籤查詢失敗原因並按「重試開立發票」。
              </li>
              <li>
                <strong className="text-[#1F1F1E]">辦理退款與發票作廢／折讓：</strong>
                於訂單管理選擇全額或部分退款，並同步指定「作廢發票」或「開立折讓單」，必要時勾選回補庫存。
              </li>
              <li>
                <strong className="text-[#1F1F1E]">修改首頁文案、配送費率與匯出對帳：</strong>
                可分別於「首頁、FAQ 與政策」及「配送與溫層運費」即時調整內容，月底於「權限、紀錄與匯出」下載 UTF-8 BOM CSV 供會計對帳。
              </li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
