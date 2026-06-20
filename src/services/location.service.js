const Location = require('../models/Location');

async function searchByRadius({ lat, lng, radius }) {
  // radius param is in km — convert to metres for MongoDB
  const radiusInMetres = radius * 1000;

  const results = await Location.find({
    location: {
      $nearSphere: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat], // GeoJSON: [lng, lat]
        },
        $maxDistance: radiusInMetres,
      },
    },
  }).limit(50);

  return results;
}

async function searchByBoundingBox({ min_lat, max_lat, min_lng, max_lng }) {
  const results = await Location.find({
    location: {
      $geoWithin: {
        $box: [
          [min_lng, min_lat], // bottom-left corner [lng, lat]
          [max_lng, max_lat], // top-right corner   [lng, lat]
        ],
      },
    },
  }).limit(50);

  return results;
}

async function getStats() {
  const [total, byCity, byRisk] = await Promise.all([
    Location.countDocuments(),
    Location.aggregate([
      { $group: { _id: '$city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Location.aggregate([
      { $group: { _id: '$risk_level', count: { $sum: 1 } } },
    ]),
  ]);

  return { total, byCity, byRisk };
}

module.exports = { searchByRadius, searchByBoundingBox, getStats };