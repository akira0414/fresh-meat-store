export type TemperatureZone = 'FROZEN' | 'CHILLED';

export type ShippingRegion = 'MAINLAND_NORMAL' | 'MAINLAND_REMOTE' | 'OFFSHORE_ISLAND';

export type AdminRole = 'STORE_OWNER' | 'OPERATIONS' | 'CS_STAFF';

export type UserRole = 'MEMBER' | AdminRole;

export type PaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'DELAYED_CONFLICT'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export type InvoiceType = 'PERSONAL_MEMBER' | 'MOBILE_CARRIER' | 'COMPANY_TAX_ID';

export type InvoiceStatus =
  | 'NOT_ISSUED'
  | 'ISSUED'
  | 'ISSUE_FAILED'
  | 'VOIDED'
  | 'ALLOWANCE_ISSUED'
  | 'MANUAL_REQUIRED';

export type ShipmentStatus =
  | 'UNFULFILLED'
  | 'PREPARING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PhotoStatus = 'DEMO_PHOTO' | 'PENDING_SHOOT';

export type CutIllustrationKey =
  | 'beef_ribeye'
  | 'beef_shortrib'
  | 'beef_sirloin'
  | 'beef_brisket'
  | 'beef_tendon'
  | 'pork_belly'
  | 'pork_collar'
  | 'pork_tenderloin'
  | 'pork_rib'
  | 'chicken_breast'
  | 'chicken_thigh'
  | 'duck_breast'
  | 'lamb_rack'
  | 'beef_patty'
  | 'pork_sausage';

export interface ProductCategory {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  categoryId: string;
  categoryName: string;
  temperature: TemperatureZone;
  spec: string;
  priceTwd: number;
  isDemoPrice: boolean;
  origin: string;
  storageMethod: string;
  stock: number;
  active: boolean;
  isDemo: boolean;
  photoStatus: PhotoStatus;
  imageUrl: string;
  imageAlt: string;
  cutIllustrationKey: CutIllustrationKey;
  description: string;
  cookingTip: string;
  seoTitle: string;
  seoDescription: string;
  canonicalPath: string;
  updatedAt: string;
}

export interface ShippingRule {
  id: string;
  region: ShippingRegion;
  regionLabel: string;
  temperature: TemperatureZone;
  carrierLabel: string;
  baseFeeTwd: number;
  freeThresholdTwd: number | null;
  remoteSurchargeTwd: number;
  enabled: boolean;
  isPendingConfirmation: boolean;
  note: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  postalCode: string;
  cityDistrict: string;
  streetAddress: string;
  region: ShippingRegion;
  isDefault: boolean;
}

export interface MemberUser {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  emailVerified: boolean;
  verificationToken?: string;
  resetToken?: string;
  addresses: SavedAddress[];
  createdAt: string;
}

export interface OrderItemSnapshot {
  productId: string;
  slug: string;
  sku: string;
  productNameSnapshot: string;
  specSnapshot: string;
  originSnapshot: string;
  storageSnapshot: string;
  temperatureSnapshot: TemperatureZone;
  unitPriceTwdSnapshot: number;
  quantity: number;
  lineTotalTwd: number;
}

export interface OrderInvoice {
  type: InvoiceType;
  carrierCode?: string;
  companyTaxId?: string;
  companyTitle?: string;
  status: InvoiceStatus;
  invoiceNumber?: string;
  issuedAt?: string;
  failureReason?: string;
  allowanceAmountTwd?: number;
  allowanceNumber?: string;
  manualNote?: string;
}

export interface OrderShipment {
  status: ShipmentStatus;
  carrier: string;
  trackingNumber: string;
  shippedAt?: string;
  deliveredAt?: string;
  region: ShippingRegion;
  regionLabel: string;
  recipientName: string;
  phone: string;
  postalCode: string;
  address: string;
}

export interface OrderRefundRecord {
  id: string;
  amountTwd: number;
  type: 'FULL' | 'PARTIAL';
  reason: string;
  restoredStock: boolean;
  invoiceAction: 'VOID' | 'ALLOWANCE' | 'MANUAL' | 'NONE';
  createdBy: string;
  createdAt: string;
}

export interface WebhookLog {
  id: string;
  idempotencyKey: string;
  transactionId: string;
  eventType: 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'TIMEOUT' | 'DUPLICATE' | 'DELAYED';
  outcomeNote: string;
  ignoredAsDuplicate: boolean;
  receivedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  memberId: string;
  memberEmail: string;
  temperature: TemperatureZone;
  items: OrderItemSnapshot[];
  subtotalTwd: number;
  shippingFeeTwd: number;
  remoteSurchargeTwd: number;
  totalTwd: number;
  refundedAmountTwd: number;
  paymentStatus: PaymentStatus;
  paymentMethodLabel: string;
  gatewayTransactionId?: string;
  stockDeducted: boolean;
  invoice: OrderInvoice;
  shipment: OrderShipment;
  refunds: OrderRefundRecord[];
  webhookLogs: WebhookLog[];
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryLedgerEntry {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  delta: number;
  balanceAfter: number;
  reasonType: 'ORDER_DEDUCT' | 'REFUND_RESTORE' | 'ADMIN_ADJUST' | 'INITIAL_SEED';
  referenceId: string;
  operatorEmail: string;
  note: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  detail: string;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface CmsContent {
  brandName: string;
  brandStatusNote: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  heroImageAlt: string;
  brandIntroTitle: string;
  brandIntroBody: string;
  deliverySummary: string;
  customerServiceHours: string;
  customerServiceEmail: string;
  customerServicePhone: string;
  customerServiceLine: string;
  shoppingPolicy: string;
  privacyPolicy: string;
  afterSalesPolicy: string;
  faqs: FaqItem[];
  seoSiteTitle: string;
  seoSiteDescription: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}
