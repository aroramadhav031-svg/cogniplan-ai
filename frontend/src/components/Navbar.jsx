import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Flame, Award, LogOut, CheckCircle2, Sparkles, Settings } from 'lucide-react';

export const Navbar = ({ gamification, onOpenCreateGoal, onOpenSettings, onOpenGamification, onGoDashboard }) => {
  const { user, logout } = useAuth();
  const stats = gamification?.stats;

  return (
    <header style={{
      borderBottom: '1px solid var(--border-color)',
      background: 'rgba(15, 23, 42, 0.85)',
      backdropFilter: 'blur(12px)',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div className="navbar-inner">
        {/* Brand */}
        <button
          type="button"
          onClick={onGoDashboard}
          title="Go to Dashboard"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            textAlign: 'left',
            color: 'inherit'
          }}
        >
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)'
          }}>
            <Sparkles size={22} color="#fff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                CogniPlan <span className="gradient-text">AI</span>
              </h1>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Adaptive Goal Planning & Productivity System
            </p>
          </div>
        </button>

        {/* Center / Right: Gamification HUD & User info */}
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            {/* Gamification HUD (Clickable -> Gamification & Badges Tab) */}
            {stats && (
              <button
                type="button"
                onClick={onOpenGamification}
                title="View XP, Level & Badges"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  background: 'rgba(255, 255, 255, 0.04)',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer',
                  color: 'inherit',
                  transition: 'border-color 0.2s, background 0.2s, transform 0.15s'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'rgba(129, 140, 248, 0.6)';
                  e.currentTarget.style.background = 'rgba(99, 102, 241, 0.12)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
              >
                {/* Level Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Award size={16} color="#818cf8" />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                    Lvl {stats.level}
                  </span>
                </div>

                <div style={{ width: 1, height: 16, background: 'var(--border-color)' }} />

                {/* XP */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: '#a855f7' }}>{stats.totalXP}</strong> XP
                  </span>
                  <div style={{ width: 48, height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${stats.progressToNext}%`, height: '100%', background: 'var(--accent-gradient)' }} />
                  </div>
                </div>

                <div style={{ width: 1, height: 16, background: 'var(--border-color)' }} />

                {/* Streak */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Flame size={16} color="#f59e0b" style={{ filter: 'drop-shadow(0 0 4px #f59e0b)' }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fbbf24' }}>
                    {stats.streak?.current || 0}d
                  </span>
                </div>
              </button>
            )}

            {/* Quick action button */}
            <button className="btn btn-primary btn-sm" onClick={onOpenCreateGoal}>
              + New Goal
            </button>

            {/* User profile dropdown / info (Avatar + Name clickable -> Profile Settings) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={onOpenSettings}
                title="Open Profile & Study Preferences"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  background: 'transparent',
                  border: '1px solid transparent',
                  borderRadius: 'var(--radius-full)',
                  padding: '3px 10px 3px 3px',
                  cursor: 'pointer',
                  color: 'inherit',
                  transition: 'background 0.2s, border-color 0.2s'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.borderColor = 'transparent';
                }}
              >
                <div style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.85rem'
                }}>
                  {user.name.charAt(0)}
                </div>
                <div className="navbar-user-name">
                  <p style={{ fontSize: '0.825rem', fontWeight: 600 }}>{user.name}</p>
                </div>
              </button>
              <button 
                onClick={onOpenSettings} 
                className="btn btn-secondary btn-sm" 
                title="Study Preferences & Settings"
                style={{ padding: '6px 8px' }}
              >
                <Settings size={15} />
              </button>
              <button 
                onClick={logout} 
                className="btn btn-secondary btn-sm" 
                title="Sign out"
                style={{ padding: '6px 8px' }}
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
};
