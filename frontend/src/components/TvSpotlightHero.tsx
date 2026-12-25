import {
  ArrowDownToLine,
  ArrowUpCircle,
  ExternalLink,
  Info,
  Play,
  QrCode,
} from 'lucide-react';
import { CATEGORY_LABELS, pickLocalized, tr } from '../i18n';
import type {
  AppItem,
  DownloadProgressState,
  InstalledAppDetail,
  Lang,
  SelfUpdateInfo,
} from '../types';
import { AppLogo, AppWatermark, resolveBrandSlug } from './AppLogo';
import { DownloadProgressRow } from './DownloadProgressRow';

interface TvSpotlightHeroProps {
  lang: Lang;
  app: AppItem;
  featuredApps: AppItem[];
  onSelectSpotlight: (app: AppItem) => void;
  isNative: boolean;
  isTvMode: boolean;
  detail?: InstalledAppDetail;
  progress?: DownloadProgressState;
  selfUpdate: SelfUpdateInfo | null;
  onInstallApp: (app: AppItem) => void;
  onLaunchApp: (app: AppItem) => void;
  onOpenDetails: (app: AppItem) => void;
  onOpenQr: (app: AppItem) => void;
}

export function TvSpotlightHero({
  lang,
  app,
  featuredApps,
  onSelectSpotlight,
  isNative,
  isTvMode,
  detail,
  progress,
  selfUpdate,
  onInstallApp,
  onLaunchApp,
  onOpenDetails,
  onOpenQr,
}: TvSpotlightHeroProps) {
  const slug = resolveBrandSlug(app.id, app.iconType);
  const isStore = app.id === 'kv-store';
  const installed = Boolean(detail?.installed);
  const needsUpdate = isStore
    ? Boolean(selfUpdate?.updateAvailable || detail?.updateAvailable)
    : Boolean(detail?.updateAvailable);

  const editionText = pickLocalized(
    app as unknown as Record<string, unknown>,
    'edition',
    lang
  );
  const summaryText = pickLocalized(
    app as unknown as Record<string, unknown>,
    'presetSummary',
    lang
  );
  const categoryLabel = CATEGORY_LABELS[lang]?.[app.category] || app.category;

  const primaryLabel = isNative
    ? needsUpdate
      ? `${tr(lang, 'btnUpdate')} v${app.version}`
      : isStore
        ? tr(lang, 'heroActionDetails')
        : installed
          ? tr(lang, 'btnOpen')
          : tr(lang, 'btnInstall')
    : isStore
      ? tr(lang, 'heroActionDownload')
      : `${tr(lang, 'btnDownloadApk')} · ${app.fileSizeFormatted || app.size}`;

  const primaryIcon = needsUpdate ? (
    <ArrowUpCircle size={17} />
  ) : isNative && installed && !isStore ? (
    <Play size={17} />
  ) : (
    <ArrowDownToLine size={17} />
  );

  const handlePrimaryClick = () => {
    if (isNative) {
      if (needsUpdate) onInstallApp(app);
      else if (isStore) onOpenDetails(app);
      else if (installed) onLaunchApp(app);
      else onInstallApp(app);
      return;
    }
    onInstallApp(app);
  };

  return (
    <section className={`tv-spotlight brand-${slug}`} aria-label={app.name}>
      <div className="tv-spotlight-wm" aria-hidden="true">
        <AppWatermark id={app.id} iconType={app.iconType} size={isTvMode ? 190 : 280} />
      </div>

      <div className="tv-spotlight-body">
        <div className="tv-spotlight-copy">
          <div className="tv-spotlight-meta">
            <span className="tv-chip tv-chip-accent">{tr(lang, 'spotlightFeatured')}</span>
            <span className="tv-chip">{categoryLabel}</span>
            <span className="tv-chip tv-chip-mono">v{app.version}</span>
            <span className="tv-chip tv-chip-mono">
              {app.aftvCode ? `AFTV ${app.aftvCode}` : `/${app.shortCode}`}
            </span>
            {isNative && needsUpdate && (
              <span className="tv-chip tv-chip-warn">{tr(lang, 'statusUpdate')}</span>
            )}
            {isNative && installed && !needsUpdate && (
              <span className="tv-chip tv-chip-ok">
                <span className="tv-dot" />
                {tr(lang, 'statusInstalled')}
              </span>
            )}
          </div>

          <h1 className="tv-spotlight-title">{app.name}</h1>
          <p className="tv-spotlight-edition">{editionText}</p>
          <p className="tv-spotlight-desc">{summaryText}</p>

          {progress ? (
            <DownloadProgressRow lang={lang} progress={progress} />
          ) : (
            <div className="tv-spotlight-actions">
              <button
                type="button"
                className="tv-btn tv-btn-lg tv-btn-primary"
                onClick={handlePrimaryClick}
                data-tv-initial-focus="true"
              >
                {primaryIcon}
                <span>{primaryLabel}</span>
              </button>
              <button
                type="button"
                className="tv-btn tv-btn-lg tv-btn-glass"
                onClick={() => onOpenDetails(app)}
              >
                <Info size={16} />
                <span>{tr(lang, 'heroActionDetails')}</span>
              </button>
              <button
                type="button"
                className="tv-btn tv-btn-lg tv-btn-ghost"
                onClick={() => onOpenQr(app)}
              >
                <QrCode size={16} />
                <span>{tr(lang, 'btnShowQr')}</span>
              </button>
              {app.presetUrl && !isNative && (
                <a
                  className="tv-btn tv-btn-lg tv-btn-ghost"
                  href={app.presetUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={16} />
                  <span>Preset</span>
                </a>
              )}
            </div>
          )}
        </div>

        <div className="tv-spotlight-showcase">
          <div className="tv-spotlight-orb">
            <AppLogo id={app.id} iconType={app.iconType} size="xl" />
          </div>
          <div className="tv-row">
            <span className="tv-chip tv-chip-mono">/{app.shortCode}</span>
            <span className="tv-chip tv-chip-mono">{app.fileSizeFormatted || app.size}</span>
          </div>
        </div>
      </div>

      {featuredApps.length > 1 && (
        <div className="tv-spotlight-footer">
          <div className="tv-dots">
            {featuredApps.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={item.name}
                className={`tv-dot-btn ${item.id === app.id ? 'is-active' : ''}`}
                onClick={() => onSelectSpotlight(item)}
              />
            ))}
          </div>
          {isTvMode && <span className="tv-hint">{tr(lang, 'tvModeHint')}</span>}
        </div>
      )}
    </section>
  );
}
