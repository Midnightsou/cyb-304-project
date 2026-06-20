const express = require('express');
const helmet = require('helmet');
const { requestLogger } = require('./middleware/requestLogger.middleware');
const routes = require('./routes/index');

const app = express();

app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(requestLogger);
app.use('/api', routes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

// global error handler
app.use((err, req, res, next) => {
  const logger = require('./utils/logger');
  logger.error('unhandled error', { message: err.message, stack: err.stack });
  res.status(500).json({ success: false, error: 'Internal server error' });
});

module.exports = app;