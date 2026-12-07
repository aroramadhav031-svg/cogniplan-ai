const { runQuery, getQuery, allQuery } = require('../config/db');
const { awardXP, recordDailyActivity } = require('../services/gamificationEngine');

const ALLOWED_TASK_STATUSES = new Set(['pending', 'in_progress', 'completed']);

const getTasks = async (req, res) => {
    try {
        const userId = req.user.id;
        const { goal_id, status } = req.query;

        let query = `
            SELECT t.*, g.title as goal_title, m.title as milestone_title,
                (SELECT COUNT(*) FROM progress_logs pl WHERE pl.task_id = t.id) as log_count
            FROM tasks t
            JOIN goals g ON t.goal_id = g.id
            LEFT JOIN milestones m ON t.milestone_id = m.id
            WHERE g.user_id = ?
        `;
        const params = [userId];

        if (goal_id) {
            query += ' AND t.goal_id = ?';
            params.push(goal_id);
        }

        if (status) {
            query += ' AND t.status = ?';
            params.push(status);
        }

        query += " ORDER BY CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END, t.due_date ASC, t.priority DESC";

        const tasks = await allQuery(query, params);
        res.json({ tasks });
    } catch (err) {
        console.error('Error fetching tasks:', err);
        res.status(500).json({ error: 'Failed to retrieve tasks' });
    }
};

