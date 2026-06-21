# 🌍 EcoScan - API Keys Setup & Rotation Architecture Guide

This comprehensive guide describes the API configurations, model selections, database key storage, rotation fallback logic, and the 24-hour reset mechanism implemented in the EcoScan backend. This document serves as the single source of truth for both developers and AI agents.

---

## 📋 Table of Contents
1. [Required APIs & Model Options](#1-required-apis--model-options)
2. [Database Schema (`vision_apis` & `reasoning_apis`)](#2-database-schema-vision_apis--reasoning_apis)
3. [Key Rotation & Fallback Logic](#3-key-rotation--fallback-logic)
4. [The 24-Hour Reset Mechanism](#4-the-24-hour-reset-mechanism)
5. [Step-by-Step API Key Acquisition](#5-step-by-step-api-key-acquisition)
6. [How to Seed Keys into the Database](#6-how-to-seed-keys-into-the-database)

---

## 1. Required APIs & Model Options

EcoScan utilizes two main AI providers (Google AI Studio and Groq Console) depending on the task's resource profile:

### A. Vision API Layer (Product Scan & OCR)
* **Purpose**: Identifies products from raw images and parses supermarket receipt line items.
* **Database Table**: `vision_apis`
* **Supported Models**:
  * **Gemini 2.5 Flash / Gemini 1.5 Flash** (Google) - *Default fallback*
  * **Llama 4 Scout** (Groq)
  * **Qwen 3.6 27B** (Groq)

### B. Reasoning & Coaching Layer (Eco Twin Coach)
* **Purpose**: Generates hyper-localized green alternative recommendations and weekly summary audits.
* **Database Table**: `reasoning_apis`
* **Supported Models**:
  * **Llama 3.3 70B** (Groq) - *Highly recommended for Arabic & reasoning*
  * **Qwen 3.6 27B** (Groq)
  * **Gemini 2.5 Flash** (Google)

### C. Speech-to-Text Layer (Voice Scan - Optional Upgrade)
* **Purpose**: Transcribes user voice commands (e.g. "I bought Juhayna milk") into text.
* **Supported Models**:
  * **Whisper Large v3** / **Whisper Large v3 Turbo** (Groq)

---

## 2. Database Schema (`vision_apis` & `reasoning_apis`)

To handle API rate limits and key exhaustion, key metadata is stored in two identical SQLite tables: `vision_apis` and `reasoning_apis`.

### Table Structure:
```sql
CREATE TABLE IF NOT EXISTS [vision_apis | reasoning_apis] (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  api_key TEXT UNIQUE NOT NULL,
  provider TEXT NOT NULL,           -- 'gemini' or 'groq'
  model_name TEXT NOT NULL,         -- e.g., 'gemini-1.5-flash', 'llama-3.3-70b-versatile'
  daily_limit INTEGER DEFAULT 1000, -- Maximum requests allowed per day
  usage_count INTEGER DEFAULT 0,    -- Running total of successful requests
  status TEXT DEFAULT 'ready to work', -- 'ready to work' or 'out of work'
  last_limit_reached TEXT           -- ISO 8601 timestamp when status flipped to 'out of work'
);
```

---

## 3. Key Rotation & Fallback Logic

Instead of loading a single static API key from `.env`, the service layer interacts with a database rotator service.

### Selection and Fallback Flow Chart:
```mermaid
graph TD
    A[Start API request] --> B[Check and reset expired 'out of work' keys]
    B --> C[Fetch first key with status 'ready to work']
    C -->|Key Available| D[Execute LLM call using selected key]
    C -->|No Keys Available| E[Return High-Fidelity Cairo Mock Fallback Data]
    D -->|Request Succeeds| F[Increment key usage_count & return response]
    D -->|Rate Limit Exceeded HTTP 429 / Quota Error| G[Mark key as 'out of work' & set timestamp]
    G --> C
```

---

## 4. The 24-Hour Reset Mechanism

When an API key hits its quota limit (triggering an HTTP 429 error or a specific API quota exceeded exception), its status is updated to `'out of work'`, and the current datetime is stored in `last_limit_reached`.

To recycle these keys without requiring heavy background polling cron jobs, the backend uses a **Lazy-Evaluation Reset Mechanism**. Every time the application queries for an active API key, it executes the following cleanup routine first:

```javascript
// Clean and reset expired keys
async function resetExpiredKeys(tableName) {
  const query = `
    UPDATE ${tableName}
    SET status = 'ready to work',
        usage_count = 0,
        last_limit_reached = NULL
    WHERE status = 'out of work'
      AND datetime(last_limit_reached, '+24 hours') <= datetime('now')
  `;
  await db.run(query);
}
```

This ensures that precisely 24 hours after a key was marked as exhausted, it resets to `'ready to work'` and becomes available for the rotator again.

---

## 5. Step-by-Step API Key Acquisition

### A. How to Get a Google Gemini API Key
1. **Search**: Search Google for `"Google AI Studio"` or navigate directly to [https://aistudio.google.com/](https://aistudio.google.com/).
2. **Login**: Log in using any standard Google / Gmail account.
3. **Generate Key**:
   * Click on the blue **"Get API key"** button located on the top left sidebar.
   * Click **"Create API key"**.
   * Select a Google Cloud project (or create a new one instantly).
   * Click **"Create API key in existing project"**.
4. **Copy**: Copy the generated key string (begins with `AIzaSy...`).

### B. How to Get a Groq API Key
1. **Search**: Search Google for `"Groq Console"` or navigate directly to [https://console.groq.com/](https://console.groq.com/).
2. **Login**: Log in using your email/GitHub account.
3. **Generate Key**:
   * Go to the **"API Keys"** section in the left sidebar menu.
   * Click **"Create API Key"**.
   * Give it a label name (e.g. `EcoScan-API`).
   * Click **"Submit"**.
4. **Copy**: Copy the generated key immediately (begins with `gsk_...`). *It will only display once.*

---

## 6. How to Seed Keys into the Database

Once you have your keys, insert them into the SQLite database. You can do this by adding them to the `.env` file first (as a baseline) or by running SQL queries directly:

### Environment File Setup (`backend/.env`):
```env
PORT=4000
GEMINI_API_KEY=AIzaSyYourKeyHere
GROQ_API_KEY=gsk_YourKeyHere
```

### SQL Seed Queries:
```sql
-- Insert a Gemini Vision Key
INSERT INTO vision_apis (api_key, provider, model_name, daily_limit)
VALUES ('AIzaSyYourKeyHere', 'gemini', 'gemini-1.5-flash', 1500);

-- Insert a Groq Reasoning Key (Llama 3.3)
INSERT INTO reasoning_apis (api_key, provider, model_name, daily_limit)
VALUES ('gsk_YourKeyHere', 'groq', 'llama-3.3-70b-versatile', 1000);
```
