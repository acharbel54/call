@echo off
REM Call Center Dashboard - Launch Script for Windows
REM This script starts both the backend server and frontend development server

echo 🚀 Starting Call Center Dashboard...
echo ==================================

REM Check if .env file exists
if not exist .env (
    echo ⚠️  .env file not found. Copying from .env.example...
    if exist .env.example (
        copy .env.example .env
        echo ✅ Created .env file. Please configure your environment variables.
    ) else (
        echo ❌ .env.example not found. Please create a .env file with your configuration.
        exit /b 1
    )
)

REM Install dependencies if node_modules doesn't exist
if not exist node_modules (
    echo 📦 Installing dependencies...
    npm install
)

echo 🔧 Starting backend server...
start "Backend Server" cmd /c "npm run server"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

echo 🎨 Starting frontend development server...
start "Frontend Server" cmd /c "npm run dev"

REM Wait a moment for frontend to start
timeout /t 3 /nobreak >nul

echo.
echo ✅ Call Center Dashboard is running!
echo ==================================
echo 📊 Dashboard: http://localhost:5173
echo 🔧 Backend API: http://localhost:3001
echo.
echo 🎯 Demo Controls:
echo    • Use the 'Simuler Appel' button in the dashboard
echo    • Use the 'Multi-Appels' button to simulate multiple calls
echo    • Use the 'Réinitialiser' button to clear simulation data
echo.
echo 📝 API Endpoints for manual testing:
echo    • POST /api/simulate-call - Simulate incoming call
echo    • POST /api/simulate-answer - Agent answers call
echo    • POST /api/simulate-hangup - End call
echo    • POST /api/simulate-all - Simulate multiple calls
echo    • GET /api/agent-summary - Get agent statistics
echo.
echo Press any key to continue...
pause >nul