import { useState } from 'react';
import { buildRealPhotoLogoStyle } from '../data/seedGorontalo';
import type { LogoFrameShape, StoreBrandStyle } from '../types';

export function BeliTelurLogo({ size = 44 }: { size?: number }) {
  const width = Math.round(size * 2.4);
  return (
    <span
      style={{ width, height: size }}
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden select-none"
    >
      <img
        src="/assets/aistudio/logo_BeliTelur_ae482be3.jpeg"
        alt="Logo BeliTelur"
        className="w-full aspect-square max-w-none shrink-0 object-contain mix-blend-multiply scale-[1.75]"
      />
    </span>
  );
}

function hashStoreName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return h;
}

function getFrameRadiusClass(shape: LogoFrameShape): string {
  switch (shape) {
    case 'circle':
      return 'rounded-full';
    case 'oval':
      return 'rounded-[46%]';
    case 'squircle':
      return 'rounded-xl';
    case 'rounded':
    default:
      return 'rounded-lg';
  }
}

export function StoreBrandEmblem({
  style,
  storeName,
  size = 36,
}: {
  style: StoreBrandStyle;
  storeName: string;
  size?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const fallback = buildRealPhotoLogoStyle(storeName, hashStoreName(storeName));
  const imageUrl = style.logoImageUrl || fallback.logoImageUrl!;
  const cropPosition = style.logoCropPosition || fallback.logoCropPosition || '50% 50%';
  const scale = style.logoScale ?? fallback.logoScale ?? 1.4;
  const filter = style.logoFilter || fallback.logoFilter || 'contrast(1.04) saturate(1.05)';
  const shape: LogoFrameShape = style.logoShape || fallback.logoShape || 'circle';
  const ringColor = style.logoRingColor || fallback.logoRingColor || '#C89328';
  const radiusClass = getFrameRadiusClass(shape);

  return (
    <div
      style={{
        width: size,
        height: size,
        borderColor: ringColor,
        backgroundColor: style.bgColor || '#F5EFE0',
      }}
      className={`relative shrink-0 overflow-hidden border-2 shadow-xs select-none ${radiusClass}`}
      title={storeName}
      aria-label={`Logo ${storeName}`}
    >
      {imgFailed ? (
        <img
          src="/src/assets/images/logo_real_gold_crest_1797080690608.jpg"
          alt={`Logo ${storeName}`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          style={{
            transformOrigin: '50% 49%',
            transform: 'scale(1.48)',
          }}
        />
      ) : (
        <img
          src={imageUrl}
          alt={`Logo ${storeName}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
          style={{
            objectPosition: cropPosition,
            transformOrigin: cropPosition,
            transform: `scale(${scale})`,
            filter,
          }}
        />
      )}
    </div>
  );
}

export function ResilientImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F5EFE0] text-[#6E5A47] ${className}`}
        role="img"
        aria-label={alt}
      >
        <BeliTelurLogo size={42} />
        <span className="mt-2 px-3 text-center text-xs font-medium">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
