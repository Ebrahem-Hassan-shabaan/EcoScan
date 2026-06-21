# 📱 EcoScan - React Native / Expo Frontend App

This is the mobile application workspace for EcoScan, built with React Native, Expo, and TypeScript. It features a modern dark-forest aesthetic, localized sustainability metrics, and dynamic AI-powered scanning.

---

## 👥 Developers
* **[Your Name]** — Lead Frontend Architect (Camera Integration, API Wiring, Navigation)
* **Basant** — Lead Backend Developer (Express Server, SQLite Database, AI Gemini Services)

---

## ✨ Features Implemented (Lane B)

We have fully built and tested the frontend flow for **Lane B**:
1. **App Layout & Router (`src/app/` & `src/components/app-tabs.tsx`)**: Responsive file-based routing with custom native navigation bars.
2. **Dashboard (`src/screens/home-screen.tsx`)**: Integrates real-time streak flames and eco-coin metrics fetched directly from the Node.js API, dynamically replacing static data.
3. **Scanner Core (`src/app/scan.tsx`)**: Requests camera permissions, manages the camera viewfinder with a scanning frame overlay, and implements a capture/confirm screen. On approval, it encodes the photo into a Base64 string and posts it to the backend.
4. **Results Display (`src/app/results.tsx`)**: Color-codes products into **Tier A (Green)**, **Tier B (Yellow)**, or **Tier C (Red)**. It displays the Eco Twin Coach suggestions with local Egyptian swap alternatives (like *Domty*, *Juhayna*, fava beans, etc.) and lists carbon savings equivalent toCairo microbus drives.
5. **Carbon Passport (`src/app/passport.tsx`)**: A premium Wrapped-style view displaying user summaries, weekly challenges, and personalized historical insights from the coach.
6. **Redemption & Certificate (`src/app/redemption.tsx`)**: Form for spending eco-coins (25 coins = 1 tree) to plant a tree via the *Green Future Egypt* initiative. Successfully doing so generates an interactive digital certificate displaying GPS coordinates and a satellite maps button.

---

## 🚀 Getting Started

Follow these steps to run the frontend application on your local device or emulator.

### 📋 Prerequisites
Make sure you have **Node.js (v16+)** installed. You will also need a physical mobile phone with **Expo Go** installed (available on Google Play Store and iOS App Store) or a mobile emulator set up on your machine (Android Studio or Xcode).

### ⚙️ Step-by-Step Setup

1. **Navigate to the frontend folder**:
   ```bash
   cd frontend/ecoscan-frontend
   ```

2. **Install project dependencies**:
   ```bash
   npm install
   ```

3. **Install Expo Camera package**:
   ```bash
   npx expo install expo-camera
   ```

4. **Configure Local Host IP**:
   Open `src/services/api.ts` and set the `LOCAL_HOST_IP` variable to your computer's local IP address (e.g. `192.168.1.142`). This is required so your mobile device can reach the backend server running on your computer.
   ```typescript
   const LOCAL_HOST_IP = "192.168.1.142"; // Change this to your local IP address
   ```

5. **Start the Expo server**:
   ```bash
   npx expo start
   ```

---

## 📱 How to Run the App

When you run `npx expo start`, you will see a QR code in the terminal.

* **On Android (Physical Device)**: Open the **Expo Go** app and tap "Scan QR Code". Scan the QR code in the terminal.
* **On iOS (Physical Device)**: Open your default Camera app, point it at the QR code, and click the pop-up link to open it in **Expo Go**.
* **On Android Emulator**: Ensure your emulator is open, then press `a` in the terminal.
* **On iOS Simulator**: Ensure your simulator is open, then press `i` in the terminal.

*Note: Ensure both your computer and your phone are connected to the exact same Wi-Fi network for the API requests to work properly.*
