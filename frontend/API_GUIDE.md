# 🌍 EcoScan RESTful API & Integration Guide

This guide describes the backend RESTful API endpoints and provides tips and code snippets for integrating them into the React Native frontend application.

## 🚀 Base URL

During local development, the backend server runs on port `4000`.
- **Local Dev Base URL**: `http://localhost:4000/api` or `http://10.0.2.2:4000/api` (Android Emulator loopback)
- Ensure your backend `.env` has the correct `GEMINI_API_KEY` loaded for AI features.

---

## 📋 Endpoints Reference

### 1. Carbon Scanner Core
Used to scan individual items by barcode, text search, or uploading an image for AI Vision.

- **URL**: `/scan`
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "barcode": "011122233311",         // Optional: barcode string
    "product_name": "Whole Cow Milk",   // Optional: search query
    "image_base64": "data:image/jpeg;base64,...", // Optional: Vision input
    "image_url": "https://...",        // Optional: Image URL for vision
    "use_vision": true                 // Optional: Force vision endpoint
  }
  ```
- **Response**:
  ```json
  {
    "product": {
      "id": 11,
      "name": "Whole Cow Milk",
      "carbon_kg": 3.2,
      "category": "dairy"
    },
    "carbon_kg": 3.2,
    "tier": "B",
    "eco_twin_advice": {
      "advice": "Swapping cow milk for oat milk is a massive step forward. Juhayna local oat milk is readily available at Metro and Carrefour in Cairo!",
      "alternatives": [
        {
          "name": "Juhayna Oat Milk",
          "carbon_kg": 0.9,
          "category": "dairy",
          "co2_savings": 2.3,
          "impact_equivalent": "equivalent to charging your phone in Cairo for 250 times",
          "sponsored": true,
          "affiliate_link": "https://ecoscan.eg/partner/juhayna-oat-milk"
        }
      ]
    }
  }
  ```

---

### 2. Eco Twin Localized Coach
Fetches personalized weekly coach tips and footprint statistics based on the user's historical scans.

- **URL**: `/coach/recommendations`
- **Method**: `GET`
- **Query Parameters**:
  - `userId` (number, default: `1`)
- **Response**:
  ```json
  {
    "user_id": 1,
    "name": "Demo User",
    "streak": 9,
    "eco_coins": 259,
    "coach_advice": {
      "summary": "Ahlan! Your scans over the past week have totalized 104 kg CO2e. Dairy products have contributed the most.",
      "weekly_tip": "When you're shopping at Carrefour or Seoudi this week, consider choosing local Egyptian dairy brands like Domty or Juhayna.",
      "savings_achievement": "Mashallah! By choosing local alternatives, you're helping green Egypt's future."
    }
  }
  ```

---

### 3. Receipt OCR Scanner
Analyzes entire supermarket receipts and converts them into structured lists of items with individual carbon scoring and greener alternatives.

- **URL**: `/scan/receipt`
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "image_base64": "data:image/jpeg;base64,...", // Optional
    "image_url": "https://..."                   // Optional
  }
  ```
- **Response**:
  ```json
  {
    "mode": "gemini_vision", // "gemini_vision" | "textract" | "mock_fallback"
    "success": true,
    "receipt": {
      "merchant_name": "Metro Market Zamalek",
      "receipt_date": "2026-06-20",
      "items": [
        {
          "item_name": "Domty Feta Cheese 250g",
          "quantity": 1,
          "price": 35,
          "carbon_kg": 2.2,
          "category": "dairy",
          "tier": "B",
          "alternative": {
            "name": "Gebna Areesh (Local Farmer)",
            "carbon_kg": 0.8,
            "co2_savings": 1.4,
            "sponsored": false,
            "affiliate_link": ""
          }
        }
      ]
    }
  }
  ```

---

### 4. Virtual Farm & Trees
Manages the virtual tree-planting game and tracks ecological milestones.

- **GET `/farm/state`**: Get farm tier, sapling count, and planted trees.
  - **Query Parameters**: `userId`
  - **Response**:
    ```json
    {
      "user_id": 1,
      "tier": "Green Pioneer", // "Green Pioneer" | "Eco Aware" | "Carbon Heavy"
      "saplings": 25,
      "trees_planted": 5,
      "eco_coins": 250,
      "total_carbon_scanned": 12.8,
      "streak": 5
    }
    ```

- **POST `/farm/plant`**: Redeme 5 saplings (50 eco coins) to plant a real-world tree.
  - **Request Body**: `{ "userId": 1, "saplings": 5 }`
  - **Response**:
    ```json
    {
      "trees_planted": 1,
      "coordinates": { "lat": "30.0444", "lng": "31.2357" }, // Egypt reforestation zone
      "certificate_id": "CERT-1-1718900000000",
      "charity": "Green Future Egypt",
      "trees_still_growing": 1
    }
    ```

