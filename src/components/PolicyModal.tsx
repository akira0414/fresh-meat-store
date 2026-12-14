import { X } from 'lucide-react';
import type { CmsContent } from '../types/store';

interface PolicyModalProps {
  policyKey: 'shopping' | 'privacy' | 'afterSales' | null;
  cms: CmsContent;
  onClose: () => void;
}

export function PolicyModal({ policyKey, cms, onClose }: PolicyModalProps) {
  if (!policyKey) return null;

  const title =
    policyKey === 'shopping'
      ? '購物須知（待補正式條款）'
      : policyKey === 'privacy'
        ? '隱私權保護政策（待補正式條款）'
        : '售後服務與退換貨政策（待補正式條款）';

  const body =
    policyKey === 'shopping'
      ? cms.shoppingPolicy
      : policyKey === 'privacy'
        ? cms.privacyPolicy
        : cms.afterSalesPolicy;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg bg-white border border-[#DFDFDB] rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DFDFDB]">
          <h2 className="font-display text-lg font-bold text-[#1F1F1E]">{title}</h2>
          <button
            type="button"
            aria-label="關閉條款視窗"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded border border-[#DFDFDB] hover:bg-[#ECECE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-[#5E5E5B] whitespace-pre-line">{body}</p>
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-[#8C2D2D] text-white rounded cursor-pointer"
          >
            我了解了
          </button>
        </div>
      </div>
    </div>
  );
}
