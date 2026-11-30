import React, { useState, useEffect } from 'react';
import { X, Settings, Sun, Moon, Sunset, Sunrise, Clock, Flame, Save, CheckCircle2, Shield, User } from 'lucide-react';
import { api } from '../services/api';

export const SettingsModal = ({ isOpen, onClose, user, onSaveSuccess }) => {
  const [preferences, setPreferences] = useState({
    preferred_study_time: 'evening',
    daily_focus_hours: 3,
    break_interval_minutes: 45,
    theme: 'dark'
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      setErrorMsg('');
      api.getPreferences()
        .then(res => {
          if (res.preferences) {
            setPreferences({
              preferred_study_time: res.preferences.preferred_study_time || 'evening',
              daily_focus_hours: res.preferences.daily_focus_hours || 3,
              break_interval_minutes: res.preferences.break_interval_minutes || 45,
              theme: res.preferences.theme || 'dark'
            });
          }
        })
        .catch(err => {
          console.error('Failed to load preferences:', err);
          setErrorMsg('Failed to load saved preferences.');
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await api.updatePreferences(preferences);
      if (onSaveSuccess) onSaveSuccess('Preferences saved! AI planning will calibrate to your rhythm.');
      onClose();
    } catch (err) {
      console.error('Save preferences failed:', err);
      setErrorMsg(err.message || 'Failed to save preferences. Please check your connection.');
    } finally {
      setSaving(false);
    }
  };

  const studyWindows = [
    { id: 'morning', label: 'Morning', icon: Sunrise, time: '06:00 - 12:00', desc: 'High mental clarity' },
    { id: 'afternoon', label: 'Afternoon', icon: Sun, time: '12:00 - 17:00', desc: 'Steady execution' },
    { id: 'evening', label: 'Evening', icon: Sunset, time: '17:00 - 22:00', desc: 'Deep focus sprint' },
    { id: 'night', label: 'Late Night', icon: Moon, time: '22:00 - 02:00', desc: 'Zero distractions' }
  ];

  const intervals = [
    { value: 25, label: '25 mins', sub: 'Classic Pomodoro' },
    { value: 45, label: '45 mins', sub: 'Balanced Sprint' },
    { value: 60, label: '60 mins', sub: 'Deep Work' },
    { value: 90, label: '90 mins', sub: 'Ultra Focus' }
  ];

  return (
    <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content modal-large" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: 16,
          marginBottom: 20
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              padding: 8,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
              color: '#fff'
            }}>
              <Settings size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>User Preferences & Study Calibration</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Configure your daily cognitive capacity to guide local AI plan generation
              </p>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose} style={{ padding: '6px 8px' }}>
            <X size={16} />
          </button>
        </div>

        {errorMsg && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 14px',
            color: '#f87171',
            fontSize: '0.8rem',
            marginBottom: 16
          }}>
            ⚠️ {errorMsg}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading preferences...
          </div>
        ) : (
          <form onSubmit={handleSave}>
            {/* User Profile Card */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '14px 18px',
              marginBottom: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: 'var(--accent-gradient)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  color: '#fff'
                }}>
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{user?.name || 'Student Engineer'}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user?.email}</div>
                </div>
              </div>
              <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                <Shield size={12} style={{ marginRight: 4 }} />
                B.Tech CSE Capstone
              </span>
            </div>

            {/* Daily Focus Capacity Slider */}
            <div className="form-group" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label className="form-label" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={16} color="var(--accent-primary)" />
                  Daily Focus Capacity:
                </label>
                <span style={{
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  color: 'var(--accent-primary)',
                  background: 'rgba(99, 102, 241, 0.15)',
                  padding: '2px 10px',
                  borderRadius: 6
                }}>
                  {preferences.daily_focus_hours} hours / day
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="1"
                value={preferences.daily_focus_hours}
                onChange={e => setPreferences({ ...preferences, daily_focus_hours: Number(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                <span>1 hr (Light)</span>
                <span>3-4 hrs (Recommended Academic Baseline)</span>
                <span>8 hrs (Intensive)</span>
              </div>
            </div>

            {/* Preferred Study / Execution Window */}
            <div className="form-group" style={{ marginBottom: 20 }}>
              <label className="form-label" style={{ marginBottom: 8 }}>
                Preferred Focus & Execution Window
              </label>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: 10
              }}>
                {studyWindows.map(w => {
                  const Icon = w.icon;
                  const isSelected = preferences.preferred_study_time === w.id;
                  return (
                    <div
                      key={w.id}
                      onClick={() => setPreferences({ ...preferences, preferred_study_time: w.id })}
                      style={{
                        padding: '12px 10px',
                        borderRadius: 'var(--radius-md)',
                        border: isSelected
                          ? '2px solid var(--accent-primary)'
                          : '1px solid var(--border-color)',
                        background: isSelected
                          ? 'rgba(99, 102, 241, 0.15)'
                          : 'rgba(15, 23, 42, 0.5)',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <Icon size={20} color={isSelected ? 'var(--accent-primary)' : 'var(--text-muted)'} style={{ margin: '0 auto 6px' }} />
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isSelected ? '#fff' : 'var(--text-secondary)' }}>
                        {w.label}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {w.time}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Focus Sprint Cadence (Pomodoro) */}
            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label" style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Flame size={16} color="#f59e0b" />
                Focus Session Sprint Duration (Pomodoro Cadence)
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
                {intervals.map(item => {
                  const isSelected = preferences.break_interval_minutes === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setPreferences({ ...preferences, break_interval_minutes: item.value })}
                      style={{
                        padding: '10px 8px',
                        borderRadius: 'var(--radius-sm)',
                        border: isSelected ? '1px solid #f59e0b' : '1px solid var(--border-color)',
                        background: isSelected ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                        color: isSelected ? '#fbbf24' : 'var(--text-secondary)',
                        cursor: 'pointer',
                        textAlign: 'center'
                      }}
                    >
                      <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{item.label}</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 2 }}>{item.sub}</div>
                    </button>
                  );
                })}
              </div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 8 }}>
                💡 CogniPlan AI uses this sprint duration to calibrate task decomposition time estimates.
              </p>
            </div>

            {/* Footer Buttons */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 12,
              borderTop: '1px solid var(--border-color)',
              paddingTop: 16
            }}>
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

