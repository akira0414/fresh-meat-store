export const IS_PAGES = import.meta.env.VITE_PAGES_DEMO === 'true';
export function currentRoute(): string {
  return IS_PAGES ? window.location.hash.slice(1).split('?')[0] || '/' : window.location.pathname || '/';
}
export function routeUrl(route: string): string {
  return IS_PAGES ? `${import.meta.env.BASE_URL}#${route}` : route;
}
export function assetUrl(url: string): string {
  return url.startsWith('/') ? `${import.meta.env.BASE_URL}${url.slice(1)}` : url;
}
