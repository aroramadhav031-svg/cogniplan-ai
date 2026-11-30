import React from 'react';
import { Target, CheckCircle2, AlertTriangle, Flame, TrendingUp } from 'lucide-react';

export const KPICards = ({ summary, gamification }) => {
  const stats = gamification?.stats;

  return (
    <div className="kpi-grid">
      {/* 1. Goals */}
      <div className="kpi-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              ACTIVE GOALS
            </span>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 4 }}>
              {summary?.totalGoals || 0}
            </div>
          </div>
          <div style={{
            padding: 10,
            borderRadius: 'var(--radius-md)',
            background: 'rgba(99, 102, 241, 0.15)',
            color: '#818cf8'
          }}>
            <Target size={22} />
          </div>
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
          Structured objectives in flight
        </p>
      </div>

      {/* 2. Completion */}
      <div className="kpi-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              COMPLETION RATE
            </span>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 4 }}>
              {summary?.overallCompletionRate || 0}%
            </div>
          </div>
          <div style={{
            padding: 10,
            borderRadius: 'var(--radius-md)',
            background: 'rgba(16, 185, 129, 0.15)',
            color: '#34d399'
          }}>
            <CheckCircle2 size={22} />
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          <div className="progress-bar-bg">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${summary?.overallCompletionRate || 0}%`, background: 'linear-gradient(90deg, #10b981, #06b6d4)' }} 
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: 4 }}>
            <span>{summary?.completedTasks || 0} completed</span>
            <span>{summary?.totalTasks || 0} total</span>
          </div>
        </div>
      </div>

      {/* 3. Deviations / Overdue */}
      <div className="kpi-card" style={{
        borderColor: (summary?.overdueCount > 0 || summary?.activeDeviationsCount > 0)
          ? 'rgba(239, 68, 68, 0.4)' 
          : 'var(--border-color)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              DEVIATION SIGNALS
            </span>
            <div style={{
              fontSize: '1.85rem',
              fontWeight: 800,
              marginTop: 4,
              color: summary?.overdueCount > 0 ? '#f87171' : 'var(--text-primary)'
            }}>
              {summary?.overdueCount || 0}
            </div>
          </div>
          <div style={{
            padding: 10,
            borderRadius: 'var(--radius-md)',
            background: summary?.overdueCount > 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255, 255, 255, 0.05)',
            color: summary?.overdueCount > 0 ? '#f87171' : 'var(--text-muted)'
          }}>
            <AlertTriangle size={22} />
          </div>
        </div>
        <p style={{ fontSize: '0.75rem', color: summary?.overdueCount > 0 ? '#f87171' : 'var(--text-muted)', marginTop: 8 }}>
          {summary?.overdueCount > 0 
            ? `${summary.overdueCount} task(s) overdue - replan recommended` 
            : 'All tasks on scheduled trajectory'}
        </p>
      </div>

      {/* 4. Gamification Streak */}
      <div className="kpi-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              ACTIVE STREAK
            </span>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 4, color: '#fbbf24' }}>
              {stats?.streak?.current || 0} Days
            </div>
          </div>
          <div style={{
            padding: 10,
            borderRadius: 'var(--radius-md)',
            background: 'rgba(245, 158, 11, 0.15)',
            color: '#fbbf24'
          }}>
            <Flame size={22} />
          </div>
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
          Longest streak: {stats?.streak?.longest || 0} days
        </p>
      </div>
    </div>
  );
};
