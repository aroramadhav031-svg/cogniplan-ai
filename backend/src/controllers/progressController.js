const { allQuery, getQuery } = require('../config/db');
const { analyzeGoalDeviation } = require('../services/deviationEngine');

const getProgressSummary = async (req, res) => {
    try {
        const userId = req.user.id;

        const goals = await allQuery('SELECT * FROM goals WHERE user_id = ?', [userId]);
        const tasks = await allQuery(`
            SELECT t.* 
            FROM tasks t 
            JOIN goals g ON t.goal_id = g.id 
            WHERE g.user_id = ?
        `, [userId]);
        const logs = await allQuery('SELECT * FROM progress_logs WHERE user_id = ?', [userId]);
        const approvedReplans = await allQuery(`
            SELECT goal_id, MAX(created_at) as last_replan_at
            FROM ai_proposals
            WHERE user_id = ? AND proposal_type = 'replan' AND status = 'approved'
            GROUP BY goal_id
        `, [userId]);
        const replanMap = new Map(approvedReplans.map(r => [r.goal_id, r.last_replan_at]));

        const totalGoals = goals.length;
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(t => t.status === 'completed').length;
        const pendingTasks = tasks.filter(t => t.status !== 'completed').length;

        const today = new Date().toISOString().split('T')[0];
        const overdueTasks = tasks.filter(t => t.status !== 'completed' && t.due_date && t.due_date < today);

        // Goal-level deviations
        const goalDeviations = [];
        for (const goal of goals) {
            const goalTasks = tasks.filter(t => t.goal_id === goal.id);
            const goalLogs = logs.filter(l => l.goal_id === goal.id);
            const dev = analyzeGoalDeviation(goal, goalTasks, goalLogs, {
                lastApprovedReplanAt: replanMap.get(goal.id) || null
            });
            if (dev.isDeviated) {
                goalDeviations.push(dev);
            }
        }

        const overallCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        // Build 7-day Weekly Velocity (last 7 calendar days including today)
        const weeklyVelocity = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const dayLabel = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });

            const dayLogs = logs.filter(l => String(l.log_date).slice(0, 10) === dateStr);
            const minutes = dayLogs.reduce((acc, l) => acc + (Number(l.minutes_spent) || 0), 0);

            const tasksDoneOnDay = tasks.filter(t => {
                if (t.status !== 'completed' || !t.completed_at) return false;
                return String(t.completed_at).slice(0, 10) === dateStr;
            }).length;

            weeklyVelocity.push({
                date: dateStr,
                label: dayLabel,
                minutes,
                tasksCompleted: Math.max(tasksDoneOnDay, dayLogs.length)
            });
        }

        res.json({
            summary: {
                totalGoals,
                totalTasks,
                completedTasks,
                pendingTasks,
                overdueCount: overdueTasks.length,
                overallCompletionRate,
                activeDeviationsCount: goalDeviations.length
            },
            deviations: goalDeviations,
            overdueTasks,
            weeklyVelocity
        });
    } catch (err) {
        console.error('Error fetching progress summary:', err);
        res.status(500).json({ error: 'Failed to retrieve progress summary' });
    }
};

const getGoalProgress = async (req, res) => {
    try {
        const userId = req.user.id;
        const goalId = req.params.goal_id;

        const goal = await getQuery('SELECT * FROM goals WHERE id = ? AND user_id = ?', [goalId, userId]);
        if (!goal) {
            return res.status(404).json({ error: 'Goal not found' });
        }

        const tasks = await allQuery('SELECT * FROM tasks WHERE goal_id = ?', [goalId]);
        const logs = await allQuery('SELECT * FROM progress_logs WHERE goal_id = ?', [goalId]);
        const lastReplan = await getQuery(`
            SELECT MAX(created_at) as last_replan_at
            FROM ai_proposals
            WHERE user_id = ? AND goal_id = ? AND proposal_type = 'replan' AND status = 'approved'
        `, [userId, goalId]);

        const deviation = analyzeGoalDeviation(goal, tasks, logs, {
            lastApprovedReplanAt: lastReplan ? lastReplan.last_replan_at : null
        });

        res.json({
            goal,
            deviation
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to retrieve goal progress' });
    }
};

module.exports = {
    getProgressSummary,
    getGoalProgress
};
