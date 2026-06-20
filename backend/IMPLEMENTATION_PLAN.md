# EcoScan Backend Implementation Plan

This document details the setup and backend architecture implementation plan for the EcoScan MVP.

## Setup Instructions

1. **Prerequisites**: Ensure Node.js (v16+) is installed.
2. **Installation**:
   - Navigate to the `backend` directory.
   - Run `npm install` to download dependencies:
     - `express` (routing)
     - `cors` (cross-origin resource sharing)
     - `dotenv` (environment variables)
     - `morgan` (HTTP request logging)
     - `sqlite3` (database driver)
     - `zod` (validation)
     - `nodemon` (development hot-reloading)
3. **Running the Server**:
   - For development: `npm run dev` (starts nodemon)
   - For production: `npm start` (starts node)

## Proposed Backend Directory Structure
```
backend/
├── src/
│   ├── index.js          # Express server entry point
│   ├── db.js             # SQLite database initialization & helpers
│   ├── seed.js           # Database seeding script
│   ├── routes/           # Router modules (scan, user, farm, squads, challenge, redemption, ocr)
│   └── services/         # AI integration, OCR, database-backed helpers
├── package.json
└── README.md
```

## Database Schema & Products
A seed database will be created using SQLite containing ~200 mock products and their estimated carbon footprint scores/categories.
- **Product Categories**: Food, Textiles, Electronics, etc.
- **Tiers**: A (Green Pioneer), B (Eco Aware), C (Carbon Heavy)

## Current Backend Status
- Express app is wired in `src/index.js` with `/api/scan`, `/api/user`, `/api/farm`, `/api/squads`, `/api/challenge`, `/api/redemption`, and `/api/scan/receipt`.
- SQLite schema and seeding live in `src/db.js` and `src/seed.js`.
- OCR receipt extraction is implemented with AWS Textract fallback normalization.
- AI vision integration is implemented through Gemini in `src/services/ai.js` with a safe mock fallback.
- Each developer should keep `backend/.env` local and use `backend/.env.example` as the template.
