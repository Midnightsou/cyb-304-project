const express = require('express');
const router = express.Router();

const oauthRoutes = require('./oauth.routes');
const locationRoutes = require('./location.routes');

router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/oauth', oauthRoutes);
router.use('/location', locationRoutes);

module.exports = router;