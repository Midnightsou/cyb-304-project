const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');
const connectDB = require('../src/config/db');
const Location = require('../src/models/Location');

const CITY_ANCHORS = [
  { city: 'Lagos', lat: 6.5244, lng: 3.3792 },
  { city: 'Abuja', lat: 9.0765, lng: 7.3986 },
  { city: 'Kano', lat: 12.0022, lng: 8.5920 },
  { city: 'Ibadan', lat: 7.3775, lng: 3.9470 },
  { city: 'Port Harcourt', lat: 4.8156, lng: 7.0498 },
];

const RECORDS_PER_CITY = 1000; // 5 cities x 1000 = 5,000 total simulated records
const JITTER_DEGREES = 0.3; // roughly +/- 30km spread around each anchor
const RISK_LEVELS = ['low', 'medium', 'high'];

function jitter(value) {
  return value + (Math.random() * 2 - 1) * JITTER_DEGREES;
}

function buildLocationDoc(anchor) {
  return {
    city: anchor.city,
    area: `${faker.location.street()} Area`,
    location: {
      type: 'Point',
      // GeoJSON order is [lng, lat] — matches the note in Location.js
      coordinates: [jitter(anchor.lng), jitter(anchor.lat)],
    },
    population: faker.number.int({ min: 5000, max: 250000 }),
    risk_level: faker.helpers.arrayElement(RISK_LEVELS),
  };
}

async function seed() {
  await connectDB();

  const existingCount = await Location.countDocuments();
  console.log(`[SEED] Found ${existingCount} existing location records, clearing...`);
  await Location.deleteMany({});

  const documents = [];
  for (const anchor of CITY_ANCHORS) {
    for (let i = 0; i < RECORDS_PER_CITY; i++) {
      documents.push(buildLocationDoc(anchor));
    }
  }

  console.log(`[SEED] Inserting ${documents.length} simulated location records...`);
  await Location.insertMany(documents);

  const finalCount = await Location.countDocuments();
  console.log(`[SEED] Done. Total records in database: ${finalCount}`);

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(`[SEED] Failed: ${err.message}`);
  process.exit(1);
});