const { runQuery, getQuery, allQuery } = require('../config/db');

/**
 * Calculates current level from total XP.
 * Formula: Level = floor(sqrt(XP / 50)) + 1
 */
function calculateLevel(totalXP) {
    if (!totalXP || totalXP <= 0) return 1;
    return Math.floor(Math.sqrt(totalXP / 50)) + 1;
}

/**
 * XP threshold for next level
 */
function getNextLevelXP(currentLevel) {
    return (currentLevel ** 2) * 50;
}

/**
 * Awards XP to user and logs the event
 */
async function awardXP(userId, amount, reason, taskId = null) {
    await runQuery(
        'INSERT INTO xp_events (user_id, task_id, xp_amount, reason) VALUES (?, ?, ?, ?)',
        [userId, taskId, amount, reason]
    );

    // Check achievements
    await checkAchievements(userId);

    const totalXP = await getUserTotalXP(userId);
    const level = calculateLevel(totalXP);
    return { xpAwarded: amount, totalXP, level };
}

/**
 * Updates or increments the user's daily streak
 */
async function recordDailyActivity(userId) {
    const today = new Date().toISOString().split('T')[0];
    const streakRecord = await getQuery('SELECT * FROM streaks WHERE user_id = ?', [userId]);

    if (!streakRecord) {
        await runQuery(
            'INSERT INTO streaks (user_id, current_streak, longest_streak, last_active_date) VALUES (?, 1, 1, ?)',
            [userId, today]
        );
        return { current_streak: 1, longest_streak: 1 };
    }

    const lastActive = streakRecord.last_active_date;
    if (lastActive === today) {
        return streakRecord;
    }

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    let newStreak = 1;
    if (lastActive === yesterday) {
        newStreak = streakRecord.current_streak + 1;
    }

    const longestStreak = Math.max(newStreak, streakRecord.longest_streak || 0);

    await runQuery(
        'UPDATE streaks SET current_streak = ?, longest_streak = ?, last_active_date = ? WHERE user_id = ?',
        [newStreak, longestStreak, today, userId]
    );

    // If reached 3 days streak, award achievement
    if (newStreak >= 3) {
        await unlockAchievement(userId, 'streak_3');
    }

    return { current_streak: newStreak, longest_streak: longestStreak };
}

async function getUserTotalXP(userId) {
    const row = await getQuery(
        'SELECT COALESCE(SUM(xp_amount), 0) as total FROM xp_events WHERE user_id = ?',
        [userId]
    );
    return row ? row.total : 0;
}

async function unlockAchievement(userId, code) {
    const ach = await getQuery('SELECT * FROM achievements WHERE code = ?', [code]);
    if (!ach) return;

    const existing = await getQuery(
        'SELECT * FROM user_achievements WHERE user_id = ? AND achievement_id = ?',
        [userId, ach.id]
    );

    if (!existing) {
        await runQuery(
            'INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)',
            [userId, ach.id]
        );
        await runQuery(
            'INSERT INTO xp_events (user_id, xp_amount, reason) VALUES (?, ?, ?)',
            [userId, ach.xp_reward, `Unlocked achievement: ${ach.title}`]
        );
    }
}

async function checkAchievements(userId) {
    // Check goal count
    const goalCount = await getQuery('SELECT COUNT(*) as count FROM goals WHERE user_id = ?', [userId]);
    if (goalCount && goalCount.count >= 1) {
        await unlockAchievement(userId, 'first_goal');
    }

    // Check task count
    const completedTasks = await getQuery(
        "SELECT COUNT(*) as count FROM tasks t JOIN goals g ON t.goal_id = g.id WHERE g.user_id = ? AND t.status = 'completed'",
        [userId]
    );
    if (completedTasks && completedTasks.count >= 1) {
        await unlockAchievement(userId, 'first_task');
    }
}

async function getUserGamificationStats(userId) {
    const totalXP = await getUserTotalXP(userId);
    const level = calculateLevel(totalXP);
    const nextLevelXP = getNextLevelXP(level);
    const prevLevelXP = getNextLevelXP(level - 1);
    const progressToNext = Math.min(100, Math.round(((totalXP - prevLevelXP) / Math.max(1, nextLevelXP - prevLevelXP)) * 100));

    const streak = await getQuery('SELECT * FROM streaks WHERE user_id = ?', [userId]) || { current_streak: 0, longest_streak: 0 };
    const achievements = await allQuery(`
        SELECT a.*, ua.unlocked_at 
        FROM achievements a 
        LEFT JOIN user_achievements ua ON a.id = ua.achievement_id AND ua.user_id = ?
    `, [userId]);

    return {
        totalXP,
        level,
        nextLevelXP,
        progressToNext,
        streak: {
            current: streak.current_streak || 0,
            longest: streak.longest_streak || 0
        },
        achievements
    };
}

module.exports = {
    calculateLevel,
    awardXP,
    recordDailyActivity,
    getUserGamificationStats,
    unlockAchievement
};
