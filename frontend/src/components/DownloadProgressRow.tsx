import { tr } from '../i18n';
import type { DownloadProgressState, Lang } from '../types';

interface DownloadProgressRowProps {
  lang: Lang;
  progress: DownloadProgressState;
}

export function DownloadProgressRow({ lang, progress }: DownloadProgressRowProps) {
  const phaseLabelMap: Record<DownloadProgressState['phase'], string> = {
    downloading: tr(lang, 'phaseDownloading'),
    fallback: tr(lang, 'phaseFallback'),
    verifying: tr(lang, 'phaseVerifying'),
    permission_required: tr(lang, 'phasePermission'),
    uninstalling_old: tr(lang, 'phaseUninstalling'),
    installing: tr(lang, 'phaseInstalling'),
    done: tr(lang, 'statusInstalled'),
    error: 'Error',
  };

  const label = phaseLabelMap[progress.phase] || tr(lang, 'phaseDownloading');
  const indeterminate = progress.phase === 'downloading' && progress.totalBytes <= 0;
  const pct = Math.max(0, Math.min(100, Math.round(progress.percent || 0)));
  const toneClass =
    progress.phase === 'permission_required' || progress.phase === 'uninstalling_old'
      ? 'is-warn'
      : progress.phase === 'installing' || progress.phase === 'done'
        ? 'is-ok'
        : '';

  return (
    <div className="tv-progress" role="progressbar" aria-label={label} aria-valuenow={indeterminate ? undefined : pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="tv-progress-row">
        <span>{label}</span>
        {!indeterminate && <span className="tv-chip-mono">{pct}%</span>}
      </div>
      <div className="tv-progress-track">
        <div
          className={`tv-progress-fill ${toneClass} ${indeterminate ? 'is-indet' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
