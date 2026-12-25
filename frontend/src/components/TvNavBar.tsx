import {
  ArrowUpCircle,
  BookOpen,
  Grid3x3,
  Hash,
  Layers,
  Moon,
  QrCode,
  Search,
  Sparkles,
  Store,
  Sun,
} from 'lucide-react';
import { tr } from '../i18n';
import type { Lang, NavTab } from '../types';
import { AppLogo } from './AppLogo';

interface TvNavBarProps {
  lang: Lang;
  colorMode: 'dark' | 'light';
  activeTab: NavTab;
  storeVersion: string;
  totalUpdates: number;
  tvClock: string;
  onSelectTab: (tab: NavTab) => void;
  onJumpSearch: () => void;
  onOpenDialer: () => void;
  onOpenQr: () => void;
  onOpenGuide: () => void;
  onToggleLang: () => void;
  onToggleMode: () => void;
}

export function TvNavBar({
  lang,
  colorMode,
  activeTab,
  storeVersion,
  totalUpdates,
  tvClock,
  onSelectTab,
  onJumpSearch,
  onOpenDialer,
  onOpenQr,
  onOpenGuide,
  onToggleLang,
  onToggleMode,
}: TvNavBarProps) {
  const tabs: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'store', label: tr(lang, 'navStore'), icon: <Store size={15} /> },
    {
      id: 'updates',
      label: tr(lang, 'navUpdates'),
      icon: <ArrowUpCircle size={15} />,
      badge: totalUpdates > 0 ? totalUpdates : undefined,
    },
    { id: 'presets', label: tr(lang, 'navPresets'), icon: <Layers size={15} /> },
    { id: 'codes', label: tr(lang, 'navCodes'), icon: <Hash size={15} /> },
    { id: 'promo', label: tr(lang, 'navPromo'), icon: <Sparkles size={15} /> },
  ];

  return (
    <header className="tv-nav">
      <div className="tv-nav-inner">
        <button
          type="button"
          className="tv-brand"
          onClick={() => onSelectTab('store')}
          aria-label="KV-Store TV"
        >
          <AppLogo id="kv-store" size="xs" />
          <span className="tv-brand-copy">
            <span className="tv-brand-title">{tr(lang, 'brandHeading')}</span>
            <span className="tv-brand-sub">tv.vndns.net · v{storeVersion}</span>
          </span>
        </button>

        <nav className="tv-nav-pills" aria-label="Main navigation">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tv-nav-pill ${activeTab === tab.id ? 'is-active' : ''}`}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              onClick={() => onSelectTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="tv-nav-badge">{tab.badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="tv-nav-actions">
          <button
            type="button"
            className="tv-icon-btn"
            aria-label={tr(lang, 'searchLabel')}
            title={tr(lang, 'searchLabel')}
            onClick={onJumpSearch}
          >
            <Search size={15} />
          </button>
          <button
            type="button"
            className="tv-icon-btn"
            aria-label={tr(lang, 'btnDialer')}
            title={tr(lang, 'btnDialer')}
            onClick={onOpenDialer}
          >
            <Grid3x3 size={15} />
          </button>
          <button
            type="button"
            className="tv-icon-btn tv-hide-compact tv-hide-mobile"
            aria-label={tr(lang, 'btnQr')}
            title={tr(lang, 'btnQr')}
            onClick={onOpenQr}
          >
            <QrCode size={15} />
          </button>
          <button
            type="button"
            className="tv-icon-btn tv-hide-compact tv-hide-mobile"
            aria-label={tr(lang, 'btnGuide')}
            title={tr(lang, 'btnGuide')}
            onClick={onOpenGuide}
          >
            <BookOpen size={15} />
          </button>
          <button
            type="button"
            className="tv-lang-btn"
            onClick={onToggleLang}
            aria-label="Toggle language"
          >
            {lang === 'vi' ? 'VI' : 'EN'}
          </button>
          <button
            type="button"
            className="tv-icon-btn"
            aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={onToggleMode}
          >
            {colorMode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <span className="tv-clock tv-hide-mobile">{tvClock}</span>
        </div>
      </div>
    </header>
  );
}
