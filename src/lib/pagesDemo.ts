import { INITIAL_CATEGORIES, INITIAL_CMS, INITIAL_PRODUCTS, INITIAL_SHIPPING_RULES } from '../data/seedData';
import type { MemberUser, Order, Product, ShippingRegion, TemperatureZone, UserRole } from '../types/store';

const key = 'fresh-meat-pages-demo-v1';
interface DemoState { products: Product[]; orders: Order[]; members: MemberUser[]; }
const stamp = () => new Date().toISOString();
const roles: UserRole[] = ['MEMBER', 'STORE_OWNER', 'OPERATIONS'];
function initialState(): DemoState {
  return { products: structuredClone(INITIAL_PRODUCTS), orders: [], members: roles.map(role => ({
    id: `pages-${role}`, role, email: `${role.toLowerCase()}@example.invalid`,
    name: role === 'MEMBER' ? '展示會員' : role === 'STORE_OWNER' ? '展示店長' : '展示營運人員',
    phone: '0900000000', emailVerified: true, createdAt: stamp(), addresses: [{
      id: 'demo-address', label: '展示地址，非實際配送', recipientName: '展示會員', phone: '0900000000',
      postalCode: '100', cityDistrict: '展示城市', streetAddress: '展示地址，請勿填寫真實個資',
      region: 'MAINLAND_NORMAL', isDefault: true,
    }],
  })) };
}
let state: DemoState = (() => {
  try { const raw = sessionStorage.getItem(key); if (raw) { const parsed = JSON.parse(raw); if (Array.isArray(parsed.products) && Array.isArray(parsed.orders) && Array.isArray(parsed.members)) return parsed; } } catch {}
  return initialState();
})();
function save() { try { sessionStorage.setItem(key, JSON.stringify(state)); } catch {} }
function userFor(token: string | null) { return state.members.find(member => token === `pages-${member.role}`) || null; }
function shipping(region: ShippingRegion, temperature: TemperatureZone, subtotal: number) {
  const rule = INITIAL_SHIPPING_RULES.find(rule => rule.region === region && rule.temperature === temperature) || null;
  const available = !!rule?.enabled;
  return { available, rule, shippingFeeTwd: available && rule ? rule.freeThresholdTwd !== null && subtotal >= rule.freeThresholdTwd ? 0 : rule.baseFeeTwd : 0,
    remoteSurchargeTwd: available && rule ? rule.remoteSurchargeTwd : 0,
    freeShippingRemainingTwd: rule?.freeThresholdTwd !== null && rule?.freeThresholdTwd !== undefined && subtotal < rule.freeThresholdTwd ? rule.freeThresholdTwd - subtotal : null,
    ...(!available ? { blockReason: '此地區與溫層未開通配送；目前僅為展示試算。' } : {}),
  };
}
// Read-only examples for the dashboard. Keep member history and checkout stock independent.
const previewOrders: Order[] = INITIAL_PRODUCTS.slice(0, 2).map((p, index) => {
  const createdAt = new Date(Date.now() - (index + 1) * 3600000).toISOString();
  const region = 'MAINLAND_NORMAL';
  const { rule, shippingFeeTwd, remoteSurchargeTwd } = shipping(region, p.temperature, p.priceTwd);
  return {
    id: 'sample-' + index, orderNumber: 'DEMO-00' + (index + 1),
    memberId: 'preview', memberEmail: 'demo@example.invalid', temperature: p.temperature,
    items: [{ productId: p.id, slug: p.slug, sku: p.sku, productNameSnapshot: p.name,
      specSnapshot: p.spec, originSnapshot: p.origin, storageSnapshot: p.storageMethod,
      temperatureSnapshot: p.temperature, unitPriceTwdSnapshot: p.priceTwd, quantity: 1, lineTotalTwd: p.priceTwd }],
    subtotalTwd: p.priceTwd, shippingFeeTwd, remoteSurchargeTwd,
    totalTwd: p.priceTwd + shippingFeeTwd + remoteSurchargeTwd, refundedAmountTwd: 0,
    paymentStatus: 'PAID', paymentMethodLabel: '模擬付款', stockDeducted: true,
    invoice: index ? { type: 'PERSONAL_MEMBER', status: 'ISSUE_FAILED', failureReason: '示範情境：開立服務逾時' }
      : { type: 'PERSONAL_MEMBER', status: 'ISSUED', invoiceNumber: 'DEMO-001' },
    shipment: { status: index ? 'SHIPPED' : 'PREPARING', carrier: rule?.carrierLabel ?? '',
      trackingNumber: index ? 'DEMO-002' : '', region, regionLabel: rule?.regionLabel ?? '',
      recipientName: '展示會員', phone: '0900000000', postalCode: '100', address: '範例地址' },
    refunds: [], webhookLogs: [], note: '展示訂單', createdAt, updatedAt: createdAt,
  };
});

