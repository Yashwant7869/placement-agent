#!/bin/bash

# Production Startup Script for Placement Agent
# This script starts the application in production mode

echo "🚀 Starting Placement Agent in PRODUCTION mode..."
echo "=================================================="

# Check if MongoDB is running
echo ""
echo "📡 Checking MongoDB..."
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Starting MongoDB..."
    sudo systemctl start mongodb
    sleep 3
else
    echo "✅ MongoDB is running"
fi

# Check Node.js
echo ""
echo "📦 Checking Node.js..."
node_version=$(node -v 2>/dev/null)
if [ $? -eq 0 ]; then
    echo "✅ Node.js version: $node_version"
else
    echo "❌ Node.js not found. Please install Node.js 18+"
    exit 1
fi

# Check dependencies
echo ""
echo "📦 Checking dependencies..."
if [ ! -d "node_modules" ]; then
    echo "⚠️  Dependencies not installed. Installing..."
    npm install
else
    echo "✅ Dependencies installed"
fi

# Check .env configuration
echo ""
echo "⚙️  Checking configuration..."
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    cp .env.example .env
    echo "⚠️  Please edit .env and configure for production!"
    exit 1
else
    echo "✅ .env file exists"
    
    # Check if mock data is disabled
    if grep -q "USE_MOCK_DATA=true" .env; then
        echo "⚠️  WARNING: USE_MOCK_DATA is set to true in .env"
        echo "   Production mode should have USE_MOCK_DATA=false"
    else
        echo "✅ Mock data is disabled (production mode)"
    fi
fi

# Start the application
echo ""
echo "=================================================="
echo "🚀 Starting Placement Agent server..."
echo "=================================================="
echo ""

# Start with PM2 (recommended for production)
if command -v pm2 &> /dev/null; then
    echo "✅ PM2 found. Starting with PM2..."
    pm2 start server.js --name "placement-agent"
    pm2 logs placement-agent
else
    echo "⚠️  PM2 not found. Starting with node..."
    echo "   (Install PM2 for production: npm install -g pm2)"
    echo ""
    node server.js
fi
