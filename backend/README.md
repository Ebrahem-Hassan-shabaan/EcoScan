# 🌍 EcoScan Backend API

Node.js/Express REST API powering the EcoScan carbon footprint scanner app. Uses SQLite for storage and integrates with Groq & Gemini AI for vision and reasoning.

---

## 📦 Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| **Node.js** | v16+ | Runtime |
| **Express** | latest | HTTP server & routing |
| **SQLite3** | latest | Local database |
| **bcryptjs** | latest | Password hashing |
| **jsonwebtoken** | latest | JWT session tokens |
| **express-rate-limit** | latest | Brute-force protection |
| **@google/generative-ai** | ^0.24.1 | Gemini AI integration |
| **dotenv** | latest | Environment variables |
| **cors** | latest | Cross-origin requests |
| **morgan** | latest | HTTP request logging |
| **nodemon** | latest | Dev hot-reload |

---

## 🗂️ Project Structure

```
backend/
├── src/
│   ├── index.js               # Express server entry point (Port 4000)
│   ├── db.js                  # SQLite init, schema, helper functions
│   ├── seed.js                # Database seeding script (run once)
│   ├── database.js            # Secondary DB helper (legacy)
│   ├── test_endpoints.js      # Automated API test suite (18 tests)
│   ├── routes/
│   │   ├── auth.js            # POST /api/auth/signup|login|logout|session|forgot-password|reset-password
│   │   ├── scan.js            # POST /api/scan (vision AI + barcode + text)
│   │   ├── search.js          # GET  /api/search?q= (fuzzy product search)
│   │   ├── user.js            # GET  /api/user/streak | POST /api/user/scan-success
│   │   ├── farm.js            # GET  /api/farm/state | POST /api/farm/plant
│   │   ├── leaderboard.js     # GET  /api/squads/leaderboard
│   │   ├── challenge.js       # GET  /api/challenge/current | POST /api/challenge/progress
│   │   ├── redemption.js      # POST /api/redemption/donate
│   │   ├── planner.js         # POST /api/planner/generate | POST /api/planner/complete
│   │   ├── coach.js           # GET  /api/coach/recommendations
│   │   └── ocr.js             # POST /api/scan/receipt (OCR)
│   ├── services/
│   │   ├── ai.js              # Gemini & Groq vision + reasoning calls
│   │   ├── api_rotator.js     # Multi-key rotation with 24-hr reset
│   │   └── receiptOcr.js      # Receipt image OCR parser
│   └── middleware/
│       └── authMiddleware.js  # JWT token validation middleware
├── .env                       # ⚠️ LOCAL ONLY – never commit
├── .env.example               # Template – copy this to .env
├── package.json
├── API_SETUP_GUIDE.md         # How to get & configure API keys
└── ARCHITECTURE_GUIDE.md      # Full system architecture reference
```

---

## ⚙️ Setup & Running

