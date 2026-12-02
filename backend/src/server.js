require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB, closeDB, DB_DRIVER } = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const goalRoutes = require('./routes/goalRoutes');
const taskRoutes = require('./routes/taskRoutes');
const aiRoutes = require('./routes/aiRoutes');
const progressRoutes = require('./routes/progressRoutes');
const gamificationRoutes = require('./routes/gamificationRoutes');
const { checkAIStatus } = require('./services/aiAdapter');

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);

// Production CORS Lock: Allow only trusted frontend origins
const allowedLocalOrigins = new Set([
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173'
]);

const customOrigin = process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.trim() : null;

app.use(cors({
    origin: (origin, callback) => {
        // Allow same-origin / server-to-server / health check requests with no Origin header
        if (!origin) return callback(null, true);
        if (allowedLocalOrigins.has(origin)) return callback(null, true);
        if (customOrigin && origin === customOrigin) return callback(null, true);
        // Allow our Vercel production & preview deployments
        if (/^https:\/\/[a-z0-9-]+(?:-[a-z0-9-]+)*\.vercel\.app$/i.test(origin)) {
            return callback(null, true);
        }
        return callback(new Error(`CORS Policy: Origin "${origin}" is not authorized.`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Request logger for debugging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString().split('T')[1].slice(0, 8)}] ${req.method} ${req.url}`);
    next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        system: 'Personal Productivity and Goal Planning Management System',
        version: '1.0.0-prototype',
        timestamp: new Date().toISOString()
    });
});

// Lazy DB init for serverless environments (e.g., Vercel)
let dbInitPromise = null;
const ensureDB = (req, res, next) => {
    if (!dbInitPromise) {
        dbInitPromise = initDB().catch(err => {
            dbInitPromise = null;
            throw err;
        });
    }
    dbInitPromise.then(() => next()).catch(next);
};

// Mount Routes
app.use('/api/auth', ensureDB, authRoutes);
app.use('/api/goals', ensureDB, goalRoutes);
app.use('/api/tasks', ensureDB, taskRoutes);
app.use('/api/ai', ensureDB, aiRoutes);
app.use('/api/progress', ensureDB, progressRoutes);
app.use('/api/gamification', ensureDB, gamificationRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled Application Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error'
    });
});

// Start local HTTP server only when executed directly (not when imported by Vercel)
if (require.main === module) {
    dbInitPromise = initDB();
    dbInitPromise.then(() => {
        console.log(`Database initialized successfully (${DB_DRIVER.toUpperCase()}).`);
        const server = app.listen(PORT, () => {
            console.log(`Productivity API server running on port ${PORT}`);
            checkAIStatus().then(status => {
                console.log(`[AI Engine] Active Provider: ${status.activeProvider.toUpperCase()}`);
                if (status.groq && status.groq.configured) {
                    console.log(`[Groq API] Authorized: ${status.groq.online ? '✅ YES' : '❌ NO'}`);
                    if (status.groq.availableModels && status.groq.availableModels.length > 0) {
                        console.log(`[Groq API] Authorized Models (${status.groq.availableModels.length}):\n -> ${status.groq.availableModels.join('\n -> ')}`);
                    }
                }
            }).catch(e => console.warn('AI status check failed:', e.message));
        });
        server.setTimeout(180000); // 180s timeout for local LLM CPU inference

        const shutdown = async (signal) => {
            console.log(`\n[${signal}] Closing server and database connections...`);
            server.close(async () => {
                await closeDB();
                process.exit(0);
            });
        };
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    }).catch(err => {
        console.error('Fatal Database Initialization Error:', err);
        process.exit(1);
    });
}

module.exports = app;
