import { AdminSystem } from './AdminSystem';
import { AdminContent } from './AdminContent';
import { AdminShipping } from './AdminShipping';
import { AdminMembers } from './AdminMembers';
import { AdminInvoices } from './AdminInvoices';
import { useEffect, useState } from 'react';
import { AdminOverview, invoiceIssue, pendingShipment, stockGroup, type Task } from './AdminOverview';
import { TemperatureBadge } from './BrandUI';
import { LayoutDashboard, Menu } from 'lucide-react';
import { IS_PAGES } from '../lib/urls';
import {
  Boxes,
  FileText,
  LayoutGrid,
  PackageCheck,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import type {
  AuditLogEntry,
  CmsContent,
  InventoryLedgerEntry,
  MemberUser,
  Order,
  Product,
  ProductCategory,
  ShippingRule,
  UserRole,
} from '../types/store';
import { apiRequest } from '../lib/api';
import { ImageUploadField } from './ImageUploadField';
import { assetUrl } from '../lib/urls';
import {
  formatDateTime,
  formatInvoiceStatus,
  formatPaymentStatus,
  formatRoleLabel,
  formatShipmentStatus,
  formatTempLabel,
  formatTwd,
} from '../lib/formatters';

interface AdminConsoleViewProps {
  user: MemberUser | null;
  onAuthSuccess: (token: string, user: MemberUser) => void;
  onStoreChanged: () => Promise<void>;
}

interface AdminOverviewData {
  categories: ProductCategory[];
  products: Product[];
  shippingRules: ShippingRule[];
  cms: CmsContent;
  orders: Order[];
  inventoryLedger: InventoryLedgerEntry[];
  auditLogs: AuditLogEntry[];
  members: MemberUser[];
}

type AdminSection =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'invoices'
  | 'members'
  | 'cms'
  | 'shipping'
  | 'system';

export function AdminConsoleView({
  user,
  onAuthSuccess,
  onStoreChanged,
}: AdminConsoleViewProps) {
  const isAdmin =
    user && (user.role === 'STORE_OWNER' || user.role === 'OPERATIONS' || user.role === 'CS_STAFF');

  const [section, setSection] = useState<AdminSection>('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [availability, setAvailability] = useState('');
  const [payment, setPayment] = useState('');
  const [shipment, setShipment] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const canEditCatalog = !IS_PAGES && user?.role !== 'CS_STAFF';
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Login gate state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Product edit modal/inline state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newProdOpen, setNewProdOpen] = useState(false);
  const [newProd, setNewProd] = useState({
    name: '',
    sku: '',
    categoryId: 'beef',
    temperature: 'FROZEN',
    spec: '300g ±10% / 真空包',
    priceTwd: 450,
    stock: 10,
    origin: '待確認產地',
    storageMethod: '冷凍 -18°C 以下保存（待補）',
  });

  // Inventory adjustment state
  const [invProdId, setInvProdId] = useState('');
  const [invDelta, setInvDelta] = useState(5);
  const [invNote, setInvNote] = useState('進貨補庫存');

  // Order refund/shipment drawer state
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [refundType, setRefundType] = useState<'FULL' | 'PARTIAL' | 'CANCEL_UNPAID'>('PARTIAL');
  const [refundAmount, setRefundAmount] = useState(100);
  const [refundReason, setRefundReason] = useState('商品局部退費 / 協商折讓');
  const [restoreStock, setRestoreStock] = useState(false);
  const [refundInvoiceAction, setRefundInvoiceAction] = useState<'VOID' | 'ALLOWANCE' | 'MANUAL' | 'NONE'>('ALLOWANCE');
  const [shipCarrier, setShipCarrier] = useState('');
  const [shipTracking, setShipTracking] = useState('');
  const [shipStatus, setShipStatus] = useState<Order['shipment']['status']>('SHIPPED');

  // Invoice filter
  const [invoiceFilter, setInvoiceFilter] = useState<'ALL' | 'ISSUES'>('ALL');

  // CMS Draft
  const [cmsDraft, setCmsDraft] = useState<CmsContent | null>(null);
  const [rulesDraft, setRulesDraft] = useState<ShippingRule[]>([]);

  const loadAdminOverview = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiRequest<AdminOverviewData>('/api/admin/overview');
      setData(res);
      setCmsDraft(res.cms);
      setRulesDraft(res.shippingRules);
      if (!invProdId && res.products.length > 0) {
        setInvProdId(res.products[0].id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '無法讀取後台資料');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminOverview();
    }
  }, [isAdmin]);

  const handleDemoAdminLogin = async (accountType: 'STORE_OWNER' | 'OPERATIONS') => {
    setErrorMsg('');
    try {
      const res = await apiRequest<{ token: string; user: MemberUser }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ accountType }),
      });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '登入失敗');
    }
  };

  const handleStandardAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await apiRequest<{ token: string; user: MemberUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '登入失敗');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest(`/api/admin/products/${editingProduct.id}`, {
        method: 'PUT',
        body: JSON.stringify(editingProduct),
      });
      setEditingProduct(null);
      setFeedback('商品與 SEO 設定已更新（已成立之歷史訂單快照維持原成交價）。');
      await loadAdminOverview();
      await onStoreChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '更新失敗');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(newProd),
      });
      setNewProdOpen(false);
      setFeedback('已新增商品項目。');
      await loadAdminOverview();
      await onStoreChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '新增失敗');
    }
  };

  const handleAdjustInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest('/api/admin/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({
          productId: invProdId,
          delta: Number(invDelta),
          note: invNote,
        }),
      });
      setFeedback('庫存調整完成並已寫入異動紀錄。');
      await loadAdminOverview();
      await onStoreChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '庫存調整失敗');
    }
  };

  const handleOrderRefund = async (orderId: string) => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest(`/api/admin/orders/${orderId}/refund`, {
        method: 'POST',
        body: JSON.stringify({
          refundType,
          amountTwd: Number(refundAmount),
          reason: refundReason,
          restoreStock,
          invoiceAction: refundInvoiceAction,
        }),
      });
      setFeedback('訂單取消／退款與發票連動處置已完成。');
      await loadAdminOverview();
      await onStoreChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '退款處理失敗');
    }
  };

  const handleShipmentUpdate = async (orderId: string) => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest(`/api/admin/orders/${orderId}/shipment`, {
        method: 'PUT',
        body: JSON.stringify({
          status: shipStatus,
          carrier: shipCarrier,
          trackingNumber: shipTracking,
        }),
      });
      setFeedback('出貨狀態與物流追蹤編號已更新，會員端同步可見。');
      await loadAdminOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '出貨更新失敗');
    }
  };

  const handleInvoiceAction = async (
    orderId: string,
    action: 'RETRY_ISSUE' | 'VOID' | 'ALLOWANCE' | 'MARK_MANUAL'
  ) => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest(`/api/admin/invoices/${orderId}/action`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      setFeedback(`電子發票操作（${action}）已執行完成。`);
      await loadAdminOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '發票處理失敗');
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmsDraft) return;
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest('/api/admin/cms', {
        method: 'PUT',
        body: JSON.stringify(cmsDraft),
      });
      setFeedback('首頁文案、FAQ、客服與政策頁面已即時更新。');
      await loadAdminOverview();
      await onStoreChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'CMS 更新失敗');
    }
  };

  const handleSaveShippingRules = async () => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest('/api/admin/shipping-rules', {
        method: 'PUT',
        body: JSON.stringify({ rules: rulesDraft }),
      });
      setFeedback('配送區域與溫層運費規則已更新。');
      await loadAdminOverview();
      await onStoreChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '配送規則更新失敗');
    }
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest('/api/admin/roles', {
        method: 'PUT',
        body: JSON.stringify({ userId, role }),
      });
      setFeedback('管理角色權限已更新。');
      await loadAdminOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '權限更新失敗');
    }
  };

  const handleResetDemo = async () => {
    setFeedback('');
    setErrorMsg('');
    try {
      await apiRequest('/api/admin/reset-demo', { method: 'POST' });
      setFeedback('已重置回初始 15 項示範商品與範例訂單資料。');
      await loadAdminOverview();
      await onStoreChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '重置失敗');
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs text-[#5E5E5B] mb-1">
              管理工作區
            </p>
            <h1 className="font-display text-2xl font-bold text-[#1F1F1E]">
              管理員權限驗證
            </h1>
            {user && user.role === 'MEMBER' && (
              <p className="text-xs text-[#991B1B] mt-2">
                您目前登入身分為「一般會員（{user.email}）」，權限不足，請切換為管理員帳號。
              </p>
            )}
          </div>

          <div className="p-4 bg-[#ECECE9] border border-[#DFDFDB] rounded space-y-3">
            <div className="text-xs font-medium text-[#1F1F1E]">
              選擇展示身分，體驗不同角色的管理功能
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleDemoAdminLogin('STORE_OWNER')}
                className="px-4 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] cursor-pointer"
              >
                以「最高管理員（店長）」檢視後台
              </button>
              <button
                type="button"
                onClick={() => handleDemoAdminLogin('OPERATIONS')}
                className="px-4 py-2 text-xs font-medium bg-white border border-[#DFDFDB] text-[#1F1F1E] rounded hover:bg-[#F6F6F5] cursor-pointer"
              >
                以「營運／倉管人員」檢視後台
              </button>
            </div>
          </div>

          {!IS_PAGES && <form onSubmit={handleStandardAdminLogin} className="space-y-3 pt-4 border-t border-[#DFDFDB]">
            <h2 className="text-sm font-semibold text-[#1F1F1E]">管理員帳號密碼登入</h2>
            <div>
              <label htmlFor="adm-email" className="block text-xs font-medium mb-1">
                Email
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
              />
            </div>
            <div>
              <label htmlFor="adm-pw" className="block text-xs font-medium mb-1">
                密碼
              </label>
              <input
                id="adm-pw"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
              />
            </div>
            {errorMsg && <p className="text-xs text-[#991B1B] font-medium">{errorMsg}</p>}
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
            >
              登入後台
            </button>
          </form>}
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminSection; label: string; icon: typeof LayoutGrid }> = [
    { id: 'overview', label: '營運總覽', icon: LayoutDashboard },
    { id: 'products', label: '商品管理', icon: LayoutGrid },
    { id: 'inventory', label: '庫存調整與帳本', icon: Boxes },
    { id: 'orders', label: '訂單、退款與出貨', icon: PackageCheck },
    { id: 'invoices', label: '電子發票與異常', icon: Receipt },
    { id: 'members', label: '會員基本資料', icon: Users },
    { id: 'cms', label: '首頁、FAQ 與政策', icon: FileText },
    { id: 'shipping', label: '配送與溫層運費', icon: Truck },
    { id: 'system', label: '權限、紀錄與匯出', icon: ShieldCheck },
  ];

  const orders = [...(data?.orders ?? [])].sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  const products = data?.products ?? [];
  const search = keyword.trim().toLowerCase();
  const visibleProducts = products.filter(p =>
    (p.sku + ' ' + p.name).toLowerCase().includes(search) &&
    (!availability || p.active === (availability === 'active')));
  const stockItems = products.filter(p => stockFilter ? stockGroup(p) === stockFilter : ['empty','low'].includes(stockGroup(p)))
    .sort((a,b) => a.stock - b.stock);
  const visibleOrders = orders.filter(o => o.orderNumber.toLowerCase().includes(search) &&
    (!payment || payment === o.paymentStatus) &&
    (!shipment || (shipment === 'dispatch' ? pendingShipment(o) : shipment === o.shipment.status)));
  const invoices = orders.filter(o => invoiceFilter === 'ALL' || invoiceIssue(o));
  const selectedOrder = visibleOrders.find(o => o.id === selectedOrderId);

  function switchSection(next: AdminSection, task?: Task) {
    setSection(next);
    setMenuOpen(false);
    setKeyword('');
    setAvailability('');
    setSelectedOrderId('');
    setPayment(task === 'conflict' ? 'DELAYED_CONFLICT' : '');
    setShipment(task === 'dispatch' ? 'dispatch' : '');
    setInvoiceFilter(task === 'invoice' ? 'ISSUES' : 'ALL');
    setStockFilter(task === 'low' || task === 'empty' ? task : '');
    setFeedback('');
    window.scrollTo(0, 0);
  }

  function inspectOrder(o: Order) {
    setSelectedOrderId(o.id);
    setShipCarrier(o.shipment.carrier);
    setShipTracking(o.shipment.trackingNumber);
    setShipStatus(o.shipment.status);
    requestAnimationFrame(() => document.getElementById('order-detail')?.scrollIntoView());
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#DFDFDB]">
        <div>
          <p className="text-xs text-[#5E5E5B]">
            {user.name} · {formatRoleLabel(user.role)}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#1F1F1E]">
            {navItems.find(item => item.id === section)?.label}
          </h1>
        </div>

        <button
          type="button"
          onClick={loadAdminOverview}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>重新同步資料</span>
        </button>
      </div>

      {feedback && (
        <div className="mb-4 p-3 bg-[#F7ECEB] border border-[#8C2D2D]/20 rounded text-xs text-[#8C2D2D] font-medium">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="mb-4 p-3 bg-[#FEF2F2] border border-[#FECACA] rounded text-xs text-[#991B1B] font-medium">
          {errorMsg}
        </div>
      )}

      {IS_PAGES && <p className="mb-4 text-xs text-ink-muted">唯讀預覽 · DEMO 編號為範例訂單。可瀏覽明細及篩選，修改請使用本機完整版。</p>}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-[#DFDFDB] rounded-lg p-2 space-y-1">
          <button className="lg:hidden flex items-center gap-2 p-2 w-full text-sm" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            <Menu size={18}/> 管理選單
          </button>
          <div className={menuOpen ? 'block' : 'hidden lg:block'}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={section === item.id ? 'page' : undefined}
                onClick={() => switchSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-md text-left transition-colors cursor-pointer ${
                  section === item.id
                    ? 'bg-[#8C2D2D] text-white'
                    : 'text-[#5E5E5B] hover:bg-[#ECECE9] hover:text-[#1F1F1E]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
          </div>
        </aside>

        {/* Main Panel */}
        <div className="min-w-0 lg:col-span-9 space-y-6 [overflow-wrap:anywhere]">
          {section === 'overview' && data && <AdminOverview products={products} orders={orders}
            openTask={task => switchSection(task === 'invoice' ? 'invoices' : task === 'empty' || task === 'low' ? 'inventory' : 'orders', task)}
            openOrders={order => { switchSection('orders'); if (order) inspectOrder(order); }} />}
          {loading && !data && <p role="status">正在讀取營運資料…</p>}
          {section === 'products' && data && (
            <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1F1F1E]">
                    商品清單（{visibleProducts.length} 項）
                  </h2>
                  <p className="text-xs text-[#5E5E5B]">
                    修改商品售價僅影響新訂單；已成立訂單維持成交當下價格快照。
                  </p>
                </div>
                {canEditCatalog && <button
                  type="button"
                  onClick={() => setNewProdOpen((v) => !v)}
                  className="px-4 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] cursor-pointer"
                >
                  {newProdOpen ? '取消新增' : '＋ 新增商品'}
                </button>}
              </div>

              {newProdOpen && (
                <form onSubmit={handleCreateProduct} className="p-4 bg-[#F6F6F5] border border-[#DFDFDB] rounded space-y-3">
                  <h3 className="text-sm font-bold">新增商品項目</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      required
                      placeholder="商品名稱"
                      value={newProd.name}
                      onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                      className="px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                    />
                    <input
                      required
                      placeholder="SKU 代碼"
                      value={newProd.sku}
                      onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                      className="px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-white"
                    />
                    <select
                      value={newProd.categoryId}
                      onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })}
                      className="px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                    >
                      {data.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <select
                      value={newProd.temperature}
                      onChange={(e) => setNewProd({ ...newProd, temperature: e.target.value })}
                      className="px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                    >
                      <option value="FROZEN">冷凍 -18°C</option>
                      <option value="CHILLED">冷藏 0–4°C</option>
                    </select>
                    <input
                      placeholder="固定規格"
                      value={newProd.spec}
                      onChange={(e) => setNewProd({ ...newProd, spec: e.target.value })}
                      className="px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="售價(NT$)"
                      value={newProd.priceTwd}
                      onChange={(e) => setNewProd({ ...newProd, priceTwd: Number(e.target.value) })}
                      className="px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-white"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="初始庫存"
                      value={newProd.stock}
                      onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })}
                      className="px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
                  >
                    確認新增商品
                  </button>
                </form>
              )}
              <div className="flex flex-wrap gap-2">
                <input className="filter-field flex-1" type="search" aria-label="搜尋商品或 SKU" placeholder="搜尋商品或 SKU" value={keyword} onChange={e => setKeyword(e.target.value)}/>
                <select className="filter-field" aria-label="上下架狀態" value={availability} onChange={e => setAvailability(e.target.value)}>
                  <option value="">全部狀態</option><option value="active">上架中</option><option value="inactive">已下架</option>
                </select>
              </div>
              {!visibleProducts.length && <p className="text-sm">沒有符合條件的商品。</p>}
              {editingProduct && (
                <form
                  onSubmit={handleSaveProduct}
                  className="p-5 bg-[#F6F6F5] border border-[#8C2D2D]/30 rounded-lg space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#1F1F1E]">
                      編輯商品：{editingProduct.sku}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="text-xs text-[#5E5E5B] hover:underline cursor-pointer"
                    >
                      關閉編輯
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-medium mb-1">商品名稱</label>
                      <input
                        required
                        value={editingProduct.name}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, name: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">固定售價（NT$）</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={editingProduct.priceTwd}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            priceTwd: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">固定包裝規格</label>
                      <input
                        value={editingProduct.spec}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, spec: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">產地資訊</label>
                      <input
                        value={editingProduct.origin}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, origin: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">分類 / 溫層 / 上下架</label>
                      <div className="flex gap-2">
                        <select
                          value={editingProduct.categoryId}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, categoryId: e.target.value })
                          }
                          className="flex-1 px-2 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                        >
                          {data.categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editingProduct.temperature}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              temperature: e.target.value as Product['temperature'],
                            })
                          }
                          className="px-2 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                        >
                          <option value="FROZEN">冷凍</option>
                          <option value="CHILLED">冷藏</option>
                        </select>
                        <label className="inline-flex items-center gap-1.5 px-2 bg-white border border-[#DFDFDB] rounded cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingProduct.active}
                            onChange={(e) =>
                              setEditingProduct({ ...editingProduct, active: e.target.checked })
                            }
                          />
                          <span>上架</span>
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">圖片網址（留空顯示待補示意圖）</label>
                      <ImageUploadField
                        value={editingProduct.imageUrl}
                        onChange={(imageUrl) =>
                          setEditingProduct({ ...editingProduct, imageUrl })
                        }
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">SEO 頁面標題 (Title)</label>
                      <input
                        value={editingProduct.seoTitle}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, seoTitle: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">圖片替代文字 (Alt) / Canonical</label>
                      <input
                        value={editingProduct.imageAlt}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, imageAlt: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium mb-1">SEO 描述 (Meta Description)</label>
                      <input
                        value={editingProduct.seoDescription}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, seoDescription: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
                  >
                    儲存商品與 SEO 變更
                  </button>
                </form>
              )}

              <div className="responsive-table border border-[#DFDFDB] rounded" tabIndex={0} role="region" aria-label="商品清單">
                <table className="w-full min-w-[44rem] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3">品名與分類</th>
                      <th className="py-2.5 px-3">溫層</th>
                      <th className="py-2.5 px-3 text-right">固定售價</th>
                      <th className="py-2.5 px-3 text-right">庫存</th>
                      <th className="py-2.5 px-3">狀態</th>
                      <th className="py-2.5 px-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFDFDB]">
                    {visibleProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F6F6F5]">
                        <td className="py-2.5 px-3 font-mono">{p.sku}</td>
                        <td className="py-2.5 px-3">
                          {p.imageUrl && <img className="float-left mr-2 size-10 rounded object-cover" src={assetUrl(p.imageUrl)} alt=""/>}
                          <div className="font-medium">{p.name}</div>
                          <div className="text-[11px] text-[#5E5E5B]">{p.categoryName} · {p.spec}</div>
                        </td>
                        <td className="px-2"><TemperatureBadge zone={p.temperature} /></td>
                        <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                          {formatTwd(p.priceTwd)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{p.stock}</td>
                        <td className="py-2.5 px-3">
                          {p.active ? (
                            <span className="text-[#166534] font-medium">上架中</span>
                          ) : (
                            <span className="text-[#991B1B]">已下架</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {canEditCatalog ? <button
                            type="button"
                            onClick={() => setEditingProduct({ ...p })}
                            className="px-2.5 py-1 border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
                          >
                            編輯
                          </button> : '唯讀'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. INVENTORY */}
          {section === 'inventory' && data && (
            <div className="space-y-6">
              <section className="bg-white rounded-lg border border-border-hairline p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="font-bold">補貨清單</h2>
                  <select className="filter-field" aria-label="庫存篩選" value={stockFilter} onChange={e => setStockFilter(e.target.value)}>
                    <option value="">缺貨及低庫存</option><option value="empty">已售完</option><option value="low">低庫存</option>
                  </select>
                </div>
                {!stockItems.length && <p className="text-sm">目前沒有符合條件的商品。</p>}
                {stockItems.map(p => <div key={p.id} className="flex gap-3 items-center text-sm py-3 border-t border-stone-100">
                  <span>{p.name}<small className="block text-ink-muted">{p.sku}</small></span>
                  <strong className="ml-auto shrink-0 text-brand-meat">{p.stock} 包</strong>
                  {canEditCatalog && <button className="shrink-0 text-brand-meat" onClick={() => {
                    setInvProdId(p.id); document.getElementById('adjust')?.scrollIntoView();
                  }}>調整</button>}
                </div>)}
              </section>
              {canEditCatalog && <form id="adjust"
                onSubmit={handleAdjustInventory}
                className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-[#1F1F1E]">手動調整商品庫存</h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-medium mb-1">選擇商品</label>
                    <select
                      value={invProdId}
                      onChange={(e) => setInvProdId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    >
                      {data.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} · {p.name}（現餘 {p.stock}）
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">增減數量（負數代表扣減）</label>
                    <input
                      type="number"
                      required
                      value={invDelta}
                      onChange={(e) => setInvDelta(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">異動原因說明</label>
                    <input
                      required
                      value={invNote}
                      onChange={(e) => setInvNote(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
                >
                  執行庫存調整
                </button>
              </form>}

              <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
                <h2 className="text-base font-bold text-[#1F1F1E]">庫存異動紀錄帳本（Ledger）</h2>
                <div className="responsive-table border border-[#DFDFDB] rounded" tabIndex={0} role="region" aria-label="庫存異動紀錄">
                  <table className="w-full min-w-[42rem] text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                        <th className="py-2.5 px-3">時間</th>
                        <th className="py-2.5 px-3">SKU / 商品</th>
                        <th className="py-2.5 px-3 text-right">異動量</th>
                        <th className="py-2.5 px-3 text-right">異動後結餘</th>
                        <th className="py-2.5 px-3">類型 / 單號</th>
                        <th className="py-2.5 px-3">備註</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFDFDB]">
                      {data.inventoryLedger.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-2 px-3 whitespace-nowrap text-[#5E5E5B]">
                            {formatDateTime(entry.createdAt)}
                          </td>
                          <td className="py-2 px-3">
                            <span className="font-mono">{entry.sku}</span> · {entry.productName}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-mono font-semibold tabular-nums ${
                              entry.delta > 0 ? 'text-[#8C2D2D]' : 'text-[#991B1B]'
                            }`}
                          >
                            {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {entry.balanceAfter}
                          </td>
                          <td className="py-2 px-3 font-mono text-[11px]">
                            {entry.reasonType} / {entry.referenceId}
                          </td>
                          <td className="py-2 px-3 text-[#5E5E5B]">{entry.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. ORDERS & REFUNDS & SHIPMENT */}
          {section === 'orders' && data && (
            <div className="space-y-6">
              <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#1F1F1E]">
                  訂單列表（{visibleOrders.length} 筆）
                </h2>
                <div className="flex flex-wrap gap-2">
                  <input type="search" className="filter-field flex-1 basis-44" aria-label="訂單編號" placeholder="搜尋訂單編號" value={keyword} onChange={e => setKeyword(e.target.value)}/>
                  <select className="filter-field" aria-label="付款篩選" value={payment} onChange={e => setPayment(e.target.value)}>
                    <option value="">全部付款狀態</option>
                    {Array.from(new Set(orders.map(o => o.paymentStatus).concat(['DELAYED_CONFLICT']))).map(s => <option key={s} value={s}>{formatPaymentStatus(s).label}</option>)}
                  </select>
                  <select className="filter-field" aria-label="出貨篩選" value={shipment} onChange={e => setShipment(e.target.value)}>
                    <option value="">全部出貨狀態</option><option value="dispatch">待出貨</option>
                    {Array.from(new Set(orders.map(o => o.shipment.status))).map(s => <option key={s} value={s}>{formatShipmentStatus(s).label}</option>)}
                  </select>
                </div>
                {!visibleOrders.length && <p className="text-sm">沒有符合條件的訂單。</p>}
                <div className="responsive-table border border-[#DFDFDB] rounded" tabIndex={0} role="region" aria-label="訂單清單">
                  <table className="w-full min-w-[48rem] text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                        <th className="py-2.5 px-3">訂單編號</th>
                        <th className="py-2.5 px-3">會員 / 溫層</th>
                        <th className="py-2.5 px-3 text-right">金額 / 已退</th>
                        <th className="py-2.5 px-3">金流狀態</th>
                        <th className="py-2.5 px-3">發票狀態</th>
                        <th className="py-2.5 px-3">出貨狀態</th>
                        <th className="py-2.5 px-3 text-right">檢視</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFDFDB]">
                      {visibleOrders.map((o) => (
                        <tr
                          key={o.id}
                          className={selectedOrder?.id === o.id ? 'bg-[#F7ECEB]/60' : 'hover:bg-[#F6F6F5]'}
                        >
                          <td className="py-2.5 px-3 font-mono font-semibold">{o.orderNumber}</td>
                          <td className="py-2.5 px-3">
                            <div>{o.memberEmail}</div>
                            <div className="text-[11px] text-[#5E5E5B]">
                              {formatTempLabel(o.temperature)} · {o.shipment.regionLabel}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            <div className="font-semibold">{formatTwd(o.totalTwd)}</div>
                            {o.refundedAmountTwd > 0 && (
                              <div className="text-[11px] text-[#92400E]">
                                退 {formatTwd(o.refundedAmountTwd)}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3">{formatPaymentStatus(o.paymentStatus).label}</td>
                          <td className="py-2.5 px-3">{formatInvoiceStatus(o.invoice.status).label}</td>
                          <td className="py-2.5 px-3">{formatShipmentStatus(o.shipment.status).label}</td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => inspectOrder(o)}
                              className="px-2.5 py-1 border border-[#DFDFDB] rounded bg-white hover:bg-[#ECECE9] cursor-pointer"
                            >
                              {IS_PAGES ? '明細' : '管理'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedOrder && (
                <div id="order-detail" className="bg-white border border-border-hairline rounded-lg p-5 space-y-6 break-words">
                  <div className="pb-4 border-b border-[#DFDFDB] flex flex-wrap justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-[#1F1F1E]">
                        訂單操作：<span className="font-mono">{selectedOrder.orderNumber}</span>
                      </h3>
                      <p className="text-xs text-[#5E5E5B]">
                        收件人：{selectedOrder.shipment.recipientName} / {selectedOrder.shipment.phone} /{' '}
                        {selectedOrder.shipment.postalCode} {selectedOrder.shipment.address}
                      </p>
                    </div>
                    <div className="text-xs text-right text-[#5E5E5B]">
                      成交總額 {formatTwd(selectedOrder.totalTwd)} · 已退 {formatTwd(selectedOrder.refundedAmountTwd)}
                    </div>
                  </div>

                  {/* Snapshot items */}
                  <ul className="divide-y divide-[#DFDFDB] text-xs border border-[#DFDFDB] rounded px-4">
                    {selectedOrder.items.map((it, idx) => (
                      <li key={idx} className="py-2.5 flex justify-between">
                        <span>
                          {it.productNameSnapshot}（{it.specSnapshot}）× {it.quantity} @{' '}
                          {formatTwd(it.unitPriceTwdSnapshot)}
                        </span>
                        <span className="font-mono font-semibold">{formatTwd(it.lineTotalTwd)}</span>
                      </li>
                    ))}
                  </ul>

                  <fieldset disabled={IS_PAGES} className="min-w-0 grid grid-cols-1 md:grid-cols-2 gap-6 disabled:opacity-65">
                    {/* Shipment Box */}
                    <div className="p-4 bg-[#F6F6F5] border border-[#DFDFDB] rounded space-y-3 text-xs">
                      <h4 className="font-bold text-sm text-[#1F1F1E]">出貨與追蹤編號</h4>
                      <div>
                        <label className="block font-medium mb-1">出貨狀態</label>
                        <select
                          value={shipStatus}
                          onChange={(e) =>
                            setShipStatus(e.target.value as Order['shipment']['status'])
                          }
                          className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                        >
                          <option value="UNFULFILLED">尚未備貨</option>
                          <option value="PREPARING">低溫備貨中</option>
                          <option value="SHIPPED">已交寄宅配</option>
                          <option value="DELIVERED">已送達簽收</option>
                          <option value="CANCELLED">取消出貨</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-medium mb-1">物流商</label>
                        <input
                          value={shipCarrier}
                          onChange={(e) => setShipCarrier(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">託運追蹤編號</label>
                        <input
                          value={shipTracking}
                          onChange={(e) => setShipTracking(e.target.value)}
                          placeholder="輸入物流單號供會員查詢"
                          className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleShipmentUpdate(selectedOrder.id)}
                        className="px-4 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
                      >
                        更新出貨與追蹤碼
                      </button>
                    </div>

                    {/* Cancel & Refund Box */}
                    <div className="p-4 bg-[#F6F6F5] border border-[#DFDFDB] rounded space-y-3 text-xs">
                      <h4 className="font-bold text-sm text-[#1F1F1E]">取消訂單與全額／部分退款</h4>
                      <div>
                        <label className="block font-medium mb-1">操作類型</label>
                        <select
                          value={refundType}
                          onChange={(e) =>
                            setRefundType(e.target.value as 'FULL' | 'PARTIAL' | 'CANCEL_UNPAID')
                          }
                          className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                        >
                          <option value="FULL">全額退款</option>
                          <option value="PARTIAL">部分退款</option>
                          <option value="CANCEL_UNPAID">取消未付款訂單</option>
                        </select>
                      </div>
                      {refundType === 'PARTIAL' && (
                        <div>
                          <label className="block font-medium mb-1">退款金額（NT$）</label>
                          <input
                            type="number"
                            min={1}
                            value={refundAmount}
                            onChange={(e) => setRefundAmount(Number(e.target.value))}
                            className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-white"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block font-medium mb-1">對應發票處理</label>
                        <select
                          value={refundInvoiceAction}
                          onChange={(e) =>
                            setRefundInvoiceAction(
                              e.target.value as 'VOID' | 'ALLOWANCE' | 'MANUAL' | 'NONE'
                            )
                          }
                          className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                        >
                          <option value="VOID">作廢發票（全額退／未跨期）</option>
                          <option value="ALLOWANCE">開立電子發票折讓單（部分退／跨期）</option>
                          <option value="MANUAL">標記為人工處理（異常對帳）</option>
                          <option value="NONE">暫不變更發票狀態</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-medium mb-1">退款／取消原因</label>
                        <input
                          value={refundReason}
                          onChange={(e) => setRefundReason(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-white"
                        />
                      </div>
                      {refundType === 'FULL' && (
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={restoreStock}
                            onChange={(e) => setRestoreStock(e.target.checked)}
                          />
                          <span>同時回補訂單商品庫存至帳本</span>
                        </label>
                      )}
                      <div>
                        <button
                          type="button"
                          onClick={() => handleOrderRefund(selectedOrder.id)}
                          className="px-4 py-2 text-xs font-medium bg-[#991B1B] text-white rounded cursor-pointer"
                        >
                          執行退款／取消處置
                        </button>
                      </div>
                    </div>
                  </fieldset>
                </div>
              )}
            </div>
          )}

          {/* 4. INVOICES */}
          {section === 'invoices' && data && (
            <AdminInvoices
              invoices={invoices}
              invoiceFilter={invoiceFilter}
              setInvoiceFilter={setInvoiceFilter}
              handleInvoiceAction={handleInvoiceAction}
            />
          )}

          {/* 5. MEMBERS */}
          {section === 'members' && data && (
            <AdminMembers
              data={data}
            />
          )}

          {/* 6. CMS */}
          {section === 'cms' && cmsDraft && (
            <AdminContent
              cmsDraft={cmsDraft}
              setCmsDraft={setCmsDraft}
              canEditCatalog={canEditCatalog}
              handleSaveCms={handleSaveCms}
            />
          )}

          {/* 7. SHIPPING RULES */}
          {section === 'shipping' && (
            <AdminShipping
              rulesDraft={rulesDraft}
              setRulesDraft={setRulesDraft}
              canEditCatalog={canEditCatalog}
              handleSaveShippingRules={handleSaveShippingRules}
            />
          )}

          {/* 8. SYSTEM / RBAC / AUDIT / EXPORT */}
          {section === 'system' && data && (
            <AdminSystem
              data={data}
              user={user}
              handleResetDemo={handleResetDemo}
              handleRoleChange={handleRoleChange}
            />
          )}
        </div>
      </div>
    </div>
  );
}
