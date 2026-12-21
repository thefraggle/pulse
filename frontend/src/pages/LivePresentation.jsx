import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import Footer from '../components/Footer';
import LiveControlToolbar from '../components/live/LiveControlToolbar';
import LiveResultsStage from '../components/live/LiveResultsStage';
import LiveModals from '../components/live/LiveModals';
import useCountdown from '../hooks/useCountdown';
import useSocket from '../hooks/useSocket';
import { startLiveTour } from '../utils/tourUtils';

export default function LivePresentation() {
  const { t } = useTranslation();
  const { code } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('pulse_token') || '';
  const isAdmin = !!token;
  const socket = useSocket(token);

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRemoteModal, setShowRemoteModal] = useState(false);
  const [remoteUrl, setRemoteUrl] = useState('');
  const [showTimerModal, setShowTimerModal] = useState(false);
  const [timerInput, setTimerInput] = useState('2');
  const [showResetModal, setShowResetModal] = useState(false);
  const [wordToDelete, setWordToDelete] = useState(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [showJoin, setShowJoin] = useState(true);
  const [reactions, setReactions] = useState([]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setReactions(prev => prev.filter(r => now - r.createdAt < 6000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`${import.meta.env.VITE_API_URL || ''}/api/rooms/${code}`)
      .then(res => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then(data => {
        if (!active) return;
        setRoom(data);
        setLoading(false);
      })
      .catch(() => {
        if (active) navigate('/?error=notfound');
      });

    return () => {
      active = false;
    };
  }, [code, navigate]);

  useEffect(() => {
    if (!socket) return;

    const handleConnect = () => {
      socket.emit('joinRoom', code);
    };

    const handleRoomUpdated = (updatedRoom) => {
      setRoom(updatedRoom);
    };

    const handleRoomDeleted = () => {
      navigate('/?error=notfound');
    };

    const handleJoinInfoToggled = () => {
      setShowJoin(prev => !prev);
    };

    const handleReactionReceived = ({ emoji, id }) => {
      setReactions(prev => [
        ...prev,
        {
          id,
          emoji,
          x: Math.random() * 80 + 10,
          scale: 0.6 + Math.random() * 0.8,
          duration: 3 + Math.random() * 2.5,
          rotation: (Math.random() - 0.5) * 60,
          createdAt: Date.now()
        }
      ]);
    };

    socket.on('connect', handleConnect);
    if (socket.connected) {
      handleConnect();
    }
    socket.on('roomUpdated', handleRoomUpdated);
    socket.on('roomDeleted', handleRoomDeleted);
    socket.on('joinInfoToggled', handleJoinInfoToggled);
    socket.on('reactionReceived', handleReactionReceived);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('roomUpdated', handleRoomUpdated);
      socket.off('roomDeleted', handleRoomDeleted);
      socket.off('joinInfoToggled', handleJoinInfoToggled);
      socket.off('reactionReceived', handleReactionReceived);
    };
  }, [socket, code, navigate]);

  useEffect(() => {
    let timer;
    if (isAdmin) {
      timer = setTimeout(() => startLiveTour(), 500);
    }
    const handleStartTour = () => {
      if (isAdmin) startLiveTour(true);
    };
    window.addEventListener('start-tour', handleStartTour);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('start-tour', handleStartTour);
    };
  }, [isAdmin]);

  const handleOpenRemoteModal = async () => {
    const baseUrl = `${window.location.protocol}//${window.location.host}/remote/${code}`;
    setShowRemoteModal(true);
    setCopySuccess(false);
    setRemoteUrl(baseUrl);

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/auth/remote-ticket`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const { ticket } = await res.json();
        setRemoteUrl(`${baseUrl}?ticket=${encodeURIComponent(ticket)}`);
      }
    } catch {
      // Fallback to unauthenticated URL (user can log in manually on mobile)
    }
  };

  const { timeLeft, formattedTime, isExpired } = useCountdown(room?.timerEndsAt);
  const isWarning = timeLeft !== null && timeLeft <= 20;

  if (loading || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white/75" role="status" aria-live="polite">
        {t('common.loading')}
      </div>
    );
  }

  const totalVotes = room.type === 'POLL' || room.type === 'RANKING'
    ? (room.options?.reduce((acc, curr) => acc + curr.votes, 0) || 0)
    : 0;

  const wordcloudData = room.type === 'WORDCLOUD'
    ? (room.words?.map(w => ({ id: w.id, text: w.text, value: w.count })) || [])
    : [];

  const isLocked = room.isLocked || isExpired;

  return (
    <div className="min-h-screen flex flex-col p-4 sm:p-6">
      <LiveControlToolbar
        code={code}
        room={room}
        isAdmin={isAdmin}
        isLocked={isLocked}
        isWarning={isWarning}
        formattedTime={formattedTime}
        showJoin={showJoin}
        onToggleJoin={() => setShowJoin(prev => !prev)}
        onToggleLock={() => socket?.emit('toggleRoomLock', { code, token })}
        onToggleVisibility={() => socket?.emit('toggleRoomVisibility', { code, token })}
        onToggleReactions={() => socket?.emit('toggleReactions', { code, token })}
        onOpenTimerModal={() => setShowTimerModal(true)}
        onClearTimer={() => socket?.emit('clearTimer', { code, token })}
        onOpenRemoteModal={handleOpenRemoteModal}
        onOpenResetModal={() => setShowResetModal(true)}
      />

      <LiveResultsStage
        room={room}
        isAdmin={isAdmin}
        totalVotes={totalVotes}
        wordcloudData={wordcloudData}
        onSelectWordToDelete={setWordToDelete}
        onDeleteQna={(messageId) => socket?.emit('deleteQna', { code, messageId, token })}
        onDeleteOpenAnswer={(answerId) => socket?.emit('deleteOpenAnswer', { code, answerId, token })}
      />

      <Footer showHelp={true} />

      <LiveModals
        code={code}
        reactions={reactions}
        showTimerModal={showTimerModal}
        onCloseTimerModal={() => setShowTimerModal(false)}
        timerInput={timerInput}
        onTimerInputChange={setTimerInput}
        onStartTimer={() => {
          const minutes = parseFloat(timerInput.replace(',', '.'));
          if (!isNaN(minutes) && minutes > 0) {
            socket?.emit('startTimer', { code, minutes, token });
            setShowTimerModal(false);
          }
        }}
        showResetModal={showResetModal}
        onCloseResetModal={() => setShowResetModal(false)}
        onResetRoom={() => {
          socket?.emit('resetRoom', { code, token });
          setShowResetModal(false);
        }}
        wordToDelete={wordToDelete}
        onCloseDeleteWordModal={() => setWordToDelete(null)}
        onDeleteWord={() => {
          if (wordToDelete) {
            socket?.emit('deleteWord', { code, wordId: wordToDelete.id, token });
            setWordToDelete(null);
          }
        }}
        showRemoteModal={showRemoteModal}
        onCloseRemoteModal={() => {
          setShowRemoteModal(false);
          setCopySuccess(false);
        }}
        remoteUrl={remoteUrl}
        copySuccess={copySuccess}
        onCopySuccess={() => {
          setCopySuccess(true);
          setTimeout(() => setCopySuccess(false), 3000);
        }}
      />
    </div>
  );
}
