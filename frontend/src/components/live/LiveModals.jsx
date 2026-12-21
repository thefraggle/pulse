import { useId } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import Modal from '../Modal';

export default function LiveModals({
  code,
  reactions,
  showTimerModal,
  onCloseTimerModal,
  timerInput,
  onTimerInputChange,
  onStartTimer,
  showResetModal,
  onCloseResetModal,
  onResetRoom,
  wordToDelete,
  onCloseDeleteWordModal,
  onDeleteWord,
  showRemoteModal,
  onCloseRemoteModal,
  remoteUrl,
  copySuccess,
  onCopySuccess
}) {
  const { t } = useTranslation();
  const customDurationId = useId();

  return (
    <>
      {/* Live Reactions Floating Canvas */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-50" aria-hidden="true">
        {reactions.map(r => (
          <motion.div
            key={r.id}
            initial={{ y: '105vh', x: `${r.x}vw`, scale: 0.3, opacity: 0, rotate: 0 }}
            animate={{
              y: '-10vh',
              scale: [0.3, r.scale, r.scale, r.scale * 0.8],
              opacity: [0, 1, 1, 0],
              rotate: r.rotation
            }}
            transition={{
              duration: r.duration,
              ease: 'easeOut',
              times: [0, 0.1, 0.8, 1]
            }}
            className="absolute text-5xl select-none filter drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]"
          >
            {r.emoji}
          </motion.div>
        ))}
      </div>

      {/* Timer Modal */}
      <Modal
        isOpen={showTimerModal}
        onClose={onCloseTimerModal}
        title={t('live.timerModalTitle')}
        description={t('live.timerModalDesc')}
        confirmText={t('live.startTimer')}
        onConfirm={onStartTimer}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 5, 10].map(m => (
              <button
                key={m}
                type="button"
                onClick={() => onTimerInputChange(m.toString())}
                className={`min-h-11 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                  timerInput === m.toString()
                    ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_10px_rgba(99,102,241,0.5)]'
                    : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {m} Min
              </button>
            ))}
          </div>
          <div>
            <label htmlFor={customDurationId} className="block text-xs font-medium text-white/80 mb-1.5">{t('live.customDuration')}</label>
            <input
              id={customDurationId}
              type="number"
              min="0.5"
              step="0.5"
              value={timerInput}
              onChange={(e) => onTimerInputChange(e.target.value)}
              className="glass-input w-full text-base font-mono"
              placeholder="e.g. 3"
              autoFocus
            />
          </div>
        </div>
      </Modal>

      {/* Reset Room Modal */}
      <Modal
        isOpen={showResetModal}
        onClose={onCloseResetModal}
        title={t('live.resetModalTitle')}
        description={t('live.resetModalDesc')}
        confirmText={t('live.resetConfirm')}
        confirmVariant="danger"
        onConfirm={onResetRoom}
      />

      {/* Delete Word Modal */}
      <Modal
        isOpen={!!wordToDelete}
        onClose={onCloseDeleteWordModal}
        title={t('live.deleteWordTitle')}
        description={t('live.deleteWordDesc', { word: wordToDelete?.text || '' })}
        confirmText={t('live.deleteWordConfirm')}
        confirmVariant="danger"
        onConfirm={onDeleteWord}
      />

      {/* Remote Control Modal */}
      <Modal
        isOpen={showRemoteModal}
        onClose={onCloseRemoteModal}
        title={t('live.remoteModalTitle')}
        description={t('live.remoteModalDesc')}
      >
        <div className="flex flex-col items-center">
          <div className="bg-white p-4 rounded-2xl inline-block mb-4 shadow-xl">
            <QRCodeSVG
              value={remoteUrl || `${window.location.protocol}//${window.location.host}/remote/${code}`}
              size={190}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(remoteUrl || `${window.location.protocol}//${window.location.host}/remote/${code}`);
              onCopySuccess();
            }}
            className="glow-button min-h-11 py-2.5 px-6 text-sm font-bold w-full cursor-pointer flex items-center justify-center gap-2"
          >
            {copySuccess ? (
              <>
                <svg className="w-4 h-4 text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {t('live.copiedLink')}
              </>
            ) : (
              t('live.copyRemoteLink')
            )}
          </button>
        </div>
      </Modal>
    </>
  );
}
