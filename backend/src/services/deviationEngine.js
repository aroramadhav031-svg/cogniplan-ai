// Deterministic deviation detection engine (Chapter 4.16 - 4.17)

function analyzeGoalDeviation(goal, tasks = [], progressLogs = [], options = {}) {
    const today = new Date().toISOString().split('T')[0];
    const { lastApprovedReplanAt = null } = options;
    const isRecentlyReplanned = lastApprovedReplanAt
        ? (Date.now() - new Date(lastApprovedReplanAt).getTime()) < 48 * 60 * 60 * 1000
        : false;

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed');
    const pendingTasks = tasks.filter(t => t.status !== 'completed');

    // Overdue tasks: due_date < today and not completed
    const overdueTasks = tasks.filter(t => {
        if (t.status === 'completed') return false;
        if (!t.due_date) return false;
        return t.due_date < today;
    });

    const completionRate = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

    // Time progress calculation
    const goalCreated = new Date(goal.created_at || Date.now());
    const targetDate = goal.target_date ? new Date(goal.target_date) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const now = new Date();

    const totalGoalDays = Math.max(1, Math.ceil((targetDate - goalCreated) / (1000 * 60 * 60 * 24)));
    const elapsedDays = Math.max(0, Math.ceil((now - goalCreated) / (1000 * 60 * 60 * 24)));
    const expectedTimeProgress = Math.min(100, Math.round((elapsedDays / totalGoalDays) * 100));

    // Effort estimation metrics
    const totalEstimatedMinutes = tasks.reduce((sum, t) => sum + (t.estimated_minutes || 0), 0);
    const totalActualMinutes = tasks.reduce((sum, t) => sum + (t.actual_minutes || 0), 0);
    const estimationErrorRatio = totalActualMinutes > 0 && totalEstimatedMinutes > 0
        ? (totalActualMinutes / totalEstimatedMinutes).toFixed(2)
        : '1.00';

    // Deviation triggers (deterministic conditions)
    const deviationTriggers = [];

    if (overdueTasks.length > 0) {
        deviationTriggers.push(`${overdueTasks.length} task(s) currently overdue`);
    }

    // Suppress lag/effort warnings for 48h right after an approved replan if no tasks are overdue
    if (!(isRecentlyReplanned && overdueTasks.length === 0)) {
        if (totalTasks > 0 && expectedTimeProgress > 25 && completionRate < (expectedTimeProgress - 20)) {
            deviationTriggers.push(`Completion lagging (${completionRate}% done vs ${expectedTimeProgress}% time elapsed)`);
        }

        if (parseFloat(estimationErrorRatio) > 1.35) {
            deviationTriggers.push(`Actual effort exceeding estimates by ${Math.round((parseFloat(estimationErrorRatio) - 1) * 100)}%`);
        }
    }

    const isDeviated = deviationTriggers.length > 0;

    return {
        goalId: goal.id,
        goalTitle: goal.title,
        totalTasks,
        completedCount: completedTasks.length,
        pendingCount: pendingTasks.length,
        overdueCount: overdueTasks.length,
        completionRate,
        expectedTimeProgress,
        totalEstimatedMinutes,
        totalActualMinutes,
        estimationErrorRatio,
        isDeviated,
        deviationTriggers,
        reason: isDeviated ? deviationTriggers.join('; ') : 'On track with current schedule',
        overdueTasks,
        pendingTasks,
        completedTasks
    };
}

module.exports = {
    analyzeGoalDeviation
};
