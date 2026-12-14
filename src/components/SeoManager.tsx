import { useEffect } from 'react';
import { assetUrl, routeUrl } from '../lib/urls';
import type { CmsContent, Product } from '../types/store';

interface SeoManagerProps {
  route: string;
  cms: CmsContent;
  activeProduct: Product | null;
}

function setMetaTag(selector: string, attrName: string, attrValue: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SeoManager({ route, cms, activeProduct }: SeoManagerProps) {
  useEffect(() => {
    const isPrivatePage =
      route.startsWith('/member') ||
      route.startsWith('/checkout') ||
      route.startsWith('/admin') ||
      route.startsWith('/login');

    let title = cms.seoSiteTitle;
    let description = cms.seoSiteDescription;
    let canonicalPath = route === '/' ? '/' : route;

    if (activeProduct && route.startsWith('/products/')) {
      title = activeProduct.seoTitle || `${activeProduct.name}｜${cms.brandName}`;
      description = activeProduct.seoDescription || activeProduct.description.slice(0, 150);
      canonicalPath = activeProduct.canonicalPath || `/products/${activeProduct.slug}`;
    } else if (route.startsWith('/specs')) {
      title = `專案交付規格、平台選型與驗收清單｜${cms.brandName}`;
      description = '包含 SHOPLINE、CYBERBIZ、WooCommerce 與全客製方案比較、15 項肉品資料範本及驗收說明。';
      canonicalPath = '/specs';
    } else if (route === '/email-templates') {
      title = `電商郵件範本｜${cms.brandName}`;
      description = '預覽會員驗證、付款、出貨、退款等九種電商郵件範本。';
    } else if (isPrivatePage) {
      title = `會員／結帳／管理作業頁｜${cms.brandName}`;
      description = '私人操作頁面（不納入搜尋引擎公開索引）。';
    }

    document.title = title;
    setMetaTag('meta[name="description"]', 'name', 'description', description);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    // Enforce noindex on private/member/checkout/admin/staging pages
    setMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      isPrivatePage || import.meta.env.VITE_ENABLE_INDEXING !== 'true' ? 'noindex, nofollow' : 'index, follow'
    );

    const origin = window.location.origin;
    const canonicalUrl = new URL(routeUrl(canonicalPath), origin).href;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    // Schema.org JSON-LD
    const existingScript = document.getElementById('dynamic-jsonld');
    if (existingScript) {
      existingScript.remove();
    }

    if (!isPrivatePage) {
      const script = document.createElement('script');
      script.id = 'dynamic-jsonld';
      script.type = 'application/ld+json';

      if (activeProduct && route.startsWith('/products/')) {
        const productSchema = {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: activeProduct.name,
          sku: activeProduct.sku,
          description: activeProduct.description,
          image: activeProduct.imageUrl ? new URL(assetUrl(activeProduct.imageUrl), origin).href : undefined,
          brand: {
            '@type': 'Brand',
            name: cms.brandName,
          },
          offers: {
            '@type': 'Offer',
            url: canonicalUrl,
            priceCurrency: 'TWD',
            price: String(activeProduct.priceTwd),
            availability:
              activeProduct.stock > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
          },
        };
        script.textContent = JSON.stringify(productSchema);
      } else {
        const storeSchema = {
          '@context': 'https://schema.org',
          '@type': 'Store',
          name: cms.brandName,
          description: cms.seoSiteDescription,
          url: origin,
        };
        script.textContent = JSON.stringify(storeSchema);
      }

      document.head.appendChild(script);
    }
  }, [route, cms, activeProduct]);

  return null;
}
