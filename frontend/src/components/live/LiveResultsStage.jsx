import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import CustomWordcloud from '../CustomWordcloud';

const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#3b82f6', '#10b981', '#f59e0b'];

export default function LiveResultsStage({
  room,
  isAdmin,
  totalVotes,
  wordcloudData,
  onSelectWordToDelete,
  onDeleteQna,
  onDeleteOpenAnswer
}) {
  const { t } = useTranslation();

  return (
    <div className="flex-1 flex flex-col items-center justify-center w-full max-w-5xl mx-auto">
      <h1 className="text-3xl sm:text-4xl font-bold mb-10 text-center relative z-10">
        {room.question || t(`dashboard.types.${room.type || 'WORDCLOUD'}`)}
      </h1>

      <div className="w-full relative flex-1 flex flex-col">
        {/* Blur Overlay */}
        {room.isHidden && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-40 pointer-events-none">
            <svg className="w-20 h-20 text-white/70 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
            </svg>
            <h2 className="text-3xl font-bold text-white/90">{t('live.resultsHidden')}</h2>
          </div>
        )}

        {/* Content Wrapper */}
        <div className={`w-full flex-1 transition-all duration-500 ${room.isHidden ? 'blur-2xl opacity-30 pointer-events-none' : ''}`}>

          {(room.type === 'POLL' || room.type === 'RANKING') && (
            <>
              <div className="w-full h-[500px] glass-card p-6 sm:p-8">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={room.type === 'RANKING' ? [...(room.options || [])].sort((a, b) => b.votes - a.votes) : (room.options || [])} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="text" type="category" width={150} tick={{ fill: 'white', fontSize: 16 }} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      contentStyle={{ backgroundColor: '#0d0f1a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px' }}
                      itemStyle={{ color: 'white' }}
                    />
                    <Bar dataKey="votes" radius={[0, 4, 4, 0]} animationDuration={1000}>
                      {(room.options || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                      <LabelList dataKey="votes" position="right" fill="white" fontSize={16} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 ml-1 text-white/75 text-sm">
                {room.type === 'RANKING' ? t('live.totalPoints') : t('live.totalVotes')}: {totalVotes}
              </div>
            </>
          )}

          {room.type === 'WORDCLOUD' && (
            <div className="w-full h-[500px] glass-card p-8 flex items-center justify-center">
              {wordcloudData.length === 0 ? (
                <p className="text-white/70 italic text-xl">{t('live.waitingForResponses')}</p>
              ) : (
                <CustomWordcloud
                  words={wordcloudData}
                  isAdmin={isAdmin}
                  onWordClick={onSelectWordToDelete}
                />
              )}
            </div>
          )}

          {room.type === 'QNA' && (
            <div className="w-full h-[500px] flex flex-col gap-4 overflow-y-auto p-4 glass-card">
              {(!room.qnaMessages || room.qnaMessages.length === 0) ? (
                <div className="flex-1 flex items-center justify-center"><p className="text-white/70 italic text-xl">{t('live.waitingForQuestions')}</p></div>
              ) : (
                room.qnaMessages.map(msg => (
                  <motion.div layout key={msg.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white/5 p-6 rounded-xl flex gap-6 items-center border border-white/10 relative">
                    <div className="flex flex-col items-center justify-center p-3 bg-indigo-500/20 rounded-xl min-w-[80px]">
                      <svg className="w-8 h-8 text-indigo-400 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                      <span className="text-2xl font-bold text-white">{msg.upvotes}</span>
                    </div>
                    <div className="flex-1 pr-10">
                      <p className="text-2xl text-white/95 leading-tight break-words">{msg.text}</p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onDeleteQna(msg.id)}
                        className="absolute top-2 right-2 min-w-11 min-h-11 flex items-center justify-center rounded-lg text-white/60 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        title={t('live.deleteQuestion')}
                        aria-label={t('live.deleteQuestion')}
                      >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          )}

          {room.type === 'OPEN_ENDED' && (
            <div className="w-full h-[500px] flex flex-wrap content-start gap-4 overflow-y-auto p-4 glass-card">
              {(!room.openAnswers || room.openAnswers.length === 0) ? (
                <div className="w-full h-full flex items-center justify-center"><p className="text-white/70 italic text-xl">{t('live.waitingForContributions')}</p></div>
              ) : (
                room.openAnswers.map((ans, i) => (
                  <motion.div
                    layout
                    key={ans.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.1, 0.5) }}
                    className="bg-white/10 backdrop-blur-md p-6 rounded-xl border border-white/20 shadow-lg flex-grow min-w-[250px] max-w-[400px] relative pr-12"
                  >
                    <p className="text-xl text-white font-medium">{ans.text}</p>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onDeleteOpenAnswer(ans.id)}
                        className="absolute top-1.5 right-1.5 min-w-11 min-h-11 flex items-center justify-center rounded-lg text-white/60 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        title={t('live.deleteContribution')}
                        aria-label={t('live.deleteContribution')}
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          )}

          {room.type === 'RATING' && (
            <div className="w-full h-[500px] glass-card p-8 sm:p-12 flex flex-col justify-center gap-8 overflow-y-auto">
              {room.options?.map(opt => {
                const avg = opt.ratingCount > 0 ? (opt.ratingTotal / opt.ratingCount).toFixed(1) : 0;
                const isSingleDefault = room.options?.length === 1 && (opt.text === 'Gesamtbewertung' || opt.text === 'Overall Rating');
                return (
                  <div key={opt.id} className="flex flex-col gap-3">
                    <div className={`flex ${isSingleDefault ? 'justify-end' : 'justify-between'} items-end`}>
                      {!isSingleDefault && <span className="text-2xl font-medium">{opt.text}</span>}
                      <span className="text-3xl font-bold text-indigo-400">{avg} <span className="text-sm text-white/70 font-normal">/ 5</span></span>
                    </div>
                    <div className="h-6 bg-white/5 rounded-full overflow-hidden relative border border-white/10">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(avg / 5) * 100}%` }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                      />
                    </div>
                    <div className="text-right text-sm text-white/70">{t('live.ratingsCount', { count: opt.ratingCount })}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