const createTask = async (req, res) => {
    try {
        const userId = req.user.id;
        const { goal_id, milestone_id, title, description, estimated_minutes, priority, due_date } = req.body;

        if (!goal_id || !title || !String(title).trim()) {
            return res.status(400).json({ error: 'goal_id and a non-empty task title are required' });
        }

        // Verify goal ownership
        const goal = await getQuery('SELECT id FROM goals WHERE id = ? AND user_id = ?', [goal_id, userId]);
        if (!goal) {
            return res.status(403).json({ error: 'Goal does not belong to user' });
        }

        if (milestone_id !== undefined && milestone_id !== null && milestone_id !== '') {
            const milestone = await getQuery(
                'SELECT id FROM milestones WHERE id = ? AND goal_id = ?',
                [milestone_id, goal_id]
            );
            if (!milestone) {
                return res.status(400).json({ error: 'Milestone does not belong to the specified goal' });
            }
        }

        const result = await runQuery(`
            INSERT INTO tasks (goal_id, milestone_id, title, description, estimated_minutes, priority, due_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            goal_id,
            milestone_id || null,
            title,
            description || '',
            estimated_minutes || 60,
            priority || 'medium',
            due_date || null
        ]);

        const newTask = await getQuery('SELECT * FROM tasks WHERE id = ?', [result.id]);
        res.status(201).json({ task: newTask });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create task' });
    }
};

const updateTask = async (req, res) => {
    try {
        const userId = req.user.id;
        const taskId = req.params.id;
        const { status, actual_minutes, log_minutes, due_date, title, priority, description } = req.body;

        // Verify ownership through goal
        const existingTask = await getQuery(`
            SELECT t.*, g.user_id 
            FROM tasks t 
            JOIN goals g ON t.goal_id = g.id 
            WHERE t.id = ? AND g.user_id = ?
        `, [taskId, userId]);

        if (!existingTask) {
            return res.status(404).json({ error: 'Task not found or unauthorized' });
        }

        if (status !== undefined && status !== null && !ALLOWED_TASK_STATUSES.has(status)) {
            return res.status(400).json({
                error: 'Invalid status. Allowed task statuses are: pending, in_progress, completed.'
            });
        }

        const wasCompleted = existingTask.status === 'completed';
        const nowCompleted = status === 'completed';

        if (wasCompleted && status && status !== 'completed') {
            return res.status(409).json({
                error: 'Completed tasks are locked and cannot be reverted back to pending or in progress.'
            });
        }

        let completedAt = existingTask.completed_at;
        if (!wasCompleted && nowCompleted) {
            completedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
        }

        // Accumulate focus minutes when logging a Pomodoro/Focus session
        const loggedFocusMins = Number(log_minutes) > 0 ? Number(log_minutes) : 0;
        const nextActualMinutes = loggedFocusMins > 0
            ? (Number(existingTask.actual_minutes) || 0) + loggedFocusMins
            : actual_minutes;
        const nextStatus = status || (loggedFocusMins > 0 && existingTask.status === 'pending' ? 'in_progress' : null);

        const updateResult = await runQuery(`
            UPDATE tasks 
            SET title = COALESCE(?, title),
                description = COALESCE(?, description),
                status = COALESCE(?, status),
                actual_minutes = COALESCE(?, actual_minutes),
                due_date = COALESCE(?, due_date),
                priority = COALESCE(?, priority),
                completed_at = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND (? = 0 OR status != 'completed')
        `, [
            title,
            description,
            nextStatus,
            nextActualMinutes,
            due_date,
            priority,
            completedAt,
            taskId,
            !wasCompleted && nowCompleted ? 1 : 0
        ]);

        let gamificationUpdate = null;

        // If a partial focus session was logged (without completing task), still log progress & streak!
        if (loggedFocusMins > 0 && !nowCompleted) {
            const today = new Date().toISOString().split('T')[0];
            await runQuery(`
                INSERT INTO progress_logs (user_id, goal_id, task_id, minutes_spent, log_date, notes)
                VALUES (?, ?, ?, ?, ?, ?)
            `, [
                userId,
                existingTask.goal_id,
                taskId,
                loggedFocusMins,
                today,
                'Focus session logged (In Progress)'
            ]);
            await recordDailyActivity(userId);
        }

        // Award XP and update streak if task newly completed (Idempotent: only if not already awarded)
        if (!wasCompleted && nowCompleted && updateResult.changes > 0) {
            const alreadyAwarded = await getQuery(
                'SELECT id FROM xp_events WHERE user_id = ? AND task_id = ?',
                [userId, taskId]
            );

            if (!alreadyAwarded) {
                gamificationUpdate = await awardXP(userId, 20, `Completed task: ${existingTask.title}`, taskId);
            }
            await recordDailyActivity(userId);

            // Log progress
            const today = new Date().toISOString().split('T')[0];
            const minutesForCompletionLog = loggedFocusMins > 0
                ? loggedFocusMins
                : (actual_minutes !== undefined && actual_minutes !== null
                    ? Number(actual_minutes)
                    : (Number(existingTask.actual_minutes) > 0 ? 0 : (existingTask.estimated_minutes || 60)));
            const completionLogNote = loggedFocusMins > 0
                ? 'Focus session completed task'
                : 'Task completed';
            await runQuery(`
                INSERT INTO progress_logs (user_id, goal_id, task_id, minutes_spent, log_date, notes)
                VALUES (?, ?, ?, ?, ?, ?)
            `, [
                userId,
                existingTask.goal_id,
                taskId,
                minutesForCompletionLog,
                today,
                completionLogNote
            ]);

            // Check if entire milestone is now finished (only award if milestone wasn't already completed)
            if (existingTask.milestone_id) {
                const milestone = await getQuery('SELECT status FROM milestones WHERE id = ?', [existingTask.milestone_id]);
                if (milestone && milestone.status !== 'completed') {
                    const pendingInMilestone = await getQuery(`
                        SELECT COUNT(*) as count FROM tasks 
                        WHERE milestone_id = ? AND status != 'completed'
                    `, [existingTask.milestone_id]);

                    if (pendingInMilestone && Number(pendingInMilestone.count) === 0) {
                        await runQuery("UPDATE milestones SET status = 'completed' WHERE id = ?", [existingTask.milestone_id]);
                        await awardXP(userId, 50, 'Completed milestone!');
                    }
                }
            }

            // Check if entire goal is completed (only award if goal wasn't already completed)
            const goal = await getQuery('SELECT status FROM goals WHERE id = ?', [existingTask.goal_id]);
            if (goal && goal.status !== 'completed') {
                const pendingInGoal = await getQuery(`
                    SELECT COUNT(*) as count FROM tasks 
                    WHERE goal_id = ? AND status != 'completed'
                `, [existingTask.goal_id]);

                if (pendingInGoal && Number(pendingInGoal.count) === 0) {
                    await runQuery("UPDATE goals SET status = 'completed' WHERE id = ?", [existingTask.goal_id]);
                    await awardXP(userId, 100, 'Goal completed!');
                }
            }
        }

        const updated = await getQuery('SELECT * FROM tasks WHERE id = ?', [taskId]);
        res.json({
            task: updated,
            gamification: gamificationUpdate
        });
    } catch (err) {
        console.error('Error updating task:', err);
        res.status(500).json({ error: 'Failed to update task' });
    }
};

const deleteTask = async (req, res) => {
    try {
        const userId = req.user.id;
        const taskId = req.params.id;

        const task = await getQuery(`
            SELECT t.id 
            FROM tasks t 
            JOIN goals g ON t.goal_id = g.id 
            WHERE t.id = ? AND g.user_id = ?
        `, [taskId, userId]);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        await runQuery('DELETE FROM tasks WHERE id = ?', [taskId]);
        res.json({ message: 'Task deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete task' });
    }
};

const getTaskLogs = async (req, res) => {
    try {
        const userId = req.user.id;
        const taskId = req.params.id;

        const task = await getQuery(`
            SELECT t.id, t.title, t.actual_minutes, t.estimated_minutes, t.status
            FROM tasks t
            JOIN goals g ON t.goal_id = g.id
            WHERE t.id = ? AND g.user_id = ?
        `, [taskId, userId]);

        if (!task) {
            return res.status(404).json({ error: 'Task not found or unauthorized' });
        }

        const logs = await allQuery(`
            SELECT id, minutes_spent, log_date, notes, created_at
            FROM progress_logs
            WHERE task_id = ? AND user_id = ?
            ORDER BY created_at DESC, id DESC
        `, [taskId, userId]);

        res.json({ task, logs });
    } catch (err) {
        console.error('Error fetching task time logs:', err);
        res.status(500).json({ error: 'Failed to retrieve task time logs' });
    }
};

module.exports = {
    getTasks,
    createTask,
    updateTask,
    deleteTask,
    getTaskLogs
};
