const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');
const config = require('../config/env');

const locationRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,       // 60000ms = 1 minute window
  max: config.rateLimitMaxRequests,         // 50 requests per window
  standardHeaders: true,                    // return RateLimit-* headers
  legacyHeaders: false,

  // key by authenticated client_id rather than IP
  // IP-based limiting is trivially bypassed by rotating IPs
  // client_id is tied to the JWT so it can't be faked without a valid token
  keyGenerator: (req) => {
    return req.client?.sub || req.ip;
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