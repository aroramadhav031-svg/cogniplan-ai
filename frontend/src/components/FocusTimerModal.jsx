import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, RotateCcw, CheckCircle2, Flame, Sparkles, Volume2 } from 'lucide-react';

export const FocusTimerModal = ({ isOpen, onClose, task, onCompleteSession }) => {
  const defaultMinutes = task?.estimated_minutes ? Math.min(task.estimated_minutes, 60) : 25;
  const [durationMinutes, setDurationMinutes] = useState(defaultMinutes);
  const [timeLeft, setTimeLeft] = useState(defaultMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (task) {
      const initialMins = task.estimated_minutes ? Math.min(task.estimated_minutes, 60) : 25;
      setDurationMinutes(initialMins);
      setTimeLeft(initialMins * 60);
      setElapsedSeconds(0);
      setIsRunning(false);
    }
  }, [task, isOpen]);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  if (!isOpen || !task) return null;

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(durationMinutes * 60);
    setElapsedSeconds(0);
  };

  const handleSetDuration = (mins) => {
    setIsRunning(false);
    setDurationMinutes(mins);
    setTimeLeft(mins * 60);
    setElapsedSeconds(0);
  };

  const handleFinishEarly = () => {
    const actualMins = Math.max(1, Math.round(elapsedSeconds / 60));
    onCompleteSession(task.id, actualMins, true); // true = mark task completed
    onClose();
  };

  const handleLogProgressOnly = () => {
    const actualMins = Math.max(1, Math.round(elapsedSeconds / 60));
    onCompleteSession(task.id, actualMins, false); // false = keep in progress
    onClose();
  };

  const progressPercent = Math.min(100, Math.round(((durationMinutes * 60 - timeLeft) / (durationMinutes * 60)) * 100));

  return (
    <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: 520, textAlign: 'center', padding: 32 }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
              <Flame size={13} style={{ marginRight: 4 }} />
              Deep Focus Session
            </span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose} style={{ padding: '4px 8px' }}>
            <X size={16} />
          </button>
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
              onClick={() => handleSetDuration(mins)}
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
            {formatTime(timeLeft)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
            {isRunning ? '🔥 Focus Running' : timeLeft === 0 ? '🎉 Sprint Complete!' : 'Ready'}
          </div>

          {/* Sub-label for elapsed minutes */}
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
            onClick={handleReset}
            disabled={elapsedSeconds === 0 && !isRunning}
            style={{ borderRadius: '50%', width: 44, height: 44, padding: 0 }}
            title="Reset Timer"
          >
            <RotateCcw size={18} />
          </button>

          <button
            className="btn btn-primary"
            onClick={() => setIsRunning(!isRunning)}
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
                <Play size={18} /> Start Focus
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
