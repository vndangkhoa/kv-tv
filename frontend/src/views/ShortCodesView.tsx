import { ArrowDownToLine, Copy, Grid3x3, QrCode } from 'lucide-react';
import { resolveAbsoluteUrl } from '../api/client';
import { AppLogo, resolveBrandSlug } from '../components/AppLogo';
import { tr } from '../i18n';
import type { AppItem, Lang } from '../types';

interface ShortCodesViewProps {
  lang: Lang;
  apps: AppItem[];
  onCopy: (value: string) => void;
  onShowQr: (url: string, title: string) => void;
  onInstallApp: (app: AppItem) => void;
  onOpenDialer: () => void;
}

export function ShortCodesView({
  lang,
  apps,
  onCopy,
  onShowQr,
  onInstallApp,
  onOpenDialer,
}: ShortCodesViewProps) {
  return (
    <>
      <div className="tv-page-head">
        <div>
          <h1 className="tv-page-title">{tr(lang, 'codesTitle')}</h1>
          <p className="tv-page-sub">{tr(lang, 'codesSubtitle')}</p>
        </div>
        <button type="button" className="tv-btn tv-btn-primary" onClick={onOpenDialer}>
          <Grid3x3 size={16} />
          <span>{tr(lang, 'btnDialer')}</span>
        </button>
      </div>

      <div className="tv-grid-codes">
        {apps.map((item) => {
          const slug = resolveBrandSlug(item.id, item.iconType);
          const shortHref = resolveAbsoluteUrl(`/${item.shortCode}`);
          return (
            <div key={item.id} className={`tv-surface-card tv-code-card brand-${slug}`}>
              <div className="tv-row" style={{ gap: 10 }}>
                <AppLogo id={item.id} iconType={item.iconType} size="sm" />
                <div className="tv-col" style={{ gap: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.name}
                  </strong>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    /{item.shortCode}
                  </span>
                </div>
              </div>
              <div className="tv-code-big">{item.aftvCode || item.shortCode}</div>
              <div className="tv-row-wrap" style={{ gap: 6 }}>
                <button
                  type="button"
                  className="tv-btn tv-btn-sm tv-btn-glass"
                  onClick={() => onCopy(item.aftvCode || shortHref)}
                >
                  <Copy size={13} />
                  <span>{tr(lang, 'btnCopyUrl')}</span>
                </button>
                <button
                  type="button"
                  className="tv-btn tv-btn-sm tv-btn-ghost"
                  onClick={() =>
                    onShowQr(shortHref, `${item.name} (${item.aftvCode || item.shortCode})`)
                  }
                >
                  <QrCode size={13} />
                  <span>QR</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="tv-table-wrap tv-hide-on-tv">
        <table className="tv-table">
          <thead>
            <tr>
              <th>{lang === 'vi' ? 'Ứng dụng' : 'App'}</th>
              <th>AFTVnews Code</th>
              <th>{lang === 'vi' ? 'Liên kết rút gọn' : 'Short URLs'}</th>
              <th style={{ textAlign: 'right' }}>{lang === 'vi' ? 'Thao tác' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            {apps.map((item) => {
              const shortHref = resolveAbsoluteUrl(`/${item.shortCode}`);
              return (
                <tr key={item.id}>
                  <td>
                    <div className="tv-row" style={{ gap: 12 }}>
                      <AppLogo id={item.id} iconType={item.iconType} size="sm" />
                      <div className="tv-col" style={{ gap: 2 }}>
                        <strong>{item.name}</strong>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          v{item.version} · {item.fileSizeFormatted || item.size}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`tv-chip tv-chip-mono ${item.aftvCode ? 'tv-chip-accent' : ''}`}>
                      {item.aftvCode || item.shortCode}
                    </span>
                  </td>
                  <td>
                    <div className="tv-col" style={{ gap: 4 }}>
                      <span className="tv-code-inline">{item.shortPath}</span>
                      {item.ultraShortPath && (
                        <span className="tv-chip tv-chip-mono">{item.ultraShortPath}</span>
                      )}
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div className="tv-row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                      <button type="button" className="tv-btn tv-btn-sm tv-btn-ghost" onClick={() => onCopy(shortHref)}>
                        <Copy size={13} />
                        <span>{tr(lang, 'btnCopyUrl')}</span>
                      </button>
                      <button
                        type="button"
                        className="tv-btn tv-btn-sm tv-btn-glass"
                        onClick={() =>
                          onShowQr(shortHref, `${item.name} (${item.aftvCode || item.shortCode})`)
                        }
                      >
                        <QrCode size={13} />
                        <span>{tr(lang, 'btnShowQr')}</span>
                      </button>
                      <button type="button" className="tv-btn tv-btn-sm tv-btn-accent" onClick={() => onInstallApp(item)}>
                        <ArrowDownToLine size={13} />
                        <span>{tr(lang, 'btnDownloadApk')}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
