import { useState } from 'react';
import { ChevronRight, Mail } from 'lucide-react';
import { emailTemplates } from '../data/emailTemplates';

const sampleFields: Record<string, string> = {
  驗證網址: 'https://shop.example/verify/demo',
  有效分鐘數: '30',
  重設網址: 'https://shop.example/reset/demo',
  訂單編號: 'FMS-20261214-001',
  商品明細: '冷凍牛小排 300 g × 2  ·  NT$ 780\n冷凍雞胸肉 400 g × 1  ·  NT$ 220',
  商品小計: '1,000',
  運費: '160',
  應付總額: '1,160',
  配送溫層: '冷凍',
  訂單網址: 'https://shop.example/orders/FMS-20261214-001',
  實付金額: '1,160',
  付款時間: '2026/12/14 10:30',
  物流業者: '示範宅配',
  物流單號: 'DEMO-482601',
  預計送達日期: '2026/12/17',
  物流查詢網址: 'https://delivery.example/track/DEMO-482601',
  取消原因: '付款逾時',
  退款方式: '原付款管道',
  全額或部分退款: '部分退款',
  本次退款金額: '220',
  退款處理日期: '2026/12/18',
  發票號碼: 'AB-00000001',
  發票開立日期: '2026/12/14',
  發票金額: '1,160',
  發票查詢網址: 'https://shop.example/invoices/AB-00000001',
  客服網址: 'https://shop.example/support',
};

export function EmailTemplatesView({ brandName }: { brandName: string }) {
  const [template, setTemplate] = useState<(typeof emailTemplates)[number]>(emailTemplates[0]);
  const [showFields, setShowFields] = useState(false);

  function renderText(text: string) {
    if (showFields) return text;
    return text.replace(/\{\{([^{}]+)\}\}/g, (_, field: string) => {
      return field === '商店名稱' ? brandName : sampleFields[field] ?? `{{${field}}}`;
    });
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14" aria-labelledby="email-templates-title">
      <h1 id="email-templates-title" className="font-display text-3xl font-bold text-[#1F1F1E]">
        電商郵件範本
      </h1>
      <p className="mt-2 text-sm leading-6 text-[#5E5E5B]">選擇郵件類型，查看示範內容與寄送時機。此頁只供預覽。</p>

      <div className="mt-7 grid items-start gap-5 md:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="rounded-xl border border-[#DFDFDB] bg-white p-3">
          <h2 className="px-3 pb-2 pt-1 text-sm font-semibold text-[#1F1F1E]">郵件類型</h2>
          <ul className="grid grid-cols-2 gap-1 md:grid-cols-1">
            {emailTemplates.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={template.id === item.id}
                  onClick={() => setTemplate(item)}
                  className="flex w-full cursor-pointer items-center justify-between gap-1 rounded-md px-3 py-2.5 text-left text-sm font-medium text-[#5E5E5B] hover:bg-[#F6F4F1] focus-visible:outline-2 focus-visible:outline-[#8C2D2D] aria-pressed:bg-[#F7EAEA] aria-pressed:text-[#8C2D2D]"
                >
                  {item.name}
                  {template.id === item.id && <ChevronRight size={15} className="shrink-0" aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 overflow-hidden rounded-xl border border-[#DFDFDB] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFDFDB] bg-[#F6F4F1] px-5 py-4 sm:px-7">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1F1F1E]">
              <Mail size={17} className="text-[#8C2D2D]" aria-hidden="true" />
              郵件預覽
            </h2>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#1F1F1E]">
              <input
                type="checkbox"
                checked={showFields}
                onChange={(event) => setShowFields(event.target.checked)}
                className="size-4 accent-[#8C2D2D]"
              />
              顯示範本欄位
            </label>
          </div>
          <article className="break-words px-5 py-6 sm:px-7" aria-label={template.name}>
            <dl className="space-y-2 border-b border-[#DFDFDB] pb-5 text-sm">
              <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2">
                <dt className="text-[#5E5E5B]">主旨</dt>
                <dd className="font-semibold text-[#1F1F1E]" aria-live="polite">{renderText(template.subject)}</dd>
              </div>
              <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2">
                <dt className="text-[#5E5E5B]">寄送時機</dt>
                <dd>{template.trigger}</dd>
              </div>
            </dl>
            <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-[#1F1F1E]">{renderText(template.body)}</p>
            <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-[#5E5E5B]">
              {renderText('{{商店名稱}} 客服團隊\n客服網址：{{客服網址}}')}
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
