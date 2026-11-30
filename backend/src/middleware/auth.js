const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'productivity-secret-key-2026-industrial-training';

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Access denied. No valid token provided.' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded; // { id, email, name }
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
};

module.exports = {
    authMiddleware,
    JWT_SECRET
};
