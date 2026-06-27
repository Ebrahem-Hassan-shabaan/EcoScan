# 📱 EcoScan Frontend — React Native / Expo App

Mobile application for EcoScan, built with React Native, Expo, and TypeScript. Features a dark-forest premium aesthetic, AI-powered product scanning, gamification, and a virtual eco-farm.

---

## 📦 Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| **React Native** | 0.85.3 | Cross-platform mobile UI |
| **Expo** | ~56.0.12 | Build toolchain & native APIs |
| **TypeScript** | ~6.0.3 | Type-safe development |
| **Expo Router** | ~56.2.11 | File-based navigation (like Next.js) |
| **expo-camera** | ~56.0.8 | Camera & barcode scanning |
| **expo-image-picker** | ^56.0.18 | Photo library access |
| **expo-constants** | ~56.0.18 | Device & host IP resolution |
| **react-native-reanimated** | 4.3.1 | Smooth animations |
| **react-native-safe-area-context** | ~5.7.0 | Safe area layout |
| **@expo/vector-icons** | ^15.0.2 | Ionicons icon pack |
| **@expo-google-fonts/playfair-display** | ^0.4.2 | Premium serif typography |

---

## 🗂️ Project Structure

```
frontend/ecoscan-frontend/
├── src/
│   ├── app/                        # Expo Router screens (file-based routing)
│   │   ├── _layout.tsx             # Root layout + Session Keep-Alive logic
│   │   ├── index.tsx               # Home screen (→ HomeScreen)
│   │   ├── scan.tsx                # Camera scanner screen
│   │   ├── results.tsx             # Scan results + Eco Twin advice
│   │   ├── passport.tsx            # Carbon Passport (user history)
│   │   ├── redemption.tsx          # Eco-coins redemption + tree planting
│   │   ├── farm.tsx                # Virtual forest farm screen
│   │   ├── explore.tsx             # Explore / Leaderboard screen
│   │   ├── squads.tsx              # Squads management
│   │   ├── login.tsx               # ✨ NEW: Login screen
│   │   ├── signup.tsx              # ✨ NEW: Signup screen with password strength
│   │   ├── forgot-password.tsx     # ✨ NEW: Forgot password flow
│   │   ├── search.tsx              # ✨ NEW: Product text search screen
│   │   └── planner.tsx             # ✨ NEW: Eco Twin Daily Planner
│   ├── screens/
│   │   ├── home-screen.tsx         # Home page with stats, hero, service grid
│   │   ├── farm-screen.tsx         # Virtual forest grid + tree detail modal
│   │   └── squads-screen.tsx       # Squads & leaderboard view
│   ├── components/
│   │   ├── BackButton.tsx          # ✨ NEW: Reusable back navigation button
│   │   ├── ComingSoonModal.tsx     # ✨ NEW: Global "Coming Soon" blocker modal
│   │   ├── app-tabs.tsx            # Bottom navigation tabs (native)
│   │   ├── app-tabs.web.tsx        # Bottom navigation tabs (web)
│   │   ├── top-nav.tsx             # Top navigation bar
│   │   ├── hero.tsx                # Home hero banner
│   │   ├── impact-banner.tsx       # Impact statistics display
│   │   ├── service-grid.tsx        # Feature grid on home
│   │   ├── stats-row.tsx           # Eco-coins & streak stats row
│   │   └── ...                     # Other UI components
│   ├── services/
│   │   ├── api.ts                  # All backend API functions (EcoScanAPI)
│   │   └── authStorage.ts          # ✨ NEW: JWT token & user persistence
│   ├── theme/
│   │   └── colors.ts               # Design system color palette
│   ├── constants/
│   │   └── theme.ts                # Color scheme constants
│   └── hooks/                      # Custom React hooks
├── assets/                         # Images, icons, fonts
├── app.json                        # Expo config
├── package.json
└── tsconfig.json
```

---

## ✨ Features Implemented

### Phase 1 — Authentication (NEW)
- ✅ Login screen with email + password, error handling
- ✅ Signup screen with live password strength indicator (Weak / Moderate / Strong)
- ✅ Forgot Password flow (sends mock reset link)
- ✅ JWT token storage via `authStorage.ts` (Web: `localStorage`, Mobile: AsyncStorage)
- ✅ Session Keep-Alive in `_layout.tsx` (validates token on app launch)
- ✅ Auto-redirect expired sessions to login

### Phase 3 — API Client (COMPLETE)
- ✅ Dynamic host IP resolution (`api.ts`) — works on Android emulator, iOS device, and Web
- ✅ Full auth API: `signup()`, `login()`, `validateSession()`, `forgotPassword()`
- ✅ All existing APIs: scan, farm, squads, challenges, coach, leaderboard, redemption

### Phase 4 — AI & Search (NEW)
- ✅ Product text search screen (`search.tsx`) with fuzzy results, confidence badges (✅ API Verified / 🤖 AI Estimated), and speed display
- ✅ Confidence badge in scan results

