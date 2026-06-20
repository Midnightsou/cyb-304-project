// All API calls go through this module
// Uses fetch with credentials — self-signed cert means we need
// to open https://localhost:3000 directly first and accept the warning

const BASE = 'https://localhost:3000/api';

let _token = null;

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(_token ? { Authorization: `Bearer ${_token}` } : {}),
      ...(options.headers || {}),
    },
  });

  let data;
  try { data = await res.json(); } catch { data = {}; }
  return { status: res.status, data };
}

async function getToken(clientId, clientSecret, scope) {
  const res = await request('/oauth/token', {
    method: 'POST',
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
      scope,
    }),
    headers: { Authorization: undefined },
  });

  if (res.status === 200 && res.data.access_token) {
    _token = res.data.access_token;
  }

  return res;
}

async function getTokenWith(clientId, secret, scope) {
  const res = await request('/oauth/token', {
    method: 'POST',
    body: JSON.stringify({
      client_id: clientId,
      client_secret: secret,
      grant_type: 'client_credentials',
      scope,
    }),
    headers: { Authorization: undefined },
  });
  return res;
}

function setToken(token) { _token = token; }
function clearToken() { _token = null; }
function hasToken() { return !!_token; }
function currentToken() { return _token; }

async function getStats(token) {
  return request('/location/stats', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

async function searchRadius(lat, lng, radius) {
  return request(`/location/search?lat=${lat}&lng=${lng}&radius=${radius}`);
}

async function searchBbox(minLat, maxLat, minLng, maxLng) {
  return request(`/location/search/bbox?min_lat=${minLat}&max_lat=${maxLat}&min_lng=${minLng}&max_lng=${maxLng}`);
}

async function healthCheck() {
  try {
    const res = await fetch('https://localhost:3000/api/health');
    return res.ok;
  } catch { return false; }
}

window.API = { getToken, getTokenWith, getStats, searchRadius, searchBbox,
               healthCheck, setToken, clearToken, hasToken, currentToken };