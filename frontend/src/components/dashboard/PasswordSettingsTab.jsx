import { useId } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

export default function PasswordSettingsTab({
  oldPassword,
  onOldPasswordChange,
  newPassword,
  onNewPasswordChange,
  newPasswordConfirm,
  onNewPasswordConfirmChange,
  savingPassword,
  pwdMessage,
  onSubmit
}) {
  const { t } = useTranslation();
  const oldPasswordId = useId();
  const newPasswordId = useId();
  const confirmPasswordId = useId();

  return (
    <div className="max-w-md">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-6">
        <h2 className="text-xl font-bold mb-6 border-b border-white/10 pb-4">{t('dashboard.changePassword')}</h2>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor={oldPasswordId} className="block text-sm text-white/80 mb-2">{t('dashboard.oldPassword')}</label>
            <input
              id={oldPasswordId}
              name="oldPassword"
              type="password"
              value={oldPassword}
              onChange={(e) => onOldPasswordChange(e.target.value)}
              autoComplete="current-password"
              className="glass-input w-full text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor={newPasswordId} className="block text-sm text-white/80 mb-2">{t('dashboard.newPassword')}</label>
            <input
              id={newPasswordId}
              name="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => onNewPasswordChange(e.target.value)}
              autoComplete="new-password"
              className="glass-input w-full text-sm"
              minLength="6"
              required
            />
          </div>
          <div>
            <label htmlFor={confirmPasswordId} className="block text-sm text-white/80 mb-2">{t('dashboard.confirmNewPassword')}</label>
            <input
              id={confirmPasswordId}
              name="newPasswordConfirm"
              type="password"
              value={newPasswordConfirm}
              onChange={(e) => onNewPasswordConfirmChange(e.target.value)}
              autoComplete="new-password"
              className="glass-input w-full text-sm"
              minLength="6"
              required
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="glow-button min-h-11 py-3 mt-2 flex items-center justify-center gap-2 cursor-pointer"
          >
            {savingPassword && (
              <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
            {savingPassword ? t('dashboard.saving') : t('dashboard.savePassword')}
          </button>
        </form>
        {pwdMessage.text && (
          <div
            role="status"
            className={`mt-4 p-3 rounded-lg text-sm text-center ${pwdMessage.type === 'error' ? 'bg-red-500/20 text-red-300' : 'bg-green-500/20 text-green-300'}`}
          >
            {pwdMessage.text}
          </div>
        )}
      </motion.div>
    </div>
  );
}
