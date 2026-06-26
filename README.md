# 🌍 EcoScan MVP - Hackathon Execution Plan
 
This repository contains the MVP for EcoScan, an AI-powered Carbon Footprint Scanner built with React Native and Node.js/FastAPI.

Apply the repository layout

## Repository Layout

- [Frontend starter](frontend/README.md) - mobile app workspace and dependency baseline
- [Backend starter](backend/README.md) - API workspace and dependency baseline

Backend contributors must create their own `backend/.env` locally from `backend/.env.example`. The real Gemini key stays private and is not committed to the repo.
 
**Status legend:** `[ ]` Not started · `[~]` In progress · `[x]` Done
 
---
 
## ⏱️ Deadline Strategy
 
We are prioritizing core P1 features. To ensure a flawless demo presentation, the UI will contain navigation and buttons for the entire planned feature set. **Any feature not fully wired to the backend by the submission deadline will trigger a global "Coming Soon" modal.** Tasks are scoped for ~30-minute AI-assisted development sprints to allow parallel frontend and backend progress.
 
**Cutoff rule:** any task still `[ ]` at **T-2 hours before the pitch** gets routed to the `ComingSoonModal` instead of blocking the demo.
 
## 🔎 Pre-Analysis: Codebase State vs. Next Phase
- **Backend Auth:** Express router is ready, but no authentication middleware, bcrypt hashing, or user credentials exist in the SQLite `users` table.
- **Streaks & Coins:** User streaks are stored as a simple integer counter. This needs refactoring to a daily transaction log (`user_streaks`) to avoid resetting issues and support historical passport analytics.
- **AI Core:** Image processing is in place, but calling external carbon APIs (OFF, Climatiq, Carbon Interface, Barcode Lookup) is entirely mock/stubbed.
- **Frontend UI:** App uses Expo Router and has basic views for Scan, Farm, and Leaderboard, but has no login screens, search input, or 3D scene rendering.

---

## ⏳ Remaining MVP & Demo Tasks

- [ ] **The Buffer:** Create the global `ComingSoonModal` component to route and block features not ready for the pitch.
- [ ] **Weekly Challenge Card:** Add UI to display the current challenge and squad progress (e.g. "4/7 days — plastic-free week").
- [ ] **Live Counter Setup:** Wire an on-screen counter for scans performed during the demo to show immediate impact.
- [ ] **Backup Video:** Record a high-quality 60-second walk-through of the happy path in case of network issues during the pitch.

---

## 🚀 Execution Plan (Aligned with PDF sequence)

### 🔒 Phase 1 — Foundation: Authentication & Database
*Existing State: `users` table initialized in `db.js` but lacks security credentials. No login/signup endpoints exist.*

