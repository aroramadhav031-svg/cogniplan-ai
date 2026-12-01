import React from 'react';
import { Target, Sparkles, Trash2, Calendar, Clock, Layers, ListTodo, ChevronRight, Edit3, Download } from 'lucide-react';

export const GoalList = ({
  goals,
  onGeneratePlan,
  onSelectGoal,
  onDeleteGoal,
  onEditGoal,
  onExportGoal,
  selectedGoalId,
  isGeneratingPlan
}) => {
  if (!goals || goals.length === 0) {
    return (
      <div className="glass-panel" style={{ padding: 40, textAlign: 'center' }}>
        <div style={{
          width: 60,
          height: 60,
          borderRadius: 20,
          background: 'rgba(99, 102, 241, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px',
          color: 'var(--accent-primary)'
        }}>
          <Target size={30} />
        </div>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 6 }}>
          No Goals Defined Yet
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: 420, margin: '0 auto 20px' }}>
          Get started by creating your first objective. The AI planning assistant will break it down into realistic milestones and tasks!
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 16 }}>
      {goals.map(goal => {
        const isSelected = selectedGoalId === goal.id;
        const hasTasks = goal.task_count > 0;

        return (
          <div
            key={goal.id}
            className="glass-panel"
            style={{
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-color)',
              boxShadow: isSelected ? '0 0 20px rgba(99, 102, 241, 0.3)' : 'var(--shadow-md)',
              position: 'relative'
            }}
          >
            <div>
              {/* Header tags */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span className={`badge ${
                  goal.priority === 'critical' || goal.priority === 'high' ? 'badge-danger' : 'badge-primary'
                }`}>
                  {goal.priority.toUpperCase()}
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {goal.overdue_task_count > 0 && (
                    <span className="badge badge-danger">
                      {goal.overdue_task_count} Overdue
                    </span>
                  )}
                  {onExportGoal && (
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px', color: '#34d399' }}
                      onClick={() => onExportGoal(goal.id)}
                      title="Export roadmap as Markdown (.md)"
                    >
                      <Download size={13} />
                    </button>
                  )}
                  {onEditGoal && (
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 6px', color: '#818cf8' }}
                      onClick={() => onEditGoal(goal)}
                      title="Edit goal description / constraints"
                    >
                      <Edit3 size={13} />
                    </button>
                  )}
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 6px', color: '#f87171' }}
                    onClick={() => onDeleteGoal(goal.id)}
                    title="Delete goal"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Title & Description */}
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 6, lineHeight: 1.3 }}>
                {goal.title}
              </h3>
              <p style={{
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
                marginBottom: 16,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>
                {goal.description || 'No description provided'}
              </p>

              {/* Progress Bar */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Progress</span>
                  <span style={{ fontWeight: 700 }}>{goal.progress_percent}%</span>
                </div>
                <div className="progress-bar-bg">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${goal.progress_percent}%` }}
                  />
                </div>
              </div>

              {/* Meta stats */}
              <div style={{
                display: 'flex',
                gap: 12,
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                marginBottom: 16,
                flexWrap: 'wrap'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Layers size={13} />
                  <span>{goal.milestone_count} Milestones</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ListTodo size={13} />
                  <span>{goal.completed_task_count}/{goal.task_count} Tasks</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={13} />
                  <span>{goal.available_hours_per_week}h/week</span>
                </div>
                {goal.target_date && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={13} />
                    <span>Due {goal.target_date}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
              {!hasTasks ? (
                <button
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => onGeneratePlan(goal.id)}
                  disabled={isGeneratingPlan}
                >
                  <Sparkles size={14} />
                  Generate AI Plan
                </button>
              ) : (
                <>
                  <button
                    className={`btn ${isSelected ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                    style={{ flex: 1 }}
                    onClick={() => onSelectGoal(isSelected ? null : goal.id)}
                  >
                    <ListTodo size={14} />
                    {isSelected ? 'Viewing Tasks' : 'Filter Tasks'}
                  </button>

                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onGeneratePlan(goal.id)}
                    title="Generate updated AI proposal"
                  >
                    <Sparkles size={14} color="#818cf8" />
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
