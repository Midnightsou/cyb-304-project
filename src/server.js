const https = require('https');
const fs = require('fs');
const app = require('./app');
const connectDB = require('./config/db');
const config = require('./config/env');
const logger = require('./utils/logger');

async function start() {
  await connectDB();

  const tlsOptions = {
    key: fs.readFileSync(config.tlsKeyPath),
    cert: fs.readFileSync(config.tlsCertPath),
    minVersion: 'TLSv1.3',
    maxVersion: 'TLSv1.3',
  };

  const server = https.createServer(tlsOptions, app);

  server.listen(config.port, () => {
    logger.info('[SERVER] OAuth 2.0 + JWT auth active');
    logger.info('[SERVER] TLS 1.3 enforced');
    logger.info('[SERVER] Rate limiting, input validation, and request logging active');
  });
}

start().catch((err) => {
  console.error('[SERVER] Failed to start:', err.message);
  process.exit(1);
});