import { useId } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

export default function UserManagementTab({
  users,
  newUsername,
  onNewUsernameChange,
  userFormError,
  creatingUser,
  createdUser,
  onCreateUser,
  onDeleteUser
}) {
  const { t } = useTranslation();
  const newUsernameId = useId();

  return (
    <div className="grid md:grid-cols-[minmax(280px,4fr)_minmax(0,7fr)] gap-8 items-start">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-6 min-w-0">
        <h2 className="text-xl font-bold mb-6 border-b border-white/10 pb-4">{t('dashboard.createUserTitle')}</h2>
        <form onSubmit={onCreateUser} className="flex flex-col gap-4">
          <div>
            <label htmlFor={newUsernameId} className="block text-sm text-white/80 mb-2">{t('dashboard.usernameLabel')}</label>
            <input
              id={newUsernameId}
              type="text"
              value={newUsername}
              onChange={(e) => onNewUsernameChange(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="glass-input w-full text-sm"
              required
            />
          </div>
          {userFormError && (
            <div role="alert" className="text-red-300 text-sm bg-red-500/15 border border-red-500/30 p-2.5 rounded-lg">
              {userFormError}
            </div>
          )}
          <button
            type="submit"
            disabled={creatingUser}
            className="glow-button min-h-11 py-3 mt-2 flex items-center justify-center gap-2 cursor-pointer"
          >
            {creatingUser && (
              <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
            {creatingUser ? t('dashboard.generatingUser') : t('dashboard.generateUserBtn')}
          </button>
        </form>

        {createdUser && (
          <div className="mt-6 p-4 bg-green-500/10 border border-green-500/20 rounded-xl">
            <p className="text-green-300 font-bold mb-2">{t('dashboard.userCreated')}</p>
            <p className="text-sm text-white/80">{t('dashboard.userCredentialsHint')}</p>
            <div className="mt-3 p-3 bg-black/30 rounded font-mono text-sm space-y-1">
              <p>{t('dashboard.userLabel')}: <span className="text-white font-bold">{createdUser.username}</span></p>
              <p>{t('dashboard.passwordLabel')}: <span className="text-white font-bold">{createdUser.clearTextPassword}</span></p>
            </div>
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-6 min-w-0">
        <h2 className="text-xl font-bold mb-6 border-b border-white/10 pb-4">{t('dashboard.allUsers')}</h2>
        <div className="flex flex-col gap-3">
          {users?.map(u => (
            <div key={u.id} className="flex items-center justify-between bg-white/5 p-4 rounded-xl border border-white/10">
              <div>
                <div className="text-lg font-bold text-white">{u.username}</div>
                <div className="text-xs text-white/75 flex gap-2 mt-1">
                  <span className="bg-white/10 px-1.5 py-0.5 rounded">{u.role}</span>
                  <span>{t('dashboard.sessionsCount', { count: u._count?.rooms || 0 })}</span>
                </div>
              </div>
              {u.role !== 'SUPERADMIN' && (
                <button
                  type="button"
                  onClick={() => onDeleteUser(u)}
                  className="min-w-11 min-h-11 bg-red-500/20 text-red-200 hover:bg-red-500/40 rounded-lg transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                  title={t('dashboard.deleteUserTitle')}
                  aria-label={t('dashboard.deleteUserTitle')}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
