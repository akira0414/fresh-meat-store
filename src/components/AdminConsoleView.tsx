import { useEffect, useState } from 'react';
import {
  Boxes,
  Download,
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
import { apiRequest, downloadCsvWithAuth } from '../lib/api';
import { ImageUploadField } from './ImageUploadField';
import { assetUrl } from '../lib/urls';
import {
  formatDateTime,
  formatInvoiceStatus,
  formatInvoiceType,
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

  const [section, setSection] = useState<AdminSection>('products');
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
  const [invoiceFilter, setInvoiceFilter] = useState<'ALL' | 'ISSUE_FAILED'>('ALL');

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
      if (!selectedOrderId && res.orders.length > 0) {
        setSelectedOrderId(res.orders[0].id);
        setShipCarrier(res.orders[0].shipment.carrier);
        setShipTracking(res.orders[0].shipment.trackingNumber);
        setShipStatus(res.orders[0].shipment.status);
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
              商店管理後台入口（noindex · RBAC 伺服器端權限保護）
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
              【模擬管理權限快捷測試入口 — 正式上線時將停用並改接企業 SSO/帳號驗證】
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

          <form onSubmit={handleStandardAdminLogin} className="space-y-3 pt-4 border-t border-[#DFDFDB]">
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
          </form>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminSection; label: string; icon: typeof LayoutGrid }> = [
    { id: 'products', label: '商品、價格與 SEO', icon: LayoutGrid },
    { id: 'inventory', label: '庫存調整與帳本', icon: Boxes },
    { id: 'orders', label: '訂單、退款與出貨', icon: PackageCheck },
    { id: 'invoices', label: '電子發票與異常', icon: Receipt },
    { id: 'members', label: '會員基本資料', icon: Users },
    { id: 'cms', label: '首頁、FAQ 與政策', icon: FileText },
    { id: 'shipping', label: '配送與溫層運費', icon: Truck },
    { id: 'system', label: '權限、紀錄與匯出', icon: ShieldCheck },
  ];

  const selectedOrder = data?.orders.find((o) => o.id === selectedOrderId) || data?.orders[0] || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#DFDFDB]">
        <div>
          <p className="text-xs text-[#5E5E5B]">
            商店管理後台（noindex） · 操作者：{user.name}（{formatRoleLabel(user.role)}）
          </p>
          <h1 className="font-display text-2xl font-bold text-[#1F1F1E]">
            營運管理控制台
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-[#DFDFDB] rounded-lg p-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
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
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {/* 1. PRODUCTS */}
          {section === 'products' && data && (
            <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1F1F1E]">
                    商品規格、售價、上下架與 SEO 管理（{data.products.length} 項）
                  </h2>
                  <p className="text-xs text-[#5E5E5B]">
                    修改商品售價僅影響新訂單；已成立訂單維持成交當下價格快照。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewProdOpen((v) => !v)}
                  className="px-4 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] cursor-pointer"
                >
                  {newProdOpen ? '取消新增' : '＋ 新增商品'}
                </button>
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

              <div className="overflow-x-auto border border-[#DFDFDB] rounded">
                <table className="w-full text-left border-collapse text-xs">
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
                    {data.products.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F6F6F5]">
                        <td className="py-2.5 px-3 font-mono">{p.sku}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-[#1F1F1E]">{p.name}</div>
                          <div className="text-[11px] text-[#5E5E5B]">{p.categoryName} · {p.spec}</div>
                        </td>
                        <td className="py-2.5 px-3">{formatTempLabel(p.temperature)}</td>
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
                          <button
                            type="button"
                            onClick={() => setEditingProduct({ ...p })}
                            className="px-2.5 py-1 border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
                          >
                            編輯
                          </button>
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
              <form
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
              </form>

              <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
                <h2 className="text-base font-bold text-[#1F1F1E]">庫存異動紀錄帳本（Ledger）</h2>
                <div className="overflow-x-auto border border-[#DFDFDB] rounded">
                  <table className="w-full text-left border-collapse text-xs">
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
                  訂單列表（{data.orders.length} 筆）
                </h2>
                <div className="overflow-x-auto border border-[#DFDFDB] rounded">
                  <table className="w-full text-left border-collapse text-xs">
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
                      {data.orders.map((o) => (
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
                              onClick={() => {
                                setSelectedOrderId(o.id);
                                setShipCarrier(o.shipment.carrier);
                                setShipTracking(o.shipment.trackingNumber);
                                setShipStatus(o.shipment.status);
                              }}
                              className="px-2.5 py-1 border border-[#DFDFDB] rounded bg-white hover:bg-[#ECECE9] cursor-pointer"
                            >
                              管理
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedOrder && (
                <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-6">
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. INVOICES */}
          {section === 'invoices' && data && (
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
                    onClick={() => setInvoiceFilter('ISSUE_FAILED')}
                    className={`px-3 py-1 rounded cursor-pointer ${
                      invoiceFilter === 'ISSUE_FAILED'
                        ? 'bg-[#991B1B] text-white font-medium'
                        : 'text-[#5E5E5B]'
                    }`}
                  >
                    僅看開立失敗
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {data.orders
                  .filter((o) =>
                    invoiceFilter === 'ISSUE_FAILED' ? o.invoice.status === 'ISSUE_FAILED' : true
                  )
                  .map((o) => (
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

                      <div className="flex flex-wrap gap-2 shrink-0">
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
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 5. MEMBERS */}
          {section === 'members' && data && (
            <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#1F1F1E]">
                會員基本資料與訂單統計（{data.members.length} 位）
              </h2>
              <div className="overflow-x-auto border border-[#DFDFDB] rounded">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#ECECE9] border-b border-[#DFDFDB] text-[#5E5E5B]">
                      <th className="py-2.5 px-3">姓名</th>
                      <th className="py-2.5 px-3">Email / 電話</th>
                      <th className="py-2.5 px-3">驗證與角色</th>
                      <th className="py-2.5 px-3 text-right">訂單數</th>
                      <th className="py-2.5 px-3 text-right">累積消費</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFDFDB]">
                    {data.members.map((m) => {
                      const memberOrders = data.orders.filter((o) => o.memberId === m.id);
                      const spend = memberOrders
                        .filter((o) => o.paymentStatus === 'PAID' || o.paymentStatus === 'PARTIALLY_REFUNDED')
                        .reduce((s, o) => s + o.totalTwd - o.refundedAmountTwd, 0);
                      return (
                        <tr key={m.id}>
                          <td className="py-2.5 px-3 font-medium">{m.name}</td>
                          <td className="py-2.5 px-3">
                            <div>{m.email}</div>
                            <div className="text-[#5E5E5B]">{m.phone || '未填寫'}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            {formatRoleLabel(m.role)} · {m.emailVerified ? '已驗證' : '未驗證'}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">{memberOrders.length}</td>
                          <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                            {formatTwd(spend)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. CMS */}
          {section === 'cms' && cmsDraft && (
            <form
              onSubmit={handleSaveCms}
              className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4 text-xs"
            >
              <h2 className="text-lg font-bold text-[#1F1F1E]">
                首頁圖片、文案、FAQ、客服、政策與全站 SEO 管理
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">品牌名稱（顯示於頂部與頁尾）</label>
                  <input
                    value={cmsDraft.brandName}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, brandName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">主視覺圖片路徑</label>
                  <ImageUploadField
                    value={cmsDraft.heroImageUrl}
                    onChange={(heroImageUrl) => setCmsDraft({ ...cmsDraft, heroImageUrl })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1">主視覺標題 (H1)</label>
                  <input
                    value={cmsDraft.heroTitle}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroTitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1">主視覺副標介紹</label>
                  <textarea
                    rows={2}
                    value={cmsDraft.heroSubtitle}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroSubtitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1">配送說明文案</label>
                  <textarea
                    rows={2}
                    value={cmsDraft.deliverySummary}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, deliverySummary: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">客服信箱</label>
                  <input
                    value={cmsDraft.customerServiceEmail}
                    onChange={(e) =>
                      setCmsDraft({ ...cmsDraft, customerServiceEmail: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">客服電話 / 時段</label>
                  <input
                    value={cmsDraft.customerServicePhone}
                    onChange={(e) =>
                      setCmsDraft({ ...cmsDraft, customerServicePhone: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1">購物政策條文</label>
                  <textarea
                    rows={2}
                    value={cmsDraft.shoppingPolicy}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, shoppingPolicy: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1">隱私權政策條文</label>
                  <textarea
                    rows={2}
                    value={cmsDraft.privacyPolicy}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, privacyPolicy: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1">售後與退換貨政策條文</label>
                  <textarea
                    rows={2}
                    value={cmsDraft.afterSalesPolicy}
                    onChange={(e) =>
                      setCmsDraft({ ...cmsDraft, afterSalesPolicy: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">首頁 SEO Title</label>
                  <input
                    value={cmsDraft.seoSiteTitle}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, seoSiteTitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">首頁 SEO Meta Description</label>
                  <input
                    value={cmsDraft.seoSiteDescription}
                    onChange={(e) =>
                      setCmsDraft({ ...cmsDraft, seoSiteDescription: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
              >
                儲存首頁、政策與 SEO 設定
              </button>
            </form>
          )}

          {/* 7. SHIPPING RULES */}
          {section === 'shipping' && (
            <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#1F1F1E]">
                  配送區域、溫層、免運門檻與偏遠附加費設定
                </h2>
                <p className="text-xs text-[#5E5E5B]">
                  停用任一組合後，結帳頁選擇該地區與溫層時將自動阻斷付款。
                </p>
              </div>
              <div className="space-y-3">
                {rulesDraft.map((rule, idx) => (
                  <div
                    key={rule.id}
                    className="p-4 border border-[#DFDFDB] rounded bg-[#F6F6F5] grid grid-cols-1 sm:grid-cols-6 gap-3 items-end text-xs"
                  >
                    <div className="sm:col-span-2">
                      <div className="font-bold text-[#1F1F1E]">
                        {rule.regionLabel} · {formatTempLabel(rule.temperature)}
                      </div>
                      <input
                        value={rule.carrierLabel}
                        onChange={(e) => {
                          const next = [...rulesDraft];
                          next[idx] = { ...rule, carrierLabel: e.target.value };
                          setRulesDraft(next);
                        }}
                        className="mt-1 w-full px-2.5 py-1.5 border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block mb-1">基本運費</label>
                      <input
                        type="number"
                        value={rule.baseFeeTwd}
                        onChange={(e) => {
                          const next = [...rulesDraft];
                          next[idx] = { ...rule, baseFeeTwd: Number(e.target.value) };
                          setRulesDraft(next);
                        }}
                        className="w-full px-2.5 py-1.5 font-mono border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block mb-1">免運門檻(空=無)</label>
                      <input
                        type="number"
                        value={rule.freeThresholdTwd ?? ''}
                        onChange={(e) => {
                          const next = [...rulesDraft];
                          next[idx] = {
                            ...rule,
                            freeThresholdTwd:
                              e.target.value === '' ? null : Number(e.target.value),
                          };
                          setRulesDraft(next);
                        }}
                        className="w-full px-2.5 py-1.5 font-mono border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block mb-1">偏遠附加費</label>
                      <input
                        type="number"
                        value={rule.remoteSurchargeTwd}
                        onChange={(e) => {
                          const next = [...rulesDraft];
                          next[idx] = { ...rule, remoteSurchargeTwd: Number(e.target.value) };
                          setRulesDraft(next);
                        }}
                        className="w-full px-2.5 py-1.5 font-mono border border-[#DFDFDB] rounded bg-white"
                      />
                    </div>
                    <div className="pb-1.5">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(e) => {
                            const next = [...rulesDraft];
                            next[idx] = { ...rule, enabled: e.target.checked };
                            setRulesDraft(next);
                          }}
                        />
                        <span>啟用配送</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={handleSaveShippingRules}
                className="px-5 py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
              >
                儲存配送規則
              </button>
            </div>
          )}

          {/* 8. SYSTEM / RBAC / AUDIT / EXPORT */}
          {section === 'system' && data && (
            <div className="space-y-6">
              {/* CSV Exports */}
              <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#1F1F1E]">資料匯出（UTF-8 BOM CSV）與 SEO 檢查</h2>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => downloadCsvWithAuth('/api/admin/export/orders', 'meat-orders.csv')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>匯出訂單與發票報表 CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadCsvWithAuth('/api/admin/export/inventory', 'meat-inventory-ledger.csv')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>匯出庫存異動帳本 CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadCsvWithAuth('/api/admin/export/members', 'meat-members.csv')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>匯出會員資料 CSV</span>
                  </button>
                  <a
                    href={assetUrl('/sitemap.xml')}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#DFDFDB] rounded hover:bg-[#ECECE9]"
                  >
                    檢視 /sitemap.xml
                  </a>
                  <a
                    href={assetUrl('/robots.txt')}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#DFDFDB] rounded hover:bg-[#ECECE9]"
                  >
                    檢視 /robots.txt
                  </a>
                </div>
              </div>

              {/* RBAC */}
              <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#1F1F1E]">管理權限分級（RBAC）</h2>
                  {user.role === 'STORE_OWNER' && (
                    <button
                      type="button"
                      onClick={handleResetDemo}
                      className="px-3 py-1.5 text-xs border border-[#991B1B]/40 text-[#991B1B] rounded hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      重置為初始示範資料
                    </button>
                  )}
                </div>
                <div className="divide-y divide-[#DFDFDB] text-xs">
                  {data.members.map((m) => (
                    <div key={m.id} className="py-2.5 flex items-center justify-between gap-4">
                      <div>
                        <span className="font-semibold">{m.name}</span> · {m.email}
                      </div>
                      <select
                        disabled={user.role !== 'STORE_OWNER'}
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.id, e.target.value as UserRole)}
                        className="px-2.5 py-1.5 border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                      >
                        <option value="MEMBER">一般會員 (MEMBER)</option>
                        <option value="CS_STAFF">客服人員 (CS_STAFF)</option>
                        <option value="OPERATIONS">營運／倉管 (OPERATIONS)</option>
                        <option value="STORE_OWNER">最高管理員 (STORE_OWNER)</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Log */}
              <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-3">
                <h2 className="text-base font-bold text-[#1F1F1E]">後台操作紀錄（Audit Log）</h2>
                <ul className="divide-y divide-[#DFDFDB] text-xs max-h-80 overflow-y-auto">
                  {data.auditLogs.map((log) => (
                    <li key={log.id} className="py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                      <div>
                        <span className="font-mono font-semibold text-[#8C2D2D]">[{log.action}]</span>{' '}
                        <span>{log.detail}</span>
                      </div>
                      <span className="text-[#5E5E5B] shrink-0">
                        {log.actorEmail} · {formatDateTime(log.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
