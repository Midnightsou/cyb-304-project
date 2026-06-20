const jwt = require('jsonwebtoken');
const config = require('../config/env');

function generateToken({ clientId, scopes }) {
  const payload = {
    sub: clientId,
    scope: scopes.join(' '),
    iss: 'secure-geo-gateway',
  };

  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function verifyToken(token) {
  // throws if invalid or expired — caller handles the error
  return jwt.verify(token, config.jwtSecret);
}

module.exports = { generateToken, verifyToken };