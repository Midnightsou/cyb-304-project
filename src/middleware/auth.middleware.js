const tokenService = require('../services/token.service');
const logger = require('../utils/logger');

// factory function — call with the required scope string
// e.g. requireAuth('location:read')
function requireAuth(requiredScope) {
  return (req, res, next) => {
    try {
      const authHeader = req.headers['authorization'];

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          error: 'unauthorized',
          error_description: 'Missing or malformed Authorization header',
        });
      }

      const token = authHeader.split(' ')[1];
      const payload = tokenService.verifyToken(token);

      // check the token carries the required scope
      const tokenScopes = payload.scope ? payload.scope.split(' ') : [];
      if (requiredScope && !tokenScopes.includes(requiredScope)) {
        logger.warn('Scope check failed', {
          clientId: payload.sub,
          required: requiredScope,
          has: tokenScopes,
          ip: req.ip,
        });
        return res.status(403).json({
          error: 'forbidden',
          error_description: `Required scope: ${requiredScope}`,
        });
      }

      // attach decoded payload to request for downstream use
      req.client = payload;
      next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          error: 'token_expired',
          error_description: 'Access token has expired',
        });
      }
      return res.status(401).json({
        error: 'invalid_token',
        error_description: 'Token verification failed',
      });
    }
  };
}

module.exports = { requireAuth };