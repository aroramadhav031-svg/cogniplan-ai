import React from 'react';
import { AlertCircle, RefreshCw, ArrowRight } from 'lucide-react';

export const DeviationBanner = ({ deviations, overdueTasks, onOpenReplan, isGeneratingReplan }) => {
  if ((!deviations || deviations.length === 0) && (!overdueTasks || overdueTasks.length === 0)) {
    return null;
  }

  // Get the primary deviated goal
  const primaryDev = deviations && deviations.length > 0 ? deviations[0] : null;
  const overdueCount = overdueTasks ? overdueTasks.length : 0;

  return (
    <div style={{
      background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.15) 0%, rgba(245, 158, 11, 0.12) 100%)',
      border: '1px solid rgba(239, 68, 68, 0.35)',
      borderRadius: 'var(--radius-lg)',
      padding: '16px 20px',
      marginBottom: 24,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 16,
      boxShadow: '0 4px 20px rgba(239, 68, 68, 0.15)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 42,
          height: 42,
          borderRadius: 12,
          background: 'rgba(239, 68, 68, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#f87171'
        }}>
          <AlertCircle size={24} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h4 style={{ fontSize: '0.95rem', color: '#fecaca', fontWeight: 700 }}>
              Execution Deviation Detected
            </h4>
            <span className="badge badge-danger" style={{ fontSize: '0.7rem' }}>
              REPLAN REQUIRED
            </span>
          </div>
          <p style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: 3 }}>
            {primaryDev 
              ? `Goal "${primaryDev.goalTitle}": ${primaryDev.reason}`
              : `${overdueCount} task(s) are overdue and require schedule rebalancing.`}
          </p>
        </div>
      </div>

      <button
        className="btn btn-primary"
        disabled={isGeneratingReplan}
        style={{
          background: 'linear-gradient(135deg, #ef4444 0%, #f59e0b 100%)',
          boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
          opacity: isGeneratingReplan ? 0.7 : 1,
          cursor: isGeneratingReplan ? 'not-allowed' : 'pointer'
        }}
        onClick={() => onOpenReplan(primaryDev?.goalId || (overdueTasks && overdueTasks[0]?.goal_id))}
      >
        <RefreshCw size={16} className={isGeneratingReplan ? 'animate-spin' : ''} />
        {isGeneratingReplan ? 'AI is analyzing replan (~1-2s)...' : 'Review AI Adaptive Replan'}
        {!isGeneratingReplan && <ArrowRight size={16} />}
      </button>
    </div>
  );
};
