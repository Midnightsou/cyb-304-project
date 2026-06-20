const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, required: true },
    area: { type: String, required: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        // GeoJSON order is [longitude, latitude] — opposite of how
        // we normally say "lat, lng" out loud. This trips people up
        // constantly, flagging it here so it's not a mystery bug later.
        type: [Number],
        required: true,
      },
    },
    population: { type: Number, required: true },
    risk_level: {
      type: String,
      enum: ['low', 'medium', 'high'],
      required: true,
    },
  },
  { timestamps: true }
);

locationSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Location', locationSchema);