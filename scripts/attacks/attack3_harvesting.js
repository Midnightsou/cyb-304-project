const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const TOTAL_REQUESTS = 80; // well above the 50 limit

async function getToken() {
  const res = await axios.post(`${BASE_URL}/api/oauth/token`, {
    client_id: 'logistics-client',
    client_secret: 'logistics-secret-2024',
    grant_type: 'client_credentials',
    scope: 'location:read location:stats',
  });
  return res.data.access_token;
}

async function runHarvest() {
  console.log('[ATTACK 3] Starting systematic harvesting simulation...');
  console.log(`[ATTACK 3] Sending ${TOTAL_REQUESTS} rapid requests to /location/stats\n`);

  const token = await getToken();

  let successCount = 0;
  let blockedCount = 0;

  for (let i = 1; i <= TOTAL_REQUESTS; i++) {
    try {
      const res = await axios.get(`${BASE_URL}/api/location/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 200) {
        successCount++;
        console.log(`[${i}] ✓ 200 OK`);
      }
    } catch (err) {
      if (err.response?.status === 429) {
        blockedCount++;
        console.log(`[${i}] ✗ 429 RATE LIMITED — ${err.response.data.error_description}`);
      } else {
        console.log(`[${i}] ✗ ${err.response?.status} ${err.response?.data?.error}`);
      }
    }
  }

  console.log('\n[ATTACK 3] Summary:');
  console.log(`  Requests sent    : ${TOTAL_REQUESTS}`);
  console.log(`  Allowed (200)    : ${successCount}`);
  console.log(`  Blocked (429)    : ${blockedCount}`);
  console.log(`  Rate limit held  : ${blockedCount === TOTAL_REQUESTS - 50 ? 'YES ✓' : 'CHECK ✗'}`);
}

runHarvest().catch((err) => {
  console.error('[ATTACK 3] Script failed:', err.message);
  process.exit(1);
});