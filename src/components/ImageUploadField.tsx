import { useId, useState } from 'react';
import { apiRequest } from '../lib/api';

export function ImageUploadField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const upload = async (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024) {
      setMessage('請使用 3MB 以內的 JPG、PNG 或 WebP。');
      return;
    }
    setBusy(true); setMessage('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('無法讀取圖片。'));
        reader.readAsDataURL(file);
      });
      const result = await apiRequest<{ url: string }>('/api/admin/uploads', {
        method: 'POST', body: JSON.stringify({ dataUrl }),
      });
      onChange(result.url);
      setMessage('圖片已上傳，請儲存本頁變更以套用。');
    } catch (error) { setMessage(error instanceof Error ? error.message : '上傳失敗，請重試。'); }
    finally { setBusy(false); }
  };
  return <div className="space-y-2">
    <input aria-label="圖片網址" value={value} onChange={event => onChange(event.target.value)}
      className="w-full px-3 py-2 text-sm font-mono border border-[#DFDFDB] rounded bg-white" />
    <label htmlFor={id} className="block text-xs text-[#5E5E5B]">{busy ? '上傳中…' : '從電腦上傳圖片（JPG／PNG／WebP，最多 3MB）'}</label>
    <input id={id} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
      className="block max-w-full text-xs file:mr-3 file:border file:border-[#DFDFDB] file:rounded file:px-3 file:py-2 file:bg-[#F6F6F5]"
      onChange={event => { void upload(event.target.files?.[0]); event.target.value = ''; }} />
    {message && <p role="status" className="text-xs text-[#8C2D2D]">{message}</p>}
  </div>;
}
