const { getUserGamificationStats } = require('../services/gamificationEngine');
const { allQuery } = require('../config/db');

const getGamificationData = async (req, res) => {
    try {
        const userId = req.user.id;
        const stats = await getUserGamificationStats(userId);
        
        // Fetch recent XP history
        const recentEvents = await allQuery(`
            SELECT * FROM xp_events 
            WHERE user_id = ? 
            ORDER BY earned_at DESC 
            LIMIT 10
        `, [userId]);

        res.json({
            stats,
            recentEvents
        });
    } catch (err) {
        console.error('Error fetching gamification stats:', err);
        res.status(500).json({ error: 'Failed to retrieve gamification stats' });
    }
};

module.exports = {
    getGamificationData
};
