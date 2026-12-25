import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpCircle, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { TvBannerTile, TvLauncherTile } from '../components/TvAppTile';
import { TvSpotlightHero } from '../components/TvSpotlightHero';
import { CATEGORY_LABELS, pickLocalized, tr } from '../i18n';
import type {
  AppItem,
  DownloadProgressState,
  InstalledAppDetail,
  Lang,
  SelfUpdateInfo,
  UpdatesCheckResponse,
} from '../types';

interface StoreViewProps {
  lang: Lang;
  apps: AppItem[];
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchFocusTick?: number;
  isNative: boolean;
  isTvMode: boolean;
  installedById: Record<string, InstalledAppDetail>;
  progressById: Record<string, DownloadProgressState>;
  selfUpdate: SelfUpdateInfo | null;
  updatesReport: UpdatesCheckResponse | null;
  onInstallApp: (app: AppItem) => void;
  onLaunchApp: (app: AppItem) => void;
  onOpenDetails: (app: AppItem) => void;
  onOpenQr: (app: AppItem) => void;
  onGoUpdates: () => void;
}

function ShelfSection({
  title,
  count,
  lang,
  isTvMode,
  children,
}: {
  title: string;
  count: number;
  lang: Lang;
  isTvMode: boolean;
  children: React.ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByDir = (dir: -1 | 1) => {
    trackRef.current?.scrollBy({ left: dir * 600, behavior: 'smooth' });
  };

  return (
    <section className="tv-section">
      <div className="tv-section-head">
        <div className="tv-section-title-group">
          <h2 className="tv-section-title">{title}</h2>
          <span className="tv-section-count">{count}</span>
        </div>
        {!isTvMode && (
          <div className="tv-row tv-hide-mobile" style={{ gap: 6 }}>
            <button
              type="button"
              className="tv-icon-btn"
              aria-label={tr(lang, 'btnScrollLeft')}
              onClick={() => scrollByDir(-1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="tv-icon-btn"
              aria-label={tr(lang, 'btnScrollRight')}
              onClick={() => scrollByDir(1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
      <div ref={trackRef} className="tv-shelf-track">
        {children}
      </div>
    </section>
  );
}

export function StoreView({
  lang,
  apps,
  categories,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  searchFocusTick = 0,
  isNative,
  isTvMode,
  installedById,
  progressById,
  selfUpdate,
  updatesReport,
  onInstallApp,
  onLaunchApp,
  onOpenDetails,
  onOpenQr,
  onGoUpdates,
}: StoreViewProps) {
  const [spotlightId, setSpotlightId] = useState<string>('kv-store');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchFocusTick > 0 && searchRef.current) {
      searchRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchRef.current.focus();
    }
  }, [searchFocusTick]);

  const totalUpdates = updatesReport?.totalUpdates || 0;

  const featuredApps = useMemo(() => {
    const picked = apps.filter((a) => a.featured);
    return (picked.length > 0 ? picked : apps).slice(0, 6);
  }, [apps]);

  const spotlightApp = useMemo(() => {
    return apps.find((a) => a.id === spotlightId) || featuredApps[0] || apps[0] || null;
  }, [apps, featuredApps, spotlightId]);

  const filteredApps = useMemo(() => {
    return apps.filter((app) => {
      if (selectedCategory !== 'All' && app.category !== selectedCategory) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return [
        app.name,
        app.packageName,
        app.shortCode,
        app.aftvCode || '',
        app.category,
        pickLocalized(app as unknown as Record<string, unknown>, 'edition', lang),
        pickLocalized(app as unknown as Record<string, unknown>, 'presetSummary', lang),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [apps, lang, searchQuery, selectedCategory]);

  const showShelves = selectedCategory === 'All' && !searchQuery.trim();

  const mediaApps = useMemo(
    () =>
      apps.filter(
        (a) =>
          a.id !== 'kv-store' &&
          (a.category === 'Media Center' ||
            a.category === 'Streaming' ||
            a.category === 'Originals & Cinema')
      ),
    [apps]
  );

  const videoAndStoreApps = useMemo(
    () => apps.filter((a) => a.category === 'Video & Music' || a.id === 'kv-store'),
    [apps]
  );

  return (
    <>
      {(selfUpdate?.updateAvailable || totalUpdates > 0) && (
        <div className="tv-banner tv-banner-warn">
          <div className="tv-banner-text">
            <strong>
              {selfUpdate?.updateAvailable
                ? `${tr(lang, 'updateBannerSelfTitle')} (v${selfUpdate.latestVersionName})`
                : `${tr(lang, 'updateBannerAppsTitle')} (${totalUpdates})`}
            </strong>
            <p>
              {selfUpdate?.updateAvailable
                ? lang === 'vi'
                  ? 'Nhấn để nâng cấp KV-Store TV lên phiên bản mới nhất.'
                  : 'Upgrade KV-Store TV in place to the latest release.'
                : lang === 'vi'
                  ? 'Đã phát hiện bản mới cho ứng dụng đã cài trên TV.'
                  : 'Newer versions are available for apps installed on this TV.'}
            </p>
          </div>
          <button type="button" className="tv-btn tv-btn-sm tv-btn-primary" onClick={onGoUpdates}>
            <ArrowUpCircle size={15} />
            <span>{tr(lang, 'updateBannerBtn')}</span>
          </button>
        </div>
      )}

      {spotlightApp && (
        <TvSpotlightHero
          lang={lang}
          app={spotlightApp}
          featuredApps={featuredApps}
          onSelectSpotlight={(a) => setSpotlightId(a.id)}
          isNative={isNative}
          isTvMode={isTvMode}
          detail={installedById[spotlightApp.id]}
          progress={progressById[spotlightApp.id]}
          selfUpdate={selfUpdate}
          onInstallApp={onInstallApp}
          onLaunchApp={onLaunchApp}
          onOpenDetails={onOpenDetails}
          onOpenQr={onOpenQr}
        />
      )}

      {showShelves && apps.length > 0 && (
        <ShelfSection
          title={tr(lang, 'shelfLauncherTitle')}
          count={apps.length}
          lang={lang}
          isTvMode={isTvMode}
        >
          {apps.map((app) => (
            <TvLauncherTile
              key={app.id}
              lang={lang}
              app={app}
              isActive={spotlightApp?.id === app.id}
              isNative={isNative}
              detail={installedById[app.id]}
              onSpotlight={(a) => setSpotlightId(a.id)}
              onOpen={onOpenDetails}
            />
          ))}
        </ShelfSection>
      )}

      <div className="tv-filter-bar">
        <div className="tv-filter-pills" role="tablist" aria-label={tr(lang, 'categoryLabel')}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`tv-filter-pill ${selectedCategory === cat ? 'is-active' : ''}`}
              onClick={() => onCategoryChange(cat)}
            >
              {CATEGORY_LABELS[lang]?.[cat] || cat}
            </button>
          ))}
        </div>

        <div className="tv-search-wrap">
          <div className="tv-search">
            <span className="tv-search-icon">
              <Search size={15} />
            </span>
            <input
              ref={searchRef}
              type="text"
              className="tv-search-input"
              aria-label={tr(lang, 'searchLabel')}
              placeholder={tr(lang, 'searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="tv-search-clear"
                aria-label="Clear search"
                onClick={() => onSearchChange('')}
              >
                <X size={13} />
              </button>
            )}
          </div>
          <span className="tv-section-count tv-hide-mobile" style={{ whiteSpace: 'nowrap' }}>
            {filteredApps.length} / {apps.length}
          </span>
        </div>
      </div>

      {filteredApps.length === 0 ? (
        <div className="tv-surface-card" style={{ alignItems: 'center', padding: 40, textAlign: 'center' }}>
          <h3 style={{ margin: 0 }}>{tr(lang, 'noAppsFound')}</h3>
          <button
            type="button"
            className="tv-btn tv-btn-sm tv-btn-glass"
            onClick={() => {
              onSearchChange('');
              onCategoryChange('All');
            }}
          >
            {lang === 'vi' ? 'Đặt lại bộ lọc' : 'Reset filters'}
          </button>
        </div>
      ) : showShelves ? (
        <>
          <ShelfSection
            title={tr(lang, 'shelfMediaTitle')}
            count={mediaApps.length}
            lang={lang}
            isTvMode={isTvMode}
          >
            {mediaApps.map((app) => (
              <TvBannerTile
                key={app.id}
                lang={lang}
                app={app}
                inShelf
                isNative={isNative}
                detail={installedById[app.id]}
                progress={progressById[app.id]}
                onSpotlight={(a) => setSpotlightId(a.id)}
                onInstallApp={onInstallApp}
                onLaunchApp={onLaunchApp}
                onOpenDetails={onOpenDetails}
              />
            ))}
          </ShelfSection>

          <ShelfSection
            title={tr(lang, 'shelfVideoTitle')}
            count={videoAndStoreApps.length}
            lang={lang}
            isTvMode={isTvMode}
          >
            {videoAndStoreApps.map((app) => (
              <TvBannerTile
                key={app.id}
                lang={lang}
                app={app}
                inShelf
                isNative={isNative}
                detail={installedById[app.id]}
                progress={progressById[app.id]}
                onSpotlight={(a) => setSpotlightId(a.id)}
                onInstallApp={onInstallApp}
                onLaunchApp={onLaunchApp}
                onOpenDetails={onOpenDetails}
              />
            ))}
          </ShelfSection>
        </>
      ) : (
        <div className="tv-grid">
          {filteredApps.map((app) => (
            <TvBannerTile
              key={app.id}
              lang={lang}
              app={app}
              isNative={isNative}
              detail={installedById[app.id]}
              progress={progressById[app.id]}
              onSpotlight={(a) => setSpotlightId(a.id)}
              onInstallApp={onInstallApp}
              onLaunchApp={onLaunchApp}
              onOpenDetails={onOpenDetails}
            />
          ))}
        </div>
      )}
    </>
  );
}
