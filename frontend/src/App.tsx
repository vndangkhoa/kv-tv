import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCatalog, resolveAbsoluteUrl } from './api/client';
import {
  AppDetailDialog,
  DialerDialog,
  GuideDialog,
  QrCompanionDialog,
} from './components/Dialogs';
import { TvNavBar } from './components/TvNavBar';
import { useSpatialNav } from './hooks/useSpatialNav';
import { useTvBridge } from './hooks/useTvBridge';
import { tr } from './i18n';
import type { AdItem, AppItem, Lang, NavTab, UpdateAppEntry } from './types';
import { PresetsView } from './views/PresetsView';
import { PromoQrView } from './views/PromoQrView';
import { ShortCodesView } from './views/ShortCodesView';
import { StoreView } from './views/StoreView';
import { UpdatesView } from './views/UpdatesView';

interface ToastItem {
  id: number;
  msg: string;
  kind: 'info' | 'success' | 'warning' | 'error';
}

function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'vi';
  const saved = window.localStorage.getItem('kvtv_lang');
  return saved === 'en' || saved === 'vi' ? saved : 'vi';
}

function detectInitialColorMode(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem('kvtv_mode');
  return saved === 'light' || saved === 'dark' ? saved : 'dark';
}

function formatTvClock(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastSeqRef = useRef(1);

  const notify = useCallback(
    (msg: string, kind: 'info' | 'success' | 'warning' | 'error' = 'info') => {
      const id = toastSeqRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, msg, kind }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const [lang, setLang] = useState<Lang>(detectInitialLang);
  const [colorMode, setColorMode] = useState<'dark' | 'light'>(detectInitialColorMode);
  const [activeTab, setActiveTab] = useState<NavTab>('store');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchFocusTick, setSearchFocusTick] = useState<number>(0);
  const [tvClock, setTvClock] = useState<string>(formatTvClock);

  const [apps, setApps] = useState<AppItem[]>([]);
  const [ads, setAds] = useState<AdItem[]>([]);
  const [categories, setCategories] = useState<string[]>([
    'All',
    'Media Center',
    'Streaming',
    'Originals & Cinema',
    'Video & Music',
  ]);
  const [storeVersion, setStoreVersion] = useState<string>('1.1.0');
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [detailApp, setDetailApp] = useState<AppItem | null>(null);
  const [dialerOpen, setDialerOpen] = useState<boolean>(false);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [qrTarget, setQrTarget] = useState<{ url: string; title: string } | null>(null);
  const [updateQueue, setUpdateQueue] = useState<string[]>([]);

  const {
    isNative,
    isTvMode,
    storeAppInfo,
    installedById,
    canInstallUnknown,
    selfUpdate,
    updatesReport,
    checkingUpdates,
    progressById,
    scanAndCheckUpdates,
    installOrUpdateApp,
    installSelfUpdate,
    launchApp,
    uninstallApp,
    openUnknownSourcesSettings,
    cleanTempApks,
  } = useTvBridge({ apps, onNotify: notify });

  useSpatialNav(isTvMode);

  useEffect(() => {
    document.documentElement.lang = lang;
    window.localStorage.setItem('kvtv_lang', lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorMode);
    window.localStorage.setItem('kvtv_mode', colorMode);
  }, [colorMode]);

  useEffect(() => {
    const id = window.setInterval(() => setTvClock(formatTvClock()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (isTvMode) {
      document.documentElement.setAttribute('data-tv-mode', 'true');
    } else {
      document.documentElement.removeAttribute('data-tv-mode');
    }
  }, [isTvMode]);

  const loadStoreCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setLoadError(null);
    try {
      const data = await fetchCatalog(true, isTvMode);
      setApps(data.apps || []);
      setAds(data.ads || []);
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
      if (data.storeInfo?.version) {
        setStoreVersion(data.storeInfo.version);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load store catalog');
    } finally {
      setLoadingCatalog(false);
    }
  }, [isTvMode]);

  useEffect(() => {
    loadStoreCatalog();
  }, [loadStoreCatalog]);

  const backStateRef = useRef({
    detailApp,
    qrTarget,
    dialerOpen,
    guideOpen,
    activeTab,
  });
  backStateRef.current = { detailApp, qrTarget, dialerOpen, guideOpen, activeTab };

  useEffect(() => {
    window.onKVTVBackPress = () => {
      const st = backStateRef.current;
      if (st.qrTarget) {
        setQrTarget(null);
        return true;
      }
      if (st.dialerOpen) {
        setDialerOpen(false);
        return true;
      }
      if (st.guideOpen) {
        setGuideOpen(false);
        return true;
      }
      if (st.detailApp) {
        setDetailApp(null);
        return true;
      }
      if (st.activeTab !== 'store') {
        setActiveTab('store');
        return true;
      }
      return false;
    };
    return () => {
      delete window.onKVTVBackPress;
    };
  }, []);

  useEffect(() => {
    if (!isNative || updateQueue.length === 0) return;
    if (Object.keys(progressById).length > 0) return;

    const remaining = updateQueue.filter((id) => installedById[id]?.updateAvailable);
    if (remaining.length !== updateQueue.length) {
      setUpdateQueue(remaining);
      return;
    }

    const nextApp = apps.find((a) => a.id === remaining[0]);
    if (nextApp) installOrUpdateApp(nextApp);
  }, [apps, installedById, installOrUpdateApp, isNative, progressById, updateQueue]);

  const handleCopy = useCallback(
    async (value: string) => {
      try {
        await navigator.clipboard.writeText(value);
        notify(tr(lang, 'copiedToast'), 'success');
      } catch {
        notify(value, 'info');
      }
    },
    [lang, notify]
  );

  const handleCheckUpdates = useCallback(async () => {
    notify(tr(lang, 'checkingToast'), 'info');
    const report = await scanAndCheckUpdates();
    if (report) notify(tr(lang, 'checkedToast'), 'success');
  }, [lang, notify, scanAndCheckUpdates]);

  const handleUpdateAll = useCallback(
    (entries: UpdateAppEntry[]) => {
      const ids = entries.map((e) => e.id).filter(Boolean);
      if (ids.length === 0) return;
      setUpdateQueue(ids);
      const first = apps.find((a) => a.id === ids[0]);
      if (first) installOrUpdateApp(first);
    },
    [apps, installOrUpdateApp]
  );

  const totalUpdates = updatesReport?.totalUpdates || 0;
  const activeDetailRecord = detailApp ? installedById[detailApp.id] : undefined;
  const activeDetailProgress = detailApp ? progressById[detailApp.id] : undefined;
  const displayVersion = storeAppInfo?.versionName || storeVersion;

  return (
    <div className="tv-app" data-theme={colorMode}>
      <TvNavBar
        lang={lang}
        colorMode={colorMode}
        activeTab={activeTab}
        storeVersion={displayVersion}
        totalUpdates={totalUpdates}
        tvClock={tvClock}
        onSelectTab={setActiveTab}
        onJumpSearch={() => {
          setActiveTab('store');
          setSearchFocusTick((t) => t + 1);
        }}
        onOpenDialer={() => setDialerOpen(true)}
        onOpenQr={() =>
          setQrTarget({
            url: resolveAbsoluteUrl('/kv-store.apk'),
            title: `KV-Store TV v${displayVersion} (2179554)`,
          })
        }
        onOpenGuide={() => setGuideOpen(true)}
        onToggleLang={() => setLang((p) => (p === 'vi' ? 'en' : 'vi'))}
        onToggleMode={() => setColorMode((p) => (p === 'dark' ? 'light' : 'dark'))}
      />

      <main className="tv-main">
        {loadingCatalog ? (
          <>
            <div className="tv-skeleton" style={{ height: isTvMode ? 212 : 292, borderRadius: 24 }} />
            <div className="tv-shelf-track">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="tv-skeleton" style={{ flex: '0 0 160px', height: 108 }} />
              ))}
            </div>
            <div className="tv-shelf-track">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="tv-skeleton" style={{ flex: '0 0 264px', height: 240 }} />
              ))}
            </div>
          </>
        ) : loadError ? (
          <div className="tv-banner tv-banner-err">
            <div className="tv-banner-text">
              <strong>{lang === 'vi' ? 'Lỗi kết nối máy chủ' : 'Catalog Load Failed'}</strong>
              <p>{loadError}</p>
            </div>
            <button type="button" className="tv-btn tv-btn-sm tv-btn-primary" onClick={loadStoreCatalog}>
              {lang === 'vi' ? 'Thử lại' : 'Retry'}
            </button>
          </div>
        ) : activeTab === 'store' ? (
          <StoreView
            lang={lang}
            apps={apps}
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchFocusTick={searchFocusTick}
            isNative={isNative}
            isTvMode={isTvMode}
            installedById={installedById}
            progressById={progressById}
            selfUpdate={selfUpdate}
            updatesReport={updatesReport}
            onInstallApp={installOrUpdateApp}
            onLaunchApp={(a) => launchApp(a.packageName)}
            onOpenDetails={setDetailApp}
            onOpenQr={(a) =>
              setQrTarget({
                url: resolveAbsoluteUrl(a.apkDownloadUrl),
                title: `${a.name} v${a.version}`,
              })
            }
            onGoUpdates={() => setActiveTab('updates')}
          />
        ) : activeTab === 'updates' ? (
          <UpdatesView
            lang={lang}
            apps={apps}
            isNative={isNative}
            canInstallUnknown={canInstallUnknown}
            checkingUpdates={checkingUpdates}
            selfUpdate={selfUpdate}
            updatesReport={updatesReport}
            installedById={installedById}
            progressById={progressById}
            onCheckUpdates={handleCheckUpdates}
            onInstallApp={installOrUpdateApp}
            onSelfUpdate={installSelfUpdate}
            onOpenUnknownSources={openUnknownSourcesSettings}
            onOpenDetails={setDetailApp}
            onUpdateAll={handleUpdateAll}
          />
        ) : activeTab === 'presets' ? (
          <PresetsView
            lang={lang}
            apps={apps}
            isNative={isNative}
            onInstallApp={installOrUpdateApp}
            onOpenDetails={setDetailApp}
          />
        ) : activeTab === 'codes' ? (
          <ShortCodesView
            lang={lang}
            apps={apps}
            onCopy={handleCopy}
            onShowQr={(url, title) => setQrTarget({ url, title })}
            onInstallApp={installOrUpdateApp}
            onOpenDialer={() => setDialerOpen(true)}
          />
        ) : (
          <PromoQrView
            lang={lang}
            ads={ads}
            onShowQr={(url, title) => setQrTarget({ url, title })}
          />
        )}
      </main>

      <footer className="tv-footer">
        <span>KV-Store TV v{displayVersion} · tv.vndns.net</span>
        <div className="tv-row" style={{ gap: 8 }}>
          <span className="tv-chip tv-chip-mono">AFTV 2179554</span>
          <span className="tv-chip tv-chip-mono">/88000</span>
        </div>
      </footer>

      <AppDetailDialog
        lang={lang}
        app={detailApp}
        isNative={isNative}
        detail={activeDetailRecord}
        progress={activeDetailProgress}
        onClose={() => setDetailApp(null)}
        onInstallApp={installOrUpdateApp}
        onLaunchApp={(a) => launchApp(a.packageName)}
        onUninstallApp={uninstallApp}
        onCleanTempApks={() => {
          const removed = cleanTempApks();
          notify(
            removed > 0 ? tr(lang, 'cacheClearedToast') : tr(lang, 'cacheAlreadyCleanToast'),
            removed > 0 ? 'success' : 'info'
          );
          return removed;
        }}
        onCopy={handleCopy}
        onShowQr={(url, title) => setQrTarget({ url, title })}
      />

      <DialerDialog
        lang={lang}
        isOpen={dialerOpen}
        apps={apps}
        onClose={() => setDialerOpen(false)}
        onSelectApp={(a) => setDetailApp(a)}
      />

      <QrCompanionDialog
        lang={lang}
        target={qrTarget}
        onClose={() => setQrTarget(null)}
        onCopy={handleCopy}
      />

      <GuideDialog lang={lang} isOpen={guideOpen} onClose={() => setGuideOpen(false)} />

      {toasts.length > 0 && (
        <div className="tv-toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`tv-toast ${t.kind === 'error' ? 'tv-toast-err' : t.kind === 'success' ? 'tv-toast-ok' : ''}`}
            >
              {t.msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
