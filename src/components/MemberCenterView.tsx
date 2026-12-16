import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, LogOut, MailCheck, MapPin, Package, Plus, Trash2 } from 'lucide-react';
import type { MemberUser, Order, SavedAddress, ShippingRegion } from '../types/store';
import { apiRequest } from '../lib/api';
import {
  formatDateTime,
  formatInvoiceStatus,
  formatInvoiceType,
  formatPaymentStatus,
  formatRegionLabel,
  formatShipmentStatus,
  formatTempLabel,
  formatTwd,
} from '../lib/formatters';

interface MemberCenterViewProps {
  user: MemberUser | null;
  onAuthSuccess: (token: string, user: MemberUser) => void;
  onUserUpdate: (user: MemberUser) => void;
  onLogout: () => void;
  onBackToStore: () => void;
}

export function MemberCenterView({
  user,
  onAuthSuccess,
  onUserUpdate,
  onLogout,
  onBackToStore,
}: MemberCenterViewProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Simulated Verification & Reset tokens
  const [simVerifyToken, setSimVerifyToken] = useState('');
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [simResetTokenHint, setSimResetTokenHint] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Member Center Tabs
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Address Form
  const [addrLabel, setAddrLabel] = useState('');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrZip, setAddrZip] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrRegion, setAddrRegion] = useState<ShippingRegion>('MAINLAND_NORMAL');
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileFeedback, setProfileFeedback] = useState('');

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone);
      loadOrders();
    } else {
      setOrders([]);
    }
  }, [user]);

  const loadOrders = async () => {
    setOrdersLoading(true);
    try {
      const res = await apiRequest<{ orders: Order[] }>('/api/member/orders');
      setOrders([...res.orders].sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleDemoMemberLogin = async () => {
    setAuthError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: MemberUser }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ accountType: 'MEMBER' }),
      });
      onAuthSuccess(res.token, res.user);
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : '登入失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginOrRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setLoading(true);
    try {
      if (authTab === 'login') {
        const res = await apiRequest<{ token: string; user: MemberUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onAuthSuccess(res.token, res.user);
      } else if (authTab === 'register') {
        const res = await apiRequest<{
          token: string;
          user: MemberUser;
          simulatedVerificationToken: string;
          notice: string;
        }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, name, phone }),
        });
        setSimVerifyToken(res.simulatedVerificationToken);
        setAuthMessage(res.notice);
        onAuthSuccess(res.token, res.user);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '操作失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; simulatedResetToken?: string }>(
        '/api/auth/request-reset',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        }
      );
      setAuthMessage(res.message);
      if (res.simulatedResetToken) {
        setSimResetTokenHint(res.simulatedResetToken);
        setResetTokenInput(res.simulatedResetToken);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '申請重設失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/confirm-reset', {
        method: 'POST',
        body: JSON.stringify({ email, token: resetTokenInput, newPassword }),
      });
      setAuthMessage(res.message);
      setAuthTab('login');
      setSimResetTokenHint('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '重設密碼失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!user) return;
    const tokenToUse = simVerifyToken || user.verificationToken || '';
    try {
      const res = await apiRequest<{ user: MemberUser; message: string }>('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email: user.email, token: tokenToUse }),
      });
      onUserUpdate(res.user);
      setProfileFeedback(res.message);
    } catch (err) {
      setProfileFeedback(err instanceof Error ? err.message : '驗證失敗');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileFeedback('');
    try {
      const res = await apiRequest<{ user: MemberUser }>('/api/member/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      onUserUpdate(res.user);
      setProfileFeedback('會員基本資料已更新。');
    } catch (err) {
      setProfileFeedback(err instanceof Error ? err.message : '更新失敗');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const newAddr: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel || '常用地址',
      recipientName: addrName,
      phone: addrPhone,
      postalCode: addrZip,
      cityDistrict: addrDistrict,
      streetAddress: addrStreet,
      region: addrRegion,
      isDefault: user.addresses.length === 0,
    };
    const nextAddresses = [...user.addresses, newAddr];
    const res = await apiRequest<{ user: MemberUser }>('/api/member/profile', {
      method: 'PUT',
      body: JSON.stringify({ addresses: nextAddresses }),
    });
    onUserUpdate(res.user);
    setAddrLabel('');
    setAddrName('');
    setAddrPhone('');
    setAddrZip('');
    setAddrDistrict('');
    setAddrStreet('');
  };

  const handleDeleteAddress = async (addrId: string) => {
    if (!user) return;
    const nextAddresses = user.addresses.filter((a) => a.id !== addrId);
    const res = await apiRequest<{ user: MemberUser }>('/api/member/profile', {
      method: 'PUT',
      body: JSON.stringify({ addresses: nextAddresses }),
    });
    onUserUpdate(res.user);
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 sm:p-8">
          <div className="mb-5 pb-4 border-b border-[#DFDFDB]">
            <p className="text-xs text-[#5E5E5B] mb-1">
              模擬 Email 會員系統（尚未串接正式驗證寄信，不可視為正式上線服務）· noindex
            </p>
            <h1 className="font-display text-2xl font-bold text-[#1F1F1E]">會員中心登入與註冊</h1>
          </div>

          <div className="p-3.5 bg-[#ECECE9] border border-[#DFDFDB] rounded mb-6 flex items-center justify-between gap-3">
            <div className="text-xs text-[#1F1F1E]">
              快速測試驗收？可使用預先建立的示範會員（含兩筆常用地址與歷史訂單）。
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoMemberLogin}
              className="px-3.5 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] whitespace-nowrap cursor-pointer"
            >
              示範會員一鍵登入
            </button>
          </div>

          <div className="flex gap-2 mb-5 border-b border-[#DFDFDB] pb-3 text-sm">
            {[
              { key: 'login', label: '會員登入' },
              { key: 'register', label: 'Email 註冊' },
              { key: 'reset', label: '忘記／重設密碼' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setAuthTab(t.key as 'login' | 'register' | 'reset');
                  setAuthError('');
                }}
                className={`px-3 py-1.5 rounded font-medium cursor-pointer ${
                  authTab === t.key ? 'bg-[#8C2D2D] text-white' : 'text-[#5E5E5B] hover:text-[#1F1F1E]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {authTab !== 'reset' ? (
            <form onSubmit={handleLoginOrRegister} className="space-y-4">
              {authTab === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="mem-reg-name" className="block text-xs font-medium mb-1">
                      姓名 *
                    </label>
                    <input
                      id="mem-reg-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="mem-reg-phone" className="block text-xs font-medium mb-1">
                      手機號碼
                    </label>
                    <input
                      id="mem-reg-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="mem-email" className="block text-xs font-medium mb-1">
                  Email *
                </label>
                <input
                  id="mem-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                />
              </div>

              <div>
                <label htmlFor="mem-pw" className="block text-xs font-medium mb-1">
                  密碼（至少 8 個字元） *
                </label>
                <input
                  id="mem-pw"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                />
              </div>

              {authError && <p className="text-xs text-[#991B1B] font-medium">{authError}</p>}
              {authMessage && <p className="text-xs text-[#8C2D2D] font-medium">{authMessage}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] cursor-pointer"
              >
                {loading ? '處理中...' : authTab === 'login' ? '登入會員中心' : '註冊帳號'}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <form onSubmit={handleRequestReset} className="space-y-3">
                <div>
                  <label htmlFor="rst-email" className="block text-xs font-medium mb-1">
                    註冊 Email *
                  </label>
                  <input
                    id="rst-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
                >
                  產生模擬重設代碼
                </button>
              </form>

              {simResetTokenHint && (
                <div className="p-3 bg-[#F7ECEB] border border-[#8C2D2D]/20 rounded text-xs text-[#1F1F1E]">
                  模擬重設代碼已自動產生：<span className="font-mono font-bold">{simResetTokenHint}</span>
                </div>
              )}

              <form onSubmit={handleConfirmReset} className="space-y-3 pt-4 border-t border-[#DFDFDB]">
                <div>
                  <label htmlFor="rst-token" className="block text-xs font-medium mb-1">
                    重設代碼 *
                  </label>
                  <input
                    id="rst-token"
                    required
                    value={resetTokenInput}
                    onChange={(e) => setResetTokenInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                <div>
                  <label htmlFor="rst-newpw" className="block text-xs font-medium mb-1">
                    新密碼（至少 8 碼） *
                  </label>
                  <input
                    id="rst-newpw"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                  />
                </div>
                {authError && <p className="text-xs text-[#991B1B] font-medium">{authError}</p>}
                {authMessage && <p className="text-xs text-[#8C2D2D] font-medium">{authMessage}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
                >
                  確認重設密碼
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#5E5E5B] mb-1">
            會員中心（模擬驗證環境） · {user.email}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#1F1F1E] flex items-center gap-3">
            <span>{user.name}</span>
            <span className="text-xs font-sans font-medium text-[#5E5E5B]">
              {user.emailVerified ? 'Email 已驗證（模擬）' : 'Email 尚未驗證'}
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!user.emailVerified && (
            <button
              type="button"
              onClick={handleVerifyEmail}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#F7ECEB] text-[#8C2D2D] border border-[#8C2D2D]/20 rounded cursor-pointer"
            >
              <MailCheck className="w-4 h-4" />
              <span>點擊完成模擬信箱驗證</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToStore}
            className="px-4 py-2 text-xs font-medium border border-[#DFDFDB] rounded hover:bg-[#ECECE9] cursor-pointer"
          >
            回商店逛逛
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#DFDFDB] text-[#5E5E5B] hover:text-[#1F1F1E] rounded cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>登出</span>
          </button>
        </div>
      </div>

      {profileFeedback && (
        <div className="p-3 bg-[#F7ECEB] border border-[#8C2D2D]/20 rounded text-xs text-[#8C2D2D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{profileFeedback}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#DFDFDB] pb-3">
        {[
          { key: 'orders', label: `歷史訂單與配送查詢 (${orders.length})`, icon: Package },
          { key: 'addresses', label: `收件資料管理 (${user.addresses.length})`, icon: MapPin },
          { key: 'profile', label: '基本資料維護', icon: KeyRound },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as 'orders' | 'addresses' | 'profile')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-[#8C2D2D] text-white'
                  : 'text-[#5E5E5B] hover:text-[#1F1F1E] hover:bg-[#ECECE9]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          {ordersLoading ? (
            <div className="p-8 text-center text-sm text-[#5E5E5B]">讀取訂單紀錄中...</div>
          ) : orders.length === 0 ? (
            <div className="p-10 bg-white border border-[#DFDFDB] rounded-lg text-center text-sm text-[#5E5E5B]">
              尚無歷史訂單紀錄。
            </div>
          ) : (
            orders.map((order) => {
              const pay = formatPaymentStatus(order.paymentStatus);
              const inv = formatInvoiceStatus(order.invoice.status);
              const ship = formatShipmentStatus(order.shipment.status);
              return (
                <article
                  key={order.id}
                  className="bg-white border border-[#DFDFDB] rounded-lg p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#DFDFDB]">
                    <div>
                      <div className="text-xs text-[#5E5E5B] flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-[#1F1F1E]">
                          {order.orderNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTempLabel(order.temperature)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateTime(order.createdAt)}</span>
                      </div>
                      <p className="text-xs text-[#5E5E5B] mt-1">
                        {order.items.map(item => item.productNameSnapshot.replace(/^【示範】/, '') + ' × ' + item.quantity).join('、')}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-[#1F1F1E] tabular-nums">
                        {formatTwd(order.totalTwd)}
                      </div>
                      {order.refundedAmountTwd > 0 && (
                        <div className="text-xs text-[#92400E] tabular-nums">
                          已退款 {formatTwd(order.refundedAmountTwd)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Separate Statuses */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#F6F6F5] p-3.5 rounded border border-[#DFDFDB]">
                    <div>
                      <span className="text-[#5E5E5B] block">付款狀態</span>
                      <span className="font-semibold text-[#1F1F1E]">{pay.label}</span>
                    </div>
                    <div>
                      <span className="text-[#5E5E5B] block">電子發票（{formatInvoiceType(order.invoice.type)}）</span>
                      <span className="font-semibold text-[#1F1F1E]">
                        {inv.label}
                        {order.invoice.invoiceNumber ? ` · ${order.invoice.invoiceNumber}` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5E5E5B] block">配送狀態與追蹤碼</span>
                      <span className="font-semibold text-[#1F1F1E]">
                        {ship.label}
                        {order.shipment.trackingNumber ? ` · ${order.shipment.trackingNumber}` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Snapshot Line Items */}
                  <ul className="divide-y divide-[#DFDFDB] text-sm">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="py-2.5 flex justify-between gap-4">
                        <div>
                          <div className="font-medium text-[#1F1F1E]">{item.productNameSnapshot}</div>
                          <div className="text-xs text-[#5E5E5B]">
                            快照規格：{item.specSnapshot} · 成交單價 {formatTwd(item.unitPriceTwdSnapshot)} × {item.quantity}
                          </div>
                        </div>
                        <div className="font-medium tabular-nums shrink-0">
                          {formatTwd(item.lineTotalTwd)}
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2 border-t border-[#DFDFDB] text-xs text-[#5E5E5B] flex flex-wrap justify-between gap-2">
                    <span>
                      收件：{order.shipment.recipientName} / {order.shipment.phone} /{' '}
                      {order.shipment.postalCode} {order.shipment.address}
                    </span>
                    <span className="tabular-nums">
                      運費 {formatTwd(order.shippingFeeTwd)}
                      {order.remoteSurchargeTwd > 0
                        ? ` ＋ 偏遠加價 ${formatTwd(order.remoteSurchargeTwd)}`
                        : ''}
                    </span>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Addresses */}
      {activeTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {user.addresses.length === 0 ? (
              <div className="p-8 bg-white border border-[#DFDFDB] rounded-lg text-sm text-[#5E5E5B]">
                尚未儲存常用收件資料。
              </div>
            ) : (
              user.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-white border border-[#DFDFDB] rounded-lg p-4 flex items-start justify-between gap-4"
                >
                  <div className="text-sm">
                    <div className="font-semibold text-[#1F1F1E] mb-1">
                      {addr.label} · {formatRegionLabel(addr.region)}
                    </div>
                    <div className="text-xs text-[#5E5E5B]">
                      {addr.recipientName} / {addr.phone}
                    </div>
                    <div className="text-xs text-[#5E5E5B] mt-0.5">
                      {addr.postalCode} {addr.cityDistrict}
                      {addr.streetAddress}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="inline-flex items-center gap-1 text-xs text-[#5E5E5B] hover:text-[#991B1B] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>刪除</span>
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-5 bg-white border border-[#DFDFDB] rounded-lg p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-[#1F1F1E] flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>新增常用收件地址</span>
            </h2>
            <div>
              <label htmlFor="addr-label" className="block text-xs font-medium mb-1">
                標籤（如：住家、公司） *
              </label>
              <input
                id="addr-label"
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
              />
            </div>
            <div>
              <label htmlFor="addr-region" className="block text-xs font-medium mb-1">
                配送區域類型 *
              </label>
              <select
                id="addr-region"
                value={addrRegion}
                onChange={(e) => setAddrRegion(e.target.value as ShippingRegion)}
                className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
              >
                <option value="MAINLAND_NORMAL">台灣本島一般區</option>
                <option value="MAINLAND_REMOTE">台灣本島偏遠地區</option>
                <option value="OFFSHORE_ISLAND">台灣離島地區</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="addr-name" className="block text-xs font-medium mb-1">
                  收件人 *
                </label>
                <input
                  id="addr-name"
                  required
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                />
              </div>
              <div>
                <label htmlFor="addr-phone" className="block text-xs font-medium mb-1">
                  手機 *
                </label>
                <input
                  id="addr-phone"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="addr-zip" className="block text-xs font-medium mb-1">
                  郵遞區號 *
                </label>
                <input
                  id="addr-zip"
                  required
                  value={addrZip}
                  onChange={(e) => setAddrZip(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                />
              </div>
              <div className="col-span-2">
                <label htmlFor="addr-dist" className="block text-xs font-medium mb-1">
                  縣市行政區 *
                </label>
                <input
                  id="addr-dist"
                  required
                  value={addrDistrict}
                  onChange={(e) => setAddrDistrict(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="addr-street" className="block text-xs font-medium mb-1">
                詳細街道門牌 *
              </label>
              <input
                id="addr-street"
                required
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] cursor-pointer"
            >
              儲存地址
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Profile */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#1F1F1E]">會員基本資料</h2>
          <div>
            <label className="block text-xs font-medium mb-1 text-[#5E5E5B]">Email（帳號識別）</label>
            <input
              disabled
              value={user.email}
              className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#ECECE9] text-[#5E5E5B]"
            />
          </div>
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium mb-1">
              姓名 *
            </label>
            <input
              id="prof-name"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium mb-1">
              聯絡電話
            </label>
            <input
              id="prof-phone"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DFDFDB] rounded bg-[#F6F6F5]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded hover:bg-[#6E2020] cursor-pointer"
          >
            儲存資料
          </button>
        </form>
      )}
    </div>
  );
}
