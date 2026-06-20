const express = require('express');
const router = express.Router();
const locationController = require('../controllers/location.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { validateCoordinates } = require('../middleware/validateCoordinates.middleware');
const { validateBoundingBox } = require('../middleware/validateBoundingBox.middleware');
const { locationRateLimiter } = require('../middleware/rateLimiter.middleware');

// middleware order:
// 1. verify JWT + scope
// 2. rate limit (keyed on authenticated client_id)
// 3. validate input
// 4. controller
router.get('/search',
  requireAuth('location:read'),
  locationRateLimiter,
  validateCoordinates,
  locationController.searchRadius
);

router.get('/search/bbox',
  requireAuth('location:read'),
  locationRateLimiter,
  validateBoundingBox,
  locationController.searchBoundingBox
);

router.get('/stats',
  requireAuth('location:stats'),
  locationRateLimiter,
  locationController.getStats
);

module.exports = router;