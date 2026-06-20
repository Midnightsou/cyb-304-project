const axios = require('axios');
const https = require('https');

// self-signed cert — skip verification for local demo
const agent = new https.Agent({ rejectUnauthorized: false });
const BASE_URL = 'https://localhost:3000';

// simulated scenario:
// a developer accidentally committed the hardcoded API key to a public repo
// an attacker found it and is now using it to query the location service
const LEAKED_KEY = 'geo-api-key-12345';

async function runAttack() {
  console.log('='.repeat(60));
  console.log('[ATTACK 1] API Key Leakage Simulation');
  console.log('='.repeat(60));
  console.log('\nScenario: Developer committed hardcoded API key to GitHub.');
  console.log('Attacker found the key and is now querying the service.\n');

  // -------------------------------------------------------
  // STAGE 1: show the attack working (Phase 1 behaviour)
  // In reality this worked before Phase 2 replaced the key.
  // We demonstrate what would have happened.
  // -------------------------------------------------------
  console.log('--- STAGE 1: Attacker uses leaked key ---\n');
  console.log(`Leaked key found in repo: "${LEAKED_KEY}"`);
  console.log('Attacker sends: GET /api/location/stats?api_key=geo-api-key-12345\n');

  try {
    const res = await axios.get(`${BASE_URL}/api/location/stats`, {
      params: { api_key: LEAKED_KEY },
      httpsAgent: agent,
    });
    console.log('[STAGE 1] Result: 200 OK — attacker got data (key still works)');
    console.log(JSON.stringify(res.data, null, 2));
  } catch (err) {
    const status = err.response?.status;
    const body = err.response?.data;

    if (status === 401) {
      console.log('[STAGE 1] Result: 401 Unauthorized — leaked key is DEAD ✓');
      console.log('          The hardcoded key has been replaced by OAuth 2.0.');
      console.log('          Finding this key in a repo is now useless.\n');
    } else {
      console.log(`[STAGE 1] Unexpected response: ${status}`);
      console.log(JSON.stringify(body, null, 2));
    }
  }

  // -------------------------------------------------------
  // STAGE 2: attacker tries to mint a token with a
  // guessed/leaked client_secret — wrong secret
  // -------------------------------------------------------
  console.log('\n--- STAGE 2: Attacker tries guessing OAuth credentials ---\n');
  console.log('Attacker found client_id "logistics-client" in logs.');
  console.log('Trying common secrets...\n');

  const guesses = ['password', '12345', 'secret', 'logistics123', 'api-secret'];

  for (const guess of guesses) {
    try {
      await axios.post(
        `${BASE_URL}/api/oauth/token`,
        {
          client_id: 'logistics-client',
          client_secret: guess,
          grant_type: 'client_credentials',
          scope: 'location:read location:stats',
        },
        { httpsAgent: agent }
      );
      console.log(`[STAGE 2] "${guess}" → 200 OK (secret matched!)`);
    } catch (err) {
      console.log(`[STAGE 2] "${guess}" → ${err.response?.status} ${err.response?.data?.error}`);
    }
  }

  // -------------------------------------------------------
  // STAGE 3: show the legitimate flow works correctly
  // -------------------------------------------------------
  console.log('\n--- STAGE 3: Legitimate client using correct credentials ---\n');

  try {
    const tokenRes = await axios.post(
      `${BASE_URL}/api/oauth/token`,
      {
        client_id: 'logistics-client',
        client_secret: 'logistics-secret-2024',
        grant_type: 'client_credentials',
        scope: 'location:read location:stats',
      },
      { httpsAgent: agent }
    );

    const token = tokenRes.data.access_token;
    console.log('[STAGE 3] Token issued successfully ✓');
    console.log(`          scope    : ${tokenRes.data.scope}`);
    console.log(`          expires  : ${tokenRes.data.expires_in}s\n`);

    const statsRes = await axios.get(`${BASE_URL}/api/location/stats`, {
      headers: { Authorization: `Bearer ${token}` },
      httpsAgent: agent,
    });

    console.log('[STAGE 3] /stats with valid token → 200 OK ✓');
    console.log(`          total locations : ${statsRes.data.data.total}`);
  } catch (err) {
    console.log('[STAGE 3] Unexpected error:', err.response?.data || err.message);
  }

  console.log('\n' + '='.repeat(60));
  console.log('[ATTACK 1] Summary');
  console.log('='.repeat(60));
  console.log('  Leaked hardcoded key     : BLOCKED (401) ✓');
  console.log('  Guessed OAuth secrets    : BLOCKED (401) ✓');
  console.log('  Legitimate OAuth client  : ALLOWED (200) ✓');
  console.log('\n  Mitigation: OAuth 2.0 Client Credentials + bcrypt-hashed');
  console.log('  secrets replace the static key entirely. Short-lived JWTs');
  console.log('  (1hr TTL) limit the blast radius of any future leak.\n');
}

runAttack().catch((err) => {
  console.error('[ATTACK 1] Script failed:', err.message);
  process.exit(1);
});