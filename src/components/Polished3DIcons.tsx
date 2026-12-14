import React, { useId } from 'react';

export type PolishedIconKind =
  | 'overview'
  | 'transactions'
  | 'invoices'
  | 'bills'
  | 'cashflow'
  | 'reports'
  | 'contacts'
  | 'settings'
  | 'revenue'
  | 'expense'
  | 'profit'
  | 'outstanding'
  | 'vault'
  | 'templates';

interface Polished3DIconProps {
  kind: PolishedIconKind;
  size?: number;
  ambient?: boolean;
  className?: string;
}

export const Polished3DIcon: React.FC<Polished3DIconProps> = ({
  kind,
  size = 22,
  ambient = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  const renderArtwork = () => {
    switch (kind) {
      case 'overview':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_base`} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#047857" />
              </linearGradient>
              <linearGradient id={`${uid}_tile`} x1="8" y1="8" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#D1FAE5" />
              </linearGradient>
              <filter id={`${uid}_sh`} x="0" y="0" width="32" height="34">
                <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#064E3B" floodOpacity="0.28" />
              </filter>
            </defs>
            <rect x="3" y="4" width="26" height="25" rx="7.5" fill="#064E3B" opacity="0.24" />
            <rect x="3" y="3" width="26" height="25" rx="7.5" fill={`url(#${uid}_base)`} />
            <path d="M5 10.5C5 6.8 6.8 5 10.5 5H21.5C25.2 5 27 6.8 27 10.5V11.5C22 13.5 10 13.5 5 11.5V10.5Z" fill="#FFFFFF" opacity="0.2" />
            <g filter={`url(#${uid}_sh)`}>
              <rect x="8.5" y="8.5" width="6.5" height="6.5" rx="2" fill={`url(#${uid}_tile)`} />
              <rect x="17" y="8.5" width="6.5" height="6.5" rx="2" fill={`url(#${uid}_tile)`} opacity="0.92" />
              <rect x="8.5" y="17" width="6.5" height="6.5" rx="2" fill={`url(#${uid}_tile)`} opacity="0.92" />
              <rect x="17" y="17" width="6.5" height="6.5" rx="2" fill="#A7F3D0" />
            </g>
          </>
        );

      case 'transactions':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>
              <linearGradient id={`${uid}_arr`} x1="8" y1="8" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E0F2FE" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#0C4A6E" opacity="0.25" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <ellipse cx="16" cy="7.5" rx="10" ry="3" fill="#FFFFFF" opacity="0.22" />
            <path d="M9 12.5H21.5M21.5 12.5L18.2 9.2M21.5 12.5L18.2 15.8" stroke={`url(#${uid}_arr)`} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M23 19.5H10.5M10.5 19.5L13.8 16.2M10.5 19.5L13.8 22.8" stroke="#BAE6FD" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case 'invoices':
      case 'templates':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#818CF8" />
                <stop offset="100%" stopColor="#4338CA" />
              </linearGradient>
              <linearGradient id={`${uid}_paper`} x1="8" y1="6" x2="23" y2="25" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E0E7FF" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#312E81" opacity="0.25" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <path d="M6 7C8 4.8 24 4.8 26 7" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.35" strokeLinecap="round" />
            <rect x="9" y="7" width="14" height="17" rx="3" fill={`url(#${uid}_paper)`} />
            <rect x="11.5" y="10.5" width="9" height="2" rx="1" fill="#4F46E5" />
            <rect x="11.5" y="14.5" width="9" height="1.8" rx="0.9" fill="#818CF8" />
            <rect x="11.5" y="18" width="6" height="1.8" rx="0.9" fill="#A5B4FC" />
            <circle cx="21.5" cy="21.5" r="4.2" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.2" />
            <path d="M19.8 21.5L21 22.7L23.3 20.3" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case 'bills':
      case 'expense':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#BE123C" />
              </linearGradient>
              <linearGradient id={`${uid}_card`} x1="7" y1="9" x2="25" y2="23" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF1F2" />
                <stop offset="100%" stopColor="#FECDD3" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#881337" opacity="0.25" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <rect x="7.5" y="9" width="17" height="12.5" rx="3" fill={`url(#${uid}_card)`} />
            <rect x="7.5" y="12.2" width="17" height="2.6" fill="#E11D48" opacity="0.82" />
            <rect x="10" y="17" width="5.5" height="2" rx="1" fill="#F43F5E" />
            <circle cx="21" cy="18" r="1.7" fill="#FB7185" />
          </>
        );

      case 'cashflow':
      case 'revenue':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#065F46" />
              </linearGradient>
              <linearGradient id={`${uid}_coin`} x1="8" y1="8" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#064E3B" opacity="0.25" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <circle cx="16" cy="16" r="8" fill="#78350F" opacity="0.25" transform="translate(0 1.2)" />
            <circle cx="16" cy="15.5" r="7.8" fill={`url(#${uid}_coin)`} />
            <circle cx="16" cy="15.5" r="5.7" fill="none" stroke="#FEF3C7" strokeWidth="1" strokeOpacity="0.7" />
            <path d="M13 12.2H19M13 14.8H18.5C18.5 16.5 17 17.5 14.5 17.5L18.5 20.5" stroke="#FFFBEB" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case 'reports':
      case 'profit':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id={`${uid}_bar`} x1="8" y1="9" x2="24" y2="23" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#FEF3C7" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#78350F" opacity="0.22" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <rect x="8.5" y="16" width="3.8" height="6.5" rx="1.2" fill={`url(#${uid}_bar)`} opacity="0.88" />
            <rect x="14.1" y="12.5" width="3.8" height="10" rx="1.2" fill={`url(#${uid}_bar)`} opacity="0.95" />
            <rect x="19.7" y="8.8" width="3.8" height="13.7" rx="1.2" fill="#FFFFFF" />
          </>
        );

      case 'contacts':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#6D28D9" />
              </linearGradient>
              <linearGradient id={`${uid}_sil`} x1="9" y1="8" x2="23" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#EDE9FE" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#4C1D95" opacity="0.24" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <circle cx="16" cy="11.5" r="3.8" fill={`url(#${uid}_sil)`} />
            <path d="M9.5 22.2C9.5 18.6 12.4 16.5 16 16.5C19.6 16.5 22.5 18.6 22.5 22.2" fill={`url(#${uid}_sil)`} />
          </>
        );

      case 'outstanding':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FB923C" />
                <stop offset="100%" stopColor="#C2410C" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#7C2D12" opacity="0.24" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <circle cx="16" cy="15.5" r="7.2" fill="#FFF7ED" />
            <path d="M16 11.2V15.8L19.2 17.6" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case 'vault':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id={`${uid}_ring`} x1="10" y1="9" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#020617" opacity="0.35" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <rect x="7.5" y="7.5" width="17" height="15.5" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1" />
            <circle cx="16" cy="15.2" r="4.4" fill="none" stroke={`url(#${uid}_ring)`} strokeWidth="2.4" />
            <circle cx="16" cy="15.2" r="1.5" fill="#A7F3D0" />
          </>
        );

      case 'settings':
      default:
        return (
          <>
            <defs>
              <linearGradient id={`${uid}_bg`} x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#64748B" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>
            </defs>
            <rect x="3" y="4.5" width="26" height="24.5" rx="7.5" fill="#0F172A" opacity="0.28" />
            <rect x="3" y="3" width="26" height="24.5" rx="7.5" fill={`url(#${uid}_bg)`} />
            <path d="M16 9.2L17.6 10.6L19.7 10.3L20.5 12.3L22.3 13.4L21.8 15.5L22.3 17.6L20.5 18.7L19.7 20.7L17.6 20.4L16 21.8L14.4 20.4L12.3 20.7L11.5 18.7L9.7 17.6L10.2 15.5L9.7 13.4L11.5 12.3L12.3 10.3L14.4 10.6L16 9.2Z" fill="#F8FAFC" />
            <circle cx="16" cy="15.5" r="2.7" fill="#334155" />
          </>
        );
    }
  };

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 icon-3d-shell ${
        ambient ? 'icon-3d-ambient' : ''
      } ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {renderArtwork()}
      </svg>
    </span>
  );
};
