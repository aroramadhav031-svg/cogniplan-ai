import React from 'react';
import { Award, Flame, Zap, CheckCircle2, Target, RefreshCw, Trophy, Star } from 'lucide-react';

export const GamificationView = ({ gamificationData }) => {
  const stats = gamificationData?.stats;
  const recentEvents = gamificationData?.recentEvents || [];

  if (!stats) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Top Banner: Level & XP progress */}
      <div className="glass-panel" style={{
        padding: 28,
        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(168, 85, 247, 0.15) 100%)',
        border: '1px solid rgba(99, 102, 241, 0.3)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              background: 'var(--accent-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(99, 102, 241, 0.5)'
            }}>
              <Trophy size={32} color="#fff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Level {stats.level}</h2>
                <span className="badge badge-primary">PRODUCTIVITY MASTER</span>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Total XP: <strong style={{ color: '#a855f7' }}>{stats.totalXP}</strong> points earned
              </p>
            </div>
          </div>

          {/* Streak Card */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'rgba(15, 23, 42, 0.6)',
            padding: '12px 20px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(245, 158, 11, 0.3)'
          }}>
            <Flame size={28} color="#f59e0b" style={{ filter: 'drop-shadow(0 0 8px #f59e0b)' }} />
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fbbf24' }}>
                {stats.streak?.current || 0} Day Streak
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Longest: {stats.streak?.longest || 0} days
              </div>
            </div>
          </div>
        </div>

        {/* Progress bar to next level */}
        <div style={{ marginTop: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Level {stats.level} Progress</span>
            <span style={{ fontWeight: 700 }}>{stats.progressToNext}% to Level {stats.level + 1} ({stats.nextLevelXP} XP)</span>
          </div>
          <div className="progress-bar-bg" style={{ height: 12, borderRadius: 6 }}>
            <div
              className="progress-bar-fill"
              style={{ width: `${stats.progressToNext}%`, borderRadius: 6 }}
            />
          </div>
        </div>
      </div>

      {/* Badges / Achievements Showcase */}
      <div className="glass-panel" style={{ padding: 24 }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Award size={20} color="#818cf8" />
          Achievements & Badges
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {stats.achievements?.map(ach => {
            const isUnlocked = !!ach.unlocked_at;

            return (
              <div
                key={ach.id}
                style={{
                  background: isUnlocked ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.2)',
                  border: isUnlocked ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: 14,
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  opacity: isUnlocked ? 1 : 0.45,
                  transition: 'var(--transition)'
                }}
              >
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: isUnlocked ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: isUnlocked ? '#818cf8' : 'var(--text-muted)',
                  flexShrink: 0
                }}>
                  {ach.code === 'first_goal' && <Target size={22} />}
                  {ach.code === 'first_task' && <CheckCircle2 size={22} />}
                  {ach.code === 'streak_3' && <Flame size={22} />}
                  {ach.code === 'adaptive_replan' && <RefreshCw size={22} />}
                  {ach.code === 'milestone_done' && <Zap size={22} />}
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 700 }}>{ach.title}</h4>
                    {isUnlocked && <CheckCircle2 size={13} color="#34d399" />}
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {ach.description}
                  </p>
                  <div style={{ fontSize: '0.7rem', color: '#a855f7', marginTop: 4, fontWeight: 600 }}>
                    +{ach.xp_reward} XP
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent XP Activity Log */}
      <div className="glass-panel" style={{ padding: 24 }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Star size={20} color="#fbbf24" />
          Recent XP Activity Log
        </h3>

        {recentEvents.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No recent activity.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recentEvents.map(evt => (
              <div
                key={evt.id}
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{evt.reason}</span>
                  <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {new Date(evt.earned_at).toLocaleString()}
                  </div>
                </div>
                <span className="badge badge-primary" style={{ fontWeight: 700 }}>
                  +{evt.xp_amount} XP
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
