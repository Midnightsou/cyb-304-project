const locationService = require('../services/location.service');
const logger = require('../utils/logger');

async function searchRadius(req, res) {
  try {
    const { lat, lng, radius } = req.query;

    // PHASE 1 — NO VALIDATION INTENTIONALLY
    // coordinates are passed raw into the service
    // Attack 2 will exploit exactly this
    const results = await locationService.searchByRadius({
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      radius: parseFloat(radius) || 10,
    });

    logger.info('searchRadius', {
      ip: req.ip,
      query: req.query,
      resultsCount: results.length,
    });

    return res.json({ success: true, count: results.length, data: results });
  } catch (err) {
    logger.error('searchRadius failed', { message: err.message });
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function searchBoundingBox(req, res) {
  try {
    const { min_lat, max_lat, min_lng, max_lng } = req.query;

    // PHASE 1 — NO VALIDATION INTENTIONALLY
    const results = await locationService.searchByBoundingBox({
      min_lat: parseFloat(min_lat),
      max_lat: parseFloat(max_lat),
      min_lng: parseFloat(min_lng),
      max_lng: parseFloat(max_lng),
    });

    logger.info('searchBoundingBox', {
      ip: req.ip,
      query: req.query,
      resultsCount: results.length,
    });

    return res.json({ success: true, count: results.length, data: results });
  } catch (err) {
    logger.error('searchBoundingBox failed', { message: err.message });
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function getStats(req, res) {
  try {
    const stats = await locationService.getStats();

    logger.info('getStats', { ip: req.ip });

    return res.json({ success: true, data: stats });
  } catch (err) {
    logger.error('getStats failed', { message: err.message });
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = { searchRadius, searchBoundingBox, getStats };