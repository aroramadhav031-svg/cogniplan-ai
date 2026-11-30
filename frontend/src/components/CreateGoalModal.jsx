import React, { useState } from 'react';
import { X, Sparkles, Target, Calendar, Clock, AlertCircle } from 'lucide-react';

export const CreateGoalModal = ({ isOpen, onClose, onCreateGoal, isSubmitting }) => {
  const today = new Date().toLocaleDateString('en-CA');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    return d.toLocaleDateString('en-CA');
  });
  const [priority, setPriority] = useState('high');
  const [hoursPerWeek, setHoursPerWeek] = useState(12);
  const [validationAlert, setValidationAlert] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (!isOpen) return null;

  const handleSubmit = (e, triggerAI = true) => {
    e.preventDefault();
    const errors = {};
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();

    if (!cleanTitle || cleanTitle.length < 5) {
      errors.title = 'Goal Title must be at least 5 meaningful characters.';
    }
    if (!cleanDesc || cleanDesc.length < 15) {
      errors.description = 'Description must be at least 15 characters (mention key topics, milestones, or outcomes).';
    }
    if (!targetDate) {
      errors.targetDate = 'Please select a target completion date.';
    } else if (targetDate < today) {
      errors.targetDate = 'Target completion date cannot be in the past.';
    }
    if (!priority) {
      errors.priority = 'Please select a priority level.';
    }
    if (!hoursPerWeek || Number(hoursPerWeek) < 2) {
      errors.hoursPerWeek = 'Please allocate at least 2 hours per week.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setValidationAlert('Please fill all required fields with ideal information so the AI Planner can generate an accurate roadmap.');
      return;
    }

    setFieldErrors({});
    setValidationAlert('');

    onCreateGoal({
      title: cleanTitle,
      description: cleanDesc,
      target_date: targetDate,
      priority,
      available_hours_per_week: Number(hoursPerWeek),
      triggerAI
    });
  };

  return (
    <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              padding: 8,
              borderRadius: 10,
              background: 'rgba(99, 102, 241, 0.2)',
              color: '#818cf8'
            }}>
              <Target size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Create New Goal</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Define your objective and execution constraints
              </p>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose} style={{ padding: '6px 8px' }}>
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={e => handleSubmit(e, true)} noValidate>
          {validationAlert && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.45)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 14px',
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              color: '#fca5a5',
              fontSize: '0.8rem'
            }}>
              <AlertCircle size={18} style={{ flexShrink: 0, color: '#f87171' }} />
              <span>{validationAlert}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Goal Title *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g., Complete 12-Week Full Stack Development Roadmap"
              value={title}
              onChange={e => {
                const val = e.target.value;
                setTitle(val);
                if (fieldErrors.title || validationAlert) {
                  const nextErrors = { ...fieldErrors };
                  if (val.trim().length >= 5) {
                    delete nextErrors.title;
                  } else if (fieldErrors.title) {
                    nextErrors.title = `Goal Title must be at least 5 characters (${val.trim().length}/5).`;
                  }
                  setFieldErrors(nextErrors);
                  if (Object.keys(nextErrors).length === 0) setValidationAlert('');
                }
              }}
              style={fieldErrors.title ? { borderColor: '#f87171' } : undefined}
            />
            {fieldErrors.title && (
              <p style={{ fontSize: '0.75rem', color: '#f87171', marginTop: 4 }}>{fieldErrors.title}</p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Description / Scope Details *</label>
            <textarea
              className="form-control"
              placeholder="Specify milestones, syllabus topics, or key deliverables (min 15 characters)..."
              value={description}
              onChange={e => {
                const val = e.target.value;
                setDescription(val);
                if (fieldErrors.description || validationAlert) {
                  const nextErrors = { ...fieldErrors };
                  if (val.trim().length >= 15) {
                    delete nextErrors.description;
                  } else if (fieldErrors.description) {
                    nextErrors.description = `Description must be at least 15 characters (${val.trim().length}/15).`;
                  }
                  setFieldErrors(nextErrors);
                  if (Object.keys(nextErrors).length === 0) setValidationAlert('');
                }
              }}
              rows={3}
              style={fieldErrors.description ? { borderColor: '#f87171' } : undefined}
            />
            {fieldErrors.description && (
              <p style={{ fontSize: '0.75rem', color: '#f87171', marginTop: 4 }}>{fieldErrors.description}</p>
            )}
          </div>

          <div className="responsive-2col">
            <div className="form-group">
              <label className="form-label">
                <Calendar size={14} style={{ display: 'inline', marginRight: 4 }} />
                Target Completion Date *
              </label>
              <input
                type="date"
                className="form-control"
                min={today}
                value={targetDate}
                onChange={e => {
                  const val = e.target.value;
                  setTargetDate(val);
                  if (fieldErrors.targetDate || validationAlert) {
                    const nextErrors = { ...fieldErrors };
                    if (val && val >= today) {
                      delete nextErrors.targetDate;
                    } else if (fieldErrors.targetDate) {
                      nextErrors.targetDate = !val
                        ? 'Please select a target completion date.'
                        : 'Target completion date cannot be in the past.';
                    }
                    setFieldErrors(nextErrors);
                    if (Object.keys(nextErrors).length === 0) setValidationAlert('');
                  }
                }}
                style={fieldErrors.targetDate ? { borderColor: '#f87171' } : undefined}
              />
              {fieldErrors.targetDate && (
                <p style={{ fontSize: '0.75rem', color: '#f87171', marginTop: 4 }}>{fieldErrors.targetDate}</p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Priority Level *</label>
              <select
                className="form-control"
                value={priority}
                onChange={e => setPriority(e.target.value)}
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="critical">Critical / Urgent</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <Clock size={14} style={{ display: 'inline', marginRight: 4 }} />
              Available Time: <strong>{hoursPerWeek} Hours / Week</strong>
            </label>
            <input
              type="range"
              min={2}
              max={40}
              step={1}
              value={hoursPerWeek}
              onChange={e => setHoursPerWeek(e.target.value)}
              style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.725rem', color: 'var(--text-muted)' }}>
              <span>Casual (2-5h)</span>
              <span>Balanced (10-15h)</span>
              <span>Intensive (25-40h)</span>
            </div>
          </div>

          <div style={{
            background: 'rgba(99, 102, 241, 0.08)',
            border: '1px solid rgba(99, 102, 241, 0.2)',
            borderRadius: 'var(--radius-md)',
            padding: 12,
            marginBottom: 20,
            display: 'flex',
            gap: 10,
            alignItems: 'center'
          }}>
            <Sparkles size={18} color="#818cf8" style={{ flexShrink: 0 }} />
            <p style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>
              The <strong>AI Planner</strong> will decompose this goal into structured milestones, estimated tasks, and realistic weekly schedule proposals.
            </p>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              <Sparkles size={16} />
              {isSubmitting ? 'AI is generating plan (~1-2s)...' : 'Generate AI Plan & Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
