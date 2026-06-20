// Attack demo logic

const INJECTION_CASES = [
  { label: 'NoSQL operator in lat',     payload: 'lat={"$gt":-999}',         params: { lat: '{"$gt":-999}', lng: '3.3792', radius: '10' }, endpoint: 'search' },
  { label: 'OR clause injection',        payload: 'lat=6.5 OR 1=1',           params: { lat: '6.5 OR 1=1', lng: '3.3792', radius: '10' }, endpoint: 'search' },
  { label: 'Out of range lat (9999)',    payload: 'lat=9999',                  params: { lat: '9999', lng: '3.3792', radius: '10' }, endpoint: 'search' },
  { label: 'Out of range lng (-9999)',   payload: 'lng=-9999',                 params: { lat: '6.5244', lng: '-9999', radius: '10' }, endpoint: 'search' },
  { label: 'Negative radius',            payload: 'radius=-50',                params: { lat: '6.5244', lng: '3.3792', radius: '-50' }, endpoint: 'search' },
  { label: 'Radius over max (9999km)',   payload: 'radius=9999',               params: { lat: '6.5244', lng: '3.3792', radius: '9999' }, endpoint: 'search' },
  { label: 'Missing lat parameter',      payload: '(no lat)',                  params: { lng: '3.3792', radius: '10' }, endpoint: 'search' },
  { label: 'Inverted bbox min > max',    payload: 'min_lat=6.7 max_lat=6.4',  params: { min_lat: '6.7', max_lat: '6.4', min_lng: '3.2', max_lng: '3.6' }, endpoint: 'search/bbox' },
  { label: 'Injection in bbox min_lat',  payload: 'min_lat=6.4 OR 1=1',       params: { min_lat: '6.4 OR 1=1', max_lat: '6.7', min_lng: '3.2', max_lng: '3.6' }, endpoint: 'search/bbox' },
];

function buildQueryString(params) {
  return Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
}

window.AttackDemos = {
  INJECTION_CASES,

  async runAttack1Stage1() {
    const res = await API.getStats('geo-api-key-12345-leaked');
    return res;
  },

  async runAttack1Stage2() {
    const guesses = ['password', '12345', 'secret', 'logistics123', 'api-secret'];
    const results = [];
    for (const g of guesses) {
      const res = await API.getTokenWith('logistics-client', g, 'location:read location:stats');
      results.push({ guess: g, status: res.status, error: res.data.error });
    }
    return results;
  },

  async runAttack1Stage3() {
    const res = await API.getTokenWith('logistics-client', 'logistics-secret-2024', 'location:read location:stats');
    if (res.status === 200) {
      API.setToken(res.data.access_token);
      const stats = await API.getStats(res.data.access_token);
      return { tokenRes: res.data, statsRes: stats.data };
    }
    return null;
  },

  async runInjection(testCase) {
    const qs = buildQueryString(testCase.params);
    try {
      const res = await fetch(`https://localhost:3000/api/location/${testCase.endpoint}?${qs}`, {
        headers: API.hasToken() ? { Authorization: `Bearer ${API.currentToken()}` } : {},
      });
      const data = await res.json();
      return { status: res.status, data };
    } catch (err) {
      return { status: 0, data: { error: err.message } };
    }
  },

  async runHarvest(total, onProgress) {
    if (!API.hasToken()) {
      await API.getToken('logistics-client', 'logistics-secret-2024', 'location:read location:stats');
    }
    let ok = 0, blocked = 0;
    for (let i = 1; i <= total; i++) {
      const res = await fetch('https://localhost:3000/api/location/stats', {
        headers: { Authorization: `Bearer ${API.currentToken()}` },
      });
      if (res.status === 200) ok++;
      else if (res.status === 429) blocked++;
      onProgress(i, total, res.status);
      await new Promise(r => setTimeout(r, 30));
    }
    return { ok, blocked, total };
  }
};