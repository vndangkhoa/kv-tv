import { ExternalLink, QrCode } from 'lucide-react';
import { trackAdClick } from '../api/client';
import { pickLocalized, tr } from '../i18n';
import type { AdItem, Lang } from '../types';

interface PromoQrViewProps {
  lang: Lang;
  ads: AdItem[];
  onShowQr: (url: string, title: string) => void;
}

export function PromoQrView({ lang, ads, onShowQr }: PromoQrViewProps) {
  return (
    <>
      <div className="tv-page-head">
        <div>
          <h1 className="tv-page-title">{tr(lang, 'promoTitle')}</h1>
          <p className="tv-page-sub">{tr(lang, 'promoSubtitle')}</p>
        </div>
      </div>

      <div className="tv-grid-wide">
        {ads.map((ad) => {
          const title = pickLocalized(ad as unknown as Record<string, unknown>, 'title', lang);
          const subtitle = pickLocalized(ad as unknown as Record<string, unknown>, 'subtitle', lang);
          const cta =
            pickLocalized(ad as unknown as Record<string, unknown>, 'ctaText', lang) || 'Open';
          const url = ad.targetUrl || 'https://tv.vndns.net';

          return (
            <div key={ad.id} className="tv-surface-card" style={{ justifyContent: 'space-between' }}>
              <div className="tv-col" style={{ gap: 8 }}>
                <div>
                  <span className="tv-chip tv-chip-info">{ad.badge || 'PARTNER'}</span>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{title}</h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {subtitle}
                </p>
              </div>
              <div className="tv-row-wrap">
                <a
                  className="tv-btn tv-btn-sm tv-btn-primary"
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackAdClick(ad.id)}
                >
                  <ExternalLink size={14} />
                  <span>{cta}</span>
                </a>
                <button
                  type="button"
                  className="tv-btn tv-btn-sm tv-btn-glass"
                  onClick={() => onShowQr(url, title)}
                >
                  <QrCode size={14} />
                  <span>{tr(lang, 'btnShowQr')}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
