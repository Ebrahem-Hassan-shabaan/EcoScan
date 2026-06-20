# 🎯 EcoScan Hackathon Quests & Suggestions

This quest log contains actionable next steps, technical recommendations, and roadmap guides for the EcoScan development team.

---

## ✅ Completed Milestones
- **Dependency Resolving**: Installed `@google/generative-ai` and `@aws-sdk/client-textract` to prevent startup crashes.
- **SQLite Seeding Repair**: Patched `seed.js` to dynamically inspect challenge table columns and resolve the `slug` column syntax crash.
- **Verification Testing**: Created `backend/src/test_endpoints.js` to execute 11 request checks against the API server. Confirmed 11/11 tests pass successfully.

---

## 🗺️ Active Quests

### 🛡️ Quest 1: Connect Frontend to Backend (P1 - Must)
* **Goal**: Replace static mock states in the React Native / Expo application with actual HTTP requests to the local Node.js API (Port 4000).
* **Endpoints to wire**:
  - Home Screen -> `GET /api/user/streak?userId=1` and `GET /api/farm/state?userId=1`
  - Scan Screen -> `POST /api/scan` (with raw Base64 image payload)
  - Farm Screen -> `POST /api/farm/plant` (unlocking saplings -> tree transitions)
  - Squads Screen -> `GET /api/squads/leaderboard`
  - Challenges -> `GET /api/challenge/current` and `POST /api/challenge/progress`
* **Suggested Tooling**: Use `axios` or native `fetch` with an environment configuration file resolving the local IP address (since Android emulator/iOS devices require the host computer's local IP, e.g., `http://192.168.x.x:4000`, instead of `localhost`).

### 🤖 Quest 2: Configure Gemini API Key (P1 - Must)
* **Goal**: Enable real AI product scans and localized recommendations.
* **Instructions**:
  1. Open or create the [backend/.env](file:///d:/Self%20Study%20programming/Hackthon/EcoScan/backend/.env) file.
  2. Add your Google Gemini API Key:
     ```env
     GEMINI_API_KEY=your_gemini_api_key_here
     PORT=4000
     ```
  3. Restart the backend server. The services will transition from returning fallback mock products to querying live vision models.

### 🧾 Quest 3: Wire AWS Textract for Receipts (P3 - Stretch)
* **Goal**: Enable thermal receipt OCR analysis.
* **Instructions**:
  - Configure AWS credentials in `.env`:
    ```env
    AWS_ACCESS_KEY_ID=your_key
    AWS_SECRET_ACCESS_KEY=your_secret
    AWS_REGION=us-east-1
    ```
  - The receipt scanner service in [receiptOcr.js](file:///d:/Self%20Study%20programming/Hackthon/EcoScan/backend/src/services/receiptOcr.js) will automatically pick up these credentials to process receipt images.

### 👥 Quest 4: Multi-User Leaderboard Seeding (P2 - Should)
* **Goal**: Make the weekly leaderboard look realistic for the pitch demo.
* **Instructions**:
  - Modify [seed.js](file:///d:/Self%20Study%20programming/Hackthon/EcoScan/backend/src/seed.js) to generate 5-10 extra mock user accounts with differing `eco_coins` and `streak` parameters, then run `node src/seed.js` to populate the leaderboard.

---

## 💡 Architectural Advice & Recommendations

1. **Host IP Resolution for Mobile Dev**: React Native runs on mobile devices/emulators. Always bind your host machine's IP (e.g. `192.168.1.100`) rather than `localhost` or `127.0.0.1` inside your frontend API client configuration.
2. **AI Error Tolerances**: Keep the deterministic mock fallbacks active! They act as a critical safety net during live pitches when internet latency or API quotas are high.
3. **Database Security**: For the hackathon scale, SQLite3 is perfect. If scaling post-hackathon, transition the model mapping schemas inside [db.js](file:///d:/Self%20Study%20programming/Hackthon/EcoScan/backend/src/db.js) to PostgreSQL using an ORM like Prisma or Sequelize.
