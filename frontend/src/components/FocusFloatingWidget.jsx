import React from 'react';
import { createPortal } from 'react-dom';
import { Play, Pause, Maximize2, PictureInPicture2, X, CheckCircle2, Flame } from 'lucide-react';
import { useFocus, formatTimerDisplay } from '../context/FocusContext';

export const FocusFloatingWidget = ({ onCompleteSession }) => {
  const {
    activeTask,
    isModalOpen,
    timeLeft,
    elapsedSeconds,
    isRunning,
    pipWindow,
    expandModal,
    toggleRun,
    clearTimer,
    openDesktopWidget
  } = useFocus();

  if (!activeTask) return null;

  const handleCompleteFromWidget = async () => {
    const actualMins = Math.max(1, Math.round(elapsedSeconds / 60));
    await onCompleteSession(activeTask.id, actualMins, true);
    clearTimer();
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
                {Math.round(elapsedSeconds / 60)}m logged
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

            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button
                onClick={toggleRun}
                style={{
                  flex: 1,
                  padding: '8px 12px',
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
                onClick={handleCompleteFromWidget}
                disabled={elapsedSeconds < 5}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid rgba(16, 185, 129, 0.45)',
                  cursor: elapsedSeconds < 5 ? 'not-allowed' : 'pointer',
                  fontWeight: 700,
                  fontSize: '12px',
                  color: '#6ee7b7',
                  background: 'rgba(16, 185, 129, 0.15)',
                  opacity: elapsedSeconds < 5 ? 0.5 : 1
                }}
              >
                Done (+20 XP)
              </button>
            </div>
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
