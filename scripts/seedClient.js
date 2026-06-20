const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Client = require('../src/models/Client');

// These are the credentials your attack scripts and Postman
// will use. The secret is stored as a bcrypt hash in the DB —
// the plaintext here is what you'd use as client_secret in requests.
const TEST_CLIENTS = [
  {
    clientId: 'logistics-client',
    plainSecret: 'logistics-secret-2024',
    name: 'Logistics Company App',
    scopes: ['location:read', 'location:stats'],
  },
  {
    clientId: 'readonly-client',
    plainSecret: 'readonly-secret-2024',
    name: 'Read Only App',
    scopes: ['location:read'],
  },
];

async function seedClients() {
  await connectDB();

  for (const c of TEST_CLIENTS) {
    const exists = await Client.findOne({ clientId: c.clientId });
    if (exists) {
      console.log(`[SEED] Client already exists: ${c.clientId}, skipping`);
      continue;
    }

    const secretHash = await Client.hashSecret(c.plainSecret);
    await Client.create({
      clientId: c.clientId,
      clientSecretHash: secretHash,
      name: c.name,
      scopes: c.scopes,
    });

    console.log(`[SEED] Created client: ${c.clientId}`);
    console.log(`       plain secret : ${c.plainSecret}`);
    console.log(`       scopes        : ${c.scopes.join(', ')}`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

seedClients().catch((err) => {
  console.error('[SEED] Failed:', err.message);
  process.exit(1);
});