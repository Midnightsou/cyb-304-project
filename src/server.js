// PHASE 1 — plain HTTP, no TLS
// TLS 1.3 gets added in Phase 5
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const config = require('./config/env');
const logger = require('./utils/logger');

async function start() {
  await connectDB();

  const server = http.createServer(app);

  server.listen(config.port, () => {
    logger.info(`[SERVER] Running on http://localhost:${config.port}`);
    logger.info(`[SERVER] Environment: ${config.nodeEnv}`);
    logger.warn('[SERVER] Phase 1 — plain HTTP, no TLS, no OAuth. Intentionally insecure baseline.');
  });
}

start().catch((err) => {
  console.error('[SERVER] Failed to start:', err.message);
  process.exit(1);
});