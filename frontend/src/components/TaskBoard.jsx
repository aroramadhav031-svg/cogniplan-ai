import React, { useState } from 'react';
import { api } from '../services/api';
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
  Timer,
  Lock,
  AlertTriangle,
  History,
  X
} from 'lucide-react';

export const TaskBoard = ({
  tasks,
  goals,
  selectedGoalId,
  onSelectGoal,
  onUpdateTaskStatus,
  onSimulateOverdue,
  onDeleteTask,
  onCreateTask,
  onOpenFocusTimer,
  onNotify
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

  // Drag and Drop state
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  // Irreversible completion caution modal & task time-log history modal
  const [pendingCompleteTask, setPendingCompleteTask] = useState(null);
  const [timeLogModal, setTimeLogModal] = useState(null);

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

  const handleViewTaskLogs = async (task) => {
    setTimeLogModal({ task, logs: [], loading: true, error: null });
    try {
      const data = await api.getTaskLogs(task.id);
      setTimeLogModal({ task: data.task || task, logs: data.logs || [], loading: false, error: null });
    } catch (err) {
      setTimeLogModal({ task, logs: [], loading: false, error: err.message });
    }
  };

  const handleConfirmComplete = async () => {
    if (!pendingCompleteTask) return;
    const taskToComplete = pendingCompleteTask;
    setPendingCompleteTask(null);
    await handleStatusChangeSafe(taskToComplete.id, 'completed');
  };

  // Drag and drop handlers
  const handleDragStart = (e, task) => {
    if (task.status === 'completed') {
      e.preventDefault();
      return;
    }
    setDraggedTaskId(task.id);
    e.dataTransfer.setData('text/plain', task.id);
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

    if (task.status === 'completed' && targetStatus !== 'completed') {
      if (onNotify) {
        onNotify('🔒 Completed tasks cannot be reverted back to Pending or In Progress.', 'error');
      }
      return;
    }

    if (targetStatus === 'completed') {
      setPendingCompleteTask(task);
      return;
    }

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
        draggable={!isCompleted}
        onDragStart={e => handleDragStart(e, task)}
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
          cursor: isCompleted ? 'default' : 'grab',
          transition: 'all 0.2s ease',
          opacity: isUpdating ? 0.5 : 1
        }}
      >
        {/* Top/Left: Drag handle + checkbox + Title */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <div
            style={{ cursor: isCompleted ? 'not-allowed' : 'grab', color: isCompleted ? '#34d399' : 'var(--text-muted)', paddingTop: 2 }}
            title={isCompleted ? 'Completed & locked (cannot drag back)' : 'Drag to change column'}
          >
            {isCompleted ? <Lock size={13} /> : <GripVertical size={14} />}
          </div>

          <button
            style={{
              background: 'transparent',
              border: 'none',
              cursor: isUpdating || isCompleted ? 'not-allowed' : 'pointer',
              color: isCompleted ? '#34d399' : isInProgress ? '#06b6d4' : 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              padding: 0,
              paddingTop: 1
            }}
            disabled={isUpdating || isCompleted}
            onClick={() => {
              if (!isCompleted) setPendingCompleteTask(task);
            }}
            title={isCompleted ? 'Completed & Locked (cannot be reverted)' : 'Mark Completed (+20 XP) — Permanent action'}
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

              {isCompleted && (
                <span className="badge badge-success" style={{ fontSize: '0.62rem', padding: '2px 6px' }}>
                  <Lock size={10} /> Locked
                </span>
              )}

              {isOverdue && (
                <span className="badge badge-danger" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                  OVERDUE
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <Clock size={11} /> {task.estimated_minutes}m est
              </span>
              {(Number(task.actual_minutes) > 0 || Number(task.log_count) > 0) && (
                <button
                  type="button"
                  onClick={() => handleViewTaskLogs(task)}
                  title="View focus session time logs from progress_logs"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '1px 7px',
                    borderRadius: 999,
                    background: 'rgba(129, 140, 248, 0.14)',
                    border: '1px solid rgba(129, 140, 248, 0.35)',
                    color: '#a5b4fc',
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <History size={10} />
                  {task.actual_minutes || 0}m logged ({task.log_count || 0})
                </button>
              )}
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
              onClick={() => onOpenFocusTimer && onOpenFocusTimer(task)}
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
          alignItems: 'stretch'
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
              height: 'clamp(380px, 65vh, 680px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transition: 'background 0.2s ease, border-color 0.2s ease'
            }}
          >
            {/* Column Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#94a3b8' }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>To-Do / Pending</h4>
              </div>
              <span className="badge badge-secondary" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                {pendingTasks.length}
              </span>
            </div>

            {/* Scrollable Task Cards in Pending */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 4 }}>
              {pendingTasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.8rem', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: 'var(--radius-md)' }}>
                  Drop tasks here
                </div>
              ) : (
                pendingTasks.map(task => renderTaskCard(task, true))
              )}
            </div>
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
              height: 'clamp(380px, 65vh, 680px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transition: 'background 0.2s ease, border-color 0.2s ease'
            }}
          >
            {/* Column Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#06b6d4', boxShadow: '0 0 8px #06b6d4' }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#22d3ee' }}>In Progress / Focus</h4>
              </div>
              <span className="badge" style={{ fontSize: '0.75rem', fontWeight: 700, background: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee' }}>
                {inProgressTasks.length}
              </span>
            </div>

            {/* Scrollable Task Cards in In Progress */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 4 }}>
              {inProgressTasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.8rem', border: '1px dashed rgba(6,182,212,0.15)', borderRadius: 'var(--radius-md)' }}>
                  Drag active task here or click 'Start'
                </div>
              ) : (
                inProgressTasks.map(task => renderTaskCard(task, true))
              )}
            </div>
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
              height: 'clamp(380px, 65vh, 680px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              transition: 'background 0.2s ease, border-color 0.2s ease'
            }}
          >
            {/* Column Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#34d399' }}>Completed (+20 XP)</h4>
              </div>
              <span className="badge badge-success" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                {completedTasks.length}
              </span>
            </div>

            {/* Scrollable Task Cards in Completed */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 4 }}>
              {completedTasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.8rem', border: '1px dashed rgba(16,185,129,0.15)', borderRadius: 'var(--radius-md)' }}>
                  Drop completed tasks here
                </div>
              ) : (
                completedTasks.map(task => renderTaskCard(task, true))
              )}
            </div>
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

      {/* Caution Confirmation Modal Before Marking Task Completed */}
      {pendingCompleteTask && (
        <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setPendingCompleteTask(null); }}>
          <div className="modal-content" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span className="badge badge-warning">
                <AlertTriangle size={13} />
                Irreversible Action
              </span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setPendingCompleteTask(null)}
                style={{ padding: '4px 8px' }}
              >
                <X size={15} />
              </button>
            </div>

            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 8 }}>
              Mark Task as Completed?
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 600, marginBottom: 14 }}>
              "{pendingCompleteTask.title}"
            </p>

            <div style={{
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              borderRadius: 'var(--radius-md)',
              padding: 12,
              fontSize: '0.82rem',
              color: '#fde68a',
              lineHeight: 1.5,
              marginBottom: 20
            }}>
              <strong>Caution:</strong> Once you move this task to <strong>Completed (+20 XP)</strong>, it gets{' '}
              <strong>permanently locked</strong> and <strong>cannot be reverted back</strong> to Pending or In Progress.
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setPendingCompleteTask(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-success btn-sm"
                onClick={handleConfirmComplete}
              >
                <CheckCircle2 size={15} />
                Confirm & Complete (+20 XP)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Time Logs Modal (Relational progress_logs table) */}
      {timeLogModal && (
        <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setTimeLogModal(null); }}>
          <div className="modal-content" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="badge badge-primary">
                <History size={13} />
                Task Time Logs (progress_logs)
              </span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setTimeLogModal(null)}
                style={{ padding: '4px 8px' }}
              >
                <X size={15} />
              </button>
            </div>

            <h3 style={{ fontSize: '1.08rem', fontWeight: 800, marginBottom: 4 }}>
              {timeLogModal.task.title}
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Total Logged: <strong>{timeLogModal.task.actual_minutes || 0}m</strong> • Estimated:{' '}
              <strong>{timeLogModal.task.estimated_minutes || 60}m</strong>
            </p>

            {timeLogModal.loading ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Loading session logs...
              </div>
            ) : timeLogModal.error ? (
              <div style={{ padding: 12, borderRadius: 8, background: 'rgba(239, 68, 68, 0.12)', color: '#f87171', fontSize: '0.82rem' }}>
                {timeLogModal.error}
              </div>
            ) : timeLogModal.logs.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No focus sessions logged yet for this task.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
                {timeLogModal.logs.map(log => (
                  <div
                    key={log.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {log.notes || 'Focus session logged'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Date: {String(log.log_date).slice(0, 10)}
                      </div>
                    </div>
                    <span className="badge badge-primary" style={{ fontSize: '0.75rem' }}>
                      {log.minutes_spent}m
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
