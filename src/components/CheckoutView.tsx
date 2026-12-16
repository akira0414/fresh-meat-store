import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, CreditCard, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import type {
  CartItem,
  InvoiceType,
  MemberUser,
  Order,
  Product,
  ShippingRegion,
  ShippingRule,
  TemperatureZone,
} from '../types/store';
import { apiRequest } from '../lib/api';
import {
  formatInvoiceStatus,
  formatInvoiceType,
  formatPaymentStatus,
  formatRegionLabel,
  formatShipmentStatus,
  formatTempLabel,
  formatTwd,
} from '../lib/formatters';

interface CheckoutViewProps {
  temperature: TemperatureZone;
  cart: CartItem[];
  products: Product[];
  user: MemberUser | null;
  onBackToStore: () => void;
  onUserAuthSuccess: (token: string, user: MemberUser) => void;
  onOrderCompleted: (temperature: TemperatureZone) => void;
  onGoMemberOrders: () => void;
  onRefreshStore: () => Promise<void>;
}

interface ShippingCalcResult {
  available: boolean;
  rule: ShippingRule | null;
  shippingFeeTwd: number;
  remoteSurchargeTwd: number;
  freeShippingRemainingTwd: number | null;
  blockReason?: string;
}

export function CheckoutView({
  temperature,
  cart,
  products,
  user,
  onBackToStore,
  onUserAuthSuccess,
  onOrderCompleted,
  onGoMemberOrders,
  onRefreshStore,
}: CheckoutViewProps) {
  const checkoutItems = cart
    .map((c) => {
      const p = products.find((prod) => prod.id === c.productId);
      return p && p.temperature === temperature ? { product: p, quantity: c.quantity } : null;
    })
    .filter((x): x is { product: Product; quantity: number } => x !== null);

  const subtotalTwd = checkoutItems.reduce(
    (sum, item) => sum + item.product.priceTwd * item.quantity,
    0
  );

  // Inline simulated auth state if unauthenticated
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Shipping & Recipient Form
  const defaultAddr = user?.addresses.find((a) => a.isDefault) || user?.addresses[0];
  const [region, setRegion] = useState<ShippingRegion>(defaultAddr?.region || 'MAINLAND_NORMAL');
  const [recipientName, setRecipientName] = useState(defaultAddr?.recipientName || user?.name || '');
  const [phone, setPhone] = useState(defaultAddr?.phone || user?.phone || '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '106');
  const [address, setAddress] = useState(
    defaultAddr ? `${defaultAddr.cityDistrict}${defaultAddr.streetAddress}` : ''
  );
  const [note, setNote] = useState('');

  // E-Invoice Form
  const [invoiceType, setInvoiceType] = useState<InvoiceType>('PERSONAL_MEMBER');
  const [carrierCode, setCarrierCode] = useState('/AB12345');
  const [companyTaxId, setCompanyTaxId] = useState('');
  const [companyTitle, setCompanyTitle] = useState('');

  // Shipping Calculation
  const [shippingCalc, setShippingCalc] = useState<ShippingCalcResult | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  // Order & Simulated Payment Gateway State
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [simInvoiceFail, setSimInvoiceFail] = useState(false);
  const [webhookBusy, setWebhookBusy] = useState(false);
  const [webhookMessage, setWebhookMessage] = useState('');

  useEffect(() => {
    if (user && !recipientName) {
      const addr = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      setRecipientName(addr?.recipientName || user.name);
      setPhone(addr?.phone || user.phone);
      if (addr) {
        setRegion(addr.region);
        setPostalCode(addr.postalCode);
        setAddress(`${addr.cityDistrict}${addr.streetAddress}`);
      }
    }
  }, [user, recipientName]);

  useEffect(() => {
    let cancelled = false;
    async function calc() {
      setCalcLoading(true);
      try {
        const res = await apiRequest<ShippingCalcResult>('/api/shipping/calculate', {
          method: 'POST',
          body: JSON.stringify({ region, temperature, subtotalTwd }),
        });
        if (!cancelled) setShippingCalc(res);
      } catch {
        if (!cancelled) setShippingCalc(null);
      } finally {
        if (!cancelled) setCalcLoading(false);
      }
    }
    calc();
    return () => {
      cancelled = true;
    };
  }, [region, temperature, subtotalTwd]);

  const handleQuickDemoMember = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: MemberUser }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ accountType: 'MEMBER' }),
      });
      onUserAuthSuccess(res.token, res.user);
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : '登入失敗');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { email: authEmail, password: authPassword }
          : { email: authEmail, password: authPassword, name: authName, phone: authPhone };
      const res = await apiRequest<{ token: string; user: MemberUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      onUserAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '驗證失敗');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!user) {
      setFormError('請先登入會員後再建立訂單。');
      return;
    }
    if (!shippingCalc?.available) {
      setFormError(shippingCalc?.blockReason || '目前無可用配送方式，不可付款。');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          temperature,
          items: checkoutItems.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
          shippingInfo: {
            region,
            recipientName,
            phone,
            postalCode,
            address,
          },
          invoiceInfo: {
            type: invoiceType,
            carrierCode: invoiceType === 'MOBILE_CARRIER' ? carrierCode : undefined,
            companyTaxId: invoiceType === 'COMPANY_TAX_ID' ? companyTaxId : undefined,
            companyTitle: invoiceType === 'COMPANY_TAX_ID' ? companyTitle : undefined,
          },
          note,
        }),
      });
      setCreatedOrder(res.order);
      onOrderCompleted(temperature);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '建立訂單失敗');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerSimulatedWebhook = async (
    outcome: 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'TIMEOUT' | 'DUPLICATE' | 'DELAYED'
  ) => {
    if (!createdOrder) return;
    setWebhookBusy(true);
    setWebhookMessage('');
    try {
      const res = await apiRequest<{ order: Order; message: string }>(
        '/api/payments/webhook-simulate',
        {
          method: 'POST',
          body: JSON.stringify({
            orderId: createdOrder.id,
            outcome,
            simulateInvoiceFailure: outcome === 'SUCCESS' && simInvoiceFail,
          }),
        }
      );
      setCreatedOrder(res.order);
      setWebhookMessage(res.message);
      await onRefreshStore();
    } catch (err) {
      setWebhookMessage(err instanceof Error ? err.message : '回調模擬錯誤');
    } finally {
      setWebhookBusy(false);
    }
  };

  if (createdOrder) {
    const payMeta = formatPaymentStatus(createdOrder.paymentStatus);
    const invMeta = formatInvoiceStatus(createdOrder.invoice.status);
    const shipMeta = formatShipmentStatus(createdOrder.shipment.status);

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 mb-5 border-b border-[#DFDFDB]">
            <div>
              <p className="text-xs text-[#5E5E5B] mb-1">
                模擬信用卡單次付款與電子發票驗收台（尚未串接正式金流與加值中心帳號）
              </p>
              <h1 className="font-display text-2xl font-bold text-[#1F1F1E]">
                訂單已建立：<span className="font-mono">{createdOrder.orderNumber}</span>
              </h1>
            </div>
            <div className="text-right">
              <div className="text-xs text-[#5E5E5B]">應付新台幣總額</div>
              <div className="text-2xl font-bold text-[#1F1F1E] tabular-nums">
                {formatTwd(createdOrder.totalTwd)}
              </div>
            </div>
          </div>

          {/* Separate Status Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-[#F6F6F5] border border-[#DFDFDB] rounded">
              <div className="text-xs text-[#5E5E5B] mb-1">金流核實狀態</div>
              <div className="text-sm font-semibold text-[#1F1F1E]">{payMeta.label}</div>
              <div className="text-xs text-[#5E5E5B] mt-1">
                庫存是否扣減：{createdOrder.stockDeducted ? '已扣減' : '尚未扣減'}
              </div>
            </div>
            <div className="p-4 bg-[#F6F6F5] border border-[#DFDFDB] rounded">
              <div className="text-xs text-[#5E5E5B] mb-1">電子發票狀態（模擬）</div>
              <div className="text-sm font-semibold text-[#1F1F1E]">{invMeta.label}</div>
              <div className="text-xs text-[#5E5E5B] mt-1">
                {createdOrder.invoice.invoiceNumber ||
                  createdOrder.invoice.failureReason ||
                  formatInvoiceType(createdOrder.invoice.type)}
              </div>
            </div>
            <div className="p-4 bg-[#F6F6F5] border border-[#DFDFDB] rounded">
              <div className="text-xs text-[#5E5E5B] mb-1">出貨與配送狀態</div>
              <div className="text-sm font-semibold text-[#1F1F1E]">{shipMeta.label}</div>
              <div className="text-xs text-[#5E5E5B] mt-1">
                {formatTempLabel(createdOrder.temperature)} · {createdOrder.shipment.regionLabel}
              </div>
            </div>
          </div>

          {/* Interactive Payment Gateway Webhook Simulator */}
          <div className="border border-[#8C2D2D]/30 bg-[#F7ECEB]/40 rounded-lg p-5 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-[#1F1F1E] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#8C2D2D]" aria-hidden="true" />
                <span>模擬金流商背景核實回調控制台（可替換介面）</span>
              </h2>
              <label className="inline-flex items-center gap-2 text-xs text-[#1F1F1E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={simInvoiceFail}
                  onChange={(e) => setSimInvoiceFail(e.target.checked)}
                  className="rounded border-[#DFDFDB]"
                />
                <span>成功付款時「模擬電子發票開立失敗」</span>
              </label>
            </div>
            <p className="text-xs text-[#5E5E5B] mb-4">
              依需求規定：付款結果以金流服務商核實通知為準。您可依序測試各種回調情境，驗證不重複扣庫存、不重複開票與延遲通知保護：
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={webhookBusy}
                onClick={() => triggerSimulatedWebhook('SUCCESS')}
                className="px-3 py-2.5 text-xs font-medium bg-[#8C2D2D] hover:bg-[#6E2020] text-white rounded cursor-pointer disabled:opacity-50"
              >
                1. 模擬付款成功（核實）
              </button>
              <button
                type="button"
                disabled={webhookBusy}
                onClick={() => triggerSimulatedWebhook('FAILED')}
                className="px-3 py-2.5 text-xs font-medium bg-white border border-[#DFDFDB] hover:bg-[#ECECE9] text-[#991B1B] rounded cursor-pointer disabled:opacity-50"
              >
                2. 模擬付款失敗
              </button>
              <button
                type="button"
                disabled={webhookBusy}
                onClick={() => triggerSimulatedWebhook('CANCELLED')}
                className="px-3 py-2.5 text-xs font-medium bg-white border border-[#DFDFDB] hover:bg-[#ECECE9] text-[#1F1F1E] rounded cursor-pointer disabled:opacity-50"
              >
                3. 模擬取消付款
              </button>
              <button
                type="button"
                disabled={webhookBusy}
                onClick={() => triggerSimulatedWebhook('TIMEOUT')}
                className="px-3 py-2.5 text-xs font-medium bg-white border border-[#DFDFDB] hover:bg-[#ECECE9] text-[#1F1F1E] rounded cursor-pointer disabled:opacity-50"
              >
                4. 模擬付款逾時
              </button>
              <button
                type="button"
                disabled={webhookBusy}
                onClick={() => triggerSimulatedWebhook('DUPLICATE')}
                className="px-3 py-2.5 text-xs font-medium bg-white border border-[#DFDFDB] hover:bg-[#ECECE9] text-[#8C2D2D] rounded cursor-pointer disabled:opacity-50"
              >
                5. 模擬重複通知（冪等）
              </button>
              <button
                type="button"
                disabled={webhookBusy}
                onClick={() => triggerSimulatedWebhook('DELAYED')}
                className="px-3 py-2.5 text-xs font-medium bg-white border border-[#DFDFDB] hover:bg-[#ECECE9] text-[#92400E] rounded cursor-pointer disabled:opacity-50"
              >
                6. 模擬延遲通知衝突
              </button>
            </div>

            {webhookMessage && (
              <div className="mt-4 p-3 bg-white border border-[#DFDFDB] rounded text-xs text-[#1F1F1E] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#8C2D2D] shrink-0" />
                <span>{webhookMessage}</span>
              </div>
            )}
          </div>

          {/* Webhook Audit Trail */}
          {createdOrder.webhookLogs.length > 0 && (
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-[#5E5E5B] mb-2">
                金流通知處理紀錄（Webhook Ledger）
              </h3>
              <ul className="divide-y divide-[#DFDFDB] border border-[#DFDFDB] rounded text-xs">
                {createdOrder.webhookLogs.map((log) => (
                  <li key={log.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-semibold text-[#1F1F1E]">
                        [{log.eventType}]
                      </span>{' '}
                      <span className="text-[#5E5E5B]">{log.outcomeNote}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#5E5E5B] shrink-0">
                      {log.idempotencyKey}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onGoMemberOrders}
              className="px-5 py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded-md hover:bg-[#6E2020] cursor-pointer"
            >
              前往會員中心查詢訂單與發票
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="px-5 py-2.5 text-sm font-medium bg-white border border-[#DFDFDB] text-[#1F1F1E] rounded-md hover:bg-[#ECECE9] cursor-pointer"
            >
              回到商店首頁
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1F1F1E] mb-3">
          目前「{formatTempLabel(temperature)}」購物車內沒有商品
        </h1>
        <p className="text-sm text-[#5E5E5B] mb-6">請先選購肉品後再進行結帳。</p>
        <button
          type="button"
          onClick={onBackToStore}
          className="px-6 py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded-md cursor-pointer"
        >
          返回商品目錄
        </button>
      </div>
    );
  }

  const totalTwd =
    subtotalTwd +
    (shippingCalc?.available ? shippingCalc.shippingFeeTwd + shippingCalc.remoteSurchargeTwd : 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBackToStore}
        className="inline-flex items-center gap-2 text-sm text-[#5E5E5B] hover:text-[#1F1F1E] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>返回選購</span>
      </button>

      <div className="mb-8 pb-4 border-b border-[#DFDFDB]">
        <p className="text-xs text-[#5E5E5B] mb-1">
          {formatTempLabel(temperature)} 獨立結帳流程 · 私人頁面（noindex）
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1F1E]">
          填寫配送資料、電子發票與付款確認
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Member Authentication Required by Default */}
          {!user ? (
            <div className="bg-white border border-[#DFDFDB] rounded-lg p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#1F1F1E] flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#8C2D2D]" aria-hidden="true" />
                    <span>步驟 1：會員登入（預設登入後結帳）</span>
                  </h2>
                  <p className="text-xs text-[#5E5E5B] mt-1">
                    【模擬會員驗證介面 — 尚未串接正式寄信與認證系統】
                  </p>
                </div>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={handleQuickDemoMember}
                  className="px-3.5 py-2 text-xs font-medium bg-[#F7ECEB] text-[#8C2D2D] border border-[#8C2D2D]/20 rounded hover:bg-[#EDD7D5] whitespace-nowrap cursor-pointer"
                >
                  一鍵以示範會員登入
                </button>
              </div>

              <div className="flex gap-2 mb-4 border-b border-[#DFDFDB] pb-3 text-sm">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`px-3 py-1.5 rounded font-medium cursor-pointer ${
                    authMode === 'login' ? 'bg-[#8C2D2D] text-white' : 'text-[#5E5E5B]'
                  }`}
                >
                  會員登入
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`px-3 py-1.5 rounded font-medium cursor-pointer ${
                    authMode === 'register' ? 'bg-[#8C2D2D] text-white' : 'text-[#5E5E5B]'
                  }`}
                >
                  Email 新註冊
                </button>
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-3">
                {authMode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="chk-auth-name" className="block text-xs font-medium mb-1">
                        姓名 *
                      </label>
                      <input
                        id="chk-auth-name"
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                      />
                    </div>
                    <div>
                      <label htmlFor="chk-auth-phone" className="block text-xs font-medium mb-1">
                        手機號碼
                      </label>
                      <input
                        id="chk-auth-phone"
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <label htmlFor="chk-auth-email" className="block text-xs font-medium mb-1">
                    Email *
                  </label>
                  <input
                    id="chk-auth-email"
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-auth-pw" className="block text-xs font-medium mb-1">
                    密碼（至少 8 碼） *
                  </label>
                  <input
                    id="chk-auth-pw"
                    type="password"
                    required
                    minLength={8}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                {authError && <p className="text-xs text-[#991B1B] font-medium">{authError}</p>}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="px-5 py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] cursor-pointer"
                >
                  {authLoading ? '處理中...' : authMode === 'login' ? '登入繼續結帳' : '註冊並繼續結帳'}
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleCreateOrder} className="space-y-6">
              {/* Authenticated Banner */}
              <div className="bg-white border border-[#DFDFDB] rounded-lg p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#5E5E5B]">已登入結帳會員</div>
                  <div className="text-sm font-semibold text-[#1F1F1E]">
                    {user.name}（{user.email}）
                  </div>
                </div>
                {user.addresses.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {user.addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setRegion(addr.region);
                          setRecipientName(addr.recipientName);
                          setPhone(addr.phone);
                          setPostalCode(addr.postalCode);
                          setAddress(`${addr.cityDistrict}${addr.streetAddress}`);
                        }}
                        className="px-2.5 py-1 text-xs border border-[#DFDFDB] rounded bg-[#F6F6F5] hover:bg-[#ECECE9] cursor-pointer"
                      >
                        帶入：{addr.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Shipping Info */}
              <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
                <h2 className="text-base font-bold text-[#1F1F1E]">
                  收件與低溫配送區域（{formatTempLabel(temperature)}）
                </h2>

                <div>
                  <label htmlFor="chk-region" className="block text-xs font-medium mb-1">
                    配送區域（影響運費、偏遠附加費與可否下單） *
                  </label>
                  <select
                    id="chk-region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as ShippingRegion)}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  >
                    <option value="MAINLAND_NORMAL">台灣本島一般區（示範費率）</option>
                    <option value="MAINLAND_REMOTE">台灣本島偏遠地區（含偏遠附加費示範）</option>
                    <option value="OFFSHORE_ISLAND">台灣離島地區（預設未開通，測試阻斷付款）</option>
                  </select>
                </div>

                {shippingCalc && !shippingCalc.available && (
                  <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded text-xs text-[#991B1B] flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{shippingCalc.blockReason}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="chk-recipient" className="block text-xs font-medium mb-1">
                      收件人姓名 *
                    </label>
                    <input
                      id="chk-recipient"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-phone" className="block text-xs font-medium mb-1">
                      聯絡手機 *
                    </label>
                    <input
                      id="chk-phone"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912-345-678"
                      className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-1">
                    <label htmlFor="chk-zip" className="block text-xs font-medium mb-1">
                      郵遞區號 *
                    </label>
                    <input
                      id="chk-zip"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5] font-mono"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="chk-addr" className="block text-xs font-medium mb-1">
                      收件地址 *
                    </label>
                    <input
                      id="chk-addr"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="縣市、鄉鎮市區、街道門牌樓層"
                      className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="chk-note" className="block text-xs font-medium mb-1">
                    配送備註（選填）
                  </label>
                  <input
                    id="chk-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="例如：管理室代收（須確認具備冷凍/冷藏設備）"
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
              </div>

              {/* E-Invoice Section */}
              <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#1F1F1E]">
                    電子發票設定（模擬串接介面）
                  </h2>
                  <p className="text-xs text-[#5E5E5B] mt-0.5">
                    尚未串接正式電子發票加值中心，開立時將產生模擬字軌號碼。
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { key: 'PERSONAL_MEMBER', label: '個人發票（會員載具）' },
                    { key: 'MOBILE_CARRIER', label: '手機條碼載具' },
                    { key: 'COMPANY_TAX_ID', label: '公司統一編號' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setInvoiceType(opt.key as InvoiceType)}
                      className={`py-2.5 px-3 text-xs font-medium rounded border text-center cursor-pointer ${
                        invoiceType === opt.key
                          ? 'bg-[#8C2D2D] text-white border-[#8C2D2D]'
                          : 'bg-[#F6F6F5] text-[#1F1F1E] border-[#DFDFDB]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {invoiceType === 'MOBILE_CARRIER' && (
                  <div>
                    <label htmlFor="chk-carrier" className="block text-xs font-medium mb-1">
                      手機條碼載具（/ 開頭共 8 碼） *
                    </label>
                    <input
                      id="chk-carrier"
                      required
                      value={carrierCode}
                      onChange={(e) => setCarrierCode(e.target.value.toUpperCase())}
                      placeholder="/AB12345"
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    />
                  </div>
                )}

                {invoiceType === 'COMPANY_TAX_ID' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="chk-taxid" className="block text-xs font-medium mb-1">
                        統一編號（8 碼數字） *
                      </label>
                      <input
                        id="chk-taxid"
                        required
                        maxLength={8}
                        value={companyTaxId}
                        onChange={(e) => setCompanyTaxId(e.target.value)}
                        placeholder="12345678"
                        className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                      />
                    </div>
                    <div>
                      <label htmlFor="chk-taxtitle" className="block text-xs font-medium mb-1">
                        公司抬頭 *
                      </label>
                      <input
                        id="chk-taxtitle"
                        required
                        value={companyTitle}
                        onChange={(e) => setCompanyTitle(e.target.value)}
                        placeholder="〇〇股份有限公司"
                        className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {formError && (
                <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded text-xs text-[#991B1B] font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || calcLoading || !shippingCalc?.available}
                className={`w-full py-3.5 px-6 text-sm font-medium rounded-md transition-colors ${
                  submitting || calcLoading || !shippingCalc?.available
                    ? 'bg-[#DFDFDB] text-[#5E5E5B] cursor-not-allowed'
                    : 'bg-[#8C2D2D] hover:bg-[#6E2020] text-white cursor-pointer'
                }`}
              >
                {submitting
                  ? '建立訂單中...'
                  : !shippingCalc?.available
                    ? '無可用配送方式，不可付款'
                    : `建立訂單並前往模擬信用卡付款（${formatTwd(totalTwd)}）`}
              </button>
            </form>
          )}
        </div>

        {/* Right: Immutable Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#DFDFDB] rounded-lg p-6 lg:sticky lg:top-24 space-y-5">
          <div className="pb-3 border-b border-[#DFDFDB]">
            <h2 className="font-display text-lg font-bold text-[#1F1F1E]">
              結帳明細（{formatTempLabel(temperature)}）
            </h2>
            <p className="text-xs text-[#5E5E5B] mt-0.5">
              成立訂單時將鎖定當下品名、規格與單價快照
            </p>
          </div>

          <ul className="divide-y divide-[#DFDFDB] text-sm">
            {checkoutItems.map(({ product, quantity }) => (
              <li key={product.id} className="py-3 flex justify-between gap-3">
                <div>
                  <div className="font-medium text-[#1F1F1E]">{product.name.replace(/^【示範】/, '')}</div>
                  <div className="text-xs text-[#5E5E5B]">
                    {product.spec.split('/')[0].trim()} × {quantity}
                  </div>
                </div>
                <div className="font-medium tabular-nums shrink-0 text-[#1F1F1E]">
                  {formatTwd(product.priceTwd * quantity)}
                </div>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#DFDFDB] space-y-2 text-sm">
            <div className="flex justify-between text-[#5E5E5B]">
              <span>商品小計</span>
              <span className="tabular-nums">{formatTwd(subtotalTwd)}</span>
            </div>
            <div className="flex justify-between text-[#5E5E5B]">
              <span>{formatRegionLabel(region)} 運費</span>
              <span className="tabular-nums">
                {calcLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin inline" />
                ) : shippingCalc?.available ? (
                  shippingCalc.shippingFeeTwd === 0 ? (
                    '已達免運 (NT$ 0)'
                  ) : (
                    formatTwd(shippingCalc.shippingFeeTwd)
                  )
                ) : (
                  '無可用方式'
                )}
              </span>
            </div>
            {shippingCalc?.available && shippingCalc.remoteSurchargeTwd > 0 && (
              <div className="flex justify-between text-[#92400E]">
                <span>偏遠地區附加費（示範）</span>
                <span className="tabular-nums">
                  {formatTwd(shippingCalc.remoteSurchargeTwd)}
                </span>
              </div>
            )}
            <div className="pt-3 border-t border-[#DFDFDB] flex justify-between text-base font-bold text-[#1F1F1E]">
              <span>應付總金額</span>
              <span className="tabular-nums">{formatTwd(totalTwd)}</span>
            </div>
          </div>

          <p className="text-xs text-[#5E5E5B] leading-relaxed">
            付款方式：信用卡單次付款（目前為可替換模擬介面，尚未連線正式收單銀行／金流商）。
          </p>
        </aside>
      </div>
    </div>
  );
}
