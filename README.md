# Secure API Gateway for a Simulated Location-Based Big Data Service

A university cybersecurity project demonstrating a secure API gateway built over a simulated geospatial dataset of Nigerian cities.

## What This Project Demonstrates

- OAuth 2.0 Client Credentials Grant with JWT-based authorization
- Rate limiting to prevent systematic data harvesting
- Input validation for coordinate and bounding box queries
- HTTPS with TLS 1.3 enforcement
- Attack simulations: API key leakage, coordinate injection, data harvesting

## Tech Stack

- Node.js + Express.js
- MongoDB Atlas + Mongoose (2dsphere geospatial indexing)
- jsonwebtoken, bcryptjs, helmet, express-rate-limit, Joi, Winston

## Project Structure
CYB-304/

├── certs/              # TLS certificate and key (not committed)

├── src/

│   ├── config/         # env loader, database connection

│   ├── models/         # Location and Client schemas

│   ├── routes/         # oauth and location routes

│   ├── controllers/    # request handlers

│   ├── middleware/     # auth, rate limiting, validation, logging

│   ├── services/       # geospatial queries, token logic

│   └── utils/          # Winston logger

├── scripts/

│   ├── seedDataset.js  # generates 5000 simulated location records

│   ├── seedClient.js   # creates OAuth test clients

│   └── attacks/        # attack simulation scripts

└── logs/               # request and error logs

## Setup

# clone the repo
gh repo clone Midnightsou/cyb-304-project

```bash
# install dependencies
npm install

# copy env template and fill in values
cp .env.example .env

# seed the dataset
npm run seed

# seed OAuth clients
npm run seed:clients

# generate TLS certificate (Phase 5)
openssl req -x509 -newkey rsa:4096 -keyout certs/key.pem -out certs/cert.pem -days 365 -nodes -subj "/CN=localhost"

# start server
npm run dev
```

## API Endpoints

| Method | Endpoint | Scope Required | Description |
|--------|----------|---------------|-------------|
| POST | /api/oauth/token | none | Get access token |
| GET | /api/location/search | location:read | Search by point + radius |
| GET | /api/location/search/bbox | location:read | Search by bounding box |
| GET | /api/location/stats | location:stats | Dataset statistics |
| GET | /api/health | none | Health check |

## Attack Simulations

```bash
node scripts/attacks/attack1_secretLeak.js
node scripts/attacks/attack2_coordInjection.js
node scripts/attacks/attack3_harvesting.js
```

## Test Clients

| client_id | client_secret | scopes |
|-----------|--------------|--------|
| logistics-client | logistics-secret-2024 | location:read, location:stats |
| readonly-client | readonly-secret-2024 | location:read |