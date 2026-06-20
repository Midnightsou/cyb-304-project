const mongoose = require('mongoose');
const config = require('./env');

async function connectDB() {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log(`[DB] Connected to MongoDB at ${config.mongodbUri}`);
  } catch (err) {
    console.error(`[DB] Connection failed: ${err.message}`);
    process.exit(1);
  }
}

module.exports = connectDB;