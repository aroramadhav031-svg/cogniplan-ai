const path = require('path');
const bcrypt = require('bcryptjs');

const cleanEnv = (val, fallback = '') => (val !== undefined ? String(val).trim().replace(/^["']|["']$/g, '') : fallback);

const DB_DRIVER = cleanEnv(process.env.DB_DRIVER, 'sqlite').toLowerCase();

let sqliteDb = null;
let mysqlPool = null;
let sqliteOperationQueue = Promise.resolve();

function sanitizeParams(params = []) {
    return params.map((p) => (p === undefined ? null : p));
}

function withSQLiteLock(operation) {
    const result = sqliteOperationQueue.then(operation, operation);
    sqliteOperationQueue = result.then(() => undefined, () => undefined);
    return result;
}

function getMysqlConfig(includeDatabase = true) {
    const config = {
        host: cleanEnv(process.env.DB_HOST, 'localhost'),
        port: Number(cleanEnv(process.env.DB_PORT, '3306')),
        user: cleanEnv(process.env.DB_USER, 'root'),
        password: cleanEnv(process.env.DB_PASSWORD, ''),
        waitForConnections: true,
        connectionLimit: Number(cleanEnv(process.env.DB_POOL_LIMIT, '10')),
        queueLimit: 0,
        // Keep DATE columns as 'YYYY-MM-DD' strings so date comparisons match SQLite behavior
        dateStrings: true
    };

    if (includeDatabase) {
        config.database = cleanEnv(process.env.DB_NAME, 'productivity_db');
    }

    const useSSL =
        cleanEnv(process.env.DB_SSL).toLowerCase() === 'true' ||
        config.host.includes('tidbcloud.com') ||
        config.host.includes('aivencloud.com');

    if (useSSL) {
        config.ssl = {
            minVersion: 'TLSv1.2',
            rejectUnauthorized: cleanEnv(process.env.DB_SSL_REJECT_UNAUTHORIZED).toLowerCase() !== 'false'
        };
    }

    return config;
}

function getSQLiteDb() {
    if (!sqliteDb) {
        const sqlite3 = require('sqlite3').verbose();
        const dbPath = path.resolve(__dirname, '../../database/productivity.db');
        sqliteDb = new sqlite3.Database(dbPath);
    }
    return sqliteDb;
}

function getMySQLPool() {
    if (!mysqlPool) {
        const mysql = require('mysql2/promise');
        mysqlPool = mysql.createPool(getMysqlConfig(true));
    }
    return mysqlPool;
}

const runSQLiteQuery = (sql, params = []) => {
    const db = getSQLiteDb();
    return new Promise((resolve, reject) => {
        db.run(sql, sanitizeParams(params), function (err) {
            if (err) reject(err);
            else resolve({ id: this.lastID, changes: this.changes });
        });
    });
};

const getSQLiteQuery = (sql, params = []) => {
    const db = getSQLiteDb();
    return new Promise((resolve, reject) => {
        db.get(sql, sanitizeParams(params), (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

const allSQLiteQuery = (sql, params = []) => {
    const db = getSQLiteDb();
    return new Promise((resolve, reject) => {
        db.all(sql, sanitizeParams(params), (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

// Unified promise-based query helpers (SQLite + MySQL Connection Pool)
const runQuery = async (sql, params = []) => {
    const cleanParams = sanitizeParams(params);
    if (DB_DRIVER === 'mysql') {
        const pool = getMySQLPool();
        const [result] = await pool.execute(sql, cleanParams);
        return { id: result.insertId, changes: result.affectedRows };
    }

    return withSQLiteLock(() => runSQLiteQuery(sql, cleanParams));
};

const getQuery = async (sql, params = []) => {
    const cleanParams = sanitizeParams(params);
    if (DB_DRIVER === 'mysql') {
        const pool = getMySQLPool();
        const [rows] = await pool.execute(sql, cleanParams);
        return rows[0];
    }

    return withSQLiteLock(() => getSQLiteQuery(sql, cleanParams));
};

const allQuery = async (sql, params = []) => {
    const cleanParams = sanitizeParams(params);
    if (DB_DRIVER === 'mysql') {
        const pool = getMySQLPool();
        const [rows] = await pool.execute(sql, cleanParams);
        return rows;
    }

    return withSQLiteLock(() => allSQLiteQuery(sql, cleanParams));
};

/**
 * ACID Transaction Runner
 * Executes a callback within a managed database transaction.
 * Automatically commits on success, and rolls back on error.
 * Supports both MySQL connection pooling and SQLite.
 *
 * @param {Function} callback - async (tx) => { ... }
 */
const withTransaction = async (callback) => {
    if (DB_DRIVER === 'mysql') {
        const pool = getMySQLPool();
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        const tx = {
            runQuery: async (sql, params = []) => {
                const cleanParams = sanitizeParams(params);
                const [result] = await connection.execute(sql, cleanParams);
                return { id: result.insertId, changes: result.affectedRows };
            },
            getQuery: async (sql, params = []) => {
                const cleanParams = sanitizeParams(params);
                const [rows] = await connection.execute(sql, cleanParams);
                return rows[0];
            },
            allQuery: async (sql, params = []) => {
                const cleanParams = sanitizeParams(params);
                const [rows] = await connection.execute(sql, cleanParams);
                return rows;
            }
        };

        try {
            const result = await callback(tx);
            await connection.commit();
            return result;
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } else {
        return withSQLiteLock(async () => {
            await runSQLiteQuery('BEGIN TRANSACTION');
            const tx = {
                runQuery: runSQLiteQuery,
                getQuery: getSQLiteQuery,
                allQuery: allSQLiteQuery
            };
            try {
                const result = await callback(tx);
                await runSQLiteQuery('COMMIT');
                return result;
            } catch (err) {
                await runSQLiteQuery('ROLLBACK');
                throw err;
            }
        });
    }
};

async function createMySQLSchema() {
    const mysql = require('mysql2/promise');
    const dbName = cleanEnv(process.env.DB_NAME, 'productivity_db');
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        throw new Error(`Invalid DB_NAME: ${dbName}`);
    }

    // Ensure database exists on local or freshly provisioned MySQL instance
    const bootstrapConn = await mysql.createConnection(getMysqlConfig(false));
    try {
        await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    } finally {
        await bootstrapConn.end();
    }

    const statements = [
        `CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(150) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS goals (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            title VARCHAR(200) NOT NULL,
            description TEXT,
            target_date DATE NULL,
            priority VARCHAR(20) DEFAULT 'medium',
            available_hours_per_week INT DEFAULT 10,
            status VARCHAR(20) DEFAULT 'active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )`,
        `CREATE TABLE IF NOT EXISTS milestones (
            id INT AUTO_INCREMENT PRIMARY KEY,
            goal_id INT NOT NULL,
            title VARCHAR(200) NOT NULL,
            description TEXT,
            order_index INT DEFAULT 1,
            target_date DATE NULL,
            status VARCHAR(20) DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
        )`,
        `CREATE TABLE IF NOT EXISTS tasks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            goal_id INT NOT NULL,
            milestone_id INT NULL,
            title VARCHAR(200) NOT NULL,
            description TEXT,
            estimated_minutes INT DEFAULT 60,
            actual_minutes INT DEFAULT 0,
            priority VARCHAR(20) DEFAULT 'medium',
            status VARCHAR(20) DEFAULT 'pending',
            due_date DATE NULL,
            completed_at DATETIME NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE,
            FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE SET NULL
        )`,
        `CREATE TABLE IF NOT EXISTS progress_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            goal_id INT NOT NULL,
            task_id INT NULL,
            minutes_spent INT DEFAULT 0,
            log_date DATE NOT NULL,
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE,
            FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
        )`,
        `CREATE TABLE IF NOT EXISTS ai_proposals (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            goal_id INT NOT NULL,
            proposal_type VARCHAR(50) DEFAULT 'initial_plan',
            status VARCHAR(20) DEFAULT 'pending',
            raw_prompt TEXT,
            proposal_json LONGTEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
        )`,
        `CREATE TABLE IF NOT EXISTS user_preferences (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL UNIQUE,
            preferred_study_time VARCHAR(50) DEFAULT 'evening',
            daily_focus_hours INT DEFAULT 3,
            break_interval_minutes INT DEFAULT 45,
            theme VARCHAR(20) DEFAULT 'dark',
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )`,
        `CREATE TABLE IF NOT EXISTS streaks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL UNIQUE,
            current_streak INT DEFAULT 0,
            longest_streak INT DEFAULT 0,
            last_active_date DATE NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )`,
        `CREATE TABLE IF NOT EXISTS xp_events (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            task_id INT NULL,
            xp_amount INT NOT NULL,
            reason VARCHAR(100) NOT NULL,
            earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
        )`,
        `CREATE TABLE IF NOT EXISTS achievements (
            id INT AUTO_INCREMENT PRIMARY KEY,
            code VARCHAR(50) NOT NULL UNIQUE,
            title VARCHAR(100) NOT NULL,
            description VARCHAR(255) NOT NULL,
            xp_reward INT DEFAULT 50,
            icon VARCHAR(50) DEFAULT 'trophy'
        )`,
        `CREATE TABLE IF NOT EXISTS user_achievements (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            achievement_id INT NOT NULL,
            unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
            UNIQUE KEY user_ach (user_id, achievement_id)
        )`
    ];

    for (const stmt of statements) {
        await runQuery(stmt);
    }

    const indexStatements = [
        'CREATE INDEX idx_goals_user ON goals(user_id)',
        'CREATE INDEX idx_tasks_goal ON tasks(goal_id)',
        'CREATE INDEX idx_tasks_milestone ON tasks(milestone_id)',
        'CREATE INDEX idx_tasks_status ON tasks(status)',
        'CREATE INDEX idx_tasks_due_date ON tasks(due_date)',
        'CREATE INDEX idx_progress_logs_user ON progress_logs(user_id)',
        'CREATE INDEX idx_ai_proposals_goal ON ai_proposals(goal_id)',
        // Performance Composite Indexes
        'CREATE INDEX idx_tasks_goal_status ON tasks(goal_id, status)',
        'CREATE INDEX idx_xp_events_user_task ON xp_events(user_id, task_id)',
        'CREATE INDEX idx_ai_proposals_user_status ON ai_proposals(user_id, status)',
        'CREATE INDEX idx_progress_logs_user_goal ON progress_logs(user_id, goal_id, log_date)'
    ];

    for (const idxStmt of indexStatements) {
        try {
            await runQuery(idxStmt);
        } catch (err) {
            // Ignore ER_DUP_KEYNAME (1061) when index already exists
            if (err.errno !== 1061) throw err;
        }
    }
}

async function createSQLiteSchema() {
    await runQuery('PRAGMA foreign_keys = ON;');

    await runQuery(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS goals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            target_date TEXT,
            priority TEXT DEFAULT 'medium',
            available_hours_per_week INTEGER DEFAULT 10,
            status TEXT DEFAULT 'active',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS milestones (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            goal_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            order_index INTEGER DEFAULT 1,
            target_date TEXT,
            status TEXT DEFAULT 'pending',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            goal_id INTEGER NOT NULL,
            milestone_id INTEGER,
            title TEXT NOT NULL,
            description TEXT,
            estimated_minutes INTEGER DEFAULT 60,
            actual_minutes INTEGER DEFAULT 0,
            priority TEXT DEFAULT 'medium',
            status TEXT DEFAULT 'pending',
            due_date TEXT,
            completed_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE,
            FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE SET NULL
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS progress_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            goal_id INTEGER NOT NULL,
            task_id INTEGER,
            minutes_spent INTEGER DEFAULT 0,
            log_date TEXT NOT NULL,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE,
            FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS ai_proposals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            goal_id INTEGER NOT NULL,
            proposal_type TEXT DEFAULT 'initial_plan',
            status TEXT DEFAULT 'pending',
            raw_prompt TEXT,
            proposal_json TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS user_preferences (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL UNIQUE,
            preferred_study_time TEXT DEFAULT 'evening',
            daily_focus_hours INTEGER DEFAULT 3,
            break_interval_minutes INTEGER DEFAULT 45,
            theme TEXT DEFAULT 'dark',
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS streaks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL UNIQUE,
            current_streak INTEGER DEFAULT 0,
            longest_streak INTEGER DEFAULT 0,
            last_active_date TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS xp_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            task_id INTEGER,
            xp_amount INTEGER NOT NULL,
            reason TEXT NOT NULL,
            earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS achievements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            xp_reward INTEGER DEFAULT 50,
            icon TEXT DEFAULT 'trophy'
        );
    `);

    await runQuery(`
        CREATE TABLE IF NOT EXISTS user_achievements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            achievement_id INTEGER NOT NULL,
            unlocked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
            UNIQUE(user_id, achievement_id)
        );
    `);

    const indexStatements = [
        'CREATE INDEX IF NOT EXISTS idx_goals_user ON goals(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_tasks_goal ON tasks(goal_id)',
        'CREATE INDEX IF NOT EXISTS idx_tasks_milestone ON tasks(milestone_id)',
        'CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status)',
        'CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date)',
        'CREATE INDEX IF NOT EXISTS idx_progress_logs_user ON progress_logs(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_ai_proposals_goal ON ai_proposals(goal_id)',
        'CREATE INDEX IF NOT EXISTS idx_tasks_goal_status ON tasks(goal_id, status)',
        'CREATE INDEX IF NOT EXISTS idx_xp_events_user_task ON xp_events(user_id, task_id)',
        'CREATE INDEX IF NOT EXISTS idx_ai_proposals_user_status ON ai_proposals(user_id, status)',
        'CREATE INDEX IF NOT EXISTS idx_progress_logs_user_goal ON progress_logs(user_id, goal_id, log_date)'
    ];

    for (const indexStatement of indexStatements) {
        await runQuery(indexStatement);
    }
}

// Initialize schema and seed baseline data
const initDB = async () => {
    if (DB_DRIVER === 'mysql') {
        // Fast-path check for serverless cold starts: skip 25+ DDL queries if schema + seed exist
        try {
            const [readyRows] = await getMySQLPool().execute(
                `SELECT
                    (SELECT COUNT(*) FROM information_schema.tables
                     WHERE table_schema = DATABASE()
                       AND table_name IN ('users', 'goals', 'milestones', 'tasks', 'progress_logs',
                                          'ai_proposals', 'user_preferences', 'streaks', 'xp_events',
                                          'achievements', 'user_achievements')) AS table_cnt,
                    (SELECT COUNT(DISTINCT index_name) FROM information_schema.statistics
                     WHERE table_schema = DATABASE()
                       AND index_name IN ('idx_goals_user', 'idx_tasks_goal', 'idx_tasks_milestone',
                                          'idx_tasks_status', 'idx_tasks_due_date', 'idx_progress_logs_user',
                                          'idx_ai_proposals_goal', 'idx_tasks_goal_status',
                                          'idx_xp_events_user_task', 'idx_ai_proposals_user_status',
                                          'idx_progress_logs_user_goal')) AS index_cnt,
                    (SELECT COUNT(*) FROM achievements) AS ach_cnt,
                    (SELECT COUNT(*) FROM users WHERE email = ?) AS user_cnt`,
                ['madhav@example.com']
            );
            if (readyRows[0] &&
                Number(readyRows[0].table_cnt) === 11 &&
                Number(readyRows[0].index_cnt) === 11 &&
                Number(readyRows[0].ach_cnt) > 0 &&
                Number(readyRows[0].user_cnt) > 0) {
                return;
            }
        } catch (_) {
            // Schema or DB not initialized yet -> fall through to createMySQLSchema()
        }
        await createMySQLSchema();
    } else {
        await createSQLiteSchema();
    }

    // Seed Achievements if not exist
    const achievementCount = await getQuery('SELECT COUNT(*) as count FROM achievements');
    if (achievementCount && Number(achievementCount.count) === 0) {
        const defaultAchievements = [
            ['first_goal', 'Architect', 'Created your very first goal', 50, 'target'],
            ['first_task', 'Action Hero', 'Completed your first planned task', 30, 'check-circle'],
            ['streak_3', 'On Fire', 'Maintained a 3-day execution streak', 100, 'flame'],
            ['adaptive_replan', 'Agile Mindset', 'Reviewed and approved an AI Replan', 75, 'refresh-cw'],
            ['milestone_done', 'Milestone Crusher', 'Completed an entire milestone', 150, 'zap']
        ];
        for (const ach of defaultAchievements) {
            await runQuery(
                'INSERT INTO achievements (code, title, description, xp_reward, icon) VALUES (?, ?, ?, ?, ?)',
                ach
            );
        }
    }

    // Seed Demo User (Madhav Arora - from project synopsis)
    const demoUser = await getQuery('SELECT * FROM users WHERE email = ?', ['madhav@example.com']);
    if (!demoUser) {
        const hashedPassword = await bcrypt.hash('password123', 10);
        const result = await runQuery(
            'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
            ['Madhav Arora', 'madhav@example.com', hashedPassword]
        );
        const userId = result.id;

        await runQuery(
            'INSERT INTO streaks (user_id, current_streak, longest_streak, last_active_date) VALUES (?, ?, ?, ?)',
            [userId, 4, 7, new Date().toISOString().split('T')[0]]
        );

        await runQuery(
            'INSERT INTO user_preferences (user_id, preferred_study_time, daily_focus_hours) VALUES (?, ?, ?)',
            [userId, 'evening', 4]
        );

        await runQuery(
            'INSERT INTO xp_events (user_id, xp_amount, reason) VALUES (?, ?, ?)',
            [userId, 100, 'Welcome to AI Productivity System!']
        );
    }
};

const closeDB = async () => {
    if (mysqlPool) {
        await mysqlPool.end();
        mysqlPool = null;
    }
    if (sqliteDb) {
        await new Promise((resolve) => sqliteDb.close(() => resolve()));
        sqliteDb = null;
    }
};

module.exports = {
    DB_DRIVER,
    runQuery,
    getQuery,
    allQuery,
    withTransaction,
    initDB,
    closeDB
};
