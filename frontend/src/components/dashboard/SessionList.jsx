import { useId } from 'react';
import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { exportRoomToCSV } from '../../utils/exportUtils';

export default function SessionList({
  rooms,
  filteredRooms,
  searchInput,
  onSearchChange,
  role,
  onLoadTemplate,
  onDeleteRoom
}) {
  const { t } = useTranslation();
  const searchInputId = useId();

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-6 min-w-0" id="tour-active-sessions">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6 border-b border-white/10 pb-4">
        <h2 className="text-xl font-bold">{t('dashboard.activeSessions')}</h2>
        {rooms.length > 0 && (
          <div className="w-full sm:w-56">
            <label htmlFor={searchInputId} className="sr-only">{t('dashboard.searchPlaceholder')}</label>
            <input
              id={searchInputId}
              type="search"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('dashboard.searchPlaceholder')}
              enterKeyHint="search"
              className="glass-input w-full text-xs py-2 px-3"
            />
          </div>
        )}
      </div>

      {!rooms || rooms.length === 0 ? (
        <p className="text-white/70 italic">{t('dashboard.noSessions')}</p>
      ) : filteredRooms.length === 0 ? (
        <div className="text-center py-8 space-y-3">
          <p className="text-white/75 text-sm">{t('dashboard.noSearchResults')}</p>
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="glass-button min-h-11 px-4 py-2 text-xs text-indigo-300 cursor-pointer"
          >
            {t('dashboard.resetSearch')}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredRooms.map(r => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 bg-white/5 p-4 rounded-xl border border-white/10">
              <div className="min-w-0 flex-1">
                <Link
                  to={`/live/${r.code}`}
                  className="text-lg text-indigo-300 font-bold truncate block hover:text-indigo-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded"
                  title={t('dashboard.present')}
                >
                  {r.question || r.type}
                </Link>
                <div className="text-xs text-white/75 mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-indigo-300 font-semibold">{r.code}</span>
                  <span className="uppercase text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-white/85">
                    {r.type}
                  </span>
                  <span>{new Date(r.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  {role === 'SUPERADMIN' && r.user && (
                    <span className="bg-indigo-500/20 text-indigo-200 px-1.5 py-0.5 rounded text-[10px]">
                      {r.user.username}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-1.5">
                <Link
                  to={`/live/${r.code}/report`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-11 min-h-11 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/40 rounded-lg transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  title={t('report.printPdf')}
                  aria-label={t('report.printPdf')}
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </Link>
                <button
                  type="button"
                  onClick={() => exportRoomToCSV(r)}
                  className="min-w-11 min-h-11 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/40 rounded-lg transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  title={t('dashboard.exportCsv')}
                  aria-label={t('dashboard.exportCsv')}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => onLoadTemplate(r)}
                  className="min-w-11 min-h-11 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-white/80 hover:text-white flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  title={t('dashboard.duplicate')}
                  aria-label={t('dashboard.duplicate')}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z" />
                    <path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h8a2 2 0 00-2-2H5z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRoom(r)}
                  className="min-w-11 min-h-11 bg-red-500/20 text-red-200 hover:bg-red-500/40 rounded-lg transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                  title={t('common.delete')}
                  aria-label={t('common.delete')}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
