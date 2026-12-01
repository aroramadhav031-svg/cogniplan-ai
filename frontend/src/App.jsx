import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { api } from './services/api';

import { Navbar } from './components/Navbar';
import { KPICards } from './components/KPICards';
import { WeeklyVelocityChart } from './components/WeeklyVelocityChart';
import { DeviationBanner } from './components/DeviationBanner';
import { GoalList } from './components/GoalList';
import { TaskBoard } from './components/TaskBoard';
import { GamificationView } from './components/GamificationView';
import { CreateGoalModal } from './components/CreateGoalModal';
import { EditGoalModal } from './components/EditGoalModal';
import { AIProposalModal } from './components/AIProposalModal';
import { AIGenerationLoader } from './components/AIGenerationLoader';
import { ReplanModal } from './components/ReplanModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthScreen } from './components/AuthScreen';

import { LayoutDashboard, Target, ListTodo, Trophy, Sparkles } from 'lucide-react';

export function App() {
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [goals, setGoals] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [progressSummary, setProgressSummary] = useState(null);
  const [gamificationData, setGamificationData] = useState(null);
  const [selectedGoalId, setSelectedGoalId] = useState(null);

  // Modals
  const [isCreateGoalOpen, setIsCreateGoalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [isSavingGoalEdit, setIsSavingGoalEdit] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [proposalData, setProposalData] = useState(null);
  const [replanData, setReplanData] = useState(null);

  // Loading states
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [generatingGoalTitle, setGeneratingGoalTitle] = useState('');
  const [isGeneratingReplan, setIsGeneratingReplan] = useState(false);
  const [isSubmittingGoal, setIsSubmittingGoal] = useState(false);
  const [isProcessingProposal, setIsProcessingProposal] = useState(false);
  const [isApplyingReplan, setIsApplyingReplan] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Refresh all application state
  const loadDashboardData = async () => {
    if (!user) return;
    try {
      const [goalsRes, tasksRes, progRes, gamRes] = await Promise.all([
        api.getGoals(),
        api.getTasks(),
        api.getProgressSummary(),
        api.getGamification()
      ]);
      setGoals(goalsRes.goals || []);
      setTasks(tasksRes.tasks || []);
      setProgressSummary(progRes);
      setGamificationData(gamRes);
    } catch (err) {
      console.error('Failed to load data:', err);
    }
  };

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  if (authLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  // Goal Creation Handler
  const handleCreateGoal = async (goalInput) => {
    setIsSubmittingGoal(true);
    try {
      const res = await api.createGoal(goalInput);
      const createdGoal = res.goal;
      showToast(`Goal "${createdGoal.title}" created! +30 XP`);
      setIsCreateGoalOpen(false);

      if (goalInput.triggerAI) {
        setGeneratingGoalTitle(createdGoal.title);
        setIsGeneratingPlan(true);
        const planRes = await api.generatePlan(createdGoal.id);
        setProposalData(planRes);
      }

      await loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSubmittingGoal(false);
      setIsGeneratingPlan(false);
      setGeneratingGoalTitle('');
    }
  };

  // AI Plan Generation Trigger
  const handleGeneratePlan = async (goalId) => {
    const targetGoal = goals.find(g => g.id === goalId);
    if (targetGoal) {
      const hasValidTitle = targetGoal.title && targetGoal.title.trim().length >= 5;
      const hasValidDesc = targetGoal.description && targetGoal.description.trim().length >= 15;
      const hasValidDate = Boolean(targetGoal.target_date);

      if (!hasValidTitle || !hasValidDesc || !hasValidDate) {
        showToast('⚠️ Please fill all ideal goal details (Title, 15+ char Description, Target Date) before generating an AI plan!', 'error');
        setEditingGoal(targetGoal);
        return;
      }
    }

    setGeneratingGoalTitle(targetGoal ? targetGoal.title : '');
    setIsGeneratingPlan(true);
    try {
      const planRes = await api.generatePlan(goalId);
      setProposalData(planRes);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsGeneratingPlan(false);
      setGeneratingGoalTitle('');
    }
  };

  // Human-in-the-Loop Proposal Approval
  const handleApproveProposal = async (proposalId, editedProposal) => {
    setIsProcessingProposal(true);
    try {
      const res = await api.approveProposal(proposalId, editedProposal);
      showToast(`🎉 Plan approved! Created ${res.tasks_created} tasks. +40 XP`);
      setProposalData(null);
      await loadDashboardData();
      setActiveTab('tasks');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsProcessingProposal(false);
    }
  };

  // Proposal Rejection
  const handleRejectProposal = async (proposalId) => {
    setIsProcessingProposal(true);
    try {
      await api.rejectProposal(proposalId);
      showToast('AI Plan proposal dismissed', 'info');
      setProposalData(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsProcessingProposal(false);
    }
  };

  // Task Status Update (Optimistic UI + Backend Sync & Gamification)
  const handleUpdateTaskStatus = async (taskId, newStatus, actualMinutes = null) => {
    const previousTasks = tasks;
    // Optimistically move card immediately in UI (0ms latency)
    setTasks(prev => prev.map(t =>
      t.id === taskId
        ? { ...t, status: newStatus, ...(actualMinutes !== null && actualMinutes !== undefined ? { actual_minutes: actualMinutes } : {}) }
        : t
    ));

    if (newStatus === 'completed') {
      showToast('🎯 Task complete! +20 XP awarded');
    } else if (newStatus === 'in_progress') {
      showToast('🚀 Task marked In Progress!', 'info');
    } else {
      showToast('Task moved back to Pending', 'info');
    }

    try {
      const payload = { status: newStatus };
      if (actualMinutes !== null && actualMinutes !== undefined) {
        payload.actual_minutes = actualMinutes;
      }
      await api.updateTask(taskId, payload);
      await loadDashboardData();
    } catch (err) {
      // Rollback UI if server call fails
      setTasks(previousTasks);
      showToast(err.message, 'error');
    }
  };

  // Log Task Focus / Pomodoro Progress
  const handleLogTaskProgress = async (taskId, minutes) => {
    try {
      await api.updateTask(taskId, { actual_minutes: minutes });
      showToast(`Logged ${minutes}m focus session!`, 'info');
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Simulate Overdue (For Testing & College Demo)
  const handleSimulateOverdue = async (taskId) => {
    try {
      await api.updateTask(taskId, { due_date: '2026-01-01', status: 'pending' });
      showToast('⚠️ Task due date set to past. Deviation engine triggered!', 'info');
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Task CRUD
  const handleCreateTask = async (taskData) => {
    try {
      await api.createTask(taskData);
      showToast('Task added to schedule');
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.deleteTask(taskId);
      showToast('Task removed');
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteGoal = async (goalId) => {
    if (!window.confirm('Delete this goal and all associated milestones and tasks?')) return;
    try {
      await api.deleteGoal(goalId);
      if (selectedGoalId === goalId) setSelectedGoalId(null);
      showToast('Goal deleted');
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Export Goal Roadmap as clean Markdown (.md) checklist
  const handleExportGoal = async (goalId) => {
    try {
      const data = await api.getGoalById(goalId);
      const { goal, milestones = [], unassignedTasks = [] } = data;
      const lines = [
        `# 🎯 ${goal.title}`,
        '',
        `**Priority:** ${(goal.priority || 'medium').toUpperCase()} | **Target Date:** ${goal.target_date || 'N/A'} | **Weekly Budget:** ${goal.available_hours_per_week || 10} hrs/week`,
        '',
        `> ${goal.description || 'No description provided.'}`,
        ''
      ];

      if (milestones.length > 0) {
        milestones.forEach((m, idx) => {
          lines.push(`## Phase ${idx + 1}: ${m.title}`);
          if (m.target_date) lines.push(`*Target Date: ${m.target_date}*`);
          if (m.description) lines.push(`${m.description}`);
          lines.push('');
          (m.tasks || []).forEach(t => {
            const box = t.status === 'completed' ? '[x]' : '[ ]';
            lines.push(`- ${box} **${t.title}** _(${t.estimated_minutes || 60}m • ${t.priority || 'medium'} • Due: ${t.due_date || 'TBD'})_`);
            if (t.description) lines.push(`  - ${t.description}`);
          });
          lines.push('');
        });
      }

      if (unassignedTasks.length > 0) {
        lines.push('## Additional Tasks');
        unassignedTasks.forEach(t => {
          const box = t.status === 'completed' ? '[x]' : '[ ]';
          lines.push(`- ${box} **${t.title}** _(${t.estimated_minutes || 60}m • Due: ${t.due_date || 'TBD'})_`);
        });
        lines.push('');
      }

      const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (goal.title || 'roadmap').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      a.href = url;
      a.download = `${slug}-roadmap.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast('📥 Roadmap exported as Markdown (.md)!');
    } catch (err) {
      showToast('Export failed: ' + err.message, 'error');
    }
  };

  const handleUpdateGoal = async (goalId, updatedFields) => {
    setIsSavingGoalEdit(true);
    try {
      await api.updateGoal(goalId, updatedFields);
      showToast('Goal updated successfully!');
      setEditingGoal(null);
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSavingGoalEdit(false);
    }
  };

  // AI Replan Triggers
  const handleOpenReplan = async (goalId) => {
    const gId = goalId || (goals.length > 0 ? goals[0].id : null);
    if (!gId) return;

    setIsGeneratingReplan(true);
    try {
      const res = await api.generateReplan(gId);
      setReplanData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsGeneratingReplan(false);
    }
  };

  const handleApplyReplan = async (proposalId, adjustments) => {
    setIsApplyingReplan(true);
    try {
      const res = await api.applyReplan(proposalId, adjustments);
      showToast(`✅ Adaptive Replan applied! Rebalanced ${res.adjusted_count} tasks. +50 XP`);
      setReplanData(null);
      await loadDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsApplyingReplan(false);
    }
  };

  return (
    <div>
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          background: toast.type === 'error' ? 'var(--danger)' : 'var(--accent-gradient)',
          color: '#fff',
          padding: '12px 20px',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 9999,
          fontWeight: 600,
          fontSize: '0.85rem',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <Sparkles size={16} />
          {toast.message}
        </div>
      )}

      {/* Navbar */}
      <Navbar
        gamification={gamificationData}
        onOpenCreateGoal={() => setIsCreateGoalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenGamification={() => setActiveTab('gamification')}
        onGoDashboard={() => setActiveTab('dashboard')}
      />

      <main className="app-container" style={{ marginTop: 24 }}>
        {/* Navigation Tabs */}
        <div className="nav-tabs">
          <button
            className={`nav-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={16} />
            Dashboard
          </button>
          <button
            className={`nav-tab-btn ${activeTab === 'goals' ? 'active' : ''}`}
            onClick={() => setActiveTab('goals')}
          >
            <Target size={16} />
            Goals & Milestones ({goals.length})
          </button>
          <button
            className={`nav-tab-btn ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            <ListTodo size={16} />
            Task Board ({tasks.length})
          </button>
          <button
            className={`nav-tab-btn ${activeTab === 'gamification' ? 'active' : ''}`}
            onClick={() => setActiveTab('gamification')}
          >
            <Trophy size={16} />
            Gamification & Badges
          </button>
        </div>

        {/* Global Deviation Alert Banner */}
        <DeviationBanner
          deviations={progressSummary?.deviations}
          overdueTasks={progressSummary?.overdueTasks}
          onOpenReplan={handleOpenReplan}
          isGeneratingReplan={isGeneratingReplan}
        />

        {/* Tab 1: Dashboard */}
        {activeTab === 'dashboard' && (
          <div>
            <KPICards
              summary={progressSummary?.summary}
              gamification={gamificationData}
            />

            <WeeklyVelocityChart weeklyVelocity={progressSummary?.weeklyVelocity} />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', gap: 24, marginTop: 12 }}>
              {/* Active Goals Section */}
              <div className="glass-panel" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Priority Goals</h3>
                  <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab('goals')}>
                    View All
                  </button>
                </div>
                <GoalList
                  goals={goals.slice(0, 3)}
                  onGeneratePlan={handleGeneratePlan}
                  onSelectGoal={(id) => { setSelectedGoalId(id); setActiveTab('tasks'); }}
                  onDeleteGoal={handleDeleteGoal}
                  onEditGoal={(g) => setEditingGoal(g)}
                  onExportGoal={handleExportGoal}
                  selectedGoalId={selectedGoalId}
                  isGeneratingPlan={isGeneratingPlan}
                />
              </div>

              {/* Today's Tasks Section */}
              <div className="glass-panel" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Active Tasks</h3>
                  <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedGoalId(null); setActiveTab('tasks'); }}>
                    Open Board
                  </button>
                </div>
                <TaskBoard
                  tasks={tasks.filter(t => !selectedGoalId || t.goal_id === Number(selectedGoalId)).slice(0, 6)}
                  goals={goals}
                  selectedGoalId={selectedGoalId}
                  onSelectGoal={setSelectedGoalId}
                  onUpdateTaskStatus={handleUpdateTaskStatus}
                  onSimulateOverdue={handleSimulateOverdue}
                  onDeleteTask={handleDeleteTask}
                  onCreateTask={handleCreateTask}
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Goals */}
        {activeTab === 'goals' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Your Strategic Goals</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Manage high-level objectives and AI-decomposed milestones
                </p>
              </div>
              <button className="btn btn-primary" onClick={() => setIsCreateGoalOpen(true)}>
                + Create New Goal
              </button>
            </div>

            <GoalList
              goals={goals}
              onGeneratePlan={handleGeneratePlan}
              onSelectGoal={(id) => { setSelectedGoalId(id); setActiveTab('tasks'); }}
              onDeleteGoal={handleDeleteGoal}
              onEditGoal={(g) => setEditingGoal(g)}
              onExportGoal={handleExportGoal}
              selectedGoalId={selectedGoalId}
              isGeneratingPlan={isGeneratingPlan}
            />
          </div>
        )}

        {/* Tab 3: Task Board */}
        {activeTab === 'tasks' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Task Execution Board</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Execute tasks, log effort, and earn experience points
                </p>
              </div>
            </div>

            <TaskBoard
              tasks={tasks}
              goals={goals}
              selectedGoalId={selectedGoalId}
              onSelectGoal={setSelectedGoalId}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onLogTaskProgress={handleLogTaskProgress}
              onSimulateOverdue={handleSimulateOverdue}
              onDeleteTask={handleDeleteTask}
              onCreateTask={handleCreateTask}
            />
          </div>
        )}

        {/* Tab 4: Gamification */}
        {activeTab === 'gamification' && (
          <div>
            <GamificationView gamificationData={gamificationData} />
          </div>
        )}
      </main>

      {/* Modals */}
      <CreateGoalModal
        isOpen={isCreateGoalOpen}
        onClose={() => setIsCreateGoalOpen(false)}
        onCreateGoal={handleCreateGoal}
        isSubmitting={isSubmittingGoal || isGeneratingPlan}
      />

      <EditGoalModal
        isOpen={!!editingGoal}
        onClose={() => setEditingGoal(null)}
        goal={editingGoal}
        onUpdateGoal={handleUpdateGoal}
        isSaving={isSavingGoalEdit}
      />

      <AIProposalModal
        isOpen={!!proposalData}
        onClose={() => setProposalData(null)}
        proposalData={proposalData}
        onApprove={handleApproveProposal}
        onReject={handleRejectProposal}
        isProcessing={isProcessingProposal}
      />

      <AIGenerationLoader
        isOpen={isGeneratingPlan}
        goalTitle={generatingGoalTitle}
      />

      <ReplanModal
        isOpen={!!replanData}
        onClose={() => setReplanData(null)}
        replanData={replanData}
        onApplyReplan={handleApplyReplan}
        isApplying={isApplyingReplan}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        user={user}
        onSaveSuccess={(msg) => showToast(msg, 'success')}
      />
    </div>
  );
}

export default App;