export async function demoRequest(url: string, options: RequestInit, token: string | null): Promise<unknown> {
  const method = options.method || 'GET';
  const body = options.body ? JSON.parse(String(options.body)) : {};
  const user = userFor(token);
  const clone = <T,>(value: T): T => structuredClone(value);
  if (url === '/api/store/bootstrap') return clone({ categories: INITIAL_CATEGORIES, cms: INITIAL_CMS, products: state.products.filter(p => p.active), shippingRules: INITIAL_SHIPPING_RULES });
  if (url === '/api/auth/me') return clone({ user });
  if (url === '/api/auth/demo-session') {
    const selected = state.members.find(member => member.role === body.accountType);
    if (!selected) throw new Error('請選擇有效的展示角色。');
    return clone({ token: `pages-${selected.role}`, user: selected });
  }
  if (url === '/api/auth/logout') return { ok: true };
  if (url.startsWith('/api/auth/')) throw new Error('線上展示不建立真實帳號或寄送郵件，請使用「示範會員一鍵登入」。完整功能請在本機執行。');
  if (url === '/api/shipping/calculate') return clone(shipping(body.region, body.temperature, body.subtotalTwd));
  if (!user) throw new Error('請先使用展示角色登入。');
  if (url === '/api/member/orders') return clone({ orders: state.orders.filter(order => order.memberId === user.id) });
  if (url === '/api/member/profile' && method === 'PUT') {
    if (typeof body.name === 'string') user.name = body.name;
    if (typeof body.phone === 'string') user.phone = body.phone;
    if (Array.isArray(body.addresses)) user.addresses = body.addresses;
    save(); return clone({ user });
  }
  if (url === '/api/admin/overview' && user.role !== 'MEMBER') return clone({ categories: INITIAL_CATEGORIES, cms: INITIAL_CMS, products: state.products, shippingRules: INITIAL_SHIPPING_RULES, orders: [...state.orders, ...previewOrders], members: state.members, inventoryLedger: [], auditLogs: [] });
  if (url.startsWith('/api/admin/')) throw new Error('GitHub Pages 後台為唯讀展示。商品上架、圖片上傳及營運管理請在本機完整版操作。');
  if (url === '/api/orders' && method === 'POST') {
    if (!Array.isArray(body.items) || !body.items.length) throw new Error('購物車內沒有商品。');
    const quantities = new Map<string, number>();
    for (const item of body.items) {
      if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) throw new Error('數量須為正整數。');
      quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    }
    const items = [...quantities].map(([id, quantity]) => {
      const product = state.products.find(p => p.id === id && p.active);
      if (!product || product.temperature !== body.temperature || product.stock < quantity) throw new Error('請確認商品溫層與可售庫存。');
      return { productId: id, slug: product.slug, sku: product.sku, productNameSnapshot: product.name,
        specSnapshot: product.spec, originSnapshot: product.origin, storageSnapshot: product.storageMethod,
        temperatureSnapshot: product.temperature, unitPriceTwdSnapshot: product.priceTwd, quantity, lineTotalTwd: quantity * product.priceTwd };
    });
    const subtotalTwd = items.reduce((sum, item) => sum + item.lineTotalTwd, 0);
    const calc = shipping(body.shippingInfo?.region, body.temperature, subtotalTwd);
    if (!calc.available || !calc.rule) throw new Error('無可用配送方式。');
    if (!body.shippingInfo?.recipientName?.trim() || !body.shippingInfo?.phone?.trim() || !body.shippingInfo?.postalCode?.trim() || !body.shippingInfo?.address?.trim()) throw new Error('請填寫展示用收件資料。');
    if (!['PERSONAL_MEMBER', 'MOBILE_CARRIER', 'COMPANY_TAX_ID'].includes(body.invoiceInfo?.type)) throw new Error('請選擇發票方式。');
    if (body.invoiceInfo.type === 'MOBILE_CARRIER' && !/^\/[0-9A-Z.+\-]{7}$/.test(body.invoiceInfo.carrierCode || '')) throw new Error('手機載具格式錯誤。');
    if (body.invoiceInfo.type === 'COMPANY_TAX_ID' && (!/^\d{8}$/.test(body.invoiceInfo.companyTaxId || '') || !body.invoiceInfo.companyTitle?.trim())) throw new Error('請填寫展示用統編與抬頭。');
    const order: Order = { id: crypto.randomUUID(), orderNumber: `PAGES-${Date.now()}`, memberId: user.id, memberEmail: user.email,
      temperature: body.temperature, items, subtotalTwd, shippingFeeTwd: calc.shippingFeeTwd, remoteSurchargeTwd: calc.remoteSurchargeTwd,
      totalTwd: subtotalTwd + calc.shippingFeeTwd + calc.remoteSurchargeTwd, refundedAmountTwd: 0, paymentStatus: 'PENDING',
      paymentMethodLabel: 'GitHub Pages 瀏覽器模擬，無實際扣款', stockDeducted: false,
      invoice: { ...body.invoiceInfo, status: 'NOT_ISSUED' },
      shipment: { status: 'UNFULFILLED', carrier: calc.rule.carrierLabel, trackingNumber: '', region: body.shippingInfo.region,
        regionLabel: calc.rule.regionLabel, recipientName: body.shippingInfo.recipientName, phone: body.shippingInfo.phone,
        postalCode: body.shippingInfo.postalCode, address: body.shippingInfo.address },
      refunds: [], webhookLogs: [], note: body.note || '', createdAt: stamp(), updatedAt: stamp() };
    state.orders.unshift(order); save(); return clone({ order });
  }
  if (url === '/api/payments/webhook-simulate' && method === 'POST') {
    const order = state.orders.find(order => order.id === body.orderId && order.memberId === user.id);
    if (!order) throw new Error('找不到展示訂單。');
    const outcome = body.outcome;
    if (!['SUCCESS', 'FAILED', 'CANCELLED', 'TIMEOUT', 'DUPLICATE', 'DELAYED'].includes(outcome)) throw new Error('展示情境無效。');
    let message = '已更新此分頁的展示訂單，未連線金流或發票服務。';
    if (outcome === 'DUPLICATE' || order.paymentStatus === 'PAID') message = '重複通知已忽略，未重複扣庫存或開票。';
    else if (outcome === 'DELAYED' || (outcome === 'SUCCESS' && ['FAILED', 'CANCELLED', 'EXPIRED', 'DELAYED_CONFLICT'].includes(order.paymentStatus))) order.paymentStatus = 'DELAYED_CONFLICT';
    else if (outcome === 'SUCCESS') {
      if (order.items.some(item => !state.products.some(p => p.id === item.productId && p.stock >= item.quantity))) order.paymentStatus = 'DELAYED_CONFLICT';
      else {
        for (const item of order.items) state.products.find(p => p.id === item.productId)!.stock -= item.quantity;
        order.stockDeducted = true; order.paymentStatus = 'PAID'; order.shipment.status = 'PREPARING';
        order.invoice.status = body.simulateInvoiceFailure ? 'ISSUE_FAILED' : 'ISSUED';
        order.invoice.invoiceNumber = body.simulateInvoiceFailure ? undefined : `DEMO-${Date.now()}`;
      }
    } else order.paymentStatus = outcome === 'TIMEOUT' ? 'EXPIRED' : outcome;
    order.webhookLogs.unshift({ id: crypto.randomUUID(), idempotencyKey: `pages-${Date.now()}`, transactionId: `DEMO-${order.id}`,
      eventType: outcome, outcomeNote: message, ignoredAsDuplicate: outcome === 'DUPLICATE', receivedAt: stamp() });
    order.updatedAt = stamp(); save(); return clone({ order, message });
  }
  throw new Error('此功能請在本機完整版本操作。');
}
export function demoExport(url: string): string {
  const type = url.split('/').pop();
  const rows: unknown[][] = type === 'orders' ? [['展示訂單編號', '狀態', '示範金額'], ...state.orders.map(o => [o.orderNumber, o.paymentStatus, o.totalTwd])]
    : type === 'members' ? [['展示角色', '展示名稱'], ...state.members.map(m => [m.role, m.name])]
    : [['展示 SKU', '示範庫存'], ...state.products.map(p => [p.sku, p.stock])];
  return rows.map(row => row.map(value => `"${String(value).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`).join(',')).join('\r\n');
}
