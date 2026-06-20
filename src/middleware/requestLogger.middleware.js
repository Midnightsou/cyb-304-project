const logger = require('../utils/logger');

function requestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      clientId: req.client?.sub || 'unauthenticated',
    };

    if (res.statusCode >= 400) {
      logger.warn('request completed with error', logData);
    } else {
      logger.info('request completed', logData);
    }
  });

  next();
}

module.exports = { requestLogger };