### Phase 5 — Navigation (NEW)
- ✅ Reusable `<BackButton />` component used across all sub-screens

### Phase 7 — Daily Planner (NEW)
- ✅ Eco Twin Daily Planner screen (`planner.tsx`)
- ✅ Activity chip-style quick selection
- ✅ AI-generated 2-4 localized tasks per activity
- ✅ 3-tiered options per task: Baseline (0 coins) → Moderate (3 coins) → Best (6 coins)
- ✅ Coin rewards displayed inline
- ✅ Completion summary card: "Today's plan saved X kg CO2e"

### Core Screens (EXISTING)
- ✅ Home Dashboard (streak, eco-coins, stats from API)
- ✅ Camera Scanner (Base64 image → backend AI)
- ✅ Scan Results (Tier A/B/C, Eco Twin alternatives, CO2 savings)
- ✅ Carbon Passport (user history analytics)
- ✅ Tree Planting & Certificate
- ✅ Virtual Farm Grid (sapling/young/mature tree stages, GPS verification)
- ✅ Squads & Leaderboard

### Buffer (NEW)
- ✅ `<ComingSoonModal />` — global pop-up for features not yet wired to backend

---

## 🚀 Getting Started

### Prerequisites
- **Node.js v16+** ([nodejs.org](https://nodejs.org/))
- **Expo Go** app installed on your phone ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) | [iOS](https://apps.apple.com/app/expo-go/id982107779))
- Both your phone and computer must be on **the same Wi-Fi network**

### Step 1 — Install Dependencies
```bash
cd frontend/ecoscan-frontend
npm install
```

### Step 2 — Configure Your Local IP
Open `src/services/api.ts` and find the fallback IP section. Update it to your **computer's local Wi-Fi IP address** (e.g. `192.168.1.100`):
```typescript
const LOCAL_HOST_IP = "192.168.1.100";  // ← Change this to YOUR IP
```

> 💡 **How to find your IP:** On Windows: open CMD and type `ipconfig`, look for "IPv4 Address". On Mac: System Settings → Wi-Fi → Details.

### Step 3 — Make Sure the Backend is Running
The frontend needs the backend API running on port 4000. Follow the backend README to start it first:
```bash
# In the backend/ folder:
npm run dev
```

### Step 4 — Start Expo
```bash
npm start
# OR:
npx expo start
```

---

## 📱 How to Open the App

When you run `npm start`, a QR code appears in the terminal.

| Platform | How to open |
|----------|------------|
| **Android Phone** | Open **Expo Go** app → tap "Scan QR Code" → scan the terminal QR |
| **iPhone** | Open default **Camera** → point at QR code → tap the Expo Go link |
| **Android Emulator** | Press `a` in the terminal (Android Studio must be running) |
| **iOS Simulator** | Press `i` in the terminal (Xcode must be installed) |
| **Web Browser** | Press `w` in the terminal |

---

## 🧭 Screen Navigation Map

```
Home (/)
 ├── Scan (/scan) → Results (/results)
 ├── Explore (/explore) — Leaderboard + Squads
 ├── Passport (/passport) — Carbon history
 ├── Farm (/farm) — Virtual forest
 ├── Redemption (/redemption) — Plant a tree
 ├── Search (/search) — Product text search ✨NEW
 ├── Planner (/planner) — Daily eco plan ✨NEW
 ├── Login (/login) ✨NEW
 ├── Signup (/signup) ✨NEW
 └── Forgot Password (/forgot-password) ✨NEW
```

---

## 🎨 Design System

Colors are defined in `src/theme/colors.ts`:

| Token | Value | Usage |
|-------|-------|-------|
| `bgPrimary` | `#0d1f17` | App background (deep forest green) |
| `bgCard` | `#142b21` | Card backgrounds |
| `gold` | `#e8c46a` | Primary accent, coins, CTAs |
| `sage` | `#8fa888` | Secondary accent, labels |
| `tierA` | `#7fb069` | Green — low carbon products |
| `tierB` | `#e8c46a` | Yellow — medium carbon |
| `tierC` | `#d9764a` | Orange/Red — high carbon |
| `textPrimary` | `#f5f3ea` | Main text |
| `textSecondary` | `#b8c2ba` | Subtle labels |

Typography uses **Playfair Display** (serif) from Google Fonts via `@expo-google-fonts/playfair-display`.

---

## 🚨 Common Issues

| Problem | Fix |
|---------|-----|
| "Network request failed" | Make sure backend is running on port 4000 and `LOCAL_HOST_IP` is set correctly in `api.ts` |
| App loads but blank screen | Run `npm install` again, then restart Expo |
| Camera not working | Allow camera permissions in your phone settings for Expo Go |
| QR code not scanning | Make sure phone and computer are on the same Wi-Fi |
| "Cannot find module '@/...'" | Restart the Expo dev server: `npx expo start -c` (clears cache) |
