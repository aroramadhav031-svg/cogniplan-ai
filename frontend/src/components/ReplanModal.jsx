import React, { useState } from 'react';
import { X, RefreshCw, CheckCircle2, ArrowRight, Split, Calendar, Clock, AlertTriangle } from 'lucide-react';

export const ReplanModal = ({ isOpen, onClose, replanData, onApplyReplan, isApplying }) => {
  const proposal = replanData?.replanProposal;
  const proposalId = replanData?.proposal_id;

  const [adjustments, setAdjustments] = useState([]);

  React.useEffect(() => {
    if (replanData?.replanProposal?.suggested_adjustments) {
      setAdjustments(replanData.replanProposal.suggested_adjustments.map(adj => ({
        ...adj,
        splitApproved: adj.splitSuggested || false
      })));
    }
  }, [replanData]);

  if (!isOpen || !replanData || !proposal) return null;

  const toggleSplitApproved = (index) => {
    const updated = [...adjustments];
    updated[index].splitApproved = !updated[index].splitApproved;
    setAdjustments(updated);
  };

  const handleDateChange = (index, newDate) => {
    const updated = [...adjustments];
    updated[index].newDueDate = newDate;
    setAdjustments(updated);
  };

  const handleApply = () => {
    onApplyReplan(proposalId, adjustments);
  };

  return (
    <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content modal-large" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: 16,
          marginBottom: 16
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                padding: 6,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #ef4444 0%, #f59e0b 100%)',
                color: '#fff'
              }}>
                <RefreshCw size={18} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                AI Adaptive Replanning Proposal
              </h3>
              <span className="badge badge-warning">
                Dynamic Rebalance
              </span>
              {proposal.provider && (
                <span className="badge" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.3)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  ⚡ {proposal.provider} {proposal.generation_time_seconds ? `(${proposal.generation_time_seconds}s)` : ''}
                </span>
              )}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Goal: <strong>{proposal.goal_title}</strong>
            </p>
            {proposal.fallback_reason && (
              <div style={{ fontSize: '0.75rem', color: '#f87171', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                ⚠️ Fallback Trigger: {proposal.fallback_reason}
              </div>
            )}
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose} style={{ padding: '6px 8px' }}>
            <X size={16} />
          </button>
        </div>

        {/* Deviation Analysis Box */}
        <div style={{
          background: 'rgba(239, 68, 68, 0.08)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          borderRadius: 'var(--radius-md)',
          padding: 14,
          marginBottom: 16
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#f87171', fontWeight: 700, fontSize: '0.85rem' }}>
            <AlertTriangle size={16} />
            Detected Progress Friction:
          </div>
          <p style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: 4 }}>
            {proposal.analysis?.deviation_summary}
          </p>
          {proposal.analysis?.root_cause && (
            <div style={{ fontSize: '0.775rem', color: '#fb923c', marginTop: 4 }}>
              <strong>Root Cause:</strong> {proposal.analysis.root_cause}
            </div>
          )}
          <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <span>Overdue Tasks: <strong style={{ color: '#f87171' }}>{proposal.analysis?.overdue_count}</strong></span>
            <span>Completed: <strong style={{ color: '#34d399' }}>{proposal.analysis?.completed_count}</strong></span>
            <span>Pending: <strong>{proposal.analysis?.pending_count}</strong></span>
          </div>
        </div>

        {/* AI Recommendation Message */}
        <div style={{
          background: 'rgba(99, 102, 241, 0.08)',
          border: '1px solid rgba(99, 102, 241, 0.2)',
          borderRadius: 'var(--radius-md)',
          padding: 12,
          marginBottom: 20,
          fontSize: '0.825rem',
          color: '#cbd5e1'
        }}>
          🤖 <strong>AI Strategy:</strong> {proposal.recommendation}
        </div>

        {/* Suggested Adjustments */}
        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 10 }}>
          Proposed Schedule Adjustments ({adjustments.length})
        </h4>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24, maxHeight: '320px', overflowY: 'auto' }}>
          {adjustments.map((adj, index) => (
            <div
              key={index}
              style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: 12
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{adj.title}</span>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    {adj.reason}
                  </div>
                </div>

                {/* Reschedule shift */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem' }}>
                  <span style={{ textDecoration: 'line-through', color: '#f87171', fontSize: '0.75rem' }}>
                    {adj.oldDueDate || 'No date'}
                  </span>
                  <ArrowRight size={14} color="var(--accent-primary)" />
                  <input
                    type="date"
                    className="form-control"
                    style={{ width: 130, padding: '4px 8px', fontSize: '0.775rem' }}
                    value={adj.newDueDate}
                    onChange={e => handleDateChange(index, e.target.value)}
                  />
                </div>
              </div>

              {/* Task Split Suggestion */}
              {adj.splitSuggested && adj.suggestedSubtasks && (
                <div style={{
                  marginTop: 10,
                  padding: 10,
                  background: 'rgba(255, 255, 255, 0.02)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px dashed rgba(255, 255, 255, 0.1)'
                }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.775rem', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={adj.splitApproved}
                      onChange={() => toggleSplitApproved(index)}
                      style={{ accentColor: 'var(--accent-primary)' }}
                    />
                    <Split size={14} color="#818cf8" />
                    Decompose large task into 2 focused sessions to reduce friction:
                  </label>
                  {adj.splitApproved && (
                    <div style={{ marginLeft: 22, marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {adj.suggestedSubtasks.map((sub, sIdx) => (
                        <div key={sIdx} style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          • {sub.title} ({sub.estimated_minutes}m)
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 12,
          borderTop: '1px solid var(--border-color)',
          paddingTop: 16
        }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isApplying}>
            Dismiss
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleApply}
            disabled={isApplying}
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)'
            }}
          >
            <CheckCircle2 size={16} />
            {isApplying ? 'Applying Replan...' : 'Approve & Apply AI Replan (+50 XP)'}
          </button>
        </div>
      </div>
    </div>
  );
};
