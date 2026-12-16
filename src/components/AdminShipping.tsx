import type { ShippingRule } from '../types/store';
import { formatTempLabel } from '../lib/formatters';

export function AdminShipping({ rulesDraft, setRulesDraft, canEditCatalog, handleSaveShippingRules }: {
  rulesDraft: ShippingRule[];
  setRulesDraft: (rules: ShippingRule[]) => void;
  canEditCatalog: boolean;
  handleSaveShippingRules: () => void;
}) {
  return (
    <fieldset disabled={!canEditCatalog} className="min-w-0 bg-white border border-border-hairline rounded-lg p-6 space-y-5">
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
    </fieldset>
  );
}
