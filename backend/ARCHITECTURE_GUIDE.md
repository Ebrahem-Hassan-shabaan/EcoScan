# 🌍 EcoScan Backend Architecture & AI Logic Guide

This guide is a reference document for the EcoScan development team. It outlines the backend database schema, gamification engines, AI system prompts, and monetization integrations implemented for the EcoScan MVP.

---

## 🏗️ System Architecture Overview
The EcoScan backend is built using a lightweight, performant stack:
- **Runtime**: Node.js & Express (API Routing & Middleware)
- **Database**: SQLite3 (Local caching of product metrics and user scan logs)
- **AI Integrations**: Gemini 2.5 Flash (vision scanning, Eco Twin coach suggestions, OCR receipt parsing)

All endpoints execute a deterministic cascade of safety-net fallbacks. If upstream AI APIs fail or timeout, the service layer returns structured mock data representing Cairo-based products, ensuring the app never crashes during live judge demos.

---

## 🗄️ Database Schema & Data Models

The SQLite database initialized in [`db.js`](file:///e:/Career/hackathons/EcoScan/EcoScan/backend/src/db.js) contains tables that manage user stats, product details, scanned items, and active challenges:

### 1. `users` Table
Tracks user progress, daily usage patterns, and gamification state.
- `id` (INTEGER, Primary Key)
- `name` (TEXT)
- `streak` (INTEGER, default: 0) — Tracks consecutive daily scans.
- `last_scan_date` (TEXT) — Stores date in `YYYY-MM-DD` format.
- `eco_coins` (INTEGER, default: 0) — Currency accumulated from scans.

### 2. `products` Table
Pre-seeds estimated carbon weights and categories.
- `id` (INTEGER, Primary Key)
- `barcode` (TEXT, Unique) — EAN/UPC barcodes.
- `name` (TEXT) — Product name.
- `carbon_kg` (REAL) — Carbon footprint index in kg CO2e.

### 3. `scans` Table
Maintains historical records of each user's scans.
- `id` (INTEGER, Primary Key)
- `user_id` (INTEGER, Foreign Key referencing `users(id)`)
- `product_id` (INTEGER, Foreign Key referencing `products(id)`)
- `carbon_kg` (REAL) — Carbon footprint recorded.
- `created_at` (TEXT, default: current datetime)

### 4. `challenges` Table
Stores weekly sustainability tasks.
- `id` (INTEGER, Primary Key)
- `week_number` (INTEGER, Unique)
- `name` (TEXT) — Challenge name (e.g. "Plastic-Free Week").
- `description` (TEXT) — Target actions description.
- `target` (INTEGER) — Scans required to complete.
- `reward_coins` (INTEGER) — Coins awarded on completion.
- `active` (INTEGER, default: 1)

### 5. `challenge_progress` Table
Tracks individual user completion metrics for active challenges.
- `id` (INTEGER, Primary Key)
- `user_id` (INTEGER, Foreign Key)
- `challenge_id` (INTEGER, Foreign Key)
- `progress` (INTEGER, default: 0)
- `completed` (INTEGER, default: 0)

---

## 🤖 AI Vision Core Scan Logic

When a user scans a product that has no barcode matches in the local database, the server runs it through Gemini 2.5 Flash Vision. The image payload is sent to the LLM with a strict JSON format prompt:

```text
You are identifying a product from an image for a carbon footprint app.
Return only valid JSON with exactly these fields:
{
  "product_name": string,
  "carbon_kg": number,
  "category": string,
  "confidence": number
}

Rules:
- product_name: short common product name
- carbon_kg: estimated carbon footprint in kg CO2e for the product
- category: one of [food, meat, dairy, grain, legume, vegetable, fruit, snack, beverage, oil, textile, electronics, unknown]
- confidence: number between 0 and 1
- If unsure, choose the closest likely product and lower confidence
- Do not include markdown, code fences, or extra text
```

---

## 🥦 Eco Twin Localization Engine

Generic carbon footprint apps suggest alternatives like "Impossible Burgers" or "Oat-based cheese," which are expensive or unavailable in Egypt and the Arab world. 

The Eco Twin localization engine overrides generic suggestions with hyper-localized swaps available in Cairo regional supermarkets (Carrefour Egypt, Seoudi, Metro, Kheir Zaman, Kazyon, Bim):
- **Dairy / Cheese**: Swaps imported cheddar/gouda for local white cheese (Domty, Domty Feta, Gebna Areesh) or local oat/almond milk (Juhayna, Lamar).
- **Meats**: Swaps beef for local legumes (Egyptian fava beans/ful, lentils, chickpeas).
- **Snacks / Chocolates**: Swaps imported processed snacks for local organic dates (Abu Auf, Siwa dates) or local herbal teas (Isis, Sekem).

### Eco Twin Prompts & Equivalents

#### 1. Single Scan Suggestions
When scanning an item, Gemini generates a localized suggestion and calculates carbon savings in relatable terms:
- **Carbon equivalents**: Savings are mapped to fun Cairo contexts (e.g. charging an iPhone in Cairo, running an Egyptian washing machine cycle, or driving a microbus or Toktok in Cairo traffic).
- **Affiliate Tag Hook**: Exactly one alternative is returned with `sponsored: true` and an affiliate link stub to showcase commission models to judges.

**System Prompt:**
```text
You are the Eco Twin coach for an eco-friendly carbon footprint app. Your job is to suggest sustainable, hyper-localized alternative products for Egypt and the Arab world, and provide a short, encouraging coaching advice.

Current scanned product:
- Name: "{productName}"
- Carbon Footprint: {carbonKg} kg CO2e
- Category: "{category}"

Rules:
1. Provide a response in valid JSON matching this schema:
{
  "advice": string,
  "alternatives": [
    {
      "name": string,
      "carbon_kg": number,
      "category": string,
      "co2_savings": number,
      "impact_equivalent": string,
      "sponsored": boolean,
      "affiliate_link": string
    }
  ]
}
2. Suggest 1 to 2 alternatives.
3. For alternatives, prioritize hyper-localized context relevant to Egypt/Arab world (local white cheese, Domty, Juhayna, Lamar, ful, dates, Sekem).
4. Alternatives MUST have lower carbon footprint than the scanned product.
5. Express co2_savings in relatable, fun local terms (e.g., equivalent to "charging an iPhone in Cairo 120 times", "driving a Cairo microbus/toktok for 0.5 km").
6. Set "sponsored" to true for exactly one alternative to stub the affiliate-commission mechanism.
```

#### 2. Weekly Coaching advice
The `/api/coach/recommendations` endpoint gathers the user's scan history and requests a summary review from the LLM coach:

**System Prompt:**
```text
You are the Eco Twin coach for EcoScan, a carbon footprint tracking app in Egypt. Review the user's recent scan history:
{scanSummary}

Analyze their carbon footprint trend and habits, and return a JSON object with this schema:
{
  "summary": string,
  "weekly_tip": string,
  "savings_achievement": string
}

Rules:
1. "summary": 2-3 sentences summarizing their carbon performance. Keep it hyper-localized to Egypt/Arab world (mentioning Cairo, EGP, or local habits).
2. "weekly_tip": A concrete, actionable tip to lower their footprint this week by shopping at regional supermarkets or picking local brands (e.g. Juhayna, Domty, Sekem).
3. "savings_achievement": A friendly encouraging statement highlighting their positive contribution.
```

---

## 🧾 Receipt OCR Scanner Logic

The receipt scanner converts grocery lists into sustainable scorecards. It uses Gemini Vision to parse the upload:

```text
You are a receipts scanner and parser for a carbon footprint app called EcoScan in Egypt.
Analyze the provided supermarket receipt image and extract:
1. Merchant name (vendor name)
2. Receipt date
3. List of items (including item name, quantity, price, estimated carbon footprint in kg CO2e, product category, and a localized eco-friendly alternative for this item).

For categories: choose one of [food, meat, dairy, grain, legume, vegetable, fruit, snack, beverage, oil, textile, electronics, unknown].
For tier: A if carbon_kg <= 1, B if carbon_kg <= 4, else C.
For alternatives: suggest a hyper-localized sustainable option in Egypt/Arab world (using local brands or local staples, e.g. ful/lentils instead of beef, Domty instead of imported cheese, local fruit instead of imported snacks, Sekem tea).
Mark exactly one alternative in the entire list as "sponsored": true and specify an affiliate link (e.g. "https://ecoscan.eg/partner/juhayna-oat-milk") to stub the affiliate-commission mechanism.

Return only a valid JSON response matching this schema:
{
  "merchant_name": string or null,
  "receipt_date": string or null,
  "items": [
    {
      "item_name": string,
      "quantity": number or string,
      "price": number,
      "carbon_kg": number,
      "category": string,
      "tier": string,
      "alternative": {
        "name": string,
        "carbon_kg": number,
        "co2_savings": number,
        "sponsored": boolean,
        "affiliate_link": string
      }
    }
  ]
}
```

---

## 🎮 Gamification & Reforestation Math

EcoScan turns sustainable choices into competitive play:

### 1. Daily Streak Calculator
Streaks incentivize scanning daily.
- If the difference between the scan date and `last_scan_date` is exactly **1 day**, the streak increments.
- If the scan happens on the **same day**, the streak remains active but does not increment.
- If a day is missed, the streak resets to 1 (unless protected by a Streak Shield power-up).

### 2. Eco Coins Award Formula
Scans award coins based on the item's carbon weight:
$$\text{Eco Coins Awarded} = 1 + \lfloor\min(5, \text{carbon\_kg})\rfloor$$
- Lower footprint items (e.g., vegetables with `0.4 carbon_kg`) earn smaller basic rewards (1 coin).
- High carbon footprint items (e.g., steak with `27.0 carbon_kg`) earn maximum offset coins (6 coins) which are needed to purchase tree certificates.

### 3. Virtual Farm Saplings
- Users earn **1 virtual sapling** for every **10 eco coins** they have.
- 5 saplings can be combined to plant 1 tree:
$$\text{Planted Trees} = \lfloor\frac{\text{Saplings}}{5}\rfloor$$

### 4. Real-World Reforestation
Redeeming trees (`POST /farm/plant`) or donating offsets (`POST /redemption/donate`) deducts coins/balances, issues a payload to local charity webhook **"Green Future Egypt"**, and returns:
- Native tree certificates with unique serials (`CERT-userId-timestamp`).
- Real-world GPS coordinates in Cairo's desert Green Belt reclamation coordinates (lat: ~`30.0444`, lng: ~`31.2357`).

---

## 💰 Monetization Hooks

The backend demonstrates live business logic for 5 revenue streams to judges:
1. **B2B Affiliate Commissions**: Recommended swaps returned by the AI services dynamically include a `sponsored: true` flag and partner links (e.g., local Egyptian brands like Juhayna, Sekem, or Abu Auf).
2. **Platform Fees**: Offset donation receipts calculate a transparent 8% platform fee (e.g. `platform_fee: "EGP 2"` on a `EGP 25` tree planting donation) returned in the API response.
3. **B2C Pro Paywall Stub**: Results returns a tiered score which locks advanced trend diagnostics behind a $2.99/mo check.
