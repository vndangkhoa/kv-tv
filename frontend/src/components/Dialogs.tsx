import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  CheckCircle2,
  Copy,
  Delete,
  ExternalLink,
  Play,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import { fetchQrSvg, getPrimaryDownloadPath, resolveAbsoluteUrl } from '../api/client';
import { pickLocalized, pickLocalizedList, tr } from '../i18n';
import type {
  AppItem,
  DownloadProgressState,
  InstalledAppDetail,
  Lang,
} from '../types';
import { AppLogo, resolveBrandSlug } from './AppLogo';
import { DownloadProgressRow } from './DownloadProgressRow';

function NativeDialog({
  isOpen,
  onClose,
  small = false,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  small?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={ref}
      className={`tv-dialog ${small ? 'tv-dialog-sm' : ''}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="tv-dialog-sheet">{children}</div>
    </dialog>
  );
}

interface AppDetailDialogProps {
  lang: Lang;
  app: AppItem | null;
  isNative: boolean;
  detail?: InstalledAppDetail;
  progress?: DownloadProgressState;
  onClose: () => void;
  onInstallApp: (app: AppItem) => void;
  onLaunchApp: (app: AppItem) => void;
  onUninstallApp: (pkg: string) => void;
  onCleanTempApks?: () => number;
  onCopy: (val: string) => void;
  onShowQr: (url: string, title: string) => void;
}

export function AppDetailDialog({
  lang,
  app,
  isNative,
  detail,
  progress,
  onClose,
  onInstallApp,
  onLaunchApp,
  onUninstallApp,
  onCleanTempApks,
  onCopy,
  onShowQr,
}: AppDetailDialogProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');

  useEffect(() => {
    if (!app?.apkVariants || app.apkVariants.length === 0) {
      setSelectedVariantId('');
      return;
    }
    const preferred = app.apkVariants.find((v) => v.recommended) || app.apkVariants[0];
    setSelectedVariantId(preferred?.id || '');
  }, [app]);

  if (!app) return null;

  const variants = app.apkVariants || [];
  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ||
    variants.find((v) => v.recommended) ||
    variants[0] ||
    null;

  const effectiveApp: AppItem = activeVariant
    ? {
        ...app,
        name: activeVariant.recommended ? app.name : `${app.name} (${activeVariant.id})`,
        version: activeVariant.version || app.version,
        versionCode: activeVariant.versionCode || app.versionCode,
        size: activeVariant.size || app.size,
        fileSizeFormatted: activeVariant.size || app.fileSizeFormatted,
        arch: activeVariant.arch || app.arch,
        sha256: activeVariant.sha256 || app.sha256,
        signingCertSha256: activeVariant.signingCertSha256 || app.signingCertSha256,
        apkFileName: activeVariant.apkFileName || app.apkFileName,
        apkDownloadUrl: activeVariant.apkDownloadUrl || app.apkDownloadUrl,
        primaryApkUrl: activeVariant.primaryApkUrl || app.primaryApkUrl,
        fallbackDownloadUrl: activeVariant.fallbackDownloadUrl || app.fallbackDownloadUrl,
        backupApkUrl: activeVariant.backupApkUrl || app.backupApkUrl,
      }
    : app;

  const slug = resolveBrandSlug(app.id, app.iconType);
  const edition = pickLocalized(app as unknown as Record<string, unknown>, 'edition', lang);
  const desc = pickLocalized(app as unknown as Record<string, unknown>, 'description', lang);
  const changelog = pickLocalized(app as unknown as Record<string, unknown>, 'changelog', lang);
  const notes = pickLocalized(app as unknown as Record<string, unknown>, 'notes', lang);
  const features = pickLocalizedList(
    app as unknown as Record<string, unknown>,
    'presetFeatures',
    lang
  );
  const downloadUrl = resolveAbsoluteUrl(getPrimaryDownloadPath(effectiveApp));
  const variantHint = activeVariant
    ? lang === 'vi'
      ? activeVariant.hint_vi || activeVariant.hint_en || ''
      : activeVariant.hint_en || activeVariant.hint_vi || ''
    : '';

  return (
    <NativeDialog isOpen={Boolean(app)} onClose={onClose}>
      <div className={`tv-dialog-hero brand-${slug}`}>
        <div className="tv-row-between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <div className="tv-row" style={{ gap: 16 }}>
            <AppLogo id={app.id} iconType={app.iconType} size="lg" />
            <div className="tv-col" style={{ gap: 3 }}>
              <h2 style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '-0.02em' }}>{app.name}</h2>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {edition} · v{effectiveApp.version} ({effectiveApp.fileSizeFormatted || effectiveApp.size})
              </span>
            </div>
          </div>
          <button type="button" className="tv-icon-btn" aria-label={tr(lang, 'btnClose')} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="tv-row-wrap">
          <span className="tv-chip tv-chip-accent tv-chip-mono">
            AFTV {app.aftvCode || app.shortCode}
          </span>
          <span className="tv-chip tv-chip-mono">/{app.shortCode}</span>
          <span className="tv-chip">{app.minAndroid || 'Android TV'}</span>
          <span className="tv-chip">{effectiveApp.arch || 'Universal'}</span>
          {detail?.installed && (
            <span className={`tv-chip ${detail.updateAvailable ? 'tv-chip-warn' : 'tv-chip-ok'}`}>
              {detail.updateAvailable
                ? `${tr(lang, 'statusUpdate')} (${detail.installedVersionName || detail.installedVersionCode} → ${effectiveApp.version})`
                : `${tr(lang, 'statusInstalled')} (${detail.installedVersionName || effectiveApp.version})`}
            </span>
          )}
        </div>
      </div>

      <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{desc}</p>

      {notes && (
        <div
          className={`tv-banner ${
            app.id === 'smarttube-tv' || app.id === 'kodi-kv' || app.id === 'kodi-legacy'
              ? 'tv-banner-warn'
              : 'tv-banner-info'
          }`}
        >
          <div className="tv-banner-text">
            <strong>
              {app.id === 'smarttube-tv'
                ? tr(lang, 'smartTubeNoteTitle')
                : app.id === 'kodi-kv' || app.id === 'kodi-legacy'
                  ? tr(lang, 'kodiNoteTitle')
                  : tr(lang, 'btnGuide')}
            </strong>
            <p>{notes}</p>
          </div>
        </div>
      )}

      {variants.length > 1 && (
        <div className="tv-surface-card" style={{ padding: 14, gap: 10 }}>
          <strong style={{ fontSize: '0.8rem' }}>{tr(lang, 'variantSelectorTitle')}</strong>
          <div className="tv-row-wrap">
            {variants.map((v) => {
              const isSelected = activeVariant?.id === v.id;
              const label = lang === 'vi' ? v.label_vi : v.label_en;
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`tv-btn tv-btn-sm ${isSelected ? 'tv-btn-primary' : 'tv-btn-glass'}`}
                  onClick={() => setSelectedVariantId(v.id)}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {variantHint && (
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {variantHint}
            </p>
          )}
          {isNative && (app.id === 'kodi-kv' || app.id === 'kodi-legacy') && (
            <div className="tv-row-wrap">
              {onCleanTempApks && (
                <button
                  type="button"
                  className="tv-btn tv-btn-sm tv-btn-glass"
                  onClick={() => onCleanTempApks()}
                >
                  <Delete size={14} />
                  <span>{tr(lang, 'btnClearCache')}</span>
                </button>
              )}
              <button
                type="button"
                className="tv-btn tv-btn-sm tv-btn-danger"
                onClick={() => onUninstallApp(detail?.installedPackage || app.packageName)}
              >
                <Trash2 size={14} />
                <span>{tr(lang, 'btnForceUninstallKodi')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {changelog && (
        <div className="tv-surface-card" style={{ padding: 14, gap: 6 }}>
          <strong style={{ fontSize: '0.8rem' }}>
            {tr(lang, 'whatsNewTitle')} (v{app.version})
          </strong>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
            {changelog}
          </p>
        </div>
      )}

      {features.length > 0 && (
        <ul className="tv-feature-list">
          {features.map((f, idx) => (
            <li key={idx}>
              <CheckCircle2 size={15} />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="tv-divider" />

      <div className="tv-col" style={{ gap: 6, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
        <div>
          Package: <span className="tv-code-inline">{app.packageName}</span>
        </div>
        <div>
          SHA-256: <span className="tv-code-inline">{effectiveApp.sha256}</span>
        </div>
      </div>

      {progress && <DownloadProgressRow lang={lang} progress={progress} />}

      <div className="tv-row-between">
        <div className="tv-row-wrap">
          {isNative && detail?.installed && !detail?.updateAvailable ? (
            <button type="button" className="tv-btn tv-btn-accent" onClick={() => onLaunchApp(app)}>
              <Play size={15} />
              <span>{tr(lang, 'btnOpen')}</span>
            </button>
          ) : (
            <button type="button" className="tv-btn tv-btn-accent" onClick={() => onInstallApp(effectiveApp)}>
              <ArrowDownToLine size={15} />
              <span>
                {isNative
                  ? detail?.updateAvailable
                    ? tr(lang, 'btnUpdate')
                    : tr(lang, 'btnInstall')
                  : tr(lang, 'btnDownloadApk')}
              </span>
            </button>
          )}
          {effectiveApp.backupApkUrl && !isNative && (
            <a className="tv-btn tv-btn-glass" href={effectiveApp.backupApkUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={14} />
              <span>{tr(lang, 'btnBackupDownload')}</span>
            </a>
          )}
          <button
            type="button"
            className="tv-btn tv-btn-glass"
            onClick={() => onShowQr(downloadUrl, `${effectiveApp.name} v${effectiveApp.version}`)}
          >
            <QrCode size={14} />
            <span>{tr(lang, 'btnShowQr')}</span>
          </button>
          <button type="button" className="tv-btn tv-btn-ghost" onClick={() => onCopy(downloadUrl)}>
            <Copy size={14} />
            <span>{tr(lang, 'btnCopyUrl')}</span>
          </button>
        </div>

        <div className="tv-row-wrap">
          {isNative && detail?.installed && (
            <button
              type="button"
              className="tv-btn tv-btn-danger"
              onClick={() => onUninstallApp(detail.installedPackage || app.packageName)}
            >
              <Trash2 size={14} />
              <span>{tr(lang, 'btnUninstall')}</span>
            </button>
          )}
          <button type="button" className="tv-btn tv-btn-ghost" onClick={onClose}>
            {tr(lang, 'btnClose')}
          </button>
        </div>
      </div>
    </NativeDialog>
  );
}

interface DialerDialogProps {
  lang: Lang;
  isOpen: boolean;
  apps: AppItem[];
  onClose: () => void;
  onSelectApp: (app: AppItem) => void;
}

export function DialerDialog({
  lang,
  isOpen,
  apps,
  onClose,
  onSelectApp,
}: DialerDialogProps) {
  const [code, setCode] = useState('88');
  const matched = apps.find(
    (a) =>
      a.shortCode === code ||
      a.aftvCode === code ||
      a.ultraShortPath?.endsWith(`/${code}`)
  );
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '<-'];

  return (
    <NativeDialog isOpen={isOpen} onClose={onClose} small>
      <div className="tv-row-between" style={{ flexWrap: 'nowrap' }}>
        <div className="tv-col" style={{ gap: 2 }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{tr(lang, 'dialerTitle')}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {tr(lang, 'dialerSubtitle')}
          </span>
        </div>
        <button type="button" className="tv-icon-btn" aria-label={tr(lang, 'btnClose')} onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <input
        type="text"
        className="tv-search-input"
        style={{ paddingLeft: 16, fontSize: '1.1rem', fontFamily: 'var(--font-mono)', height: 46 }}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="88000 / 2179554"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matched) {
            onSelectApp(matched);
            onClose();
          }
        }}
      />

      <div className="tv-dialer-grid">
        {digits.map((d) => (
          <button
            key={d}
            type="button"
            className="tv-dialer-key"
            onClick={() => {
              if (d === 'C') setCode('');
              else if (d === '<-') setCode((p) => p.slice(0, -1));
              else setCode((p) => (p.length < 8 ? `${p}${d}` : p));
            }}
          >
            {d === '<-' ? <Delete size={17} /> : d}
          </button>
        ))}
      </div>

      <div className="tv-row-wrap">
        {apps.map((a) => (
          <button
            key={a.id}
            type="button"
            className="tv-chip tv-chip-mono"
            style={{ cursor: 'pointer', height: 28 }}
            onClick={() => {
              setCode(a.shortCode);
              onSelectApp(a);
              onClose();
            }}
          >
            {a.shortCode} · {a.name.replace(/\s*\(.*?\)\s*/g, '').trim()}
          </button>
        ))}
      </div>

      <div className="tv-row-between">
        <span style={{ fontSize: '0.78rem', color: matched ? 'var(--accent-text)' : 'var(--text-muted)' }}>
          {matched
            ? `${matched.name} v${matched.version}`
            : lang === 'vi'
              ? 'Nhập 0–7, 88000–88107 hoặc mã 7 số'
              : 'Enter 0–7, 88000–88107 or 7-digit AFTV code'}
        </span>
        <button type="button" className="tv-btn tv-btn-sm tv-btn-ghost" onClick={onClose}>
          {tr(lang, 'btnClose')}
        </button>
      </div>
    </NativeDialog>
  );
}

interface QrCompanionDialogProps {
  lang: Lang;
  target: { url: string; title: string } | null;
  onClose: () => void;
  onCopy: (val: string) => void;
}

export function QrCompanionDialog({
  lang,
  target,
  onClose,
  onCopy,
}: QrCompanionDialogProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!target) {
      setSvgMarkup('');
      return;
    }
    let alive = true;
    setLoading(true);
    fetchQrSvg(target.url)
      .then((svg) => {
        if (alive) setSvgMarkup(svg);
      })
      .catch(() => {
        if (alive) setSvgMarkup('');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [target]);

  if (!target) return null;

  return (
    <NativeDialog isOpen={Boolean(target)} onClose={onClose} small>
      <div className="tv-row-between" style={{ flexWrap: 'nowrap' }}>
        <div className="tv-col" style={{ gap: 2 }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{tr(lang, 'qrTitle')}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{target.title}</span>
        </div>
        <button type="button" className="tv-icon-btn" aria-label={tr(lang, 'btnClose')} onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      {loading ? (
        <div className="tv-skeleton" style={{ width: 218, height: 218, margin: '0 auto' }} />
      ) : (
        <div className="tv-qr-box">
          <img
            src={`data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`}
            alt={target.title}
          />
        </div>
      )}

      <span className="tv-code-inline">{target.url}</span>

      <div className="tv-row" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="tv-btn tv-btn-sm tv-btn-glass" onClick={() => onCopy(target.url)}>
          <Copy size={14} />
          <span>{tr(lang, 'btnCopyUrl')}</span>
        </button>
        <button type="button" className="tv-btn tv-btn-sm tv-btn-primary" onClick={onClose}>
          {tr(lang, 'btnClose')}
        </button>
      </div>
    </NativeDialog>
  );
}

interface GuideDialogProps {
  lang: Lang;
  isOpen: boolean;
  onClose: () => void;
}

export function GuideDialog({ lang, isOpen, onClose }: GuideDialogProps) {
  const items =
    lang === 'vi'
      ? [
          'Mở Google Play / CH Play trên Android TV → cài ứng dụng Downloader by AFTVnews.',
          'Bật Tùy chọn nhà phát triển → cho phép Downloader cài ứng dụng không rõ nguồn gốc.',
          'Mở Downloader → nhập 2179554 (hoặc tv.vndns.net/0) để cài KV-Store TV v1.1.0.',
          'Trong KV-Store TV, mở tab Cập nhật để quét và nâng cấp 1-chạm tất cả ứng dụng trên TV.',
        ]
      : [
          'Install Downloader by AFTVnews from Google Play on your Android TV or Google TV.',
          'Enable Unknown Sources permission for Downloader in Android TV Settings → Security.',
          'Enter 2179554 (or tv.vndns.net/0) to install KV-Store TV v1.1.0 directly.',
          'Open the Updates tab in KV-Store TV anytime to scan installed packages and update in 1 click.',
        ];

  return (
    <NativeDialog isOpen={isOpen} onClose={onClose}>
      <div className="tv-row-between" style={{ flexWrap: 'nowrap' }}>
        <div className="tv-col" style={{ gap: 2 }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{tr(lang, 'guideTitle')}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            tv.vndns.net · Downloader 2179554
          </span>
        </div>
        <button type="button" className="tv-icon-btn" aria-label={tr(lang, 'btnClose')} onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <ul className="tv-feature-list" style={{ gap: 12 }}>
        {items.map((step, i) => (
          <li key={i} style={{ alignItems: 'center' }}>
            <span className="tv-chip tv-chip-accent tv-chip-mono">{i + 1}</span>
            <span style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>{step}</span>
          </li>
        ))}
      </ul>

      <div className="tv-row" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="tv-btn tv-btn-sm tv-btn-primary" onClick={onClose}>
          {tr(lang, 'btnClose')}
        </button>
      </div>
    </NativeDialog>
  );
}
