const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const clientSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, unique: true },
    clientSecretHash: { type: String, required: true },
    name: { type: String, required: true },
    scopes: {
      type: [String],
      enum: ['location:read', 'location:stats'],
      default: [],
    },
  },
  { timestamps: true }
);

clientSchema.methods.compareSecret = async function (candidateSecret) {
  return bcrypt.compare(candidateSecret, this.clientSecretHash);
};

clientSchema.statics.hashSecret = async function (plainSecret) {
  const saltRounds = 10;
  return bcrypt.hash(plainSecret, saltRounds);
};

module.exports = mongoose.model('Client', clientSchema);