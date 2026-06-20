const Joi = require('joi');
const logger = require('../utils/logger');

const boundingBoxSchema = Joi.object({
  min_lat: Joi.number().min(-90).max(90).required().messages({
    'number.base': 'min_lat must be a number',
    'number.min': 'min_lat must be >= -90',
    'number.max': 'min_lat must be <= 90',
    'any.required': 'min_lat is required',
  }),
  max_lat: Joi.number().min(-90).max(90).required().messages({
    'number.base': 'max_lat must be a number',
    'number.min': 'max_lat must be >= -90',
    'number.max': 'max_lat must be <= 90',
    'any.required': 'max_lat is required',
  }),
  min_lng: Joi.number().min(-180).max(180).required().messages({
    'number.base': 'min_lng must be a number',
    'number.min': 'min_lng must be >= -180',
    'number.max': 'min_lng must be <= 180',
    'any.required': 'min_lng is required',
  }),
  max_lng: Joi.number().min(-180).max(180).required().messages({
    'number.base': 'max_lng must be a number',
    'number.min': 'max_lng must be >= -180',
    'number.max': 'max_lng must be <= 180',
    'any.required': 'max_lng is required',
  }),
})
  // these two rules enforce ordering — a box where min > max is nonsense
  // and would silently return wrong results without this check
  .custom((value, helpers) => {
    if (value.min_lat >= value.max_lat) {
      return helpers.error('any.invalid', {
        message: 'min_lat must be less than max_lat',
      });
    }
    if (value.min_lng >= value.max_lng) {
      return helpers.error('any.invalid', {
        message: 'min_lng must be less than max_lng',
      });
    }
    return value;
  });

function validateBoundingBox(req, res, next) {
  const { error, value } = boundingBoxSchema.validate(req.query, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    const messages = error.details.map((d) => d.message);

    logger.warn('Bounding box validation failed', {
      ip: req.ip,
      query: req.query,
      errors: messages,
      clientId: req.client?.sub || 'unknown',
    });

    return res.status(400).json({
      error: 'invalid_bounding_box',
      error_description: 'One or more bounding box parameters are invalid',
      details: messages,
    });
  }

  req.query = value;
  next();
}

module.exports = { validateBoundingBox };