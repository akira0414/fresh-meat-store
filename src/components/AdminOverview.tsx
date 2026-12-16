import { Boxes, ChevronRight, CreditCard, PackageX, Receipt, Truck } from 'lucide-react';
import type { Order, Product } from '../types/store';
import { formatPaymentStatus, formatShipmentStatus, formatTwd } from '../lib/formatters';

export const pendingShipment = (o: Order) =>
  ['PAID','PARTIALLY_REFUNDED'].includes(o.paymentStatus) &&
  ['PREPARING','UNFULFILLED'].includes(o.shipment.status);
export const invoiceIssue = (o: Order) => ['ISSUE_FAILED','MANUAL_REQUIRED'].includes(o.invoice.status);
export const stockGroup = (p: Product) => !p.active ? 'inactive' : p.stock <= 0 ? 'empty' : p.stock <= 5 ? 'low' : 'normal';

export type Task = 'dispatch' | 'empty' | 'low' | 'invoice' | 'conflict';

export function AdminOverview({ products, orders, openTask, openOrders }: {
  products: Product[];
  orders: Order[];
  openTask: (task: Task) => void;
  openOrders: (order?: Order) => void;
}) {
  const tasks = [
    { id: 'dispatch', title: '待出貨', icon: Truck, count: orders.filter(pendingShipment).length, hint: '已付款或部分退款，等待出貨' },
    { id: 'empty', title: '已售完', icon: PackageX, count: products.filter(p => stockGroup(p) === 'empty').length, hint: '上架商品已無庫存，請確認補貨' },
    { id: 'invoice', title: '發票異常', icon: Receipt, count: orders.filter(invoiceIssue).length, hint: '查看開立失敗原因或人工處理備註' },
    { id: 'low', title: '低庫存', icon: Boxes, count: products.filter(p => stockGroup(p) === 'low').length, hint: '上架商品僅剩 1 至 5 包' },
    { id: 'conflict', title: '付款異常', icon: CreditCard, count: orders.filter(o => o.paymentStatus === 'DELAYED_CONFLICT').length, hint: '核對延遲入帳的訂單' },
  ] as const;
  const pending = tasks.filter(t => t.count);
  return <>
    <div className="grid grid-cols-3 gap-2 sm:gap-4">
      {tasks.slice(0,3).map(({id,title,count,icon:Icon}) =>
        <button key={id} onClick={() => openTask(id)} className="rounded-xl border border-border-hairline bg-white p-3 sm:p-5 text-left hover:border-brand-meat">
          <span className="flex flex-wrap gap-2 items-center text-sm text-ink-muted"><Icon size={17} className="text-brand-meat"/>{title}</span>
          <strong className="text-3xl tabular-nums inline-block mt-2">{count}</strong>
          <span className="ml-1 text-xs text-ink-muted">{id === 'empty' ? '項' : '筆'}</span>
        </button>)}
    </div>
    <section className="rounded-xl bg-white border border-border-hairline p-4 sm:p-6">
      <h2 className="text-lg font-bold mb-3">優先處理</h2>
      {!pending.length && <p className="text-sm text-ink-muted">目前沒有待處理事項。</p>}
      {pending.map(({id,title,count,hint,icon:Icon}) =>
        <button key={id} onClick={() => openTask(id)} className="flex items-center gap-3 w-full text-left py-3 border-t border-stone-100 hover:bg-stone-50">
          <span className={id === 'low' || id === 'dispatch' ? 'text-amber-800 bg-amber-50 rounded-lg p-2' : 'text-brand-meat bg-brand-meat-soft rounded-lg p-2'}><Icon size={18}/></span>
          <span className="text-sm font-semibold">{title}<span className="block text-xs mt-1 font-normal text-ink-muted">{hint}</span></span>
          <strong className="ml-auto">{count}</strong><ChevronRight size={16}/>
        </button>)}
    </section>
    <section className="rounded-xl bg-white border border-border-hairline p-4 sm:p-6">
      <div className="flex justify-between mb-3">
        <h2 className="text-lg font-bold">近期訂單</h2>
        <button onClick={() => openOrders()} className="text-brand-meat text-sm">查看全部 →</button>
      </div>
      {!orders.length && <p className="text-sm text-ink-muted">目前沒有訂單。</p>}
      {orders.slice(0,5).map(o =>
        <button key={o.id} onClick={() => openOrders(o)} className="grid grid-cols-2 sm:grid-cols-[2fr_1fr_1fr_1fr] gap-2 w-full py-3 border-t border-stone-100 hover:bg-stone-50 text-left items-center text-xs">
          <span className="font-mono break-all">{o.orderNumber}</span>
          <strong className="text-right sm:text-left">{formatTwd(o.totalTwd)}</strong>
          <span>{formatPaymentStatus(o.paymentStatus).label}</span>
          <span className="text-right text-brand-meat">{formatShipmentStatus(o.shipment.status).label} →</span>
        </button>)}
    </section>
  </>;
}
