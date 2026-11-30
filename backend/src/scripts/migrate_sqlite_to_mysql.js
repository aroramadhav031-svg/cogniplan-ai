require('dotenv').config();
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const mysql = require('mysql2/promise');

const sqlitePath = path.resolve(__dirname, '../../database/productivity.db');

function allSQLite(db, sql) {
    return new Promise((resolve, reject) => {
        db.all(sql, [], (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

function toMySQLDateTime(val) {
    if (!val) return null;
    if (typeof val === 'string' && val.includes('T')) {
        return val.slice(0, 19).replace('T', ' ');
    }
    return val;
}

function toMySQLDate(val) {
    if (!val) return null;
    if (typeof val === 'string' && val.includes('T')) {
        return val.slice(0, 10);
    }
    return val;
}

async function migrate() {
    const sqliteDb = new sqlite3.Database(sqlitePath);
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'productivity_db',
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
    });

    try {
        await conn.beginTransaction();

        // 1. Users
        const users = await allSQLite(sqliteDb, 'SELECT * FROM users');
        for (const u of users) {
            await conn.execute(
                `INSERT INTO users (id, name, email, password_hash, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash)`,
                [u.id, u.name, u.email, u.password_hash, toMySQLDateTime(u.created_at), toMySQLDateTime(u.updated_at)]
            );
        }

        // 2. Achievements
        const achievements = await allSQLite(sqliteDb, 'SELECT * FROM achievements');
        for (const a of achievements) {
            await conn.execute(
                `INSERT IGNORE INTO achievements (id, code, title, description, xp_reward, icon)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [a.id, a.code, a.title, a.description, a.xp_reward, a.icon]
            );
        }

        // 3. Goals
        const goals = await allSQLite(sqliteDb, 'SELECT * FROM goals');
        for (const g of goals) {
            await conn.execute(
                `INSERT IGNORE INTO goals (id, user_id, title, description, target_date, priority, available_hours_per_week, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [g.id, g.user_id, g.title, g.description, toMySQLDate(g.target_date), g.priority, g.available_hours_per_week, g.status, toMySQLDateTime(g.created_at), toMySQLDateTime(g.updated_at)]
            );
        }

        // 4. Milestones
        const milestones = await allSQLite(sqliteDb, 'SELECT * FROM milestones');
        for (const m of milestones) {
            await conn.execute(
                `INSERT IGNORE INTO milestones (id, goal_id, title, description, order_index, target_date, status, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [m.id, m.goal_id, m.title, m.description, m.order_index, toMySQLDate(m.target_date), m.status, toMySQLDateTime(m.created_at)]
            );
        }

        // 5. Tasks
        const tasks = await allSQLite(sqliteDb, 'SELECT * FROM tasks');
        for (const t of tasks) {
            await conn.execute(
                `INSERT IGNORE INTO tasks (id, goal_id, milestone_id, title, description, estimated_minutes, actual_minutes, priority, status, due_date, completed_at, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [t.id, t.goal_id, t.milestone_id, t.title, t.description, t.estimated_minutes, t.actual_minutes, t.priority, t.status, toMySQLDate(t.due_date), toMySQLDateTime(t.completed_at), toMySQLDateTime(t.created_at), toMySQLDateTime(t.updated_at)]
            );
        }

        // 6. Progress Logs
        const logs = await allSQLite(sqliteDb, 'SELECT * FROM progress_logs');
        for (const l of logs) {
            await conn.execute(
                `INSERT IGNORE INTO progress_logs (id, user_id, goal_id, task_id, minutes_spent, log_date, notes, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [l.id, l.user_id, l.goal_id, l.task_id, l.minutes_spent, toMySQLDate(l.log_date), l.notes, toMySQLDateTime(l.created_at)]
            );
        }

        // 7. AI Proposals
        const proposals = await allSQLite(sqliteDb, 'SELECT * FROM ai_proposals');
        for (const p of proposals) {
            await conn.execute(
                `INSERT IGNORE INTO ai_proposals (id, user_id, goal_id, proposal_type, status, raw_prompt, proposal_json, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [p.id, p.user_id, p.goal_id, p.proposal_type, p.status, p.raw_prompt, p.proposal_json, toMySQLDateTime(p.created_at)]
            );
        }

        // 8. User Preferences
        const prefs = await allSQLite(sqliteDb, 'SELECT * FROM user_preferences');
        for (const pr of prefs) {
            await conn.execute(
                `INSERT INTO user_preferences (id, user_id, preferred_study_time, daily_focus_hours, break_interval_minutes, theme)
                 VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                   preferred_study_time = VALUES(preferred_study_time),
                   daily_focus_hours = VALUES(daily_focus_hours),
                   break_interval_minutes = VALUES(break_interval_minutes),
                   theme = VALUES(theme)`,
                [pr.id, pr.user_id, pr.preferred_study_time, pr.daily_focus_hours, pr.break_interval_minutes, pr.theme]
            );
        }

        // 9. Streaks
        const streaks = await allSQLite(sqliteDb, 'SELECT * FROM streaks');
        for (const s of streaks) {
            await conn.execute(
                `INSERT INTO streaks (id, user_id, current_streak, longest_streak, last_active_date)
                 VALUES (?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                   current_streak = VALUES(current_streak),
                   longest_streak = VALUES(longest_streak),
                   last_active_date = VALUES(last_active_date)`,
                [s.id, s.user_id, s.current_streak, s.longest_streak, toMySQLDate(s.last_active_date)]
            );
        }

        // 10. XP Events
        const xpEvents = await allSQLite(sqliteDb, 'SELECT * FROM xp_events');
        for (const x of xpEvents) {
            await conn.execute(
                `INSERT IGNORE INTO xp_events (id, user_id, task_id, xp_amount, reason, earned_at)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [x.id, x.user_id, x.task_id, x.xp_amount, x.reason, toMySQLDateTime(x.earned_at)]
            );
        }

        // 11. User Achievements
        const userAchs = await allSQLite(sqliteDb, 'SELECT * FROM user_achievements');
        for (const ua of userAchs) {
            await conn.execute(
                `INSERT IGNORE INTO user_achievements (id, user_id, achievement_id, unlocked_at)
                 VALUES (?, ?, ?, ?)`,
                [ua.id, ua.user_id, ua.achievement_id, toMySQLDateTime(ua.unlocked_at)]
            );
        }

        await conn.commit();
        console.log('Migration complete!', {
            users: users.length,
            goals: goals.length,
            milestones: milestones.length,
            tasks: tasks.length,
            progress_logs: logs.length,
            ai_proposals: proposals.length,
            xp_events: xpEvents.length,
            user_achievements: userAchs.length
        });
    } catch (err) {
        await conn.rollback();
        console.error('Migration failed (rolled back):', err);
        process.exitCode = 1;
    } finally {
        await conn.end();
        sqliteDb.close();
    }
}

migrate();

