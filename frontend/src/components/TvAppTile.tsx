import { ArrowDownToLine, ArrowUpCircle, ExternalLink, Play } from 'lucide-react';
import { pickLocalized, tr } from '../i18n';
import type {
  AppItem,
  DownloadProgressState,
  InstalledAppDetail,
  Lang,
} from '../types';
import { AppLogo, AppWatermark, resolveBrandSlug } from './AppLogo';
import { DownloadProgressRow } from './DownloadProgressRow';

interface TvLauncherTileProps {
  lang: Lang;
  app: AppItem;
  isActive: boolean;
  isNative: boolean;
  detail?: InstalledAppDetail;
  onSpotlight: (app: AppItem) => void;
  onOpen: (app: AppItem) => void;
}

export function TvLauncherTile({
  lang,
  app,
  isActive,
  isNative,
  detail,
  onSpotlight,
  onOpen,
}: TvLauncherTileProps) {
  const slug = resolveBrandSlug(app.id, app.iconType);
  const installed = Boolean(detail?.installed);
  const needsUpdate = Boolean(detail?.updateAvailable);
  const shortName = app.name.replace(/\s*\(.*?\)\s*/g, '').trim();

  return (
    <button
      type="button"
      className={`tv-launcher-card brand-${slug} ${isActive ? 'is-active' : ''}`}
      aria-label={app.name}
      onClick={() => onOpen(app)}
      onMouseEnter={() => onSpotlight(app)}
      onFocus={() => onSpotlight(app)}
    >
      <AppLogo id={app.id} iconType={app.iconType} size="md" />
      <span className="tv-launcher-name">{shortName}</span>
      <span className="tv-launcher-sub">
        {isNative && needsUpdate
          ? tr(lang, 'statusUpdate')
          : isNative && installed
            ? `● v${app.version}`
            : app.aftvCode || `/${app.shortCode}`}
      </span>
    </button>
  );
}

interface TvBannerTileProps {
  lang: Lang;
  app: AppItem;
  isNative: boolean;
  inShelf?: boolean;
  detail?: InstalledAppDetail;
  progress?: DownloadProgressState;
  onSpotlight: (app: AppItem) => void;
  onInstallApp: (app: AppItem) => void;
  onLaunchApp: (app: AppItem) => void;
  onOpenDetails: (app: AppItem) => void;
}

export function TvBannerTile({
  lang,
  app,
  isNative,
  inShelf = false,
  detail,
  progress,
  onSpotlight,
  onInstallApp,
  onLaunchApp,
  onOpenDetails,
}: TvBannerTileProps) {
  const slug = resolveBrandSlug(app.id, app.iconType);
  const installed = Boolean(detail?.installed);
  const needsUpdate = Boolean(detail?.updateAvailable);
  const sigSwap = Boolean(detail?.signatureMismatch);

  const summaryText = pickLocalized(
    app as unknown as Record<string, unknown>,
    'presetSummary',
    lang
  );

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenDetails(app);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`${app.name} v${app.version}`}
      className={`tv-banner-card brand-${slug} ${inShelf ? 'is-shelf' : ''}`}
      onClick={() => onOpenDetails(app)}
      onKeyDown={handleCardKeyDown}
      onMouseEnter={() => onSpotlight(app)}
      onFocus={() => onSpotlight(app)}
    >
      <div className="tv-banner-art">
        <div className="tv-banner-wm" aria-hidden="true">
          <AppWatermark id={app.id} iconType={app.iconType} size={120} />
        </div>

        <div className="tv-banner-top-badge">
          {isNative && needsUpdate ? (
            <span className="tv-chip tv-chip-warn">{tr(lang, 'statusUpdate')}</span>
          ) : isNative && installed ? (
            <span className="tv-chip tv-chip-ok">
              <span className="tv-dot" />
              {tr(lang, 'statusInstalled')}
            </span>
          ) : (
            <span className="tv-chip tv-chip-mono">v{app.version}</span>
          )}
        </div>

        <AppLogo id={app.id} iconType={app.iconType} size="md" />
      </div>

      <div className="tv-banner-body">
        <div>
          <h3 className="tv-banner-title">{app.name}</h3>
          <p className="tv-banner-desc">{summaryText}</p>
          {sigSwap && (
            <p className="tv-banner-desc" style={{ color: 'var(--accent-text)', marginTop: 6 }}>
              {tr(lang, 'statusSignatureSwap')}
            </p>
          )}
        </div>

        <div className="tv-col" style={{ gap: 10 }}>
          <div className="tv-banner-meta">
            <span className="tv-chip tv-chip-mono">{app.fileSizeFormatted || app.size}</span>
            <span className="tv-chip tv-chip-mono">
              {app.aftvCode ? `AFTV ${app.aftvCode}` : `/${app.shortCode}`}
            </span>
          </div>

          {progress ? (
            <DownloadProgressRow lang={lang} progress={progress} />
          ) : (
            <div className="tv-banner-actions">
              {isNative ? (
                installed && !needsUpdate ? (
                  <button
                    type="button"
                    className="tv-btn tv-btn-sm tv-btn-accent"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLaunchApp(app);
                    }}
                  >
                    <Play size={13} />
                    <span>{tr(lang, 'btnOpen')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="tv-btn tv-btn-sm tv-btn-accent"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInstallApp(app);
                    }}
                  >
                    {needsUpdate ? <ArrowUpCircle size={13} /> : <ArrowDownToLine size={13} />}
                    <span>{needsUpdate ? tr(lang, 'btnUpdate') : tr(lang, 'btnInstall')}</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="tv-btn tv-btn-sm tv-btn-accent"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInstallApp(app);
                  }}
                >
                  <ArrowDownToLine size={13} />
                  <span>{tr(lang, 'btnDownloadApk')}</span>
                </button>
              )}

              {app.presetUrl && !isNative ? (
                <a
                  className="tv-btn tv-btn-sm tv-btn-ghost"
                  href={app.presetUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink size={13} />
                  <span>Preset</span>
                </a>
              ) : (
                <button
                  type="button"
                  className="tv-btn tv-btn-sm tv-btn-ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDetails(app);
                  }}
                >
                  {tr(lang, 'btnDetails')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
