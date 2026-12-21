import { useId } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

export default function SessionForm({
  type,
  onTypeChange,
  question,
  onQuestionChange,
  wordLimit,
  onWordLimitChange,
  options,
  onOptionChange,
  onAddOption,
  onRemoveOption,
  roomFormError,
  creatingRoom,
  highlightForm,
  onSubmit
}) {
  const { t } = useTranslation();
  const typeSelectId = useId();
  const questionInputId = useId();
  const wordLimitId = useId();

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`glass-card p-6 min-w-0 transition-all duration-500 ${highlightForm ? 'ring-2 ring-indigo-500 border-transparent shadow-[0_0_20px_rgba(99,102,241,0.5)] scale-[1.01]' : ''}`}
      id="tour-create-session"
    >
      <h2 className="text-xl font-bold mb-6 border-b border-white/10 pb-4">{t('dashboard.newSession')}</h2>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor={typeSelectId} className="block text-sm text-white/80 mb-2">{t('dashboard.sessionType')}</label>
          <select
            id={typeSelectId}
            value={type}
            onChange={(e) => onTypeChange(e.target.value)}
            className="glass-input w-full bg-[#131625]"
          >
            <option value="WORDCLOUD" className="bg-[#0d0f1a] text-white">{t('dashboard.types.WORDCLOUD')}</option>
            <option value="POLL" className="bg-[#0d0f1a] text-white">{t('dashboard.types.POLL')}</option>
            <option value="QNA" className="bg-[#0d0f1a] text-white">{t('dashboard.types.QNA')}</option>
            <option value="OPEN_ENDED" className="bg-[#0d0f1a] text-white">{t('dashboard.types.OPEN_ENDED')}</option>
            <option value="RANKING" className="bg-[#0d0f1a] text-white">{t('dashboard.types.RANKING')}</option>
            <option value="RATING" className="bg-[#0d0f1a] text-white">{t('dashboard.types.RATING')}</option>
          </select>
          <div className="text-xs text-white/75 mt-2 bg-white/5 p-2.5 rounded-lg border border-white/10">
            {t(`dashboard.types.${type}_DESC`)}
          </div>
        </div>

        <div>
          <label htmlFor={questionInputId} className="block text-sm text-white/80 mb-2">{t('dashboard.question')}</label>
          <input
            id={questionInputId}
            type="text"
            value={question}
            onChange={(e) => onQuestionChange(e.target.value)}
            placeholder={t('dashboard.questionPlaceholder')}
            className="glass-input w-full text-sm"
          />
        </div>

        {type === 'WORDCLOUD' && (
          <div>
            <label htmlFor={wordLimitId} className="block text-sm text-white/80 mb-2">{t('participant.wordLimit', { count: wordLimit })}</label>
            <input
              id={wordLimitId}
              type="number"
              min="1"
              max="20"
              value={wordLimit}
              onChange={(e) => onWordLimitChange(parseInt(e.target.value, 10) || 1)}
              className="glass-input w-full text-sm"
            />
          </div>
        )}

        {(type === 'POLL' || type === 'RANKING' || type === 'RATING') && (
          <div className="flex flex-col gap-2 mt-2">
            <span className="block text-sm text-white/80">{t('dashboard.pollOptions')}</span>
            {options.map((opt, i) => (
              <div key={i} className="flex gap-2 items-center">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => onOptionChange(i, e.target.value)}
                  placeholder={`Option ${i + 1}`}
                  aria-label={`Option ${i + 1}`}
                  className="glass-input w-full text-sm py-2"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => onRemoveOption(i)}
                    aria-label={t('common.delete')}
                    className="min-w-11 min-h-11 flex items-center justify-center text-white/60 hover:text-red-300 bg-white/5 hover:bg-red-500/15 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  >
                    &times;
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={onAddOption}
              className="min-h-11 text-sm text-indigo-300 text-left mt-1 hover:text-indigo-200 cursor-pointer px-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              + {t('dashboard.addOption')}
            </button>
          </div>
        )}

        {roomFormError && (
          <div role="alert" className="text-red-300 text-sm bg-red-500/15 border border-red-500/30 p-2.5 rounded-lg">
            {roomFormError}
          </div>
        )}

        <button
          type="submit"
          disabled={creatingRoom}
          className="glow-button min-h-11 py-3 mt-4 flex items-center justify-center gap-2 cursor-pointer"
        >
          {creatingRoom && (
            <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          )}
          {creatingRoom ? t('common.loading') : t('dashboard.create')}
        </button>
      </form>
    </motion.div>
  );
}
