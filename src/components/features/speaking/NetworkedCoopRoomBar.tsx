'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Radio,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import { subscribeLabSignOut } from '@/lib/events/student-events';

const CLIENT_ID_STORAGE_KEY = 'mualim_networked_coop_client_id_v1';
const POLL_INTERVAL_MS = 2500;

interface PartnerRoomTurnRecord {
  roundNumber: 1 | 2 | 3 | 4;
  speaker: 'A' | 'B';
  speakerName: string;
  transcript: string;
  verifiedDurationSec: number;
  inputMode: 'voice' | 'typed_quiet_lab';
  submittedAt: string;
}

interface PartnerRoomView {
  roomId: string;
  pairCodeDisplay: string;
  status: 'waiting' | 'active' | 'completed' | 'closed';
  mySeat: 'A' | 'B';
  hostDisplayName: string;
  guestDisplayName: string | null;
  topicId: string;
  topicTitle: string;
  taskPrompt: string;
  activeRoundIdx: number;
  turns: Record<number, PartnerRoomTurnRecord>;
  pairExpiresAt: string;
  xpAwardedToMe: boolean;
}

export interface NetworkedCoopRoomBarProps {
  topicId: string;
  topicTitle: string;
  taskCue: string;
  hostRoleLabel: string;
  partnerRoleLabel: string;
  draftTurnTranscript?: string;
  surface?: 'career' | 'oet';
}

