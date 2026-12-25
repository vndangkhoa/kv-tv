import { ArrowDownToLine, CheckCircle2, ExternalLink } from 'lucide-react';
import { AppLogo, resolveBrandSlug } from '../components/AppLogo';
import { pickLocalized, pickLocalizedList, tr } from '../i18n';
import type { AppItem, Lang } from '../types';

interface PresetsViewProps {
  lang: Lang;
  apps: AppItem[];
  isNative: boolean;
  onInstallApp: (app: AppItem) => void;
  onOpenDetails: (app: AppItem) => void;
}

export function PresetsView({
  lang,
  apps,
  isNative,
  onInstallApp,
  onOpenDetails,
}: PresetsViewProps) {
  const preconfigured = apps.filter((a) => a.preConfigured);

  return (
    <>
      <div className="tv-page-head">
        <div>
          <h1 className="tv-page-title">{tr(lang, 'presetTitle')}</h1>
          <p className="tv-page-sub">{tr(lang, 'presetSubtitle')}</p>
        </div>
      </div>

      <div className="tv-grid-wide">
        {preconfigured.map((app) => {
          const slug = resolveBrandSlug(app.id, app.iconType);
          const features = pickLocalizedList(
            app as unknown as Record<string, unknown>,
            'presetFeatures',
            lang
          );
          const desc = pickLocalized(app as unknown as Record<string, unknown>, 'description', lang);
          const notes = pickLocalized(app as unknown as Record<string, unknown>, 'notes', lang);

          return (
            <div key={app.id} className={`tv-surface-card tv-preset-card brand-${slug}`} style={{ justifyContent: 'space-between' }}>
              <div className="tv-col" style={{ gap: 12 }}>
                <div className="tv-row-between">
                  <div className="tv-row" style={{ gap: 12 }}>
                    <AppLogo id={app.id} iconType={app.iconType} size="md" />
                    <div className="tv-col" style={{ gap: 2 }}>
                      <strong style={{ fontSize: '1.02rem' }}>{app.name}</strong>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        v{app.version} · {app.fileSizeFormatted || app.size}
                      </span>
                    </div>
                  </div>
                  <span className="tv-chip tv-chip-info tv-chip-mono">
                    {app.aftvCode || app.shortCode}
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{desc}</p>

                <ul className="tv-feature-list">
                  {features.map((feat, idx) => (
                    <li key={idx}>
                      <CheckCircle2 size={15} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {notes && (
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--accent-text)' }}>{notes}</p>
                )}
              </div>

              <div className="tv-row-wrap">
                <button type="button" className="tv-btn tv-btn-sm tv-btn-accent" onClick={() => onInstallApp(app)}>
                  <ArrowDownToLine size={14} />
                  <span>{tr(lang, isNative ? 'btnInstall' : 'btnDownloadApk')}</span>
                </button>
                <button type="button" className="tv-btn tv-btn-sm tv-btn-glass" onClick={() => onOpenDetails(app)}>
                  {tr(lang, 'btnDetails')}
                </button>
                {app.presetUrl && !isNative && (
                  <a className="tv-btn tv-btn-sm tv-btn-ghost" href={app.presetUrl} target="_blank" rel="noreferrer">
                    <ExternalLink size={14} />
                    <span>Preset</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="tv-row-wrap">
        <span className="tv-chip tv-chip-mono">yt.khoavo.vndns.net</span>
        <span className="tv-chip tv-chip-mono">n.khoavo.vndns.net</span>
        <span className="tv-chip tv-chip-mono">u.khoavo.vndns.net</span>
        <span className="tv-chip tv-chip-mono">tv.vndns.net</span>
      </div>
    </>
  );
}
