import React, { useState } from 'react';
import { BarChart3, Clock, CheckCircle2 } from 'lucide-react';

export const WeeklyVelocityChart = ({ weeklyVelocity = [] }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!weeklyVelocity || weeklyVelocity.length === 0) return null;

  const totalMinutes = weeklyVelocity.reduce((sum, d) => sum + (d.minutes || 0), 0);
  const totalTasks = weeklyVelocity.reduce((sum, d) => sum + (d.tasksCompleted || 0), 0);
  const maxMinutes = Math.max(60, ...weeklyVelocity.map(d => d.minutes || 0));

  const formatHoursMins = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  return (
    <div className="glass-panel" style={{ padding: 20, marginTop: 16, marginBottom: 16 }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            padding: 8,
            borderRadius: 10,
            background: 'rgba(99, 102, 241, 0.16)',
            color: '#818cf8'
          }}>
            <BarChart3 size={18} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
              7-Day Execution Velocity
            </h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
              Daily focus minutes and completed sessions over the past week
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.8rem',
            color: '#a5b4fc',
            background: 'rgba(99, 102, 241, 0.1)',
            padding: '5px 12px',
            borderRadius: 'var(--radius-full)',
            border: '1px solid rgba(99, 102, 241, 0.25)'
          }}>
            <Clock size={14} />
            <strong>{formatHoursMins(totalMinutes)}</strong> focused
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.8rem',
            color: '#6ee7b7',
            background: 'rgba(16, 185, 129, 0.1)',
            padding: '5px 12px',
            borderRadius: 'var(--radius-full)',
            border: '1px solid rgba(16, 185, 129, 0.25)'
          }}>
            <CheckCircle2 size={14} />
            <strong>{totalTasks}</strong> tasks done
          </div>
        </div>
      </div>

      {/* 7-Day Custom Bar Chart */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: 12,
        alignItems: 'end',
        height: 150,
        paddingTop: 24,
        position: 'relative'
      }}>
        {weeklyVelocity.map((day, idx) => {
          const isToday = day.label === 'Today';
          const isHovered = hoveredIdx === idx;
          const heightPct = day.minutes > 0
            ? Math.max(12, Math.round((day.minutes / maxMinutes) * 100))
            : 4;

          return (
            <div
              key={day.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                height: '100%',
                justifyContent: 'flex-end',
                position: 'relative',
                cursor: 'pointer'
              }}
            >
              {/* Hover Tooltip */}
              {isHovered && (
                <div style={{
                  position: 'absolute',
                  top: -26,
                  background: '#0f172a',
                  border: '1px solid rgba(129, 140, 248, 0.5)',
                  borderRadius: 6,
                  padding: '3px 8px',
                  fontSize: '0.7rem',
                  color: '#e2e8f0',
                  whiteSpace: 'nowrap',
                  zIndex: 10,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
                }}>
                  {day.minutes}m • {day.tasksCompleted} task{day.tasksCompleted === 1 ? '' : 's'}
                </div>
              )}

              {/* Value label above bar */}
              <span style={{
                fontSize: '0.7rem',
                color: day.minutes > 0 ? '#cbd5e1' : 'var(--text-muted)',
                marginBottom: 4,
                fontWeight: day.minutes > 0 ? 600 : 400
              }}>
                {day.minutes > 0 ? `${day.minutes}m` : '0m'}
              </span>

              {/* Bar */}
              <div style={{
                width: '100%',
                maxWidth: 44,
                height: `${heightPct}%`,
                borderRadius: '6px 6px 2px 2px',
                background: day.minutes === 0
                  ? 'rgba(255, 255, 255, 0.06)'
                  : isToday
                    ? 'linear-gradient(180deg, #ec4899, #6366f1)'
                    : 'linear-gradient(180deg, #818cf8, #4f46e5)',
                boxShadow: isHovered && day.minutes > 0
                  ? '0 0 16px rgba(99, 102, 241, 0.6)'
                  : isToday && day.minutes > 0
                    ? '0 0 12px rgba(236, 72, 153, 0.35)'
                    : 'none',
                transform: isHovered ? 'scaleY(1.04)' : 'scaleY(1)',
                transformOrigin: 'bottom',
                transition: 'all 0.2s ease'
              }} />

              {/* Day Label */}
              <span style={{
                fontSize: '0.75rem',
                marginTop: 8,
                fontWeight: isToday ? 700 : 500,
                color: isToday ? '#f472b6' : isHovered ? '#fff' : 'var(--text-secondary)'
              }}>
                {day.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
