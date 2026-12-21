import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import Footer from '../components/Footer';
import Modal from '../components/Modal';
import LanguageSwitcher from '../components/LanguageSwitcher';
import SessionForm from '../components/dashboard/SessionForm';
import SessionList from '../components/dashboard/SessionList';
import UserManagementTab from '../components/dashboard/UserManagementTab';
import PasswordSettingsTab from '../components/dashboard/PasswordSettingsTab';
import { startDashboardTour } from '../utils/tourUtils';

export default function Dashboard() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [type, setType] = useState('WORDCLOUD');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [wordLimit, setWordLimit] = useState(4);
  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(() => searchParams.get('q') || '');
  const [newUsername, setNewUsername] = useState('');
  const [createdUser, setCreatedUser] = useState(null);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [pwdMessage, setPwdMessage] = useState({ text: '', type: '' });
  const [roomFormError, setRoomFormError] = useState('');
  const [userFormError, setUserFormError] = useState('');
  const [highlightForm, setHighlightForm] = useState(false);

  // Modal & Loading states
  const [roomToDelete, setRoomToDelete] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const navigate = useNavigate();
  const token = localStorage.getItem('pulse_token');
  const role = localStorage.getItem('pulse_role');
  const username = localStorage.getItem('pulse_username');

  const rawTab = searchParams.get('tab');
  const activeTab =
    rawTab === 'users' && role === 'SUPERADMIN'
      ? 'users'
      : rawTab === 'settings' && role !== 'SUPERADMIN'
        ? 'settings'
        : 'rooms';

  const setActiveTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  // Debounce session search query and persist in URL
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      const next = new URLSearchParams(searchParams);
      if (searchInput.trim()) {
        next.set('q', searchInput.trim());
      } else {
        next.delete('q');
      }
      setSearchParams(next, { replace: true });
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/admin/rooms`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('pulse_token');
        localStorage.removeItem('pulse_role');
        localStorage.removeItem('pulse_username');
        navigate('/login');
        return;
      }
      const data = await res.json();
      setRooms(data);
    } catch (e) {
      console.error(e);
    }
  }, [token, navigate]);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setUsers(data);
    } catch (e) {
      console.error(e);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    let isMounted = true;
    const init = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/admin/rooms`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('pulse_token');
          localStorage.removeItem('pulse_role');
          localStorage.removeItem('pulse_username');
          navigate('/login');
          return;
        }
        const data = await res.json();
        if (isMounted) setRooms(data);
      } catch (e) {
        console.error(e);
      }

      if (role === 'SUPERADMIN') {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/users`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          if (isMounted) setUsers(data);
        } catch (e) {
          console.error(e);
        }
      }
    };
    init();
    return () => {
      isMounted = false;
    };
  }, [navigate, token, role]);

  useEffect(() => {
    if (!token) return;
    let timer;
    if (activeTab === 'rooms') {
      timer = setTimeout(() => startDashboardTour(), 500);
    }
    const handleStartTour = () => {
      if (activeTab === 'rooms') startDashboardTour(true);
    };
    window.addEventListener('start-tour', handleStartTour);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('start-tour', handleStartTour);
    };
  }, [activeTab, token]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setRoomFormError('');
    let finalOptions = options.map(o => o.trim()).filter(o => o !== '');

    if ((type === 'POLL' || type === 'RANKING') && finalOptions.length < 2) {
      setRoomFormError(t('dashboard.minOptionsError'));
      return;
    }

    if (type === 'RATING' && finalOptions.length === 0) {
      finalOptions = ['Overall Rating'];
    }

    setCreatingRoom(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/admin/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          type,
          question: question.trim() || null,
          wordLimit: type === 'WORDCLOUD' ? wordLimit : 4,
          options: (type === 'POLL' || type === 'RANKING' || type === 'RATING') ? finalOptions : []
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setRoomFormError(errData.error || t('home.connectionError'));
        setCreatingRoom(false);
        return;
      }
      const data = await res.json();
      navigate(`/live/${data.code}`);
    } catch (e) {
      console.error(e);
      setRoomFormError(t('home.connectionError'));
      setCreatingRoom(false);
    }
  };

  const confirmDeleteRoom = async () => {
    if (!roomToDelete) return;
    setIsDeleting(true);
    try {
      await fetch(`${import.meta.env.VITE_API_URL || ''}/api/admin/rooms/${roomToDelete.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      await fetchRooms();
      setRoomToDelete(null);
    } catch (e) {
      console.error(e);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLoadTemplate = (room) => {
    setType(room.type);
    setQuestion(room.question || '');
    setWordLimit(room.wordLimit || 4);
    setRoomFormError('');
    if (room.options && room.options.length > 0) {
      setOptions(room.options.map(o => o.text));
    } else {
      setOptions(['', '']);
    }

    setHighlightForm(true);
    setTimeout(() => setHighlightForm(false), 2000);

    const formElement = document.getElementById('tour-create-session');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserFormError('');
    setCreatingUser(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ username: newUsername.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setCreatedUser(data);
        setNewUsername('');
        fetchUsers();
      } else {
        setUserFormError(data.error || t('home.connectionError'));
      }
    } catch (e) {
      console.error(e);
      setUserFormError(t('home.connectionError'));
    } finally {
      setCreatingUser(false);
    }
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      await fetch(`${import.meta.env.VITE_API_URL || ''}/api/users/${userToDelete.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      await fetchUsers();
      await fetchRooms();
      setUserToDelete(null);
    } catch (e) {
      console.error(e);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setPwdMessage({ text: t('dashboard.passwordTooShort'), type: 'error' });
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setPwdMessage({ text: t('dashboard.passwordsMismatch'), type: 'error' });
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/users/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ oldPassword, newPassword })
      });
      const data = await res.json();
      if (res.ok) {
        setPwdMessage({ text: t('dashboard.passwordChanged'), type: 'success' });
        setOldPassword('');
        setNewPassword('');
        setNewPasswordConfirm('');
      } else {
        setPwdMessage({ text: data.error || t('dashboard.passwordChangeError'), type: 'error' });
      }
    } catch {
      setPwdMessage({ text: t('home.connectionError'), type: 'error' });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
    if (roomFormError) setRoomFormError('');
  };

  const addOption = () => setOptions([...options, '']);
  const removeOption = (index) => {
    if (options.length <= 2) return;
    setOptions(options.filter((_, idx) => idx !== index));
  };

  const normalizedQuery = debouncedQuery.trim().toLowerCase();
  const filteredRooms = rooms.filter((r) => {
    if (!normalizedQuery) return true;
    return (
      (r.question || '').toLowerCase().includes(normalizedQuery) ||
      (r.code || '').toLowerCase().includes(normalizedQuery) ||
      (r.type || '').toLowerCase().includes(normalizedQuery) ||
      (r.user?.username || '').toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="min-h-screen p-4 sm:p-8 max-w-5xl mx-auto flex flex-col">
      <header className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">{t('dashboard.title')}</h1>
          <p className="text-white/75 text-sm mt-1">
            {t('dashboard.welcome')}, <span className="text-white font-medium">{username}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="min-h-11 px-3 inline-flex items-center text-white/75 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {t('notFound.backHome')}
          </Link>
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('pulse_token');
              localStorage.removeItem('pulse_role');
              localStorage.removeItem('pulse_username');
              navigate('/login');
            }}
            className="min-h-11 px-3 text-white/75 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors cursor-pointer text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {t('common.logout')}
          </button>
        </div>
      </header>

      <nav aria-label="Dashboard" className="flex gap-4 mb-8 border-b border-white/10 pb-2">
        <button
          type="button"
          className={`min-h-11 font-bold pb-2 px-1 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded ${activeTab === 'rooms' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-white/70 hover:text-white'}`}
          onClick={() => setActiveTab('rooms')}
        >
          {t('dashboard.activeSessions')}
        </button>
        {role === 'SUPERADMIN' && (
          <button
            type="button"
            className={`min-h-11 font-bold pb-2 px-1 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded ${activeTab === 'users' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-white/70 hover:text-white'}`}
            onClick={() => setActiveTab('users')}
          >
            {t('dashboard.usersTab')}
          </button>
        )}
        {role !== 'SUPERADMIN' && (
          <button
            type="button"
            className={`min-h-11 font-bold pb-2 px-1 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded ${activeTab === 'settings' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-white/70 hover:text-white'}`}
            onClick={() => setActiveTab('settings')}
          >
            {t('dashboard.settingsTab')}
          </button>
        )}
      </nav>

      {activeTab === 'rooms' && (
        <div className="grid md:grid-cols-[minmax(280px,4fr)_minmax(0,7fr)] gap-8 items-start">
          <SessionForm
            type={type}
            onTypeChange={(nextType) => {
              setType(nextType);
              setRoomFormError('');
            }}
            question={question}
            onQuestionChange={setQuestion}
            wordLimit={wordLimit}
            onWordLimitChange={setWordLimit}
            options={options}
            onOptionChange={handleOptionChange}
            onAddOption={addOption}
            onRemoveOption={removeOption}
            roomFormError={roomFormError}
            creatingRoom={creatingRoom}
            highlightForm={highlightForm}
            onSubmit={handleCreateRoom}
          />

          <SessionList
            rooms={rooms}
            filteredRooms={filteredRooms}
            searchInput={searchInput}
            onSearchChange={setSearchInput}
            role={role}
            onLoadTemplate={handleLoadTemplate}
            onDeleteRoom={setRoomToDelete}
          />
        </div>
      )}

      {activeTab === 'users' && role === 'SUPERADMIN' && (
        <UserManagementTab
          users={users}
          newUsername={newUsername}
          onNewUsernameChange={(val) => {
            setNewUsername(val);
            if (userFormError) setUserFormError('');
          }}
          userFormError={userFormError}
          creatingUser={creatingUser}
          createdUser={createdUser}
          onCreateUser={handleCreateUser}
          onDeleteUser={setUserToDelete}
        />
      )}

      {activeTab === 'settings' && role !== 'SUPERADMIN' && (
        <PasswordSettingsTab
          oldPassword={oldPassword}
          onOldPasswordChange={setOldPassword}
          newPassword={newPassword}
          onNewPasswordChange={setNewPassword}
          newPasswordConfirm={newPasswordConfirm}
          onNewPasswordConfirmChange={setNewPasswordConfirm}
          savingPassword={savingPassword}
          pwdMessage={pwdMessage}
          onSubmit={handleChangePassword}
        />
      )}

      {/* Delete Room Modal */}
      <Modal
        isOpen={!!roomToDelete}
        onClose={() => setRoomToDelete(null)}
        title={t('dashboard.deleteConfirmTitle')}
        description={`${t('dashboard.deleteConfirmText')} ("${roomToDelete?.question || roomToDelete?.code}")`}
        confirmText={t('common.delete')}
        confirmVariant="danger"
        isConfirmLoading={isDeleting}
        onConfirm={confirmDeleteRoom}
      />

      {/* Delete User Modal */}
      <Modal
        isOpen={!!userToDelete}
        onClose={() => setUserToDelete(null)}
        title={t('dashboard.deleteUserTitle')}
        description={t('dashboard.deleteUserConfirm', { username: userToDelete?.username || '' })}
        confirmText={t('common.delete')}
        confirmVariant="danger"
        isConfirmLoading={isDeleting}
        onConfirm={confirmDeleteUser}
      />

      <Footer showHelp={true} />
    </div>
  );
}
