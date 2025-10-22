#!/bin/bash

echo "🌟 Setting up ADHD Self-Care Assistant..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18 or later."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18 or later is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Install root dependencies
echo "📦 Installing backend dependencies..."
npm install

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "🔧 Building the project..."
npm run build:backend

echo "🎉 Setup complete!"
echo ""
echo "To start development:"
echo "  npm run dev              # Start both backend and frontend"
echo "  npm run dev:frontend     # Start only React app (frontend)"
echo ""
echo "To deploy to AWS:"
echo "  npm run deploy           # Deploy infrastructure and backend"
echo ""
echo "🚀 Ready to help people with ADHD manage their self-care routines!"