function getOrCreateTabClientId(): string {
  if (typeof window === 'undefined') return 'tab-ssr-client';
  try {
    const existing = window.sessionStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,48}$/.test(existing)) {
      return existing;
    }
    const generated = `tab_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    window.sessionStorage.setItem(CLIENT_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `tab_${Math.random().toString(36).slice(2, 12)}`;
  }
}

function expectedSeatForRound(roundNumber: number): 'A' | 'B' {
  return roundNumber === 1 || roundNumber === 3 ? 'A' : 'B';
}

export function NetworkedCoopRoomBar({
  topicId,
  topicTitle,
  taskCue,
  hostRoleLabel,
  partnerRoleLabel,
  draftTurnTranscript,
  surface = 'career',
}: NetworkedCoopRoomBarProps) {
  const [clientId, setClientId] = useState<string>(() =>
    getOrCreateTabClientId()
  );
  const [room, setRoom] = useState<PartnerRoomView | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [turnDraft, setTurnDraft] = useState('');
  const [busyAction, setBusyAction] = useState<
    null | 'create' | 'join' | 'send' | 'close'
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  // Clear per-tab client ID and active room state on shared-lab sign-out
  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      stopPolling();
      setRoom(null);
      setDisplayName('');
      setJoinCodeInput('');
      setTurnDraft('');
      setErrorMsg(null);
      try {
        window.sessionStorage.removeItem(CLIENT_ID_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      setClientId(getOrCreateTabClientId());
    });
    return () => {
      unsub();
      stopPolling();
    };
  }, [stopPolling]);

  const pollRoomState = useCallback(
    async (roomId: string) => {
      try {
        const res = await fetch(
          `/api/speaking/partner-room?roomId=${encodeURIComponent(roomId)}`,
          {
            method: 'GET',
            headers: {
              'x-partner-client-id': clientId,
            },
          }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { room?: PartnerRoomView };
        if (data.room) {
          setRoom(data.room);
          if (
            data.room.status === 'closed' ||
            data.room.status === 'completed'
          ) {
            stopPolling();
          }
        }
      } catch {
        // Non-fatal transient poll error
      }
    },
    [clientId, stopPolling]
  );

  useEffect(() => {
    stopPolling();
    if (!room) return;
    if (room.status !== 'waiting' && room.status !== 'active') return;
    pollTimerRef.current = window.setInterval(() => {
      void pollRoomState(room.roomId);
    }, POLL_INTERVAL_MS);
    return () => stopPolling();
  }, [room, pollRoomState, stopPolling]);

  const handleCreateRoom = async () => {
    setErrorMsg(null);
    setBusyAction('create');
    try {
      const res = await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': clientId,
        },
        body: JSON.stringify({
          action: 'create',
          topicId,
          topicTitle,
          taskPrompt: taskCue.slice(0, 400),
          ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        room?: PartnerRoomView;
        error?: string;
      };
      if (!res.ok || !payload.room) {
        setErrorMsg(
          payload.error ?? 'Could not create live 2-laptop pair room right now.'
        );
        return;
      }
      setRoom(payload.room);
    } catch {
      setErrorMsg('Network error creating pair room. Please try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoinRoom = async () => {
    const cleanCode = joinCodeInput.trim();
    if (!cleanCode) {
      setErrorMsg('Enter your classmate’s 6-character pair code first.');
      return;
    }
    setErrorMsg(null);
    setBusyAction('join');
    try {
      const res = await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': clientId,
        },
        body: JSON.stringify({
          action: 'join',
          pairCode: cleanCode,
          ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        room?: PartnerRoomView;
        error?: string;
      };
      if (!res.ok || !payload.room) {
        setErrorMsg(
          payload.error ?? 'Could not join room. Check the 6-character code.'
        );
        return;
      }
      setRoom(payload.room);
      setJoinCodeInput('');
    } catch {
      setErrorMsg('Network error joining pair room. Please try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleBroadcastTurn = async () => {
    if (!room) return;
    const text = turnDraft.trim();
    if (!text) {
      setErrorMsg('Type or pull a spoken turn before broadcasting to your partner.');
      return;
    }
    const nextRound = Math.min(4, Math.max(1, room.activeRoundIdx + 1)) as
      | 1
      | 2
      | 3
      | 4;
    const estDuration = Math.max(
      5,
      Math.min(120, Math.round((text.split(/\s+/).length / 135) * 60))
    );
    setErrorMsg(null);
    setBusyAction('send');
    try {
      const res = await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': clientId,
        },
        body: JSON.stringify({
          action: 'submit_turn',
          roomId: room.roomId,
          roundNumber: nextRound,
          transcript: text.slice(0, 900),
          verifiedDurationSec: estDuration,
          inputMode: 'typed_quiet_lab',
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        room?: PartnerRoomView;
        error?: string;
      };
      if (!res.ok || !payload.room) {
        setErrorMsg(
          payload.error ?? 'Could not broadcast turn right now.'
        );
        return;
      }
      setRoom(payload.room);
      setTurnDraft('');
    } catch {
      setErrorMsg('Network error broadcasting turn. Please try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCloseRoom = async () => {
    if (!room) return;
    setErrorMsg(null);
    setBusyAction('close');
    try {
      await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': clientId,
        },
        body: JSON.stringify({
          action: 'close',
          roomId: room.roomId,
        }),
      });
    } catch {
      // Clear local room even if offline
    } finally {
      stopPolling();
      setRoom(null);
      setBusyAction(null);
    }
  };

  const handleCopyCode = () => {
    if (!room?.pairCodeDisplay) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(room.pairCodeDisplay);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const currentRoundNumber = room
    ? Math.min(4, Math.max(1, room.activeRoundIdx + 1))
    : 1;
  const isMyTurn =
    room !== null &&
    room.status === 'active' &&
    room.mySeat === expectedSeatForRound(currentRoundNumber);
  const orderedTurns = room
    ? ([1, 2, 3, 4]
        .map((n) => room.turns[n])
        .filter(Boolean) as PartnerRoomTurnRecord[])
    : [];

  return (
    <div
      className={`coop-net-bar${surface === 'oet' ? ' is-oet-surface' : ' is-career-surface'}`}
      aria-label="Networked 2-Laptop Classmate Pair Room"
    >
      <div className="coop-net-head">
        <div className="coop-net-title-row">
          <Radio size={15} aria-hidden="true" />
          <span className="coop-net-title">
            2-Laptop Live Pair Room (Real-Time Synced Co-Op)
          </span>
        </div>
        {room ? (
          <div className="coop-net-badges">
            <span className="coop-net-code-pill">
              Pair Code: <strong>{room.pairCodeDisplay}</strong>
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleCopyCode}
            >
              {copiedCode ? (
                <Check size={13} aria-hidden="true" />
              ) : (
                <Copy size={13} aria-hidden="true" />
              )}
              <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busyAction === 'close'}
              onClick={handleCloseRoom}
            >
              <XCircle size={13} aria-hidden="true" />
              <span>Leave / Close Room</span>
            </button>
          </div>
        ) : (
          <span className="coop-net-status-pill">
            <Users size={13} aria-hidden="true" />
            Pair two laptops across the lab or remote call
          </span>
        )}
      </div>

      {!room ? (
        <div className="coop-net-lobby">
          <div className="coop-net-name-row">
            <label className="coop-net-field-label" htmlFor={`coop-name-${topicId}`}>
              Your First Name (Optional)
            </label>
            <input
              id={`coop-name-${topicId}`}
              type="text"
              className="coop-net-input"
              autoComplete="off"
              maxLength={32}
              placeholder="e.g. Ayesha or Bilal"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div className="coop-net-actions-grid">
            <div className="coop-net-action-box">
              <div className="coop-net-box-heading">
                Host · {hostRoleLabel}
              </div>
              <p className="coop-net-box-copy">
                Generate a 6-character pair code and share it with your
                classmate on another laptop.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busyAction !== null}
                onClick={handleCreateRoom}
              >
                {busyAction === 'create' ? (
                  <Loader2 size={14} className="career-spin" aria-hidden="true" />
                ) : (
                  <Link2 size={14} aria-hidden="true" />
                )}
                <span>Create Live Pair Room</span>
              </button>
            </div>

            <div className="coop-net-action-box">
              <div className="coop-net-box-heading">
                Join Classmate’s Room · {partnerRoleLabel}
              </div>
              <div className="coop-net-join-row">
                <input
                  type="text"
                  className="coop-net-input"
                  aria-label="Enter 6-character classmate pair code"
                  autoComplete="off"
                  maxLength={10}
                  placeholder="Enter code (e.g. K7M-9P2)"
                  value={joinCodeInput}
                  onChange={(e) =>
                    setJoinCodeInput(e.target.value.toUpperCase())
                  }
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busyAction !== null || !joinCodeInput.trim()}
                  onClick={handleJoinRoom}
                >
                  {busyAction === 'join' ? (
                    <Loader2 size={14} className="career-spin" aria-hidden="true" />
                  ) : (
                    <Users size={14} aria-hidden="true" />
                  )}
                  <span>Join Room</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="coop-net-active">
          <div className="coop-net-status-strip">
            <span className="coop-net-status-pill">
              Your Role:{' '}
              <strong>
                {room.mySeat === 'A'
                  ? `Host (${hostRoleLabel})`
                  : `Partner (${partnerRoleLabel})`}
              </strong>
            </span>
            <span className="coop-net-status-pill">
              Host: {room.hostDisplayName} · Partner:{' '}
              {room.guestDisplayName ?? 'Waiting to join...'}
            </span>
            <span className="coop-net-status-pill">
              {room.status === 'waiting'
                ? 'Waiting for classmate to enter code (auto-syncing every 2.5s)'
                : room.status === 'completed'
                  ? '4/4 Synced Rounds Complete (+25 Co-Op XP)'
                  : room.status === 'closed'
                    ? 'Room Closed'
                    : isMyTurn
                      ? `Round ${currentRoundNumber}/4 · Your Turn to Broadcast`
                      : `Round ${currentRoundNumber}/4 · Waiting for Partner’s Turn`}
            </span>
          </div>

          {orderedTurns.length > 0 && (
            <div className="coop-net-feed" aria-live="polite">
              {orderedTurns.map((t) => (
                <div
                  key={`round-${t.roundNumber}`}
                  className={`coop-net-turn-row${t.speaker === 'A' ? ' is-host' : ' is-partner'}`}
                >
                  <div className="coop-net-turn-meta">
                    <strong>
                      Round {t.roundNumber} ·{' '}
                      {t.speaker === 'A' ? 'Host' : 'Partner'} ({t.speakerName})
                    </strong>
                    <span>{t.verifiedDurationSec}s</span>
                  </div>
                  <p className="coop-net-turn-text">{t.transcript}</p>
                </div>
              ))}
            </div>
          )}

          {room.status === 'active' && (
            <div className="coop-net-composer">
              <div className="coop-net-composer-head">
                <span className="coop-net-field-label">
                  Broadcast My Spoken / Typed Turn (Round {currentRoundNumber} of
                  4)
                </span>
                {draftTurnTranscript?.trim() && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setTurnDraft(draftTurnTranscript.trim())}
                  >
                    Pull Latest Studio Transcript
                  </button>
                )}
              </div>
              <textarea
                className="coop-net-textarea"
                rows={2}
                aria-label="Turn transcript to broadcast to classmate room"
                placeholder={
                  isMyTurn
                    ? 'Type or paste your spoken turn to sync live to your partner’s screen...'
                    : 'Waiting for your partner to broadcast this round...'
                }
                value={turnDraft}
                onChange={(e) => setTurnDraft(e.target.value)}
                disabled={!isMyTurn || busyAction === 'send'}
              />
              <div className="coop-net-composer-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={
                    !isMyTurn ||
                    busyAction === 'send' ||
                    turnDraft.trim().length < 2
                  }
                  onClick={handleBroadcastTurn}
                >
                  {busyAction === 'send' ? (
                    <Loader2 size={14} className="career-spin" aria-hidden="true" />
                  ) : (
                    <Send size={14} aria-hidden="true" />
                  )}
                  <span>Broadcast My Turn to Room</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="coop-net-error" role="alert">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
