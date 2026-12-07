import React, { useState } from 'react';
import { X, Play, Pause, RotateCcw, CheckCircle2, Flame, PictureInPicture2, Minimize2, AlertTriangle } from 'lucide-react';
import { useFocus, formatTimerDisplay } from '../context/FocusContext';

export const FocusTimerModal = ({ onCompleteSession }) => {
  const {
    activeTask: task,
    isModalOpen: isOpen,
    durationMinutes,
    previousLoggedMinutes,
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

  const [confirmTaskId, setConfirmTaskId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !task) return null;

  const confirmComplete = confirmTaskId === task.id;
  const loggedMins = Math.max(1, Math.round(elapsedSeconds / 60));
  const totalSeconds = (previousLoggedMinutes * 60) + elapsedSeconds;
  const totalLoggedMins = previousLoggedMinutes + (elapsedSeconds > 0 ? loggedMins : 0);

  const handleFinishConfirmed = async () => {
    setIsSubmitting(true);
    try {
      await onCompleteSession(task.id, loggedMins, true); // true = mark task completed
      setConfirmTaskId(null);
      clearTimer();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogProgressOnly = async () => {
    setIsSubmitting(true);
    try {
      await onCompleteSession(task.id, loggedMins, false); // false = keep in progress
      clearTimer();
    } finally {
      setIsSubmitting(false);
    }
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
          {previousLoggedMinutes > 0 && (
            <span style={{ color: '#a5b4fc', fontWeight: 600 }}> • Prev Logged: {previousLoggedMinutes}m</span>
          )}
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

          {(elapsedSeconds > 0 || previousLoggedMinutes > 0) && (
            <div style={{ fontSize: '0.7rem', color: '#818cf8', marginTop: 4 }}>
              Total: {formatTimerDisplay(totalSeconds)} ({previousLoggedMinutes > 0 ? `+${formatTimerDisplay(elapsedSeconds)} now` : `~${loggedMins}m`})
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
        {confirmComplete ? (
          <div style={{
            borderTop: '1px solid var(--border-color)',
            paddingTop: 16,
            textAlign: 'left'
          }}>
            <div style={{
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              borderRadius: 'var(--radius-md)',
              padding: 12,
              fontSize: '0.8rem',
              color: '#fde68a',
              marginBottom: 12,
              display: 'flex',
              gap: 8,
              alignItems: 'flex-start'
            }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2, color: '#fbbf24' }} />
              <span>
                <strong>Caution:</strong> Marking this task as <strong>Completed (+20 XP)</strong> is permanent and{' '}
                <strong>cannot be reverted</strong> back to Pending or In Progress.
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmTaskId(null)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                className="btn btn-success btn-sm"
                onClick={handleFinishConfirmed}
                disabled={isSubmitting}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <CheckCircle2 size={15} />
                {isSubmitting ? 'Saving...' : `Confirm Complete (${loggedMins}m, +20 XP)`}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 18 }}>
            <div style={{
              display: 'flex',
              gap: 10,
              justifyContent: 'center',
              flexWrap: 'wrap'
            }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={handleLogProgressOnly}
                disabled={elapsedSeconds < 1 || isSubmitting}
                title={elapsedSeconds < 1 ? 'Start timer first to log session time' : 'Save elapsed minutes to progress_logs without completing task'}
              >
                {elapsedSeconds < 1
                  ? 'Start Timer to Log'
                  : isSubmitting
                    ? 'Saving...'
                    : previousLoggedMinutes > 0
                      ? `Log +${loggedMins}m (Total: ${totalLoggedMins}m)`
                      : `Log ${loggedMins}m (Keep In Progress)`}
              </button>

              <button
                className="btn btn-success btn-sm"
                onClick={() => setConfirmTaskId(task.id)}
                disabled={elapsedSeconds < 1 || isSubmitting}
                title={elapsedSeconds < 1 ? 'Start timer first before completing' : 'Mark task Completed (irreversible)'}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <CheckCircle2 size={15} />
                Complete Task & Award XP
              </button>
            </div>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 10 }}>
              Caution: Completing a task locks it permanently and cannot be reverted to Pending.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
