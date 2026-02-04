#!/bin/bash

# Call Center Dashboard - Launch Script
# This script starts both the backend server and frontend development server

set -e

echo "🚀 Starting Call Center Dashboard..."
echo "=================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm and try again."
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Copying from .env.example..."
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ Created .env file. Please configure your environment variables."
    else
        echo "❌ .env.example not found. Please create a .env file with your configuration."
        exit 1
    fi
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Function to cleanup background processes
cleanup() {
    echo ""
    echo "🛑 Shutting down servers..."
    if [ ! -z "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null || true
    fi
    if [ ! -z "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null || true
    fi
    echo "✅ Cleanup complete"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Start backend server
echo "🔧 Starting backend server..."
npm run server &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 3

# Start frontend development server
echo "🎨 Starting frontend development server..."
npm run dev &
FRONTEND_PID=$!

# Wait a moment for frontend to start
sleep 3

echo ""
echo "✅ Call Center Dashboard is running!"
echo "=================================="
echo "📊 Dashboard: http://localhost:5173"
echo "🔧 Backend API: http://localhost:3001"
echo ""
echo "🎯 Demo Controls:"
echo "   • Use the 'Simulate Call' button in the dashboard"
echo "   • Use the 'Multi-Call' button to simulate multiple calls"
echo "   • Use the 'Reset' button to clear simulation data"
echo ""
echo "📝 API Endpoints for manual testing:"
echo "   • POST /api/simulate-call - Simulate incoming call"
echo "   • POST /api/simulate-answer - Agent answers call"
echo "   • POST /api/simulate-hangup - End call"
echo "   • POST /api/simulate-all - Simulate multiple calls"
echo "   • GET /api/agent-summary - Get agent statistics"
echo ""
echo "Press Ctrl+C to stop all servers"
echo "=================================="

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID