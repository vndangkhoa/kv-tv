import { useMemo } from 'react';
import {
  ArrowDownToLine,
  ArrowUpCircle,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { AppLogo, resolveBrandSlug } from '../components/AppLogo';
import { DownloadProgressRow } from '../components/DownloadProgressRow';
import { pickLocalized, tr } from '../i18n';
import type {
  AppItem,
  DownloadProgressState,
  InstalledAppDetail,
  Lang,
  SelfUpdateInfo,
  UpdateAppEntry,
  UpdatesCheckResponse,
} from '../types';

interface UpdatesViewProps {
  lang: Lang;
  apps: AppItem[];
  isNative: boolean;
  canInstallUnknown: boolean;
  checkingUpdates: boolean;
  selfUpdate: SelfUpdateInfo | null;
  updatesReport: UpdatesCheckResponse | null;
  installedById: Record<string, InstalledAppDetail>;
  progressById: Record<string, DownloadProgressState>;
  onCheckUpdates: () => void;
  onInstallApp: (app: AppItem) => void;
  onSelfUpdate: (storeApp?: AppItem) => void;
  onOpenUnknownSources: () => void;
  onOpenDetails: (app: AppItem) => void;
  onUpdateAll: (entries: UpdateAppEntry[]) => void;
}

export function UpdatesView({
  lang,
  apps,
  isNative,
  canInstallUnknown,
  checkingUpdates,
  selfUpdate,
  updatesReport,
  installedById,
  progressById,
  onCheckUpdates,
  onInstallApp,
  onSelfUpdate,
  onOpenUnknownSources,
  onOpenDetails,
  onUpdateAll,
}: UpdatesViewProps) {
  const appMap = useMemo(() => new Map(apps.map((a) => [a.id, a])), [apps]);
  const storeApp = appMap.get('kv-store');
  const selfProgress = progressById['kv-store'];
  const updatesAvailable = updatesReport?.updatesAvailable || [];
  const upToDate = updatesReport?.upToDate || [];

  return (
    <>
      <div className="tv-page-head">
        <div>
          <h1 className="tv-page-title">{tr(lang, 'updatesTitle')}</h1>
          <p className="tv-page-sub">
            {isNative ? tr(lang, 'updatesSubtitleTv') : tr(lang, 'updatesSubtitleWeb')}
          </p>
        </div>

        <div className="tv-row-wrap">
          {isNative && updatesAvailable.length > 0 && (
            <button
              type="button"
              className="tv-btn tv-btn-accent"
              onClick={() => onUpdateAll(updatesAvailable)}
            >
              <ArrowUpCircle size={16} />
              <span>
                {tr(lang, 'btnUpdateAll')} ({updatesAvailable.length})
              </span>
            </button>
          )}
          <button
            type="button"
            className="tv-btn tv-btn-glass"
            disabled={checkingUpdates}
            onClick={onCheckUpdates}
          >
            <RefreshCw size={15} />
            <span>{tr(lang, 'btnCheckUpdates')}</span>
          </button>
        </div>
      </div>

      {isNative && !canInstallUnknown && (
        <div className="tv-banner tv-banner-warn">
          <div className="tv-banner-text">
            <strong>{tr(lang, 'updatesPermissionMissing')}</strong>
          </div>
          <button type="button" className="tv-btn tv-btn-sm tv-btn-primary" onClick={onOpenUnknownSources}>
            {tr(lang, 'updatesOpenPermission')}
          </button>
        </div>
      )}

      {!isNative && (
        <div className="tv-banner tv-banner-info">
          <div className="tv-banner-text">
            <strong>{tr(lang, 'updatesWebBannerTitle')}</strong>
            <p>{tr(lang, 'updatesWebBannerDesc')}</p>
          </div>
          {storeApp && (
            <button type="button" className="tv-btn tv-btn-sm tv-btn-primary" onClick={() => onInstallApp(storeApp)}>
              <ArrowDownToLine size={14} />
              <span>
                {tr(lang, 'btnDownloadApk')} (v{storeApp.version})
              </span>
            </button>
          )}
        </div>
      )}

      {storeApp && (
        <div className="tv-surface-card tv-preset-card brand-store">
          <div className="tv-row-between">
            <div className="tv-row" style={{ gap: 14 }}>
              <AppLogo id="kv-store" size="md" />
              <div className="tv-col" style={{ gap: 4 }}>
                <div className="tv-row-wrap">
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{tr(lang, 'updatesSelfCardTitle')}</h3>
                  <span className={`tv-chip ${selfUpdate?.updateAvailable ? 'tv-chip-warn' : 'tv-chip-ok'}`}>
                    {selfUpdate?.updateAvailable ? tr(lang, 'statusUpdate') : `v${storeApp.version}`}
                  </span>
                </div>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {selfUpdate?.updateAvailable
                    ? `${tr(lang, 'versionCurrent')}: v${selfUpdate.currentVersionName || '1.0.0'} → v${selfUpdate.latestVersionName}`
                    : isNative
                      ? tr(lang, 'updatesSelfUpToDate')
                      : `${tr(lang, 'versionLatest')}: v${storeApp.version} (${storeApp.fileSizeFormatted || storeApp.size})`}
                </span>
              </div>
            </div>

            {selfProgress ? (
              <div style={{ minWidth: 220 }}>
                <DownloadProgressRow lang={lang} progress={selfProgress} />
              </div>
            ) : (
              <div className="tv-row-wrap">
                <button
                  type="button"
                  className={`tv-btn tv-btn-sm ${selfUpdate?.updateAvailable ? 'tv-btn-accent' : 'tv-btn-glass'}`}
                  onClick={() =>
                    selfUpdate?.updateAvailable || !isNative
                      ? onSelfUpdate(storeApp)
                      : onCheckUpdates()
                  }
                >
                  {selfUpdate?.updateAvailable || !isNative
                    ? tr(lang, isNative ? 'btnUpdate' : 'btnDownloadApk')
                    : tr(lang, 'btnCheckUpdates')}
                </button>
                <button type="button" className="tv-btn tv-btn-sm tv-btn-ghost" onClick={() => onOpenDetails(storeApp)}>
                  {tr(lang, 'btnDetails')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {isNative ? (
        <>
          <section className="tv-section">
            <div className="tv-section-title-group">
              <h2 className="tv-section-title">{tr(lang, 'updatesSectionAvailable')}</h2>
              <span className="tv-section-count">{updatesAvailable.length}</span>
            </div>

            {updatesAvailable.length === 0 ? (
              <div className="tv-surface-card">
                <div className="tv-row" style={{ gap: 12 }}>
                  <CheckCircle2 size={22} color="var(--ok)" />
                  <div className="tv-col" style={{ gap: 2 }}>
                    <strong>{tr(lang, 'updatesEmptyTitle')}</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {tr(lang, 'updatesEmptyDesc')}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              updatesAvailable.map((entry) => {
                const fullApp = appMap.get(entry.id);
                const prog = progressById[entry.id];
                const detail = installedById[entry.id];
                const changelog = lang === 'vi' ? entry.changelog_vi : entry.changelog_en;
                return (
                  <div key={entry.id} className={`tv-surface-card tv-preset-card brand-${resolveBrandSlug(entry.id, fullApp?.iconType)}`}>
                    <div className="tv-row-between">
                      <div className="tv-row" style={{ gap: 14 }}>
                        <AppLogo id={entry.id} iconType={fullApp?.iconType} size="md" />
                        <div className="tv-col" style={{ gap: 4 }}>
                          <div className="tv-row-wrap">
                            <strong>{entry.name}</strong>
                            <span className="tv-chip tv-chip-warn">
                              v{entry.installedVersion || '?'} → v{entry.latestVersion}
                            </span>
                            {entry.signatureMismatch && (
                              <span className="tv-chip tv-chip-accent">{tr(lang, 'statusSignatureSwap')}</span>
                            )}
                          </div>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {entry.packageName} · {entry.size}
                          </span>
                        </div>
                      </div>

                      {fullApp && (
                        <div className="tv-row-wrap">
                          <button type="button" className="tv-btn tv-btn-sm tv-btn-accent" onClick={() => onInstallApp(fullApp)}>
                            <ArrowUpCircle size={14} />
                            <span>{tr(lang, 'btnUpdate')}</span>
                          </button>
                          <button type="button" className="tv-btn tv-btn-sm tv-btn-glass" onClick={() => onOpenDetails(fullApp)}>
                            {tr(lang, 'btnDetails')}
                          </button>
                        </div>
                      )}
                    </div>

                    {prog && <DownloadProgressRow lang={lang} progress={prog} />}
                    {changelog && (
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                        {changelog}
                      </p>
                    )}
                    {detail?.signatureMismatch && (
                      <div className="tv-row" style={{ color: 'var(--accent-text)', fontSize: '0.78rem' }}>
                        <ShieldAlert size={14} />
                        <span>
                          {lang === 'vi'
                            ? 'KV-Store sẽ tự mở hộp thoại gỡ bản cũ khác chữ ký trước khi cài bản mới.'
                            : 'KV-Store will prompt to uninstall the incompatible signature first.'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>

          {upToDate.length > 0 && (
            <section className="tv-section">
              <div className="tv-section-title-group">
                <h2 className="tv-section-title">{tr(lang, 'updatesSectionUpToDate')}</h2>
                <span className="tv-section-count">{upToDate.length}</span>
              </div>
              <div className="tv-surface-card">
                {upToDate.map((u) => {
                  const fullApp = appMap.get(u.id);
                  return (
                    <div key={u.id} className="tv-row-between">
                      <div className="tv-row">
                        <span className="tv-dot" />
                        <span style={{ fontWeight: 600 }}>{u.name}</span>
                        <span className="tv-chip tv-chip-mono">v{u.latestVersion}</span>
                      </div>
                      {fullApp && (
                        <button type="button" className="tv-btn tv-btn-sm tv-btn-ghost" onClick={() => onOpenDetails(fullApp)}>
                          {tr(lang, 'btnDetails')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      ) : (
        <section className="tv-section">
          <div className="tv-section-title-group">
            <h2 className="tv-section-title">{tr(lang, 'updatesSectionCatalog')}</h2>
            <span className="tv-section-count">{apps.length}</span>
          </div>
          <div className="tv-table-wrap">
            <table className="tv-table">
              <thead>
                <tr>
                  <th>{lang === 'vi' ? 'Ứng dụng' : 'Application'}</th>
                  <th>{tr(lang, 'versionLatest')}</th>
                  <th>{tr(lang, 'whatsNewTitle')}</th>
                  <th>SHA-256 / Code</th>
                  <th style={{ textAlign: 'right' }}>{lang === 'vi' ? 'Thao tác' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((item) => {
                  const changelog =
                    pickLocalized(item as unknown as Record<string, unknown>, 'changelog', lang) ||
                    pickLocalized(item as unknown as Record<string, unknown>, 'presetSummary', lang);
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="tv-row" style={{ gap: 12 }}>
                          <AppLogo id={item.id} iconType={item.iconType} size="sm" />
                          <div className="tv-col" style={{ gap: 2 }}>
                            <strong>{item.name}</strong>
                            <span className="tv-code-inline">{item.packageName}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="tv-col" style={{ gap: 4 }}>
                          <span className="tv-chip tv-chip-info tv-chip-mono">v{item.version}</span>
                          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {item.fileSizeFormatted || item.size} · #{item.versionCode}
                          </span>
                        </div>
                      </td>
                      <td style={{ maxWidth: 320, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {changelog}
                      </td>
                      <td>
                        <div className="tv-col" style={{ gap: 4 }}>
                          <span className="tv-code-inline">{item.sha256 ? `${item.sha256.slice(0, 12)}…` : '-'}</span>
                          <span className="tv-chip tv-chip-mono">
                            {item.aftvCode ? `AFTV ${item.aftvCode}` : `/${item.shortCode}`}
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div className="tv-row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                          <button type="button" className="tv-btn tv-btn-sm tv-btn-accent" onClick={() => onInstallApp(item)}>
                            <ArrowDownToLine size={13} />
                            <span>{tr(lang, 'btnDownloadApk')}</span>
                          </button>
                          <button type="button" className="tv-btn tv-btn-sm tv-btn-glass" onClick={() => onOpenDetails(item)}>
                            {tr(lang, 'btnDetails')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
