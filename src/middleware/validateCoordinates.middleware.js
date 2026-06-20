const Joi = require('joi');
const logger = require('../utils/logger');

const coordinateSchema = Joi.object({
  lat: Joi.number().min(-90).max(90).required().messages({
    'number.base': 'lat must be a number',
    'number.min': 'lat must be >= -90',
    'number.max': 'lat must be <= 90',
    'any.required': 'lat is required',
  }),
  lng: Joi.number().min(-180).max(180).required().messages({
    'number.base': 'lng must be a number',
    'number.min': 'lng must be >= -180',
    'number.max': 'lng must be <= 180',
    'any.required': 'lng is required',
  }),
  radius: Joi.number().min(0.1).max(500).default(10).messages({
    'number.base': 'radius must be a number',
    'number.min': 'radius must be >= 0.1 km',
    'number.max': 'radius must be <= 500 km',
  }),
});

function validateCoordinates(req, res, next) {
  const { error, value } = coordinateSchema.validate(req.query, {
    abortEarly: false,   // return all errors at once, not just the first
    stripUnknown: true,  // drop any extra query params silently
    convert: true,       // coerce string query params to numbers
  });

  if (error) {
    const messages = error.details.map((d) => d.message);

    logger.warn('Coordinate validation failed', {
      ip: req.ip,
      query: req.query,
      errors: messages,
      clientId: req.client?.sub || 'unknown',
    });

    return res.status(400).json({
      error: 'invalid_coordinates',
      error_description: 'One or more coordinate parameters are invalid',
      details: messages,
    });
  }

  // replace req.query with the validated + coerced values
  req.query = value;
  next();
}

module.exports = { validateCoordinates };