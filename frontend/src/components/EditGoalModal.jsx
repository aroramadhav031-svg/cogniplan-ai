import React, { useState, useEffect } from 'react';
import { X, Edit3, Calendar, Clock, Save, AlertCircle } from 'lucide-react';

export const EditGoalModal = ({ isOpen, onClose, goal, onUpdateGoal, isSaving }) => {
  const today = new Date().toLocaleDateString('en-CA');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [priority, setPriority] = useState('medium');
  const [hoursPerWeek, setHoursPerWeek] = useState(10);
  const [validationAlert, setValidationAlert] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (goal) {
      setTitle(goal.title || '');
      setDescription(goal.description || '');
      setTargetDate(goal.target_date || '');
      setPriority(goal.priority || 'medium');
      setHoursPerWeek(goal.available_hours_per_week || 10);
      setFieldErrors({});
      if (!goal.description || goal.description.trim().length < 15 || !goal.target_date) {
        setValidationAlert('Please complete all required fields with ideal information before generating an AI plan.');
      } else {
        setValidationAlert('');
      }
    }
  }, [goal, isOpen]);

  if (!isOpen || !goal) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = {};
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();

    if (!cleanTitle || cleanTitle.length < 5) {
      errors.title = 'Goal Title must be at least 5 characters.';
    }
    if (!cleanDesc || cleanDesc.length < 15) {
      errors.description = 'Description must be at least 15 characters (specify scope, syllabus, or deliverables).';
    }
    if (!targetDate) {
      errors.targetDate = 'Target completion date is required.';
    } else if (targetDate < today) {
      errors.targetDate = 'Target completion date cannot be in the past.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setValidationAlert('Please fill all required fields with ideal information. Empty fields cannot be saved.');
      return;
    }

    setFieldErrors({});
    setValidationAlert('');

    onUpdateGoal(goal.id, {
      title: cleanTitle,
      description: cleanDesc,
      target_date: targetDate,
      priority,
      available_hours_per_week: Number(hoursPerWeek)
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
              <Edit3 size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Edit Goal Scope</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Update description, deadline, or weekly hours before generating AI plan
              </p>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose} style={{ padding: '6px 8px' }}>
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate>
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
                  if (Object.keys(nextErrors).length === 0 && description.trim().length >= 15 && targetDate >= today) {
                    setValidationAlert('');
                  }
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
              placeholder="Refine your scope, focus topics, or deliverables (min 15 characters)..."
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
                  if (Object.keys(nextErrors).length === 0 && title.trim().length >= 5 && targetDate >= today) {
                    setValidationAlert('');
                  }
                }
              }}
              rows={4}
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
                        ? 'Target completion date is required.'
                        : 'Target completion date cannot be in the past.';
                    }
                    setFieldErrors(nextErrors);
                    if (Object.keys(nextErrors).length === 0 && title.trim().length >= 5 && description.trim().length >= 15) {
                      setValidationAlert('');
                    }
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
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSaving}
            >
              <Save size={16} />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
