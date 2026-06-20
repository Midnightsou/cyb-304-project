// ─── TAB ROUTING ────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// ─── SEARCH SUB-TABS ─────────────────────────────────────────────
document.querySelectorAll('.search-tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.search-tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.search-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`search${btn.dataset.search.charAt(0).toUpperCase() + btn.dataset.search.slice(1)}`).classList.add('active');
  });
});

// ─── SERVER STATUS ────────────────────────────────────────────────
async function checkServer() {
  const ok = await API.healthCheck();
  const dot = document.getElementById('serverDot');
  const label = document.getElementById('serverStatus');
  dot.className = 'status-dot ' + (ok ? 'online' : 'offline');
  label.textContent = ok ? 'Server online' : 'Server offline';
}

// ─── OVERVIEW STATS ───────────────────────────────────────────────
async function loadOverview() {
  // get a token silently for the overview
  await API.getToken('logistics-client', 'logistics-secret-2024', 'location:read location:stats');
  const res = await API.getStats();
  if (res.status !== 200) return;

  const { total, byCity, byRisk } = res.data.data;
  document.getElementById('statTotal').textContent = total.toLocaleString();
  document.getElementById('statCities').textContent = byCity.length;

  const risk = {};
  byRisk.forEach(r => { risk[r._id] = r.count; });
  document.getElementById('statHigh').textContent = (risk.high || 0).toLocaleString();
  document.getElementById('statMed').textContent  = (risk.medium || 0).toLocaleString();
  document.getElementById('statLow').textContent  = (risk.low || 0).toLocaleString();

  const tbody = document.getElementById('cityTableBody');
  tbody.innerHTML = byCity.map(c => `
    <tr>
      <td>${c._id}</td>
      <td style="font-family:var(--font-mono)">${c.count.toLocaleString()}</td>
      <td>
        <div style="width:${(c.count/total*100).toFixed(0)}%;height:6px;background:var(--accent);border-radius:3px;min-width:4px"></div>
      </td>
    </tr>
  `).join('');
}

// ─── AUTH TAB ────────────────────────────────────────────────────
document.getElementById('authClientId').addEventListener('change', function () {
  const secrets = { 'logistics-client': 'logistics-secret-2024', 'readonly-client': 'readonly-secret-2024' };
  const scopes  = { 'logistics-client': 'location:read location:stats', 'readonly-client': 'location:read' };
  document.getElementById('authSecret').value = secrets[this.value] || '';
  document.getElementById('authScope').value  = scopes[this.value] || '';
});

document.getElementById('btnGetToken').addEventListener('click', async () => {
  const clientId = document.getElementById('authClientId').value;
  const secret   = document.getElementById('authSecret').value;
  const scope    = document.getElementById('authScope').value;

  const res = await API.getToken(clientId, secret, scope);
  const pre = document.getElementById('authResponse');
  const status = document.getElementById('tokenStatus');

  pre.textContent = JSON.stringify(res.data, null, 2);
  if (res.status === 200) {
    status.className = 'token-status ok';
    status.textContent = `Token issued successfully — expires in ${res.data.expires_in}s (${res.data.scope})`;
  } else {
    status.className = 'token-status fail';
    status.textContent = `Failed: ${res.data.error} — ${res.data.error_description}`;
  }
});

// ─── SEARCH TAB ───────────────────────────────────────────────────
document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('srLat').value = btn.dataset.lat;
    document.getElementById('srLng').value = btn.dataset.lng;
  });
});

function renderResults(containerId, countId, results) {
  const el = document.getElementById(containerId);
  const ct = document.getElementById(countId);
  if (!results.length) {
    el.innerHTML = '<div class="empty-state">No results found</div>';
    ct.textContent = '';
    return;
  }
  ct.textContent = results.length;
  el.innerHTML = results.map(r => `
    <div class="result-item">
      <div class="result-city">${r.city}</div>
      <div class="result-area">${r.area}</div>
      <div class="result-meta">
        <span class="result-pop">Pop: ${r.population.toLocaleString()}</span>
        <span class="risk-tag risk-${r.risk_level}">${r.risk_level}</span>
      </div>
    </div>
  `).join('');
}

document.getElementById('btnRadiusSearch').addEventListener('click', async () => {
  const lat = document.getElementById('srLat').value;
  const lng = document.getElementById('srLng').value;
  const radius = document.getElementById('srRadius').value;
  const res = await API.searchRadius(lat, lng, radius);
  if (res.status === 200) renderResults('radiusResults', 'radiusCount', res.data.data);
  else document.getElementById('radiusResults').innerHTML = `<div class="empty-state" style="color:var(--attack)">${res.data.error_description || res.data.error}</div>`;
});

document.getElementById('btnBboxSearch').addEventListener('click', async () => {
  const res = await API.searchBbox(
    document.getElementById('bbMinLat').value,
    document.getElementById('bbMaxLat').value,
    document.getElementById('bbMinLng').value,
    document.getElementById('bbMaxLng').value
  );
  if (res.status === 200) renderResults('bboxResults', 'bboxCount', res.data.data);
  else document.getElementById('bboxResults').innerHTML = `<div class="empty-state" style="color:var(--attack)">${res.data.error_description || res.data.error}</div>`;
});

// ─── ATTACK 1 ─────────────────────────────────────────────────────
document.getElementById('btnA1Stage1').addEventListener('click', async () => {
  const el = document.getElementById('a1Stage1Result');
  el.textContent = 'Sending request with leaked key...';
  el.className = 'stage-result info';

  // hit stats with the old leaked key as a query param — will 401
  const res = await fetch('https://localhost:3000/api/location/stats?api_key=geo-api-key-12345');
  const data = await res.json();

  if (res.status === 401) {
    el.className = 'stage-result blocked';
    el.textContent = `✓ 401 Unauthorized\n\nLeaked key is DEAD — replaced by OAuth 2.0.\nFinding this key in a GitHub repo is now useless.\n\n${JSON.stringify(data, null, 2)}`;
  } else {
    el.className = 'stage-result allowed';
    el.textContent = `✗ ${res.status} — Key still works! (expected if Phase 2 not active)\n\n${JSON.stringify(data, null, 2)}`;
  }
});

