import React, { useState } from 'react';
import { X, Check, Trash2, Plus, Sparkles, Clock, Calendar, Flag, ShieldCheck } from 'lucide-react';

export const AIProposalModal = ({
  isOpen,
  onClose,
  proposalData,
  onApprove,
  onReject,
  isProcessing
}) => {
  const [proposal, setProposal] = useState(null);

  // Sync state cleanly when proposalData changes without breaking hook order
  React.useEffect(() => {
    if (proposalData && proposalData.proposal) {
      setProposal(JSON.parse(JSON.stringify(proposalData.proposal)));
    }
  }, [proposalData]);

  if (!isOpen || !proposalData || !proposal) return null;

  // Update task field
  const handleTaskChange = (mIndex, tIndex, field, value) => {
    const updated = { ...proposal };
    updated.milestones[mIndex].tasks[tIndex][field] = value;
    setProposal(updated);
  };

  // Remove task
  const handleRemoveTask = (mIndex, tIndex) => {
    const updated = { ...proposal };
    updated.milestones[mIndex].tasks.splice(tIndex, 1);
    setProposal(updated);
  };

  // Add task to milestone
  const handleAddTask = (mIndex) => {
    const updated = { ...proposal };
    updated.milestones[mIndex].tasks.push({
      title: 'New executable task',
      description: 'Custom activity defined during plan review',
      estimated_minutes: 60,
      priority: 'medium',
      due_date: new Date().toISOString().split('T')[0]
    });
    setProposal(updated);
  };

  const totalTasks = proposal.milestones.reduce((acc, m) => acc + m.tasks.length, 0);
  const totalMinutes = proposal.milestones.reduce(
    (acc, m) => acc + m.tasks.reduce((tAcc, t) => tAcc + (Number(t.estimated_minutes) || 60), 0),
    0
  );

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
                background: 'var(--accent-gradient)',
                color: '#fff'
              }}>
                <Sparkles size={18} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                AI Plan Proposal Review
              </h3>
              <span className="badge badge-warning">
                <ShieldCheck size={12} />
                Human Review Required
              </span>
              {proposal.provider && (
                <span className="badge" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.3)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  ⚡ {proposal.provider} {proposal.generation_time_seconds ? `(${proposal.generation_time_seconds}s)` : ''}
                </span>
              )}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              {proposal.goal_summary}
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

        {/* Plan stats bar */}
        <div style={{
          display: 'flex',
          gap: 16,
          background: 'rgba(255, 255, 255, 0.03)',
          padding: '10px 16px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          marginBottom: 20,
          flexWrap: 'wrap'
        }}>
          <div style={{ fontSize: '0.8rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Milestones: </span>
            <strong>{proposal.milestones.length}</strong>
          </div>
          <div style={{ fontSize: '0.8rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Total Tasks: </span>
            <strong>{totalTasks}</strong>
          </div>
          <div style={{ fontSize: '0.8rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Estimated Effort: </span>
            <strong>{Math.round(totalMinutes / 60)} hrs</strong> ({totalMinutes} mins)
          </div>
          <div style={{ fontSize: '0.75rem', color: '#818cf8', marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
            💡 You can edit task titles, adjust estimates, or add/delete items before approving.
          </div>
        </div>

        {/* Milestones & Tasks list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 24 }}>
          {proposal.milestones.map((milestone, mIndex) => (
            <div
              key={mIndex}
              style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: 16
              }}
            >
              {/* Milestone title & target */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                flexWrap: 'wrap',
                gap: 8
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: 'rgba(99, 102, 241, 0.2)',
                    color: '#818cf8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 700
                  }}>
                    {mIndex + 1}
                  </span>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{milestone.title}</h4>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <Calendar size={13} />
                  Target: {milestone.target_date || 'Flexible'}
                </div>
              </div>

              <p style={{ fontSize: '0.775rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                {milestone.description}
              </p>

              {/* Tasks list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {milestone.tasks.map((task, tIndex) => (
                  <div
                    key={tIndex}
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: 'var(--radius-sm)',
                      padding: 10,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap'
                    }}
                  >
                    {/* Task Title */}
                    <input
                      type="text"
                      className="form-control"
                      style={{ flex: '1 1 240px', padding: '6px 10px', fontSize: '0.825rem' }}
                      value={task.title}
                      onChange={e => handleTaskChange(mIndex, tIndex, 'title', e.target.value)}
                    />

                    {/* Estimated minutes */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: 110 }}>
                      <Clock size={13} color="var(--text-muted)" />
                      <input
                        type="number"
                        step={15}
                        min={15}
                        className="form-control"
                        style={{ padding: '6px 8px', fontSize: '0.8rem', textAlign: 'right' }}
                        value={task.estimated_minutes}
                        onChange={e => handleTaskChange(mIndex, tIndex, 'estimated_minutes', Number(e.target.value))}
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>m</span>
                    </div>

                    {/* Priority */}
                    <select
                      className="form-control"
                      style={{ width: 95, padding: '6px 8px', fontSize: '0.775rem' }}
                      value={task.priority}
                      onChange={e => handleTaskChange(mIndex, tIndex, 'priority', e.target.value)}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Med</option>
                      <option value="high">High</option>
                    </select>

                    {/* Due Date */}
                    <input
                      type="date"
                      className="form-control"
                      style={{ width: 130, padding: '6px 8px', fontSize: '0.775rem' }}
                      value={task.due_date || ''}
                      onChange={e => handleTaskChange(mIndex, tIndex, 'due_date', e.target.value)}
                    />

                    {/* Delete action */}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '6px 8px', color: '#f87171' }}
                      onClick={() => handleRemoveTask(mIndex, tIndex)}
                      title="Remove task"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}

                {/* Add task button */}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ alignSelf: 'flex-start', marginTop: 4, fontSize: '0.75rem' }}
                  onClick={() => handleAddTask(mIndex)}
                >
                  <Plus size={13} />
                  Add Task to {milestone.title.split(':')[0]}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Actions Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid var(--border-color)',
          paddingTop: 16,
          flexWrap: 'wrap',
          gap: 12
        }}>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onReject(proposalData.proposal_id)}
            disabled={isProcessing}
          >
            Reject Proposal
          </button>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isProcessing}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onApprove(proposalData.proposal_id, proposal)}
              disabled={isProcessing}
            >
              <Check size={16} />
              {isProcessing ? 'Persisting Plan...' : 'Approve Plan & Persist Tasks'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
