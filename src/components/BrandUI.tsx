import { Store, LayoutDashboard, FileText } from 'lucide-react';
import { IS_PAGES, routeUrl } from '../lib/urls';
import { formatTempLabel } from '../lib/formatters';
import type { TemperatureZone } from '../types/store';

export function DemoBar({ route, navigate }: { route: string; navigate: (path: string) => void }) {
  const links = [
    { path: '/', label: '商店前台', icon: Store },
    { path: '/admin', label: '管理後台', icon: LayoutDashboard },
    { path: '/specs', label: '專案說明', icon: FileText },
  ];
  const active = route === '/email-templates' ? '/specs' : route;
  return <div className="bg-[#392825] text-white text-xs">
    <div className="mx-auto max-w-7xl px-3 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
      <p role="note" className="text-stone-200 leading-5">
        <strong className="text-white mr-2">展示模式</strong>
        商品與交易皆為模擬，請勿填寫真實個資或卡號。{IS_PAGES && '僅限此分頁，後台唯讀。'}
      </p>
      <nav aria-label="展示切換" className="flex gap-1 max-sm:w-full">
        {links.map(({ path, label, icon: Icon }) => <a key={path} href={routeUrl(path)}
          onClick={e => { e.preventDefault(); navigate(path); }}
          aria-current={(path === '/' ? !['/admin','/specs'].includes(active) : path === active) ? 'page' : undefined}
          className="flex flex-1 sm:flex-none justify-center items-center gap-1 px-2 py-2 whitespace-nowrap rounded-md hover:bg-white/10 aria-[current=page]:bg-white aria-[current=page]:text-brand-meat">
          <Icon size={14}/>{label}
        </a>)}
      </nav>
    </div>
  </div>;
}

export function TemperatureBadge({ zone }: { zone: TemperatureZone }) {
  return <span className={'inline-block rounded px-2 py-1 text-xs font-medium ' +
    (zone === 'FROZEN' ? 'bg-sky-50 text-sky-800' : 'bg-teal-50 text-teal-800')}>
    {formatTempLabel(zone)}
  </span>;
}