- [ ] **DB - Alter Users Table:** Modify the `users` schema in [db.js](file:///e:/Career/hackathons/EcoScan/EcoScan/backend/src/db.js) to store `email` (unique) and `password_hash`. Include `email_verified` (boolean) and `verification_token`.
- [ ] **Backend - Bcrypt Password Hashing:** Set up `bcryptjs` in the backend auth service to hash passwords during user signup and verify them during login.
- [ ] **Backend - Secure Token Generator:** Implement JWT-based user sessions (`jsonwebtoken`). Generate a secure session token upon successful signup or login.
- [ ] **Backend - Auth Routes:** Create `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/session` (session validator) in `backend/src/routes/auth.js`.
- [ ] **Backend - Rate-Limiting:** Implement login rate-limiting middleware (e.g., using `express-rate-limit`) to block brute-force attempts on credentials.
- [ ] **Backend - Forgot Password Flow:** Create endpoints `POST /api/auth/forgot-password` and `POST /api/auth/reset-password` (stubbed email sending).
- [ ] **Frontend - Auth Screen Views:** Design and implement Expo Router login and signup screens with client-side password strength validation.

### 📊 Phase 2 — User Data Structure (Gamification Storage)
*Existing State: User strengths, coins, and saplings exist in ad-hoc columns. Need separate schema tables for robust tracking.*

- [ ] **DB - Separate Gamification Tables:** Create tables `user_streaks`, `user_challenges`, `user_squads`, and `user_subscriptions` in [db.js](file:///e:/Career/hackathons/EcoScan/EcoScan/backend/src/db.js).
- [ ] **DB - Log-Based Streaks:** Change the streak design to store daily logs (date + coins earned) instead of a simple counter.
- [ ] **Backend - Refactor Streak Rules:** Update backend streak checking in user routes to calculate active streaks dynamically by parsing the daily streak history logs.

### 🔗 Phase 3 — Frontend ↔ Backend Connection
*Existing State: Frontend screens use local mock states. Backend runs on Port 4000.*

- [ ] **Frontend - Secure Token Storage:** Integrate `expo-secure-store` to save JWT auth tokens securely on mobile devices.
- [ ] **Frontend - API Client Integration:** Update `axios` / `fetch` clients to pass the JWT bearer token in headers. Set up host IP routing dynamically for Android Emulator / iOS device development.
- [ ] **Frontend - Session Keep-Alive:** Check session status on app bootup, automatically redirecting logged-in users to the main dashboard and logged-out users to the auth flow.
- [ ] **Frontend - Client Validation & Errors:** Hook validation alerts to authentication forms, displaying specific user feedback (e.g., "Invalid credentials", "Password too weak").

### 🤖 Phase 4 — AI & Carbon Footprint Engine — Upgraded
*Existing State: Gemini vision parses images in `ai.js` returning estimates. No text search, external APIs, or category validation exist.*

#### 🔍 NEW — Product Text Search
- [ ] **Frontend - Search Inputs:** Add a search bar to the Home screen and the scan results view.
- [ ] **Backend - Fuzzy Search API:** Build a text search endpoint `GET /api/search` using SQL fuzzy matching (`LIKE` or SQLite FTS) against the local cache database first.
- [ ] **Frontend - Search Results View:** Display results showing product name, carbon score (A/B/C tier), category, and source confidence level.
- [ ] **Frontend - Tap-to-Details:** Enable tapping a text search result to open the full Eco Twin alternatives comparison panel.
- [ ] **Frontend - Search History Cache:** Cache recent searches locally on the device (using SQLite/AsyncStorage) for instant rendering.

#### 4.1 — Smarter Comparison Prompt
- [ ] **AI - Normalize Prompt:** Update the system prompt in [ai.js](file:///e:/Career/hackathons/EcoScan/EcoScan/backend/src/services/ai.js) to normalize quantities (e.g., carbon per 100g or per serving size) rather than raw packages, and factor in brand and packaging types.

#### 4.2 — Category-Locked Alternatives
- [ ] **Backend - Locked Category Detection:** Restrict alternatives recommendations so suggested swaps stay strictly within the same category (e.g., suggesting organic milk for cow milk, not fava beans).
- [ ] **Frontend - Cross-Category Toggle:** Add an optional tap button to expand suggestions to cross-category swaps (e.g., swapping meat for legumes).

#### 4.3 — Carbon Data: External API as Primary Source [REVISED]
- [ ] **API - Barcode Lookup:** Integrate Barcode Lookup API to map scanned barcode UPC/EAN values directly to name/category, reducing LLM Vision costs.
- [ ] **API - Open Food Facts:** Implement food product carbon extraction from the Open Food Facts API.
- [ ] **API - Carbon Interface & Climatiq:** Build API clients to route non-food queries (transportation, electricity) to Carbon Interface and general utilities to Climatiq.
- [ ] **Backend - Orchestrated Routing:** Write the routing flow: Check local cache → call Barcode Lookup if barcode exists → call category carbon API → feed API data + image to Gemini to generate localized context → store result.
- [ ] **Backend - LLM Fallback Estimator:** Tag output as 'AI-estimated' if external APIs timeout or fail, using Gemini vision to infer the footprint.

#### 4.4 — Data Quality Controls [UNCHANGED + ENHANCED]
- [ ] **DB - Cache Metadata:** Tag every lookup cache row as 'API-verified', 'AI-estimated', or 'Team-added'. Expire lookup cache after 30 days.
- [ ] **Frontend - Confidence Badge:** Render a clear confidence level indicator (e.g. "API Verified" vs "AI Estimated") next to carbon values.
- [ ] **Backend - Duplicate Checker:** Run fuzzy text matching on product names in the cache database to merge duplicate entries.
- [ ] **Admin - Content Panel:** Build a basic internal admin screen and API endpoints to allow manual review and adjustment of AI-estimated records.

### 🗺️ Phase 5 — Navigation Improvements
*Existing State: Navigation is managed screen-by-screen in Expo Router.*

- [ ] **Frontend - Reusable Back Button:** Code a shared, customizable `<BackButton />` component.
- [ ] **Frontend - Consistent Nav Flows:** Audit and apply the button to all sub-screens to ensure consistent back-stack behavior.

### 🌲 Phase 6 — Virtual Forest Visualisation Upgrade
*Existing State: `farm-screen.tsx` renders a basic 2D scroll grid.*

- [ ] **Frontend - 3D scene setup:** Integrate Three.js/Expo GL inside the farm screen to render a 3D landscape.
- [ ] **Frontend - Asset packs:** Load free pre-made 3D low-poly tree models (e.g. baobab, mangrove, cherry blossom) representing user saplings.
- [ ] **Frontend - Growth Animations:** Animate tree models scaling up based on the user's completed eco-coin milestones.
- [ ] **Frontend - Glowing Outlines:** Apply a glowing outline shader or asset variation to distinguish trees funded via real-world charity donations from virtual rewards.

### 📅 Phase 7 — Eco Twin Daily Planner [FREEMIUM FEATURE]
*Existing State: Route `coach.js` exists but only handles historical tips based on scans.*

- [ ] **Frontend - Entry Wizard:** Build step-by-step chat planner interface beginning with the prompt: *"What's your plan today?"*.
- [ ] **Frontend - Chip-Style Questions:** Render follow-up prompts as quick-tap choice chips (max 2 questions, e.g., shopping vs. cooking).
- [ ] **AI - Detail Extraction:** Combine answers and extract structured data (activity type, transport, ingredients, meal type) via a JSON-enforced Gemini prompt.
- [ ] **AI - Task Generation:** Generate 2-4 localized tasks with carbon data fetched from the Phase 4 database.
- [ ] **AI - Three Graded Options:** For each task, structure three choices:
  - **Option 1 (Baseline):** 0 coins, business-as-usual footprint.
  - **Option 2 (Moderate):** 3 coins, partial footprint reduction.
  - **Option 3 (Best):** 6 coins, maximum carbon savings.
- [ ] **Frontend - Selector UI:** Present the tasks and graded choices cleanly with coin rewards visible.
- [ ] **Backend - Completion Endpoint:** Implement `POST /api/planner/complete` to save selections, award coins, and generate a daily summary card ("Today's plan saved X kg CO2e").

### 💰 Revenue Streams Architecture
*Existing State: Stubs exist for paywalls and platform fees.*

- [ ] **Revenue Stream 1 - Pro Paywall Flow:** Design the Pro paywall blocking the Daily Planner, Global Ranking, and Carbon Passport export. Set up a automatic 7-day trial on signup with reminder alerts on days 5 and 7.
- [ ] **Global Ranking - Pro leaderboard:** Create global, country, and city rankings updated weekly. Limit free tier to local/squad leaderboards. Add a shareable rank card graphic.
- [ ] **Revenue Stream 2 - Eco Twin Store:** Create an in-app marketplace where users spend earned Eco Coins (no real money) on cosmetic virtual forest skins, seasonal themes, and custom squad banners.
- [ ] **Revenue Stream 3 - B2B Corporate dashboard:** Build a mockup employee dashboard showing aggregate company offsets, alongside generating mock ESG 'EcoScan Impact Reports'.
- [ ] **Revenue Stream 4 - Anonymised Data Insights:** Create a reporting compiler that outputs aggregated carbon footprints by Egyptian city/demographic for environmental consultancies.

### 🧪 Phase 8 — Testing & QA
*Existing State: Basic test script running endpoint checks in `test_endpoints.js`.*

- [ ] **QA - Authentication:** Test session expiration, incorrect passwords, and rate-limiting blocks.
- [ ] **QA - Database:** Check streak log consistency (logs date changes) and user coin balance integrity.
- [ ] **QA - APIs:** Simulate external carbon API failures and check fallback to Gemini Vision estimation.
- [ ] **QA - Text Search:** Test fuzzy search lookup speed (<50ms for cached items) and zero-result fallbacks.
- [ ] **QA - Nav & 3D Forest:** Validate navigation stack stability and 3D scene frame rate rendering on low-end test devices.
- [ ] **QA - Planner:** Test the logic loops of the Daily Planner flow to ensure accurate coin payouts.
- [ ] **QA - Load Test:** Perform mock concurrent queries on the text search route to verify cache hits.

---

## 💡 Key Architectural Suggestions & Best Practices

1. **Database Alteration Strategy:** During Phase 1 and 2 database expansions, use programmatic `ALTER TABLE IF NOT EXISTS` commands inside [db.js](file:///e:/Career/hackathons/EcoScan/EcoScan/backend/src/db.js) initialization. Avoid using database reset/drop scripts in production to prevent losing seeded mock user data.
2. **Session Security (JWT):** Store the JWT secret securely in `backend/.env`. Use an authorization middleware function (`authMiddleware.js`) to parse and validate token headers before executing endpoints for profiles, leaderboards, streaks, or planner tasks.
3. **Mobile Storage:** For React Native, secure storage is critical. Always store auth tokens in `expo-secure-store`. Avoid standard `AsyncStorage` for sensitive payloads like user access tokens.
4. **Offline Resilience:** Since connectivity is unpredictable, the frontend must detect connection losses. If offline, the search bar and barcode scan routes should fallback immediately to search/read from local cache storage on the device.
5. **3D Performance Tweaks:** Loading detailed 3D models in Expo WebGL can lag on older devices. Include a "Low Quality" toggle in app settings to swap 3D trees with high-performance 2D static sprites.
6. **Gemini JSON Enforcement:** When configuring Gemini model parameters, set response MIME type to `application/json` or append a system schema. This guarantees that structured output always conforms to the expected API contracts.

---
 
## ✅ Progress Tracking Notes
 
Use this space to log blockers, decisions, or scope cuts as the hackathon progresses.
 
| Time | Note |
|---|---|
| | |
| | |
| | |
