import type { MemberUser, Order } from '../types/store';
import { formatRoleLabel, formatTwd } from '../lib/formatters';

export function AdminMembers({ data }: {
  data: { members: MemberUser[]; orders: Order[] };
}) {
  return (
    <div className="bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
      <h2 className="text-lg font-bold text-[#1F1F1E]">
        會員基本資料與訂單統計（{data.members.length} 位）
      </h2>
      <div className="responsive-table border border-[#DFDFDB] rounded" tabIndex={0} role="region" aria-label="會員清單">
        <table className="w-full min-w-[34rem] text-left border-collapse text-xs">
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
  );
}
