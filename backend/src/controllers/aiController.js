const { runQuery, getQuery, allQuery, withTransaction } = require('../config/db');
const { 
    generateAIPlan, 
    generateAIReplan, 
    validateProposalSchema, 
    checkAIStatus 
} = require('../services/aiAdapter');
const { analyzeGoalDeviation } = require('../services/deviationEngine');
const { awardXP, getUserGamificationStats } = require('../services/gamificationEngine');

const getAIStatus = async (req, res) => {
    try {
        const status = await checkAIStatus();
        res.json(status);
    } catch (err) {
        res.status(500).json({ error: 'Failed to retrieve AI status: ' + err.message });
    }
};

const generatePlan = async (req, res) => {
    try {
        const userId = req.user.id;
        const { goal_id } = req.body;

        if (!goal_id) {
            return res.status(400).json({ error: 'goal_id is required' });
        }

        const goal = await getQuery('SELECT * FROM goals WHERE id = ? AND user_id = ?', [goal_id, userId]);
        if (!goal) {
            return res.status(404).json({ error: 'Goal not found' });
        }

        // Strict check: ensure ideal goal details exist before invoking AI
        if (!goal.title || goal.title.trim().length < 5 ||
            !goal.description || goal.description.trim().length < 15 ||
            !goal.target_date ||
            !goal.available_hours_per_week) {
            return res.status(400).json({
                error: 'Goal details are incomplete. Please edit the goal to add a descriptive Title (5+ chars), Scope/Description (15+ chars), Target Date, and Weekly Hours before generating an AI plan.'
            });
        }

        const preferences = await getQuery('SELECT * FROM user_preferences WHERE user_id = ?', [userId]) || {};

        // Generate proposal via AI Adapter (calls Ollama with automatic fallback)
        const proposal = await generateAIPlan(goal, preferences);

        // Store proposal snapshot in DB
        const saved = await runQuery(`
            INSERT INTO ai_proposals (user_id, goal_id, proposal_type, status, proposal_json)
            VALUES (?, ?, 'initial_plan', 'pending', ?)
        `, [userId, goal_id, JSON.stringify(proposal)]);

        res.json({
            proposal_id: saved.id,
            goal_id,
            status: 'pending',
            proposal
        });
    } catch (err) {
        console.error('Error generating AI plan:', err);
        res.status(500).json({ error: 'Failed to generate AI plan proposal: ' + err.message });
    }
};

const approveProposal = async (req, res) => {
    try {
        const userId = req.user.id;
        const proposalId = req.params.id;
        const { edited_proposal } = req.body;

        const proposalRecord = await getQuery(
            'SELECT * FROM ai_proposals WHERE id = ? AND user_id = ?',
            [proposalId, userId]
        );

        if (!proposalRecord) {
            return res.status(404).json({ error: 'Proposal not found' });
        }

        if (proposalRecord.status !== 'pending') {
            return res.status(409).json({ error: 'Only pending proposals can be approved.' });
        }

        const proposalData = edited_proposal || JSON.parse(proposalRecord.proposal_json);
        validateProposalSchema(proposalData);

        const goalId = proposalRecord.goal_id;

        // ACID Transaction: Atomic insertion of all milestones, tasks, proposal state update, and XP award
        const txResult = await withTransaction(async (tx) => {
            const claim = await tx.runQuery(
                "UPDATE ai_proposals SET status = 'approved' WHERE id = ? AND user_id = ? AND status = 'pending'",
                [proposalId, userId]
            );
            if (claim.changes !== 1) {
                const error = new Error('Proposal has already been processed.');
                error.status = 409;
                throw error;
            }

            let createdMilestonesCount = 0;
            let createdTasksCount = 0;

            for (const milestone of proposalData.milestones) {
                const mResult = await tx.runQuery(`
                    INSERT INTO milestones (goal_id, title, description, order_index, target_date)
                    VALUES (?, ?, ?, ?, ?)
                `, [
                    goalId,
                    milestone.title,
                    milestone.description || '',
                    milestone.order_index || 1,
                    milestone.target_date || null
                ]);
                createdMilestonesCount++;
                const milestoneId = mResult.id;

                for (const task of milestone.tasks) {
                    await tx.runQuery(`
                        INSERT INTO tasks (goal_id, milestone_id, title, description, estimated_minutes, priority, due_date)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                    `, [
                        goalId,
                        milestoneId,
                        task.title,
                        task.description || '',
                        task.estimated_minutes || 60,
                        task.priority || 'medium',
                        task.due_date || null
                    ]);
                    createdTasksCount++;
                }
            }

            // Record XP event within same atomic transaction
            await tx.runQuery(
                'INSERT INTO xp_events (user_id, xp_amount, reason) VALUES (?, ?, ?)',
                [userId, 40, 'Approved AI execution plan']
            );

            return { createdMilestonesCount, createdTasksCount };
        });

        // Fetch refreshed gamification stats
        const gamification = await getUserGamificationStats(userId);

        res.json({
            message: 'Plan successfully approved and scheduled!',
            goal_id: goalId,
            milestones_created: txResult.createdMilestonesCount,
            tasks_created: txResult.createdTasksCount,
            gamification
        });
    } catch (err) {
        console.error('Error approving proposal:', err);
        res.status(err.status || 500).json({ error: 'Failed to approve proposal: ' + err.message });
    }
};