---

### 5. Leaderboard & Squads
Retrieve weekly ranking of squad members or community users sorted by eco coins.

- **URL**: `/squads/leaderboard`
- **Method**: `GET`
- **Response**:
  ```json
  {
    "leaderboard": [
      {
        "rank": 1,
        "user_id": 1,
        "name": "Eco Warrior",
        "eco_coins": 120,
        "streak": 5,
        "scans_this_week": 8
      }
    ]
  }
  ```

---

### 6. User Stats & Streak updates
Manages daily usage streaks and coin accumulation.

- **GET `/user/streak`**: Retrieve a user's current streak and coins.
  - **Query Params**: `userId`
  - **Response**: `{ "user": { "id": 1, "name": "Demo User", "streak": 5, "last_scan_date": "2026-06-20", "eco_coins": 120 } }`

- **POST `/user/scan-success`**: Award coins and update streak after a successful scan.
  - **Request Body**: `{ "userId": 1, "productId": 11, "carbon_kg": 3.2 }`
  - **Response**: `{ "user": { ... }, "awarded_coins": 4 }`

---

### 7. Weekly Challenges
Check and update weekly sustainability challenges (e.g. "Plastic-Free Week").

- **GET `/challenge/current`**: Get current active challenge details.
  - **Response**: `{ "challenge_id": 1, "name": "Plastic-Free Week", "description": "Scan 5 plastic-free items", "target": 5, "reward_coins": 50, "challenge_key": 2938 }`

- **POST `/challenge/progress`**: Increment user completion towards the active challenge.
  - **Request Body**: `{ "userId": 1, "itemsCompleted": 4 }`
  - **Response**: `{ "challenge_name": "Plastic-Free Week", "progress": 4, "target": 5, "percent_complete": 80, "completed": false, "reward_coins": 0 }`

---

### 8. Offset Donations ("Carbon Heavy" Tier)
Brings real-world impact for high carbon footprints. Allow users in the "Carbon Heavy" tier to donate and plant a tree.

- **URL**: `/redemption/donate`
- **Method**: `POST`
- **Request Body**: `{ "userId": 1, "donation_egp": 25 }`
- **Response**:
  ```json
  {
    "success": true,
    "certificate": {
      "certificate_id": "CERT-1-1718900000000",
      "recipient": "Eco Warrior",
      "donation_amount": "EGP 25",
      "platform_fee": "EGP 2",
      "trees_planted": 1,
      "charity_partner": "Green Future Egypt",
      "coordinates": { "lat": "30.0125", "lng": "31.2051" },
      "satellite_map_url": "https://maps.google.com/?q=30.0125,31.2051",
      "issue_date": "2026-06-20T13:40:03Z",
      "impact_statement": "Your donation will plant 1 native tree(s) in Egypt's Green Belt Initiative."
    },
    "remaining_eco_coins": 95
  }
  ```

---

## 💡 React Native Integration Tips

### 1. Handling Loopbacks in Simulators/Emulators
When fetching from a local backend on your computer:
- **iOS Simulator**: Uses `http://localhost:4000`
- **Android Emulator**: Uses `http://10.0.2.2:4000` (since `localhost` refers to the emulator's inner network interface).

```javascript
import { Platform } from 'react-native';

const BASE_URL = Platform.select({
  ios: 'http://localhost:4000/api',
  android: 'http://10.0.2.2:4000/api',
});
```

### 2. Sending Captures to the Vision Scanner
React Native's `expo-camera` or `expo-image-picker` generates a local file URI (e.g. `file://...`). Convert it to a **base64** string before sending it to the backend:

```javascript
import * as FileSystem from 'expo-file-system';

const scanReceiptImage = async (imageUri) => {
  try {
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const response = await axios.post(`${BASE_URL}/scan/receipt`, {
      image_base64: `data:image/jpeg;base64,${base64}`
    });

    return response.data;
  } catch (error) {
    console.error('Scan error', error);
  }
};
```

### 3. Displaying Affiliate Tags / Sponsored Swaps
To satisfy the monetization requirements, search the Eco Twin alternatives for items where `sponsored === true` and display a custom badge/label:

```javascript
{alternative.sponsored && (
  <View style={styles.sponsoredBadge}>
    <Text style={styles.sponsoredText}>Sponsored alternative</Text>
  </View>
)}
```

### 4. Global fallback to "Coming Soon" Modal
Ensure your UI incorporates a global `ComingSoonModal` if you plan to extend features. Call a helper handler if requests fail or when hitting stubs:
```javascript
const handleStubPress = () => {
  // Trigger global Coming Soon modal emitter or context state
  globalComingSoonModal.show();
};
```
