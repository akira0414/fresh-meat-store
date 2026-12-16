import type { Order } from '../types/store';
import { formatInvoiceType, formatInvoiceStatus } from '../lib/formatters';
import { IS_PAGES } from '../lib/urls';

export function AdminInvoices({ invoices, invoiceFilter, setInvoiceFilter, handleInvoiceAction }: {
  invoices: Order[];
  invoiceFilter: 'ALL' | 'ISSUES';
  setInvoiceFilter: (filter: 'ALL' | 'ISSUES') => void;
  handleInvoiceAction: (id: string, action: 'RETRY_ISSUE' | 'VOID' | 'ALLOWANCE' | 'MARK_MANUAL') => void;
}) {
  return (
    <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1F1F1E]">
            電子發票狀態查詢與異常重試（模擬介面）
          </h2>
          <p className="text-xs text-[#5E5E5B]">
            發票開立失敗可在此查詢失敗原因並執行重試，或進行作廢、折讓、人工處理。
          </p>
        </div>
        <div className="flex gap-1 p-1 bg-[#ECECE9] rounded border border-[#DFDFDB] text-xs">
          <button
            type="button"
            onClick={() => setInvoiceFilter('ALL')}
            className={`px-3 py-1 rounded cursor-pointer ${
              invoiceFilter === 'ALL' ? 'bg-white font-medium' : 'text-[#5E5E5B]'
            }`}
          >
            全部發票
          </button>
          <button
            type="button"
            onClick={() => setInvoiceFilter('ISSUES')}
            className={`px-3 py-1 rounded cursor-pointer ${
              invoiceFilter === 'ISSUES'
                ? 'bg-[#991B1B] text-white font-medium'
                : 'text-[#5E5E5B]'
            }`}
          >
            僅看異常
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {!invoices.length && <p className="text-sm">沒有符合條件的發票。</p>}
        {invoices.map((o) => (
            <div
              key={o.id}
              className="p-4 border border-[#DFDFDB] rounded flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="font-mono font-bold text-[#1F1F1E]">
                  {o.orderNumber} · {formatInvoiceStatus(o.invoice.status).label}
                </div>
                <div className="text-[#5E5E5B]">
                  類型：{formatInvoiceType(o.invoice.type)}
                  {o.invoice.carrierCode ? `（${o.invoice.carrierCode}）` : ''}
                  {o.invoice.companyTaxId
                    ? `（統編 ${o.invoice.companyTaxId} / ${o.invoice.companyTitle}）`
                    : ''}
                </div>
                {o.invoice.invoiceNumber && (
                  <div className="text-[#8C2D2D] font-mono">
                    字軌號碼：{o.invoice.invoiceNumber}
                  </div>
                )}
                {o.invoice.failureReason && (
                  <div className="text-[#991B1B] font-medium">{o.invoice.failureReason}</div>
                )}
                {o.invoice.manualNote && (
                  <div className="text-[#5E5E5B]">備註：{o.invoice.manualNote}</div>
                )}
              </div>

              {!IS_PAGES && <div className="flex flex-wrap gap-2 shrink-0">
                {(o.invoice.status === 'ISSUE_FAILED' ||
                  (o.invoice.status === 'NOT_ISSUED' && o.paymentStatus === 'PAID')) && (
                  <button
                    type="button"
                    onClick={() => handleInvoiceAction(o.id, 'RETRY_ISSUE')}
                    className="px-3 py-1.5 bg-[#8C2D2D] text-white rounded cursor-pointer"
                  >
                    重試開立發票
                  </button>
                )}
                {o.invoice.status === 'ISSUED' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleInvoiceAction(o.id, 'VOID')}
                      className="px-3 py-1.5 border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
                    >
                      作廢
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInvoiceAction(o.id, 'ALLOWANCE')}
                      className="px-3 py-1.5 border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
                    >
                      折讓
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleInvoiceAction(o.id, 'MARK_MANUAL')}
                  className="px-3 py-1.5 border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
                >
                  轉人工處理
                </button>
              </div>}
            </div>
          ))}
      </div>
    </div>
  );
}
