const SESSION_KEY = 'fresh-meat-session';
let authToken: string | null = (() => {
  try { return sessionStorage.getItem(SESSION_KEY); } catch { return null; }
})();

export function setAuthToken(token: string | null): void {
  authToken = token;
  try {
    if (token) sessionStorage.setItem(SESSION_KEY, token);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* The current session still works when storage is unavailable. */ }
}

export function getAuthToken(): string | null {
  return authToken;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  if (import.meta.env.VITE_PAGES_DEMO === 'true') {
    const { demoRequest } = await import('./pagesDemo');
    return demoRequest(url, options, authToken) as Promise<T>;
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || '伺服器回應格式錯誤' };
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `請求失敗 (${res.status})`;
    throw new Error(errMsg);
  }

  return data as T;
}

export async function downloadCsvWithAuth(url: string, filename: string): Promise<void> {
  if (import.meta.env.VITE_PAGES_DEMO === 'true') {
    const { demoExport } = await import('./pagesDemo');
    const blob = new Blob(['\uFEFF' + demoExport(url)], { type: 'text/csv;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = href; link.download = filename; link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    return;
  }
  const headers: Record<string, string> = {};
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error('匯出失敗，請確認管理員權限。');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
