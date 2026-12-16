import type { CmsContent } from '../types/store';
import { ImageUploadField } from './ImageUploadField';

export function AdminContent({ cmsDraft, setCmsDraft, canEditCatalog, handleSaveCms }: {
  cmsDraft: CmsContent;
  setCmsDraft: (cms: CmsContent) => void;
  canEditCatalog: boolean;
  handleSaveCms: (event: React.FormEvent) => void;
}) {
  return (
    <fieldset className="min-w-0" disabled={!canEditCatalog}><form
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
    </form></fieldset>
  );
}
