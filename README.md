# 🌍 EcoScan MVP - Hackathon Execution Plan
 
This repository contains the MVP for EcoScan, an AI-powered Carbon Footprint Scanner built with React Native and Node.js/FastAPI.

Apply the repository layout

## Repository Layout

- [Frontend starter](frontend/README.md) - mobile app workspace and dependency baseline
- [Backend starter](backend/README.md) - API workspace and dependency baseline
 
**Status legend:** `[ ]` Waiting · `[~]` In progress · `<span style="color:green">[x]</span>` Done
 
---
 
## ⏱️ Deadline Strategy
 
We are prioritizing core P1 features. To ensure a flawless demo presentation, the UI will contain navigation and buttons for the entire planned feature set. **Any feature not fully wired to the backend by the submission deadline will trigger a global "Coming Soon" modal.** Tasks are scoped for ~30-minute AI-assisted development sprints to allow parallel frontend and backend progress.
 
**Cutoff rule:** any task still `[ ]` at **T-2 hours before the pitch** gets routed to the `ComingSoonModal` instead of blocking the demo.
 
---
 
## 📱 Frontend Tasks (React Native)
 
- [ ] **Setup & Nav:** Initialize Expo, configure React Navigation (Bottom Tabs: Home, Scan, Farm, Squad).
- [ ] **The Buffer:** Create the global `ComingSoonModal` component.
- [ ] **Home Screen:** Implement the layout, focusing on the Daily Streak flame counter.
- [ ] **Scanner Core:** Integrate `expo-camera`. Add state handling for capturing and confirming an image.
- [ ] **Results UI:** Create the Carbon Score display component (color-coded A/B/C tiering).
- [ ] **Virtual Farm UI:** Create a simple 2D grid/scroll view that maps tree assets based on user state.
- [ ] **Squads UI:** Implement a `FlatList` component for the weekly leaderboard.
- [ ] **Weekly Challenge Card:** Display current challenge name + squad progress (e.g. "4/7 days — plastic-free week").
- [ ] **Carbon Passport Card (basic):** Static monthly summary view — category breakdown + one "equivalent impact" stat.
- [ ] **Redemption Flow UI:** "Carbon Heavy" tier modal — donation CTA (e.g. EGP 25) + tree certificate confirmation screen.
- [ ] **Integration:** Replace mock state with actual `fetch`/`axios` calls to the local backend.
---
 
## ⚙️ Backend Tasks (Node.js / FastAPI + SQLite)
 
- <span style="color:green">[x]</span> **Foundation:** Initialize project structure, set up router/controllers, and configure SQLite connection.
- <span style="color:green">[x]</span> **Data Seeding:** Create a script to populate the SQLite DB with ~200 mock products and baseline carbon metrics.
- <span style="color:green">[x]</span> **API - Core Scan (Mock):** Create `POST /api/scan` that accepts an image and returns a static JSON response.
- [ ] **API - AI Vision:** Integrate LangChain/OpenAI/Gemini API into the scan endpoint to identify the product and query the DB.
- <span style="color:green">[x]</span> **API - Virtual Farm:** Create `GET /api/farm/state` and `POST /api/farm/plant` for tiering, saplings, and tree planting certificates.
- <span style="color:green">[x]</span> **API - Gamification:** Create endpoints `GET /api/user/streak` and `POST /api/user/scan-success` to manage daily streaks and farm saplings.
- <span style="color:green">[x]</span> **API - Leaderboard:** Create `GET /api/squads/leaderboard` returning a sorted array of mock user scores.
- <span style="color:green">[x]</span> **API - Weekly Challenge:** Create `GET /api/challenge/current` and `POST /api/challenge/progress` (supports partial completion rewards).
- <span style="color:green">[x]</span> **API - Redemption:** Create `POST /api/redemption/donate` — mock charity webhook, returns a fake GPS coordinate + certificate payload for "Carbon Heavy" tier users.
- <span style="color:green">[x]</span> **Stretch - Receipt OCR:** Implement AWS Textract/Tesseract fallback logic for receipt analysis.
- <span style="color:green">[x]</span> **API - Receipt OCR Route:** Create `POST /api/scan/receipt` for Textract receipt extraction and structured normalization.
- <span style="color:green">[x]</span> **API - Challenge Data Model:** Store weekly/global challenges in SQLite and seed 10 reusable challenge rows.
---
 
## 🤖 AI Engine & Prompt Engineering Tasks
 
- [ ] **Feature Architecture Selection:** Base implementation uses **Option 1 (Free-Tier Structured Vision)** for MVP scanning, with mock fallback when API quota is exhausted.
- <span style="color:green">[x]</span> **AI Task - Safety Fallback:** Implement a deterministic mock safety net inside the service layer. If upstream AI APIs fail or timeout (>3 seconds), return high-fidelity mock data corresponding to the demo products to prevent application crashing.
- [ ] **AI Task - Structured Vision Controller:** Implement SDK initialization (OpenAI/Google GenAI) and enforce a strict JSON schema output matching the frontend TypeScript interfaces.
- [ ] **AI Task - Eco Twin Localization:** Fine-tune the system prompt for the LLM coach to respond with hyper-localized context relevant to Egypt and the Arab world (e.g. structural alternatives found in regional supermarkets).
- <span style="color:green">[x]</span> **AI Task - Carbon Score Tiering Logic:** Implement the A/B/C tier thresholds (Green Pioneer / Eco Aware / Carbon Heavy) used by both the Results UI and the monthly Farm Tier calculation.
- [~] **AI Task - OCR Parsing (P3):** Build out the prompt parsing mechanism for multi-item supermarket receipts, converting OCR blocks into iterable product lists. Current scope is Textract extraction plus structured receipt normalization; the richer prompt-based parser is still in progress.
---
 
## 💰 Monetization Hooks (Demo-Only Stubs)
 
> These don't need to be functional — judges should just *see* the business model is wired into the product, per the Revenue Models doc.
 
- [ ] **B2C Pro Paywall Stub:** Add a "✨ Go Pro – $2.99/mo" button on the Results screen (unlimited scans / advanced trends) → opens `ComingSoonModal`.
- [ ] **Affiliate Tag Stub:** Add a small "Sponsored alternative" label on one Eco Twin recommendation card to show the affiliate-commission mechanism.
- [ ] **B2B Dashboard Mockup Slide:** Static screenshot/mock of an aggregated, anonymized "workforce carbon offset" dashboard for the CSR pitch (no backend needed — pitch deck only).
- [ ] **Platform Fee Line Item:** On the Redemption donation screen, show a transparent fee breakdown (e.g. "EGP 25 tree + EGP 2 platform fee") to demonstrate revenue stream #5 live.
---
 
## 🎤 Demo & Pitch Tasks
 
- [ ] **Live Counter Setup:** Wire a simple on-screen counter for scans performed during the demo (for judge-facing impact metrics).
- [ ] **Seed Demo Data:** Pre-load 1–2 demo user accounts with enough scan history (~14 days) so Eco Twin and Carbon Passport have data to render.
- [ ] **Judge's Own Carbon Passport:** Prepare a flow to generate a personalized report live for a judge who scans something on the spot.
- [ ] **Slide Deck:** Problem → Solution → Live Demo → Monetization (5 streams) → SDG slide → Roadmap.
- [ ] **Backup Video:** Record a 60-second screen capture of the full happy path in case live demo / wifi fails.
---

 
## ✅ Progress Tracking Notes
 
Use this space to log blockers, decisions, or scope cuts as the hackathon progresses.
 
| Time | Note |
|---|---|
| | |
| | |
| | |
