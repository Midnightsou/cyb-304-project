const axios = require('axios');
const https = require('https');

const agent = new https.Agent({ rejectUnauthorized: false });
const BASE_URL = 'https://localhost:3000';

async function getToken() {
  const res = await axios.post(
    `${BASE_URL}/api/oauth/token`,
    {
      client_id: 'logistics-client',
      client_secret: 'logistics-secret-2024',
      grant_type: 'client_credentials',
      scope: 'location:read',
    },
    { httpsAgent: agent }
  );
  return res.data.access_token;
}

async function runAttack() {
  console.log('='.repeat(60));
  console.log('[ATTACK 2] Coordinate Injection Simulation');
  console.log('='.repeat(60));
  console.log('\nScenario: Attacker sends malformed/injected coordinate');
  console.log('values hoping to manipulate the database query.\n');

  const token = await getToken();
  const headers = { Authorization: `Bearer ${token}` };

  const injectionCases = [
    {
      label: 'NoSQL operator injection in lat',
      params: { lat: '{"$gt": -999}', lng: '3.3792', radius: '10' },
    },
    {
      label: 'String injection — OR clause attempt',
      params: { lat: '6.5 OR 1=1', lng: '3.3792', radius: '10' },
    },
    {
      label: 'Out of range lat (9999)',
      params: { lat: '9999', lng: '3.3792', radius: '10' },
    },
    {
      label: 'Out of range lng (-9999)',
      params: { lat: '6.5244', lng: '-9999', radius: '10' },
    },
    {
      label: 'Negative radius',
      params: { lat: '6.5244', lng: '3.3792', radius: '-50' },
    },
    {
      label: 'Radius exceeding max (9999km)',
      params: { lat: '6.5244', lng: '3.3792', radius: '9999' },
    },
    {
      label: 'Missing lat entirely',
      params: { lng: '3.3792', radius: '10' },
    },
    {
      label: 'Bounding box — inverted min/max',
      params: { min_lat: '6.7', max_lat: '6.4', min_lng: '3.2', max_lng: '3.6' },
      endpoint: '/search/bbox',
    },
    {
      label: 'Bounding box — injected string in min_lat',
      params: { min_lat: '6.4 OR 1=1', max_lat: '6.7', min_lng: '3.2', max_lng: '3.6' },
      endpoint: '/search/bbox',
    },
  ];

  let blockedCount = 0;
  let passedCount = 0;

  for (const testCase of injectionCases) {
    const endpoint = testCase.endpoint || '/search';

    try {
      const res = await axios.get(`${BASE_URL}/api/location${endpoint}`, {
        params: testCase.params,
        headers,
        httpsAgent: agent,
      });
      passedCount++;
      console.log(`[PASSED ✗] ${testCase.label}`);
      console.log(`           Status: ${res.status} — injection may have worked`);
    } catch (err) {
      const status = err.response?.status;
      const details = err.response?.data?.details?.join(', ') || err.response?.data?.error;

      if (status === 400) {
        blockedCount++;
        console.log(`[BLOCKED ✓] ${testCase.label}`);
        console.log(`            400 — ${details}`);
      } else {
        console.log(`[UNKNOWN]  ${testCase.label} → ${status}`);
      }
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('[ATTACK 2] Summary');
  console.log('='.repeat(60));
  console.log(`  Injection attempts : ${injectionCases.length}`);
  console.log(`  Blocked (400)      : ${blockedCount} ✓`);
  console.log(`  Passed through     : ${passedCount} ${passedCount > 0 ? '✗' : '✓'}`);
  console.log('\n  Mitigation: Joi validation enforces numeric types,');
  console.log('  coordinate bounds, radius limits, and box ordering');
  console.log('  before any value reaches the database layer.\n');
}

runAttack().catch((err) => {
  console.error('[ATTACK 2] Script failed:', err.message);
  process.exit(1);
});