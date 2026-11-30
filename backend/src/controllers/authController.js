const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { runQuery, getQuery } = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');
const { recordDailyActivity } = require('../services/gamificationEngine');

const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required' });
        }

        const existing = await getQuery('SELECT id FROM users WHERE email = ?', [email]);
        if (existing) {
            return res.status(409).json({ error: 'User with this email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await runQuery(
            'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
            [name, email, hashedPassword]
        );
        const userId = result.id;

        // Init streak and preferences
        const today = new Date().toISOString().split('T')[0];
        await runQuery(
            'INSERT INTO streaks (user_id, current_streak, longest_streak, last_active_date) VALUES (?, 1, 1, ?)',
            [userId, today]
        );
        await runQuery(
            'INSERT INTO user_preferences (user_id) VALUES (?)',
            [userId]
        );

        // Initial welcome XP
        await runQuery(
            'INSERT INTO xp_events (user_id, xp_amount, reason) VALUES (?, 50, "Account created")',
            [userId]
        );

        const token = jwt.sign({ id: userId, email, name }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({
            token,
            user: { id: userId, name, email }
        });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: 'Server error during registration' });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const user = await getQuery('SELECT * FROM users WHERE email = ?', [email]);
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        await recordDailyActivity(user.id);

        const token = jwt.sign(
            { id: user.id, email: user.email, name: user.name },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: { id: user.id, name: user.name, email: user.email }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Server error during login' });
    }
};

const me = async (req, res) => {
    try {
        const user = await getQuery('SELECT id, name, email, created_at FROM users WHERE id = ?', [req.user.id]);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ user });
    } catch (err) {
        res.status(500).json({ error: 'Server error fetching user profile' });
    }
};

const getPreferences = async (req, res) => {
    try {
        const userId = req.user.id;
        let prefs = await getQuery('SELECT * FROM user_preferences WHERE user_id = ?', [userId]);
        if (!prefs) {
            await runQuery(
                'INSERT INTO user_preferences (user_id, preferred_study_time, daily_focus_hours, break_interval_minutes, theme) VALUES (?, ?, ?, ?, ?)',
                [userId, 'evening', 3, 45, 'dark']
            );
            prefs = await getQuery('SELECT * FROM user_preferences WHERE user_id = ?', [userId]);
        }
        res.json({ preferences: prefs });
    } catch (err) {
        console.error('Error fetching preferences:', err);
        res.status(500).json({ error: 'Failed to retrieve user preferences' });
    }
};

const updatePreferences = async (req, res) => {
    try {
        const userId = req.user.id;
        const { preferred_study_time, daily_focus_hours, break_interval_minutes, theme } = req.body;

        const existing = await getQuery('SELECT id FROM user_preferences WHERE user_id = ?', [userId]);
        if (!existing) {
            await runQuery(
                'INSERT INTO user_preferences (user_id, preferred_study_time, daily_focus_hours, break_interval_minutes, theme) VALUES (?, ?, ?, ?, ?)',
                [userId, preferred_study_time || 'evening', daily_focus_hours || 3, break_interval_minutes || 45, theme || 'dark']
            );
        } else {
            await runQuery(`
                UPDATE user_preferences 
                SET preferred_study_time = COALESCE(?, preferred_study_time),
                    daily_focus_hours = COALESCE(?, daily_focus_hours),
                    break_interval_minutes = COALESCE(?, break_interval_minutes),
                    theme = COALESCE(?, theme)
                WHERE user_id = ?
            `, [preferred_study_time, daily_focus_hours, break_interval_minutes, theme, userId]);
        }

        const updated = await getQuery('SELECT * FROM user_preferences WHERE user_id = ?', [userId]);
        res.json({ message: 'Preferences updated successfully', preferences: updated });
    } catch (err) {
        console.error('Error updating preferences:', err);
        res.status(500).json({ error: 'Failed to update preferences' });
    }
};

module.exports = {
    register,
    login,
    me,
    getPreferences,
    updatePreferences
};
