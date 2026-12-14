import React, { useId } from 'react';
import { StudioIconConfig, StudioIconId } from '../types/finance';

export const BrandMark: React.FC<{ size?: number }> = ({ size = 28 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <span className="inline-flex items-center justify-center shrink-0 icon-3d-shell">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}_ff`} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        <rect x="2" y="3.5" width="28" height="27" rx="8.5" fill="#064E3B" opacity="0.22" />
        <rect x="2" y="2" width="28" height="27" rx="8.5" fill={`url(#${uid}_ff)`} />
        <path
          d="M9.5 11.5C9.5 9.843 10.843 8.5 12.5 8.5H22C22.828 8.5 23.5 9.172 23.5 10C23.5 10.828 22.828 11.5 22 11.5H14C13.448 11.5 13 11.948 13 12.5V14.5H19.5C20.328 14.5 21 15.172 21 16C21 16.828 20.328 17.5 19.5 17.5H13V22C13 22.828 12.328 23.5 11.5 23.5C10.672 23.5 10 22.828 10 22V11.5H9.5Z"
          fill="#FFFFFF"
        />
        <circle cx="20.5" cy="20.5" r="2.8" fill="#A7F3D0" />
      </svg>
    </span>
  );
};

interface StudioProfileIconProps {
  config?: StudioIconConfig;
  studioName: string;
  size?: number;
  variant?: 'ui' | 'invoice';
  className?: string;
}

export const StudioProfileIcon: React.FC<StudioProfileIconProps> = ({
  config,
  studioName,
  size = 36,
  variant = 'ui',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const presetId: StudioIconId = config?.presetId || 'arch';
  const customUrl = config?.customDataUrl?.trim() || '';

  if (customUrl) {
    return (
      <img
        src={customUrl}
        alt={`${studioName} studio profile icon`}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`shrink-0 object-cover ${
          variant === 'ui'
            ? 'rounded-xl border border-gray-200 shadow-xs icon-3d-shell'
            : 'rounded-none'
        } ${className}`}
      />
    );
  }

  const initial = (studioName || 'S').trim().charAt(0).toUpperCase() || 'S';

  if (variant === 'invoice') {
    // High-contrast crisp architectural studio mark for printed / previewed A4 invoices
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-label={`${studioName} emblem`}
      >
        {presetId === 'arch' && (
          <path
            d="M36 4H60V60C46 60 36 50 36 36C36 50 24 60 8 60V36C24 36 36 22 36 4Z"
            fill="#111827"
          />
        )}
        {presetId === 'prism' && (
          <>
            <polygon points="32,4 58,24 48,60 16,60 6,24" fill="#111827" />
            <polygon points="32,4 58,24 32,34" fill="#374151" />
            <polygon points="32,34 48,60 16,60" fill="#1F2937" />
          </>
        )}
        {presetId === 'cube' && (
          <>
            <polygon points="32,6 56,19 32,32 8,19" fill="#111827" />
            <polygon points="8,19 32,32 32,58 8,45" fill="#374151" />
            <polygon points="56,19 56,45 32,58 32,32" fill="#1F2937" />
          </>
        )}
        {presetId === 'orb' && (
          <>
            <circle cx="32" cy="32" r="27" fill="#111827" />
            <circle cx="39" cy="25" r="10" fill="#FFFFFF" />
          </>
        )}
        {presetId === 'wave' && (
          <>
            <path d="M6 22C16 8 30 8 40 22C46 30 52 30 58 22V44C52 52 46 52 40 44C30 30 16 30 6 44V22Z" fill="#111827" />
          </>
        )}
        {presetId === 'monogram' && (
          <>
            <rect x="4" y="4" width="56" height="56" rx="12" fill="#111827" />
            <text
              x="32"
              y="42"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="30"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {initial}
            </text>
          </>
        )}
      </svg>
    );
  }

  // Polished 3D UI variant for sidebar, header, and settings picker
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 icon-3d-shell ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={`${studioName} profile icon`}
      >
        <defs>
          <linearGradient id={`${uid}_shell`} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#090D16" />
          </linearGradient>
          <linearGradient id={`${uid}_mark`} x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id={`${uid}_accent`} x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        <rect x="2" y="3.5" width="36" height="35" rx="10.5" fill="#020617" opacity="0.28" />
        <rect x="2" y="2" width="36" height="35" rx="10.5" fill={`url(#${uid}_shell)`} />
        <path
          d="M5 12C5 6.8 7.8 4 13 4H27C32.2 4 35 6.8 35 12V13C27 15.5 13 15.5 5 13V12Z"
          fill="#FFFFFF"
          opacity="0.12"
        />

        {presetId === 'arch' && (
          <path
            d="M21 9H30V30C24.5 30 21 26.2 21 20.8C21 26.2 16.5 30 10 30V21.2C16.5 21.2 21 15.6 21 9Z"
            fill={`url(#${uid}_mark)`}
          />
        )}
        {presetId === 'prism' && (
          <>
            <polygon points="20,8 31,17 27,31 13,31 9,17" fill={`url(#${uid}_mark)`} />
            <polygon points="20,8 31,17 20,21" fill={`url(#${uid}_accent)`} />
          </>
        )}
        {presetId === 'cube' && (
          <>
            <polygon points="20,9 30,14.5 20,20 10,14.5" fill="#FFFFFF" />
            <polygon points="10,14.5 20,20 20,31 10,25.5" fill="#94A3B8" />
            <polygon points="30,14.5 30,25.5 20,31 20,20" fill={`url(#${uid}_accent)`} />
          </>
        )}
        {presetId === 'orb' && (
          <>
            <circle cx="20" cy="19.5" r="10.5" fill={`url(#${uid}_mark)`} />
            <circle cx="23.5" cy="16" r="4" fill={`url(#${uid}_accent)`} />
          </>
        )}
        {presetId === 'wave' && (
          <path
            d="M8 15C13 9 18 9 23 15C26 18.5 29 18.5 32 15V25C29 28.5 26 28.5 23 25C18 19 13 19 8 25V15Z"
            fill={`url(#${uid}_accent)`}
          />
        )}
        {presetId === 'monogram' && (
          <text
            x="20"
            y="25.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {initial}
          </text>
        )}
      </svg>
    </span>
  );
};

const PALETTES = [
  'bg-emerald-50 text-emerald-700 border-emerald-200',
  'bg-violet-50 text-violet-700 border-violet-200',
  'bg-sky-50 text-sky-700 border-sky-200',
  'bg-amber-50 text-amber-700 border-amber-200',
  'bg-rose-50 text-rose-700 border-rose-200',
  'bg-slate-100 text-slate-700 border-slate-200',
];

export const EntityAvatar: React.FC<{ name: string; size?: 'sm' | 'md' | 'lg' }> = ({
  name,
  size = 'sm',
}) => {
  const clean = (name || 'Studio').trim();
  const words = clean.split(/\s+/);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : clean.slice(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  const palette = PALETTES[Math.abs(hash) % PALETTES.length];

  const dims =
    size === 'lg'
      ? 'w-10 h-10 text-sm'
      : size === 'md'
        ? 'w-8 h-8 text-xs'
        : 'w-7 h-7 text-[11px]';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg border font-semibold shrink-0 select-none ${dims} ${palette}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
};
