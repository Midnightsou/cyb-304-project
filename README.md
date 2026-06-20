# Secure API Gateway for a Simulated Location-Based Big Data Service

**CYB 304 Cybersecurity Project**

A secure API gateway built over a simulated geospatial dataset of Nigerian cities, demonstrating OAuth 2.0 authorization, rate limiting, input validation, TLS 1.3, and three practical attack simulations with a live web dashboard.

---

## What This Project Demonstrates

| Control | Implementation |
|---|---|
| OAuth 2.0 | Client Credentials Grant — client_id + bcrypt-hashed secret → JWT |
| JWT Authorization | Scope-based access control on every protected route |
| Rate Limiting | 50 req/60s per authenticated client_id (not IP) |
| Input Validation | Joi schema — coordinate bounds, types, bbox ordering |
| TLS 1.3 | minVersion + maxVersion pinned, TLS 1.2 actively rejected |
| Logging | Winston structured JSON — every request, every security event |

---

## Tech Stack

- **Runtime:** Node.js + Express.js
- **Database:** MongoDB Atlas + Mongoose (2dsphere geospatial index)
- **Auth:** jsonwebtoken + bcryptjs
- **Security:** Helmet.js, express-rate-limit, Joi
- **Logging:** Winston
- **Frontend:** Vanilla HTML/CSS/JS served by Express static middleware
- **Dataset:** @faker-js/faker — 5,000 generated Nigerian city records

---

## Project Structure

CYB-304/

├── certs/                        # TLS cert + key (gitignored, generated locally)

├── public/                       # Frontend dashboard

│   ├── index.html

│   ├── css/style.css

│   └── js/

│       ├── api.js                # All fetch calls to the backend

│       ├── attacks.js            # Attack demo logic

│       └── app.js                # UI wiring and tab routing

├── src/

│   ├── server.js                 # HTTPS server, TLS 1.3 config

│   ├── app.js                    # Express app, middleware wiring

│   ├── config/

│   │   ├── env.js                # Env var loader + validator

│   │   └── db.js                 # MongoDB connection

│   ├── models/

│   │   ├── Location.js           # Schema + 2dsphere index

│   │   └── Client.js             # OAuth client, bcrypt methods

│   ├── routes/

│   │   ├── oauth.routes.js       # POST /api/oauth/token

│   │   ├── location.routes.js    # Search + stats routes

│   │   └── index.js

│   ├── controllers/

│   │   ├── oauth.controller.js

│   │   └── location.controller.js

│   ├── middleware/

│   │   ├── auth.middleware.js              # JWT verify + scope check

│   │   ├── rateLimiter.middleware.js       # Per client_id rate limit

│   │   ├── validateCoordinates.middleware.js

│   │   ├── validateBoundingBox.middleware.js

│   │   └── requestLogger.middleware.js

│   ├── services/

│   │   ├── token.service.js      # JWT sign/verify

│   │   └── location.service.js   # $nearSphere + $geoWithin queries

│   └── utils/logger.js           # Winston setup

├── scripts/

│   ├── seedDataset.js            # Generates 5,000 location records

│   ├── seedClient.js             # Creates OAuth test clients

│   └── attacks/

│       ├── attack1_secretLeak.js

│       ├── attack2_coordInjection.js

│       └── attack3_harvesting.js

└── logs/                         # Winston output (gitignored)

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Fill in MONGODB_URI and replace JWT_SECRET with:
openssl rand -hex 32
```

### 3. Generate TLS certificate
```bash
openssl req -x509 -newkey rsa:4096 \
  -keyout certs/key.pem -out certs/cert.pem \
  -days 365 -nodes -subj "/CN=localhost"
```

### 4. Seed the database
```bash
npm run seed          # 5,000 location records
npm run seed:clients  # OAuth test clients
```

### 5. Start the server
```bash
npm run dev
```

### 6. Accept the self-signed certificate
Visit `https://localhost:3000/api/health` in your browser and click **Advanced → Proceed to localhost**. This is required once for the dashboard fetch calls to work.

### 7. Open the dashboard
https://localhost:3000

---

## API Endpoints

| Method | Endpoint | Scope | Description |
|---|---|---|---|
| POST | /api/oauth/token | — | Get JWT access token |
| GET | /api/location/search | location:read | Search by point + radius |
| GET | /api/location/search/bbox | location:read | Search by bounding box |
| GET | /api/location/stats | location:stats | Dataset statistics |
| GET | /api/health | — | Health check |

**Example — get a token:**
```bash
curl -s -X POST https://localhost:3000/api/oauth/token -k \
  -H "Content-Type: application/json" \
  -d '{"client_id":"logistics-client","client_secret":"logistics-secret-2024","grant_type":"client_credentials","scope":"location:read location:stats"}'
```

**Example — search:**
```bash
curl -k "https://localhost:3000/api/location/search?lat=6.5244&lng=3.3792&radius=10" \
  -H "Authorization: Bearer <token>"
```

---

## Test Clients

| client_id | client_secret | scopes |
|---|---|---|
| logistics-client | logistics-secret-2024 | location:read, location:stats |
| readonly-client | readonly-secret-2024 | location:read |

---

## Attack Simulations

Run from terminal (server must be running):

```bash
node scripts/attacks/attack1_secretLeak.js
node scripts/attacks/attack2_coordInjection.js
node scripts/attacks/attack3_harvesting.js
```

Or run all three interactively from the dashboard at `https://localhost:3000`.

### Attack 1 — API Key Leakage
- **Vulnerability:** hardcoded `api_key=geo-api-key-12345` in route handler
- **STRIDE:** Spoofing + Information Disclosure
- **Mitigation:** OAuth 2.0 Client Credentials + bcrypt-hashed secrets + short JWT TTL

### Attack 2 — Coordinate Injection
- **Vulnerability:** raw query params passed directly to MongoDB
- **STRIDE:** Tampering
- **Mitigation:** Joi validation — enforces numeric types, coordinate bounds, bbox ordering

### Attack 3 — Systematic Harvesting
- **Vulnerability:** no request throttling, entire dataset downloadable
- **STRIDE:** Information Disclosure + Denial of Service
- **Mitigation:** rate limiter keyed on authenticated client_id — 50 req/60s

---

## TLS Verification

```bash
# TLS 1.3 — should succeed
openssl s_client -connect localhost:3000 -tls1_3 2>&1 | grep Protocol

# TLS 1.2 — should fail with alert protocol version
openssl s_client -connect localhost:3000 -tls1_2 2>&1 | grep alert
```

---

## npm Scripts

| Command | Action |
|---|---|
| npm run dev | Start with nodemon (auto-restart) |
| npm start | Start normally |
| npm run seed | Seed 5,000 location records |
| npm run seed:clients | Create OAuth test clients |