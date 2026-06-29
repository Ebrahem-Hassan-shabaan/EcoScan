@echo off
echo ==========================================
echo    🌍 Starting EcoScan Application... 
echo ==========================================

echo [1/2] Launching Backend Server in a new window...
start "EcoScan Backend" cmd /k "cd backend && npm run dev"

echo [2/2] Launching Frontend (Expo) Dev Server in a new window...
start "EcoScan Frontend" cmd /k "cd frontend/ecoscan-frontend && npm start"

echo ==========================================
echo    🚀 BOTH SERVERS HAVE BEEN LAUNCHED!
echo    - Scan the QR code in the Expo window
echo      using Expo Go app on your phone.
echo ==========================================
pause
