import { Download } from 'lucide-react';
import type { MemberUser, UserRole, AuditLogEntry } from '../types/store';
import { assetUrl, IS_PAGES } from '../lib/urls';
import { downloadCsvWithAuth } from '../lib/api';
import { formatDateTime } from '../lib/formatters';

export function AdminSystem({ data, user, handleResetDemo, handleRoleChange }: {
  data: { members: MemberUser[]; auditLogs: AuditLogEntry[] };
  user: MemberUser;
  handleResetDemo: () => void;
  handleRoleChange: (id: string, role: UserRole) => void;
}) {
  return (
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
          {!IS_PAGES && user.role === 'STORE_OWNER' && (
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
            <div key={m.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 break-all">
              <div>
                <span className="font-semibold">{m.name}</span> · {m.email}
              </div>
              <select
                aria-label={m.name + '的角色'} disabled={IS_PAGES || user.role !== 'STORE_OWNER'}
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
  );
}
