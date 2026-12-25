export type BrandSlug =
  | 'store'
  | 'jellyfin'
  | 'kodi'
  | 'kodi-legacy'
  | 'cloudstream'
  | 'netflix'
  | 'kvtube'
  | 'smarttube';

export function resolveBrandSlug(id: string, iconType?: string): BrandSlug {
  if (id === 'kv-store' || iconType === 'store') return 'store';
  if (id === 'jellyfin-kv' || iconType === 'jellyfin') return 'jellyfin';
  if (id === 'kodi-legacy') return 'kodi-legacy';
  if (id === 'kodi-kv' || iconType === 'kodi') return 'kodi';
  if (id === 'cloudstream-kv' || iconType === 'cloudstream') return 'cloudstream';
  if (id === 'kv-netflix' || iconType === 'netflix') return 'netflix';
  if (id === 'smarttube-tv') return 'smarttube';
  if (id === 'kv-tube' || iconType === 'tube') return 'kvtube';
  return 'store';
}

function renderBrandSvg(slug: BrandSlug, size: number, mono = false) {
  const uid = mono ? `wm-${slug}` : `lg-${slug}`;

  switch (slug) {
    case 'store':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
          <rect x="8" y="13" width="48" height="32" rx="8" stroke="currentColor" strokeWidth="3.5" fill={mono ? 'none' : 'rgba(0,0,0,0.18)'} />
          <path d="M18 22V36M18 29L26 22M22 25.5L27 36" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32 22L37.5 36L43 22" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M46.5 24.5L52 29L46.5 33.5V24.5Z" fill={mono ? 'currentColor' : '#FFD166'} />
          <rect x="22" y="49" width="20" height="4" rx="2" fill="currentColor" />
        </svg>
      );

    case 'jellyfin':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
          {!mono && (
            <defs>
              <linearGradient id={`${uid}-g`} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#CBEFFF" />
              </linearGradient>
            </defs>
          )}
          <path
            d="M32 8C23.5 8 8.2 35.8 12.1 43.7C16 51.6 48 51.6 51.9 43.7C55.8 35.8 40.5 8 32 8ZM32 41.2C27.2 41.2 19.6 40.3 18.2 37.6C16.8 34.8 25.2 18.6 32 18.6C38.8 18.6 47.2 34.8 45.8 37.6C44.4 40.3 36.8 41.2 32 41.2Z"
            fill={mono ? 'currentColor' : `url(#${uid}-g)`}
          />
          <path
            d="M32 25.2C29.1 25.2 25.1 32.5 25.8 34C26.5 35.4 37.5 35.4 38.2 34C38.9 32.5 34.9 25.2 32 25.2Z"
            fill={mono ? 'currentColor' : '#FFFFFF'}
            opacity={mono ? 0.65 : 0.92}
          />
        </svg>
      );

    case 'kodi':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
          <g fill="currentColor">
            <path d="M32 7L41.5 16.5L23.5 34.5L14 25L32 7Z" />
            <path d="M45.2 20.2L57 32L45.2 43.8L33.4 32L45.2 20.2Z" />
            <path d="M29.7 35.7L41.5 47.5L32 57L20.2 45.2L29.7 35.7Z" />
            <path d="M10.3 28.7L19.8 38.2L14 44L7 37C5.4 35.4 5.4 33.6 7 32L10.3 28.7Z" opacity={mono ? 1 : 0.9} />
          </g>
        </svg>
      );

    case 'kodi-legacy':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
          <g fill="currentColor">
            <path d="M30 8L39 17L22 34L13 25L30 8Z" />
            <path d="M42.5 20.5L53 31L42.5 41.5L32 31L42.5 20.5Z" opacity="0.92" />
            <path d="M28 34.5L39 45.5L30 54.5L19 43.5L28 34.5Z" />
            <path d="M9.5 28.5L18.5 37.5L13 43L6.5 36.5C5.2 35.2 5.2 33.5 6.5 32.2L9.5 28.5Z" opacity="0.88" />
          </g>
          {!mono && (
            <g>
              <rect x="30" y="37" width="29" height="21" rx="6" fill="#F59E0B" stroke="#0B0D12" strokeWidth="1.8" />
              <text x="44.5" y="52.5" textAnchor="middle" fill="#0B0D12" fontSize="14" fontWeight="900" fontFamily="JetBrains Mono, monospace">
                19
              </text>
            </g>
          )}
        </svg>
      );

    case 'cloudstream':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M46.8 46H19.4C12.8 46 7.5 40.8 7.5 34.3C7.5 28.5 11.7 23.7 17.3 22.8C19.5 15.6 26.2 10.5 34.2 10.5C43.9 10.5 51.8 18.2 52 27.8C55.4 29.6 57.5 33.1 57.5 37.1C57.5 42 52.8 46 46.8 46Z"
            fill="currentColor"
            opacity={mono ? 1 : 0.96}
          />
          {!mono && (
            <path d="M27.5 25.5L41.5 33.5L27.5 41.5V25.5Z" fill="#312E81" />
          )}
        </svg>
      );

    case 'netflix':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
          {!mono && (
            <defs>
              <linearGradient id={`${uid}-n`} x1="18" y1="8" x2="46" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FF2E3A" />
                <stop offset="100%" stopColor="#B8060F" />
              </linearGradient>
            </defs>
          )}
          <path d="M16 9H25.5V55L16 53.6V9Z" fill={mono ? 'currentColor' : '#B8060F'} />
          <path d="M38.5 9H48V53.6L38.5 55V9Z" fill={mono ? 'currentColor' : '#B8060F'} />
          <path
            d="M16 9H25.6L48 53.6L38.4 55L16 9Z"
            fill={mono ? 'currentColor' : `url(#${uid}-n)`}
          />
        </svg>
      );

    case 'kvtube':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
          <rect x="7" y="14" width="50" height="36" rx="12" fill="currentColor" opacity={mono ? 1 : 0.96} />
          {!mono && (
            <path d="M26.5 23.5L42.5 32L26.5 40.5V23.5Z" fill="#BE123C" />
          )}
          {!mono && (
            <circle cx="49" cy="21" r="3" fill="#FFD166" />
          )}
        </svg>
      );

    case 'smarttube':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
          <rect x="8" y="12" width="48" height="33" rx="8" fill={mono ? 'none' : 'rgba(255,255,255,0.16)'} stroke="currentColor" strokeWidth="3.5" />
          <path
            d="M39.5 22.8C38.6 20.6 35.8 19.3 32.1 19.3C27.4 19.3 24.4 21.3 24.4 24.2C24.4 27.1 27.2 28.4 32.3 29.2C37.4 30 39.8 31.1 39.8 33.8C39.8 36.6 36.8 38.4 31.9 38.4C27.7 38.4 24.6 37 23.5 34.4"
            stroke="currentColor"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <rect x="20" y="49.5" width="24" height="4.5" rx="2.25" fill="currentColor" />
        </svg>
      );
  }
}

interface AppLogoProps {
  id: string;
  iconType?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export function AppLogo({ id, iconType, size = 'md' }: AppLogoProps) {
  const slug = resolveBrandSlug(id, iconType);
  const iconSizeMap = { xs: 20, sm: 24, md: 30, lg: 38, xl: 52 } as const;
  return (
    <span className={`tv-logo tv-logo-${size} tv-glyph-${slug}`}>
      {renderBrandSvg(slug, iconSizeMap[size], false)}
    </span>
  );
}

interface AppWatermarkProps {
  id: string;
  iconType?: string;
  size?: number;
}

export function AppWatermark({ id, iconType, size = 160 }: AppWatermarkProps) {
  const slug = resolveBrandSlug(id, iconType);
  return renderBrandSvg(slug, size, true);
}
