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
    logger.info(`[SERVER] Running on https://localhost:${config.port}`);
    logger.info(`[SERVER] Environment: ${config.nodeEnv}`);
    logger.info('[SERVER] TLS 1.3 enforced — HTTP is no longer accepted');
  });
}

start().catch((err) => {
  console.error('[SERVER] Failed to start:', err.message);
  process.exit(1);
});