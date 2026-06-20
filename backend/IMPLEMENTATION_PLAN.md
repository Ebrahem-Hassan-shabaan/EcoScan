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
│   ├── database.js       # SQLite database initialization & seeding
│   ├── routes/           # Router modules (scan, users, squads, etc.)
│   ├── controllers/      # Route handler logic
│   └── services/         # AI integration, database queries
├── package.json
└── README.md
```

## Database Schema & Products
A seed database will be created using SQLite containing ~200 mock products and their estimated carbon footprint scores/categories.
- **Product Categories**: Food, Textiles, Electronics, etc.
- **Tiers**: A (Green Pioneer), B (Eco Aware), C (Carbon Heavy)
