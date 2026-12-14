import type {
  InvoiceStatus,
  InvoiceType,
  PaymentStatus,
  ShipmentStatus,
  ShippingRegion,
  TemperatureZone,
  UserRole,
} from '../types/store';

export function formatTwd(amount: number): string {
  return `NT$ ${Math.round(amount).toLocaleString('zh-TW')}`;
}

export function formatTempLabel(temp: TemperatureZone): string {
  return temp === 'FROZEN' ? '冷凍 -18°C' : '冷藏 0–4°C';
}

export function formatRegionLabel(region: ShippingRegion): string {
  switch (region) {
    case 'MAINLAND_NORMAL':
      return '台灣本島一般區';
    case 'MAINLAND_REMOTE':
      return '台灣本島偏遠地區';
    case 'OFFSHORE_ISLAND':
      return '台灣離島地區';
  }
}

export function formatPaymentStatus(status: PaymentStatus): {
  label: string;
  tone: 'neutral' | 'success' | 'warning' | 'danger';
} {
  switch (status) {
    case 'PENDING':
      return { label: '待付款核實', tone: 'warning' };
    case 'PAID':
      return { label: '已核實付款', tone: 'success' };
    case 'FAILED':
      return { label: '付款失敗', tone: 'danger' };
    case 'CANCELLED':
      return { label: '已取消交易', tone: 'neutral' };
    case 'EXPIRED':
      return { label: '付款逾時', tone: 'neutral' };
    case 'DELAYED_CONFLICT':
      return { label: '延遲通知待核對', tone: 'danger' };
    case 'PARTIALLY_REFUNDED':
      return { label: '部分退款', tone: 'warning' };
    case 'REFUNDED':
      return { label: '已全額退款', tone: 'neutral' };
  }
}

export function formatInvoiceType(type: InvoiceType): string {
  switch (type) {
    case 'PERSONAL_MEMBER':
      return '個人電子發票（會員載具）';
    case 'MOBILE_CARRIER':
      return '手機條碼載具';
    case 'COMPANY_TAX_ID':
      return '公司統一編號發票';
  }
}

export function formatInvoiceStatus(status: InvoiceStatus): {
  label: string;
  tone: 'neutral' | 'success' | 'warning' | 'danger';
} {
  switch (status) {
    case 'NOT_ISSUED':
      return { label: '尚未開立', tone: 'neutral' };
    case 'ISSUED':
      return { label: '已開立（模擬）', tone: 'success' };
    case 'ISSUE_FAILED':
      return { label: '開立失敗待重試', tone: 'danger' };
    case 'VOIDED':
      return { label: '已作廢', tone: 'neutral' };
    case 'ALLOWANCE_ISSUED':
      return { label: '已開立折讓單', tone: 'warning' };
    case 'MANUAL_REQUIRED':
      return { label: '轉人工處理', tone: 'warning' };
  }
}

export function formatShipmentStatus(status: ShipmentStatus): {
  label: string;
  tone: 'neutral' | 'success' | 'warning' | 'danger';
} {
  switch (status) {
    case 'UNFULFILLED':
      return { label: '尚未備貨', tone: 'neutral' };
    case 'PREPARING':
      return { label: '低溫備貨中', tone: 'warning' };
    case 'SHIPPED':
      return { label: '已交寄宅配', tone: 'success' };
    case 'DELIVERED':
      return { label: '已送達簽收', tone: 'success' };
    case 'CANCELLED':
      return { label: '取消出貨', tone: 'neutral' };
  }
}

export function formatRoleLabel(role: UserRole): string {
  switch (role) {
    case 'MEMBER':
      return '一般會員';
    case 'STORE_OWNER':
      return '最高管理員（店長）';
    case 'OPERATIONS':
      return '營運／倉管人員';
    case 'CS_STAFF':
      return '客服人員';
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
