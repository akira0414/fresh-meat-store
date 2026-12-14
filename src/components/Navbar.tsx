import { useState } from 'react';
import { routeUrl } from '../lib/urls';
import { Menu, ShoppingBag, X } from 'lucide-react';

interface NavbarProps {
  brandName: string;
  currentRoute: string;
  cartCount: number;
  onNavigate: (path: string, hashSection?: string) => void;
  onOpenCart: () => void;
}

export function Navbar({
  brandName,
  currentRoute,
  cartCount,
  onNavigate,
  onOpenCart,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ label: string; path: string; hash?: string }> = [
    { label: '商品目錄', path: '/', hash: 'catalog' },
    { label: '配送與保存', path: '/', hash: 'delivery-info' },
    { label: '常見問題', path: '/', hash: 'faq' },
    { label: '會員中心', path: '/member' },
    { label: '管理後台', path: '/admin' },
  ];

  const handleNavClick = (path: string, hash?: string) => {
    setMobileMenuOpen(false);
    onNavigate(path, hash);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F6F6F5]/95 backdrop-blur-sm border-b border-[#DFDFDB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Brand Title (single line wordmark) */}
        <a
          href={routeUrl('/')}
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('/');
          }}
          className="min-w-0 font-display text-base sm:text-lg font-bold tracking-tight text-[#1F1F1E] truncate"
        >
          {brandName}
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="主導覽列"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#5E5E5B]"
        >
          {navItems.map((item) => {
            const isActive =
              item.path === '/'
                ? currentRoute === '/' && !item.hash
                : currentRoute.startsWith(item.path);
            return (
              <a
                key={item.label}
                href={routeUrl(item.path)}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.path, item.hash);
                }}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#1F1F1E] border-[#8C2D2D]'
                    : 'border-transparent hover:text-[#1F1F1E] hover:border-[#8C2D2D]/40'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#8C2D2D] hover:bg-[#6E2020] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>購物車</span>
            <span className="font-mono tabular-nums text-xs bg-white/15 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? '關閉導覽選單' : '開啟導覽選單'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#1F1F1E] border border-[#DFDFDB] rounded-md bg-white cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="行動版導覽選單"
          className="lg:hidden border-t border-[#DFDFDB] bg-[#F6F6F5] px-4 py-3 space-y-1"
        >
          {navItems.map((item) => (
            <a
              key={item.label}
              href={routeUrl(item.path)}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(item.path, item.hash);
              }}
              className="block py-2.5 px-2 text-base font-medium text-[#1F1F1E] hover:bg-[#ECECE9] rounded"
            >
              {item.label}
            </a>
          ))}
          <a
            href={routeUrl('/specs')}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/specs');
            }}
            className="block py-2.5 px-2 text-base font-medium text-[#8C2D2D] hover:bg-[#ECECE9] rounded"
          >
            專案交付文件與平台比較
          </a>
        </nav>
      )}
    </header>
  );
}