### Step 1 — Prerequisites
- **Node.js v16 or newer** ([Download here](https://nodejs.org/))
- A text editor (VS Code recommended)

### Step 2 — Install Dependencies
Open a terminal inside the `backend` folder and run:
```bash
npm install
```

This installs all packages listed in `package.json`. After the session's new tasks, also run:
```bash
npm install bcryptjs jsonwebtoken express-rate-limit
```

### Step 3 — Configure Environment Variables
Create a file named `.env` inside the `backend/` folder (copy from `.env.example`):
```env
PORT=4000
JWT_SECRET=my_super_secret_ecoscan_token_key_2026
GEMINI_API_KEY=AIzaSyYourGeminiKeyHere
GROQ_API_KEY=gsk_YourGroqKeyHere
```

> ⚠️ **NEVER commit the `.env` file to GitHub.** It's already in `.gitignore`.

### Step 4 — Seed the Database
Run the seed script once to initialize the SQLite database with mock data (~200 products, demo user, challenges, API keys):
```bash
npm run seed
```

You should see output ending with: `Seeding complete.`

### Step 5 — Start the Development Server
```bash
npm run dev
```

The server will start at: **`http://localhost:4000`**

You should see: `✅ EcoScan backend running on http://localhost:4000`

---

## 🧪 Running the Automated Tests
Make sure the server is running (`npm run dev`), then in a **new terminal**:
```bash
node src/test_endpoints.js
```

This runs 18 API tests covering: Health, Auth (signup/login/wrong-pass/forgot-password), User, Search, Scan, Farm, Planner, Coach, Challenges, and Leaderboard.

---

## 📡 API Endpoints Reference

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user → returns JWT token |
| POST | `/api/auth/login` | Login with email + password → returns JWT |
| GET | `/api/auth/session` | Validate JWT, returns user data (needs `Authorization: Bearer <token>`) |
| POST | `/api/auth/logout` | Logout (client-side token discard) |
| POST | `/api/auth/forgot-password` | Request password reset link (mocked) |
| POST | `/api/auth/reset-password` | Reset password using token |

### 📸 Scan (`/api/scan`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/scan` | Scan a product via barcode, name, or AI vision image |
| POST | `/api/scan/receipt` | OCR a supermarket receipt image |

### 🔍 Search (`/api/search`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/search?q=chicken` | Fuzzy text search in local product cache |

### 👤 User (`/api/user`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/user/streak?userId=1` | Get user stats + streak (log-based) |
| POST | `/api/user/scan-success` | Award coins + log daily streak |

### 🌲 Farm (`/api/farm`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/farm/state?userId=1` | Get farm state (trees, saplings, tier) |
| POST | `/api/farm/plant` | Convert saplings into a real planted tree |

### 📅 Planner (`/api/planner`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/planner/generate` | AI-generates daily eco task plan |
| POST | `/api/planner/complete` | Save selections, award coins, return summary |

### 🏆 Others
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/squads/leaderboard` | Weekly eco-coins leaderboard |
| GET | `/api/challenge/current` | Active weekly challenge |
| POST | `/api/challenge/progress` | Update challenge progress |
| GET | `/api/coach/recommendations?userId=1` | AI-powered weekly scan analysis |
| POST | `/api/redemption/donate` | Spend eco-coins to plant a real tree |

---

## 🗄️ Database Schema (SQLite)

| Table | Purpose |
|-------|---------|
| `users` | User accounts (name, email, password_hash, email_verified, streak, eco_coins) |
| `user_streaks` | Daily streak log (log-based, per day per user) |
| `user_subscriptions` | Pro plan / trial tracking |
| `user_challenges` | User ↔ challenge join table |
| `products` | ~200 seeded products with carbon_kg, tier, alternatives |
| `scans` | Every scan logged (user_id, product_id, carbon_kg, timestamp) |
| `challenges` | Weekly eco-challenges |
| `challenge_progress` | Progress per user per challenge |
| `squads` | Team groups |
| `squad_members` | User ↔ squad membership |
| `planted_trees` | Real trees planted with GPS coords + certificate |
| `vision_apis` | Groq/Gemini keys pool (with rotation + 24-hr reset) |
| `reasoning_apis` | Coaching/planning LLM keys pool |

---

## 🔑 API Key System
EcoScan uses a **multi-key rotation system** stored in the SQLite DB:
- On startup, Groq keys are pre-seeded from `seed.js`
- Keys rotate automatically when rate-limited (HTTP 429)
- Keys reset to active after 24 hours via lazy-evaluation mechanism
- See `API_SETUP_GUIDE.md` for full details on how to add keys

---

## 🚨 Common Issues

| Problem | Fix |
|---------|-----|
| `Cannot find module 'bcryptjs'` | Run `npm install bcryptjs jsonwebtoken express-rate-limit` |
| `No active API keys` | Add Groq/Gemini keys in `.env` and re-run `npm run seed` |
| `SQLITE_ERROR: no column` | Run `npm run seed` again – it auto-migrates the schema |
| Port 4000 already in use | Kill existing process or change `PORT` in `.env` |