const rejectProposal = async (req, res) => {
    try {
        const userId = req.user.id;
        const proposalId = req.params.id;

        await runQuery(
            "UPDATE ai_proposals SET status = 'rejected' WHERE id = ? AND user_id = ?",
            [proposalId, userId]
        );

        res.json({ message: 'Proposal rejected' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to reject proposal' });
    }
};

const generateReplan = async (req, res) => {
    try {
        const userId = req.user.id;
        const { goal_id } = req.body;

        if (!goal_id) {
            return res.status(400).json({ error: 'goal_id is required' });
        }

        const goal = await getQuery('SELECT * FROM goals WHERE id = ? AND user_id = ?', [goal_id, userId]);
        if (!goal) {
            return res.status(404).json({ error: 'Goal not found' });
        }

        // Strict check: ensure ideal goal details exist before invoking AI
        if (!goal.title || goal.title.trim().length < 5 ||
            !goal.description || goal.description.trim().length < 15 ||
            !goal.target_date ||
            !goal.available_hours_per_week) {
            return res.status(400).json({
                error: 'Goal details are incomplete. Please edit the goal to add a descriptive Title (5+ chars), Scope/Description (15+ chars), Target Date, and Weekly Hours before generating an AI plan.'
            });
        }

        const tasks = await allQuery('SELECT * FROM tasks WHERE goal_id = ?', [goal_id]);
        const progressLogs = await allQuery('SELECT * FROM progress_logs WHERE goal_id = ?', [goal_id]);

        const deviationStats = analyzeGoalDeviation(goal, tasks, progressLogs);

        const replanProposal = await generateAIReplan({
            goal,
            overdueTasks: deviationStats.overdueTasks,
            pendingTasks: deviationStats.pendingTasks,
            completedTasks: deviationStats.completedTasks,
            deviationStats
        });

        // Save replan proposal
        const saved = await runQuery(`
            INSERT INTO ai_proposals (user_id, goal_id, proposal_type, status, proposal_json)
            VALUES (?, ?, 'replan', 'pending', ?)
        `, [userId, goal_id, JSON.stringify(replanProposal)]);

        res.json({
            proposal_id: saved.id,
            replanProposal
        });
    } catch (err) {
        console.error('Error generating replan:', err);
        res.status(500).json({ error: 'Failed to generate replan proposal: ' + err.message });
    }
};

const applyReplan = async (req, res) => {
    try {
        const userId = req.user.id;
        const { proposal_id, adjustments } = req.body;

        if (!adjustments || !Array.isArray(adjustments)) {
            return res.status(400).json({ error: 'adjustments list is required' });
        }

        // Check if proposal already approved (Idempotency)
        if (proposal_id) {
            const proposal = await getQuery(
                'SELECT * FROM ai_proposals WHERE id = ? AND user_id = ?',
                [proposal_id, userId]
            );
            if (!proposal) {
                return res.status(404).json({ error: 'Replan proposal not found' });
            }
            if (proposal.status === 'approved') {
                return res.status(409).json({ error: 'This replan has already been applied.' });
            }
        }

        // ACID Transaction: Atomic execution of all task reschedules, splits, proposal update, and XP award
        await withTransaction(async (tx) => {
            for (const adj of adjustments) {
                // IDOR Protection: Verify task belongs to current user via goals table
                const userTask = await tx.getQuery(`
                    SELECT t.id, t.goal_id, t.milestone_id, t.priority
                    FROM tasks t
                    JOIN goals g ON t.goal_id = g.id
                    WHERE t.id = ? AND g.user_id = ?
                `, [adj.taskId, userId]);

                if (!userTask) continue; // Skip tasks not owned by user (IDOR Guard)

                if (adj.action === 'reschedule' || adj.action === 'rebalance') {
                    await tx.runQuery(`
                        UPDATE tasks 
                        SET due_date = ?, 
                            status = 'pending',
                            updated_at = CURRENT_TIMESTAMP 
                        WHERE id = ?
                    `, [adj.newDueDate, userTask.id]);
                }

                // If user approved splitting the task
                if (adj.splitApproved && adj.suggestedSubtasks && adj.suggestedSubtasks.length > 0) {
                    // Update parent to be part 1
                    await tx.runQuery(`
                        UPDATE tasks 
                        SET title = ?, estimated_minutes = ? 
                        WHERE id = ?
                    `, [adj.suggestedSubtasks[0].title, adj.suggestedSubtasks[0].estimated_minutes, userTask.id]);

                    // Insert subsequent subtasks
                    for (let i = 1; i < adj.suggestedSubtasks.length; i++) {
                        const sub = adj.suggestedSubtasks[i];
                        await tx.runQuery(`
                            INSERT INTO tasks (goal_id, milestone_id, title, estimated_minutes, priority, due_date, status)
                            VALUES (?, ?, ?, ?, ?, ?, 'pending')
                        `, [
                            userTask.goal_id,
                            userTask.milestone_id,
                            sub.title,
                            sub.estimated_minutes,
                            userTask.priority,
                            adj.newDueDate
                        ]);
                    }
                }
            }

            if (proposal_id) {
                await tx.runQuery("UPDATE ai_proposals SET status = 'approved' WHERE id = ? AND user_id = ?", [proposal_id, userId]);
            }

            // Award XP inside transaction
            await tx.runQuery(
                'INSERT INTO xp_events (user_id, xp_amount, reason) VALUES (?, ?, ?)',
                [userId, 50, 'Applied adaptive replan']
            );
        });

        const gamification = await getUserGamificationStats(userId);

        res.json({
            message: 'Adaptive replan applied successfully!',
            adjusted_count: adjustments.length,
            gamification
        });
    } catch (err) {
        console.error('Error applying replan:', err);
        res.status(500).json({ error: 'Failed to apply replan: ' + err.message });
    }
};

module.exports = {
    getAIStatus,
    generatePlan,
    approveProposal,
    rejectProposal,
    generateReplan,
    applyReplan
};
