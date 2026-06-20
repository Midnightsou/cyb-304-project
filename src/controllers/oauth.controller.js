const Client = require('../models/Client');
const tokenService = require('../services/token.service');
const logger = require('../utils/logger');
const config = require('../config/env');

async function issueToken(req, res) {
  try {
    const { client_id, client_secret, grant_type, scope } = req.body;

    // must be client_credentials grant
    if (grant_type !== 'client_credentials') {
      return res.status(400).json({
        error: 'unsupported_grant_type',
        error_description: 'Only client_credentials grant is supported',
      });
    }

    if (!client_id || !client_secret) {
      return res.status(400).json({
        error: 'invalid_request',
        error_description: 'client_id and client_secret are required',
      });
    }

    // look up the client
    const client = await Client.findOne({ clientId: client_id });
    if (!client) {
      logger.warn('OAuth token request — unknown client_id', { client_id, ip: req.ip });
      return res.status(401).json({
        error: 'invalid_client',
        error_description: 'Unknown client',
      });
    }

    // verify secret against stored hash
    const secretValid = await client.compareSecret(client_secret);
    if (!secretValid) {
      logger.warn('OAuth token request — bad client_secret', { client_id, ip: req.ip });
      return res.status(401).json({
        error: 'invalid_client',
        error_description: 'Invalid client credentials',
      });
    }

    // resolve requested scopes — only grant what client is allowed to have
    const requestedScopes = scope ? scope.split(' ') : client.scopes;
    const grantedScopes = requestedScopes.filter((s) => client.scopes.includes(s));

    if (grantedScopes.length === 0) {
      return res.status(403).json({
        error: 'insufficient_scope',
        error_description: 'Client has no valid scopes for this request',
      });
    }

    const token = tokenService.generateToken({
      clientId: client.clientId,
      scopes: grantedScopes,
    });

    logger.info('OAuth token issued', {
      client_id,
      scopes: grantedScopes,
      ip: req.ip,
    });

    return res.json({
      access_token: token,
      token_type: 'Bearer',
      expires_in: config.jwtExpiresIn,
      scope: grantedScopes.join(' '),
    });
  } catch (err) {
    logger.error('issueToken failed', { message: err.message });
    return res.status(500).json({ error: 'server_error' });
  }
}

module.exports = { issueToken };