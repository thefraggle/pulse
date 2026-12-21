import { Link } from 'react-router';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import { exportRoomToCSV } from '../../utils/exportUtils';

export default function LiveControlToolbar({
  code,
  room,
  isAdmin,
  isLocked,
  isWarning,
  formattedTime,
  showJoin,
  onToggleJoin,
  onToggleLock,
  onToggleVisibility,
  onToggleReactions,
  onOpenTimerModal,
  onClearTimer,
  onOpenRemoteModal,
  onOpenResetModal
}) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
      <div className="flex flex-wrap items-center gap-3">
        {isAdmin && (
          <Link
            to="/dashboard"
            className="min-h-11 inline-flex items-center text-white/80 hover:text-white px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            &larr; {t('common.dashboard')}
          </Link>
        )}
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-1 bg-white/5 px-2 py-1.5 rounded-xl border border-white/10" id="tour-admin-controls">
            {/* 1. Pause voting */}
            <button
              type="button"
              onClick={onToggleLock}
              className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${isLocked ? 'text-yellow-300 bg-yellow-400/15' : 'text-white/75 hover:text-white hover:bg-white/10'}`}
              title={isLocked ? t('live.openPoll') : t('live.pausePoll')}
              aria-label={isLocked ? t('live.openPoll') : t('live.pausePoll')}
            >
              {isLocked ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              )}
            </button>

            <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true"></div>

            {/* 2. Session Timer Control */}
            <button
              type="button"
              onClick={() => {
                if (room.timerEndsAt) {
                  onClearTimer();
                } else {
                  onOpenTimerModal();
                }
              }}
              className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${room.timerEndsAt ? 'text-indigo-300 bg-indigo-400/15' : 'text-white/75 hover:text-white hover:bg-white/10'}`}
              title={room.timerEndsAt ? t('live.clearTimer') : t('live.setTimer')}
              aria-label={room.timerEndsAt ? t('live.clearTimer') : t('live.setTimer')}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>

            <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true"></div>

            {/* 3. Hide/Show Results */}
            <button
              type="button"
              onClick={onToggleVisibility}
              className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${room.isHidden ? 'text-green-300 bg-green-400/15' : 'text-white/75 hover:text-white hover:bg-white/10'}`}
              title={room.isHidden ? t('live.showResults') : t('live.hideResults')}
              aria-label={room.isHidden ? t('live.showResults') : t('live.hideResults')}
            >
              {room.isHidden ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
              )}
            </button>

            <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true"></div>

            {/* 4. Toggle Reactions */}
            <button
              type="button"
              onClick={onToggleReactions}
              className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${room.reactionsEnabled ? 'text-red-300 bg-red-400/15' : 'text-white/75 hover:text-white hover:bg-white/10'}`}
              title={room.reactionsEnabled ? t('live.disableReactions') : t('live.enableReactions')}
              aria-label={room.reactionsEnabled ? t('live.disableReactions') : t('live.enableReactions')}
            >
              <svg className="w-5 h-5" fill={room.reactionsEnabled ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </button>

            <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true"></div>

            {/* 5. Export to CSV */}
            <button
              type="button"
              onClick={() => exportRoomToCSV(room)}
              className="min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors cursor-pointer text-white/75 hover:text-indigo-300 hover:bg-indigo-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              title={t('dashboard.exportCsv')}
              aria-label={t('dashboard.exportCsv')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>

            <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true"></div>

            {/* 6. Report PDF Button */}
            <Link
              to={`/live/${code}/report`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-11 min-h-11 rounded-lg transition-colors cursor-pointer text-white/75 hover:text-indigo-300 hover:bg-indigo-400/10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              title={t('report.printPdf')}
              aria-label={t('report.printPdf')}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </Link>

            <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true"></div>

            {/* 7. Remote Control Button */}
            <button
              type="button"
              onClick={onOpenRemoteModal}
              className="min-w-11 min-h-11 rounded-lg transition-colors cursor-pointer text-white/75 hover:text-indigo-300 hover:bg-indigo-400/10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              title={t('live.remote')}
              aria-label={t('live.remote')}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <rect x="5" y="3" width="8" height="18" rx="2" strokeWidth="2" />
                <line x1="9" y1="18" x2="9" y2="18" strokeWidth="2" strokeLinecap="round" />
                <path d="M17 7a4 4 0 0 1 0 10M21 4a8 8 0 0 1 0 16" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>

            <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true"></div>

            {/* 8. Reset/Clear Room Data */}
            <button
              type="button"
              onClick={onOpenResetModal}
              className="min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors cursor-pointer text-white/75 hover:text-red-300 hover:bg-red-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              title={t('live.clearSession')}
              aria-label={t('live.clearSession')}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>

            <div className="w-px h-5 bg-white/10 mx-0.5 hidden sm:block" aria-hidden="true"></div>

            {/* 9. Show/Hide Join Info */}
            <button
              type="button"
              onClick={onToggleJoin}
              className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${showJoin ? 'text-indigo-300 bg-indigo-400/15' : 'text-white/75 hover:text-white hover:bg-white/10'}`}
              title={t('live.toggleJoinInfo')}
              aria-label={t('live.toggleJoinInfo')}
              aria-pressed={showJoin}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </button>
          </div>
        )}

        {room.timerEndsAt && (
          <div className="flex items-center gap-2 glass-card px-4 py-2 text-xl sm:text-2xl font-mono font-bold text-white">
            <svg className={`w-6 h-6 ${isWarning ? 'text-red-400' : 'text-indigo-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className={isWarning ? 'text-red-400' : ''}>{formattedTime}</span>
          </div>
        )}
      </div>

      {showJoin && (
        <div className="glass-card px-6 sm:px-8 py-4 flex items-center gap-6 ml-auto" id="tour-join-info">
          <div className="text-center">
            <p className="text-sm text-white/75 mb-1 uppercase tracking-widest font-semibold">{t('live.joinAt')} {window.location.host}</p>
            <p className="text-4xl sm:text-5xl font-mono tracking-widest font-bold text-indigo-400">{code}</p>
          </div>
          <div className="bg-white p-2 rounded-xl">
            <QRCodeSVG value={`${window.location.protocol}//${window.location.host}/${code}`} size={80} />
          </div>
        </div>
      )}
    </div>
  );
}
