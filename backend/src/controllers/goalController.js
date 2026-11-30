const { runQuery, getQuery, allQuery } = require('../config/db');
const { awardXP } = require('../services/gamificationEngine');

const getGoals = async (req, res) => {
    try {
        const userId = req.user.id;
        const today = new Date().toISOString().split('T')[0];
        const goals = await allQuery(`
            SELECT g.*,
                (SELECT COUNT(*) FROM milestones WHERE goal_id = g.id) as milestone_count,
                (SELECT COUNT(*) FROM tasks WHERE goal_id = g.id) as task_count,
                (SELECT COUNT(*) FROM tasks WHERE goal_id = g.id AND status = 'completed') as completed_task_count,
                (SELECT COUNT(*) FROM tasks WHERE goal_id = g.id AND status != 'completed' AND due_date < ?) as overdue_task_count
            FROM goals g
            WHERE g.user_id = ?
            ORDER BY g.created_at DESC
        `, [today, userId]);

        const mapped = goals.map(g => ({
            ...g,
            progress_percent: g.task_count > 0 ? Math.round((g.completed_task_count / g.task_count) * 100) : 0
        }));

        res.json({ goals: mapped });
    } catch (err) {
        console.error('Error fetching goals:', err);
        res.status(500).json({ error: 'Failed to retrieve goals' });
    }
};

const getGoalById = async (req, res) => {
    try {
        const userId = req.user.id;
        const goalId = req.params.id;

        const goal = await getQuery('SELECT * FROM goals WHERE id = ? AND user_id = ?', [goalId, userId]);
        if (!goal) {
            return res.status(404).json({ error: 'Goal not found or access denied' });
        }

        const milestones = await allQuery(
            'SELECT * FROM milestones WHERE goal_id = ? ORDER BY order_index ASC',
            [goalId]
        );

        const tasks = await allQuery(
            'SELECT * FROM tasks WHERE goal_id = ? ORDER BY due_date ASC, priority DESC',
            [goalId]
        );

        // Associate tasks to milestones
        const enrichedMilestones = milestones.map(m => ({
            ...m,
            tasks: tasks.filter(t => t.milestone_id === m.id)
        }));

        const unassignedTasks = tasks.filter(t => !t.milestone_id);

        res.json({
            goal,
            milestones: enrichedMilestones,
            unassignedTasks,
            allTasks: tasks
        });
    } catch (err) {
        console.error('Error fetching goal details:', err);
        res.status(500).json({ error: 'Failed to retrieve goal details' });
    }
};

const VALID_PRIORITIES = ['low', 'medium', 'high', 'critical'];

function validateGoalInput({ title, description, target_date, priority, available_hours_per_week }, isUpdate = false) {
    const today = new Date().toLocaleDateString('en-CA');

    if (!isUpdate || title !== undefined) {
        const cleanTitle = typeof title === 'string' ? title.trim() : '';
        if (!cleanTitle || cleanTitle.length < 5) {
            return { error: 'Please enter a descriptive Goal Title (at least 5 characters).' };
        }
    }

    if (!isUpdate || description !== undefined) {
        const cleanDesc = typeof description === 'string' ? description.trim() : '';
        if (!cleanDesc || cleanDesc.length < 15) {
            return { error: 'Please fill in ideal Description / Scope details (at least 15 characters) so AI can build an accurate plan.' };
        }
    }

    if (!isUpdate || target_date !== undefined) {
        if (!target_date || typeof target_date !== 'string' || !target_date.trim()) {
            return { error: 'Target completion date is required.' };
        }
        if (target_date < today) {
            return { error: 'Target completion date cannot be in the past.' };
        }
    }

    if (!isUpdate || priority !== undefined) {
        if (!priority || !VALID_PRIORITIES.includes(priority)) {
            return { error: 'Priority must be one of: low, medium, high, critical.' };
        }
    }

    if (!isUpdate || available_hours_per_week !== undefined) {
        const hours = Number(available_hours_per_week);
        if (!Number.isFinite(hours) || hours < 1 || hours > 80) {
            return { error: 'Weekly available hours must be a valid number between 1 and 80.' };
        }
    }

    return { error: null };
}

const createGoal = async (req, res) => {
    try {
        const userId = req.user.id;
        const { title, description, target_date, priority, available_hours_per_week } = req.body;

        const validation = validateGoalInput({ title, description, target_date, priority, available_hours_per_week }, false);
        if (validation.error) {
            return res.status(400).json({ error: validation.error });
        }

        const cleanTitle = title.trim();
        const cleanDescription = description.trim();
        const hours = Number(available_hours_per_week);

        const result = await runQuery(`
            INSERT INTO goals (user_id, title, description, target_date, priority, available_hours_per_week)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            userId,
            cleanTitle,
            cleanDescription,
            target_date.trim(),
            priority,
            hours
        ]);

        await awardXP(userId, 30, `Created goal: ${cleanTitle}`);

        const newGoal = await getQuery('SELECT * FROM goals WHERE id = ?', [result.id]);
        res.status(201).json({ goal: newGoal });
    } catch (err) {
        console.error('Error creating goal:', err);
        res.status(500).json({ error: 'Failed to create goal' });
    }
};

const updateGoal = async (req, res) => {
    try {
        const userId = req.user.id;
        const goalId = req.params.id;
        const { title, description, target_date, priority, available_hours_per_week, status } = req.body;

        const validation = validateGoalInput({ title, description, target_date, priority, available_hours_per_week }, true);
        if (validation.error) {
            return res.status(400).json({ error: validation.error });
        }

        const goal = await getQuery('SELECT id FROM goals WHERE id = ? AND user_id = ?', [goalId, userId]);
        if (!goal) {
            return res.status(404).json({ error: 'Goal not found' });
        }

        const cleanTitle = title !== undefined ? title.trim() : null;
        const cleanDesc = description !== undefined ? description.trim() : null;
        const cleanDate = target_date !== undefined ? target_date.trim() : null;
        const cleanHours = available_hours_per_week !== undefined ? Number(available_hours_per_week) : null;

        await runQuery(`
            UPDATE goals 
            SET title = COALESCE(?, title),
                description = COALESCE(?, description),
                target_date = COALESCE(?, target_date),
                priority = COALESCE(?, priority),
                available_hours_per_week = COALESCE(?, available_hours_per_week),
                status = COALESCE(?, status),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        `, [cleanTitle, cleanDesc, cleanDate, priority, cleanHours, status, goalId, userId]);

        const updated = await getQuery('SELECT * FROM goals WHERE id = ?', [goalId]);
        res.json({ goal: updated });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update goal' });
    }
};

const deleteGoal = async (req, res) => {
    try {
        const userId = req.user.id;
        const goalId = req.params.id;

        const result = await runQuery('DELETE FROM goals WHERE id = ? AND user_id = ?', [goalId, userId]);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Goal not found' });
        }

        res.json({ message: 'Goal and related tasks successfully removed' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete goal' });
    }
};

module.exports = {
    getGoals,
    getGoalById,
    createGoal,
    updateGoal,
    deleteGoal
};