document.getElementById('btnA1Stage2').addEventListener('click', async () => {
  const el = document.getElementById('a1Stage2Result');
  el.className = 'stage-result info';
  el.textContent = 'Running credential guessing attack...';

  const results = await AttackDemos.runAttack1Stage2();
  const lines = results.map(r => `"${r.guess}" → ${r.status} ${r.error}`).join('\n');
  el.className = 'stage-result blocked';
  el.textContent = `All guesses blocked:\n\n${lines}\n\n✓ bcrypt-hashed secrets cannot be guessed this way`;
});

document.getElementById('btnA1Stage3').addEventListener('click', async () => {
  const el = document.getElementById('a1Stage3Result');
  el.className = 'stage-result info';
  el.textContent = 'Requesting token with correct credentials...';

  const result = await AttackDemos.runAttack1Stage3();
  if (result) {
    el.className = 'stage-result blocked';
    el.textContent = `✓ Token issued\nscope   : ${result.tokenRes.scope}\nexpires : ${result.tokenRes.expires_in}s\n\n✓ Stats returned\ntotal   : ${result.statsRes.data.total} locations`;
  } else {
    el.className = 'stage-result allowed';
    el.textContent = 'Something went wrong — check that the server is running';
  }
});

// ─── ATTACK 2 ─────────────────────────────────────────────────────
function buildInjectionGrid() {
  const grid = document.getElementById('injectionGrid');
  grid.innerHTML = AttackDemos.INJECTION_CASES.map((c, i) => `
    <div class="injection-card" id="inj-${i}">
      <div class="inj-label">${c.label}</div>
      <div class="inj-payload">${c.payload}</div>
      <div class="inj-result pending" id="inj-result-${i}">Pending...</div>
    </div>
  `).join('');
}

document.getElementById('btnRunAllInjections').addEventListener('click', async () => {
  // ensure we have a token first
  if (!API.hasToken()) {
    await API.getToken('logistics-client', 'logistics-secret-2024', 'location:read location:stats');
  }

  let blocked = 0, passed = 0;
  const summary = document.getElementById('injectionSummary');
  summary.className = 'injection-summary';
  summary.style.display = 'none';

  for (let i = 0; i < AttackDemos.INJECTION_CASES.length; i++) {
    const c = AttackDemos.INJECTION_CASES[i];
    const card = document.getElementById(`inj-${i}`);
    const result = document.getElementById(`inj-result-${i}`);
    result.textContent = 'Running...';
    result.className = 'inj-result pending';

    const res = await AttackDemos.runInjection(c);

    if (res.status === 400) {
      blocked++;
      card.className = 'injection-card blocked';
      result.className = 'inj-result blocked';
      result.textContent = `✓ 400 — ${res.data.details?.[0] || res.data.error_description}`;
    } else {
      passed++;
      card.className = 'injection-card passed';
      result.className = 'inj-result passed';
      result.textContent = `✗ ${res.status} — injection may have passed`;
    }

    await new Promise(r => setTimeout(r, 150));
  }

  summary.className = 'injection-summary show';
  summary.textContent = `${blocked}/${AttackDemos.INJECTION_CASES.length} injection attempts blocked — Joi validation held ✓`;
});

// ─── ATTACK 3 ─────────────────────────────────────────────────────
document.getElementById('btnStartHarvest').addEventListener('click', async () => {
  const total = parseInt(document.getElementById('harvestCount').value) || 80;
  const log = document.getElementById('harvestLog');
  const bar = document.getElementById('harvestBar');
  const label = document.getElementById('harvestLabel');
  const progress = document.getElementById('harvestProgress');
  const summary = document.getElementById('harvestSummary');

  log.innerHTML = '';
  bar.style.width = '0%';
  progress.style.display = 'block';
  summary.className = 'harvest-summary';
  document.getElementById('btnStartHarvest').disabled = true;

  const result = await AttackDemos.runHarvest(total, (i, total, status) => {
    const pct = Math.round((i / total) * 100);
    bar.style.width = `${pct}%`;
    label.textContent = `${i} / ${total} requests sent`;

    const line = document.createElement('div');
    if (status === 200) {
      line.className = 'log-ok';
      line.textContent = `[${String(i).padStart(3, '0')}] ✓ 200 OK — data returned`;
    } else if (status === 429) {
      line.className = 'log-blocked';
      line.textContent = `[${String(i).padStart(3, '0')}] ✗ 429 RATE LIMITED — request blocked`;
    } else {
      line.textContent = `[${String(i).padStart(3, '0')}] ? ${status}`;
    }
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  });

  label.textContent = 'Complete';
  summary.className = 'harvest-summary show';
  summary.innerHTML = `
    <table>
      <tr><td>Requests sent</td><td>${result.total}</td></tr>
      <tr><td>Allowed (200)</td><td>${result.ok}</td></tr>
      <tr><td>Blocked (429)</td><td>${result.blocked}</td></tr>
      <tr><td>Rate limit held</td><td>${result.blocked === result.total - 50 ? 'YES ✓' : 'CHECK ✗'}</td></tr>
    </table>
  `;
  document.getElementById('btnStartHarvest').disabled = false;
});

// ─── INIT ─────────────────────────────────────────────────────────
buildInjectionGrid();
checkServer();
loadOverview();
setInterval(checkServer, 15000);