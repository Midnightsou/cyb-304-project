const express = require('express');
const helmet = require('helmet');
const logger = require('./utils/logger');

const routes = require('./routes/index');

const app = express();

app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// basic request logging
app.use((req, res, next) => {
  logger.info('incoming request', {
    method: req.method,
    url: req.url,
    ip: req.ip,
  });
  next();
});

app.use('/api', routes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

// global error handler
app.use((err, req, res, next) => {
  logger.error('unhandled error', { message: err.message, stack: err.stack });
  res.status(500).json({ success: false, error: 'Internal server error' });
});

module.exports = app;