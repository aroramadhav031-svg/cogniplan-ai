import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Calendar, 
  Trash2, 
  Plus, 
  PlayCircle, 
  Flame, 
  LayoutGrid, 
  List, 
  GripVertical,
  Timer
} from 'lucide-react';
import { FocusTimerModal } from './FocusTimerModal';

export const TaskBoard = ({
  tasks,
  goals,
  selectedGoalId,
  onSelectGoal,
  onUpdateTaskStatus,
  onSimulateOverdue,
  onDeleteTask,
  onCreateTask,
  onLogTaskProgress
}) => {
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'list'
  const [statusFilter, setStatusFilter] = useState('all');
  const [showNewTaskForm, setShowNewTaskForm] = useState(false);
  const [newTaskGoalId, setNewTaskGoalId] = useState(selectedGoalId || '');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskMinutes, setNewTaskMinutes] = useState(60);
  const [newTaskPriority, setNewTaskPriority] = useState('medium');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  // Focus Timer Modal state
  const [activeTimerTask, setActiveTimerTask] = useState(null);

  // Drag and Drop state
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const today = new Date().toISOString().split('T')[0];

  // Filtering
  const filteredTasks = tasks.filter(t => {
    if (selectedGoalId && t.goal_id !== Number(selectedGoalId)) return false;

    const isOverdue = t.status !== 'completed' && t.due_date && t.due_date < today;

    if (viewMode === 'list') {
      if (statusFilter === 'pending') return t.status === 'pending' && !isOverdue;
      if (statusFilter === 'in_progress') return t.status === 'in_progress';
      if (statusFilter === 'completed') return t.status === 'completed';
      if (statusFilter === 'overdue') return isOverdue;
    }
    return true;
  });

  // Kanban Column Buckets
  const pendingTasks = filteredTasks.filter(t => t.status === 'pending');
  const inProgressTasks = filteredTasks.filter(t => t.status === 'in_progress');
  const completedTasks = filteredTasks.filter(t => t.status === 'completed');

  const handleCreateNewTask = (e) => {
    e.preventDefault();
    const targetGoalId = selectedGoalId ? Number(selectedGoalId) : Number(newTaskGoalId);
    if (!newTaskTitle.trim() || !targetGoalId) return;

    onCreateTask({
      goal_id: targetGoalId,
      title: newTaskTitle,
      estimated_minutes: Number(newTaskMinutes),
      priority: newTaskPriority,
      due_date: newTaskDueDate || today
    });

    setNewTaskTitle('');
    setShowNewTaskForm(false);
  };

  const handleStatusChangeSafe = async (taskId, newStatus, actualMinutes = null) => {
    if (updatingTaskId === taskId) return;
    setUpdatingTaskId(taskId);
    try {
      await onUpdateTaskStatus(taskId, newStatus, actualMinutes);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e, taskId) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, columnStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnStatus) {
      setDragOverColumn(columnStatus);
    }
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    const taskId = Number(e.dataTransfer.getData('text/plain') || draggedTaskId);
    setDraggedTaskId(null);

    if (!taskId) return;
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === targetStatus) return;

    await handleStatusChangeSafe(taskId, targetStatus);
  };

  const handleCompleteTimerSession = async (taskId, actualMinutes, markCompleted) => {
    if (markCompleted) {
      await handleStatusChangeSafe(taskId, 'completed', actualMinutes);
    } else {
      if (onLogTaskProgress) {
        await onLogTaskProgress(taskId, actualMinutes);
      }
    }
  };

  const renderTaskCard = (task, isKanban = false) => {
    const isCompleted = task.status === 'completed';
    const isInProgress = task.status === 'in_progress';
    const isOverdue = !isCompleted && task.due_date && task.due_date < today;
    const isUpdating = updatingTaskId === task.id;

    return (
      <div
        key={task.id}
        draggable
        onDragStart={e => handleDragStart(e, task.id)}
        style={{
          background: isCompleted
            ? 'rgba(255, 255, 255, 0.02)'
            : isInProgress
              ? 'rgba(6, 182, 212, 0.08)'
              : 'rgba(15, 23, 42, 0.7)',
          border: isOverdue
            ? '1px solid rgba(239, 68, 68, 0.45)'
            : isInProgress
              ? '1px solid rgba(6, 182, 212, 0.45)'
              : '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: isKanban ? '12px 14px' : '12px 16px',
          display: 'flex',
          flexDirection: isKanban ? 'column' : 'row',
          alignItems: isKanban ? 'stretch' : 'center',
          justifyContent: 'space-between',
          gap: 12,
          boxShadow: isInProgress ? '0 0 16px rgba(6, 182, 212, 0.2)' : 'none',
          cursor: 'grab',
          transition: 'all 0.2s ease',
          opacity: isUpdating ? 0.5 : 1
        }}
      >
        {/* Top/Left: Drag handle + checkbox + Title */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ cursor: 'grab', color: 'var(--text-muted)', paddingTop: 2 }} title="Drag to change column">
            <GripVertical size={14} />
          </div>

          <button
            style={{
              background: 'transparent',
              border: 'none',
              cursor: isUpdating ? 'not-allowed' : 'pointer',
              color: isCompleted ? '#34d399' : isInProgress ? '#06b6d4' : 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              padding: 0,
              paddingTop: 1
            }}
            disabled={isUpdating}
            onClick={() => handleStatusChangeSafe(task.id, isCompleted ? 'pending' : 'completed')}
            title={isCompleted ? 'Mark Pending' : 'Mark Completed (+20 XP)'}
          >
            {isCompleted ? <CheckCircle2 size={20} /> : <Circle size={20} />}
          </button>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{
                fontSize: '0.875rem',
                fontWeight: 600,
                textDecoration: isCompleted ? 'line-through' : 'none',
                color: isCompleted ? 'var(--text-muted)' : 'var(--text-primary)',
                wordBreak: 'break-word'
              }}>
                {task.title}
              </span>

              {task.milestone_title && (
                <span className="badge badge-primary" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                  {task.milestone_title.split(':')[0]}
                </span>
              )}

              {isInProgress && (
                <span className="badge" style={{ fontSize: '0.65rem', padding: '2px 6px', background: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee', border: '1px solid rgba(6, 182, 212, 0.35)' }}>
                  IN PROGRESS
                </span>
              )}

              {isOverdue && (
                <span className="badge badge-danger" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                  OVERDUE
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: 6, flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <Clock size={11} /> {task.estimated_minutes}m
              </span>
              {task.due_date && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 3, color: isOverdue ? '#f87171' : 'inherit' }}>
                  <Calendar size={11} /> {task.due_date}
                </span>
              )}
              {!selectedGoalId && <span>• {task.goal_title}</span>}
            </div>
          </div>
        </div>

        {/* Bottom/Right: Action Buttons */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          justifyContent: isKanban ? 'flex-end' : 'flex-start',
          borderTop: isKanban ? '1px solid rgba(255, 255, 255, 0.05)' : 'none',
          paddingTop: isKanban ? 8 : 0,
          marginTop: isKanban ? 4 : 0
        }}>
          {/* Pomodoro Focus Timer Launch Button */}
          {!isCompleted && (
            <button
              className="btn btn-secondary btn-sm"
              style={{
                padding: '4px 8px',
                fontSize: '0.725rem',
                color: isInProgress ? '#fbbf24' : 'var(--text-secondary)',
                borderColor: isInProgress ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-color)'
              }}
              onClick={() => setActiveTimerTask(task)}
              title="Launch Pomodoro Focus Session Timer"
            >
              <Timer size={13} color="#f59e0b" />
              Focus
            </button>
          )}

          {!isCompleted && !isInProgress && (
            <button
              className="btn btn-secondary btn-sm"
              style={{ padding: '4px 8px', fontSize: '0.725rem' }}
              onClick={() => handleStatusChangeSafe(task.id, 'in_progress')}
              title="Set In Progress"
            >
              <PlayCircle size={13} />
              Start
            </button>
          )}

          {!isCompleted && !isOverdue && (
            <button
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.675rem', padding: '4px 6px', color: '#f59e0b', borderColor: 'rgba(245,158,11,0.25)' }}
              onClick={() => onSimulateOverdue(task.id)}
              title="Demo: Set due date in past to trigger AI deviation detector"
            >
              Simulate
            </button>
          )}

          <button
            className="btn btn-secondary btn-sm"
            style={{ padding: '4px 6px', color: '#f87171' }}
            onClick={() => onDeleteTask(task.id)}
            title="Delete task"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="glass-panel" style={{ padding: 24 }}>
      {/* Controls Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16,
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: 16,
        marginBottom: 20
      }}>
        {/* Left: View Mode Toggle & Status Filter */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* View Mode Switcher */}
          <div style={{
            display: 'flex',
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: 2
          }}>
            <button
              className={`btn btn-sm ${viewMode === 'kanban' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('kanban')}
              style={{ padding: '5px 10px', fontSize: '0.75rem', border: 'none' }}
              title="Kanban 3-Column Drag & Drop View"
            >
              <LayoutGrid size={13} />
              Kanban
            </button>
            <button
              className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('list')}
              style={{ padding: '5px 10px', fontSize: '0.75rem', border: 'none' }}
              title="Classic Filterable List View"
            >
              <List size={13} />
              List
            </button>
          </div>

          {/* List View Filter Pills (only in list mode) */}
          {viewMode === 'list' && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: `All (${filteredTasks.length})` },
                { id: 'pending', label: 'Pending' },
                { id: 'in_progress', label: 'In Progress' },
                { id: 'completed', label: 'Completed' },
                { id: 'overdue', label: 'Overdue' }
              ].map(f => (
                <button
                  key={f.id}
                  className={`btn btn-sm ${statusFilter === f.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStatusFilter(f.id)}
                  style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Goal selector & Add Task */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="form-control"
            style={{ width: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}
            value={selectedGoalId || ''}
            onChange={e => onSelectGoal(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">All Goals</option>
            {goals.map(g => (
              <option key={g.id} value={g.id}>
                {g.title.slice(0, 30)}...
              </option>
            ))}
          </select>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setNewTaskGoalId(selectedGoalId || (goals.length > 0 ? goals[0].id : ''));
              setShowNewTaskForm(!showNewTaskForm);
            }}
          >
            <Plus size={14} />
            {showNewTaskForm ? 'Cancel' : 'Add Task'}
          </button>
        </div>
      </div>

      {/* New Task Inline Form */}
      {showNewTaskForm && (
        <form
          onSubmit={handleCreateNewTask}
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: 14,
            marginBottom: 20,
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            alignItems: 'center'
          }}
        >
          {!selectedGoalId && (
            <select
              className="form-control"
              style={{ width: 180, padding: '8px 10px' }}
              value={newTaskGoalId}
              onChange={e => setNewTaskGoalId(e.target.value)}
              required
            >
              <option value="">Select Goal...</option>
              {goals.map(g => (
                <option key={g.id} value={g.id}>
                  {g.title.slice(0, 25)}...
                </option>
              ))}
            </select>
          )}

          <input
            type="text"
            className="form-control"
            placeholder="Task title..."
            style={{ flex: '1 1 220px', padding: '8px 12px' }}
            value={newTaskTitle}
            onChange={e => setNewTaskTitle(e.target.value)}
            required
          />
          <input
            type="number"
            step={15}
            className="form-control"
            style={{ width: 90, padding: '8px 10px' }}
            placeholder="Mins"
            value={newTaskMinutes}
            onChange={e => setNewTaskMinutes(e.target.value)}
          />
          <select
            className="form-control"
            style={{ width: 100, padding: '8px 10px' }}
            value={newTaskPriority}
            onChange={e => setNewTaskPriority(e.target.value)}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <input
            type="date"
            className="form-control"
            style={{ width: 140, padding: '8px 10px' }}
            value={newTaskDueDate}
            onChange={e => setNewTaskDueDate(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Save Task
          </button>
        </form>
      )}

      {/* VIEW MODE 1: KANBAN COLUMNS (DRAG & DROP) */}
      {viewMode === 'kanban' ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: 18,
          alignItems: 'start'
        }}>
          {/* Column 1: Pending */}
          <div
            onDragOver={e => handleDragOver(e, 'pending')}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, 'pending')}
            style={{
              background: dragOverColumn === 'pending' ? 'rgba(99, 102, 241, 0.12)' : 'rgba(255, 255, 255, 0.02)',
              border: dragOverColumn === 'pending' ? '2px dashed var(--accent-primary)' : '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: 16,
              minHeight: 380,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transition: 'background 0.2s ease, border-color 0.2s ease'
            }}
          >
            {/* Column Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#94a3b8' }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>To-Do / Pending</h4>
              </div>
              <span className="badge badge-secondary" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                {pendingTasks.length}
              </span>
            </div>

            {/* Task Cards in Pending */}
            {pendingTasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.8rem', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: 'var(--radius-md)' }}>
                Drop tasks here
              </div>
            ) : (
              pendingTasks.map(task => renderTaskCard(task, true))
            )}
          </div>

          {/* Column 2: In Progress */}
          <div
            onDragOver={e => handleDragOver(e, 'in_progress')}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, 'in_progress')}
            style={{
              background: dragOverColumn === 'in_progress' ? 'rgba(6, 182, 212, 0.15)' : 'rgba(6, 182, 212, 0.03)',
              border: dragOverColumn === 'in_progress' ? '2px dashed #06b6d4' : '1px solid rgba(6, 182, 212, 0.25)',
              borderRadius: 'var(--radius-lg)',
              padding: 16,
              minHeight: 380,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transition: 'background 0.2s ease, border-color 0.2s ease'
            }}
          >
            {/* Column Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#06b6d4', boxShadow: '0 0 8px #06b6d4' }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#22d3ee' }}>In Progress / Focus</h4>
              </div>
              <span className="badge" style={{ fontSize: '0.75rem', fontWeight: 700, background: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee' }}>
                {inProgressTasks.length}
              </span>
            </div>

            {/* Task Cards in In Progress */}
            {inProgressTasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.8rem', border: '1px dashed rgba(6,182,212,0.15)', borderRadius: 'var(--radius-md)' }}>
                Drag active task here or click 'Start'
              </div>
            ) : (
              inProgressTasks.map(task => renderTaskCard(task, true))
            )}
          </div>

          {/* Column 3: Completed */}
          <div
            onDragOver={e => handleDragOver(e, 'completed')}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, 'completed')}
            style={{
              background: dragOverColumn === 'completed' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.03)',
              border: dragOverColumn === 'completed' ? '2px dashed #10b981' : '1px solid rgba(16, 185, 129, 0.25)',
              borderRadius: 'var(--radius-lg)',
              padding: 16,
              minHeight: 380,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transition: 'background 0.2s ease, border-color 0.2s ease'
            }}
          >
            {/* Column Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#34d399' }}>Completed (+20 XP)</h4>
              </div>
              <span className="badge badge-success" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                {completedTasks.length}
              </span>
            </div>

            {/* Task Cards in Completed */}
            {completedTasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.8rem', border: '1px dashed rgba(16,185,129,0.15)', borderRadius: 'var(--radius-md)' }}>
                Drop completed tasks here
              </div>
            ) : (
              completedTasks.slice(0, 15).map(task => renderTaskCard(task, true))
            )}
          </div>
        </div>
      ) : (
        /* VIEW MODE 2: CLASSIC FLAT LIST */
        filteredTasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>
            No tasks found matching filter criteria.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredTasks.map(task => renderTaskCard(task, false))}
          </div>
        )
      )}

      {/* Focus Timer Modal */}
      <FocusTimerModal
        isOpen={!!activeTimerTask}
        onClose={() => setActiveTimerTask(null)}
        task={activeTimerTask}
        onCompleteSession={handleCompleteTimerSession}
      />
    </div>
  );
};
