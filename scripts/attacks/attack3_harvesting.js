const axios = require('axios');
const https = require('https');

const BASE_URL = 'https://localhost:3000';
const TOTAL_REQUESTS = 80;

async function getToken() {
  const agent = new https.Agent({ rejectUnauthorized: false });
  const res = await axios.post(
    `${BASE_URL}/api/oauth/token`,
    {
      client_id: 'logistics-client',
      client_secret: 'logistics-secret-2024',
      grant_type: 'client_credentials',
      scope: 'location:read location:stats',
    },
    { httpsAgent: agent }
  );
  return res.data.access_token;
}

async function runHarvest() {
  console.log('='.repeat(60));
  console.log('[ATTACK 3] Systematic Data Harvesting Simulation');
  console.log('='.repeat(60));
  console.log(`\nScenario: Attacker has a valid token and sends ${TOTAL_REQUESTS}`);
  console.log('rapid requests trying to scrape the entire dataset.\n');

  const token = await getToken();

  let successCount = 0;
  let blockedCount = 0;

  for (let i = 1; i <= TOTAL_REQUESTS; i++) {
    // fresh agent per request — avoids socket hang up under rapid fire
    const agent = new https.Agent({ rejectUnauthorized: false, keepAlive: false });

    try {
      const res = await axios.get(`${BASE_URL}/api/location/stats`, {
        headers: { Authorization: `Bearer ${token}` },
        httpsAgent: agent,
        // don't throw on 4xx — handle status manually
        validateStatus: () => true,
      });

      if (res.status === 200) {
        successCount++;
        console.log(`[${String(i).padStart(2, '0')}] ✓ 200 OK`);
      } else if (res.status === 429) {
        blockedCount++;
        console.log(`[${String(i).padStart(2, '0')}] ✗ 429 RATE LIMITED — ${res.data.error_description}`);
      } else {
        console.log(`[${String(i).padStart(2, '0')}] ? ${res.status} ${res.data?.error}`);
      }
    } catch (err) {
      console.log(`[${String(i).padStart(2, '0')}] ✗ Network error: ${err.message}`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('[ATTACK 3] Summary');
  console.log('='.repeat(60));
  console.log(`  Requests sent    : ${TOTAL_REQUESTS}`);
  console.log(`  Allowed (200)    : ${successCount}`);
  console.log(`  Blocked (429)    : ${blockedCount}`);
  console.log(`  Rate limit held  : ${blockedCount === TOTAL_REQUESTS - 50 ? 'YES ✓' : 'CHECK ✗'}`);
  console.log('\n  Mitigation: Rate limiter keyed on authenticated client_id');
  console.log('  enforces 50 requests/minute regardless of IP rotation.\n');
}

runHarvest().catch((err) => {
  console.error('[ATTACK 3] Script failed:', err.message);
  process.exit(1);
});