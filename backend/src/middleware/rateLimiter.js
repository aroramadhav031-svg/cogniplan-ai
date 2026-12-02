/**
 * Lightweight zero-dependency IP Rate Limiter for Express & Vercel Serverless.
 * Protects public auth routes (brute-force) and AI LLM routes (quota abuse).
 */
function createRateLimiter({ windowMs = 15 * 60 * 1000, maxRequests = 20, message = 'Too many requests, please try again later.' } = {}) {
    const store = new Map();

    // Periodically purge expired buckets to prevent memory growth
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [key, record] of store.entries()) {
            if (now > record.resetTime) {
                store.delete(key);
            }
        }
    }, windowMs);

    if (cleanupTimer.unref) {
        cleanupTimer.unref();
    }

    return (req, res, next) => {
        const forwarded = req.headers['x-forwarded-for'];
        const clientIp = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null) || req.ip || 'unknown';
        const key = `${clientIp}:${req.baseUrl}${req.path}`;
        const now = Date.now();

        let record = store.get(key);
        if (!record || now > record.resetTime) {
            record = { count: 1, resetTime: now + windowMs };
            store.set(key, record);
        } else {
            record.count += 1;
        }

        const remaining = Math.max(0, maxRequests - record.count);
        res.setHeader('X-RateLimit-Limit', maxRequests);
        res.setHeader('X-RateLimit-Remaining', remaining);

        if (record.count > maxRequests) {
            const retryAfterSec = Math.ceil((record.resetTime - now) / 1000);
            res.setHeader('Retry-After', retryAfterSec);
            return res.status(429).json({
                error: `${message} (Retry in ${retryAfterSec}s)`
            });
        }

        next();
    };
}

const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 25,
    message: 'Too many authentication attempts. Please wait a few minutes.'
});

const aiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 15,
    message: 'AI generation rate limit reached. Please wait a few minutes before generating another plan.'
});

module.exports = {
    createRateLimiter,
    authLimiter,
    aiLimiter
};
