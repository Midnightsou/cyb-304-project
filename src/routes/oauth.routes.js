const express = require('express');
const router = express.Router();
const oauthController = require('../controllers/oauth.controller');

// POST /api/oauth/token
router.post('/token', oauthController.issueToken);

module.exports = router;