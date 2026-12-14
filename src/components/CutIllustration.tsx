import { useState } from 'react';
import { assetUrl } from '../lib/urls';
import type { CutIllustrationKey, Product } from '../types/store';

function getCutSilhouette(key: CutIllustrationKey): { code: string; shape: 'steak' | 'strip' | 'block' | 'poultry' | 'round' } {
  switch (key) {
    case 'beef_ribeye':
    case 'beef_sirloin':
      return { code: 'CUT · BEEF STEAK', shape: 'steak' };
    case 'beef_shortrib':
    case 'pork_belly':
    case 'pork_rib':
      return { code: 'CUT · SLICED / RIB', shape: 'strip' };
    case 'beef_brisket':
    case 'beef_tendon':
    case 'pork_collar':
    case 'pork_tenderloin':
      return { code: 'CUT · WHOLE BLOCK', shape: 'block' };
    case 'chicken_breast':
    case 'chicken_thigh':
    case 'duck_breast':
      return { code: 'CUT · POULTRY', shape: 'poultry' };
    case 'lamb_rack':
      return { code: 'CUT · RACK CHOP', shape: 'strip' };
    case 'beef_patty':
    case 'pork_sausage':
      return { code: 'CUT · PREPARED', shape: 'round' };
  }
}

function CutDiagramSvg({ shape }: { shape: 'steak' | 'strip' | 'block' | 'poultry' | 'round' }) {
  return (
    <svg
      viewBox="0 0 240 140"
      className="w-40 h-24 text-[#1F1F1E]/75"
      fill="none"
      aria-hidden="true"
    >
      {shape === 'steak' && (
        <>
          <path
            d="M42 74C42 42 84 26 140 28C188 30 206 54 198 84C190 112 142 114 96 108C58 104 42 92 42 74Z"
            fill="#E8E2E0"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M78 55C108 48 148 52 164 68M72 78C105 72 138 78 158 92"
            stroke="#8C2D2D"
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      )}
      {shape === 'strip' && (
        <>
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={38}
              y={30 + i * 28}
              width={164}
              height={20}
              rx={5}
              fill="#E8E2E0"
              stroke="currentColor"
              strokeWidth="1.4"
            />
          ))}
          <path d="M52 40H188M52 68H188M52 96H188" stroke="#8C2D2D" strokeOpacity="0.4" strokeWidth="2" />
        </>
      )}
      {shape === 'block' && (
        <>
          <path
            d="M44 50L100 32H196V86L142 108H44V50Z"
            fill="#E8E2E0"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path d="M44 50H142L196 32M142 50V108" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
        </>
      )}
      {shape === 'poultry' && (
        <>
          <path
            d="M48 78C48 48 92 32 148 38C184 42 196 66 184 88C168 110 104 108 68 96C54 92 48 86 48 78Z"
            fill="#ECE7E5"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path d="M88 54C120 52 152 60 164 74" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.2" />
        </>
      )}
      {shape === 'round' && (
        <>
          <circle cx="90" cy="70" r="34" fill="#E8E2E0" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="150" cy="70" r="34" fill="#F3EFE6" stroke="currentColor" strokeWidth="1.5" />
        </>
      )}
    </svg>
  );
}

export function SmartProductImage({
  product,
  aspectClass = 'aspect-[4/3]',
}: {
  product: Product;
  aspectClass?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const { code, shape } = getCutSilhouette(product.cutIllustrationKey);
  const showFallback = !product.imageUrl || imgError;

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden bg-[#ECECE9] border-b border-[#DFDFDB]`}
    >
      {!showFallback ? (
        <>
          <img
            src={assetUrl(product.imageUrl)}
            alt={product.imageAlt || product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute bottom-2.5 left-3 px-2 py-0.5 bg-[#F6F6F5]/90 text-[11px] text-[#5E5E5B] tracking-wide">
            示範攝影（正式實拍待補）
          </div>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center select-none bg-[#ECECE9]">
          <span className="font-mono text-[11px] tracking-wider text-[#5E5E5B] mb-1">
            {code} · {product.sku}
          </span>
          <CutDiagramSvg shape={shape} />
          <span className="mt-2 text-xs font-medium text-[#1F1F1E]">
            商品實拍照片待補
          </span>
          <span className="text-[11px] text-[#5E5E5B] mt-0.5">
            {product.spec.split('/')[0].trim()} · 依攝影清單補拍替換
          </span>
        </div>
      )}
    </div>
  );
}
