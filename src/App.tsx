import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import {
  INITIAL_CATEGORIES,
  INITIAL_CMS,
  INITIAL_PRODUCTS,
  INITIAL_SHIPPING_RULES,
} from './data/seedData';
import type {
  CartItem,
  CmsContent,
  MemberUser,
  Product,
  ProductCategory,
  ShippingRule,
  TemperatureZone,
} from './types/store';
import { apiRequest, setAuthToken } from './lib/api';
import { assetUrl, currentRoute, routeUrl } from './lib/urls';
import { DemoBar } from './components/BrandUI';
import { Navbar } from './components/Navbar';
import { SeoManager } from './components/SeoManager';
import { StorefrontHome } from './components/StorefrontHome';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { MemberCenterView } from './components/MemberCenterView';
import { AdminConsoleView } from './components/AdminConsoleView';
import { DeliverablesView } from './components/DeliverablesView';
import { EmailTemplatesView } from './components/EmailTemplatesView';
import { PolicyModal } from './components/PolicyModal';

const CART_STORAGE_KEY = 'meat_demo_cart_v1';

function loadLocalCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<string>(currentRoute);
  const [categories, setCategories] = useState<ProductCategory[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [shippingRules, setShippingRules] = useState<ShippingRule[]>(INITIAL_SHIPPING_RULES);
  const [cms, setCms] = useState<CmsContent>(INITIAL_CMS);

  const [user, setUser] = useState<MemberUser | null>(null);
  const [cart, setCart] = useState<CartItem[]>(loadLocalCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutTemp, setCheckoutTemp] = useState<TemperatureZone>('FROZEN');
  const [policyModal, setPolicyModal] = useState<'shopping' | 'privacy' | 'afterSales' | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  const showToast = useCallback((text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await apiRequest<{
        categories: ProductCategory[];
        products: Product[];
        shippingRules: ShippingRule[];
        cms: CmsContent;
      }>('/api/store/bootstrap');
      setCategories(res.categories);
      setProducts(res.products);
      setShippingRules(res.shippingRules);
      setCms(res.cms);
    } catch {
      // Fallback to seed data if API temporarily unavailable
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
    apiRequest<{ user: MemberUser | null }>('/api/auth/me')
      .then(({ user }) => { setUser(user); if (!user) setAuthToken(null); })
      .catch(() => { setAuthToken(null); setUser(null); });
  }, [fetchBootstrap]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota error
    }
  }, [cart]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(currentRoute());
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const navigate = useCallback((path: string, hashSection?: string) => {
    if (currentRoute() !== path) {
      window.history.pushState({}, '', routeUrl(path));
      setRoute(path);
    }
    if (hashSection) {
      setTimeout(() => {
        document.getElementById(hashSection)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, qty: number) => {
      if (product.stock <= 0) {
        showToast('此商品目前缺貨中，不可加入購物車。', 'err');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        const currentQty = existing ? existing.quantity : 0;
        if (currentQty + qty > product.stock) {
          showToast(`「${product.name}」庫存僅剩 ${product.stock} 包，無法超過庫存。`, 'err');
          return prev;
        }
        const hasOtherTemp = prev.some((item) => {
          const p = products.find((prod) => prod.id === item.productId);
          return p && p.temperature !== product.temperature;
        });

        const next = existing
          ? prev.map((i) =>
              i.productId === product.id ? { ...i, quantity: i.quantity + qty } : i
            )
          : [...prev, { productId: product.id, quantity: qty }];

        showToast(
          hasOtherTemp
            ? `已加入${product.temperature === 'FROZEN' ? '冷凍' : '冷藏'}包裹（購物車內含不同溫層，結帳將分開計算）`
            : `已加入購物車：${product.name.replace(/^【示範】/, '')} × ${qty}`
        );
        return next;
      });
    },
    [products, showToast]
  );

  const handleUpdateQty = useCallback(
    (productId: string, qty: number) => {
      const prod = products.find((p) => p.id === productId);
      if (!prod) return;
      if (qty > prod.stock) {
        showToast(`數量不可超過目前庫存（${prod.stock} 包）。`, 'err');
        return;
      }
      if (qty <= 0) {
        setCart((prev) => prev.filter((i) => i.productId !== productId));
        return;
      }
      setCart((prev) =>
        prev.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i))
      );
    },
    [products, showToast]
  );

  const handleRemoveItem = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const handleProceedCheckout = useCallback(
    (temperature: TemperatureZone) => {
      setCheckoutTemp(temperature);
      setCartOpen(false);
      navigate('/checkout');
    },
    [navigate]
  );

  const handleAuthSuccess = useCallback((token: string, loggedUser: MemberUser) => {
    setAuthToken(token);
    setUser(loggedUser);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    setAuthToken(null);
    setUser(null);
    showToast('已登出帳號。');
  }, [showToast]);

  const handleOrderCompleted = useCallback(
    (temp: TemperatureZone) => {
      setCart((prev) =>
        prev.filter((item) => {
          const p = products.find((prod) => prod.id === item.productId);
          return p ? p.temperature !== temp : false;
        })
      );
    },
    [products]
  );

  const totalCartCount = cart.reduce((s, i) => s + i.quantity, 0);

  // Route matching
  const productMatch = route.startsWith('/products/')
    ? products.find((p) => p.slug === decodeURIComponent(route.replace('/products/', ''))) || null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F5] text-[#1F1F1E]">
      <DemoBar route={route} navigate={navigate} />
      <SeoManager route={route} cms={cms} activeProduct={productMatch} />

      {route === '/admin' ? (
        <header className="bg-white border-b border-border-hairline">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex gap-3 items-center">
            <span className="font-display font-bold text-lg truncate">{cms.brandName.replace('（品牌名稱待補）','')}</span>
            <span className="text-xs text-brand-meat bg-brand-meat-soft px-2 py-1 rounded shrink-0">管理後台</span>
            <button className="ml-auto text-sm shrink-0 text-brand-meat" onClick={() => navigate('/')}>瀏覽商店</button>
            {user && <button className="text-sm shrink-0" onClick={handleLogout}>登出</button>}
          </div>
        </header>
      ) : <Navbar
        brandName={cms.brandName.replace('（品牌名稱待補）','')}
        currentRoute={route}
        cartCount={totalCartCount}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />}

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-24 sm:bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg shadow-lg border text-xs font-medium flex items-center gap-2 ${
            toast.type === 'err'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              : 'bg-[#8C2D2D] border-[#8C2D2D] text-white'
          }`}
        >
          {toast.type === 'err' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <main className="flex-1">
        {route === '/' && (
          <StorefrontHome
            cms={cms}
            categories={categories}
            products={products}
            shippingRules={shippingRules}
            onNavigate={navigate}
            onAddToCart={handleAddToCart}
            onOpenPolicy={setPolicyModal}
          />
        )}

        {route.startsWith('/products/') && (
          productMatch ? (
            <ProductDetailView
              product={productMatch}
              currentCartQty={
                cart.find((c) => c.productId === productMatch.id)?.quantity || 0
              }
              onBack={() => navigate('/')}
              onAddToCart={handleAddToCart}
              onOpenCart={() => setCartOpen(true)}
            />
          ) : (
            <div className="max-w-2xl mx-auto px-4 py-16 text-center">
              <h1 className="font-display text-2xl font-bold mb-3">找不到此商品頁面</h1>
              <p className="text-sm text-[#5E5E5B] mb-6">
                該商品可能已下架或網址有誤。
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-5 py-2.5 text-sm font-medium bg-[#8C2D2D] text-white rounded-md cursor-pointer"
              >
                返回商品首頁
              </button>
            </div>
          )
        )}

        {route === '/checkout' && (
          <CheckoutView
            temperature={checkoutTemp}
            cart={cart}
            products={products}
            user={user}
            onBackToStore={() => navigate('/')}
            onUserAuthSuccess={handleAuthSuccess}
            onOrderCompleted={handleOrderCompleted}
            onGoMemberOrders={() => navigate('/member')}
            onRefreshStore={fetchBootstrap}
          />
        )}

        {(route === '/member' || route === '/login') && (
          <MemberCenterView
            user={user}
            onAuthSuccess={handleAuthSuccess}
            onUserUpdate={setUser}
            onLogout={handleLogout}
            onBackToStore={() => navigate('/')}
          />
        )}

        {route === '/admin' && (
          <AdminConsoleView
            key={user?.id ?? "guest"}
            user={user}
            onAuthSuccess={handleAuthSuccess}
            onStoreChanged={fetchBootstrap}
          />
        )}

        {route === '/specs' && (
          <DeliverablesView
            products={products}
            onBackToStore={() => navigate('/')}
            onNavigate={navigate}
          />
        )}
        {route === '/email-templates' && <EmailTemplatesView brandName={cms.brandName} />}
      </main>

      {/* Clean Minimal Footer */}
      {route !== '/admin' && <footer className="border-t border-[#DFDFDB] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#5E5E5B]">
          <div>
            <div className="font-semibold text-[#1F1F1E] mb-1">
              {cms.brandName.replace('（品牌名稱待補）','')} · 肉品電商展示版
            </div>
            <div>
              食品業者登錄字號與產品責任險字號：待補（正式上線前依法填列）
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setPolicyModal('shopping')}
              className="hover:text-[#1F1F1E] cursor-pointer"
            >
              購物須知
            </button>
            <button
              type="button"
              onClick={() => setPolicyModal('privacy')}
              className="hover:text-[#1F1F1E] cursor-pointer"
            >
              隱私權政策
            </button>
            <button
              type="button"
              onClick={() => setPolicyModal('afterSales')}
              className="hover:text-[#1F1F1E] cursor-pointer"
            >
              售後政策
            </button>
            <a
              href={routeUrl('/specs')}
              onClick={(e) => {
                e.preventDefault();
                navigate('/specs');
              }}
              className="text-[#8C2D2D] font-medium hover:underline"
            >
              平台比較與交付文件
            </a>
            <a
              href={routeUrl('/email-templates')}
              className="text-[#8C2D2D] font-medium hover:underline"
            >
              電商郵件範本
            </a>
            <a href={assetUrl('/sitemap.xml')} target="_blank" rel="noreferrer" className="hover:text-[#1F1F1E]">
              Sitemap
            </a>
          </div>
        </div>
      </footer>}

      <CartDrawer
        open={cartOpen && route !== '/admin'}
        cart={cart}
        products={products}
        shippingRules={shippingRules}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onProceedCheckout={handleProceedCheckout}
      />

      <PolicyModal
        policyKey={policyModal}
        cms={cms}
        onClose={() => setPolicyModal(null)}
      />
    </div>
  );
}
