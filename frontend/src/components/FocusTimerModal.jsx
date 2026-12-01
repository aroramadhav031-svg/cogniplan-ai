import React from 'react';
import { X, Play, Pause, RotateCcw, CheckCircle2, Flame, PictureInPicture2, Minimize2 } from 'lucide-react';
import { useFocus, formatTimerDisplay } from '../context/FocusContext';

export const FocusTimerModal = ({ onCompleteSession }) => {
  const {
    activeTask: task,
    isModalOpen: isOpen,
    durationMinutes,
    timeLeft,
    elapsedSeconds,
    isRunning,
    minimizeModal,
    toggleRun,
    resetTimer,
    setDuration,
    clearTimer,
    openDesktopWidget
  } = useFocus();

  if (!isOpen || !task) return null;

  const handleFinishEarly = async () => {
    const actualMins = Math.max(1, Math.round(elapsedSeconds / 60));
    await onCompleteSession(task.id, actualMins, true); // true = mark task completed
    clearTimer();
  };

  const handleLogProgressOnly = async () => {
    const actualMins = Math.max(1, Math.round(elapsedSeconds / 60));
    await onCompleteSession(task.id, actualMins, false); // false = keep in progress
    clearTimer();
  };

  return (
    <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) minimizeModal(); }}>
      <div className="modal-content" style={{ maxWidth: 520, textAlign: 'center', padding: 32 }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
              <Flame size={13} style={{ marginRight: 4 }} />
              Deep Focus Session
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={openDesktopWidget}
              title="Pop out always-on-top widget outside browser"
              style={{ padding: '4px 10px', fontSize: '0.75rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 5 }}
            >
              <PictureInPicture2 size={14} />
              Pop Out Widget
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={minimizeModal}
              title="Minimize to floating bar (timer keeps running)"
              style={{ padding: '4px 8px' }}
            >
              <Minimize2 size={15} />
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={clearTimer}
              title="End & discard timer"
              style={{ padding: '4px 8px', color: '#f87171' }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Task Title */}
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 4 }}>
          {task.title}
        </h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 24 }}>
          Goal: {task.goal_title || 'Active Goal'} • Est: {task.estimated_minutes}m
        </p>

        {/* Cadence Presets */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 28 }}>
          {[15, 25, 45, 60].map(mins => (
            <button
              key={mins}
              className={`btn btn-sm ${durationMinutes === mins ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setDuration(mins)}
              disabled={isRunning}
              style={{ fontSize: '0.75rem', padding: '6px 14px' }}
            >
              {mins}m {mins === 25 ? '(Pomodoro)' : ''}
            </button>
          ))}
        </div>

        {/* Circular / Big Timer Display */}
        <div style={{
          position: 'relative',
          width: 220,
          height: 220,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.6) 100%)',
          border: '4px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 28px',
          boxShadow: isRunning ? '0 0 35px rgba(99, 102, 241, 0.45)' : 'var(--shadow-md)',
          transition: 'box-shadow 0.3s ease'
        }}>
          <div style={{
            fontSize: '3.2rem',
            fontWeight: 800,
            fontFamily: 'monospace',
            letterSpacing: '-0.03em',
            color: timeLeft === 0 ? '#34d399' : 'var(--text-primary)'
          }}>
            {formatTimerDisplay(timeLeft)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
            {isRunning ? '🔥 Focus Running' : timeLeft === 0 ? '🎉 Sprint Complete!' : 'Paused / Ready'}
          </div>

          {elapsedSeconds > 0 && (
            <div style={{ fontSize: '0.7rem', color: '#818cf8', marginTop: 4 }}>
              Active: {Math.round(elapsedSeconds / 60)} min logged
            </div>
          )}
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, marginBottom: 24 }}>
          <button
            className="btn btn-secondary"
            onClick={resetTimer}
            disabled={elapsedSeconds === 0 && !isRunning}
            style={{ borderRadius: '50%', width: 44, height: 44, padding: 0 }}
            title="Reset Timer"
          >
            <RotateCcw size={18} />
          </button>

          <button
            className="btn btn-primary"
            onClick={toggleRun}
            style={{
              padding: '12px 28px',
              fontSize: '1rem',
              borderRadius: 'var(--radius-full)',
              background: isRunning ? 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)' : 'var(--accent-gradient)'
            }}
          >
            {isRunning ? (
              <>
                <Pause size={18} /> Pause Focus
              </>
            ) : (
              <>
                <Play size={18} /> {elapsedSeconds > 0 ? 'Resume Focus' : 'Start Focus'}
              </>
            )}
          </button>
        </div>

        {/* Finish & Persist Actions */}
        <div style={{
          display: 'flex',
          gap: 10,
          borderTop: '1px solid var(--border-color)',
          paddingTop: 18,
          justifyContent: 'center'
        }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleLogProgressOnly}
            disabled={elapsedSeconds < 30}
            title="Save elapsed minutes without closing task"
          >
            Log {Math.max(1, Math.round(elapsedSeconds / 60))}m (Keep In Progress)
          </button>

          <button
            className="btn btn-success btn-sm"
            onClick={handleFinishEarly}
            disabled={elapsedSeconds < 10}
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <CheckCircle2 size={15} />
            Complete Task & Award XP
          </button>
        </div>
      </div>
    </div>
  );
};
