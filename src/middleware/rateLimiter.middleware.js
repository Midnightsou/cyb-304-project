const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');
const config = require('../config/env');

const locationRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,

  // suppress the IPv6 IP fallback warning — we always have a client_id
  // from the JWT so the fallback to raw IP never actually fires in practice
  validate: { keyGenerator: false },

  keyGenerator: (req) => {
    const key = req.client?.sub || req.ip;
    logger.info('Rate limiter key', { key, clientId: req.client?.sub, ip: req.ip });
    return key;
  },

  handler: (req, res, options) => {
    logger.warn('Rate limit exceeded', {
      clientId: req.client?.sub || 'unknown',
      ip: req.ip,
      url: req.url,
      limit: options.max,
      windowMs: options.windowMs,
    });

    return res.status(429).json({
      error: 'rate_limit_exceeded',
      error_description: `Too many requests. Limit is ${options.max} requests per ${options.windowMs / 1000}s window.`,
      retry_after_seconds: Math.ceil(options.windowMs / 1000),
    });
  },
});

module.exports = { locationRateLimiter };