import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, Pause, Maximize2, PictureInPicture2, X, Flame } from 'lucide-react';
import { useFocus, formatTimerDisplay } from '../context/FocusContext';

export const FocusFloatingWidget = ({ onCompleteSession }) => {
  const {
    activeTask,
    isModalOpen,
    previousLoggedMinutes,
    timeLeft,
    elapsedSeconds,
    isRunning,
    pipWindow,
    expandModal,
    toggleRun,
    clearTimer,
    openDesktopWidget
  } = useFocus();

  const [confirmTaskId, setConfirmTaskId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!activeTask) return null;

  const confirmComplete = confirmTaskId === activeTask.id;
  const loggedMins = Math.max(1, Math.round(elapsedSeconds / 60));
  const totalSeconds = (previousLoggedMinutes * 60) + elapsedSeconds;

  const handleLogFromWidget = async () => {
    if (elapsedSeconds < 1 || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onCompleteSession(activeTask.id, loggedMins, false);
      setConfirmTaskId(null);
      clearTimer();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteFromWidget = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onCompleteSession(activeTask.id, loggedMins, true);
      setConfirmTaskId(null);
      clearTimer();
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1. Always-On-Top Desktop Widget Portal (Outside Browser!)
  const desktopPortal =
    pipWindow && !pipWindow.closed
      ? createPortal(
          <div style={{
            height: '100vh',
            boxSizing: 'border-box',
            padding: '16px 18px',
            background: 'linear-gradient(145deg, #0f172a 0%, #1e1b4b 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            border: '1px solid rgba(129, 140, 248, 0.3)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#fbbf24',
                letterSpacing: '0.04em',
                textTransform: 'uppercase'
              }}>
                {isRunning ? '● Focus Running' : '❚❚ Paused'}
              </span>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Total: {formatTimerDisplay(totalSeconds)}
              </span>
            </div>

            <div style={{ textAlign: 'center', margin: '4px 0' }}>
              <div style={{
                fontSize: '42px',
                fontWeight: 800,
                fontFamily: 'monospace',
                letterSpacing: '-0.03em',
                color: timeLeft === 0 ? '#34d399' : '#ffffff',
                lineHeight: 1.1
              }}>
                {formatTimerDisplay(timeLeft)}
              </div>
              <div style={{
                fontSize: '12.5px',
                color: '#cbd5e1',
                fontWeight: 600,
                marginTop: '6px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {activeTask.title}
              </div>
            </div>

            {confirmComplete ? (
              <div style={{
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                borderRadius: '8px',
                padding: '8px 10px'
              }}>
                <div style={{ fontSize: '11px', color: '#fde68a', fontWeight: 600, marginBottom: '6px' }}>
                  Caution: Completed tasks cannot be reverted to Pending!
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={() => setConfirmTaskId(null)}
                    disabled={isSubmitting}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      borderRadius: '6px',
                      border: '1px solid rgba(148, 163, 184, 0.35)',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '11px',
                      color: '#cbd5e1',
                      background: 'rgba(15, 23, 42, 0.7)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCompleteFromWidget}
                    disabled={isSubmitting}
                    style={{
                      flex: 2,
                      padding: '6px 8px',
                      borderRadius: '6px',
                      border: '1px solid rgba(16, 185, 129, 0.5)',
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      fontWeight: 700,
                      fontSize: '11px',
                      color: '#6ee7b7',
                      background: 'rgba(16, 185, 129, 0.2)'
                    }}
                  >
                    {isSubmitting ? 'Saving...' : 'Confirm Complete (+20 XP)'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                <button
                  onClick={toggleRun}
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '12px',
                    color: '#fff',
                    background: isRunning
                      ? 'linear-gradient(135deg, #f59e0b, #ef4444)'
                      : 'linear-gradient(135deg, #6366f1, #ec4899)'
                  }}
                >
                  {isRunning ? 'Pause' : 'Resume'}
                </button>
                <button
                  onClick={handleLogFromWidget}
                  disabled={elapsedSeconds < 1 || isSubmitting}
                  title={elapsedSeconds < 1 ? 'Start timer to log minutes' : 'Log minutes without completing task'}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(129, 140, 248, 0.45)',
                    cursor: elapsedSeconds < 1 || isSubmitting ? 'not-allowed' : 'pointer',
                    fontWeight: 700,
                    fontSize: '11.5px',
                    color: '#c7d2fe',
                    background: 'rgba(99, 102, 241, 0.2)',
                    opacity: elapsedSeconds < 1 || isSubmitting ? 0.45 : 1
                  }}
                >
                  {isSubmitting ? '...' : previousLoggedMinutes > 0 ? `Log +${loggedMins}m` : `Log ${loggedMins}m`}
                </button>
                <button
                  onClick={() => setConfirmTaskId(activeTask.id)}
                  disabled={elapsedSeconds < 1 || isSubmitting}
                  title={elapsedSeconds < 1 ? 'Start timer first' : 'Complete task (irreversible)'}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(16, 185, 129, 0.45)',
                    cursor: elapsedSeconds < 1 || isSubmitting ? 'not-allowed' : 'pointer',
                    fontWeight: 700,
                    fontSize: '11.5px',
                    color: '#6ee7b7',
                    background: 'rgba(16, 185, 129, 0.15)',
                    opacity: elapsedSeconds < 1 || isSubmitting ? 0.45 : 1
                  }}
                >
                  Done (+20 XP)
                </button>
              </div>
            )}
          </div>,
          pipWindow.document.body
        )
      : null;

  // 2. In-App Floating Bottom-Right Mini Pill (when modal is minimized)
  const inAppWidget = !isModalOpen ? (
    <div style={{
      position: 'fixed',
      bottom: 24,
      right: 24,
      zIndex: 950,
      background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.96), rgba(30, 27, 75, 0.96))',
      border: '1px solid rgba(129, 140, 248, 0.45)',
      borderRadius: 'var(--radius-full)',
      padding: '8px 14px',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      boxShadow: '0 12px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(99, 102, 241, 0.25)',
      backdropFilter: 'blur(12px)',
      maxWidth: '92vw'
    }}>
      <div
        onClick={expandModal}
        style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
        title="Click to expand Focus Timer"
      >
        <Flame size={16} color={isRunning ? '#f59e0b' : '#94a3b8'} />
        <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.95rem', color: '#fff' }}>
          {formatTimerDisplay(timeLeft)}
        </span>
        <span style={{
          fontSize: '0.78rem',
          color: '#cbd5e1',
          maxWidth: 140,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}>
          {activeTask.title}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          className="btn btn-primary btn-sm"
          onClick={toggleRun}
          style={{ padding: '5px 8px', borderRadius: '50%' }}
          title={isRunning ? 'Pause' : 'Resume'}
        >
          {isRunning ? <Pause size={13} /> : <Play size={13} />}
        </button>

        <button
          className="btn btn-secondary btn-sm"
          onClick={openDesktopWidget}
          style={{ padding: '5px 8px', color: '#38bdf8' }}
          title="Pop out floating widget outside browser"
        >
          <PictureInPicture2 size={14} />
        </button>

        <button
          className="btn btn-secondary btn-sm"
          onClick={expandModal}
          style={{ padding: '5px 8px' }}
          title="Expand Focus Modal"
        >
          <Maximize2 size={13} />
        </button>

        <button
          className="btn btn-secondary btn-sm"
          onClick={clearTimer}
          style={{ padding: '5px 7px', color: '#f87171' }}
          title="Discard Focus Session"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  ) : null;

  return (
    <>
      {inAppWidget}
      {desktopPortal}
    </>
  );
};
